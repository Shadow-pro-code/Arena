import { useCallback, useEffect, useRef, useState } from 'react';
import Peer, { type DataConnection } from 'peerjs';
import type {
  ArenaId,
  AvatarConfig,
  ChatMessage,
  ConnectionMode,
  DimensionExplorerSnapshot,
  LeaderboardEntry,
  OnlineFighterSnapshot,
  OnlineRoomSummary,
  WeaponId,
} from '../types/game';
import { ARENAS, RIVAL_CHAMPIONS, WEAPONS } from '../data/gameCatalog';
import {
  fetchCloudLeaderboard,
  isSupabaseConfigured,
  upsertCloudLeaderboard,
} from '../lib/supabaseClient';
import { getAuthToken, sanitizeDimensionCode } from '../lib/authClient';

export interface OnlineDamageEvent {
  attackerId: string;
  targetId: string;
  damage: number;
  critical: boolean;
  hp: number;
  knockX: number;
  knockZ: number;
}

export interface OnlineVfxEvent {
  playerId: string;
  kind: string;
  x: number;
  z: number;
  color: string;
  radius: number;
}

const SERVER_URL_STORAGE_KEY = 'maydan_custom_server_url';
const LOCAL_CHAT_STORAGE_KEY = 'maydan_local_world_chat_v1';
const BROADCAST_CHANNEL_NAME = 'maydan_etheria_local_net';
const PEER_PREFIX = 'maydan-etheria-';

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

function resolveIceServers(): RTCIceServer[] {
  const raw = String(import.meta.env.VITE_PEERJS_ICE_SERVERS || '').trim();
  if (!raw) return DEFAULT_ICE_SERVERS;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as RTCIceServer[];
    }
  } catch {
    // Fall back to default STUN list
  }
  return DEFAULT_ICE_SERVERS;
}

function isLikelyStaticHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (!h) return true;
  return (
    h === 'itch.io' ||
    h.endsWith('.itch.io') ||
    h === 'itch.zone' ||
    h.endsWith('.itch.zone') ||
    h.endsWith('.hwcdn.net') ||
    h.endsWith('github.io') ||
    h.endsWith('pages.dev') ||
    h.endsWith('netlify.app') ||
    h.endsWith('vercel.app') ||
    h.endsWith('surge.sh')
  );
}

function normalizeServerBaseUrl(rawUrl: string): string {
  const clean = rawUrl.trim().replace(/\/+$/, '');
  if (!clean) return '';
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(clean) ? clean : `https://${clean}`;
  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:', 'ws:', 'wss:'].includes(parsed.protocol)) {
      return '';
    }
    return parsed.origin.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function finiteOr(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function sanitizeText(raw: unknown, fallback: string, maxLen: number): string {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizeColor(raw: unknown, fallback: string): string {
  const str = String(raw ?? '').trim();
  return /^#[0-9A-Fa-f]{3,8}$/.test(str) ? str : fallback;
}

function sanitizeArenaId(raw: unknown): ArenaId {
  return typeof raw === 'string' && raw in ARENAS && raw !== 'etheria_overworld'
    ? (raw as ArenaId)
    : 'obsidian_citadel';
}

function sanitizeWeaponId(raw: unknown): WeaponId {
  return typeof raw === 'string' && raw in WEAPONS
    ? (raw as WeaponId)
    : 'vanguard_sword';
}

function sanitizeAvatar(raw: unknown, fallback: AvatarConfig): AvatarConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const src = raw as Partial<AvatarConfig>;
  return {
    ...fallback,
    name: sanitizeText(src.name, fallback.name, 22),
    title: sanitizeText(src.title, fallback.title, 28),
    build:
      src.build === 'agile' || src.build === 'balanced' || src.build === 'heavy'
        ? src.build
        : fallback.build,
    heightScale: clamp(finiteOr(src.heightScale, fallback.heightScale), 0.85, 1.2),
    shoulderScale: clamp(finiteOr(src.shoulderScale, fallback.shoulderScale), 0.85, 1.25),
    skinTone: sanitizeColor(src.skinTone, fallback.skinTone),
    headStyle: typeof src.headStyle === 'string' ? (src.headStyle as AvatarConfig['headStyle']) : fallback.headStyle,
    helmetColor: sanitizeColor(src.helmetColor, fallback.helmetColor),
    eyeGlow: sanitizeColor(src.eyeGlow, fallback.eyeGlow),
    armorStyle: typeof src.armorStyle === 'string' ? (src.armorStyle as AvatarConfig['armorStyle']) : fallback.armorStyle,
    primaryColor: sanitizeColor(src.primaryColor, fallback.primaryColor),
    secondaryColor: sanitizeColor(src.secondaryColor, fallback.secondaryColor),
    accentColor: sanitizeColor(src.accentColor, fallback.accentColor),
    backGear: typeof src.backGear === 'string' ? (src.backGear as AvatarConfig['backGear']) : fallback.backGear,
    auraStyle: typeof src.auraStyle === 'string' ? (src.auraStyle as AvatarConfig['auraStyle']) : fallback.auraStyle,
    weaponId: sanitizeWeaponId(src.weaponId),
    powerId: typeof src.powerId === 'string' ? src.powerId : fallback.powerId,
    secondaryPowerId:
      typeof src.secondaryPowerId === 'string' ? src.secondaryPowerId : fallback.secondaryPowerId,
    powerSlots:
      Array.isArray(src.powerSlots) && src.powerSlots.length === 4
        ? (src.powerSlots.map((p, idx) =>
            typeof p === 'string' ? p : fallback.powerSlots[idx]
          ) as AvatarConfig['powerSlots'])
        : fallback.powerSlots,
    stats: {
      str: clamp(Math.round(finiteOr(src.stats?.str, fallback.stats.str)), 1, 99999),
      agi: clamp(Math.round(finiteOr(src.stats?.agi, fallback.stats.agi)), 1, 99999),
      vit: clamp(Math.round(finiteOr(src.stats?.vit, fallback.stats.vit)), 1, 99999),
      int: clamp(Math.round(finiteOr(src.stats?.int, fallback.stats.int)), 1, 99999),
      def: clamp(Math.round(finiteOr(src.stats?.def, fallback.stats.def)), 1, 99999),
      dex: clamp(Math.round(finiteOr(src.stats?.dex, fallback.stats.dex)), 1, 99999),
      spr: clamp(Math.round(finiteOr(src.stats?.spr, fallback.stats.spr)), 1, 99999),
      lck: clamp(Math.round(finiteOr(src.stats?.lck, fallback.stats.lck)), 1, 99999),
    },
  };
}

function generateShortRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const a = letters[Math.floor(Math.random() * letters.length)];
  const b = letters[Math.floor(Math.random() * letters.length)];
  const digits = Math.floor(1000 + Math.random() * 8999);
  return `${a}${b}-${digits}`;
}

function toPeerIdFromRoomCode(codeOrId: string): string {
  const cleaned = codeOrId.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const compact = cleaned.replace(/-/g, '');
  return `${PEER_PREFIX}${compact}`;
}

function spawnPositionForIndex(idx: number): { x: number; z: number; yaw: number } {
  const angle = (idx * Math.PI * 2) / 4 + Math.PI / 4;
  return {
    x: Math.cos(angle) * 6.5,
    z: Math.sin(angle) * 6.5,
    yaw: Math.atan2(-Math.cos(angle), -Math.sin(angle)),
  };
}

function buildDefaultStaticLeaderboard(playerEntry?: {
  id: string;
  name: string;
  rating: number;
  wins: number;
  weaponId: WeaponId;
  rankTitle?: string;
}): LeaderboardEntry[] {
  const base: LeaderboardEntry[] = RIVAL_CHAMPIONS.map((c) => ({
    id: c.id,
    name: c.name,
    rating: c.rating,
    wins: c.wins,
    weaponId: c.avatar.weaponId,
    rankTitle: c.rankTitle,
    championId: c.id,
  }));
  if (playerEntry) {
    base.push({
      id: playerEntry.id,
      name: playerEntry.name,
      rating: playerEntry.rating,
      wins: playerEntry.wins,
      weaponId: playerEntry.weaponId,
      rankTitle: playerEntry.rankTitle,
      isLiveUser: true,
    });
  }
  return base.sort((a, b) => b.rating - a.rating);
}

function mergeWithChampionLadder(liveRows: LeaderboardEntry[]): LeaderboardEntry[] {
  const map = new Map<string, LeaderboardEntry>();
  for (const c of RIVAL_CHAMPIONS) {
    map.set(c.id, {
      id: c.id,
      name: c.name,
      rating: c.rating,
      wins: c.wins,
      weaponId: c.avatar.weaponId,
      rankTitle: c.rankTitle,
      championId: c.id,
    });
  }
  for (const row of liveRows) {
    map.set(row.id, { ...row, isLiveUser: row.isLiveUser ?? !row.championId });
  }
  return Array.from(map.values())
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 30);
}

function loadLocalWorldChat(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(LOCAL_CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatMessage[]).slice(-80) : [];
  } catch {
    return [];
  }
}

function saveLocalWorldChat(messages: ChatMessage[]) {
  try {
    localStorage.setItem(LOCAL_CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-80)));
  } catch {
    // Ignore storage limits inside strict iframes
  }
}

const VALID_ANIM_STATES = new Set<OnlineFighterSnapshot['animState']>([
  'idle',
  'run',
  'attack',
  'heavy',
  'power',
  'dodge',
  'block',
  'hurt',
  'dead',
]);

const VALID_VFX_KINDS = new Set([
  'slash',
  'heavy',
  'power',
  'explosion',
  'frost',
  'thunder',
  'holy',
  'void',
  'fusion',
]);

export function useMultiplayerSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const reconnectTimer = useRef<number | null>(null);
  const koTimerRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);
  const damageListenerRef = useRef<((ev: OnlineDamageEvent) => void) | null>(null);
  const vfxListenerRef = useRef<((ev: OnlineVfxEvent) => void) | null>(null);

  // PeerJS P2P refs
  const peerRef = useRef<Peer | null>(null);
  const peerRoleRef = useRef<'none' | 'host' | 'guest'>('none');
  const peerConnsRef = useRef<Map<string, DataConnection>>(new Map());
  const hostConnRef = useRef<DataConnection | null>(null);
  const peerConnectTimerRef = useRef<number | null>(null);
  const hostRoomRef = useRef<OnlineRoomSummary | null>(null);
  const hostFightersRef = useRef<Map<string, OnlineFighterSnapshot>>(new Map());
  const hostLastHitRef = useRef<Map<string, number>>(new Map());
  const hostLastChatRef = useRef<Map<string, number>>(new Map());
  const hostRespawnTimersRef = useRef<Map<string, number>>(new Map());
  const roomMessagesRef = useRef<ChatMessage[]>([]);
  const worldMessagesRef = useRef<ChatMessage[]>([]);

  const [customServerUrl, setCustomServerUrlState] = useState<string>(() => {
    try {
      return localStorage.getItem(SERVER_URL_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [connected, setConnected] = useState(false);
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('connecting');
  const [playerId, setPlayerId] = useState<string>('local_hero');
  const [onlinePlayers, setOnlinePlayers] = useState(1);
  const [rooms, setRooms] = useState<OnlineRoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<OnlineRoomSummary | null>(null);
  const [roomFighters, setRoomFighters] = useState<OnlineFighterSnapshot[]>([]);
  const [roomError, setRoomError] = useState<string>('');
  const [activeDimension, setActiveDimension] = useState<string | null>(null);
  const [dimensionExplorers, setDimensionExplorers] = useState<DimensionExplorerSnapshot[]>([]);
  const [dimensionMessages, setDimensionMessages] = useState<ChatMessage[]>([]);
  const [dimensionError, setDimensionError] = useState<string>('');
  const [koAnnouncement, setKoAnnouncement] = useState<string>('');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => buildDefaultStaticLeaderboard());
  const [worldMessages, setWorldMessages] = useState<ChatMessage[]>(loadLocalWorldChat);
  const [roomMessages, setRoomMessages] = useState<ChatMessage[]>([]);

  worldMessagesRef.current = worldMessages;
  roomMessagesRef.current = roomMessages;

  const triggerKoAnnouncement = useCallback((killerName: string, victimName: string) => {
    setKoAnnouncement(`${killerName} أطاح بـ ${victimName}!`);
    if (koTimerRef.current) {
      window.clearTimeout(koTimerRef.current);
    }
    koTimerRef.current = window.setTimeout(() => {
      setKoAnnouncement('');
      koTimerRef.current = null;
    }, 2800);
  }, []);

  const cleanupPeer = useCallback(() => {
    if (peerConnectTimerRef.current) {
      window.clearTimeout(peerConnectTimerRef.current);
      peerConnectTimerRef.current = null;
    }
    for (const timerId of hostRespawnTimersRef.current.values()) {
      window.clearTimeout(timerId);
    }
    hostRespawnTimersRef.current.clear();
    hostLastHitRef.current.clear();
    hostLastChatRef.current.clear();

    for (const conn of peerConnsRef.current.values()) {
      try {
        conn.close();
      } catch {
        // ignore close error
      }
    }
    peerConnsRef.current.clear();

    if (hostConnRef.current) {
      try {
        hostConnRef.current.close();
      } catch {
        // ignore close error
      }
      hostConnRef.current = null;
    }

    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // ignore destroy error
      }
      peerRef.current = null;
    }

    peerRoleRef.current = 'none';
    hostRoomRef.current = null;
    hostFightersRef.current.clear();
  }, []);

  const resolveHttpBase = useCallback(
    (overrideUrl?: string): string => {
      if (typeof window === 'undefined') return '';
      const custom = normalizeServerBaseUrl(overrideUrl ?? customServerUrl);
      if (custom) {
        return custom.replace(/^ws/i, 'http');
      }
      const envUrl = normalizeServerBaseUrl(String(import.meta.env.VITE_MULTIPLAYER_URL || ''));
      if (envUrl) {
        return envUrl.replace(/^ws/i, 'http');
      }
      if (!isLikelyStaticHost(window.location.hostname)) {
        return window.location.origin;
      }
      return '';
    },
    [customServerUrl]
  );

  const fetchLeaderboard = useCallback(
    async (overrideUrl?: string) => {
      if (isSupabaseConfigured()) {
        const cloudRows = await fetchCloudLeaderboard();
        if (cloudRows.length > 0) {
          setLeaderboard(mergeWithChampionLadder(cloudRows));
          return;
        }
      }

      const base = resolveHttpBase(overrideUrl);
      if (!base) {
        setLeaderboard((prev) => (prev.length > 0 ? prev : buildDefaultStaticLeaderboard()));
        return;
      }
      try {
        const res = await fetch(`${base}/api/leaderboard`);
        if (res.ok) {
          const data = (await res.json()) as { leaderboard: LeaderboardEntry[] };
          if (Array.isArray(data.leaderboard) && data.leaderboard.length > 0) {
            setLeaderboard(data.leaderboard);
            return;
          }
        }
      } catch {
        // Fallback smoothly to static/local leaderboard
      }
      setLeaderboard((prev) => (prev.length > 0 ? prev : buildDefaultStaticLeaderboard()));
    },
    [resolveHttpBase]
  );

  const reportLeaderboard = useCallback(
    async (payload: { id: string; name: string; rating: number; wins: number; weaponId: WeaponId; rankTitle?: string }) => {
      if (isSupabaseConfigured()) {
        const saved = await upsertCloudLeaderboard(payload);
        if (saved) {
          const cloudRows = await fetchCloudLeaderboard();
          if (cloudRows.length > 0) {
            setLeaderboard(mergeWithChampionLadder(cloudRows));
            return;
          }
        }
      }

      const base = resolveHttpBase();
      const token = getAuthToken();
      if (base && connectionMode === 'live_server' && token) {
        try {
          const res = await fetch(`${base}/api/leaderboard/report`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
          });
          if (res.ok) {
            const data = (await res.json()) as { leaderboard: LeaderboardEntry[] };
            setLeaderboard(data.leaderboard || []);
            return;
          }
        } catch {
          // Fallback to local leaderboard merge
        }
      }
      setLeaderboard(buildDefaultStaticLeaderboard(payload));
    },
    [resolveHttpBase, connectionMode]
  );

  const connect = useCallback(
    (overrideUrl?: string) => {
      if (typeof window === 'undefined') return;
      if (reconnectTimer.current) {
        window.clearTimeout(reconnectTimer.current);
        reconnectTimer.current = null;
      }
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.onerror = null;
        wsRef.current.close();
        wsRef.current = null;
      }

      const httpBase = resolveHttpBase(overrideUrl);
      if (!httpBase) {
        // On static hosts (Itch.io / GitHub Pages / Netlify), switch straight to PeerJS P2P mode
        setConnected(true);
        setConnectionMode('p2p_peer');
        setRooms([]);
        setOnlinePlayers(1);
        setLeaderboard((prev) => (prev.length > 0 ? prev : buildDefaultStaticLeaderboard()));
        return;
      }

      const wsUrl = `${httpBase.replace(/^http/i, 'ws')}/ws/arena`;
      setConnectionMode('connecting');

      let ws: WebSocket;
      try {
        ws = new WebSocket(wsUrl);
      } catch {
        setConnected(true);
        setConnectionMode('p2p_peer');
        return;
      }
      wsRef.current = ws;

      ws.onopen = () => {
        retryCountRef.current = 0;
        setConnected(true);
        setConnectionMode('live_server');
        setRoomError('');
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }

        const type = String(msg.type || '');
        if (type === 'connected') {
          setPlayerId(String(msg.playerId || ''));
          setRooms((msg.rooms as OnlineRoomSummary[]) || []);
          setOnlinePlayers(Number(msg.onlinePlayers) || 1);
          if (Array.isArray(msg.worldHistory)) {
            setWorldMessages(msg.worldHistory as ChatMessage[]);
          }
        } else if (type === 'rooms:list') {
          setRooms((msg.rooms as OnlineRoomSummary[]) || []);
          setOnlinePlayers(Number(msg.onlinePlayers) || 1);
        } else if (type === 'room:joined') {
          setRoomError('');
          setActiveRoom(msg.room as OnlineRoomSummary);
          setRoomFighters((msg.fighters as OnlineFighterSnapshot[]) || []);
          if (Array.isArray(msg.roomHistory)) {
            setRoomMessages(msg.roomHistory as ChatMessage[]);
          }
        } else if (type === 'room:state') {
          setActiveRoom(msg.room as OnlineRoomSummary);
          setRoomFighters((msg.fighters as OnlineFighterSnapshot[]) || []);
        } else if (type === 'player:delta') {
          const updated = msg.fighter as OnlineFighterSnapshot;
          if (!updated) return;
          setRoomFighters((prev) => {
            const exists = prev.some((f) => f.id === updated.id);
            if (!exists) return [...prev, updated];
            return prev.map((f) => (f.id === updated.id ? updated : f));
          });
        } else if (type === 'player:left') {
          const leftId = String(msg.playerId || '');
          setRoomFighters((prev) => prev.filter((f) => f.id !== leftId));
        } else if (type === 'player:damaged') {
          damageListenerRef.current?.({
            attackerId: String(msg.attackerId || ''),
            targetId: String(msg.targetId || ''),
            damage: Number(msg.damage) || 0,
            critical: Boolean(msg.critical),
            hp: Number(msg.hp) || 0,
            knockX: Number(msg.knockX) || 0,
            knockZ: Number(msg.knockZ) || 0,
          });
        } else if (type === 'player:vfx') {
          vfxListenerRef.current?.({
            playerId: String(msg.playerId || ''),
            kind: String(msg.kind || 'slash'),
            x: Number(msg.x) || 0,
            z: Number(msg.z) || 0,
            color: String(msg.color || '#F59E0B'),
            radius: Number(msg.radius) || 4,
          });
        } else if (type === 'player:ko') {
          triggerKoAnnouncement(String(msg.killerName || ''), String(msg.victimName || ''));
        } else if (type === 'chat:message') {
          const chatMsg = msg.message as ChatMessage | undefined;
          if (!chatMsg || !chatMsg.id) return;
          if (chatMsg.channel === 'room') {
            setRoomMessages((prev) => {
              if (prev.some((m) => m.id === chatMsg.id)) return prev;
              const next = [...prev, chatMsg];
              return next.length > 150 ? next.slice(-150) : next;
            });
          } else if (chatMsg.channel === 'dimension') {
            setDimensionMessages((prev) => {
              if (prev.some((m) => m.id === chatMsg.id)) return prev;
              const next = [...prev, chatMsg];
              return next.length > 150 ? next.slice(-150) : next;
            });
          } else {
            setWorldMessages((prev) => {
              if (prev.some((m) => m.id === chatMsg.id)) return prev;
              const next = [...prev, chatMsg];
              return next.length > 150 ? next.slice(-150) : next;
            });
          }
        } else if (type === 'room:left') {
          setActiveRoom(null);
          setRoomFighters([]);
          setRoomMessages([]);
        } else if (type === 'room:error') {
          setRoomError(String(msg.message || 'تعذر الانضمام إلى الغرفة'));
        } else if (type === 'dimension:joined') {
          setDimensionError('');
          setActiveDimension(String(msg.code || 'ETHERIA-PRIME'));
          setDimensionExplorers((msg.explorers as DimensionExplorerSnapshot[]) || []);
          if (Array.isArray(msg.messages)) {
            setDimensionMessages(msg.messages as ChatMessage[]);
          }
        } else if (type === 'dimension:delta') {
          const ex = msg.explorer as DimensionExplorerSnapshot | undefined;
          if (!ex || !ex.id) return;
          setDimensionExplorers((prev) =>
            prev.some((item) => item.id === ex.id)
              ? prev.map((item) => (item.id === ex.id ? ex : item))
              : [...prev, ex]
          );
        } else if (type === 'dimension:left') {
          const leftId = String(msg.playerId || '');
          setDimensionExplorers((prev) => prev.filter((item) => item.id !== leftId));
        } else if (type === 'dimension:left_self') {
          setActiveDimension(null);
          setDimensionExplorers([]);
          setDimensionMessages([]);
        } else if (type === 'dimension:error') {
          setDimensionError(String(msg.message || 'تعذر الدخول إلى البُعد'));
        }
      };

      ws.onclose = () => {
        const hasExplicitServer = Boolean((overrideUrl ?? customServerUrl).trim() || import.meta.env.VITE_MULTIPLAYER_URL);
        const maxRetries = hasExplicitServer ? 2 : 0;
        if (retryCountRef.current < maxRetries) {
          setConnected(false);
          retryCountRef.current += 1;
          reconnectTimer.current = window.setTimeout(() => connect(overrideUrl), 2200);
        } else {
          // Stop WS retry spam cleanly and run PeerJS P2P mode
          setConnected(true);
          setConnectionMode('p2p_peer');
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    },
    [resolveHttpBase, customServerUrl, triggerKoAnnouncement]
  );

  // Local BroadcastChannel listener for same-browser cross-tab world chat
  useEffect(() => {
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    broadcastRef.current = bc;
    bc.onmessage = (ev) => {
      const data = ev.data as { type?: string; message?: ChatMessage } | undefined;
      if (!data || data.type !== 'chat:message' || !data.message?.id) return;
      const chatMsg = data.message;
      if (chatMsg.channel === 'room') {
        setRoomMessages((prev) =>
          prev.some((m) => m.id === chatMsg.id) ? prev : [...prev, chatMsg].slice(-150)
        );
      } else {
        setWorldMessages((prev) => {
          if (prev.some((m) => m.id === chatMsg.id)) return prev;
          const next = [...prev, chatMsg].slice(-150);
          saveLocalWorldChat(next);
          return next;
        });
      }
    };
    return () => {
      bc.close();
      broadcastRef.current = null;
    };
  }, []);

  useEffect(() => {
    connect();
    fetchLeaderboard();
    const handleUnload = () => cleanupPeer();
    window.addEventListener('pagehide', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current);
      if (koTimerRef.current) window.clearTimeout(koTimerRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
      cleanupPeer();
    };
  }, [connect, fetchLeaderboard, cleanupPeer]);

  const setCustomServerUrl = useCallback(
    (rawUrl: string) => {
      const trimmed = rawUrl.trim();
      setCustomServerUrlState(trimmed);
      try {
        if (trimmed) {
          localStorage.setItem(SERVER_URL_STORAGE_KEY, trimmed);
        } else {
          localStorage.removeItem(SERVER_URL_STORAGE_KEY);
        }
      } catch {
        // Ignore storage error
      }
      retryCountRef.current = 0;
      connect(trimmed);
      fetchLeaderboard(trimmed);
    },
    [connect, fetchLeaderboard]
  );

  const sendWs = useCallback((payload: unknown) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  // Host helper: broadcast packet to all connected P2P guests
  const hostBroadcast = useCallback((payload: unknown, excludePeerId?: string) => {
    for (const [pid, conn] of peerConnsRef.current.entries()) {
      if (excludePeerId && pid === excludePeerId) continue;
      if (conn.open) {
        try {
          conn.send(payload);
        } catch {
          // ignore stale conn
        }
      }
    }
  }, []);

  const syncHostRoomState = useCallback(() => {
    const room = hostRoomRef.current;
    if (!room) return;
    const fighters = Array.from(hostFightersRef.current.values());
    const updatedRoom: OnlineRoomSummary = {
      ...room,
      playerCount: fighters.length,
      status: fighters.length >= 2 ? 'fighting' : 'open',
    };
    hostRoomRef.current = updatedRoom;
    setActiveRoom(updatedRoom);
    setRoomFighters(fighters);
    setOnlinePlayers(Math.max(1, fighters.length));
    hostBroadcast({
      type: 'room:state',
      room: updatedRoom,
      fighters,
    });
  }, [hostBroadcast]);

  // Host processes incoming message from any connected Guest or local host action
  const handleHostInboundAction = useCallback(
    (senderId: string, msg: Record<string, unknown>) => {
      const room = hostRoomRef.current;
      if (!room) return;
      const type = String(msg.type || '');

      if (type === 'player:state') {
        const snap = hostFightersRef.current.get(senderId);
        if (!snap || snap.hp <= 0) return;

        snap.x = clamp(finiteOr(msg.x, snap.x), -65, 65);
        snap.y = clamp(finiteOr(msg.y, snap.y), 0, 10);
        snap.z = clamp(finiteOr(msg.z, snap.z), -65, 65);
        snap.yaw = clamp(finiteOr(msg.yaw, snap.yaw), -Math.PI * 4, Math.PI * 4);
        const nextAnim = String(msg.animState || 'idle') as OnlineFighterSnapshot['animState'];
        snap.animState = VALID_ANIM_STATES.has(nextAnim) ? nextAnim : 'idle';
        snap.animTimer = clamp(finiteOr(msg.animTimer, 0), 0, 5);
        snap.comboStep = clamp(Math.floor(finiteOr(msg.comboStep, 0)), 0, 6);
        snap.shieldActive = Boolean(msg.shieldActive);
        snap.overdriveActive = Boolean(msg.overdriveActive);
        snap.energy = clamp(finiteOr(msg.energy, snap.energy), 0, 100);

        // Update Host view when coming from remote peer
        if (senderId !== 'p2p_host') {
          setRoomFighters((prev) =>
            prev.some((f) => f.id === snap.id)
              ? prev.map((f) => (f.id === snap.id ? { ...snap } : f))
              : [...prev, { ...snap }]
          );
        }
        hostBroadcast({ type: 'player:delta', fighter: snap }, senderId === 'p2p_host' ? undefined : senderId);
        return;
      }

      if (type === 'player:hit') {
        const now = Date.now();
        const prevHitAt = hostLastHitRef.current.get(senderId) || 0;
        if (now - prevHitAt < 140) return;
        hostLastHitRef.current.set(senderId, now);

        const attacker = hostFightersRef.current.get(senderId);
        const targetId = String(msg.targetId || '');
        const target = hostFightersRef.current.get(targetId);
        if (!attacker || !target || target.id === senderId || target.hp <= 0 || attacker.hp <= 0) {
          return;
        }
        const dist = Math.hypot(attacker.x - target.x, attacker.z - target.z);
        if (!Number.isFinite(dist) || dist > 16.5) {
          return;
        }

        const rawDamage = clamp(finiteOr(msg.damage, 20), 5, 115);
        const critical = Boolean(msg.critical);
        const knockX = clamp(finiteOr(msg.knockX, 0), -8, 8);
        const knockZ = clamp(finiteOr(msg.knockZ, 0), -8, 8);
        const finalDamage = target.shieldActive ? Math.round(rawDamage * 0.35) : Math.round(rawDamage);
        target.hp = Math.max(0, target.hp - finalDamage);

        const dmgPayload: OnlineDamageEvent = {
          attackerId: senderId,
          targetId,
          damage: finalDamage,
          critical,
          hp: target.hp,
          knockX,
          knockZ,
        };
        damageListenerRef.current?.(dmgPayload);
        hostBroadcast({ type: 'player:damaged', ...dmgPayload });

        if (target.hp <= 0) {
          attacker.kills += 1;
          triggerKoAnnouncement(attacker.name, target.name);
          hostBroadcast({
            type: 'player:ko',
            killerId: attacker.id,
            killerName: attacker.name,
            victimId: target.id,
            victimName: target.name,
            killerKills: attacker.kills,
          });

          const prevTimer = hostRespawnTimersRef.current.get(targetId);
          if (prevTimer) window.clearTimeout(prevTimer);
          const respawnId = window.setTimeout(() => {
            hostRespawnTimersRef.current.delete(targetId);
            const liveTarget = hostFightersRef.current.get(targetId);
            if (!liveTarget || !hostRoomRef.current) return;
            const spawn = spawnPositionForIndex(Math.floor(Math.random() * 4));
            liveTarget.hp = liveTarget.maxHp;
            liveTarget.x = spawn.x;
            liveTarget.z = spawn.z;
            liveTarget.animState = 'idle';
            syncHostRoomState();
          }, 2600);
          hostRespawnTimersRef.current.set(targetId, respawnId);
        }
        return;
      }

      if (type === 'player:vfx') {
        const rawKind = String(msg.kind || 'slash');
        const vfxEvent: OnlineVfxEvent = {
          playerId: senderId,
          kind: VALID_VFX_KINDS.has(rawKind) ? rawKind : 'slash',
          x: clamp(finiteOr(msg.x, 0), -65, 65),
          z: clamp(finiteOr(msg.z, 0), -65, 65),
          color: sanitizeColor(msg.color, '#F59E0B'),
          radius: clamp(finiteOr(msg.radius, 4), 1, 12),
        };
        if (senderId !== 'p2p_host') {
          vfxListenerRef.current?.(vfxEvent);
        }
        hostBroadcast(
          { type: 'player:vfx', ...vfxEvent },
          senderId === 'p2p_host' ? undefined : senderId
        );
        return;
      }

      if (type === 'chat:send') {
        const now = Date.now();
        const prevChat = hostLastChatRef.current.get(senderId) || 0;
        if (now - prevChat < 350) return;
        const text = sanitizeText(msg.text, '', 180);
        if (!text) return;
        hostLastChatRef.current.set(senderId, now);

        const senderSnap = hostFightersRef.current.get(senderId);
        const chatMsg: ChatMessage = {
          id: `p2p_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          channel: 'room',
          roomCode: room.code,
          senderId,
          senderName: sanitizeText(msg.senderName, senderSnap?.name || 'مقاتل', 24),
          senderRank: sanitizeText(msg.senderRank, 'مغامر', 18),
          text,
          isQuick: Boolean(msg.isQuick),
          timestamp: now,
        };
        setRoomMessages((prev) => {
          const next = [...prev, chatMsg].slice(-150);
          roomMessagesRef.current = next;
          return next;
        });
        hostBroadcast({ type: 'chat:message', message: chatMsg });
      }
    },
    [hostBroadcast, syncHostRoomState, triggerKoAnnouncement]
  );

  const createPeerRoom = useCallback(
    (params: { roomName: string; arenaId: ArenaId; avatar: AvatarConfig; maxHp: number; weaponLevel: number }) => {
      cleanupPeer();
      setRoomError('');

      const code = generateShortRoomCode();
      const hostPeerId = toPeerIdFromRoomCode(code);
      const safeAvatar = sanitizeAvatar(params.avatar, params.avatar);
      const maxHp = clamp(Math.round(finiteOr(params.maxHp, 220)), 120, 600);
      const weaponLevel = clamp(Math.round(finiteOr(params.weaponLevel, 1)), 1, 5);
      const roomName = sanitizeText(params.roomName, `حلبة ${safeAvatar.name}`, 32);
      const arenaId = sanitizeArenaId(params.arenaId);
      const spawn = spawnPositionForIndex(0);

      let peer: Peer;
      try {
        peer = new Peer(hostPeerId, {
          debug: 0,
          config: { iceServers: resolveIceServers() },
        });
      } catch {
        setRoomError('تعذر تهيئة PeerJS لإنشاء غرفة P2P.');
        return;
      }

      peerRef.current = peer;
      peerRoleRef.current = 'host';
      setConnectionMode('p2p_peer');

      const hostId = 'p2p_host';
      setPlayerId(hostId);

      const hostFighter: OnlineFighterSnapshot = {
        id: hostId,
        name: safeAvatar.name,
        avatar: safeAvatar,
        weaponLevel,
        x: spawn.x,
        y: 0,
        z: spawn.z,
        yaw: spawn.yaw,
        hp: maxHp,
        maxHp,
        energy: 100,
        animState: 'idle',
        animTimer: 0,
        comboStep: 0,
        shieldActive: false,
        overdriveActive: false,
        kills: 0,
      };

      const initialRoom: OnlineRoomSummary = {
        id: hostPeerId,
        code,
        name: roomName,
        arenaId,
        hostName: safeAvatar.name,
        playerCount: 1,
        maxPlayers: 4,
        status: 'open',
      };

      const welcomeMsg: ChatMessage = {
        id: `sys_${Date.now().toString(36)}`,
        channel: 'room',
        roomCode: code,
        senderId: 'system',
        senderName: 'النظام',
        senderRank: 'مشرف',
        text: `تم إنشاء غرفة P2P (${roomName}) — كود الانضمام: ${code}`,
        isSystem: true,
        timestamp: Date.now(),
      };

      hostRoomRef.current = initialRoom;
      hostFightersRef.current = new Map([[hostId, hostFighter]]);
      setRooms([initialRoom]);
      setRoomMessages([welcomeMsg]);
      roomMessagesRef.current = [welcomeMsg];

      peer.on('open', () => {
        setConnected(true);
        setActiveRoom(initialRoom);
        setRoomFighters([hostFighter]);
        setOnlinePlayers(1);
      });

      peer.on('connection', (conn) => {
        const guestPeerId = conn.peer;
        conn.on('data', (raw) => {
          if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
          const msg = raw as Record<string, unknown>;

          if (msg.type === 'p2p:hello') {
            if (hostFightersRef.current.size >= (hostRoomRef.current?.maxPlayers || 4)) {
              try {
                conn.send({ type: 'room:error', message: 'الغرفة ممتلئة حالياً.' });
                conn.close();
              } catch {
                // ignore
              }
              return;
            }

            peerConnsRef.current.set(guestPeerId, conn);
            const guestAvatar = sanitizeAvatar(msg.avatar, safeAvatar);
            const guestMaxHp = clamp(Math.round(finiteOr(msg.maxHp, 220)), 120, 600);
            const guestWeaponLv = clamp(Math.round(finiteOr(msg.weaponLevel, 1)), 1, 5);
            const guestSpawn = spawnPositionForIndex(hostFightersRef.current.size);

            const guestFighter: OnlineFighterSnapshot = {
              id: guestPeerId,
              name: guestAvatar.name,
              avatar: guestAvatar,
              weaponLevel: guestWeaponLv,
              x: guestSpawn.x,
              y: 0,
              z: guestSpawn.z,
              yaw: guestSpawn.yaw,
              hp: guestMaxHp,
              maxHp: guestMaxHp,
              energy: 100,
              animState: 'idle',
              animTimer: 0,
              comboStep: 0,
              shieldActive: false,
              overdriveActive: false,
              kills: 0,
            };

            hostFightersRef.current.set(guestPeerId, guestFighter);
            const joinChat: ChatMessage = {
              id: `sys_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
              channel: 'room',
              roomCode: code,
              senderId: 'system',
              senderName: 'النظام',
              senderRank: 'مشرف',
              text: `انضم ${guestFighter.name} عبر اتصال P2P مباشر!`,
              isSystem: true,
              timestamp: Date.now(),
            };
            const updatedHist = [...roomMessagesRef.current, joinChat].slice(-150);
            roomMessagesRef.current = updatedHist;
            setRoomMessages(updatedHist);

            const fighters = Array.from(hostFightersRef.current.values());
            const updatedRoom: OnlineRoomSummary = {
              ...(hostRoomRef.current || initialRoom),
              playerCount: fighters.length,
              status: fighters.length >= 2 ? 'fighting' : 'open',
            };
            hostRoomRef.current = updatedRoom;

            try {
              conn.send({
                type: 'room:joined',
                playerId: guestPeerId,
                room: updatedRoom,
                fighters,
                roomHistory: updatedHist,
              });
            } catch {
              // ignore
            }
            syncHostRoomState();
            hostBroadcast({ type: 'chat:message', message: joinChat }, guestPeerId);
            return;
          }

          handleHostInboundAction(guestPeerId, msg);
        });

        conn.on('close', () => {
          peerConnsRef.current.delete(guestPeerId);
          if (hostFightersRef.current.has(guestPeerId)) {
            hostFightersRef.current.delete(guestPeerId);
            hostBroadcast({ type: 'player:left', playerId: guestPeerId });
            syncHostRoomState();
          }
        });

        conn.on('error', () => {
          peerConnsRef.current.delete(guestPeerId);
        });
      });

      peer.on('error', (err) => {
        setRoomError(
          err?.type === 'unavailable-id'
            ? 'الرمز مستخدم بالفعل، حاول إنشاء غرفة جديدة.'
            : `خطأ في اتصال P2P (${err?.type || 'network'}). تأكد من الاتصال بالإنترنت.`
        );
      });
    },
    [cleanupPeer, handleHostInboundAction, hostBroadcast, syncHostRoomState]
  );

  const joinPeerRoom = useCallback(
    (params: { codeOrId: string; avatar: AvatarConfig; maxHp: number; weaponLevel: number }) => {
      const rawCode = params.codeOrId.trim().toUpperCase();
      if (!rawCode) {
        setRoomError('يرجى إدخال كود الغرفة أولاً.');
        return;
      }

      cleanupPeer();
      setRoomError('');

      const targetPeerId = rawCode.startsWith(PEER_PREFIX.toUpperCase())
        ? `${PEER_PREFIX}${rawCode.slice(PEER_PREFIX.length)}`
        : toPeerIdFromRoomCode(rawCode);

      let peer: Peer;
      try {
        peer = new Peer({
          debug: 0,
          config: { iceServers: resolveIceServers() },
        });
      } catch {
        setRoomError('تعذر تشغيل PeerJS في المتصفح.');
        return;
      }

      peerRef.current = peer;
      peerRoleRef.current = 'guest';
      setConnectionMode('p2p_peer');

      peerConnectTimerRef.current = window.setTimeout(() => {
        if (!hostConnRef.current?.open) {
          setRoomError(
            'انتهت مهلة الاتصال بالغرفة. تحقق من كود الغرفة وتأكد أن المضيف ما زال داخل الغرفة.'
          );
          cleanupPeer();
        }
      }, 12000);

      peer.on('open', (myPeerId) => {
        setPlayerId(myPeerId);
        const conn = peer.connect(targetPeerId, { reliable: true });
        hostConnRef.current = conn;

        conn.on('open', () => {
          if (peerConnectTimerRef.current) {
            window.clearTimeout(peerConnectTimerRef.current);
            peerConnectTimerRef.current = null;
          }
          setConnected(true);
          conn.send({
            type: 'p2p:hello',
            avatar: sanitizeAvatar(params.avatar, params.avatar),
            maxHp: clamp(Math.round(finiteOr(params.maxHp, 220)), 120, 600),
            weaponLevel: clamp(Math.round(finiteOr(params.weaponLevel, 1)), 1, 5),
          });
        });

        conn.on('data', (raw) => {
          if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
          const msg = raw as Record<string, unknown>;
          const type = String(msg.type || '');

          if (type === 'room:joined') {
            setRoomError('');
            setActiveRoom(msg.room as OnlineRoomSummary);
            setRoomFighters((msg.fighters as OnlineFighterSnapshot[]) || []);
            setOnlinePlayers(((msg.fighters as OnlineFighterSnapshot[]) || []).length || 2);
            if (Array.isArray(msg.roomHistory)) {
              setRoomMessages((msg.roomHistory as ChatMessage[]).slice(-150));
            }
          } else if (type === 'room:state') {
            const r = msg.room as OnlineRoomSummary;
            const fs = (msg.fighters as OnlineFighterSnapshot[]) || [];
            setActiveRoom(r);
            setRoomFighters(fs);
            setOnlinePlayers(Math.max(1, fs.length));
          } else if (type === 'player:delta') {
            const updated = msg.fighter as OnlineFighterSnapshot;
            if (!updated) return;
            setRoomFighters((prev) =>
              prev.some((f) => f.id === updated.id)
                ? prev.map((f) => (f.id === updated.id ? updated : f))
                : [...prev, updated]
            );
          } else if (type === 'player:left') {
            const leftId = String(msg.playerId || '');
            setRoomFighters((prev) => prev.filter((f) => f.id !== leftId));
          } else if (type === 'player:damaged') {
            damageListenerRef.current?.({
              attackerId: String(msg.attackerId || ''),
              targetId: String(msg.targetId || ''),
              damage: Number(msg.damage) || 0,
              critical: Boolean(msg.critical),
              hp: Number(msg.hp) || 0,
              knockX: Number(msg.knockX) || 0,
              knockZ: Number(msg.knockZ) || 0,
            });
          } else if (type === 'player:vfx') {
            vfxListenerRef.current?.({
              playerId: String(msg.playerId || ''),
              kind: String(msg.kind || 'slash'),
              x: Number(msg.x) || 0,
              z: Number(msg.z) || 0,
              color: String(msg.color || '#F59E0B'),
              radius: Number(msg.radius) || 4,
            });
          } else if (type === 'player:ko') {
            triggerKoAnnouncement(String(msg.killerName || ''), String(msg.victimName || ''));
          } else if (type === 'chat:message') {
            const chatMsg = msg.message as ChatMessage | undefined;
            if (!chatMsg || !chatMsg.id) return;
            setRoomMessages((prev) =>
              prev.some((m) => m.id === chatMsg.id) ? prev : [...prev, chatMsg].slice(-150)
            );
          } else if (type === 'room:error') {
            setRoomError(String(msg.message || 'تعذر الانضمام إلى الغرفة'));
            cleanupPeer();
          }
        });

        conn.on('close', () => {
          setActiveRoom(null);
          setRoomFighters([]);
          setRoomError('انقطع الاتصال بالمضيف أو أُغلقت الغرفة.');
          cleanupPeer();
        });

        conn.on('error', () => {
          setRoomError('فشل الاتصال بالمضيف عبر P2P.');
        });
      });

      peer.on('error', (err) => {
        setRoomError(
          err?.type === 'peer-unavailable'
            ? 'لم يتم العثور على غرفة بهذا الكود. تأكد من كتابة الرمز الصحيح.'
            : `تعذر الانضمام عبر PeerJS (${err?.type || 'error'}).`
        );
        cleanupPeer();
      });
    },
    [cleanupPeer, triggerKoAnnouncement]
  );

  const refreshRooms = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      sendWs({ type: 'rooms:list' });
    } else if (hostRoomRef.current) {
      setRooms([hostRoomRef.current]);
    }
  }, [sendWs]);

  const createRoom = useCallback(
    (params: { roomName: string; arenaId: ArenaId; avatar: AvatarConfig; maxHp: number; weaponLevel: number }) => {
      setRoomError('');
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        sendWs({ type: 'room:create', ...params });
        return;
      }
      createPeerRoom(params);
    },
    [sendWs, createPeerRoom]
  );

  const joinRoom = useCallback(
    (params: { codeOrId: string; avatar: AvatarConfig; maxHp: number; weaponLevel: number }) => {
      setRoomError('');
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        sendWs({ type: 'room:join', ...params });
        return;
      }
      joinPeerRoom(params);
    },
    [sendWs, joinPeerRoom]
  );

  const leaveRoom = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      sendWs({ type: 'room:leave' });
    }
    cleanupPeer();
    setActiveRoom(null);
    setRoomFighters([]);
    setRooms([]);
  }, [sendWs, cleanupPeer]);

  const joinDimension = useCallback(
    (params: {
      code: string;
      avatar: AvatarConfig;
      weaponLevel: number;
      x: number;
      y: number;
      z: number;
      yaw: number;
      regionName?: string;
    }) => {
      const cleanCode = sanitizeDimensionCode(params.code);
      setDimensionError('');
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        sendWs({
          type: 'dimension:join',
          ...params,
          code: cleanCode,
        });
      } else {
        setActiveDimension(cleanCode);
        setDimensionExplorers([]);
      }
    },
    [sendWs]
  );

  const leaveDimension = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      sendWs({ type: 'dimension:leave' });
    }
    setActiveDimension(null);
    setDimensionExplorers([]);
    setDimensionMessages([]);
    setDimensionError('');
  }, [sendWs]);

  const sendDimensionState = useCallback(
    (state: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      animState: OnlineFighterSnapshot['animState'];
      animTimer: number;
      regionName?: string;
    }) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        sendWs({ type: 'dimension:state', ...state });
      }
    },
    [sendWs]
  );

  const sendChatMessage = useCallback(
    (
      channel: 'world' | 'room' | 'dimension',
      text: string,
      senderName: string,
      senderRank: string,
      isQuick = false
    ) => {
      const clean = text.trim().slice(0, 180);
      if (!clean) return;

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        sendWs({
          type: channel === 'dimension' ? 'dimension:chat' : 'chat:send',
          channel,
          text: clean,
          senderName,
          senderRank,
          isQuick,
        });
        return;
      }

      if (channel === 'room') {
        if (peerRoleRef.current === 'host') {
          handleHostInboundAction('p2p_host', {
            type: 'chat:send',
            channel: 'room',
            text: clean,
            senderName,
            senderRank,
            isQuick,
          });
          return;
        }
        if (peerRoleRef.current === 'guest' && hostConnRef.current?.open) {
          hostConnRef.current.send({
            type: 'chat:send',
            channel: 'room',
            text: clean,
            senderName,
            senderRank,
            isQuick,
          });
          return;
        }
      }

      // World or local fallback via BroadcastChannel + localStorage buffer
      const localMsg: ChatMessage = {
        id: `lmsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        channel,
        senderId: playerId || 'local_hero',
        senderName,
        senderRank,
        text: clean,
        timestamp: Date.now(),
        isQuick,
      };
      if (channel === 'room') {
        setRoomMessages((prev) => [...prev, localMsg].slice(-150));
      } else {
        setWorldMessages((prev) => {
          const next = [...prev, localMsg].slice(-150);
          saveLocalWorldChat(next);
          return next;
        });
      }
      try {
        broadcastRef.current?.postMessage({ type: 'chat:message', message: localMsg });
      } catch {
        // Ignore broadcast error
      }
    },
    [playerId, sendWs, handleHostInboundAction]
  );

  const sendPlayerState = useCallback(
    (state: Record<string, unknown>) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        sendWs({ type: 'player:state', ...state });
        return;
      }
      if (peerRoleRef.current === 'host') {
        handleHostInboundAction('p2p_host', { type: 'player:state', ...state });
      } else if (peerRoleRef.current === 'guest' && hostConnRef.current?.open) {
        hostConnRef.current.send({ type: 'player:state', ...state });
      }
    },
    [sendWs, handleHostInboundAction]
  );

  const sendPlayerHit = useCallback(
    (payload: { targetId: string; damage: number; critical: boolean; knockX: number; knockZ: number }) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        sendWs({ type: 'player:hit', ...payload });
        return;
      }
      if (peerRoleRef.current === 'host') {
        handleHostInboundAction('p2p_host', { type: 'player:hit', ...payload });
      } else if (peerRoleRef.current === 'guest' && hostConnRef.current?.open) {
        hostConnRef.current.send({ type: 'player:hit', ...payload });
      }
    },
    [sendWs, handleHostInboundAction]
  );

  const sendPlayerVfx = useCallback(
    (payload: { kind: string; x: number; z: number; color: string; radius: number }) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        sendWs({ type: 'player:vfx', ...payload });
        return;
      }
      if (peerRoleRef.current === 'host') {
        handleHostInboundAction('p2p_host', { type: 'player:vfx', ...payload });
      } else if (peerRoleRef.current === 'guest' && hostConnRef.current?.open) {
        hostConnRef.current.send({ type: 'player:vfx', ...payload });
      }
    },
    [sendWs, handleHostInboundAction]
  );

  const setCombatListeners = useCallback(
    (
      onDamage: ((ev: OnlineDamageEvent) => void) | null,
      onVfx: ((ev: OnlineVfxEvent) => void) | null
    ) => {
      damageListenerRef.current = onDamage;
      vfxListenerRef.current = onVfx;
    },
    []
  );

  const importCloudChatHistory = useCallback((history: ChatMessage[]) => {
    if (!Array.isArray(history) || history.length === 0) return;
    const worldOnly = history.filter((m) => m && m.id && m.channel !== 'room').slice(-150);
    const roomOnly = history.filter((m) => m && m.id && m.channel === 'room').slice(-150);
    if (worldOnly.length > 0) {
      setWorldMessages((prev) => {
        const merged = new Map<string, ChatMessage>();
        for (const m of prev) merged.set(m.id, m);
        for (const m of worldOnly) merged.set(m.id, m);
        const next = Array.from(merged.values())
          .sort((a, b) => a.timestamp - b.timestamp)
          .slice(-150);
        saveLocalWorldChat(next);
        return next;
      });
    }
    if (roomOnly.length > 0) {
      setRoomMessages((prev) => {
        const merged = new Map<string, ChatMessage>();
        for (const m of prev) merged.set(m.id, m);
        for (const m of roomOnly) merged.set(m.id, m);
        return Array.from(merged.values())
          .sort((a, b) => a.timestamp - b.timestamp)
          .slice(-150);
      });
    }
  }, []);

  const getAllChatHistory = useCallback((): ChatMessage[] => {
    const merged = new Map<string, ChatMessage>();
    for (const m of worldMessagesRef.current) merged.set(m.id, m);
    for (const m of roomMessagesRef.current) merged.set(m.id, m);
    return Array.from(merged.values())
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-150);
  }, []);

  return {
    connected,
    connectionMode,
    customServerUrl,
    setCustomServerUrl,
    playerId,
    onlinePlayers,
    rooms,
    activeRoom,
    roomFighters,
    roomError,
    activeDimension,
    dimensionExplorers,
    dimensionMessages,
    dimensionError,
    koAnnouncement,
    leaderboard,
    worldMessages,
    roomMessages,
    refreshRooms,
    createRoom,
    joinRoom,
    leaveRoom,
    joinDimension,
    leaveDimension,
    sendDimensionState,
    sendChatMessage,
    sendPlayerState,
    sendPlayerHit,
    sendPlayerVfx,
    setCombatListeners,
    fetchLeaderboard,
    reportLeaderboard,
    importCloudChatHistory,
    getAllChatHistory,
  };
}
