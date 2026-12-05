import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Compass,
  Copy,
  Download,
  LogOut,
  RefreshCw,
  Server,
  ShieldCheck,
  Shuffle,
  Swords,
  Trophy,
  Upload,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  AppLanguage,
  ArenaId,
  ChatMessage,
  ConnectionMode,
  LeaderboardEntry,
  OnlineRoomSummary,
  PlayerProfile,
  RivalChampion,
  ServerAccountSummary,
} from '../types/game';
import { ARENAS, ARENA_LIST, RIVAL_CHAMPIONS, WEAPONS, getRankLabel } from '../data/gameCatalog';
import { trEntity, trTitleLabel } from '../i18n/translations';
import { SystemChatPanel } from './SystemChatPanel';
import { copyTextSafe } from '../utils/clipboard';
import { generateRandomDimensionCode, sanitizeDimensionCode } from '../lib/authClient';

export interface CloudSyncProps {
  configured: boolean;
  userEmail: string | null;
  isAnonymous: boolean;
  busy: boolean;
  lastSavedAt: string | null;
  statusMessage: string | null;
  statusKind?: 'ok' | 'error' | 'info';
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (email: string, password: string) => Promise<void>;
  onSignInAnonymous: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCloudLoad: () => Promise<void>;
  onCloudSave: () => Promise<void>;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => { ok: boolean; error?: string };
}

interface PvpCompetitionViewProps {
  profile: PlayerProfile;
  language?: AppLanguage;
  connected: boolean;
  connectionMode?: ConnectionMode;
  customServerUrl?: string;
  onSaveServerUrl?: (url: string) => void;
  onlinePlayers: number;
  rooms: OnlineRoomSummary[];
  activeRoom: OnlineRoomSummary | null;
  roomError: string;
  leaderboard: LeaderboardEntry[];
  worldMessages: ChatMessage[];
  roomMessages: ChatMessage[];
  dimensionMessages?: ChatMessage[];
  activeDimension?: string;
  serverAccount?: ServerAccountSummary | null;
  onOpenAccountsModal?: () => void;
  onChangeDimensionCode?: (code: string) => Promise<{ ok: boolean; code: string; message: string }>;
  onRefreshRooms: () => void;
  onCreateOnlineRoom: (roomName: string, arenaId: ArenaId) => void;
  onJoinOnlineRoom: (codeOrId: string) => void;
  onChallengeChampion: (champion: RivalChampion, arenaId: ArenaId) => void;
  onStartLocalPvp: (p2Champion: RivalChampion, arenaId: ArenaId) => void;
  onSendChat: (
    channel: 'world' | 'room' | 'dimension',
    text: string,
    senderName: string,
    senderRank: string,
    isQuick?: boolean
  ) => void;
  cloudSync?: CloudSyncProps;
}

export const PvpCompetitionView: React.FC<PvpCompetitionViewProps> = ({
  profile,
  language = 'ar',
  connected,
  connectionMode = connected ? 'live_server' : 'p2p_peer',
  customServerUrl = '',
  onSaveServerUrl,
  onlinePlayers,
  rooms,
  activeRoom,
  roomError,
  leaderboard,
  worldMessages,
  roomMessages,
  dimensionMessages = [],
  activeDimension,
  serverAccount,
  onOpenAccountsModal,
  onChangeDimensionCode,
  onRefreshRooms,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onChallengeChampion,
  onStartLocalPvp,
  onSendChat,
  cloudSync,
}) => {
  const isEn = language === 'en';
  const [roomName, setRoomName] = useState(
    isEn ? `${profile.avatar.name}'s Arena` : `حلبة ${profile.avatar.name}`
  );
  const [roomArena, setRoomArena] = useState<ArenaId>(profile.favoriteArena);
  const [joinCode, setJoinCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [localArena, setLocalArena] = useState<ArenaId>('magma_caldera');
  const [localP2Id, setLocalP2Id] = useState<string>(RIVAL_CHAMPIONS[1].id);
  const [serverDraft, setServerDraft] = useState(customServerUrl);
  const [showServerConfig, setShowServerConfig] = useState(false);

  const [cloudEmail, setCloudEmail] = useState('');
  const [cloudPassword, setCloudPassword] = useState('');
  const [jsonImportNotice, setJsonImportNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [dimensionDraft, setDimensionDraft] = useState(
    activeDimension || profile.dimensionCode || 'ETHERIA-PRIME'
  );
  const [dimensionNotice, setDimensionNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDimensionDraft(activeDimension || profile.dimensionCode || 'ETHERIA-PRIME');
  }, [activeDimension, profile.dimensionCode]);

  const onRefreshRoomsRef = useRef(onRefreshRooms);
  onRefreshRoomsRef.current = onRefreshRooms;

  useEffect(() => {
    setServerDraft((prev) => (prev === customServerUrl ? prev : customServerUrl));
  }, [customServerUrl]);

  useEffect(() => {
    onRefreshRoomsRef.current();
  }, []);

  const selectedLocalP2 = RIVAL_CHAMPIONS.find((c) => c.id === localP2Id) || RIVAL_CHAMPIONS[1];
  const onlineActionsReady = connected || connectionMode === 'p2p_peer';

  const handleCopyCode = async (code: string) => {
    const ok = await copyTextSafe(code);
    if (ok) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const handleJsonFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !cloudSync) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = cloudSync.onImportJson(String(reader.result || ''));
      setJsonImportNotice({
        ok: res.ok,
        text: res.ok
          ? isEn
            ? 'Save file restored successfully!'
            : 'تم استيراد ملف الحفظ والمحادثات بنجاح!'
          : res.error || (isEn ? 'Invalid save file.' : 'ملف حفظ غير صالح.'),
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <main className="ui-shell-container space-y-[var(--ui-section-gap)]">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6B85C]/20 pb-5">
        <div>
          <h1 className="font-display ui-section-title font-extrabold text-[#F1F5F9]">
            {isEn ? 'Live PvP Arenas & Ranked Ladder' : 'ساحات التنافس المباشر بين اللاعبين'}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            {isEn
              ? 'Host an online P2P room with a Room Code, duel locally 1v1, or sync your progress to the cloud.'
              : 'أنشئ غرفة PeerJS P2P بكود غرفة قصير لقتال صديقك مباشرة، أو خُض مبارزة محلية 1 ضد 1، أو زامن حفظك السحابي.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${
              connectionMode === 'live_server' || connectionMode === 'p2p_peer'
                ? 'text-[#10B981]'
                : connectionMode === 'connecting'
                ? 'text-[#F59E0B]'
                : 'text-[#38BDF8]'
            }`}
          >
            {connectionMode === 'connecting' ? (
              <WifiOff className="w-4 h-4" />
            ) : (
              <Wifi className="w-4 h-4" />
            )}
            <span>
              {connectionMode === 'live_server' && connected
                ? isEn
                  ? `Live Server (${onlinePlayers} players)`
                  : `خادم حي (${onlinePlayers} لاعب)`
                : connectionMode === 'p2p_peer'
                ? isEn
                  ? 'PeerJS P2P Ready (Itch.io Compatible)'
                  : 'شبكة PeerJS P2P جاهزة (متوافقة مع Itch.io)'
                : connectionMode === 'connecting'
                ? isEn
                  ? 'Connecting...'
                  : 'جارٍ الاتصال...'
                : isEn
                ? 'Local Broadcast Mode'
                : 'الوضع المحلي التلقائي'}
            </span>
          </span>
          <span className="text-[#566173]">·</span>
          <span className="text-[#CBD5E1]">
            {isEn ? 'Rating:' : 'تصنيفك:'}{' '}
            <strong className="font-mono-num text-[#E6B85C]">
              {profile.rating} ({getRankLabel(profile.rating, language)})
            </strong>
          </span>
          {onSaveServerUrl && (
            <button
              type="button"
              onClick={() => setShowServerConfig((v) => !v)}
              className="px-2.5 py-1 rounded-md bg-[#121C30] hover:bg-[#1B2B49] border border-white/15 text-[#CBD5E1] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Server className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{isEn ? 'Server Setup' : 'إعداد الخادم'}</span>
            </button>
          )}
        </div>
      </div>

      {showServerConfig && onSaveServerUrl && (
        <section className="system-window rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-[#F1F5F9]">
                {isEn
                  ? 'External WebSocket Server (Optional)'
                  : 'ربط خادم WebSocket خارجي (اختياري — وضع P2P يعمل بدون خادم)'}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {isEn
                  ? 'On Itch.io and static hosts, PeerJS P2P rooms work directly between browsers without a server. Enter a custom WebSocket URL only if you run your own Node server.'
                  : 'على Itch.io والاستضافات الساكنة تعمل غرف PeerJS مباشرة بين المتصفحات دون الحاجة لخادم. أدخل رابط WebSocket فقط إذا كنت تشغل خادماً خاصاً.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="url"
              dir="ltr"
              value={serverDraft}
              onChange={(e) => setServerDraft(e.target.value)}
              placeholder="https://your-arena-server.onrender.com"
              className="flex-1 min-w-[220px] px-3.5 py-2 text-xs sm:text-sm bg-[#0A0F1A] border border-white/15 rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
            />
            <button
              type="button"
              onClick={() => onSaveServerUrl(serverDraft)}
              className="px-4 py-2 text-xs font-bold text-[#0A0F1A] bg-[#38BDF8] hover:bg-[#7DD3FC] rounded-lg cursor-pointer whitespace-nowrap"
            >
              {isEn ? 'Save & Connect' : 'حفظ والاتصال'}
            </button>
            <button
              type="button"
              onClick={() => {
                setServerDraft('');
                onSaveServerUrl('');
              }}
              className="px-3.5 py-2 text-xs font-semibold text-[#CBD5E1] bg-[#16223A] hover:bg-[#203050] border border-white/10 rounded-lg cursor-pointer whitespace-nowrap"
            >
              {isEn ? 'Use PeerJS P2P' : 'استخدام PeerJS P2P'}
            </button>
          </div>
        </section>
      )}

      {roomError && (
        <div className="px-4 py-2.5 text-sm text-[#FCA5A5] bg-[#2B1517] border border-[#EF4444]/40 rounded-lg">
          {roomError}
        </div>
      )}

      {/* Peaceful Open-World Dimension Code Isolation vs PvP Rooms */}
      <section className="system-window rounded-xl p-4 sm:p-5 border border-[#38BDF8]/30 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-center">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-black text-[#7DD3FC]">
              <Compass className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Peaceful Open-World Dimension Code' : 'كود البُعد المفتوح (معزول عن غرف القتال)'}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/12 border border-emerald-400/35 text-[11px] font-bold text-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isEn ? 'Co-op Exploration Only' : 'استكشاف سلمي فقط'}</span>
            </span>
            {serverAccount && (
              <span className="px-2 py-0.5 rounded bg-[#38BDF8]/12 border border-[#38BDF8]/30 font-mono text-[11px] text-[#E0F2FE]">
                @{serverAccount.username}
              </span>
            )}
          </div>
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            {isEn
              ? 'Players sharing the same Dimension Code meet visibly across Etheria Continent without PvP damage or room queues. Combat Rooms below stay strictly for 1v1 duels.'
              : 'كل اللاعبين الذين يدخلون نفس «كود البُعد» يتشاركون الاستكشاف داخل عالم إيثيريا المفتوح بأمان دون أي قتال PvP — بينما تبقى غرف القتال أدناه للمبارزات المباشرة فقط.'}
          </p>
          {dimensionNotice && (
            <div className="text-xs font-bold text-emerald-300">{dimensionNotice}</div>
          )}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
          <input
            type="text"
            dir="ltr"
            maxLength={20}
            value={dimensionDraft}
            onChange={(e) =>
              setDimensionDraft(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
            }
            placeholder="ETHERIA-PRIME"
            className="min-h-[42px] flex-1 min-w-[140px] px-3.5 rounded-lg bg-[#0A0F1A] border border-white/15 font-mono text-xs sm:text-sm text-white uppercase focus:outline-none focus:border-[#38BDF8]"
          />
          <button
            type="button"
            onClick={() => setDimensionDraft(generateRandomDimensionCode())}
            title={isEn ? 'Random Dimension' : 'توليد كود عشوائي'}
            className="min-h-[42px] px-3 rounded-lg bg-[#16223A] hover:bg-[#203050] border border-white/15 text-xs font-bold text-[#CBD5E1] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{isEn ? 'Random' : 'عشوائي'}</span>
          </button>
          {onChangeDimensionCode && (
            <button
              type="button"
              onClick={() => {
                const clean = sanitizeDimensionCode(dimensionDraft);
                setDimensionDraft(clean);
                void onChangeDimensionCode(clean).then((res) => setDimensionNotice(res.message));
              }}
              className="min-h-[42px] px-4 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#06101E] text-xs font-black whitespace-nowrap cursor-pointer"
            >
              {isEn ? 'Set Code' : 'ضبط البُعد'}
            </button>
          )}
          {onOpenAccountsModal && (
            <button
              type="button"
              onClick={onOpenAccountsModal}
              className="min-h-[42px] px-3.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/15 text-xs font-bold text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-[#34D399]" />
              <span>{isEn ? 'Cloud Account' : 'حسابي السحابي'}</span>
            </button>
          )}
        </div>
      </section>

      {/* Row 1: PeerJS / WebSocket Online Multiplayer Rooms + Local 1v1 Duel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 landscape-split-12 gap-5 sm:gap-6 items-stretch">
        <section className="lg:col-span-7 landscape-span-7 min-w-0 system-window rounded-xl p-4 sm:p-6 flex flex-col justify-between space-y-5 sm:space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#F1F5F9]">
                  {isEn ? 'Online P2P Combat Rooms' : 'غرف القتال المباشر أونلاين (P2P)'}
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  {isEn
                    ? 'Create a room to get a Room Code, copy and send it to your friend (works cleanly inside Itch.io).'
                    : 'أنشئ غرفة لتحصل على كود قصير، انسخه وأرسله لصديقك ليدخل معك فوراً (يعمل داخل إطار Itch.io دون روابط خارجية).'}
                </p>
              </div>
              <button
                type="button"
                onClick={onRefreshRooms}
                className="p-2 rounded-lg bg-[#18253C] hover:bg-[#223454] text-[#CBD5E1] hover:text-[#F1F5F9] border border-white/10 transition-colors cursor-pointer"
                aria-label={isEn ? 'Refresh rooms' : 'تحديث الغرف'}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {activeRoom && (
              <div className="p-3.5 rounded-lg bg-[#0D1A2E] border border-[#E6B85C]/40 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs text-[#94A3B8]">
                    {isEn ? 'Active Room Code (share with friend):' : 'كود الغرفة النشطة (أرسله لصديقك للانضمام):'}
                  </div>
                  <div className="font-mono-num text-lg font-extrabold tracking-wider text-[#E6B85C] select-all">
                    {activeRoom.code}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeRoom.code)}
                  className="px-4 py-2 text-xs font-bold text-[#0A0F1A] bg-[#E6B85C] hover:bg-[#F5D076] rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>
                    {copiedCode
                      ? isEn
                        ? 'Copied!'
                        : 'تم النسخ!'
                      : isEn
                      ? 'Copy Room Code'
                      : 'نسخ كود الغرفة'}
                  </span>
                </button>
              </div>
            )}

            {/* Create Room Form */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
              <input
                type="text"
                value={roomName}
                maxLength={28}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder={isEn ? 'Room name' : 'اسم الغرفة'}
                className="min-h-[42px] px-3.5 py-2 text-sm bg-[#0A0F1A] border border-white/15 rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#E6B85C]"
              />
              <select
                value={roomArena}
                onChange={(e) => setRoomArena(e.target.value as ArenaId)}
                className="min-h-[42px] px-3.5 py-2 text-sm bg-[#0A0F1A] border border-white/15 rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#E6B85C]"
              >
                {ARENA_LIST.map((a) => (
                  <option key={a.id} value={a.id}>
                    {trEntity(language, a.id, a.name)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!onlineActionsReady}
                onClick={() =>
                  onCreateOnlineRoom(
                    roomName.trim() || (isEn ? 'Duel Arena' : 'ساحة التحدي'),
                    roomArena
                  )
                }
                className="min-h-[42px] px-4 py-2 text-sm font-bold text-[#0A0F1A] bg-[#E6B85C] hover:bg-[#F5D076] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap cursor-pointer shadow-md shadow-[#E6B85C]/15"
              >
                {isEn ? 'Create & Enter' : 'إنشاء غرفة ودخول'}
              </button>
            </div>

            {/* Join by Code */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 pt-1">
              <input
                type="text"
                dir="ltr"
                value={joinCode}
                maxLength={36}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder={isEn ? 'Paste Room Code (e.g. AB-4821)' : 'ألصق كود الغرفة هنا (مثال: AB-4821)'}
                className="min-h-[42px] flex-1 min-w-0 px-3.5 py-2 text-sm font-mono-num uppercase bg-[#0A0F1A] border border-white/15 rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#E6B85C]"
              />
              <button
                type="button"
                disabled={!onlineActionsReady || !joinCode.trim()}
                onClick={() => onJoinOnlineRoom(joinCode.trim())}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold text-[#F1F5F9] bg-[#18253C] hover:bg-[#223454] disabled:opacity-40 border border-white/10 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isEn ? 'Join by Code' : 'انضمام بالكود'}
              </button>
            </div>
          </div>

          {/* Active Rooms List */}
          <div className="space-y-2.5 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>{isEn ? 'Active Rooms' : 'الغرف النشطة الآن'}</span>
              <span className="font-mono-num">
                {rooms.length} {isEn ? 'rooms' : 'غرفة'}
              </span>
            </div>
            {rooms.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#0D1422] border border-white/5 text-center text-xs text-[#94A3B8]">
                {isEn
                  ? 'Create a room above to generate a Room Code, then copy & send it to your friend.'
                  : 'أنشئ غرفة أعلاه للحصول على كود الغرفة، ثم انسخه وأرسله لصديقك ليلصقه في خانة الانضمام.'}
              </div>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {rooms.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-lg bg-[#0D1422] border border-white/10 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F1F5F9] flex items-center gap-2">
                        <span>{r.name}</span>
                        <span className="font-mono-num text-xs text-[#E6B85C]">{r.code}</span>
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-0.5">
                        {trEntity(language, r.arenaId, ARENAS[r.arenaId]?.name || r.arenaId)} ·{' '}
                        {isEn ? 'Host:' : 'المضيف:'} {r.hostName} ·{' '}
                        <span className="font-mono-num">
                          {r.playerCount}/{r.maxPlayers}
                        </span>{' '}
                        {isEn ? 'players' : 'لاعب'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(r.code)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-[#CBD5E1] bg-[#16223A] hover:bg-[#203050] border border-white/10 rounded-md whitespace-nowrap cursor-pointer"
                      >
                        {isEn ? 'Copy' : 'نسخ'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onJoinOnlineRoom(r.code)}
                        className="px-3.5 py-1.5 text-xs font-bold text-[#0A0F1A] bg-[#E6B85C] hover:bg-[#F5D076] rounded-md whitespace-nowrap cursor-pointer"
                      >
                        {isEn ? 'Join Battle' : 'انضمام للقتال'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Local 1v1 Shared-Arena PvP */}
        <section className="lg:col-span-5 landscape-span-5 min-w-0 system-window rounded-xl p-4 sm:p-6 flex flex-col justify-between space-y-4 sm:space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#E6B85C]">
              <Users className="w-5 h-5" />
              <h2 className="font-display text-xl font-bold text-[#F1F5F9]">
                {isEn ? 'Local 1v1 Versus (Same Device)' : 'مبارزة محلية (لاعبان على نفس الجهاز)'}
              </h2>
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              {isEn
                ? 'Go head-to-head with a friend inside the same 3D arena — Best of 3 rounds!'
                : 'تنافس مباشر وجهاً لوجه مع صديقك في نفس الساحة ثلاثية الأبعاد — الأفضل من 3 جولات!'}
            </p>

            <div className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-xs text-[#94A3B8]">
                  {isEn ? 'Player 2 Avatar (P2)' : 'أفتار اللاعب الثاني (P2)'}
                </span>
                <select
                  value={localP2Id}
                  onChange={(e) => setLocalP2Id(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0A0F1A] border border-white/15 rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#E6B85C]"
                >
                  {RIVAL_CHAMPIONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {trEntity(language, c.id, c.name)} —{' '}
                      {trEntity(language, c.avatar.weaponId, WEAPONS[c.avatar.weaponId].name)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs text-[#94A3B8]">
                  {isEn ? 'Duel Arena' : 'ساحة المبارزة'}
                </span>
                <select
                  value={localArena}
                  onChange={(e) => setLocalArena(e.target.value as ArenaId)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0A0F1A] border border-white/15 rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#E6B85C]"
                >
                  {ARENA_LIST.map((a) => (
                    <option key={a.id} value={a.id}>
                      {trEntity(language, a.id, a.name)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="p-3.5 rounded-lg bg-[#0D1422] border border-white/5 text-xs space-y-1.5 text-[#CBD5E1]">
              {isEn ? (
                <>
                  <div>
                    <strong className="text-[#E6B85C]">Player 1:</strong> Move{' '}
                    <span className="font-mono-num">WASD</span> · Attack{' '}
                    <span className="font-mono-num">Space</span> · Heavy{' '}
                    <span className="font-mono-num">E</span> · Skills{' '}
                    <span className="font-mono-num">Q / R / Z / X</span> · Dodge{' '}
                    <span className="font-mono-num">Shift</span>
                  </div>
                  <div>
                    <strong className="text-[#38BDF8]">Player 2:</strong> Move{' '}
                    <span className="font-mono-num">Arrows</span> · Attack{' '}
                    <span className="font-mono-num">K</span> · Heavy{' '}
                    <span className="font-mono-num">L</span> · Skill{' '}
                    <span className="font-mono-num">O</span> · Dodge{' '}
                    <span className="font-mono-num">P</span>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <strong className="text-[#E6B85C]">اللاعب 1:</strong> حركة{' '}
                    <span className="font-mono-num">WASD</span> · هجوم{' '}
                    <span className="font-mono-num">Space</span> · ثقيل{' '}
                    <span className="font-mono-num">E</span> · 4 مهارات{' '}
                    <span className="font-mono-num">Q / R / Z / X</span> · مراوغة{' '}
                    <span className="font-mono-num">Shift</span>
                  </div>
                  <div>
                    <strong className="text-[#38BDF8]">اللاعب 2:</strong> حركة{' '}
                    <span className="font-mono-num">الأسهم</span> · هجوم{' '}
                    <span className="font-mono-num">K</span> · ثقيل{' '}
                    <span className="font-mono-num">L</span> · قوة{' '}
                    <span className="font-mono-num">O</span> · مراوغة{' '}
                    <span className="font-mono-num">P</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartLocalPvp(selectedLocalP2, localArena)}
            className="w-full py-3 px-4 text-sm font-bold text-[#0A0F1A] bg-[#E6B85C] hover:bg-[#F5D076] rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#E6B85C]/15"
          >
            <Swords className="w-4 h-4" />
            <span>{isEn ? 'Start Local 1v1 Duel' : 'بدء مبارزة 1 ضد 1 المحلية'}</span>
          </button>
        </section>
      </div>

      {/* Cloud Save & Chat History Backup (Supabase + JSON Fallback) */}
      {cloudSync && (
        <section className="system-window rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-2.5">
              <Cloud className="w-5 h-5 text-[#38BDF8]" />
              <div>
                <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                  {isEn ? 'Cloud Save & Chat Log Sync (Supabase)' : 'الحفظ السحابي وسجل المحادثات (Supabase)'}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] mt-0.5">
                  <span>
                    {cloudSync.configured
                      ? cloudSync.userEmail
                        ? isEn
                          ? `Signed in: ${cloudSync.userEmail}`
                          : `حساب متصل: ${cloudSync.userEmail}`
                        : cloudSync.isAnonymous
                        ? isEn
                          ? 'Guest Cloud Session Active'
                          : 'جلسة ضيف سحابية نشطة'
                        : isEn
                        ? 'Supabase ready — sign in to sync'
                        : 'Supabase جاهز — سجّل الدخول للمزامنة'
                      : isEn
                      ? 'Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env to enable cloud sync'
                      : 'أضف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY في .env لتفعيل المزامنة السحابية'}
                  </span>
                  {cloudSync.lastSavedAt && (
                    <>
                      <span>·</span>
                      <span className="font-mono-num">
                        {isEn ? 'Last cloud save:' : 'آخر حفظ:'}{' '}
                        {new Date(cloudSync.lastSavedAt).toLocaleTimeString(isEn ? 'en-US' : 'ar-EG', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* JSON Backup Actions (always available, useful in strict iframe environments) */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleJsonFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={cloudSync.onExportJson}
                className="px-3.5 py-2 text-xs font-semibold text-[#CBD5E1] bg-[#16223A] hover:bg-[#203050] border border-white/10 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{isEn ? 'Export Save JSON' : 'تصدير حفظ JSON'}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 text-xs font-semibold text-[#CBD5E1] bg-[#16223A] hover:bg-[#203050] border border-white/10 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-[#E6B85C]" />
                <span>{isEn ? 'Import Save JSON' : 'استيراد حفظ JSON'}</span>
              </button>
            </div>
          </div>

          {cloudSync.statusMessage && (
            <div
              className={`px-3.5 py-2 rounded-lg text-xs border ${
                cloudSync.statusKind === 'error'
                  ? 'bg-[#2B1517] border-[#EF4444]/40 text-[#FCA5A5]'
                  : cloudSync.statusKind === 'ok'
                  ? 'bg-[#0F2922] border-[#10B981]/40 text-[#6EE7B7]'
                  : 'bg-[#0D1A2E] border-[#38BDF8]/35 text-[#BAE6FD]'
              }`}
            >
              {cloudSync.statusMessage}
            </div>
          )}

          {jsonImportNotice && (
            <div
              className={`px-3.5 py-2 rounded-lg text-xs border ${
                jsonImportNotice.ok
                  ? 'bg-[#0F2922] border-[#10B981]/40 text-[#6EE7B7]'
                  : 'bg-[#2B1517] border-[#EF4444]/40 text-[#FCA5A5]'
              }`}
            >
              {jsonImportNotice.text}
            </div>
          )}

          {cloudSync.configured && (
            cloudSync.userEmail || cloudSync.isAnonymous ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={cloudSync.busy}
                  onClick={() => void cloudSync.onCloudLoad()}
                  className="px-4 py-2 text-xs font-bold text-[#F1F5F9] bg-[#18253C] hover:bg-[#223454] disabled:opacity-40 border border-white/15 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <CloudDownload className="w-4 h-4 text-[#38BDF8]" />
                  <span>{isEn ? 'Load Cloud Save & Chat' : 'تحميل آخر حفظ ومحادثات'}</span>
                </button>
                <button
                  type="button"
                  disabled={cloudSync.busy}
                  onClick={() => void cloudSync.onCloudSave()}
                  className="px-4 py-2 text-xs font-bold text-[#0A0F1A] bg-[#38BDF8] hover:bg-[#7DD3FC] disabled:opacity-40 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>{isEn ? 'Save Progress & Chat to Cloud' : 'حفظ التقدم والمحادثات سحابياً الآن'}</span>
                </button>
                <button
                  type="button"
                  disabled={cloudSync.busy}
                  onClick={() => void cloudSync.onSignOut()}
                  className="px-3.5 py-2 text-xs font-semibold text-[#CBD5E1] bg-[#141D2F] hover:bg-[#1E2B45] border border-white/10 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Sign Out' : 'تسجيل الخروج'}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                <input
                  type="email"
                  dir="ltr"
                  value={cloudEmail}
                  onChange={(e) => setCloudEmail(e.target.value)}
                  placeholder={isEn ? 'hero@domain.tld' : 'hero@domain.tld'}
                  className="sm:col-span-4 min-h-[42px] px-3.5 py-2 text-xs sm:text-sm bg-[#0A0F1A] border border-white/15 rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
                />
                <input
                  type="password"
                  dir="ltr"
                  value={cloudPassword}
                  onChange={(e) => setCloudPassword(e.target.value)}
                  placeholder={isEn ? 'Password (6+ chars)' : 'كلمة المرور (6+ أحرف)'}
                  className="sm:col-span-3 min-h-[42px] px-3.5 py-2 text-xs sm:text-sm bg-[#0A0F1A] border border-white/15 rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
                />
                <div className="sm:col-span-5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={cloudSync.busy || !cloudEmail.trim() || cloudPassword.length < 6}
                    onClick={() => void cloudSync.onSignIn(cloudEmail, cloudPassword)}
                    className="min-h-[42px] px-3.5 py-2 text-xs font-bold text-[#0A0F1A] bg-[#38BDF8] hover:bg-[#7DD3FC] disabled:opacity-40 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {isEn ? 'Sign In' : 'دخول'}
                  </button>
                  <button
                    type="button"
                    disabled={cloudSync.busy || !cloudEmail.trim() || cloudPassword.length < 6}
                    onClick={() => void cloudSync.onSignUp(cloudEmail, cloudPassword)}
                    className="min-h-[42px] px-3.5 py-2 text-xs font-semibold text-[#F1F5F9] bg-[#18253C] hover:bg-[#223454] disabled:opacity-40 border border-white/10 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {isEn ? 'Register' : 'حساب جديد'}
                  </button>
                  <button
                    type="button"
                    disabled={cloudSync.busy}
                    onClick={() => void cloudSync.onSignInAnonymous()}
                    className="min-h-[42px] px-3.5 py-2 text-xs font-semibold text-[#E6B85C] bg-[#141D2F] hover:bg-[#1E2B45] disabled:opacity-40 border border-[#E6B85C]/30 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {isEn ? 'Quick Guest Link' : 'ربط سريع كضيف'}
                  </button>
                </div>
              </div>
            )
          )}
        </section>
      )}

      {/* Live World, Dimension & Room Chat System */}
      <section>
        <SystemChatPanel
          language={language}
          playerName={profile.avatar.name}
          playerRating={profile.rating}
          connected={connected}
          connectionMode={connectionMode}
          activeRoom={activeRoom}
          activeDimension={activeDimension || profile.dimensionCode}
          worldMessages={worldMessages}
          roomMessages={roomMessages}
          dimensionMessages={dimensionMessages}
          onSendChat={onSendChat}
        />
      </section>

      {/* Row 2: Ranked Champions Ladder & Direct Challenge */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#E6B85C]" />
            <h2 className="font-display text-xl font-bold text-[#F1F5F9]">
              {isEn ? 'Arena Champions Ladder & Ranked Duels' : 'سلم أبطال الميدان والتحدي المصنّف'}
            </h2>
          </div>
          <span className="text-xs text-[#94A3B8]">
            {isEn
              ? 'Win ranked duels to earn +34 Rating and bonus reward chests'
              : 'اربح النزالات المصنفة لجمع +34 نقطة تصنيف وصناديق مكافآت'}
          </span>
        </div>

        {profile.localJsonImported && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-950/45 border border-amber-400/35 text-xs text-amber-200">
            {isEn
              ? 'Note: This profile was loaded via Local JSON Import — ranked leaderboard uploads are locked to preserve fair ladder integrity.'
              : 'ملاحظة نزاهة: تم تحميل هذا الحساب عبر استيراد JSON محلي — تم تقييد رفع النتائج إلى لوحة الصدارة المصنّفة للحفاظ على عدالة الترتيب.'}
          </div>
        )}

        <div className="bg-[#121B2D]/90 backdrop-blur-md border border-[#E6B85C]/20 rounded-xl overflow-x-auto shadow-xl">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#94A3B8] bg-[#0D1422]/60 whitespace-nowrap">
                <th className="py-3.5 px-4 font-medium text-start">{isEn ? 'Rank' : 'المركز'}</th>
                <th className="py-3.5 px-4 font-medium text-start">{isEn ? 'Fighter' : 'المقاتل'}</th>
                <th className="py-3.5 px-4 font-medium text-start">
                  {isEn ? 'Weapon' : 'السلاح المفضل'}
                </th>
                <th className="py-3.5 px-4 font-medium text-start">{isEn ? 'Tier' : 'الرتبة'}</th>
                <th className="py-3.5 px-4 font-medium text-start">
                  {isEn ? 'Wins' : 'الانتصارات'}
                </th>
                <th className="py-3.5 px-4 font-medium text-start">
                  {isEn ? 'Rating' : 'التصنيف'}
                </th>
                <th className="py-3.5 px-4 font-medium text-end">{isEn ? 'Action' : 'إجراء'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(leaderboard.length > 0
                ? leaderboard
                : RIVAL_CHAMPIONS.map(
                    (c): LeaderboardEntry => ({
                      id: c.id,
                      name: c.name,
                      rankTitle: getRankLabel(c.rating, language),
                      rating: c.rating,
                      wins: c.wins,
                      weaponId: c.avatar.weaponId,
                      championId: c.id,
                      isLiveUser: false,
                    })
                  )
              ).map((entry, idx) => {
                const champ = RIVAL_CHAMPIONS.find(
                  (c) => c.id === entry.championId || c.id === entry.id
                );
                const isSelf = entry.name === profile.avatar.name && entry.isLiveUser;
                const displayName = champ ? trEntity(language, champ.id, entry.name) : entry.name;
                const displayRank = getRankLabel(entry.rating, language);
                const favArenaName = champ
                  ? trEntity(language, champ.arenaFavorite, ARENAS[champ.arenaFavorite].name)
                  : '';
                return (
                  <tr
                    key={entry.id}
                    className={`${isSelf ? 'bg-[#18253C]' : 'hover:bg-white/[0.03]'} transition-colors`}
                  >
                    <td className="py-3.5 px-4 font-mono-num font-bold text-[#CBD5E1] whitespace-nowrap">
                      #{idx + 1}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#F1F5F9] whitespace-nowrap">
                      <span>{displayName}</span>
                      {isSelf && (
                        <>
                          <span className="text-xs font-normal text-[#E6B85C] ms-2">
                            {isEn ? '(You)' : '(أنت)'}
                          </span>
                          <span className="text-[11px] font-medium text-[#38BDF8] ms-1.5">
                            · «{trTitleLabel(language, profile.avatar.title)}»
                          </span>
                        </>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#CBD5E1] whitespace-nowrap">
                      {trEntity(
                        language,
                        entry.weaponId,
                        WEAPONS[entry.weaponId]?.name || 'نصل الطليعة'
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#E6B85C] font-semibold whitespace-nowrap">
                      {displayRank}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-[#F1F5F9] whitespace-nowrap">{entry.wins}</td>
                    <td className="py-3.5 px-4 font-mono-num font-bold text-[#E6B85C] whitespace-nowrap">
                      {entry.rating}
                    </td>
                    <td className="py-3.5 px-4 text-end whitespace-nowrap">
                      {champ ? (
                        <button
                          type="button"
                          onClick={() => onChallengeChampion(champ, champ.arenaFavorite)}
                          className="px-3.5 py-1.5 text-xs font-bold text-[#0A0F1A] bg-[#E6B85C] hover:bg-[#F5D076] rounded-md whitespace-nowrap cursor-pointer"
                        >
                          {isEn
                            ? `Duel in ${favArenaName.split(' ')[0]}`
                            : `تحدَّ في ${favArenaName.split(' ')[0]}`}
                        </button>
                      ) : (
                        <span className="text-xs text-[#64748B]">
                          {isEn ? 'Ranked Player' : 'لاعب مصنّف'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};
