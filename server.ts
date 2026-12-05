import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  ArenaId,
  ArmorStyle,
  AuraStyle,
  AvatarConfig,
  BackGearStyle,
  BodyBuild,
  ChatMessage,
  HeadStyle,
  LeaderboardEntry,
  OnlineFighterSnapshot,
  OnlineRoomSummary,
  WeaponId,
} from './src/types/game';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rawPort = Number(process.env.PORT);
const PORT =
  Number.isFinite(rawPort) && rawPort >= 1 && rawPort <= 65535 ? Math.floor(rawPort) : 3000;
const IS_PRODUCTION =
  process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

// Ephemeral in-memory fallback secret when env var is absent (never hardcoded static string)
const RUNTIME_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
function getSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET;
  return fromEnv && fromEnv.length >= 16 ? fromEnv : RUNTIME_SESSION_SECRET;
}

const DATA_DIR = path.resolve(__dirname, 'data');
const ACCOUNTS_FILE = path.resolve(DATA_DIR, 'accounts.json');

const VALID_ARENAS = new Set<ArenaId>([
  'obsidian_citadel',
  'magma_caldera',
  'glacier_spire',
  'sunstone_dunes',
  'celestial_sanctuary',
  'abyssal_colosseum',
  'soul_sanctum_abyss',
]);

const VALID_WEAPONS = new Set<WeaponId>([
  'vanguard_sword',
  'shadow_daggers',
  'storm_hammer',
  'dragon_spear',
  'solar_bow',
  'void_staff',
  'arcane_tome',
  'crimson_wand',
  'radiant_scepter',
  'astral_censer',
  'bastion_mace',
  'aegis_greatshield',
  'soul_reaver_scythe',
  'celestial_halberd',
  'chrono_twinblades',
  'abyssal_greatsword',
  'astral_grimoire',
  'eclipse_catalyst',
  'phoenix_totem_staff',
  'immortal_prism_shield',
]);

const VALID_BUILDS = new Set<BodyBuild>(['agile', 'balanced', 'heavy']);
const VALID_HEAD_STYLES = new Set<HeadStyle>([
  'spiky_hair',
  'knight_helm',
  'shadow_hood',
  'war_crown',
  'tech_visor',
  'horned_helm',
  'phoenix_crest',
  'void_mask',
  'royal_crown_helm',
]);
const VALID_ARMOR_STYLES = new Set<ArmorStyle>([
  'tunic',
  'plate',
  'mystic',
  'titan_mail',
  'nomad_cloak',
  'dragon_scale',
  'arcane_robe',
  'paladin_aegis',
]);
const VALID_BACK_GEARS = new Set<BackGearStyle>([
  'none',
  'battle_cape',
  'energy_wings',
  'back_scabbard',
  'flame_halo',
  'frost_wings',
  'war_banner',
  'arcane_orbit',
]);
const VALID_AURA_STYLES = new Set<AuraStyle>([
  'none',
  'ember_sparks',
  'frost_mist',
  'royal_gold',
  'void_pulse',
]);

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

function finiteOr(value: unknown, fallback: number): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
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
  return typeof raw === 'string' && VALID_ARENAS.has(raw as ArenaId)
    ? (raw as ArenaId)
    : 'obsidian_citadel';
}

function sanitizeWeaponId(raw: unknown): WeaponId {
  return typeof raw === 'string' && VALID_WEAPONS.has(raw as WeaponId)
    ? (raw as WeaponId)
    : 'vanguard_sword';
}

export function sanitizeDimensionCode(raw: unknown): string {
  const cleaned = String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
  return cleaned.length >= 2 ? cleaned : 'ETHERIA-PRIME';
}

function sanitizeAvatar(raw: unknown, fallback: AvatarConfig): AvatarConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const src = raw as Partial<AvatarConfig>;
  const name = sanitizeText(src.name, fallback.name, 22);
  const title = sanitizeText(src.title, fallback.title, 28);
  const weaponId = sanitizeWeaponId(src.weaponId);

  const safeStats = {
    str: clamp(Math.round(finiteOr(src.stats?.str, fallback.stats.str)), 1, 250),
    agi: clamp(Math.round(finiteOr(src.stats?.agi, fallback.stats.agi)), 1, 250),
    vit: clamp(Math.round(finiteOr(src.stats?.vit, fallback.stats.vit)), 1, 250),
    int: clamp(Math.round(finiteOr(src.stats?.int, fallback.stats.int)), 1, 250),
    def: clamp(Math.round(finiteOr(src.stats?.def, fallback.stats.def)), 1, 250),
    dex: clamp(Math.round(finiteOr(src.stats?.dex, fallback.stats.dex)), 1, 250),
    spr: clamp(Math.round(finiteOr(src.stats?.spr, fallback.stats.spr)), 1, 250),
    lck: clamp(Math.round(finiteOr(src.stats?.lck, fallback.stats.lck)), 1, 250),
  };

  const sanitizePowerId = (p: unknown, fb: AvatarConfig['powerId']): AvatarConfig['powerId'] => {
    const cleaned = sanitizeText(p, String(fb), 44).replace(/[^a-zA-Z0-9_-]/g, '');
    return (cleaned || fb) as AvatarConfig['powerId'];
  };

  return {
    ...fallback,
    name,
    title,
    build:
      typeof src.build === 'string' && VALID_BUILDS.has(src.build as BodyBuild)
        ? (src.build as BodyBuild)
        : fallback.build,
    heightScale: clamp(finiteOr(src.heightScale, fallback.heightScale), 0.85, 1.2),
    shoulderScale: clamp(finiteOr(src.shoulderScale, fallback.shoulderScale), 0.85, 1.25),
    skinTone: sanitizeColor(src.skinTone, fallback.skinTone),
    headStyle:
      typeof src.headStyle === 'string' && VALID_HEAD_STYLES.has(src.headStyle as HeadStyle)
        ? (src.headStyle as HeadStyle)
        : fallback.headStyle,
    helmetColor: sanitizeColor(src.helmetColor, fallback.helmetColor),
    eyeGlow: sanitizeColor(src.eyeGlow, fallback.eyeGlow),
    armorStyle:
      typeof src.armorStyle === 'string' && VALID_ARMOR_STYLES.has(src.armorStyle as ArmorStyle)
        ? (src.armorStyle as ArmorStyle)
        : fallback.armorStyle,
    primaryColor: sanitizeColor(src.primaryColor, fallback.primaryColor),
    secondaryColor: sanitizeColor(src.secondaryColor, fallback.secondaryColor),
    accentColor: sanitizeColor(src.accentColor, fallback.accentColor),
    backGear:
      typeof src.backGear === 'string' && VALID_BACK_GEARS.has(src.backGear as BackGearStyle)
        ? (src.backGear as BackGearStyle)
        : fallback.backGear,
    auraStyle:
      typeof src.auraStyle === 'string' && VALID_AURA_STYLES.has(src.auraStyle as AuraStyle)
        ? (src.auraStyle as AuraStyle)
        : fallback.auraStyle,
    weaponId,
    powerId: sanitizePowerId(src.powerId, fallback.powerId),
    secondaryPowerId: sanitizePowerId(src.secondaryPowerId, fallback.secondaryPowerId),
    powerSlots:
      Array.isArray(src.powerSlots) && src.powerSlots.length === 4
        ? (src.powerSlots.map((p, idx) =>
            sanitizePowerId(p, fallback.powerSlots[idx])
          ) as AvatarConfig['powerSlots'])
        : fallback.powerSlots,
    stats: safeStats,
  };
}

// =========================================================================
// Server Accounts DB (Username or Email + Password + Dimension Code)
// =========================================================================

interface StoredAccount {
  id: string;
  username: string;
  usernameLower: string;
  email: string | null;
  emailLower: string | null;
  passwordSalt: string;
  passwordHash: string;
  dimensionCode: string;
  rating: number;
  wins: number;
  profile: Record<string, unknown> | null;
  createdAt: number;
  updatedAt: number;
}

interface PublicAccountSummary {
  id: string;
  username: string;
  email: string | null;
  dimensionCode: string;
  createdAt: number;
  updatedAt: number;
}

const accountsById = new Map<string, StoredAccount>();
const revokedTokens = new Map<string, number>();

function assertDataPathSafe(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Unsafe data path rejected');
  }
  return resolved;
}

function loadAccountsFromDisk() {
  try {
    const safePath = assertDataPathSafe(ACCOUNTS_FILE);
    if (!fs.existsSync(safePath)) return;
    const raw = fs.readFileSync(safePath, 'utf-8');
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return;
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const acc = item as Partial<StoredAccount>;
      if (
        typeof acc.id === 'string' &&
        typeof acc.username === 'string' &&
        typeof acc.usernameLower === 'string' &&
        typeof acc.passwordHash === 'string' &&
        typeof acc.passwordSalt === 'string'
      ) {
        accountsById.set(acc.id, {
          id: acc.id,
          username: acc.username,
          usernameLower: acc.usernameLower,
          email: typeof acc.email === 'string' ? acc.email : null,
          emailLower: typeof acc.emailLower === 'string' ? acc.emailLower : null,
          passwordSalt: acc.passwordSalt,
          passwordHash: acc.passwordHash,
          dimensionCode: sanitizeDimensionCode(acc.dimensionCode),
          rating: clamp(Math.round(finiteOr(acc.rating, 1000)), 800, 3200),
          wins: clamp(Math.round(finiteOr(acc.wins, 0)), 0, 100000),
          profile: acc.profile && typeof acc.profile === 'object' ? acc.profile : null,
          createdAt: typeof acc.createdAt === 'number' ? acc.createdAt : Date.now(),
          updatedAt: typeof acc.updatedAt === 'number' ? acc.updatedAt : Date.now(),
        });
      }
    }
  } catch {
    // Non-fatal on cold start
  }
}

function persistAccountsToDisk() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const safePath = assertDataPathSafe(ACCOUNTS_FILE);
    const tmpPath = assertDataPathSafe(`${ACCOUNTS_FILE}.tmp`);
    const list = Array.from(accountsById.values());
    fs.writeFileSync(tmpPath, JSON.stringify(list), 'utf-8');
    fs.renameSync(tmpPath, safePath);
  } catch {
    // Keep server operational even if disk is read-only
  }
}

function toPublicAccount(acc: StoredAccount): PublicAccountSummary {
  return {
    id: acc.id,
    username: acc.username,
    email: acc.email,
    dimensionCode: acc.dimensionCode,
    createdAt: acc.createdAt,
    updatedAt: acc.updatedAt,
  };
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyPassword(password: string, saltHex: string, expectedHex: string): boolean {
  const actualBuf = Buffer.from(hashPassword(password, saltHex), 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function signSessionToken(accountId: string): string {
  const payloadObj = {
    sub: accountId,
    jti: crypto.randomBytes(12).toString('hex'),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifySessionToken(token: string): { account: StoredAccount; jti: string; exp: number } | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  const bufA = Buffer.from(providedSig, 'utf-8');
  const bufB = Buffer.from(expectedSig, 'utf-8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      sub?: string;
      jti?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.jti || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    if (revokedTokens.has(parsed.jti)) return null;
    const account = accountsById.get(parsed.sub);
    if (!account) return null;
    return { account, jti: parsed.jti, exp: parsed.exp };
  } catch {
    return null;
  }
}

function extractBearerToken(req: express.Request): string {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function isValidUsername(raw: string): boolean {
  return /^[a-zA-Z0-9_\u0600-\u06FF.-]{2,24}$/.test(raw);
}

function isValidEmail(raw: string): boolean {
  return /^[^\s@]{1,64}@[^\s@]{1,120}\.[^\s@]{2,24}$/.test(raw) && raw.length <= 160;
}

function sanitizeStoredProfile(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;
  return {
    ...src,
    gold: clamp(Math.round(finiteOr(src.gold, 300)), 0, 250000),
    gems: clamp(Math.round(finiteOr(src.gems, 20)), 0, 25000),
    guildMarks: clamp(Math.round(finiteOr(src.guildMarks, 0)), 0, 50000),
    level: clamp(Math.round(finiteOr(src.level, 1)), 1, 120),
    xp: clamp(Math.round(finiteOr(src.xp, 0)), 0, 500000),
    rating: clamp(Math.round(finiteOr(src.rating, 1000)), 800, 3200),
    wins: clamp(Math.round(finiteOr(src.wins, 0)), 0, 100000),
    losses: clamp(Math.round(finiteOr(src.losses, 0)), 0, 100000),
    warriorChests: clamp(Math.round(finiteOr(src.warriorChests, 0)), 0, 99),
    mythicChests: clamp(Math.round(finiteOr(src.mythicChests, 0)), 0, 99),
    dungeonKeys: clamp(Math.round(finiteOr(src.dungeonKeys, 1)), 0, 99),
    sharpeningStones: clamp(Math.round(finiteOr(src.sharpeningStones, 0)), 0, 250),
    unspentStatPoints: clamp(Math.round(finiteOr(src.unspentStatPoints, 0)), 0, 400),
    weaponSheathed: Boolean(src.weaponSheathed),
    localJsonImported: Boolean(src.localJsonImported),
    bannedCities: Array.isArray(src.bannedCities)
      ? src.bannedCities.filter((id): id is string => typeof id === 'string').slice(0, 64)
      : [],
    cityCrimeBounties:
      src.cityCrimeBounties && typeof src.cityCrimeBounties === 'object' && !Array.isArray(src.cityCrimeBounties)
        ? src.cityCrimeBounties
        : {},
    weaponInfusions:
      src.weaponInfusions && typeof src.weaponInfusions === 'object' && !Array.isArray(src.weaponInfusions)
        ? src.weaponInfusions
        : {},
    weaponFusions:
      src.weaponFusions && typeof src.weaponFusions === 'object' && !Array.isArray(src.weaponFusions)
        ? src.weaponFusions
        : {},
  };
}

function findAccountByIdentifier(identifier: string): StoredAccount | null {
  const key = identifier.trim().toLowerCase();
  if (!key) return null;
  for (const acc of accountsById.values()) {
    if (acc.usernameLower === key || (acc.emailLower && acc.emailLower === key)) {
      return acc;
    }
  }
  return null;
}

// =========================================================================
// Live Multiplayer Rooms & Isolated Open-World Dimension Realms
// =========================================================================

interface ServerPlayer {
  id: string;
  ws: WebSocket;
  isAlive: boolean;
  roomId: string | null;
  dimensionCode: string | null;
  snapshot: OnlineFighterSnapshot;
  dimensionRegion: string;
  lastHitSentAt: number;
  lastChatSentAt: number;
  respawnTimer: ReturnType<typeof setTimeout> | null;
}

interface ServerRoom {
  id: string;
  code: string;
  name: string;
  arenaId: ArenaId;
  hostName: string;
  maxPlayers: number;
  players: Map<string, ServerPlayer>;
  messages: ChatMessage[];
  createdAt: number;
}

export interface DimensionExplorerSnapshot {
  id: string;
  name: string;
  avatar: AvatarConfig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  animState: OnlineFighterSnapshot['animState'];
  animTimer: number;
  weaponLevel: number;
  regionName: string;
  dimensionCode: string;
}

interface ServerDimension {
  code: string;
  explorers: Map<string, ServerPlayer>;
  messages: ChatMessage[];
  createdAt: number;
}

const rooms = new Map<string, ServerRoom>();
const dimensions = new Map<string, ServerDimension>();
const players = new Map<string, ServerPlayer>();
const worldChatHistory: ChatMessage[] = [];

function pushWorldChat(msg: ChatMessage) {
  worldChatHistory.push(msg);
  if (worldChatHistory.length > 50) {
    worldChatHistory.shift();
  }
}

function broadcastAll(payload: unknown) {
  for (const p of players.values()) {
    sendJson(p.ws, payload);
  }
}

const leaderboard: LeaderboardEntry[] = [
  {
    id: 'champ_omar',
    name: 'عمر الأسطوري',
    rankTitle: 'الأسطوري',
    rating: 1920,
    wins: 94,
    weaponId: 'dragon_spear',
    championId: 'champ_omar',
  },
  {
    id: 'champ_sara',
    name: 'سارة الشمس',
    rankTitle: 'البلاتيني',
    rating: 1680,
    wins: 68,
    weaponId: 'solar_bow',
    championId: 'champ_sara',
  },
  {
    id: 'champ_khalid',
    name: 'خالد الصاعقة',
    rankTitle: 'الذهبي',
    rating: 1460,
    wins: 47,
    weaponId: 'storm_hammer',
    championId: 'champ_khalid',
  },
  {
    id: 'champ_layla',
    name: 'ليلى الظل',
    rankTitle: 'الفضي',
    rating: 1240,
    wins: 29,
    weaponId: 'shadow_daggers',
    championId: 'champ_layla',
  },
  {
    id: 'champ_zaid',
    name: 'زيد العاصف',
    rankTitle: 'البرونزي',
    rating: 1050,
    wins: 14,
    weaponId: 'vanguard_sword',
    championId: 'champ_zaid',
  },
];

function getRankTitle(rating: number): string {
  if (rating >= 1850) return 'الأسطوري';
  if (rating >= 1600) return 'البلاتيني';
  if (rating >= 1350) return 'الذهبي';
  if (rating >= 1120) return 'الفضي';
  return 'البرونزي';
}

function generateRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const a = letters[Math.floor(Math.random() * letters.length)];
    const b = letters[Math.floor(Math.random() * letters.length)];
    const num = Math.floor(10 + Math.random() * 89);
    const candidate = `${a}${b}-${num}`;
    const exists = Array.from(rooms.values()).some((r) => r.code === candidate);
    if (!exists) return candidate;
  }
  return `AR-${Math.floor(100 + Math.random() * 899)}`;
}

function getRoomSummaries(): OnlineRoomSummary[] {
  return Array.from(rooms.values())
    .filter((r) => r.players.size > 0)
    .map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      arenaId: r.arenaId,
      playerCount: r.players.size,
      maxPlayers: r.maxPlayers,
      hostName: r.hostName,
      status: r.players.size >= 2 ? 'fighting' : 'open',
    }));
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: ServerRoom, payload: unknown, excludeId?: string) {
  for (const [pid, p] of room.players.entries()) {
    if (excludeId && pid === excludeId) continue;
    sendJson(p.ws, payload);
  }
}

function broadcastRoomState(room: ServerRoom) {
  const fighters = Array.from(room.players.values()).map((p) => p.snapshot);
  broadcastRoom(room, {
    type: 'room:state',
    room: {
      id: room.id,
      code: room.code,
      name: room.name,
      arenaId: room.arenaId,
      playerCount: room.players.size,
      maxPlayers: room.maxPlayers,
      hostName: room.hostName,
      status: room.players.size >= 2 ? 'fighting' : 'open',
    },
    fighters,
  });
}

function leaveCurrentRoom(player: ServerPlayer) {
  if (player.respawnTimer) {
    clearTimeout(player.respawnTimer);
    player.respawnTimer = null;
  }
  if (!player.roomId) return;
  const room = rooms.get(player.roomId);
  player.roomId = null;
  if (!room) return;
  room.players.delete(player.id);
  if (room.players.size === 0) {
    rooms.delete(room.id);
  } else {
    broadcastRoom(room, { type: 'player:left', playerId: player.id });
    broadcastRoomState(room);
  }
}

function toDimensionExplorer(p: ServerPlayer, code: string): DimensionExplorerSnapshot {
  return {
    id: p.id,
    name: p.snapshot.name,
    avatar: p.snapshot.avatar,
    x: p.snapshot.x,
    y: p.snapshot.y,
    z: p.snapshot.z,
    yaw: p.snapshot.yaw,
    animState: p.snapshot.animState,
    animTimer: p.snapshot.animTimer,
    weaponLevel: p.snapshot.weaponLevel,
    regionName: p.dimensionRegion,
    dimensionCode: code,
  };
}

function broadcastDimension(dim: ServerDimension, payload: unknown, excludeId?: string) {
  for (const [pid, p] of dim.explorers.entries()) {
    if (excludeId && pid === excludeId) continue;
    sendJson(p.ws, payload);
  }
}

function leaveCurrentDimension(player: ServerPlayer) {
  if (!player.dimensionCode) return;
  const dim = dimensions.get(player.dimensionCode);
  player.dimensionCode = null;
  if (!dim) return;
  dim.explorers.delete(player.id);
  if (dim.explorers.size === 0) {
    dimensions.delete(dim.code);
  } else {
    broadcastDimension(dim, { type: 'dimension:left', playerId: player.id, code: dim.code });
  }
}

function spawnPositionForIndex(idx: number): { x: number; z: number; yaw: number } {
  const angle = (idx * Math.PI * 2) / 4 + Math.PI / 4;
  return {
    x: Math.cos(angle) * 6.5,
    z: Math.sin(angle) * 6.5,
    yaw: Math.atan2(-Math.cos(angle), -Math.sin(angle)),
  };
}

function upsertLeaderboard(entry: {
  id: string;
  name: string;
  rating: number;
  wins: number;
  weaponId: WeaponId;
  rankTitle?: string;
}) {
  const cleanName = sanitizeText(entry.name, 'مقاتل', 24);
  const safeRating = clamp(Math.round(entry.rating), 800, 3200);
  const safeWins = clamp(Math.round(entry.wins), 0, 100000);
  const safeWeapon = sanitizeWeaponId(entry.weaponId);
  const computedTitle = sanitizeText(entry.rankTitle, getRankTitle(safeRating), 22);

  const existing = leaderboard.find((l) => l.id === entry.id);
  if (existing) {
    existing.name = cleanName;
    existing.rating = safeRating;
    existing.wins = safeWins;
    existing.weaponId = safeWeapon;
    existing.rankTitle = getRankTitle(safeRating);
  } else {
    leaderboard.push({
      id: entry.id,
      name: cleanName,
      rankTitle: computedTitle || getRankTitle(safeRating),
      rating: safeRating,
      wins: safeWins,
      weaponId: safeWeapon,
      isLiveUser: true,
    });
  }
  leaderboard.sort((a, b) => b.rating - a.rating);
  if (leaderboard.length > 30) {
    leaderboard.length = 30;
  }
}

function isAllowedOrigin(origin: string | undefined, host: string | undefined): boolean {
  if (!origin) return true; // Same-origin or non-browser client
  try {
    const parsed = new URL(origin);
    if (host && parsed.host === host) return true;
    const hostname = parsed.hostname.toLowerCase();
    if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
    if (
      hostname.endsWith('.usercontent.goog') ||
      hostname.endsWith('.ai.studio') ||
      hostname === 'aistudio.google.com' ||
      hostname.endsWith('.github.io')
    ) {
      return parsed.protocol === 'https:';
    }
    return false;
  } catch {
    return false;
  }
}

async function startServer() {
  loadAccountsFromDisk();

  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Scoped Origin-aware CORS for static & preview builds (never wildcard '*' with auth headers)
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const host = req.headers.host;
    res.setHeader('Vary', 'Origin');
    if (origin && isAllowedOrigin(origin, host)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      onlinePlayers: players.size,
      activeRooms: getRoomSummaries().length,
      activeDimensions: dimensions.size,
      uptimeSec: Math.round(process.uptime()),
      serverDateKey: new Date().toISOString().slice(0, 10),
      serverTimestamp: Date.now(),
      mode: IS_PRODUCTION ? 'production' : 'development',
    });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: getRoomSummaries(), onlinePlayers: players.size });
  });

  app.get('/api/leaderboard', (_req, res) => {
    res.json({ leaderboard });
  });

  // =========================================================================
  // Auth Endpoints (Username OR Email + Password + Dimension Code)
  // =========================================================================

  app.post('/api/auth/register', (req, res) => {
    const body = (req.body || {}) as {
      username?: unknown;
      email?: unknown;
      password?: unknown;
      dimensionCode?: unknown;
      profile?: unknown;
    };
    const rawUsername = sanitizeText(body.username, '', 24);
    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const dimensionCode = sanitizeDimensionCode(body.dimensionCode);

    if (!isValidUsername(rawUsername)) {
      res.status(400).json({
        error: 'اسم الحساب يجب أن يكون بين 2 و 24 حرفاً بدون رموز خاصة محظورة.',
      });
      return;
    }
    if (rawEmail && !isValidEmail(rawEmail)) {
      res.status(400).json({ error: 'صيغة البريد الإلكتروني غير صالحة.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' });
      return;
    }

    const usernameLower = rawUsername.toLowerCase();
    const emailLower = rawEmail ? rawEmail.toLowerCase() : null;
    for (const existing of accountsById.values()) {
      if (existing.usernameLower === usernameLower) {
        res.status(409).json({ error: 'اسم الحساب مستخدم بالفعل، اختر اسماً آخر أو سجّل الدخول.' });
        return;
      }
      if (emailLower && existing.emailLower === emailLower) {
        res.status(409).json({ error: 'البريد الإلكتروني مسجل مسبقاً.' });
        return;
      }
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    const now = Date.now();
    const accountId = `acc_${crypto.randomBytes(8).toString('hex')}`;
    const safeProfile = sanitizeStoredProfile(body.profile);

    const newAcc: StoredAccount = {
      id: accountId,
      username: rawUsername,
      usernameLower,
      email: rawEmail || null,
      emailLower,
      passwordSalt: salt,
      passwordHash,
      dimensionCode,
      rating: clamp(Math.round(finiteOr(safeProfile?.rating, 1000)), 800, 3200),
      wins: clamp(Math.round(finiteOr(safeProfile?.wins, 0)), 0, 100000),
      profile: safeProfile,
      createdAt: now,
      updatedAt: now,
    };

    accountsById.set(accountId, newAcc);
    persistAccountsToDisk();

    const token = signSessionToken(accountId);
    res.status(201).json({
      token,
      account: toPublicAccount(newAcc),
      profile: newAcc.profile,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = (req.body || {}) as {
      identifier?: unknown;
      password?: unknown;
      dimensionCode?: unknown;
    };
    const identifier = sanitizeText(body.identifier, '', 160);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!identifier || !password) {
      res.status(400).json({ error: 'أدخل اسم الحساب أو البريد الإلكتروني وكلمة المرور.' });
      return;
    }

    const acc = findAccountByIdentifier(identifier);
    if (!acc || !verifyPassword(password, acc.passwordSalt, acc.passwordHash)) {
      res.status(401).json({ error: 'بيانات الدخول غير صحيحة.' });
      return;
    }

    if (typeof body.dimensionCode === 'string' && body.dimensionCode.trim().length >= 2) {
      acc.dimensionCode = sanitizeDimensionCode(body.dimensionCode);
      acc.updatedAt = Date.now();
      persistAccountsToDisk();
    }

    const token = signSessionToken(acc.id);
    res.json({
      token,
      account: toPublicAccount(acc),
      profile: acc.profile,
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const token = extractBearerToken(req);
    const verified = verifySessionToken(token);
    if (!verified) {
      res.status(401).json({ error: 'جلسة غير مصرح بها أو منتهية.' });
      return;
    }
    res.json({
      account: toPublicAccount(verified.account),
      profile: verified.account.profile,
      serverDateKey: new Date().toISOString().slice(0, 10),
    });
  });

  app.put('/api/auth/dimension', (req, res) => {
    const token = extractBearerToken(req);
    const verified = verifySessionToken(token);
    if (!verified) {
      res.status(401).json({ error: 'سجّل الدخول أولاً لتحديث كود البُعد.' });
      return;
    }
    const body = (req.body || {}) as { dimensionCode?: unknown };
    verified.account.dimensionCode = sanitizeDimensionCode(body.dimensionCode);
    verified.account.updatedAt = Date.now();
    persistAccountsToDisk();
    res.json({ account: toPublicAccount(verified.account) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    const verified = verifySessionToken(token);
    if (verified) {
      revokedTokens.set(verified.jti, verified.exp);
      // Prune expired revocations periodically
      const now = Date.now();
      for (const [jti, exp] of revokedTokens.entries()) {
        if (exp < now) revokedTokens.delete(jti);
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/cloud-save', (req, res) => {
    const token = extractBearerToken(req);
    const verified = verifySessionToken(token);
    if (!verified) {
      res.status(401).json({ error: 'يرجى تسجيل الدخول لاسترداد الحفظ السحابي.' });
      return;
    }
    res.json({
      account: toPublicAccount(verified.account),
      profile: verified.account.profile,
    });
  });

  app.put('/api/cloud-save', (req, res) => {
    const token = extractBearerToken(req);
    const verified = verifySessionToken(token);
    if (!verified) {
      res.status(401).json({ error: 'يرجى تسجيل الدخول قبل مزامنة الحفظ السحابي.' });
      return;
    }
    const body = (req.body || {}) as { profile?: unknown; dimensionCode?: unknown };
    const safeProfile = sanitizeStoredProfile(body.profile);
    if (!safeProfile) {
      res.status(400).json({ error: 'ملف الحفظ غير صالح.' });
      return;
    }
    verified.account.profile = safeProfile;
    if (typeof body.dimensionCode === 'string' && body.dimensionCode.trim().length >= 2) {
      verified.account.dimensionCode = sanitizeDimensionCode(body.dimensionCode);
    }
    verified.account.updatedAt = Date.now();
    persistAccountsToDisk();
    res.json({
      ok: true,
      account: toPublicAccount(verified.account),
      updatedAt: verified.account.updatedAt,
    });
  });

  // Protected Leaderboard Report (requires authenticated session; prevents rating spoofing)
  app.post('/api/leaderboard/report', (req, res) => {
    const token = extractBearerToken(req);
    const verified = verifySessionToken(token);
    if (!verified) {
      res.status(401).json({ error: 'يتطلب تحديث الصدارة تسجيل الدخول بحساب فعلي.' });
      return;
    }
    const body = (req.body || {}) as {
      name?: unknown;
      rating?: unknown;
      wins?: unknown;
      weaponId?: unknown;
      rankTitle?: unknown;
      localJsonImported?: unknown;
    };
    const acc = verified.account;
    if (acc.profile?.localJsonImported === true || body.localJsonImported === true) {
      res.status(403).json({
        error: 'لا يمكن رفع نتائج ملف حفظ مستورد محلياً (JSON) إلى لوحة الصدارة المصنّفة.',
      });
      return;
    }
    const requestedRating = typeof body.rating === 'number' && Number.isFinite(body.rating) ? body.rating : acc.rating;
    const requestedWins = typeof body.wins === 'number' && Number.isFinite(body.wins) ? body.wins : acc.wins;

    // Bound rating progression per sync to prevent instantaneous arbitrary manipulation
    const boundedRating = clamp(
      Math.round(Math.min(requestedRating, acc.rating + 75)),
      800,
      3200
    );
    const boundedWins = clamp(Math.round(Math.min(requestedWins, acc.wins + 5)), 0, 100000);
    acc.rating = boundedRating;
    acc.wins = boundedWins;
    acc.updatedAt = Date.now();
    persistAccountsToDisk();

    const cleanName = sanitizeText(body.name, acc.username, 24);
    upsertLeaderboard({
      id: `user_${acc.id}`,
      name: cleanName,
      rating: boundedRating,
      wins: boundedWins,
      weaponId: sanitizeWeaponId(body.weaponId),
      rankTitle: typeof body.rankTitle === 'string' ? body.rankTitle : undefined,
    });
    res.json({ leaderboard });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws/arena',
    maxPayload: 64 * 1024,
  });

  const heartbeatInterval = setInterval(() => {
    for (const player of players.values()) {
      if (!player.isAlive) {
        player.ws.terminate();
        continue;
      }
      player.isAlive = false;
      player.ws.ping();
    }
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  wss.on('connection', (ws) => {
    const playerId = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const defaultSnap: OnlineFighterSnapshot = {
      id: playerId,
      name: 'مقاتل',
      avatar: {
        name: 'مقاتل',
        title: 'مبارز',
        build: 'balanced',
        heightScale: 1,
        shoulderScale: 1,
        skinTone: '#D6A57C',
        headStyle: 'knight_helm',
        helmetColor: '#2B3442',
        eyeGlow: '#F59E0B',
        armorStyle: 'plate',
        primaryColor: '#2B3442',
        secondaryColor: '#C9841A',
        accentColor: '#F59E0B',
        backGear: 'battle_cape',
        auraStyle: 'none',
        weaponId: 'vanguard_sword',
        powerId: 'inferno_nova',
        secondaryPowerId: 'holy_sanctuary',
        powerSlots: ['inferno_nova', 'holy_sanctuary', 'thunder_strike', 'shadow_blink'],
        stats: { str: 6, agi: 5, vit: 6, int: 5, def: 5, dex: 5, spr: 5, lck: 4 },
      },
      weaponLevel: 1,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      hp: 200,
      maxHp: 200,
      energy: 100,
      animState: 'idle',
      animTimer: 0,
      comboStep: 0,
      shieldActive: false,
      overdriveActive: false,
      kills: 0,
    };

    const serverPlayer: ServerPlayer = {
      id: playerId,
      ws,
      isAlive: true,
      roomId: null,
      dimensionCode: null,
      snapshot: defaultSnap,
      dimensionRegion: 'مدينة الملاذ الآمنة',
      lastHitSentAt: 0,
      lastChatSentAt: 0,
      respawnTimer: null,
    };

    players.set(playerId, serverPlayer);

    ws.on('pong', () => {
      serverPlayer.isAlive = true;
    });

    sendJson(ws, {
      type: 'connected',
      playerId,
      rooms: getRoomSummaries(),
      onlinePlayers: players.size,
      worldHistory: worldChatHistory,
    });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(String(raw));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        msg = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'rooms:list') {
        sendJson(ws, { type: 'rooms:list', rooms: getRoomSummaries(), onlinePlayers: players.size });
        return;
      }

      // ===================================================================
      // Open-World Dimension Realms (isolated from PvP Combat Rooms)
      // ===================================================================
      if (type === 'dimension:join') {
        leaveCurrentRoom(serverPlayer);
        leaveCurrentDimension(serverPlayer);

        const code = sanitizeDimensionCode(msg.code);
        const avatar = sanitizeAvatar(msg.avatar, serverPlayer.snapshot.avatar);
        const weaponLevel = clamp(Math.round(finiteOr(msg.weaponLevel, 1)), 1, 5);
        const regionName = sanitizeText(msg.regionName, 'مدينة الملاذ الآمنة', 40);

        serverPlayer.snapshot = {
          ...serverPlayer.snapshot,
          name: avatar.name,
          avatar,
          weaponLevel,
          x: clamp(finiteOr(msg.x, 0), -10500, 10500),
          y: clamp(finiteOr(msg.y, 0), -20, 120),
          z: clamp(finiteOr(msg.z, 18), -10500, 10500),
          yaw: clamp(finiteOr(msg.yaw, 0), -Math.PI * 4, Math.PI * 4),
          animState: 'idle',
          animTimer: 0,
        };
        serverPlayer.dimensionRegion = regionName;

        let dim = dimensions.get(code);
        if (!dim) {
          dim = {
            code,
            explorers: new Map(),
            messages: [
              {
                id: `dim_sys_${Date.now().toString(36)}`,
                channel: 'dimension',
                roomCode: code,
                senderId: 'system',
                senderName: 'النظام',
                senderRank: 'البُعد',
                text: `دخلت إلى بُعد الاستكشاف المشترك (${code}) — منطقة حرة معزولة عن غرف القتال.`,
                isSystem: true,
                timestamp: Date.now(),
              },
            ],
            createdAt: Date.now(),
          };
          dimensions.set(code, dim);
        }

        if (dim.explorers.size >= 24) {
          sendJson(ws, { type: 'dimension:error', message: 'هذا البُعد ممتلئ حالياً بالرحّالة (الحد 24).' });
          return;
        }

        dim.explorers.set(playerId, serverPlayer);
        serverPlayer.dimensionCode = code;

        const explorerList = Array.from(dim.explorers.values()).map((p) => toDimensionExplorer(p, code));
        sendJson(ws, {
          type: 'dimension:joined',
          playerId,
          code,
          explorers: explorerList,
          messages: dim.messages,
        });
        broadcastDimension(
          dim,
          {
            type: 'dimension:delta',
            code,
            explorer: toDimensionExplorer(serverPlayer, code),
          },
          playerId
        );
        return;
      }

      if (type === 'dimension:leave') {
        leaveCurrentDimension(serverPlayer);
        sendJson(ws, { type: 'dimension:left_self' });
        return;
      }

      if (type === 'dimension:state') {
        if (!serverPlayer.dimensionCode) return;
        const dim = dimensions.get(serverPlayer.dimensionCode);
        if (!dim) return;

        serverPlayer.snapshot.x = clamp(finiteOr(msg.x, serverPlayer.snapshot.x), -10500, 10500);
        serverPlayer.snapshot.y = clamp(finiteOr(msg.y, serverPlayer.snapshot.y), -20, 120);
        serverPlayer.snapshot.z = clamp(finiteOr(msg.z, serverPlayer.snapshot.z), -10500, 10500);
        serverPlayer.snapshot.yaw = clamp(finiteOr(msg.yaw, serverPlayer.snapshot.yaw), -Math.PI * 4, Math.PI * 4);
        const nextAnim = String(msg.animState || 'idle') as OnlineFighterSnapshot['animState'];
        serverPlayer.snapshot.animState = VALID_ANIM_STATES.has(nextAnim) ? nextAnim : 'idle';
        serverPlayer.snapshot.animTimer = clamp(finiteOr(msg.animTimer, 0), 0, 5);
        if (typeof msg.regionName === 'string') {
          serverPlayer.dimensionRegion = sanitizeText(msg.regionName, serverPlayer.dimensionRegion, 40);
        }

        broadcastDimension(
          dim,
          {
            type: 'dimension:delta',
            code: dim.code,
            explorer: toDimensionExplorer(serverPlayer, dim.code),
          },
          playerId
        );
        return;
      }

      if (type === 'dimension:chat') {
        if (!serverPlayer.dimensionCode) return;
        const dim = dimensions.get(serverPlayer.dimensionCode);
        if (!dim) return;
        const now = Date.now();
        if (now - serverPlayer.lastChatSentAt < 450) return;
        const text = sanitizeText(msg.text, '', 160);
        if (!text) return;
        serverPlayer.lastChatSentAt = now;

        const chatMsg: ChatMessage = {
          id: `dmsg_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          channel: 'dimension',
          roomCode: dim.code,
          senderId: playerId,
          senderName: sanitizeText(msg.senderName, serverPlayer.snapshot.name, 24),
          senderRank: sanitizeText(msg.senderRank, 'رحّال', 18),
          text,
          isQuick: Boolean(msg.isQuick),
          timestamp: now,
        };
        dim.messages.push(chatMsg);
        if (dim.messages.length > 50) dim.messages.shift();
        broadcastDimension(dim, { type: 'chat:message', message: chatMsg });
        return;
      }

      // ===================================================================
      // PvP Combat Rooms (strictly isolated from Open-World Dimensions)
      // ===================================================================
      if (type === 'room:create') {
        leaveCurrentDimension(serverPlayer);
        leaveCurrentRoom(serverPlayer);
        const arenaId = sanitizeArenaId(msg.arenaId);
        const avatar = sanitizeAvatar(msg.avatar, serverPlayer.snapshot.avatar);
        const maxHp = clamp(Math.round(finiteOr(msg.maxHp, 220)), 120, 600);
        const weaponLevel = clamp(Math.round(finiteOr(msg.weaponLevel, 1)), 1, 5);
        const roomName = sanitizeText(msg.roomName, `ساحة ${avatar.name}`, 32);

        const roomId = `room_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        const code = generateRoomCode();
        const spawn = spawnPositionForIndex(0);

        serverPlayer.snapshot = {
          ...serverPlayer.snapshot,
          name: avatar.name,
          avatar,
          weaponLevel,
          x: spawn.x,
          y: 0,
          z: spawn.z,
          yaw: spawn.yaw,
          hp: maxHp,
          maxHp,
          energy: 100,
          animState: 'idle',
          kills: 0,
        };

        const room: ServerRoom = {
          id: roomId,
          code,
          name: roomName,
          arenaId,
          hostName: avatar.name,
          maxPlayers: 4,
          players: new Map([[playerId, serverPlayer]]),
          messages: [
            {
              id: `sys_${Date.now().toString(36)}`,
              channel: 'room',
              roomCode: code,
              senderId: 'system',
              senderName: 'النظام',
              senderRank: 'مشرف',
              text: `تم فتح غرفة ${roomName} (رمز الانضمام: ${code})`,
              isSystem: true,
              timestamp: Date.now(),
            },
          ],
          createdAt: Date.now(),
        };

        rooms.set(roomId, room);
        serverPlayer.roomId = roomId;

        sendJson(ws, {
          type: 'room:joined',
          playerId,
          room: {
            id: room.id,
            code: room.code,
            name: room.name,
            arenaId: room.arenaId,
            playerCount: room.players.size,
            maxPlayers: room.maxPlayers,
            hostName: room.hostName,
            status: 'open',
          },
          fighters: [serverPlayer.snapshot],
          roomHistory: room.messages,
        });
        return;
      }

      if (type === 'room:join') {
        const codeOrId = sanitizeText(msg.codeOrId, '', 32).toUpperCase();
        if (!codeOrId) {
          sendJson(ws, { type: 'room:error', message: 'يرجى إدخال رمز الغرفة.' });
          return;
        }
        const targetRoom = Array.from(rooms.values()).find(
          (r) => r.code.toUpperCase() === codeOrId || r.id.toUpperCase() === codeOrId
        );
        if (!targetRoom) {
          sendJson(ws, { type: 'room:error', message: 'لم يتم العثور على الغرفة. تحقق من الرمز.' });
          return;
        }
        if (targetRoom.players.size >= targetRoom.maxPlayers) {
          sendJson(ws, { type: 'room:error', message: 'الغرفة ممتلئة حالياً.' });
          return;
        }

        leaveCurrentDimension(serverPlayer);
        leaveCurrentRoom(serverPlayer);
        const avatar = sanitizeAvatar(msg.avatar, serverPlayer.snapshot.avatar);
        const maxHp = clamp(Math.round(finiteOr(msg.maxHp, 220)), 120, 600);
        const weaponLevel = clamp(Math.round(finiteOr(msg.weaponLevel, 1)), 1, 5);
        const spawn = spawnPositionForIndex(targetRoom.players.size);

        serverPlayer.snapshot = {
          ...serverPlayer.snapshot,
          name: avatar.name,
          avatar,
          weaponLevel,
          x: spawn.x,
          y: 0,
          z: spawn.z,
          yaw: spawn.yaw,
          hp: maxHp,
          maxHp,
          energy: 100,
          animState: 'idle',
          kills: 0,
        };

        targetRoom.players.set(playerId, serverPlayer);
        serverPlayer.roomId = targetRoom.id;

        const fighters = Array.from(targetRoom.players.values()).map((p) => p.snapshot);
        const joinChat: ChatMessage = {
          id: `sys_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          channel: 'room',
          roomCode: targetRoom.code,
          senderId: 'system',
          senderName: 'النظام',
          senderRank: 'مشرف',
          text: `انضم ${serverPlayer.snapshot.name} إلى ساحة الغرفة.`,
          isSystem: true,
          timestamp: Date.now(),
        };
        targetRoom.messages.push(joinChat);
        if (targetRoom.messages.length > 50) targetRoom.messages.shift();

        sendJson(ws, {
          type: 'room:joined',
          playerId,
          room: {
            id: targetRoom.id,
            code: targetRoom.code,
            name: targetRoom.name,
            arenaId: targetRoom.arenaId,
            playerCount: targetRoom.players.size,
            maxPlayers: targetRoom.maxPlayers,
            hostName: targetRoom.hostName,
            status: targetRoom.players.size >= 2 ? 'fighting' : 'open',
          },
          fighters,
          roomHistory: targetRoom.messages,
        });
        broadcastRoomState(targetRoom);
        broadcastRoom(targetRoom, { type: 'chat:message', message: joinChat }, playerId);
        return;
      }

      if (type === 'room:leave') {
        leaveCurrentRoom(serverPlayer);
        sendJson(ws, { type: 'room:left' });
        return;
      }

      if (type === 'player:state') {
        if (!serverPlayer.roomId) return;
        const room = rooms.get(serverPlayer.roomId);
        if (!room) return;
        if (serverPlayer.snapshot.hp <= 0) return;

        serverPlayer.snapshot.x = clamp(finiteOr(msg.x, serverPlayer.snapshot.x), -65, 65);
        serverPlayer.snapshot.y = clamp(finiteOr(msg.y, serverPlayer.snapshot.y), 0, 10);
        serverPlayer.snapshot.z = clamp(finiteOr(msg.z, serverPlayer.snapshot.z), -65, 65);
        serverPlayer.snapshot.yaw = clamp(finiteOr(msg.yaw, serverPlayer.snapshot.yaw), -Math.PI * 4, Math.PI * 4);

        const nextAnim = String(msg.animState || 'idle') as OnlineFighterSnapshot['animState'];
        serverPlayer.snapshot.animState = VALID_ANIM_STATES.has(nextAnim) ? nextAnim : 'idle';
        serverPlayer.snapshot.animTimer = clamp(finiteOr(msg.animTimer, 0), 0, 5);
        serverPlayer.snapshot.comboStep = clamp(Math.floor(finiteOr(msg.comboStep, 0)), 0, 6);
        serverPlayer.snapshot.shieldActive = Boolean(msg.shieldActive);
        serverPlayer.snapshot.overdriveActive = Boolean(msg.overdriveActive);
        serverPlayer.snapshot.energy = clamp(finiteOr(msg.energy, serverPlayer.snapshot.energy), 0, 100);

        broadcastRoom(
          room,
          {
            type: 'player:delta',
            fighter: serverPlayer.snapshot,
          },
          playerId
        );
        return;
      }

      if (type === 'player:hit') {
        if (!serverPlayer.roomId || serverPlayer.dimensionCode) return;
        const room = rooms.get(serverPlayer.roomId);
        if (!room) return;
        const now = Date.now();
        if (now - serverPlayer.lastHitSentAt < 140) return;
        serverPlayer.lastHitSentAt = now;

        const targetId = String(msg.targetId || '');
        const target = room.players.get(targetId);
        if (!target || target.id === playerId || target.snapshot.hp <= 0 || serverPlayer.snapshot.hp <= 0) {
          return;
        }

        // Enforce server-authoritative combat proximity check (prevents across-map hit spoofing)
        const dist = Math.hypot(
          serverPlayer.snapshot.x - target.snapshot.x,
          serverPlayer.snapshot.z - target.snapshot.z
        );
        if (!Number.isFinite(dist) || dist > 16.5) {
          return;
        }

        const rawDamage = clamp(finiteOr(msg.damage, 20), 5, 115);
        const isCritical = Boolean(msg.critical);
        const knockX = clamp(finiteOr(msg.knockX, 0), -8, 8);
        const knockZ = clamp(finiteOr(msg.knockZ, 0), -8, 8);
        const finalDamage = target.snapshot.shieldActive ? Math.round(rawDamage * 0.35) : Math.round(rawDamage);

        target.snapshot.hp = Math.max(0, target.snapshot.hp - finalDamage);
        broadcastRoom(room, {
          type: 'player:damaged',
          attackerId: playerId,
          targetId,
          damage: finalDamage,
          critical: isCritical,
          hp: target.snapshot.hp,
          knockX,
          knockZ,
        });

        if (target.snapshot.hp <= 0) {
          serverPlayer.snapshot.kills += 1;
          broadcastRoom(room, {
            type: 'player:ko',
            killerId: playerId,
            killerName: serverPlayer.snapshot.name,
            victimId: targetId,
            victimName: target.snapshot.name,
            killerKills: serverPlayer.snapshot.kills,
          });

          if (target.respawnTimer) {
            clearTimeout(target.respawnTimer);
          }
          target.respawnTimer = setTimeout(() => {
            target.respawnTimer = null;
            const liveRoom = rooms.get(room.id);
            if (!liveRoom) return;
            const liveTarget = liveRoom.players.get(targetId);
            if (!liveTarget || liveTarget.roomId !== room.id) return;
            const spawn = spawnPositionForIndex(Math.floor(Math.random() * 4));
            liveTarget.snapshot.hp = liveTarget.snapshot.maxHp;
            liveTarget.snapshot.x = spawn.x;
            liveTarget.snapshot.z = spawn.z;
            liveTarget.snapshot.animState = 'idle';
            broadcastRoomState(liveRoom);
          }, 2600);
        }
        return;
      }

      if (type === 'player:vfx') {
        if (!serverPlayer.roomId) return;
        const room = rooms.get(serverPlayer.roomId);
        if (!room) return;
        const rawKind = String(msg.kind || 'slash');
        broadcastRoom(
          room,
          {
            type: 'player:vfx',
            playerId,
            kind: VALID_VFX_KINDS.has(rawKind) ? rawKind : 'slash',
            x: clamp(finiteOr(msg.x, 0), -65, 65),
            z: clamp(finiteOr(msg.z, 0), -65, 65),
            color: sanitizeColor(msg.color, '#F59E0B'),
            radius: clamp(finiteOr(msg.radius, 4), 1, 12),
          },
          playerId
        );
        return;
      }

      if (type === 'chat:send') {
        const now = Date.now();
        if (now - serverPlayer.lastChatSentAt < 450) return;
        const text = sanitizeText(msg.text, '', 180);
        if (!text) return;
        serverPlayer.lastChatSentAt = now;

        const requestedChannel =
          msg.channel === 'room' ? 'room' : msg.channel === 'dimension' ? 'dimension' : 'world';
        const senderName = sanitizeText(msg.senderName, serverPlayer.snapshot.name, 24);
        const senderRank = sanitizeText(msg.senderRank, 'مغامر', 18);
        const isQuick = Boolean(msg.isQuick);

        if (requestedChannel === 'dimension' && serverPlayer.dimensionCode) {
          const dim = dimensions.get(serverPlayer.dimensionCode);
          if (!dim) return;
          const chatMsg: ChatMessage = {
            id: `msg_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            channel: 'dimension',
            roomCode: dim.code,
            senderId: playerId,
            senderName,
            senderRank,
            text,
            isQuick,
            timestamp: now,
          };
          dim.messages.push(chatMsg);
          if (dim.messages.length > 50) dim.messages.shift();
          broadcastDimension(dim, { type: 'chat:message', message: chatMsg });
        } else if (requestedChannel === 'room' && serverPlayer.roomId) {
          const room = rooms.get(serverPlayer.roomId);
          if (!room) return;
          const chatMsg: ChatMessage = {
            id: `msg_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            channel: 'room',
            roomCode: room.code,
            senderId: playerId,
            senderName,
            senderRank,
            text,
            isQuick,
            timestamp: now,
          };
          room.messages.push(chatMsg);
          if (room.messages.length > 50) room.messages.shift();
          broadcastRoom(room, { type: 'chat:message', message: chatMsg });
        } else {
          const chatMsg: ChatMessage = {
            id: `msg_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            channel: 'world',
            senderId: playerId,
            senderName,
            senderRank,
            text,
            isQuick,
            timestamp: now,
          };
          pushWorldChat(chatMsg);
          broadcastAll({ type: 'chat:message', message: chatMsg });
        }
      }
    });

    ws.on('close', () => {
      leaveCurrentDimension(serverPlayer);
      leaveCurrentRoom(serverPlayer);
      players.delete(playerId);
    });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distPath, 'index.html');
    if (!fs.existsSync(indexPath)) {
      console.error('Production build not found at dist/index.html. Run "npm run build" first.');
      process.exit(1);
    }
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(indexPath);
    });
  }

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is already in use. Close the other process or set PORT=3001 in .env before starting.`
      );
    } else {
      console.error('Server error:', err);
    }
    process.exit(1);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Maydan Al-Abtal server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
