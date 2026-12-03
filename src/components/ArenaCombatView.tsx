import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUp,
  Backpack,
  Bell,
  Brain,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  Copy,
  Cpu,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Gem,
  Gift,
  Heart,
  Layers,
  Lock,
  LogOut,
  Map as MapIcon,
  Maximize2,
  MessageSquare,
  Minimize2,
  Monitor,
  Move,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Shield,
  Sliders,
  Smartphone,
  Sparkles,
  Star,
  Swords,
  Target,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type {
  AppLanguage,
  ArenaId,
  ArenaModifierId,
  AvatarConfig,
  CameraViewMode,
  ChatMessage,
  CombatDeckSlot,
  CompanionOrder,
  CompanionUnlockKind,
  ConnectionMode,
  ConsumableId,
  CustomSkillDef,
  DeathPenaltyResult,
  DeviceMode,
  DimensionExplorerSnapshot,
  DisplaySettings,
  DungeonDifficulty,
  DungeonId,
  GameMode,
  GraphicsQuality,
  HudCustomizationConfig,
  KeyBindingsConfig,
  MatchResult,
  OnlineFighterSnapshot,
  OnlineRoomSummary,
  OverworldNodeKind,
  PhysicalBagId,
  PlayerProfile,
  PowerId,
  RenderEngineMode,
  ResolvedRenderEngine,
  RivalChampion,
  SecretBossDef,
  StorageContainer,
  SystemTheme,
  WeaponId,
  WorldChestDef,
  WorldEventZoneDef,
  WorldMapPin,
  WorldTempleId,
  ZoneDeathRule,
} from '../types/game';
import {
  ARENAS,
  ARENA_MODIFIERS,
  CONSUMABLES,
  NPC_JOB_LIST,
  OVERWORLD_MAP,
  RANK_META,
  WEAPONS,
  checkPowerRequirements,
  dungeonToArenaDef,
  getPowerRank,
  resolvePowerDef,
} from '../data/gameCatalog';
import { MATRIX_ELEMENTS } from '../data/elementsMatrix';
import { findGeneratedCityNpcById } from '../data/worldPopulation';
import { DEFAULT_MARTIAL_COMBOS } from '../engine/martialNodeEngine';
import {
  computeFourBarCapacity,
  type ForbiddenConversionMode,
} from '../engine/energyCascadeEngine';
import {
  GATEKEEPER_FREE_WAYSTONE_ID,
  WORLD_BUILDINGS,
  WORLD_MANA_STAMINA_LAWS,
  WORLD_TEMPLES,
  checkTempleQualification,
  computeGatekeeperTollGold,
} from '../data/worldLaws';
import { ATLAS_CITIES } from '../data/etheriaWorldAtlas';
import { SoftwareRenderer3D } from '../engine/renderer3d';
import { WebGLRenderer3D } from '../engine/webglRenderer3d';
import {
  formatEtheriaHourHHMM,
  getEtheriaClockSnapshot,
  getMedievalWatchName,
} from '../engine/worldClock';
import { WebGLHybridAtmospherePass } from '../engine/hybridBooster';
import { resolveRenderEngine } from '../engine/webglCapability';
import { CombatSimulation, HudSnapshot } from '../engine/combatSimulation';
import { audioSynth } from '../engine/audioSynth';
import type { OnlineDamageEvent, OnlineVfxEvent } from '../hooks/useMultiplayerSocket';
import { SystemChatPanel } from './SystemChatPanel';
import { copyTextSafe } from '../utils/clipboard';
import { generateRandomDimensionCode, sanitizeDimensionCode } from '../lib/authClient';
import { HudCustomizerModal } from './HudCustomizerModal';
import { WorldMapModal } from './WorldMapModal';
import { StorageAndBagModal } from './StorageAndBagModal';
import { BuildingInteriorModal } from './BuildingInteriorModal';
import { PendingWorldGate, WorldGateModal } from './WorldGateModal';
import { useAdaptiveUI } from '../hooks/useAdaptiveUI';
import {
  DEFAULT_DISPLAY_SETTINGS,
  DEFAULT_HUD_CONFIG,
  DEFAULT_KEY_BINDINGS,
  formatKeyCodeLabel,
} from '../data/controlDefaults';
import {
  trDesc,
  trEntity,
  trHeavySkill,
  trNpcLine,
  trNpcService,
  trTagline,
  trTitleLabel,
} from '../i18n/translations';

interface ArenaCombatViewProps {
  profile: PlayerProfile;
  language?: AppLanguage;
  mode: GameMode;
  arenaId: ArenaId;
  endlessMode?: boolean;
  dungeonId?: DungeonId;
  dungeonDifficulty?: DungeonDifficulty;
  activeModifiers?: ArenaModifierId[];
  rivalChampion?: RivalChampion;
  localP2Avatar?: AvatarConfig;
  onlineRoom?: OnlineRoomSummary | null;
  onlineSelfId?: string;
  onlineFighters?: OnlineFighterSnapshot[];
  koAnnouncement?: string;
  dimensionCode?: string;
  activeDimension?: string | null;
  dimensionExplorers?: DimensionExplorerSnapshot[];
  dimensionMessages?: ChatMessage[];
  dimensionError?: string;
  onJoinDimension?: (params: {
    code: string;
    avatar: AvatarConfig;
    weaponLevel: number;
    x: number;
    y: number;
    z: number;
    yaw: number;
    regionName?: string;
  }) => void;
  onLeaveDimension?: () => void;
  onDimensionStateSend?: (state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    animState: OnlineFighterSnapshot['animState'];
    animTimer: number;
    regionName?: string;
  }) => void;
  onChangeDimensionCode?: (code: string) => Promise<{ ok: boolean; code: string; message: string }>;
  systemTheme?: SystemTheme;
  onToggleSystemTheme?: () => void;
  onChangeLanguage?: (lang: AppLanguage) => void;
  chatConnected?: boolean;
  chatMode?: ConnectionMode;
  worldMessages?: ChatMessage[];
  roomMessages?: ChatMessage[];
  onSendChat?: (
    channel: 'world' | 'room' | 'dimension',
    text: string,
    senderName: string,
    senderRank: string,
    isQuick?: boolean
  ) => void;
  onOnlineStateSend?: (state: Record<string, unknown>) => void;
  onOnlineHitSend?: (payload: {
    targetId: string;
    damage: number;
    critical: boolean;
    knockX: number;
    knockZ: number;
  }) => void;
  onOnlineVfxSend?: (payload: { kind: string; x: number; z: number; color: string; radius: number }) => void;
  onBindOnlineListeners?: (
    onDamage: ((ev: OnlineDamageEvent) => void) | null,
    onVfx: ((ev: OnlineVfxEvent) => void) | null
  ) => void;
  onChangeQuality: (q: GraphicsQuality) => void;
  onChangeRenderEngine?: (mode: RenderEngineMode) => void;
  onChangeDisplaySettings?: (
    updater: DisplaySettings | ((prev: DisplaySettings) => DisplaySettings)
  ) => void;
  onResetDisplaySettings?: () => void;
  onChangeKeyBindings?: (next: KeyBindingsConfig) => void;
  onResetKeyBindings?: () => void;
  onChangeHudConfig?: (next: HudCustomizationConfig) => void;
  onResetHudConfig?: () => void;
  onChangeCamera: (c: CameraViewMode) => void;
  onChangeDeviceMode: (d: DeviceMode) => void;
  onToggleLandscape?: (locked: boolean) => void;
  onSwapCombatSkillSlot?: (
    slotIdx: 0 | 1 | 2 | 3,
    powerId: PowerId,
    deckIdx?: 0 | 1 | number | string
  ) => boolean;
  onSetActiveSkillDeck?: (deckIdx: 0 | 1) => void;
  onSelectCombatDeck?: (deckIdOrIdx: string | number) => void;
  onCreateCombatDeck?: (customName?: string) => { ok: boolean; deckId?: string; message: string };
  onSetCombatDeckStance?: (deckId: string, stanceId: string) => void;
  onToggleCombatDeck?: () => 0 | 1;
  onConsumeItem?: (id: ConsumableId, source?: 'bag' | 'spatial') => boolean;
  onPayGatekeeperToll?: (costGold: number, destLabel: string) => { ok: boolean; message: string };
  onDiscoverRegion?: (regionId: string, name: string, gold: number, xp: number) => void;
  onOpenWorldChest?: (chest: WorldChestDef) => void;
  onGatherNode?: (kind: OverworldNodeKind, label: string) => void;
  onExploreChunk?: (chunkKey: string) => void;
  onDefeatSecretBoss?: (boss: SecretBossDef) => void;
  onCompleteWorldEvent?: (zone: WorldEventZoneDef) => void;
  onCritLanded?: () => void;
  onFusionCast?: () => void;
  onAcceptNpcJob?: (jobId: string) => { ok: boolean; message: string };
  onCompleteNpcJob?: (jobId: string) => { ok: boolean; message: string };
  onSellSingleResource?: (kind: OverworldNodeKind) => { ok: boolean; message: string };
  onSellAllResources?: () => { ok: boolean; message: string };
  onExchangeGuildMarks?: (option: 'gold' | 'gems' | 'mythic_chest') => { ok: boolean; message: string };
  onWarpFromWorld?: (arenaId: ArenaId) => void;
  onEnterDungeonGate?: (dungeonId: DungeonId) => { ok: boolean; reason?: string } | void;
  initialWorldPos?: { x: number; z: number };
  launchedFromWorld?: boolean;
  onEnterArenaFromGate?: (
    arenaId: ArenaId,
    mode: 'unified_clash' | 'monster_raid',
    worldPos: { x: number; z: number }
  ) => void;
  onEnterDungeonFromGate?: (
    dungeonId: DungeonId,
    worldPos: { x: number; z: number }
  ) => { ok: boolean; reason?: string } | void;
  onToggleEndlessMode?: (next: boolean) => void;
  onToggleModifier?: (id: ArenaModifierId) => void;
  onChangeDungeonDifficulty?: (diff: DungeonDifficulty) => void;
  canEnterDungeon?: (dungeonId: DungeonId) => { ok: boolean; reason?: string };
  onReturnToWorld?: () => void;
  onToggleCartography?: (next?: boolean) => void;
  onAddMapPin?: (pin: Omit<WorldMapPin, 'id' | 'createdAt'>) => void;
  onUpdateMapPin?: (
    id: string,
    patch: Partial<Pick<WorldMapPin, 'label' | 'note' | 'icon' | 'color'>>
  ) => void;
  onDeleteMapPin?: (id: string) => void;
  onTransferStorageItem?: (
    itemId: string,
    from: StorageContainer,
    to: StorageContainer,
    qty?: number
  ) => { ok: boolean; message: string };
  onRestAtInn?: () => { ok: boolean; message: string };
  onBuyDungeonSeal?: (method: 'gold' | 'marks') => { ok: boolean; message: string };
  onUnlockCompanion?: (kind: CompanionUnlockKind, archetypeId?: string) => { ok: boolean; message: string };
  onSelectCompanionArchetype?: (archetypeId: string) => { ok: boolean; message: string };
  onUpgradeCompanionBond?: () => { ok: boolean; message: string };
  onSetCompanionOrder?: (order: CompanionOrder) => void;
  onForgeCombatSkill?: (skill: CustomSkillDef) => boolean;
  onUpgradeWeapon?: (id: WeaponId, useStone?: boolean) => { ok: boolean; message: string };
  onCraftRecipe?: (recipeId: string) => { ok: boolean; message: string };
  onBuyOrEquipPhysicalBag?: (bagId: PhysicalBagId) => { ok: boolean; message: string };
  onBuyConsumable?: (id: ConsumableId, qty?: number) => { ok: boolean; message: string };
  onUpgradeSpatialStorage?: () => { ok: boolean; message: string };
  onClaimTempleBlessing?: (templeId: WorldTempleId) => { ok: boolean; message: string };
  onSyncSoul?: (nextSoul: number) => void;
  onSoulFreezeTriggered?: () => void;
  onDeathPenalty?: (rule: ZoneDeathRule) => DeathPenaltyResult;
  onToggleManaBreathing?: (active: boolean) => void;
  onToggleEyeOfTruth?: (active: boolean) => void;
  onToggleSound: () => void;
  onMatchComplete: (result: MatchResult) => void;
  onExit: () => void;
}

const CAMERA_CYCLE: CameraViewMode[] = [
  'third_person',
  'over_shoulder',
  'isometric_3d',
  'side_fighter',
  'top_tactical',
  'cinematic_free',
];

function getCameraLabel(view: CameraViewMode, isEn: boolean): string {
  switch (view) {
    case 'third_person':
      return isEn ? '3rd Person' : 'منظور ثالث';
    case 'over_shoulder':
      return isEn ? 'Over Shoulder' : 'خلف الكتف';
    case 'isometric_3d':
      return isEn ? 'Isometric 3D' : 'إيزومتري 3D';
    case 'side_fighter':
      return isEn ? 'Side Fighter' : 'جانبي قتالي';
    case 'top_tactical':
      return isEn ? 'Top Tactical' : 'علوي تكتيكي';
    case 'cinematic_free':
      return isEn ? 'Cinematic Free' : 'سينمائي حر';
  }
}

const QUALITY_CYCLE: GraphicsQuality[] = ['eco', 'balanced', 'high', 'ultra', 'mythic', 'impossible'];

function getQualityLabel(q: GraphicsQuality, isEn: boolean): string {
  switch (q) {
    case 'eco':
      return isEn ? 'Eco' : 'اقتصادي';
    case 'balanced':
      return isEn ? 'Balanced' : 'متوازن';
    case 'high':
      return isEn ? 'High' : 'عالي';
    case 'ultra':
      return isEn ? 'Ultra' : 'فائق';
    case 'mythic':
      return isEn ? 'Mythic' : 'أسطوري';
    case 'impossible':
      return isEn ? 'Impossible' : 'مستحيلة';
  }
}

const SKILL_ACCENTS = ['#38BDF8', '#C084FC', '#10B981', '#F59E0B'] as const;

function getMedievalWatchLabel(hour: number, isEn: boolean): string {
  return getMedievalWatchName(hour, isEn);
}

export const ArenaCombatView: React.FC<ArenaCombatViewProps> = ({
  profile,
  language = 'ar',
  mode,
  arenaId,
  endlessMode = false,
  dungeonId = 'bone_crypt',
  dungeonDifficulty = 'normal',
  activeModifiers = [],
  rivalChampion,
  localP2Avatar,
  onlineRoom,
  onlineSelfId,
  onlineFighters,
  koAnnouncement,
  dimensionCode = 'ETHERIA-PRIME',
  activeDimension,
  dimensionExplorers,
  dimensionMessages = [],
  dimensionError,
  onJoinDimension,
  onLeaveDimension,
  onDimensionStateSend,
  onChangeDimensionCode,
  systemTheme = 'royal_cyan',
  onToggleSystemTheme,
  onChangeLanguage,
  chatConnected = false,
  chatMode,
  worldMessages = [],
  roomMessages = [],
  onSendChat,
  onOnlineStateSend,
  onOnlineHitSend,
  onOnlineVfxSend,
  onBindOnlineListeners,
  onChangeQuality,
  onChangeRenderEngine,
  onChangeDisplaySettings,
  onResetDisplaySettings,
  onChangeKeyBindings,
  onResetKeyBindings,
  onChangeHudConfig,
  onResetHudConfig,
  onChangeCamera,
  onChangeDeviceMode,
  onToggleLandscape,
  onSwapCombatSkillSlot,
  onSetActiveSkillDeck,
  onSelectCombatDeck,
  onCreateCombatDeck,
  onSetCombatDeckStance,
  onToggleCombatDeck,
  onConsumeItem,
  onPayGatekeeperToll,
  onDiscoverRegion,
  onOpenWorldChest,
  onGatherNode,
  onExploreChunk,
  onDefeatSecretBoss,
  onCompleteWorldEvent,
  onCritLanded,
  onFusionCast,
  onAcceptNpcJob,
  onCompleteNpcJob,
  onSellSingleResource,
  onSellAllResources,
  onExchangeGuildMarks,
  onWarpFromWorld,
  onEnterDungeonGate,
  initialWorldPos,
  launchedFromWorld = false,
  onEnterArenaFromGate,
  onEnterDungeonFromGate,
  onToggleEndlessMode,
  onToggleModifier,
  onChangeDungeonDifficulty,
  canEnterDungeon,
  onReturnToWorld,
  onToggleCartography,
  onAddMapPin,
  onUpdateMapPin,
  onDeleteMapPin,
  onTransferStorageItem,
  onRestAtInn,
  onBuyDungeonSeal,
  onUnlockCompanion,
  onSelectCompanionArchetype,
  onUpgradeCompanionBond,
  onSetCompanionOrder,
  onForgeCombatSkill,
  onUpgradeWeapon,
  onCraftRecipe,
  onBuyOrEquipPhysicalBag,
  onBuyConsumable,
  onUpgradeSpatialStorage,
  onClaimTempleBlessing,
  onSyncSoul,
  onSoulFreezeTriggered,
  onDeathPenalty,
  onToggleManaBreathing,
  onToggleEyeOfTruth,
  onToggleSound,
  onMatchComplete,
  onExit,
}) => {
  const isEn = language === 'en';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<CombatSimulation | null>(null);
  const rendererRef = useRef<SoftwareRenderer3D | null>(null);
  const webglRendererRef = useRef<WebGLRenderer3D | null>(null);
  const heavyGestureRef = useRef<{ timer: number | null; switched: boolean; startX: number; startY: number }>({
    timer: null,
    switched: false,
    startX: 0,
    startY: 0,
  });
  const dragCamRef = useRef<{
    active: boolean;
    lastX: number;
    lastY: number;
    moved: number;
    pointerType: string;
    button: number;
  }>({ active: false, lastX: 0, lastY: 0, moved: 0, pointerType: 'mouse', button: 0 });

  const keyBindings = profile.keyBindings || DEFAULT_KEY_BINDINGS;
  const hudConfig = profile.hudConfig || DEFAULT_HUD_CONFIG;
  const displaySettings = profile.displaySettings || DEFAULT_DISPLAY_SETTINGS;
  const keyBindingsRef = useRef(keyBindings);
  keyBindingsRef.current = keyBindings;
  const hudConfigRef = useRef(hudConfig);
  hudConfigRef.current = hudConfig;
  const displaySettingsRef = useRef(displaySettings);
  displaySettingsRef.current = displaySettings;

  const [forcedFallbackEngine, setForcedFallbackEngine] = useState<'canvas2d' | null>(null);
  const [engineToast, setEngineToast] = useState('');
  const resolvedEngine: ResolvedRenderEngine =
    forcedFallbackEngine ?? resolveRenderEngine(profile.renderEngine || 'auto');

  useEffect(() => {
    setForcedFallbackEngine((prev) => (prev !== null ? null : prev));
  }, [profile.renderEngine]);

  const joystickRef = useRef<HTMLDivElement | null>(null);
  const joyKnobElRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const camPointerIdRef = useRef<number | null>(null);
  const floatingJoyAnchorClientRef = useRef<{ x: number; y: number } | null>(null);
  const [floatingStickShift, setFloatingStickShift] = useState<{ x: number; y: number } | null>(null);
  const layoutDragRef = useRef<{
    target: 'joystick' | 'actions';
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const setJoyKnobVisual = (x: number, y: number, active: boolean) => {
    const knob = joyKnobElRef.current;
    if (!knob) return;
    knob.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${active ? 1.06 : 1})`;
  };

  const [paused, setPaused] = useState(false);
  const [isEditingTouchLayout, setIsEditingTouchLayout] = useState(false);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [sessionNonce, setSessionNonce] = useState(0);
  const [showWorldMap, setShowWorldMap] = useState(false);
  const [showTeleportDrawer, setShowTeleportDrawer] = useState(false);
  const [teleportDrawerNotice, setTeleportDrawerNotice] = useState<{ text: string; kind: 'ok' | 'warn' } | null>(null);
  const [dimensionDraft, setDimensionDraft] = useState(dimensionCode);
  const [dimCodeCopied, setDimCodeCopied] = useState(false);
  const [roomCodeCopied, setRoomCodeCopied] = useState(false);
  const [showStorageModal, setShowStorageModal] = useState(false);
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [showUtilityDrawer, setShowUtilityDrawer] = useState(false);
  const [showQuickSwap, setShowQuickSwap] = useState(false);
  const [quickSwapSlot, setQuickSwapSlot] = useState<0 | 1 | 2 | 3>(0);
  const [quickSwapDeck, setQuickSwapDeck] = useState<string>(
    profile.avatar.activeCombatDeckId || profile.avatar.combatDecks?.[0]?.id || 'deck_1'
  );
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [npcNotice, setNpcNotice] = useState('');
  const [activeBuildingId, setActiveBuildingId] = useState<string | null>(null);
  const [activeTempleId, setActiveTempleId] = useState<WorldTempleId | null>(null);
  const [templeModalNotice, setTempleModalNotice] = useState('');
  const [pendingGate, setPendingGate] = useState<PendingWorldGate | null>(null);
  const [gateToast, setGateToast] = useState('');

  const showWorldMapRef = useRef(showWorldMap);
  showWorldMapRef.current = showWorldMap;
  const showTeleportDrawerRef = useRef(showTeleportDrawer);
  showTeleportDrawerRef.current = showTeleportDrawer;
  const showStorageModalRef = useRef(showStorageModal);
  showStorageModalRef.current = showStorageModal;
  const activeNpcIdRef = useRef(activeNpcId);
  activeNpcIdRef.current = activeNpcId;
  const activeBuildingIdRef = useRef(activeBuildingId);
  activeBuildingIdRef.current = activeBuildingId;
  const activeTempleIdRef = useRef(activeTempleId);
  activeTempleIdRef.current = activeTempleId;
  const pendingGateRef = useRef(pendingGate);
  pendingGateRef.current = pendingGate;
  const showChatDrawerRef = useRef(showChatDrawer);
  showChatDrawerRef.current = showChatDrawer;
  const showCustomizerRef = useRef(showCustomizer);
  showCustomizerRef.current = showCustomizer;
  const showUtilityDrawerRef = useRef(showUtilityDrawer);
  showUtilityDrawerRef.current = showUtilityDrawer;
  const showQuickSwapRef = useRef(showQuickSwap);
  showQuickSwapRef.current = showQuickSwap;
  const onDimensionStateSendRef = useRef(onDimensionStateSend);
  onDimensionStateSendRef.current = onDimensionStateSend;
  const quickSwapOpenedAtRef = useRef(0);
  const [quickSwapNotice, setQuickSwapNotice] = useState<{ text: string; kind: 'ok' | 'warn' } | null>(null);
  const [recentNotices, setRecentNotices] = useState<string[]>([]);
  const lastBannerRef = useRef<string>('');
  const [forbiddenMode, setForbiddenMode] = useState<ForbiddenConversionMode>('blood_to_mana');
  const [deathPenaltyModal, setDeathPenaltyModal] = useState<DeathPenaltyResult | null>(null);
  const lastDeathPenaltyTsRef = useRef<number>(profile.lastDeathPenalty?.timestamp || 0);

  const openQuickSwap = () => {
    quickSwapOpenedAtRef.current = performance.now();
    setQuickSwapNotice(null);
    const snap = simRef.current?.getHudSnapshot();
    setQuickSwapDeck(
      snap?.activeCombatDeckId ||
        profile.avatar.activeCombatDeckId ||
        profile.avatar.combatDecks?.[0]?.id ||
        'deck_1'
    );
    setShowWorldMap(false);
    setShowStorageModal(false);
    setShowChatDrawer(false);
    setShowQuickSwap(true);
  };

  const closeQuickSwap = () => {
    if (performance.now() - quickSwapOpenedAtRef.current < 260) return;
    setShowQuickSwap(false);
  };

  const [landscapeMode, setLandscapeMode] = useState<boolean>(profile.landscapeLocked);
  const adaptive = useAdaptiveUI({
    deviceMode: profile.deviceMode,
    landscapeLocked: landscapeMode,
    hudConfig,
  });

  const useCssLandscapeRotation = adaptive.useCssLandscapeRotation;
  const useCssLandscapeRef = useRef(useCssLandscapeRotation);
  useCssLandscapeRef.current = useCssLandscapeRotation;
  const isCompactLandscape = adaptive.isShortLandscape || useCssLandscapeRotation;
  const resizeCanvasFnRef = useRef<(() => void) | null>(null);
  const npcToastTimerRef = useRef<number | null>(null);

  const displayMap =
    mode === 'world_explore'
      ? OVERWORLD_MAP
      : mode === 'dungeon_raid'
      ? dungeonToArenaDef(dungeonId, dungeonDifficulty)
      : ARENAS[arenaId];
  const weapon = WEAPONS[profile.avatar.weaponId];
  const initialSlotPowers = profile.avatar.powerSlots.map((pid) =>
    resolvePowerDef(pid, profile.customSkills)
  );

  const [hud, setHud] = useState<HudSnapshot>({
    hp: 200,
    maxHp: 200,
    energy: 100,
    maxEnergy: 100,
    mana: 110,
    maxMana: 110,
    stamina: 110,
    maxStamina: 110,
    staminaExhausted: false,
    wave: 1,
    totalWaves: mode === 'dungeon_raid' ? 4 : mode === 'unified_clash' && !endlessMode ? 5 : undefined,
    isDungeon: mode === 'dungeon_raid',
    kills: 0,
    combo: 0,
    comboTimer: 0,
    parryCount: 0,
    heavyCd: 0,
    heavyMaxCd: 4.2,
    powerCd: 0,
    powerMaxCd: initialSlotPowers[0].cooldown,
    secondaryCd: 0,
    secondaryMaxCd: initialSlotPowers[1].cooldown,
    slotCooldowns: [0, 0, 0, 0],
    slotMaxCooldowns: [
      initialSlotPowers[0].cooldown,
      initialSlotPowers[1].cooldown,
      initialSlotPowers[2].cooldown,
      initialSlotPowers[3].cooldown,
    ],
    slotPowers:
      profile.avatar.activeDeckIndex === 1 && profile.avatar.secondaryPowerSlots
        ? profile.avatar.secondaryPowerSlots
        : profile.avatar.powerSlots,
    primarySlotPowers: profile.avatar.powerSlots,
    secondarySlotPowers: profile.avatar.secondaryPowerSlots || profile.avatar.powerSlots,
    activeDeckIndex: profile.avatar.activeDeckIndex === 1 ? 1 : 0,
    timeScale: 1,
    swapCharges: 3,
    maxSwapCharges: 3,
    swapRechargeSec: 0,
    swapBlockedReason: null,
    mindOverclockSec: 0,
    mindOverclockUsesLeft: 2,
    dodgeCd: 0,
    sprintActive: false,
    activeModifiers,
    playerX: 0,
    playerZ: 6,
    scoreP1: 0,
    scoreP2: 0,
    elapsedSec: 0,
    bannerText: '',
    fps: 60,
    onlineCount: 1,
    arenaRadius: displayMap.radius,
    playerYaw: 0,
    radarPoints: [],
    onHighGround: false,
    terrainNote: '',
    activeMission: null,
    missionsDone: 0,
    consumables: {
      elixir_heal: profile.consumables.elixir_heal || 0,
      scroll_energy: profile.consumables.scroll_energy || 0,
      tonic_fury: profile.consumables.tonic_fury || 0,
      stun_bomb: profile.consumables.stun_bomb || 0,
      healing_ward: profile.consumables.healing_ward || 0,
      loot_elixir: profile.consumables.loot_elixir || 0,
      treasure_compass: profile.consumables.treasure_compass || 0,
      scroll_tp_random: profile.consumables.scroll_tp_random || 0,
      scroll_tp_targeted: profile.consumables.scroll_tp_targeted || 0,
      soul_elixir: profile.consumables.soul_elixir || 0,
      phoenix_soul_crystal: profile.consumables.phoenix_soul_crystal || 0,
    },
    isOverworld: mode === 'world_explore',
    currentRegionName: mode === 'world_explore' ? (isEn ? 'Haven Sanctuary' : 'قرية الملاذ الآمنة') : undefined,
    nearbyInteractable: null,
    npcDialogue: null,
    discoveredRegionsCount: profile.discoveredRegions.length,
    totalRegionsCount: OVERWORLD_MAP.regions?.length || 9,
    openedChestsCount: profile.openedWorldChests.length,
    totalChestsCount: OVERWORLD_MAP.worldChests?.length || 12,
    discoveredWaystonesCount: profile.discoveredRegions.length,
    totalWaystonesCount: OVERWORLD_MAP.worldWaystones?.length || 9,
    unlockedSkillSlots: profile.unlockedSkillSlots,
    currentChunkKey: '0,0',
    activeChunksCount: 9,
    discoveredChunksCount: profile.exploredChunks.length,
    currentBiomeColor: '#22C55E',
    inSafeCity: mode === 'world_explore',
    companionName: profile.companionUnlocked ? profile.companion.name : undefined,
    companionUnlocked: profile.companionUnlocked,
    companionDeployed: Boolean(profile.companionUnlocked && profile.companion.enabled),
    companionOrder: profile.companion.order || 'aggressive',
    companionKind: profile.companionUnlockKind,
    companionRole: profile.companion.role,
    companionBondLevel: profile.companion.bondLevel || 1,
    cartographyActive: Boolean(profile.cartographySkillActive),
    manaInfusionActive: false,
    transmuteCd: 0,
    worldTimeHour: getEtheriaClockSnapshot().worldTimeHour,
    worldTimePhase: getEtheriaClockSnapshot().phase,
    worldForgedCount: 0,
    // V0.008 Live HUD Telemetry
    blood: 200,
    maxBlood: 200,
    soul: profile.soulEnergy ?? 1,
    maxSoul: computeFourBarCapacity({
      stats: profile.avatar.stats,
      bodyLevels: profile.martialBodyLevels,
      unlockedMentalSkills: profile.unlockedMentalSkills,
      mentalSkillLevels: profile.mentalSkillLevels,
      soulArchetypeId: profile.soulArchetypeId,
    }).maxSoul,
    bloodDrainingWarning: false,
    paralysisSeconds: 0,
    innateElement: profile.innateElement || 'fire',
    innateElements:
      profile.innateElements && profile.innateElements.length > 0
        ? profile.innateElements
        : [profile.innateElement || 'fire'],
    weakElement: profile.weakElement || 'ice',
    manaBreathingActive: Boolean(profile.manaBreathingEnabled),
    canManaBreathing: profile.unlockedMentalSkills.includes('mana_sensing'),
    eyeOfTruthActive: Boolean(profile.eyeOfTruthEnabled),
    canEyeOfTruth: profile.unlockedMentalSkills.includes('eye_of_truth'),
    canForbiddenConvert: profile.unlockedMentalSkills.includes('forbidden_conversion'),
    hasVitalityRoot: profile.unlockedMentalSkills.includes('vitality_root'),
    auraMasteryElement: profile.auraMasteryElement ?? null,
    zoneDeathRule: mode === 'world_explore' ? 'safe_no_loss' : mode === 'dungeon_raid' ? 'dungeon_awaken' : 'wilds_half_core',
    lastSparkWarning: Boolean(profile.lastSparkWarning),
    lastDeathPenalty: null,
    rearThreatAlert: false,
    sensoryNote: '',
    activeStanceIndex: 0,
    martialSlots: DEFAULT_MARTIAL_COMBOS.slice(0, 3),
    martialCooldowns: [0, 0, 0],
    martialMaxCooldowns: [1.5, 1.5, 1.5],
    combatDecks: profile.avatar.combatDecks || [
      { id: 'deck_1', name: isEn ? 'Deck 1' : 'طقم 1', powerSlots: profile.avatar.powerSlots },
      {
        id: 'deck_2',
        name: isEn ? 'Deck 2' : 'طقم 2',
        powerSlots: profile.avatar.secondaryPowerSlots || profile.avatar.powerSlots,
      },
    ],
    activeCombatDeckId:
      profile.avatar.activeCombatDeckId || profile.avatar.combatDecks?.[0]?.id || 'deck_1',
    luckySurvivesTriggered: 0,
    eyeTargetInfo: null,
  });

  const activePowerSlots = hud.slotPowers || profile.avatar.powerSlots;
  const slotPowers = activePowerSlots.map((pid) => resolvePowerDef(pid, profile.customSkills));

  const isMobile = profile.deviceMode === 'mobile';
  const showTouchControls = adaptive.showTouchControls;
  const hardPaused =
    paused ||
    isEditingTouchLayout ||
    showWorldMap ||
    showTeleportDrawer ||
    showStorageModal ||
    showChatDrawer ||
    showCustomizer ||
    Boolean(activeNpcId) ||
    Boolean(activeBuildingId) ||
    Boolean(activeTempleId) ||
    Boolean(pendingGate) ||
    Boolean(matchResult);
  const anyOverlayOpen = hardPaused || showQuickSwap;
  const anyOverlayOpenRef = useRef(anyOverlayOpen);
  anyOverlayOpenRef.current = anyOverlayOpen;
  const hardPausedRef = useRef(hardPaused);
  hardPausedRef.current = hardPaused;

  // Hard-pause for menus, OR Deep Tactical Bullet-Time Slow-Motion (4%) for Quick Skill Swapper
  useEffect(() => {
    if (simRef.current) {
      simRef.current.paused = hardPaused;
      if (showQuickSwap && !hardPaused) {
        simRef.current.timeScale = mode === 'pvp_online' ? 1 : 0.04;
      } else {
        simRef.current.timeScale = 1;
      }
    }
    if (anyOverlayOpen) {
      setShowUtilityDrawer((prev) => (prev ? false : prev));
      dragCamRef.current.active = false;
      camPointerIdRef.current = null;
      joyPointerIdRef.current = null;
      floatingJoyAnchorClientRef.current = null;
      setFloatingStickShift(null);
      setJoyKnobVisual(0, 0, false);
      simRef.current?.setVirtualMove(0, 0);
    }
  }, [anyOverlayOpen, hardPaused, showQuickSwap, mode]);

  // Track rolling notifications feed from combat banners and announcements
  useEffect(() => {
    const incoming = koAnnouncement || hud.bannerText;
    if (!incoming || incoming === lastBannerRef.current) return;
    lastBannerRef.current = incoming;
    setRecentNotices((prev) => [incoming, ...prev.filter((n) => n !== incoming)].slice(0, 3));
  }, [hud.bannerText, koAnnouncement]);

  // Trigger Zone-Aware Death Penalty / Dungeon Awaken / True Reset Modal
  useEffect(() => {
    const dp = hud.lastDeathPenalty;
    if (!dp || dp.timestamp <= lastDeathPenaltyTsRef.current) return;
    lastDeathPenaltyTsRef.current = dp.timestamp;
    if (dp.statsLostTotal > 0 || dp.trueResetTriggered || dp.rule === 'dungeon_awaken') {
      setDeathPenaltyModal(dp);
    }
  }, [hud.lastDeathPenalty]);

  // Clean up fullscreen/orientation lock on unmount
  useEffect(() => {
    return () => {
      try {
        (screen.orientation as { unlock?: () => void })?.unlock?.();
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => undefined);
        }
      } catch {
        // Ignore browser restrictions
      }
    };
  }, []);

  // Re-sync WebCanvas resolution immediately when rotating or resizing viewport
  useEffect(() => {
    resizeCanvasFnRef.current?.();
    const raf = requestAnimationFrame(() => resizeCanvasFnRef.current?.());
    return () => cancelAnimationFrame(raf);
  }, [adaptive.useCssLandscapeRotation, adaptive.rawWidth, adaptive.rawHeight]);

  const closeCustomizerStable = useCallback(() => setShowCustomizer(false), []);
  const changeRenderEngineStable = useCallback(
    (m: RenderEngineMode) => onChangeRenderEngine?.(m),
    [onChangeRenderEngine]
  );
  const changeHudConfigStable = useCallback(
    (cfg: HudCustomizationConfig) => onChangeHudConfig?.(cfg),
    [onChangeHudConfig]
  );
  const resetHudConfigStable = useCallback(() => onResetHudConfig?.(), [onResetHudConfig]);
  const changeKeyBindingsStable = useCallback(
    (kb: KeyBindingsConfig) => onChangeKeyBindings?.(kb),
    [onChangeKeyBindings]
  );
  const resetKeyBindingsStable = useCallback(() => onResetKeyBindings?.(), [onResetKeyBindings]);

  const handleToggleLandscape = async () => {
    const next = !landscapeMode;
    setLandscapeMode(next);
    onToggleLandscape?.(next);

    try {
      if (next) {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen().catch(() => undefined);
        }
        const orient = screen.orientation as { lock?: (mode: string) => Promise<void> } | undefined;
        if (orient?.lock) {
          await orient.lock('landscape').catch(() => undefined);
        }
      } else {
        const orient = screen.orientation as { unlock?: () => void } | undefined;
        orient?.unlock?.();
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen().catch(() => undefined);
        }
      }
    } catch {
      // Fallback CSS landscape rotation handles browsers/iframes that disallow orientation lock
    }
  };

  // Sync live quality, camera, display settings, language, keybindings, combat assists, and floating damage setting into active simulation
  useEffect(() => {
    if (simRef.current) {
      simRef.current.quality = profile.quality;
      simRef.current.cameraView = profile.cameraView;
      simRef.current.setKeyBindings(keyBindings);
      simRef.current.setShowFloatingDamage(hudConfig.widgets.floatingDamage);
      simRef.current.setAutoDrinkHeal(hudConfig.autoDrinkHeal ?? true);
      simRef.current.setAutoLockOnAttack(hudConfig.autoLockOnAttack ?? true);
      simRef.current.setDisplaySettings(displaySettings);
      simRef.current.setLanguage(language);
    }
    webglRendererRef.current?.setDisplaySettings?.(displaySettings);
    resizeCanvasFnRef.current?.();
  }, [
    profile.quality,
    profile.cameraView,
    keyBindings,
    hudConfig.widgets.floatingDamage,
    hudConfig.autoDrinkHeal,
    hudConfig.autoLockOnAttack,
    displaySettings,
    language,
  ]);

  // Reset virtual joystick when switching to desktop touch-off mode
  useEffect(() => {
    if (!showTouchControls) {
      simRef.current?.setVirtualMove(0, 0);
      setJoyKnobVisual(0, 0, false);
    }
  }, [showTouchControls]);

  // Sync live consumables count and split Bag/Spatial containers + claimed Temples into CombatSimulation
  useEffect(() => {
    simRef.current?.syncLocalConsumables(profile.consumables);
  }, [profile.consumables]);

  useEffect(() => {
    simRef.current?.syncStorageContainers(profile.physicalBagItems, profile.spatialStorageItems);
  }, [profile.physicalBagItems, profile.spatialStorageItems]);

  useEffect(() => {
    simRef.current?.setClaimedTemples(profile.claimedTemples);
  }, [profile.claimedTemples]);

  useEffect(() => {
    if (profile.avatar.combatDecks && profile.avatar.combatDecks.length > 0) {
      simRef.current?.syncCombatDecks(profile.avatar.combatDecks, profile.avatar.activeCombatDeckId);
    }
  }, [profile.avatar.combatDecks, profile.avatar.activeCombatDeckId]);

  // Sync incoming online fighters snapshots
  useEffect(() => {
    if (mode === 'pvp_online' && simRef.current && onlineFighters) {
      simRef.current.syncOnlineFighters(onlineFighters);
    }
  }, [mode, onlineFighters]);

  // Sync Dimension Explorers & maintain active Dimension realm in Open World
  useEffect(() => {
    setDimensionDraft(dimensionCode);
  }, [dimensionCode]);

  useEffect(() => {
    if (mode === 'world_explore' && simRef.current && dimensionExplorers) {
      simRef.current.syncDimensionExplorers(dimensionExplorers, onlineSelfId);
    }
  }, [mode, dimensionExplorers, onlineSelfId]);

  useEffect(() => {
    if (mode !== 'world_explore' || !onJoinDimension) return;
    const p1 = simRef.current?.getRenderPayload().fighters[0];
    onJoinDimension({
      code: sanitizeDimensionCode(dimensionCode),
      avatar: profile.avatar,
      weaponLevel: profile.weaponLevels[profile.avatar.weaponId] || 1,
      x: p1?.x ?? initialWorldPos?.x ?? 0,
      y: p1?.y ?? 0,
      z: p1?.z ?? initialWorldPos?.z ?? 0,
      yaw: p1?.yaw ?? 0,
      regionName: simRef.current?.getHudSnapshot().currentRegionName,
    });
    return () => {
      onLeaveDimension?.();
    };
    // Re-join when socket connects, mode switches to world_explore, or dimensionCode changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, dimensionCode, chatConnected]);

  // Initialize simulation & Dual-Engine 3D Loop (WebGL 1/2 OR Canvas2D)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    audioSynth.startAmbient(mode === 'dungeon_raid' ? 56 : mode === 'world_explore' ? 76 : 66);

    let activeWebGL: WebGLRenderer3D | null = null;
    let hybridBooster: WebGLHybridAtmospherePass | null = null;
    let overlayCtx: CanvasRenderingContext2D | null = null;
    let swCtx: CanvasRenderingContext2D | null = null;
    let effectiveEngine: ResolvedRenderEngine = resolvedEngine;

    if (effectiveEngine === 'webgl') {
      try {
        activeWebGL = new WebGLRenderer3D(canvas, profile.quality, () => {
          if (disposedLoop) return;
          setEngineToast(
            isEn
              ? 'Switched to lightweight engine after WebGL context loss'
              : 'تم التحويل للمحرك الخفيف مؤقتاً بعد فقدان سياق WebGL'
          );
          setForcedFallbackEngine((prev) => (prev === 'canvas2d' ? prev : 'canvas2d'));
        });
        activeWebGL.setDisplaySettings(displaySettingsRef.current);
        webglRendererRef.current = activeWebGL;
        rendererRef.current = null;
        if (overlayCanvasRef.current) {
          overlayCtx = overlayCanvasRef.current.getContext('2d');
        }
      } catch {
        effectiveEngine = 'canvas2d';
        setEngineToast(
          isEn ? 'WebGL unavailable — running lightweight engine' : 'تعذّر تشغيل WebGL — يعمل المحرك الخفيف تلقائياً'
        );
        setForcedFallbackEngine((prev) => (prev === 'canvas2d' ? prev : 'canvas2d'));
        return;
      }
    }

    if (effectiveEngine === 'canvas2d' || effectiveEngine === 'hybrid') {
      swCtx = canvas.getContext('2d', { alpha: false });
      if (!swCtx) return;
      rendererRef.current = new SoftwareRenderer3D();
      webglRendererRef.current = null;

      if (effectiveEngine === 'hybrid' && overlayCanvasRef.current) {
        try {
          hybridBooster = new WebGLHybridAtmospherePass(overlayCanvasRef.current, () => {
            if (!disposedLoop) {
              hybridBooster = null;
            }
          });
        } catch {
          hybridBooster = null;
        }
      }
    }

    const sim = new CombatSimulation({
      mode,
      arenaId,
      endlessMode,
      dungeonId,
      dungeonDifficulty,
      language,
      displaySettings: displaySettingsRef.current,
      companion: profile.companion,
      companionUnlocked: profile.companionUnlocked,
      companionUnlockKind: profile.companionUnlockKind,
      initialWorldPos,
      playerAvatar: profile.avatar,
      playerWeaponLevel: profile.weaponLevels[profile.avatar.weaponId] || 1,
      equippedGear: profile.equippedGear,
      gearLevels: profile.gearLevels,
      unlockedSkillSlots: profile.unlockedSkillSlots,
      powerLevels: profile.powerLevels,
      customSkills: profile.customSkills,
      equippedRunes: profile.equippedRunes,
      unlockedNetworkNodes: profile.unlockedNetworkNodes,
      activeModifiers,
      autoDrinkHeal: hudConfig.autoDrinkHeal ?? true,
      autoLockOnAttack: hudConfig.autoLockOnAttack ?? true,
      initialExploredChunks: profile.exploredChunks,
      initialCartographyActive: Boolean(profile.cartographySkillActive),
      onToggleCartography: (active) => {
        onToggleCartography?.(active);
      },
      onExploreChunk,
      consumables: profile.consumables,
      bagItems: profile.physicalBagItems,
      spatialItems: profile.spatialStorageItems,
      claimedTemples: profile.claimedTemples,
      onConsumeItem,
      initialDiscoveredRegions: profile.discoveredRegions,
      initialOpenedChests: profile.openedWorldChests,
      initialDefeatedSecretBossIds: profile.defeatedSecretBossIds,
      initialCompletedWorldEventIds: profile.completedWorldEventIds,
      onDiscoverRegion,
      onOpenWorldChest,
      onGatherNode,
      onDefeatSecretBoss,
      onCompleteWorldEvent,
      onForgeCombatSkill: (skill) => onForgeCombatSkill?.(skill) ?? false,
      onCritLanded,
      onFusionCast,
      onOpenQuickSwap: () => openQuickSwap(),
      onToggleCombatDeck: (nextDeck) => {
        onSetActiveSkillDeck?.(nextDeck);
        if (simRef.current) {
          setHud(simRef.current.getHudSnapshot());
        }
      },
      onSelectCombatDeck: (deckIdOrIdx) => {
        onSelectCombatDeck?.(deckIdOrIdx);
      },
      onOpenNpcWork: (npcId) => {
        setNpcNotice('');
        setActiveBuildingId(null);
        setActiveTempleId(null);
        setActiveNpcId(npcId);
      },
      onInteractBuilding: (bId) => {
        setNpcNotice('');
        setActiveNpcId(null);
        setActiveTempleId(null);
        setActiveBuildingId(bId);
      },
      onInteractTemple: (tId) => {
        setTempleModalNotice('');
        setActiveNpcId(null);
        setActiveBuildingId(null);
        setActiveTempleId(tId);
      },
      onWarpPortal: (targetArenaId) => {
        setActiveNpcId(null);
        setActiveBuildingId(null);
        setActiveTempleId(null);
        if (onEnterArenaFromGate) {
          setPendingGate({ kind: 'arena', arenaId: targetArenaId });
        } else {
          onWarpFromWorld?.(targetArenaId);
        }
      },
      onEnterDungeonGate: (targetDungeonId) => {
        setActiveNpcId(null);
        setActiveBuildingId(null);
        setActiveTempleId(null);
        if (onEnterDungeonFromGate) {
          setPendingGate({ kind: 'dungeon', dungeonId: targetDungeonId });
          return;
        }
        const res = onEnterDungeonGate?.(targetDungeonId);
        if (res && !res.ok && res.reason) {
          const msg = res.reason;
          setGateToast(msg);
          window.setTimeout(() => setGateToast((prev) => (prev === msg ? '' : prev)), 4000);
        }
      },
      quality: profile.quality,
      cameraView: profile.cameraView,
      keyBindings,
      showFloatingDamage: hudConfig.widgets.floatingDamage,
      rivalChampion,
      localP2Avatar,
      onlineSelfId,
      innateElement: profile.innateElement,
      innateElements: profile.innateElements,
      weakElement: profile.weakElement,
      unlockedForbiddenElements: profile.unlockedForbiddenElements,
      unlockedMentalSkills: profile.unlockedMentalSkills,
      mentalSkillLevels: profile.mentalSkillLevels,
      manaBreathingEnabled: profile.manaBreathingEnabled,
      eyeOfTruthEnabled: profile.eyeOfTruthEnabled,
      auraMasteryElement: profile.auraMasteryElement,
      martialBodyLevels: profile.martialBodyLevels,
      customMartialCombos: profile.customMartialCombos,
      equippedMartialSlotIds: profile.equippedMartialSlotIds,
      soulArchetypeId: profile.soulArchetypeId,
      soulEnergy: profile.soulEnergy,
      lastSparkWarning: profile.lastSparkWarning,
      onSyncSoul,
      onSoulFreezeTriggered,
      onDeathPenalty,
      onToggleManaBreathing,
      onToggleEyeOfTruth,
      onOnlineStateSend,
      onOnlineHitSend,
      onOnlineVfxSend,
      onFinish: (res) => {
        setMatchResult(res);
        onMatchComplete(res);
      },
    });
    simRef.current = sim;
    setMatchResult((prev) => (prev !== null ? null : prev));
    setPaused((prev) => (prev ? false : prev));
    setShowWorldMap((prev) => (prev ? false : prev));
    setShowTeleportDrawer((prev) => (prev ? false : prev));
    setShowStorageModal((prev) => (prev ? false : prev));
    setShowChatDrawer((prev) => (prev ? false : prev));
    setShowQuickSwap((prev) => (prev ? false : prev));
    setActiveNpcId((prev) => (prev !== null ? null : prev));
    setActiveBuildingId((prev) => (prev !== null ? null : prev));
    setActiveTempleId((prev) => (prev !== null ? null : prev));
    setPendingGate((prev) => (prev !== null ? null : prev));

    if (mode === 'pvp_online' && onBindOnlineListeners) {
      onBindOnlineListeners(
        (dmgEv) => sim.applyOnlineDamageEvent(dmgEv),
        (vfxEv) => sim.applyOnlineVfx(vfxEv)
      );
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const q = simRef.current?.quality || 'balanced';
      const baseW = Math.max(320, Math.floor(canvas.clientWidth || (useCssLandscapeRef.current ? rect.height : rect.width)));
      const baseH = Math.max(200, Math.floor(canvas.clientHeight || (useCssLandscapeRef.current ? rect.width : rect.height)));

      if (activeWebGL) {
        activeWebGL.setSize(baseW, baseH);
        const ov = overlayCanvasRef.current;
        if (ov) {
          const maxOvDpr = q === 'eco' ? 1 : q === 'balanced' ? 1.25 : 1.75;
          const ovDpr = Math.min(window.devicePixelRatio || 1, maxOvDpr);
          const ovW = Math.max(320, Math.floor(baseW * ovDpr));
          const ovH = Math.max(200, Math.floor(baseH * ovDpr));
          if (ov.width !== ovW || ov.height !== ovH) {
            ov.width = ovW;
            ov.height = ovH;
          }
        }
        return;
      }

      const scale =
        (q === 'eco'
          ? 0.72
          : q === 'balanced'
            ? Math.min(window.devicePixelRatio || 1, 1.18)
            : q === 'high'
              ? Math.min(window.devicePixelRatio || 1, 1.35)
              : q === 'ultra'
                ? Math.min(window.devicePixelRatio || 1, 1.65)
                : q === 'mythic'
                  ? Math.min(window.devicePixelRatio || 1, 1.85)
                  : Math.min(window.devicePixelRatio || 1, 2.0)) *
        (displaySettingsRef.current?.resolutionScale ?? 1);
      const w = Math.max(360, Math.floor(baseW * scale));
      const h = Math.max(220, Math.floor(baseH * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    resizeCanvasFnRef.current = resize;
    let resizeRafId = 0;
    const scheduleResize = () => {
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (!disposedLoop) resize();
      });
    };
    const ro = new ResizeObserver(scheduleResize);
    ro.observe(canvas.parentElement || canvas);
    resize();

    const handleKeyDown = (e: KeyboardEvent) => {
      const kb = keyBindingsRef.current;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', kb.jump].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;
      if (e.code === 'Escape') {
        if (showQuickSwapRef.current) {
          setShowQuickSwap(false);
          return;
        }
        if (showUtilityDrawerRef.current) {
          setShowUtilityDrawer(false);
          return;
        }
        if (showCustomizerRef.current) {
          setShowCustomizer(false);
          return;
        }
        if (showChatDrawerRef.current) {
          setShowChatDrawer(false);
          return;
        }
        if (activeBuildingIdRef.current) {
          setActiveBuildingId(null);
          return;
        }
        if (activeTempleIdRef.current) {
          setActiveTempleId(null);
          return;
        }
        if (pendingGateRef.current) {
          setPendingGate(null);
          return;
        }
        if (activeNpcIdRef.current) {
          setActiveNpcId(null);
          return;
        }
        if (showStorageModalRef.current) {
          setShowStorageModal(false);
          return;
        }
        if (showTeleportDrawerRef.current) {
          setShowTeleportDrawer(false);
          return;
        }
        if (showWorldMapRef.current) {
          setShowWorldMap(false);
          return;
        }
        setPaused((prev) => !prev);
        return;
      }
      if (showCustomizerRef.current) return;

      if (e.code === kb.toggleHud) {
        onChangeHudConfig?.({ ...hudConfigRef.current, zenMode: !hudConfigRef.current.zenMode });
        return;
      }
      if (e.code === kb.quickSwap && mode !== 'pvp_local') {
        if (showQuickSwapRef.current) {
          setShowQuickSwap(false);
        } else {
          openQuickSwap();
        }
        return;
      }
      if (e.code === kb.map && mode === 'world_explore') {
        setActiveNpcId(null);
        setActiveBuildingId(null);
        setActiveTempleId(null);
        setPendingGate(null);
        setShowChatDrawer(false);
        setShowQuickSwap(false);
        setShowTeleportDrawer(false);
        setShowStorageModal(false);
        setShowWorldMap((prev) => !prev);
        return;
      }
      if (
        showWorldMapRef.current ||
        showTeleportDrawerRef.current ||
        showStorageModalRef.current ||
        showQuickSwapRef.current ||
        activeNpcIdRef.current ||
        activeBuildingIdRef.current ||
        activeTempleIdRef.current ||
        pendingGateRef.current ||
        showChatDrawerRef.current
      ) {
        return;
      }

      if (e.code === kb.camera) {
        const idx = CAMERA_CYCLE.indexOf(sim.cameraView);
        const nextView = CAMERA_CYCLE[(idx + 1) % CAMERA_CYCLE.length];
        onChangeCamera(nextView);
        return;
      }
      sim.setKey(e.code, true);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      sim.setKey(e.code, false);
    };

    const handleResetInputsOnBlur = () => {
      sim.clearAllKeys();
      dragCamRef.current.active = false;
      camPointerIdRef.current = null;
      joyPointerIdRef.current = null;
      setJoyKnobVisual(0, 0, false);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) handleResetInputsOnBlur();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleResetInputsOnBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let rafId = 0;
    let scheduledFrame: { cancel: () => void } | null = null;
    let disposedLoop = false;
    let lastTime = performance.now();
    let hudTimer = 0;
    let dimSyncTimer = 0;
    let lastDimX = 0;
    let lastDimZ = 0;
    let lastDimYaw = 0;
    let lastDimAnim = '';
    let lastQuality = sim.quality;

    const frame = () => {
      if (disposedLoop) return;
      const now = performance.now();
      const fpsLimit = displaySettingsRef.current?.fpsLimit || 60;
      const minFrameMs = fpsLimit >= 120 ? 0 : (1000 / fpsLimit) * 0.88;
      if (minFrameMs > 0 && now - lastTime < minFrameMs) {
        if (activeWebGL) {
          scheduledFrame = activeWebGL.scheduleNextFrame(frame);
        } else {
          rafId = requestAnimationFrame(frame);
        }
        return;
      }

      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (sim.quality !== lastQuality) {
        lastQuality = sim.quality;
        resize();
      }

      sim.step(dt);
      const payload = sim.getRenderPayload();

      if (activeWebGL) {
        activeWebGL.renderScene(payload, sim.camera, overlayCtx);
      } else if (swCtx) {
        rendererRef.current?.renderScene(swCtx, canvas.width, canvas.height, sim.camera, payload);
        if (hybridBooster && hybridBooster.isAvailable()) {
          const camAzimuth = Math.atan2(
            sim.camera.pos.x - sim.camera.target.x,
            sim.camera.pos.z - sim.camera.target.z
          );
          hybridBooster.renderPass({
            width: canvas.clientWidth || canvas.width,
            height: canvas.clientHeight || canvas.height,
            time: payload.time,
            worldTimeHour: payload.worldTimeHour ?? 9.5,
            camYaw: camAzimuth,
            quality: sim.quality,
            horizonHex: payload.biomeSkyTint || payload.arena.skyMid || payload.arena.skyTop,
            accentHex: payload.arena.floorTrim,
            overdrive: Boolean(payload.fighters[0]?.overdriveActive),
            bloomIntensity: displaySettingsRef.current?.bloomIntensity ?? 0.42,
          });
        }
      }

      hudTimer += dt;
      if (hudTimer >= 0.08 && !hardPausedRef.current) {
        hudTimer = 0;
        setHud(sim.getHudSnapshot());
      }

      if (mode === 'world_explore' && onDimensionStateSendRef.current) {
        dimSyncTimer += dt;
        if (dimSyncTimer >= 0.16) {
          const p1 = payload.fighters[0];
          if (p1) {
            const moved =
              Math.hypot(p1.x - lastDimX, p1.z - lastDimZ) > 0.08 ||
              Math.abs(p1.yaw - lastDimYaw) > 0.05 ||
              p1.animState !== lastDimAnim ||
              dimSyncTimer >= 0.9;
            if (moved) {
              dimSyncTimer = 0;
              lastDimX = p1.x;
              lastDimZ = p1.z;
              lastDimYaw = p1.yaw;
              lastDimAnim = p1.animState;
              onDimensionStateSendRef.current({
                x: p1.x,
                y: p1.y,
                z: p1.z,
                yaw: p1.yaw,
                animState: p1.animState,
                animTimer: p1.animTime,
                regionName: sim.getHudSnapshot().currentRegionName,
              });
            }
          }
        }
      }

      if (activeWebGL) {
        scheduledFrame = activeWebGL.scheduleNextFrame(frame);
      } else {
        rafId = requestAnimationFrame(frame);
      }
    };

    if (activeWebGL) {
      scheduledFrame = activeWebGL.scheduleNextFrame(frame);
    } else {
      rafId = requestAnimationFrame(frame);
    }

    return () => {
      disposedLoop = true;
      audioSynth.stopAmbient();
      cancelAnimationFrame(rafId);
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      scheduledFrame?.cancel();
      ro.disconnect();
      sim.dispose();
      if (hybridBooster) {
        hybridBooster.dispose();
        hybridBooster = null;
      }
      if (activeWebGL) {
        activeWebGL.dispose();
        webglRendererRef.current = null;
      }
      if (npcToastTimerRef.current) {
        window.clearTimeout(npcToastTimerRef.current);
        npcToastTimerRef.current = null;
      }
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleResetInputsOnBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (mode === 'pvp_online' && onBindOnlineListeners) {
        onBindOnlineListeners(null, null);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, arenaId, dungeonId, dungeonDifficulty, endlessMode, sessionNonce, resolvedEngine, initialWorldPos?.x, initialWorldPos?.z]);

  const togglePause = () => {
    setPaused((prev) => !prev);
  };

  const handleCycleCamera = () => {
    const idx = CAMERA_CYCLE.indexOf(profile.cameraView);
    onChangeCamera(CAMERA_CYCLE[(idx + 1) % CAMERA_CYCLE.length]);
  };

  const handleCycleQuality = () => {
    const idx = QUALITY_CYCLE.indexOf(profile.quality);
    onChangeQuality(QUALITY_CYCLE[(idx + 1) % QUALITY_CYCLE.length]);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (anyOverlayOpen) return;
    if (camPointerIdRef.current !== null && e.pointerType === 'touch') return;
    camPointerIdRef.current = e.pointerId;
    dragCamRef.current = {
      active: true,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: 0,
      pointerType: e.pointerType,
      button: e.button,
    };
    if (!isMobile && e.pointerType !== 'touch') {
      if (e.button === 2) {
        simRef.current?.triggerPlayer1Action('heavy');
      } else if (e.button === 0) {
        simRef.current?.triggerPlayer1Action('attack');
      }
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragCamRef.current.active || camPointerIdRef.current !== e.pointerId) return;
    const rawDx = e.clientX - dragCamRef.current.lastX;
    const rawDy = e.clientY - dragCamRef.current.lastY;
    dragCamRef.current.lastX = e.clientX;
    dragCamRef.current.lastY = e.clientY;

    const horizDelta = useCssLandscapeRef.current ? rawDy : rawDx;
    const vertDelta = useCssLandscapeRef.current ? -rawDx : rawDy;
    dragCamRef.current.moved += Math.abs(horizDelta) + Math.abs(vertDelta);

    if (Math.abs(horizDelta) > 0.45 || Math.abs(vertDelta) > 0.45) {
      const sens = hudConfigRef.current.cameraSensitivity ?? 1;
      simRef.current?.rotateCamera(horizDelta * 0.0085 * sens, vertDelta * 0.0055 * sens);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (camPointerIdRef.current !== null && camPointerIdRef.current !== e.pointerId) return;
    if (
      dragCamRef.current.active &&
      (isMobile || dragCamRef.current.pointerType === 'touch') &&
      dragCamRef.current.moved < 8
    ) {
      simRef.current?.triggerPlayer1Action('attack');
    }
    camPointerIdRef.current = null;
    dragCamRef.current.active = false;
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (anyOverlayOpen) return;
    simRef.current?.zoomCamera(e.deltaY > 0 ? 0.08 : -0.08);
  };

  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const el = joystickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const anchor = floatingJoyAnchorClientRef.current;
    const cx = anchor ? anchor.x : rect.left + rect.width / 2;
    const cy = anchor ? anchor.y : rect.top + rect.height / 2;
    const maxR = Math.max(22, (useCssLandscapeRef.current ? rect.height : rect.width) * 0.36);

    const rawDx = clientX - cx;
    const rawDy = clientY - cy;

    let dx = useCssLandscapeRef.current ? rawDy : rawDx;
    let dy = useCssLandscapeRef.current ? -rawDx : rawDy;

    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    const dz = Math.max(0.03, Math.min(0.28, hudConfigRef.current.joystickDeadzone ?? 0.08));
    const norm = Math.min(1, dist / maxR);
    if (norm < dz) {
      setJoyKnobVisual(dx * 0.38, dy * 0.38, true);
      simRef.current?.setVirtualMove(0, 0);
      return;
    }

    const rescaled = Math.pow((norm - dz) / Math.max(0.1, 1 - dz), 1.05);
    const inv = dist > 0 ? rescaled / norm : 0;
    setJoyKnobVisual(dx, dy, true);
    simRef.current?.setVirtualMove((dx / maxR) * inv, (dy / maxR) * inv);
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joyPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures
    }

    if ((hudConfigRef.current.joystickMode ?? 'fixed') === 'floating' && joystickRef.current) {
      const rect = joystickRef.current.getBoundingClientRect();
      const baseCx = rect.left + rect.width / 2;
      const baseCy = rect.top + rect.height / 2;
      const rawBx = e.clientX - baseCx;
      const rawBy = e.clientY - baseCy;
      const rawDist = Math.hypot(rawBx, rawBy);
      const maxShift = 56;
      const shiftRatio = rawDist > maxShift ? maxShift / rawDist : 1;
      const clampedRawX = rawBx * shiftRatio;
      const clampedRawY = rawBy * shiftRatio;
      const effSx = useCssLandscapeRef.current ? clampedRawY : clampedRawX;
      const effSy = useCssLandscapeRef.current ? -clampedRawX : clampedRawY;
      floatingJoyAnchorClientRef.current = {
        x: baseCx + clampedRawX,
        y: baseCy + clampedRawY,
      };
      setFloatingStickShift({ x: effSx, y: effSy });
    } else {
      floatingJoyAnchorClientRef.current = null;
    }

    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null && joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic release failures
    }
    joyPointerIdRef.current = null;
    floatingJoyAnchorClientRef.current = null;
    setFloatingStickShift(null);
    setJoyKnobVisual(0, 0, false);
    simRef.current?.setVirtualMove(0, 0);
  };

  const showNpcToast = (msg: string) => {
    setNpcNotice(msg);
    if (npcToastTimerRef.current) {
      window.clearTimeout(npcToastTimerRef.current);
    }
    npcToastTimerRef.current = window.setTimeout(() => {
      setNpcNotice('');
      npcToastTimerRef.current = null;
    }, 3000);
  };

  const hpPct = Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)));
  const manaPct = Math.max(0, Math.min(100, Math.round((hud.mana / Math.max(1, hud.maxMana)) * 100)));
  const staminaPct = Math.max(0, Math.min(100, Math.round((hud.stamina / Math.max(1, hud.maxStamina)) * 100)));
  const soulPct = Math.max(0, Math.min(100, Math.round((hud.soul / Math.max(1, hud.maxSoul)) * 100)));
  const innateElDef = MATRIX_ELEMENTS[hud.innateElement || 'fire'];
  const gadgetCount =
    (hud.consumables.stun_bomb || 0) +
    (hud.consumables.healing_ward || 0) +
    (hud.consumables.treasure_compass || 0);
  const triggerNextGadget = () => {
    if ((hud.consumables.stun_bomb || 0) > 0) simRef.current?.triggerConsumable('stun_bomb');
    else if ((hud.consumables.healing_ward || 0) > 0) simRef.current?.triggerConsumable('healing_ward');
    else if ((hud.consumables.treasure_compass || 0) > 0) simRef.current?.triggerConsumable('treasure_compass');
  };

  // Minimap viewport: zoomed local radar in 1400m Overworld, full arena view in battle arenas
  const radarViewBox = hud.isOverworld
    ? `${hud.playerX - 95} ${hud.playerZ - 95} 190 190`
    : `${-(hud.arenaRadius + 3)} ${-(hud.arenaRadius + 3)} ${(hud.arenaRadius + 3) * 2} ${(hud.arenaRadius + 3) * 2}`;
  const radarDotScale = hud.isOverworld ? 1.55 : Math.max(1, hud.arenaRadius / 32);

  const activeNpcDef = activeNpcId
    ? OVERWORLD_MAP.worldNpcs?.find((n) => n.id === activeNpcId) ||
      findGeneratedCityNpcById(activeNpcId) ||
      null
    : null;
  const activeNpcJobs = activeNpcDef
    ? NPC_JOB_LIST.filter((j) => j.npcId === activeNpcDef.id)
    : [];

  const useNarrowPortraitStack = adaptive.effectiveWidth < 560 && !isCompactLandscape;

  return (
    <div
      data-landscape-compact={isCompactLandscape ? 'true' : undefined}
      style={
        useCssLandscapeRotation
          ? {
              width: `${adaptive.effectiveWidth}px`,
              height: `${adaptive.effectiveHeight}px`,
              transform: 'rotate(90deg)',
              transformOrigin: 'top left',
              position: 'fixed',
              top: 0,
              left: `${adaptive.rawWidth}px`,
            }
          : {
              width: '100vw',
              height: '100dvh',
              position: 'fixed',
              top: 0,
              left: 0,
            }
      }
      className="z-40 bg-[#0A0F1A] select-none overflow-hidden touch-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Full-Viewport Dual-Engine 3D Stage (WebGL 1/2 OR Canvas2D) */}
      <canvas
        key={`stage_${resolvedEngine}`}
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onWheel={handleCanvasWheel}
        className="absolute inset-0 w-full h-full block cursor-crosshair touch-none"
      />

      {(resolvedEngine === 'webgl' || resolvedEngine === 'hybrid') && (
        <canvas
          key={`ov_${resolvedEngine}`}
          ref={overlayCanvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-[1]"
        />
      )}

      {/* Crimson Blood-Drain Cascade Warning Overlay */}
      {hud.bloodDrainingWarning && !matchResult && (
        <div className="pointer-events-none absolute inset-0 z-[5] border-4 border-rose-500/80 shadow-[inset_0_0_56px_rgba(244,63,94,0.45)]" />
      )}

      {/* Engine Failover Notice & Dungeon Gate Block Toast */}
      {(engineToast || gateToast) && (
        <div className="pointer-events-none fixed top-14 inset-x-0 z-30 flex justify-center px-4">
          <div className="bg-[#0B101D]/95 border border-amber-400/50 text-amber-200 px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-lg flex items-center gap-2">
            <span>{gateToast || engineToast}</span>
            <button
              type="button"
              onClick={() => {
                setEngineToast('');
                setGateToast('');
              }}
              className="pointer-events-auto text-slate-300 hover:text-white"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Zen Mode Persistent Restore Button */}
      {hudConfig.zenMode && !anyOverlayOpen && (
        <button
          type="button"
          onClick={() => onChangeHudConfig?.({ ...hudConfig, zenMode: false })}
          title={
            isEn
              ? `Show Combat HUD (${formatKeyCodeLabel(keyBindings.toggleHud, language)})`
              : `إظهار واجهة القتال (${formatKeyCodeLabel(keyBindings.toggleHud, language)})`
          }
          className="absolute top-3 end-3 z-20 px-3 py-1.5 rounded-xl bg-[#0B101D]/92 border border-cyan-400/45 text-cyan-200 text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{isEn ? 'Show HUD' : 'إظهار الواجهة'}</span>
        </button>
      )}

      {/* Top HUD Layer — True mathematical CSS Grid centering on >=560px/landscape, non-overlapping Row-2 stack on narrow portrait */}
      {!hudConfig.zenMode && (
      <div
        style={{
          opacity: hudConfig.hudOpacity,
          paddingTop: useCssLandscapeRotation ? '0.45rem' : 'max(0.45rem, var(--safe-top))',
          paddingInlineStart: useCssLandscapeRotation ? 'max(0.65rem, var(--safe-top))' : 'max(0.5rem, var(--safe-left))',
          paddingInlineEnd: useCssLandscapeRotation ? 'max(0.65rem, var(--safe-bottom))' : 'max(0.5rem, var(--safe-right))',
        }}
        className={`pointer-events-none absolute top-0 inset-x-0 z-10 grid items-start ${
          useNarrowPortraitStack
            ? 'grid-cols-[minmax(0,1fr)_auto] gap-1.5 pb-1.5'
            : 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2'
        } ${isCompactLandscape ? 'pb-1' : 'pb-2 sm:pb-3'}`}
      >
        {/* Col 1 Start: Slim Player Bar + Compact Mini-Radar */}
        <div
          style={
            adaptive.hudAutoScale !== 1
              ? { transform: `scale(${adaptive.hudAutoScale})`, transformOrigin: isEn ? 'top left' : 'top right' }
              : undefined
          }
          className={`col-start-1 row-start-1 justify-self-start flex items-start shrink-0 ${
            isCompactLandscape ? 'flex-row gap-1.5' : 'flex-col gap-1.5'
          }`}
        >
          <div
            style={{ width: `${adaptive.playerCardWidthPx}px` }}
            className={`pointer-events-auto bg-[#0B101D]/92 border rounded-xl space-y-1 ${
              hud.bloodDrainingWarning ? 'border-rose-500/80' : 'border-[#E6B85C]/30'
            } ${isCompactLandscape ? 'px-2 py-1.5' : 'px-2.5 py-2'}`}
          >
            <div className="flex items-center justify-between text-[10px] sm:text-xs gap-1">
              <span className="font-display font-bold text-[#F8FAFC] truncate flex items-center gap-1">
                <span className="inline-flex items-center gap-0.5 shrink-0">
                  {(hud.innateElements && hud.innateElements.length > 0
                    ? hud.innateElements
                    : [hud.innateElement]
                  ).map((elId, eIdx) => {
                    const elDef = MATRIX_ELEMENTS[elId] || innateElDef;
                    return (
                      <span
                        key={`${elId}_${eIdx}`}
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: elDef.color }}
                        title={isEn ? elDef.nameEn : elDef.nameAr}
                      />
                    );
                  })}
                </span>
                {(hud.innateElements?.length || 1) > 1 && (
                  <span className="text-[9px] font-mono-num text-[#E6B85C] shrink-0">
                    ({hud.innateElements.length}/5)
                  </span>
                )}
                <span className="truncate">{profile.avatar.name}</span>
              </span>
              <span dir="ltr" className="inline-block font-mono-num text-[#FB7185] font-semibold shrink-0">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="w-full h-1.5 sm:h-2 bg-[#162034] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.bloodDrainingWarning
                    ? 'bg-gradient-to-r from-[#DC2626] to-[#FB7185]'
                    : hpPct > 35
                    ? 'bg-gradient-to-r from-[#10B981] to-[#34D399]'
                    : 'bg-[#EF4444]'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-[#94A3B8] gap-1">
              <span className={hud.paralysisSeconds > 0 ? 'text-[#C084FC] font-black' : hud.staminaExhausted ? 'text-[#EF4444] font-bold' : ''}>
                {hud.paralysisSeconds > 0
                  ? `${isEn ? 'PARALYZED' : 'شلل تام'} ${hud.paralysisSeconds.toFixed(1)}s`
                  : hud.staminaExhausted
                  ? isEn ? 'Exhausted!' : 'نفاد التحمل!'
                  : isEn ? 'Stamina' : 'التحمل'}
              </span>
              <span
                dir="ltr"
                className={`inline-block font-mono-num shrink-0 ${
                  hud.paralysisSeconds > 0 || hud.staminaExhausted ? 'text-[#EF4444]' : 'text-[#F59E0B]'
                }`}
              >
                {hud.stamina}/{hud.maxStamina}
              </span>
            </div>
            <div className="w-full h-1 bg-[#162034] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.paralysisSeconds > 0
                    ? 'bg-[#A855F7]'
                    : hud.staminaExhausted
                    ? 'bg-[#EF4444]'
                    : 'bg-gradient-to-r from-[#D97706] to-[#FBBF24]'
                }`}
                style={{ width: `${staminaPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-[#94A3B8] gap-1">
              <span className="truncate">
                {isEn ? 'Mana' : 'المانا'}
                {hud.manaBreathingActive ? ' (10x)' : ''} · {trEntity(language, slotPowers[0].id, slotPowers[0].name)}
              </span>
              <span dir="ltr" className="inline-block font-mono-num text-[#38BDF8] shrink-0">
                {hud.mana}/{hud.maxMana}
              </span>
            </div>
            <div className="w-full h-1 bg-[#162034] rounded-full overflow-hidden">
              <div className="h-full bg-[#38BDF8] transition-all duration-100" style={{ width: `${manaPct}%` }} />
            </div>

            {/* 4th Dynamic Uncapped Bar: Soul (الروح) */}
            <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-[#C4B5FD] gap-1">
              <span className="truncate">{isEn ? 'Soul' : 'الروح'}</span>
              <span dir="ltr" className="inline-block font-mono-num text-[#C084FC] shrink-0">
                {Number((hud.soul || 0).toFixed(2))}/{hud.maxSoul}
              </span>
            </div>
            <div className="w-full h-1 bg-[#162034] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#7C3AED] to-[#C084FC] transition-all duration-150"
                style={{ width: `${soulPct}%` }}
              />
            </div>

            {/* Zone Death Rule & Last Spark / Blood Fuel Tags */}
            <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] pt-0.5">
              <span
                className={`px-1.5 py-0.5 rounded font-bold ${
                  hud.zoneDeathRule === 'safe_no_loss'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : hud.zoneDeathRule === 'dungeon_awaken'
                    ? 'bg-purple-500/15 text-purple-200'
                    : hud.lastSparkWarning
                    ? 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                    : 'bg-amber-500/15 text-amber-200'
                }`}
              >
                {hud.zoneDeathRule === 'safe_no_loss'
                  ? isEn ? 'Safe Zone · 0% Loss' : 'منطقة آمنة · 0% خسارة'
                  : hud.zoneDeathRule === 'dungeon_awaken'
                  ? isEn ? 'Dungeon Oath · 0% Loss' : 'مغارة · عهد البعث 0%'
                  : hud.lastSparkWarning
                  ? isEn ? '⚠ LAST SPARK' : '⚠ الشرارة الأخيرة'
                  : isEn ? 'Wilds · ½ Core Death' : 'برية · تنصيف عند الموت'}
              </span>
              {hud.bloodDrainingWarning && (
                <span className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-400/50 text-rose-200 font-black">
                  {isEn ? 'BLOOD FUEL!' : 'استنزاف الدم!'}
                </span>
              )}
            </div>

            {(hud.combo >= 2 || hud.parryCount > 0 || hud.terrainNote || hud.sprintActive) && (
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9px] sm:text-[10px] pt-0.5">
                {hud.combo >= 2 ? (
                  <span className="text-[#E6B85C] font-display font-extrabold">
                    {isEn ? 'Combo' : 'كومبو'} {hud.combo}x
                  </span>
                ) : hud.sprintActive ? (
                  <span className="text-[#38BDF8] font-bold">{isEn ? 'Sprint' : 'ركض سريع'}</span>
                ) : (
                  <span />
                )}
                {hud.parryCount > 0 && (
                  <span className="text-[#FDE047] font-mono-num font-bold">
                    {isEn ? 'Perfect Parry' : 'صدّ مثالي'} ×{hud.parryCount}
                  </span>
                )}
                {hud.terrainNote && (
                  <span className="text-[#7DD3FC] font-medium truncate">{hud.terrainNote}</span>
                )}
              </div>
            )}

            {hud.companionUnlocked &&
              mode !== 'pvp_ranked' &&
              mode !== 'pvp_local' &&
              mode !== 'pvp_online' && (() => {
                const order = hud.companionOrder || 'aggressive';
                const orderLabel =
                  order === 'aggressive'
                    ? isEn ? 'ATK' : 'هجومي'
                    : order === 'guard'
                    ? isEn ? 'GRD' : 'حراسة'
                    : order === 'support'
                    ? isEn ? 'SUP' : 'دعم'
                    : isEn ? 'FOL' : 'ملازمة';
                const deployed = Boolean(hud.companionDeployed && (hud.companionHp ?? 0) > 0);
                const maxHp = Math.max(1, hud.companionMaxHp || 1);
                const hpPct = deployed ? Math.max(0, Math.min(100, Math.round(((hud.companionHp || 0) / maxHp) * 100))) : 0;
                return (
                  <div className="pt-1 border-t border-white/10 space-y-1">
                    <div className="flex items-center justify-between text-[9px] sm:text-[10px] gap-1">
                      <span className="flex items-center gap-1 text-[#A7F3D0] font-bold truncate">
                        <Users className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{hud.companionName || profile.companion.name}</span>
                        <span className="text-[#E6B85C] font-mono-num shrink-0">
                          T{hud.companionBondLevel || profile.companion.bondLevel || 1}
                        </span>
                      </span>
                      <div className="flex items-center gap-1 shrink-0" onPointerDown={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            simRef.current?.cycleCompanionOrder();
                            const snap = simRef.current?.getHudSnapshot();
                            if (snap) setHud(snap);
                          }}
                          className="px-1.5 py-0.5 rounded bg-[#102036] hover:bg-[#1B3456] border border-[#38BDF8]/35 text-[9px] font-bold text-[#7DD3FC] cursor-pointer"
                          title={isEn ? 'Cycle Companion Order' : 'تبديل أمر المرافق'}
                        >
                          {orderLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            simRef.current?.toggleCompanionDeploy();
                            const snap = simRef.current?.getHudSnapshot();
                            if (snap) setHud(snap);
                          }}
                          className={`px-1.5 py-0.5 rounded border text-[9px] font-bold cursor-pointer ${
                            deployed
                              ? 'bg-[#102820] hover:bg-[#16382D] border-[#10B981]/40 text-[#6EE7B7]'
                              : 'bg-[#1C172B] hover:bg-[#2A2242] border-[#C084FC]/45 text-[#E9D5FF]'
                          }`}
                          title={isEn ? 'Deploy or Recall Companion' : 'استدعاء أو سحب المرافق'}
                        >
                          {deployed
                            ? isEn ? 'Active' : 'نشط'
                            : hud.companionKind === 'summon'
                            ? isEn ? 'Summon (28M)' : 'استدعاء (28م)'
                            : isEn ? 'Call' : 'استدعاء'}
                        </button>
                      </div>
                    </div>
                    {deployed ? (
                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 h-1 bg-[#122620] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#059669] to-[#34D399] transition-all duration-150"
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-[9px] text-[#6EE7B7] shrink-0">
                          {hud.companionHp}/{hud.companionMaxHp}
                        </span>
                      </div>
                    ) : (
                      <div className="text-[9px] text-[#94A3B8]">
                        {hud.companionKind === 'summon'
                          ? isEn
                            ? 'Spirit dismissed (Tap Summon · 28 Mana)'
                            : 'الروح محتجزة — اضغط استدعاء (28 مانا)'
                          : isEn
                          ? 'Mercenary in standby — Tap Call to deploy'
                          : 'المرتزق في الانتظار — اضغط استدعاء للدعم'}
                      </div>
                    )}
                  </div>
                );
              })()}
          </div>

          {/* Compact Tactical / Zoomed Continent Mini-Radar */}
          {hudConfig.widgets.radar && (
          <div className="pointer-events-auto bg-[#0B101D]/92 border border-[#38BDF8]/30 rounded-xl p-1 flex flex-col items-center gap-0.5">
            <svg
              viewBox={radarViewBox}
              style={{ width: `${adaptive.radarSizePx}px`, height: `${adaptive.radarSizePx}px` }}
              className="rounded-lg"
              aria-label={isEn ? 'Tactical Radar Map' : 'خريطة الرادار التكتيكية'}
            >
              <circle
                cx={0}
                cy={0}
                r={hud.arenaRadius}
                fill="#0D1422"
                fillOpacity={0.92}
                stroke={displayMap.floorTrim}
                strokeWidth={Math.max(1.2, hud.arenaRadius * 0.02)}
                strokeOpacity={0.75}
              />
              {displayMap.regions?.map((reg) => (
                <circle
                  key={reg.id}
                  cx={reg.x}
                  cy={reg.z}
                  r={reg.radius}
                  fill={reg.color}
                  fillOpacity={0.14}
                  stroke={reg.color}
                  strokeOpacity={0.4}
                  strokeWidth={1.5}
                />
              ))}
              {displayMap.platforms.map((pl) => (
                <circle
                  key={pl.id}
                  cx={pl.x}
                  cy={pl.z}
                  r={pl.radius}
                  fill={pl.trimColor}
                  fillOpacity={0.18}
                />
              ))}
              {displayMap.pillars.map((p, i) => (
                <circle
                  key={`rp_${i}`}
                  cx={p.x}
                  cy={p.z}
                  r={Math.max(1.2, p.radius)}
                  fill="#475569"
                  fillOpacity={0.75}
                />
              ))}
              {hud.radarPoints.map((pt, idx) => {
                if (pt.kind === 'player') {
                  const deg = (hud.playerYaw * 180) / Math.PI;
                  return (
                    <g key={`r_${idx}`} transform={`translate(${pt.x}, ${pt.z}) rotate(${deg}) scale(${radarDotScale})`}>
                      <polygon points="0,2.4 -1.6,-1.6 1.6,-1.6" fill="#F8FAFC" stroke="#E6B85C" strokeWidth={0.45} />
                    </g>
                  );
                }
                if (pt.kind === 'chest') {
                  return (
                    <rect
                      key={`r_${idx}`}
                      x={pt.x - 1.4 * radarDotScale}
                      y={pt.z - 1.4 * radarDotScale}
                      width={2.8 * radarDotScale}
                      height={2.8 * radarDotScale}
                      rx={0.4}
                      fill="#E6B85C"
                      stroke="#FEF08A"
                      strokeWidth={0.4}
                    />
                  );
                }
                if (pt.kind === 'node') {
                  return <circle key={`r_${idx}`} cx={pt.x} cy={pt.z} r={1.3 * radarDotScale} fill="#34D399" />;
                }
                if (pt.kind === 'waystone') {
                  return (
                    <rect
                      key={`r_${idx}`}
                      x={pt.x - 1.5 * radarDotScale}
                      y={pt.z - 1.5 * radarDotScale}
                      width={3 * radarDotScale}
                      height={3 * radarDotScale}
                      transform={`rotate(45 ${pt.x} ${pt.z})`}
                      fill="#C084FC"
                      stroke="#FFFFFF"
                      strokeWidth={0.35}
                    />
                  );
                }
                if (pt.kind === 'portal') {
                  return <circle key={`r_${idx}`} cx={pt.x} cy={pt.z} r={1.9 * radarDotScale} fill="#38BDF8" stroke="#FFFFFF" strokeWidth={0.45} />;
                }
                if (pt.kind === 'npc') {
                  return <circle key={`r_${idx}`} cx={pt.x} cy={pt.z} r={1.8 * radarDotScale} fill="#10B981" stroke="#FFFFFF" strokeWidth={0.45} />;
                }
                if (
                  pt.kind === 'shrine_heal' ||
                  pt.kind === 'shrine_energy' ||
                  pt.kind === 'shrine_fury' ||
                  pt.kind === 'shrine_cd'
                ) {
                  const fill =
                    pt.kind === 'shrine_heal'
                      ? '#10B981'
                      : pt.kind === 'shrine_energy'
                        ? '#38BDF8'
                        : pt.kind === 'shrine_fury'
                          ? '#E6B85C'
                          : '#475569';
                  return <circle key={`r_${idx}`} cx={pt.x} cy={pt.z} r={1.3 * radarDotScale} fill={fill} />;
                }
                if (pt.kind === 'boss') {
                  return (
                    <circle
                      key={`r_${idx}`}
                      cx={pt.x}
                      cy={pt.z}
                      r={2.1 * radarDotScale}
                      fill="#F97316"
                      stroke="#FEF08A"
                      strokeWidth={0.5}
                    />
                  );
                }
                if (pt.kind === 'secret_boss') {
                  return (
                    <rect
                      key={`r_${idx}`}
                      x={pt.x - 1.8 * radarDotScale}
                      y={pt.z - 1.8 * radarDotScale}
                      width={3.6 * radarDotScale}
                      height={3.6 * radarDotScale}
                      transform={`rotate(45 ${pt.x} ${pt.z})`}
                      fill="#A855F7"
                      stroke="#FDE68A"
                      strokeWidth={0.5}
                    />
                  );
                }
                if (pt.kind === 'event_zone') {
                  return (
                    <circle
                      key={`r_${idx}`}
                      cx={pt.x}
                      cy={pt.z}
                      r={2.5 * radarDotScale}
                      fill="#38BDF8"
                      fillOpacity={0.22}
                      stroke="#38BDF8"
                      strokeWidth={0.55}
                    />
                  );
                }
                if (pt.kind === 'rival') {
                  return (
                    <circle
                      key={`r_${idx}`}
                      cx={pt.x}
                      cy={pt.z}
                      r={1.5 * radarDotScale}
                      fill="#E879F9"
                      stroke="#FFFFFF"
                      strokeWidth={0.35}
                    />
                  );
                }
                return <circle key={`r_${idx}`} cx={pt.x} cy={pt.z} r={1.0 * radarDotScale} fill="#EF4444" />;
              })}
            </svg>

            {/* Compact Medieval Real-Time Sundial Time Counter directly below Minimap */}
            <div className="w-full px-1.5 py-0.5 rounded-lg bg-[#070B14]/92 border border-[#E6B85C]/25 flex items-center justify-between gap-1 text-[9.5px] font-bold">
              <span className="flex items-center gap-1 text-[#FDE68A] truncate">
                <Clock className="w-2.5 h-2.5 text-[#E6B85C] shrink-0" />
                <span className="truncate">{getMedievalWatchLabel(hud.worldTimeHour, isEn)}</span>
              </span>
              <span dir="ltr" className="font-mono-num text-[#94A3B8] shrink-0 tabular-nums">
                {formatEtheriaHourHHMM(hud.worldTimeHour)} · {getEtheriaClockSnapshot().cycleOfDay}/4
              </span>
            </div>

            {hud.isOverworld && !isCompactLandscape && (
              <div className="flex flex-col gap-1 w-full">
                <button
                  type="button"
                  onClick={() => setShowWorldMap(true)}
                  className="w-full py-0.5 px-1.5 text-[10px] font-bold text-[#38BDF8] bg-[#101E33] hover:bg-[#162945] border border-[#38BDF8]/30 rounded flex items-center justify-center gap-1 cursor-pointer"
                >
                  <MapIcon className="w-3 h-3" />
                  <span>
                    {isEn ? 'Map' : 'خريطة'} [{formatKeyCodeLabel(keyBindings.map, language)}]
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTeleportDrawerNotice(null);
                    setShowTeleportDrawer(true);
                  }}
                  className="w-full py-0.5 px-1.5 text-[9.5px] font-bold text-[#FDE68A] bg-[#21180A] hover:bg-[#31230E] border border-[#E6B85C]/40 rounded flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Compass className="w-2.5 h-2.5 shrink-0 text-[#E6B85C]" />
                  <span>
                    {isEn ? 'Teleport' : 'انتقال'} ({(hud.consumables.scroll_tp_random || 0) + (hud.consumables.scroll_tp_targeted || 0)})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => simRef.current?.setCartographyActive(!hud.cartographyActive)}
                  title={
                    isEn
                      ? 'Toggle Fog-of-War Cartography Skill (-1.2 Mana/s while ON)'
                      : 'تفعيل/إغلاق مهارة رسم الخريطة (-1.2 مانا/ث عند التشغيل)'
                  }
                  className={`w-full py-0.5 px-1.5 text-[9.5px] font-bold rounded border flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    hud.cartographyActive
                      ? 'bg-[#0C2634] text-[#38BDF8] border-[#38BDF8]/55'
                      : 'bg-[#0F172A] text-[#94A3B8] border-white/10 hover:text-[#E2E8F0]'
                  }`}
                >
                  {hud.cartographyActive ? <Eye className="w-2.5 h-2.5 shrink-0" /> : <EyeOff className="w-2.5 h-2.5 shrink-0" />}
                  <span>
                    {hud.cartographyActive
                      ? isEn ? 'Chart: ON' : 'رسم: نشط'
                      : isEn ? 'Chart: OFF' : 'رسم: مغلق'}
                  </span>
                </button>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Top-Center: Dead-Center Grid Track (or centered Row 2 on narrow portrait phones) */}
        <div
          style={{ maxWidth: `${adaptive.centerStripMaxPx}px` }}
          className={`flex flex-col items-center gap-1 min-w-0 shrink ${
            useNarrowPortraitStack
              ? 'col-span-2 row-start-2 justify-self-center'
              : 'col-start-2 row-start-1 justify-self-center'
          }`}
        >
          {(hudConfig.widgets.biomeStrip || !hud.isOverworld) && (
          <div
            className={`bg-[#0B101D]/92 border border-[#E6B85C]/30 rounded-xl text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap max-w-full ${
              isCompactLandscape ? 'px-2 py-1 text-[10px]' : 'px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs'
            }`}
          >
            <span className="font-display font-bold text-[#E6B85C] shrink-0 max-w-[235px] sm:max-w-[320px] md:max-w-none truncate">
              {hud.isOverworld
                ? hud.currentRegionName || trEntity(language, displayMap.id, displayMap.name)
                : trEntity(language, displayMap.id, displayMap.name)}
            </span>
            <span className="text-[#475569]">·</span>
            {hud.isOverworld ? (
              <>
                <span dir="ltr" className="font-mono-num text-[#38BDF8] shrink-0">
                  [{hud.currentChunkKey || '0,0'}] · {hud.discoveredRegionsCount}/{hud.totalRegionsCount}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTeleportDrawerNotice(null);
                    setShowTeleportDrawer(true);
                  }}
                  title={isEn ? 'Active Open-World Dimension (Isolated from PvP)' : 'بُعد العالم المفتوح الحالي (منفصل عن غرف القتال)'}
                  className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0E1E36] hover:bg-[#163052] border border-[#38BDF8]/40 text-[10px] font-mono font-bold text-[#7DD3FC] cursor-pointer shrink-0"
                >
                  <span dir="ltr">{activeDimension || sanitizeDimensionCode(dimensionCode)}</span>
                  <span className="text-[#34D399]">({(dimensionExplorers?.length || 0) + 1})</span>
                </button>
                <span className="hidden md:inline text-[#475569]">·</span>
                <span className="hidden md:inline font-mono-num text-[#FDE68A] tabular-nums shrink-0">
                  {formatEtheriaHourHHMM(hud.worldTimeHour)}{' '}
                  {hud.worldTimePhase === 'dawn'
                    ? isEn ? 'Dawn' : 'فجر'
                    : hud.worldTimePhase === 'day'
                    ? isEn ? 'Day' : 'نهار'
                    : hud.worldTimePhase === 'dusk'
                    ? isEn ? 'Dusk' : 'غسق'
                    : isEn ? 'Night' : 'ليل'}
                </span>
              </>
            ) : mode === 'pvp_local' ? (
              <span className="font-mono-num font-bold">
                {hud.scoreP1} — {hud.scoreP2}
              </span>
            ) : mode === 'pvp_ranked' ? (
              <span className="truncate max-w-[75px] sm:max-w-none">{hud.opponentName || rivalChampion?.name}</span>
            ) : mode === 'pvp_online' && onlineRoom ? (
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <span>
                  {onlineRoom.code} · {hud.onlineCount}
                  {isEn ? 'P' : 'م'}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyTextSafe(onlineRoom.code);
                    if (ok) {
                      setRoomCodeCopied(true);
                      window.setTimeout(() => setRoomCodeCopied(false), 1800);
                    }
                  }}
                  title={isEn ? 'Copy Room Code' : 'نسخ كود الغرفة'}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#142038] hover:bg-[#1E3052] text-[#E6B85C] border border-[#E6B85C]/30 cursor-pointer text-[10px]"
                >
                  {roomCodeCopied ? <Check className="w-3 h-3 text-[#10B981]" /> : <Copy className="w-3 h-3" />}
                  <span>{roomCodeCopied ? (isEn ? 'Copied' : 'نُسخ') : (isEn ? 'Copy' : 'نسخ')}</span>
                </button>
              </span>
            ) : mode === 'dungeon_raid' ? (
              <span className="font-mono-num">
                {isEn ? 'Chamber' : 'غرفة'} {hud.wave}/{hud.totalWaves || 4} ·{' '}
                <strong className="text-[#E6B85C]">{hud.kills}</strong>
              </span>
            ) : (
              <span className="font-mono-num">
                {endlessMode
                  ? `${isEn ? 'Endless Wave' : 'بقاء موجة'} ${hud.wave}`
                  : `${isEn ? 'Wave' : 'موجة'} ${hud.wave}/${hud.totalWaves || 5}`}{' '}
                · <strong className="text-[#E6B85C]">{hud.kills}</strong>
              </span>
            )}
            {hudConfig.widgets.fps && (
              <>
                <span className="hidden xl:inline text-[#475569]">·</span>
                <span className="hidden xl:inline font-mono-num text-[#94A3B8] shrink-0">
                  {hud.fps} FPS · {resolvedEngine === 'hybrid' ? (isEn ? 'Dual' : 'مزدوج') : resolvedEngine === 'webgl' ? 'WebGL' : '2D'}
                </span>
              </>
            )}
          </div>
          )}

          {hud.lockedTargetName && (
            <div className="bg-[#0B101D]/94 border border-[#F59E0B]/55 rounded-lg px-2.5 py-0.5 flex items-center gap-2 text-[10px] sm:text-[11px] max-w-full">
              <Crosshair className="w-3 h-3 text-[#F59E0B] shrink-0" />
              <span className="font-bold text-[#FEF3C7] truncate max-w-[120px]">{hud.lockedTargetName}</span>
              {hud.lockedTargetHpRatio !== undefined && (
                <div className="w-14 h-1.5 bg-[#231917] rounded overflow-hidden shrink-0">
                  <div
                    className="h-full bg-[#F59E0B]"
                    style={{ width: `${Math.round(hud.lockedTargetHpRatio * 100)}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Eye of Truth (عين الحقيقة): Reveals target's 4 Bars & Innate Elemental Affinity */}
          {hud.eyeOfTruthActive && hud.eyeTargetInfo && (
            <div className="w-full max-w-[260px] bg-[#07181E]/95 border border-teal-400/55 rounded-lg px-2.5 py-1.5 space-y-1 text-[10px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-teal-200 flex items-center gap-1 truncate">
                  <Eye className="w-3 h-3 text-teal-300 shrink-0" />
                  <span className="truncate">{hud.eyeTargetInfo.name}</span>
                </span>
                <span
                  className="px-1.5 py-0.2 rounded text-[9px] font-bold shrink-0"
                  style={{
                    backgroundColor: `${MATRIX_ELEMENTS[hud.eyeTargetInfo.element].color}25`,
                    color: MATRIX_ELEMENTS[hud.eyeTargetInfo.element].glowColor,
                  }}
                >
                  {isEn
                    ? MATRIX_ELEMENTS[hud.eyeTargetInfo.element].nameEn
                    : MATRIX_ELEMENTS[hud.eyeTargetInfo.element].nameAr}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1 font-mono-num text-[9px] text-center tabular-nums">
                <div className="bg-rose-950/60 rounded px-1 py-0.5 text-rose-200">
                  {isEn ? 'B' : 'د'} {hud.eyeTargetInfo.blood}
                </div>
                <div className="bg-amber-950/60 rounded px-1 py-0.5 text-amber-200">
                  {isEn ? 'S' : 'ت'} {hud.eyeTargetInfo.stamina}
                </div>
                <div className="bg-cyan-950/60 rounded px-1 py-0.5 text-cyan-200">
                  {isEn ? 'M' : 'م'} {hud.eyeTargetInfo.mana}
                </div>
                <div className="bg-purple-950/60 rounded px-1 py-0.5 text-purple-200">
                  {isEn ? 'So' : 'ر'} {hud.eyeTargetInfo.soul}
                </div>
              </div>
            </div>
          )}

          {/* Total Paralysis Warning (3.0s) & Rear-Threat / Sensory Scan Alert */}
          {hud.paralysisSeconds > 0 && (
            <div className="bg-[#2B1038]/95 border border-purple-400/80 rounded-lg px-3 py-1 text-[11px] font-black text-purple-100">
              {isEn
                ? `TOTAL PARALYSIS (${hud.paralysisSeconds.toFixed(1)}s) — Unlock Vitality Root!`
                : `شلل تام (${hud.paralysisSeconds.toFixed(1)}ث) — فعّل جذر تعويض الحياة لتفادي الشلل!`}
            </div>
          )}
          {(hud.rearThreatAlert || hud.sensoryNote) && (
            <div className="bg-[#1B130B]/94 border border-amber-400/55 rounded-lg px-2.5 py-0.5 text-[10px] font-bold text-amber-200 truncate max-w-full">
              {hud.sensoryNote || (isEn ? '⚠ Rear Threat Detected!' : '⚠ تحذير: خصم يقترب من الخلف!')}
            </div>
          )}

          {hud.activeModifiers && hud.activeModifiers.length > 0 && !hud.isOverworld && (
            <div className="flex flex-wrap items-center justify-center gap-1 max-w-full">
              {hud.activeModifiers.map((mId) => {
                const mDef = ARENA_MODIFIERS.find((m) => m.id === mId);
                if (!mDef) return null;
                return (
                  <span
                    key={mId}
                    className="px-1.5 py-0.5 rounded bg-[#0B101D]/92 border text-[9px] font-bold whitespace-nowrap"
                    style={{ borderColor: mDef.color, color: mDef.color }}
                  >
                    {trEntity(language, mDef.id, mDef.name)}
                  </span>
                );
              })}
            </div>
          )}

          {hudConfig.widgets.mission && hud.activeMission && (
            <div className="bg-[#0B101D]/92 border border-[#38BDF8]/30 rounded-lg px-2 py-0.5 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] max-w-full">
              <span className="flex items-center gap-1 text-[#E0F2FE] truncate">
                <Target className="w-3 h-3 text-[#38BDF8] shrink-0" />
                <span className="truncate">{hud.activeMission.title}</span>
              </span>
              <span dir="ltr" className="inline-block font-mono-num text-[#38BDF8] font-bold shrink-0">
                {hud.activeMission.progress}/{hud.activeMission.target}
              </span>
            </div>
          )}

          {hud.activeEventZoneName && (
            <div className="bg-[#0B101D]/92 border border-[#38BDF8]/45 rounded-lg px-2.5 py-0.5 flex items-center gap-2 text-[10px] sm:text-[11px] max-w-full">
              <Sparkles className="w-3 h-3 text-[#38BDF8] shrink-0" />
              <span className="font-bold text-[#E0F2FE] truncate">{hud.activeEventZoneName}</span>
              {hud.activeEventProgress && (
                <span className="font-mono-num text-[#38BDF8] font-bold shrink-0">
                  {hud.activeEventProgress}
                </span>
              )}
            </div>
          )}

          {hud.mindOverclockSec > 0 && (
            <div className="bg-[#0B1D2C]/94 border border-[#22D3EE]/60 rounded-lg px-2.5 py-0.5 flex items-center gap-1.5 text-[10px] sm:text-[11px] max-w-full">
              <Brain className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
              <span className="font-bold text-[#CFFAFE] truncate">
                {isEn
                  ? 'Mind Overclock: World 0.32x · Speed 1.25x'
                  : 'تسريع التفكير الذهني: العالم 0.32x · سرعتك 1.25x'}
              </span>
              <span className="font-mono-num font-extrabold text-[#22D3EE] shrink-0">
                {hud.mindOverclockSec}
                {isEn ? 's' : 'ث'}
              </span>
            </div>
          )}

          {hud.activeSecretBossName && !hud.bossName && (
            <div className="bg-[#181028]/92 border border-[#A855F7]/50 rounded-lg px-2.5 py-0.5 flex items-center gap-1.5 text-[10px] sm:text-[11px] max-w-full">
              <Flame className="w-3 h-3 text-[#E879F9] shrink-0" />
              <span className="font-bold text-[#F3E8FF] truncate">
                {isEn ? 'Secret Boss Shrine' : 'مزار زعيم سري'}: {hud.activeSecretBossName}
              </span>
            </div>
          )}

          {hudConfig.widgets.bossBar && hud.bossName && hud.bossHp !== undefined && hud.bossMaxHp && (
            <div className="w-full max-w-[240px] sm:max-w-[288px] bg-[#0B101D]/92 border border-[#F97316]/45 rounded-lg px-2 py-1 space-y-0.5">
              <div className="flex justify-between text-[10px] sm:text-[11px]">
                <span className="font-display font-bold text-[#FB923C] truncate">{hud.bossName}</span>
                <span className="font-mono-num text-[#FED7AA]">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#231917] rounded overflow-hidden">
                <div
                  className="h-full bg-[#F97316]"
                  style={{ width: `${Math.round((hud.bossHp / hud.bossMaxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {hudConfig.widgets.bossBar &&
            (mode === 'pvp_ranked' || mode === 'pvp_local' || mode === 'unified_clash') &&
            hud.opponentName &&
            hud.opponentHp !== undefined &&
            hud.opponentMaxHp && (
              <div className="w-full max-w-[220px] sm:max-w-[272px] bg-[#0B101D]/92 border border-white/15 rounded-lg px-2 py-1 space-y-0.5">
                <div className="flex justify-between text-[10px] sm:text-[11px]">
                  <span className="font-display font-bold text-[#F1F5F9] truncate">
                    {hud.opponentName}
                  </span>
                  <span className="font-mono-num text-[#FCA5A5]">
                    {hud.opponentHp}/{hud.opponentMaxHp}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#22171A] rounded overflow-hidden">
                  <div
                    className="h-full bg-[#EF4444]"
                    style={{ width: `${Math.round((hud.opponentHp / hud.opponentMaxHp) * 100)}%` }}
                  />
                </div>
              </div>
            )}
        </div>

        {/* Col 3 End (or Row 1 Col 2 on narrow portrait): Single-Row Adaptive Utility & Customizer Strip */}
        <div
          style={
            adaptive.hudAutoScale !== 1
              ? { transform: `scale(${adaptive.hudAutoScale})`, transformOrigin: isEn ? 'top right' : 'top left' }
              : undefined
          }
          className={`pointer-events-auto relative flex items-center justify-end gap-1 flex-nowrap shrink-0 row-start-1 justify-self-end ${
            useNarrowPortraitStack ? 'col-start-2' : 'col-start-3'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setShowUtilityDrawer(false);
              setShowStorageModal(true);
            }}
            title={
              isEn
                ? 'Physical Bag (0 Mana) & Spatial Storage Skill'
                : 'الحقيبة المادية (0 مانا) ومهارة المخزن الفراغي'
            }
            className="min-h-[32px] sm:min-h-[34px] px-2 py-1 text-[10px] sm:text-xs font-bold rounded-lg border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer bg-[#1B1726] hover:bg-[#2A2240] text-[#E6B85C] border-[#E6B85C]/40"
          >
            <Backpack className="w-3.5 h-3.5 text-[#E6B85C] shrink-0" />
            <span className={isCompactLandscape ? 'hidden md:inline' : 'hidden min-[520px]:inline'}>
              {isEn ? 'Bag' : 'الحقيبة'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowUtilityDrawer(false);
              setShowCustomizer(true);
            }}
            title={
              isEn
                ? 'Customize HUD, Keybindings, Engine & Quality'
                : 'تخصيص الواجهة والأزرار والمحرك والجودة'
            }
            className="min-h-[32px] sm:min-h-[34px] px-2 py-1 text-[10px] sm:text-xs font-bold rounded-lg border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer bg-[#102036] hover:bg-[#183052] text-cyan-200 border-cyan-400/40"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className={isCompactLandscape ? 'hidden md:inline' : 'hidden min-[460px]:inline'}>
              {isEn ? 'Customize' : 'تخصيص'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowUtilityDrawer((v) => !v)}
            aria-expanded={showUtilityDrawer}
            title={
              isEn
                ? 'Display, Camera, Quality, Device & Landscape Tools'
                : 'أدوات العرض والكاميرا والجودة والوضع الأفقي'
            }
            className={`min-h-[32px] sm:min-h-[34px] px-2 py-1 text-[10px] sm:text-xs font-bold rounded-lg border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              showUtilityDrawer
                ? 'system-btn-primary'
                : 'bg-[#0B101D]/92 text-[#F1F5F9] border-white/15 hover:bg-[#16223A]'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            <span className={isCompactLandscape ? 'hidden md:inline' : 'hidden min-[460px]:inline'}>
              {isEn ? 'Tools' : 'أدوات'}
            </span>
          </button>

          {adaptive.topBarDensity === 'full' && (
            <button
              type="button"
              onClick={onToggleSound}
              title={isEn ? 'Toggle Sound' : 'تبديل الصوت'}
              className="min-h-[34px] min-w-[34px] flex items-center justify-center p-1 text-[#F1F5F9] bg-[#0B101D]/92 hover:bg-[#16223A] border border-white/15 rounded-lg shrink-0 cursor-pointer"
            >
              {profile.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          )}

          {adaptive.topBarDensity !== 'minimal_drawer' && onSendChat && (
            <button
              type="button"
              onClick={() => {
                setShowUtilityDrawer(false);
                setShowChatDrawer((prev) => !prev);
              }}
              title={isEn ? 'Live World & Room Chat' : 'دردشة العالم والغرفة الحية'}
              className={`min-h-[32px] sm:min-h-[34px] min-w-[34px] px-2 py-1 text-[11px] font-bold rounded-lg border flex items-center justify-center gap-1 shrink-0 cursor-pointer transition-colors ${
                showChatDrawer
                  ? 'system-btn-primary'
                  : 'bg-[#0B101D]/92 text-[#38BDF8] hover:bg-[#16223A] border-white/15'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              {adaptive.topBarDensity === 'full' && (
                <span className="hidden xl:inline">{isEn ? 'Chat' : 'الدردشة'}</span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={togglePause}
            title={isEn ? 'Pause (Esc)' : 'إيقاف مؤقت (Esc)'}
            className="min-h-[32px] sm:min-h-[34px] min-w-[32px] sm:min-w-[34px] flex items-center justify-center p-1 text-[#F1F5F9] bg-[#0B101D]/92 hover:bg-[#16223A] border border-white/15 rounded-lg shrink-0 cursor-pointer"
          >
            {paused ? <Play className="w-3.5 h-3.5 text-[#E6B85C]" /> : <Pause className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (mode === 'pvp_online') {
                simRef.current?.finishMatch(hud.scoreP1 > 0);
              } else {
                onExit();
              }
            }}
            title={isEn ? 'Exit Arena' : 'خروج من الساحة'}
            className="min-h-[32px] sm:min-h-[34px] px-2 sm:px-2.5 py-1 text-[10px] sm:text-xs font-bold text-[#FCA5A5] bg-[#24131A]/95 hover:bg-[#381A22] border border-[#EF4444]/40 rounded-lg flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {adaptive.topBarDensity === 'full' && <span>{isEn ? 'Exit' : 'خروج'}</span>}
          </button>

          {showUtilityDrawer && (
            <div className="absolute top-full end-0 mt-1.5 w-56 max-w-[82vw] bg-[#0B101D]/96 border border-[#38BDF8]/40 rounded-xl p-2 shadow-2xl grid grid-cols-2 gap-1.5 z-30">
              <button
                type="button"
                onClick={() => {
                  setShowUtilityDrawer(false);
                  onChangeHudConfig?.({ ...hudConfig, zenMode: true });
                }}
                title={`${isEn ? 'Zen Mode' : 'إخفاء الواجهة'} (${formatKeyCodeLabel(keyBindings.toggleHud, language)})`}
                className="px-2 py-1.5 rounded-lg bg-[#131D32] hover:bg-[#1B2B49] border border-white/10 text-[11px] font-semibold text-[#F1F5F9] flex items-center gap-1.5 cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                <span className="truncate">{isEn ? 'Hide HUD' : 'إخفاء HUD'}</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeDeviceMode(isMobile ? 'desktop' : 'mobile')}
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${
                  isMobile
                    ? 'bg-[#E6B85C] text-[#0A0F1A] border-[#FDE68A]/50'
                    : 'bg-[#131D32] text-[#F1F5F9] border-white/10'
                }`}
              >
                {isMobile ? (
                  <Smartphone className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Monitor className="w-3.5 h-3.5 text-[#E6B85C] shrink-0" />
                )}
                <span className="truncate">{isMobile ? (isEn ? 'Mobile' : 'هاتف') : isEn ? 'Desktop' : 'حاسوب'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleLandscape}
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${
                  landscapeMode
                    ? 'bg-[#38BDF8] text-[#0A0F1A] border-[#BAE6FD]/60'
                    : 'bg-[#131D32] text-[#F1F5F9] border-white/10'
                }`}
              >
                {landscapeMode ? (
                  <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                )}
                <span className="truncate">
                  {landscapeMode ? (isEn ? 'Exit Wide' : 'إنهاء أفقي') : isEn ? 'Landscape' : 'وضع أفقي'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCycleCamera}
                className="px-2 py-1.5 rounded-lg bg-[#131D32] hover:bg-[#1B2B49] border border-white/10 text-[11px] font-semibold text-[#F1F5F9] flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[#E6B85C] shrink-0" />
                <span className="truncate">{getCameraLabel(profile.cameraView, isEn)}</span>
              </button>

              <button
                type="button"
                onClick={handleCycleQuality}
                className="px-2 py-1.5 rounded-lg bg-[#131D32] hover:bg-[#1B2B49] border border-white/10 text-[11px] font-semibold text-[#F1F5F9] flex items-center gap-1.5 cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                <span className="truncate">{getQualityLabel(profile.quality, isEn)}</span>
              </button>

              <button
                type="button"
                onClick={() => simRef.current?.rotateCamera(Math.PI / 4, 0)}
                className="px-2 py-1.5 rounded-lg bg-[#131D32] hover:bg-[#1B2B49] border border-white/10 text-[11px] font-semibold text-[#F1F5F9] flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isEn ? 'Rotate 45°' : 'تدوير 45°'}</span>
              </button>

              {adaptive.topBarDensity !== 'full' && (
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="px-2 py-1.5 rounded-lg bg-[#131D32] hover:bg-[#1B2B49] border border-white/10 text-[11px] font-semibold text-[#F1F5F9] flex items-center gap-1.5 cursor-pointer"
                >
                  {profile.soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {profile.soundEnabled ? (isEn ? 'Mute' : 'كتم') : isEn ? 'Unmute' : 'تفعيل'}
                  </span>
                </button>
              )}

              {(isMobile || showTouchControls) && (
                <button
                  type="button"
                  onClick={() => {
                    setShowUtilityDrawer(false);
                    setIsEditingTouchLayout(true);
                  }}
                  className="px-2 py-1.5 rounded-lg bg-[#102922] hover:bg-[#173A30] border border-[#10B981]/45 text-[11px] font-bold text-[#6EE7B7] flex items-center gap-1.5 cursor-pointer"
                >
                  <Move className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{isEn ? 'Arrange HUD' : 'ترتيب اللمس'}</span>
                </button>
              )}

              {adaptive.topBarDensity === 'minimal_drawer' && onSendChat && (
                <button
                  type="button"
                  onClick={() => {
                    setShowUtilityDrawer(false);
                    setShowChatDrawer((prev) => !prev);
                  }}
                  className="px-2 py-1.5 rounded-lg bg-[#131D32] hover:bg-[#1B2B49] border border-white/10 text-[11px] font-semibold text-[#38BDF8] flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{isEn ? 'Chat' : 'الدردشة'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      )}

      {/* Peaceful NPC Dialogue Toast */}
      {hud.npcDialogue && !matchResult && !activeNpcId && (
        <div
          className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4 ${
            isCompactLandscape ? 'top-12' : useNarrowPortraitStack ? 'top-28' : 'top-16 sm:top-20'
          }`}
        >
          <div className="max-w-lg bg-[#0B101D]/95 border border-[#10B981]/50 rounded-xl px-3.5 py-2 text-center shadow-lg">
            <p className="font-display text-xs sm:text-sm font-bold text-[#A7F3D0]">
              {hud.npcDialogue}
            </p>
          </div>
        </div>
      )}

      {/* Wave / Region Discovery / KO Center Banner */}
      {(hud.bannerText || koAnnouncement) && !matchResult && (
        <div
          className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-4 ${
            isCompactLandscape ? 'top-16' : useNarrowPortraitStack ? 'top-32' : 'top-24 sm:top-28'
          }`}
        >
          <div className="bg-[#0B101D]/92 border border-[#E6B85C]/50 px-4 py-1.5 rounded-xl font-display text-xs sm:text-base font-bold text-[#FEF3C7] text-center shadow-lg">
            {koAnnouncement || hud.bannerText}
          </div>
        </div>
      )}

      {/* Overworld Proximity Interact Prompt (Touch button on mobile, keyboard hint on Desktop) */}
      {hud.nearbyInteractable && !anyOverlayOpen && showTouchControls && (
        <div
          className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4 ${
            isCompactLandscape ? 'bottom-20' : 'bottom-44'
          }`}
        >
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              simRef.current?.triggerPlayer1Action('interact');
            }}
            className="pointer-events-auto min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#E6B85C] to-[#F5D076] text-[#0A0F1A] border-2 border-[#FEF3C7] shadow-xl flex items-center gap-2.5 active:scale-95 transition-transform cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <div className="text-start">
              <div className="font-display text-xs sm:text-sm font-extrabold">
                {hud.nearbyInteractable.label}
              </div>
              {hud.nearbyInteractable.sublabel && (
                <div className="text-[10px] font-semibold opacity-85">
                  {hud.nearbyInteractable.sublabel}
                </div>
              )}
            </div>
          </button>
        </div>
      )}

      {/* TOUCH / MOBILE MODE: Adaptive Pro Touch Controls (Handedness Swap, Floating/Fixed Stick, Arc/Rows Deck, Hold/Tap Sprint) */}
      {showTouchControls && !anyOverlayOpen && !hudConfig.zenMode && (() => {
        const touchOpacity = hudConfig.touchOpacity ?? hudConfig.hudOpacity ?? 0.92;
        const swapSides = Boolean(hudConfig.swapTouchSides);
        const joyScale = adaptive.joystickAutoScale;
        const actScale = adaptive.touchDeckAutoScale;
        const isArcLayout = (hudConfig.actionPadLayout ?? 'rows') === 'arc';
        const isHoldSprint = hudConfig.sprintToggleMode === false;
        const isFloatingJoy = (hudConfig.joystickMode ?? 'fixed') === 'floating';
        const joyEdgeInset = useCssLandscapeRotation
          ? swapSides
            ? 'max(0.65rem, var(--safe-bottom))'
            : 'max(0.65rem, var(--safe-top))'
          : swapSides
            ? 'max(0.5rem, var(--safe-left))'
            : 'max(0.5rem, var(--safe-right))';
        const actEdgeInset = useCssLandscapeRotation
          ? swapSides
            ? 'max(0.65rem, var(--safe-top))'
            : 'max(0.65rem, var(--safe-bottom))'
          : swapSides
            ? 'max(0.5rem, var(--safe-right))'
            : 'max(0.5rem, var(--safe-left))';
        const utilChipCls = isCompactLandscape
          ? 'min-w-[30px] min-h-[30px] px-1 rounded-lg'
          : 'min-w-[34px] min-h-[34px] px-1 rounded-xl';

        return (
        <>
          {/* Joystick + Quick Consumables / Utility Strip */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            style={{
              opacity: touchOpacity,
              transform:
                joyScale !== 1 || hudConfig.joystickOffset.x !== 0 || hudConfig.joystickOffset.y !== 0
                  ? `translate(${hudConfig.joystickOffset.x}px, ${hudConfig.joystickOffset.y}px) scale(${joyScale})`
                  : undefined,
              transformOrigin: swapSides ? 'bottom left' : 'bottom right',
              bottom: useCssLandscapeRotation ? '0.5rem' : 'max(0.5rem, var(--safe-bottom))',
              ...(swapSides ? { left: joyEdgeInset } : { right: joyEdgeInset }),
            }}
            className={`absolute z-20 flex flex-col ${swapSides ? 'items-start' : 'items-end'} touch-none ${
              hudConfig.mobilePreset === 'spread' ? 'gap-2' : 'gap-1'
            }`}
          >
            <div
              className={
                adaptive.touchDeckLayout === 'narrow_portrait' || adaptive.touchDeckLayout === 'portrait'
                  ? 'grid grid-cols-3 gap-1'
                  : isCompactLandscape
                    ? `flex flex-wrap ${swapSides ? 'justify-start' : 'justify-end'} max-w-[172px] gap-1`
                    : 'flex items-center gap-1'
              }
            >
              <button
                type="button"
                disabled={hud.consumables.elixir_heal <= 0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerConsumable('elixir_heal');
                }}
                aria-label={isEn ? 'Healing Elixir' : 'جرعة الشفاء'}
                className={`${utilChipCls} bg-[#0B101D]/92 border border-[#10B981]/50 disabled:opacity-35 text-[#10B981] flex flex-col items-center justify-center text-[9px] font-bold`}
              >
                <Heart className="w-3.5 h-3.5" />
                <span className="font-mono-num">{hud.consumables.elixir_heal}</span>
              </button>
              <button
                type="button"
                disabled={hud.consumables.scroll_energy <= 0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerConsumable('scroll_energy');
                }}
                aria-label={isEn ? 'Mana & Stamina Scroll' : 'لفيفة الستامينا والمانا'}
                className={`${utilChipCls} bg-[#0B101D]/92 border border-[#38BDF8]/50 disabled:opacity-35 text-[#38BDF8] flex flex-col items-center justify-center text-[9px] font-bold`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="font-mono-num">{hud.consumables.scroll_energy}</span>
              </button>
              <button
                type="button"
                disabled={hud.consumables.tonic_fury <= 0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerConsumable('tonic_fury');
                }}
                aria-label={isEn ? 'Fury Elixir' : 'إكسير الغضب'}
                className={`${utilChipCls} bg-[#0B101D]/92 border border-[#E6B85C]/50 disabled:opacity-35 text-[#E6B85C] flex flex-col items-center justify-center text-[9px] font-bold`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span className="font-mono-num">{hud.consumables.tonic_fury}</span>
              </button>
              <button
                type="button"
                disabled={gadgetCount <= 0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerNextGadget();
                }}
                aria-label={isEn ? 'Tactical Gadget' : 'أداة تكتيكية'}
                className={`${utilChipCls} bg-[#0B101D]/92 border border-[#A78BFA]/50 disabled:opacity-35 text-[#C4B5FD] flex flex-col items-center justify-center text-[9px] font-bold`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span className="font-mono-num">{gadgetCount}</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerPlayer1Action('lock_on');
                }}
                aria-label={isEn ? 'Lock-On Target' : 'تثبيت الهدف'}
                className={`${utilChipCls} border flex flex-col items-center justify-center text-[9px] font-bold ${
                  hud.lockedTargetName
                    ? 'bg-[#F59E0B] text-[#0A0F1A] border-[#FDE68A]'
                    : 'bg-[#0B101D]/92 text-[#F59E0B] border-[#F59E0B]/40'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>{isEn ? 'Lock' : 'تثبيت'}</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (isHoldSprint) {
                    if (!hud.sprintActive) simRef.current?.triggerPlayer1Action('sprint');
                  } else {
                    simRef.current?.triggerPlayer1Action('sprint');
                  }
                }}
                onPointerUp={(e) => {
                  if (!isHoldSprint) return;
                  e.stopPropagation();
                  if (hud.sprintActive) simRef.current?.triggerPlayer1Action('sprint');
                }}
                onPointerCancel={(e) => {
                  if (!isHoldSprint) return;
                  e.stopPropagation();
                  if (hud.sprintActive) simRef.current?.triggerPlayer1Action('sprint');
                }}
                className={`${utilChipCls} border flex flex-col items-center justify-center text-[9px] font-bold ${
                  hud.sprintActive
                    ? 'bg-[#38BDF8] text-[#0A0F1A] border-[#BAE6FD]'
                    : 'bg-[#0B101D]/92 text-[#38BDF8] border-[#38BDF8]/40'
                }`}
              >
                <Wind className="w-3.5 h-3.5" />
                <span>{isEn ? 'Sprint' : 'ركض'}</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerPlayer1Action('mana_infusion');
                  const snap = simRef.current?.getHudSnapshot();
                  if (snap) setHud(snap);
                }}
                aria-label={isEn ? 'Mana Blade Infusion' : 'شحن النصل بالمانا'}
                className={`${utilChipCls} border flex flex-col items-center justify-center text-[9px] font-bold ${
                  hud.manaInfusionActive
                    ? 'bg-[#38BDF8] text-[#06101E] border-[#E0F2FE]'
                    : 'bg-[#0B101D]/92 text-[#7DD3FC] border-[#38BDF8]/40'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{isEn ? 'Infuse' : 'شحن'}</span>
              </button>
              <button
                type="button"
                disabled={hud.transmuteCd > 0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerPlayer1Action('transmute');
                  const snap = simRef.current?.getHudSnapshot();
                  if (snap) setHud(snap);
                }}
                aria-label={isEn ? 'Aether Energy Transmute' : 'تحويل المانا والطاقة'}
                className={`${utilChipCls} border border-[#C084FC]/45 bg-[#150E24]/92 disabled:opacity-40 text-[#E9D5FF] flex flex-col items-center justify-center text-[9px] font-bold`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span className="font-mono-num">
                  {hud.transmuteCd > 0 ? `${hud.transmuteCd}s` : isEn ? 'Trans' : 'تحويل'}
                </span>
              </button>
              {hud.isOverworld && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setTeleportDrawerNotice(null);
                    setShowTeleportDrawer(true);
                  }}
                  aria-label={isEn ? 'Instant Teleport & Scrolls' : 'تفعيل الانتقال الآني واللفائف'}
                  className={`${utilChipCls} border border-[#E6B85C]/55 bg-[#23190B]/95 text-[#FDE68A] flex flex-col items-center justify-center text-[9px] font-bold`}
                >
                  <Compass className="w-3.5 h-3.5 text-[#E6B85C]" />
                  <span>{isEn ? 'Warp' : 'انتقال'}</span>
                </button>
              )}
              {hud.isOverworld && isCompactLandscape && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowWorldMap(true);
                  }}
                  className={`${utilChipCls} border border-[#38BDF8]/45 bg-[#102036] text-[#38BDF8] flex flex-col items-center justify-center text-[9px] font-bold`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Map' : 'خريطة'}</span>
                </button>
              )}
              {hud.canManaBreathing && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    simRef.current?.toggleManaBreathing();
                  }}
                  className={`${utilChipCls} border flex flex-col items-center justify-center text-[9px] font-bold ${
                    hud.manaBreathingActive
                      ? 'bg-cyan-500 text-[#06101E] border-cyan-200'
                      : 'bg-[#0B101D]/92 text-cyan-300 border-cyan-400/40'
                  }`}
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span>10x</span>
                </button>
              )}
              {hud.canEyeOfTruth && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    simRef.current?.toggleEyeOfTruth();
                  }}
                  className={`${utilChipCls} border flex flex-col items-center justify-center text-[9px] font-bold ${
                    hud.eyeOfTruthActive
                      ? 'bg-teal-400 text-[#06101E] border-teal-200'
                      : 'bg-[#0B101D]/92 text-teal-300 border-teal-400/40'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Eye' : 'حقيقة'}</span>
                </button>
              )}
              {hud.canForbiddenConvert && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    simRef.current?.triggerForbiddenConversion(forbiddenMode);
                  }}
                  className={`${utilChipCls} border border-rose-500/55 bg-[#240F17]/95 text-rose-200 flex flex-col items-center justify-center text-[9px] font-bold`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Conv' : 'تحويل'}</span>
                </button>
              )}
            </div>

            {/* Joystick Pad (Fixed OR Floating Dynamic Zone) */}
            <div
              onPointerDown={handleJoyDown}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyEnd}
              onPointerCancel={handleJoyEnd}
              className={`relative touch-none flex items-center justify-center cursor-grab active:cursor-grabbing ${
                isFloatingJoy
                  ? 'p-3 -m-1 rounded-2xl border border-dashed border-[#38BDF8]/25 bg-[#080E1B]/35'
                  : ''
              }`}
            >
              <div
                ref={joystickRef}
                style={{
                  width: `${adaptive.joystickSizePx}px`,
                  height: `${adaptive.joystickSizePx}px`,
                  transform: floatingStickShift
                    ? `translate3d(${floatingStickShift.x.toFixed(1)}px, ${floatingStickShift.y.toFixed(1)}px, 0)`
                    : undefined,
                }}
                className={`relative rounded-full bg-[#0B101D]/82 border-2 flex items-center justify-center pointer-events-none transition-transform duration-75 ${
                  floatingStickShift
                    ? 'border-[#38BDF8]/80 shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                    : 'border-[#E6B85C]/40'
                }`}
              >
                <div className="absolute inset-3 rounded-full border border-white/10 pointer-events-none" />
                <div
                  ref={joyKnobElRef}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#E6B85C]/95 border-2 border-[#FEF3C7] shadow-lg pointer-events-none will-change-transform"
                />
              </div>
            </div>
          </div>

          {/* Action Deck: 4-Skill Deck + Jump + Dodge + Guard + Heavy + Attack (Rows OR Ergonomic MOBA Arc) */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            style={{
              opacity: touchOpacity,
              transform:
                actScale !== 1 || hudConfig.actionsOffset.x !== 0 || hudConfig.actionsOffset.y !== 0
                  ? `translate(${hudConfig.actionsOffset.x}px, ${hudConfig.actionsOffset.y}px) scale(${actScale})`
                  : undefined,
              transformOrigin: swapSides ? 'bottom right' : 'bottom left',
              bottom: useCssLandscapeRotation ? '0.5rem' : 'max(0.5rem, var(--safe-bottom))',
              ...(swapSides ? { right: actEdgeInset } : { left: actEdgeInset }),
            }}
            className={`absolute z-20 flex flex-col ${swapSides ? 'items-end' : 'items-start'} touch-none ${
              hudConfig.mobilePreset === 'spread' || isArcLayout ? 'gap-2' : 'gap-1.5'
            }`}
          >
            {/* Row 1: Quick Swap + 4 Labeled Skill Tiles (Zero extra stance buttons) */}
            <div className="flex items-center gap-1">
              {mode !== 'pvp_local' && (
                <div
                  className={
                    adaptive.touchDeckLayout === 'narrow_portrait'
                      ? 'flex flex-col gap-1 shrink-0'
                      : 'flex items-center gap-1 shrink-0'
                  }
                >
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      simRef.current?.toggleCombatDeck();
                    }}
                    style={{ minHeight: `${adaptive.skillTileHeightPx}px` }}
                    className={`px-1.5 sm:px-2 py-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 active:scale-95 ${
                      hud.activeDeckIndex === 1
                        ? 'border-[#38BDF8] bg-[#102944]/95 text-[#38BDF8]'
                        : 'border-[#E6B85C]/55 bg-[#231B0E]/95 text-[#E6B85C]'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-bold whitespace-nowrap max-w-[54px] truncate">
                      {hud.combatDecks?.find((d) => d.id === hud.activeCombatDeckId)?.name ||
                        `${isEn ? 'Deck' : 'طقم'} ${hud.activeDeckIndex + 1}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      openQuickSwap();
                    }}
                    style={{ minHeight: `${adaptive.skillTileHeightPx}px` }}
                    className="px-1.5 sm:px-2 py-1 rounded-xl border border-[#E6B85C]/45 bg-[#121D34]/95 text-[#E6B85C] flex flex-col items-center justify-center gap-0.5 active:scale-95"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-bold whitespace-nowrap">
                      {isEn ? 'Swap' : 'تبديل'}
                    </span>
                  </button>
                </div>
              )}
              <div
                className={
                  adaptive.touchDeckLayout === 'narrow_portrait'
                    ? 'grid grid-cols-2 gap-1'
                    : 'flex items-center gap-1'
                }
              >
                {slotPowers.map((sp, idx) => {
                  const locked = idx >= hud.unlockedSkillSlots;
                  const cd = hud.slotCooldowns[idx] || 0;
                  const maxCd = Math.max(0.4, hud.slotMaxCooldowns[idx] || sp.cooldown || 1);
                  const cdPct = cd > 0 ? Math.min(100, Math.round((cd / maxCd) * 100)) : 0;
                  const lowMana = hud.mana < sp.energyCost;
                  const actionKey = (`skill${idx}`) as 'skill0' | 'skill1' | 'skill2' | 'skill3';
                  const cdLabel = cd >= 10 ? Math.ceil(cd) : Number(cd.toFixed(1));
                  const arcLiftCls =
                    isArcLayout && adaptive.touchDeckLayout !== 'narrow_portrait'
                      ? idx === 1 || idx === 2
                        ? '-translate-y-1.5'
                        : 'translate-y-0.5'
                      : '';
                  return (
                    <button
                      key={`${sp.id}_${idx}`}
                      type="button"
                      disabled={locked || cd > 0 || lowMana}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        if (!locked) {
                          simRef.current?.triggerPlayer1Action(actionKey);
                        }
                      }}
                      style={{
                        width: `${adaptive.skillTileWidthPx}px`,
                        minHeight: `${adaptive.skillTileHeightPx}px`,
                        borderColor: locked
                          ? 'rgba(100,116,139,0.4)'
                          : cd > 0
                            ? 'rgba(251,191,36,0.55)'
                            : `${SKILL_ACCENTS[idx]}88`,
                      }}
                      className={`relative overflow-hidden px-1.5 py-1 rounded-xl border text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 transition-transform ${arcLiftCls} ${
                        locked
                          ? 'bg-[#080C15]/92 opacity-55 cursor-not-allowed'
                          : cd > 0
                            ? 'bg-[#0A1120]/95 cursor-not-allowed'
                            : 'bg-[#101A2F]/95 disabled:opacity-45 active:scale-95'
                      }`}
                    >
                      <div
                        className={`flex items-center justify-between w-full gap-0.5 text-[9px] font-mono-num ${
                          cd > 0 ? 'opacity-25' : ''
                        }`}
                      >
                        {locked ? (
                          <Lock className="w-3 h-3 text-[#94A3B8] shrink-0" />
                        ) : (
                          <Sparkles className="w-3 h-3 shrink-0" style={{ color: SKILL_ACCENTS[idx] }} />
                        )}
                        <span dir="ltr" className="inline-block whitespace-nowrap shrink-0 text-[#38BDF8]">
                          {locked ? (isEn ? 'Lock' : 'مقفل') : `${sp.energyCost}💧`}
                        </span>
                      </div>
                      <span
                        className={`text-[9.5px] font-bold leading-tight truncate w-full text-center ${
                          cd > 0 ? 'opacity-25' : ''
                        }`}
                      >
                        {locked ? `${isEn ? 'Slot' : 'خانة'} ${idx + 1}` : trEntity(language, sp.id, sp.name)}
                      </span>

                      {!locked && cd > 0 && (
                        <div className="absolute inset-0 bg-[#050914]/72 flex flex-col items-center justify-center px-1 pointer-events-none">
                          <span
                            dir="ltr"
                            className="inline-block font-mono-num text-[12px] font-black text-[#FBBF24] leading-none whitespace-nowrap drop-shadow"
                          >
                            {cdLabel}
                            {isEn ? 's' : 'ث'}
                          </span>
                          <div
                            className="absolute bottom-0 inset-x-0 h-[3px] bg-[#FBBF24]/90 transition-all duration-75"
                            style={{ width: `${cdPct}%` }}
                          />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Jump + Dodge + Guard + Heavy + Primary Attack */}
            <div className={`flex items-end ${isArcLayout ? 'gap-1.5' : 'gap-1'}`}>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerPlayer1Action('jump');
                }}
                style={{ width: `${adaptive.actionBtnSizePx}px`, height: `${adaptive.actionBtnSizePx}px` }}
                className={`${isArcLayout ? 'rounded-full -translate-y-1' : 'rounded-xl'} bg-[#0F2438]/95 border border-cyan-400/55 text-cyan-200 flex flex-col items-center justify-center gap-0.5 active:scale-95 shrink-0`}
              >
                <ArrowUp className="w-4 h-4 text-cyan-300" />
                <span className="text-[9px] font-bold">{isEn ? 'Jump' : 'قفز'}</span>
              </button>

              <button
                type="button"
                disabled={hud.dodgeCd > 0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerPlayer1Action('dodge');
                }}
                style={{ width: `${adaptive.actionBtnSizePx}px`, height: `${adaptive.actionBtnSizePx}px` }}
                className={`relative overflow-hidden ${isArcLayout ? 'rounded-full -translate-y-2' : 'rounded-xl'} border text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 active:scale-95 shrink-0 ${
                  hud.dodgeCd > 0
                    ? 'bg-[#0A1120]/95 border-[#FBBF24]/45'
                    : 'bg-[#121B2D]/95 border-white/20'
                }`}
              >
                <Wind className={`w-3.5 h-3.5 text-[#10B981] ${hud.dodgeCd > 0 ? 'opacity-25' : ''}`} />
                <span className={`text-[9px] font-semibold leading-none whitespace-nowrap ${hud.dodgeCd > 0 ? 'opacity-25' : ''}`}>
                  {isEn ? 'Dodge' : 'مراوغة'}
                </span>
                {hud.dodgeCd > 0 && (
                  <div className="absolute inset-0 bg-[#050914]/72 flex items-center justify-center pointer-events-none">
                    <span dir="ltr" className="inline-block font-mono-num text-[11px] font-black text-[#FBBF24] leading-none whitespace-nowrap">
                      {Number(hud.dodgeCd.toFixed(1))}
                      {isEn ? 's' : 'ث'}
                    </span>
                  </div>
                )}
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerPlayer1Action('block_start');
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerPlayer1Action('block_end');
                }}
                onPointerLeave={() => simRef.current?.triggerPlayer1Action('block_end')}
                onPointerCancel={() => simRef.current?.triggerPlayer1Action('block_end')}
                style={{ width: `${adaptive.actionBtnSizePx}px`, height: `${adaptive.actionBtnSizePx}px` }}
                className={`${isArcLayout ? 'rounded-full -translate-y-1' : 'rounded-xl'} bg-[#121B2D]/95 border border-white/20 text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 active:bg-[#22324F] shrink-0`}
              >
                <Shield className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span className="text-[9px] font-semibold">{isEn ? 'Guard' : 'صدّ'}</span>
              </button>

              {(() => {
                const activeStance = hud.martialSlots[hud.activeStanceIndex] || hud.martialSlots[0];
                const stanceLabel = activeStance
                  ? isEn
                    ? activeStance.nameEn
                    : activeStance.nameAr
                  : trHeavySkill(language, weapon.id, weapon.heavySkillName);
                return (
                  <button
                    type="button"
                    title={
                      isEn
                        ? `Tap: Stance Strike (${stanceLabel}) · Hold or Swipe: Switch Stance (1/2/3)`
                        : `نقر: ضربة الوضعية (${stanceLabel}) · ضغط مطوّل أو سحب: تبديل الوضعية (1/2/3)`
                    }
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      const g = heavyGestureRef.current;
                      if (g.timer !== null) window.clearTimeout(g.timer);
                      g.switched = false;
                      g.startX = e.clientX;
                      g.startY = e.clientY;
                      g.timer = window.setTimeout(() => {
                        g.timer = null;
                        if (!g.switched) {
                          g.switched = true;
                          simRef.current?.switchMovementStance();
                        }
                      }, 320);
                    }}
                    onPointerMove={(e) => {
                      const g = heavyGestureRef.current;
                      if (g.switched || g.timer === null) return;
                      if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) > 24) {
                        window.clearTimeout(g.timer);
                        g.timer = null;
                        g.switched = true;
                        simRef.current?.switchMovementStance();
                      }
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      const g = heavyGestureRef.current;
                      if (g.timer !== null) {
                        window.clearTimeout(g.timer);
                        g.timer = null;
                      }
                      if (!g.switched && hud.heavyCd <= 0) {
                        simRef.current?.triggerPlayer1Action('heavy');
                      }
                    }}
                    onPointerCancel={() => {
                      const g = heavyGestureRef.current;
                      if (g.timer !== null) {
                        window.clearTimeout(g.timer);
                        g.timer = null;
                      }
                    }}
                    onPointerLeave={() => {
                      const g = heavyGestureRef.current;
                      if (g.timer !== null) {
                        window.clearTimeout(g.timer);
                        g.timer = null;
                      }
                    }}
                    style={{ minHeight: `${adaptive.actionBtnSizePx}px` }}
                    className={`relative overflow-hidden min-w-[46px] sm:min-w-[58px] max-w-[68px] sm:max-w-[82px] px-1.5 pb-1 ${isArcLayout ? 'rounded-2xl -translate-y-0.5' : 'rounded-xl'} border-2 text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 active:scale-95 shrink-0 ${
                      hud.heavyCd > 0
                        ? 'bg-[#0A1120]/95 border-[#FBBF24]/55'
                        : 'bg-[#16223A]/95 border-[#E6B85C]/65'
                    }`}
                  >
                    <Zap className={`w-4 h-4 text-[#E6B85C] ${hud.heavyCd > 0 ? 'opacity-25' : ''}`} />
                    <span className={`text-[9px] font-bold truncate w-full text-center ${hud.heavyCd > 0 ? 'opacity-25' : ''}`}>
                      {stanceLabel}
                    </span>
                    <span className={`flex items-center gap-0.5 ${hud.heavyCd > 0 ? 'opacity-30' : ''}`}>
                      {[0, 1, 2].map((sIdx) => (
                        <span
                          key={sIdx}
                          className={`w-1 h-1 rounded-full ${
                            sIdx === hud.activeStanceIndex ? 'bg-[#E6B85C]' : 'bg-white/30'
                          }`}
                        />
                      ))}
                    </span>
                    {hud.heavyCd > 0 && (
                      <div className="absolute inset-0 bg-[#050914]/72 flex items-center justify-center pointer-events-none">
                        <span dir="ltr" className="inline-block font-mono-num text-[11px] font-black text-[#FBBF24] leading-none whitespace-nowrap">
                          {Number(hud.heavyCd.toFixed(1))}
                          {isEn ? 's' : 'ث'}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })()}

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  simRef.current?.triggerPlayer1Action('attack');
                }}
                style={{
                  width: `${adaptive.actionBtnSizePx + (adaptive.tier === 'xs_portrait' ? 6 : isArcLayout ? 14 : 10)}px`,
                  height: `${adaptive.actionBtnSizePx + (adaptive.tier === 'xs_portrait' ? 6 : isArcLayout ? 14 : 10)}px`,
                }}
                className="rounded-full bg-[#E6B85C] active:bg-[#F5D076] text-[#0A0F1A] border-2 border-[#FEF3C7] font-bold flex flex-col items-center justify-center gap-0.5 shadow-lg active:scale-95 shrink-0"
              >
                <Swords className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-[9px] sm:text-[10px] font-extrabold">{isEn ? 'Attack' : 'هجوم'}</span>
              </button>
            </div>
          </div>
        </>
        );
      })()}

      {/* DESKTOP MODE: Pure Tactical Status, Active Skills, Potions & Notifications Strip (Zero Mobile/Touch Controls) */}
      {!showTouchControls && !anyOverlayOpen && !hudConfig.zenMode && (
        <div
          style={{
            opacity: hudConfig.hudOpacity,
            transform: adaptive.hudAutoScale !== 1 ? `scale(${adaptive.hudAutoScale})` : undefined,
            transformOrigin: 'bottom center',
            bottom: useCssLandscapeRotation ? '0.5rem' : 'max(0.625rem, var(--safe-bottom))',
          }}
          className="absolute inset-x-0 z-10 px-3 sm:px-4 flex flex-col items-center gap-1.5 pointer-events-none"
        >
          <div className="w-full max-w-6xl bg-[#090E1A]/90 border border-[#E6B85C]/30 rounded-2xl px-3 py-2 shadow-xl grid grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_auto] items-center gap-2.5">
            {/* Start Zone: Active Deck + 4 Skill Status Readouts */}
            <div className="flex items-center gap-1.5 min-w-0">
              {mode !== 'pvp_local' && (
                <div className="flex flex-col gap-1 shrink-0">
                  <div
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold flex items-center justify-between gap-1.5 whitespace-nowrap ${
                      hud.activeDeckIndex === 1
                        ? 'bg-[#102944]/90 text-[#38BDF8] border-[#38BDF8]/50'
                        : 'bg-[#231B0E]/90 text-[#E6B85C] border-[#E6B85C]/45'
                    }`}
                  >
                    <span className="flex items-center gap-1 max-w-[78px] truncate">
                      <Layers className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {hud.combatDecks?.find((d) => d.id === hud.activeCombatDeckId)?.name ||
                          `${isEn ? 'Deck' : 'طقم'} ${hud.activeDeckIndex + 1}`}
                      </span>
                    </span>
                    <span className="font-mono-num opacity-80">[{formatKeyCodeLabel(keyBindings.swapDeck, language)}]</span>
                  </div>
                  <div
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold flex items-center justify-between gap-1.5 whitespace-nowrap ${
                      hud.swapCharges > 0 && !hud.swapBlockedReason
                        ? 'bg-[#111D33] text-[#CBD5E1] border-white/15'
                        : 'bg-[#251318] text-[#FCA5A5] border-[#EF4444]/40'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      <ArrowLeftRight className="w-3 h-3 text-[#E6B85C]" />
                      <span className="font-mono-num">
                        {hud.swapCharges}/{hud.maxSwapCharges}
                      </span>
                    </span>
                    <span className="font-mono-num opacity-80">[{formatKeyCodeLabel(keyBindings.quickSwap, language)}]</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-4 gap-1.5 flex-1 min-w-0">
                {slotPowers.map((sp, idx) => {
                  const locked = idx >= hud.unlockedSkillSlots;
                  const cd = hud.slotCooldowns[idx] || 0;
                  const maxCd = Math.max(0.4, hud.slotMaxCooldowns[idx] || sp.cooldown || 1);
                  const cdPct = cd > 0 ? Math.min(100, Math.round((cd / maxCd) * 100)) : 0;
                  const actionKey = (`skill${idx}`) as 'skill0' | 'skill1' | 'skill2' | 'skill3';
                  const keyLabel = formatKeyCodeLabel(keyBindings[actionKey], language);
                  const lowMana = hud.mana < sp.energyCost;
                  const overclockEmpty = sp.id === 'mind_overclock' && hud.mindOverclockUsesLeft <= 0;
                  const ready = !locked && cd <= 0 && !lowMana && !overclockEmpty;
                  const cdLabel = cd >= 10 ? Math.ceil(cd) : Number(cd.toFixed(1));
                  return (
                    <div
                      key={`${sp.id}_desk_${idx}`}
                      style={{
                        borderColor: locked
                          ? 'rgba(100,116,139,0.3)'
                          : cd > 0
                            ? 'rgba(251,191,36,0.55)'
                            : `${SKILL_ACCENTS[idx]}50`,
                      }}
                      className={`relative overflow-hidden px-2 py-1.5 rounded-xl border min-w-0 flex flex-col justify-between ${
                        locked
                          ? 'bg-[#080C16]/80 opacity-50'
                          : ready
                            ? 'bg-[#10192D]/95'
                            : 'bg-[#0C1322]/95'
                      }`}
                    >
                      <div className={`flex items-center justify-between gap-1 text-[10px] font-mono-num ${cd > 0 ? 'opacity-25' : ''}`}>
                        <span className="font-bold text-[#94A3B8] truncate">[{keyLabel}]</span>
                        {locked ? (
                          <Lock className="w-3 h-3 text-[#64748B] shrink-0" />
                        ) : sp.id === 'mind_overclock' ? (
                          <span dir="ltr" className={`inline-block whitespace-nowrap shrink-0 ${overclockEmpty ? 'text-[#EF4444] font-bold' : 'text-[#22D3EE] font-bold'}`}>
                            {hud.mindOverclockUsesLeft}/2
                          </span>
                        ) : (
                          <span dir="ltr" className={`inline-block whitespace-nowrap shrink-0 ${lowMana ? 'text-[#FCA5A5]' : 'text-[#38BDF8]'}`}>
                            {sp.energyCost}
                            {isEn ? ' MP' : 'م'}
                          </span>
                        )}
                      </div>
                      <div className={`text-[11px] font-bold text-[#F1F5F9] truncate mt-0.5 ${cd > 0 ? 'opacity-25' : ''}`}>
                        {locked ? (isEn ? 'Locked' : 'مقفلة') : trEntity(language, sp.id, sp.name)}
                      </div>

                      {!locked && cd > 0 && (
                        <div className="absolute inset-0 bg-[#050914]/76 flex flex-col items-center justify-center px-1.5 pointer-events-none">
                          <span
                            dir="ltr"
                            className="inline-block font-mono-num text-[13px] font-black text-[#FBBF24] leading-none whitespace-nowrap drop-shadow"
                          >
                            {cdLabel}
                            {isEn ? 's' : 'ث'}
                          </span>
                          <div
                            className="absolute bottom-0 inset-x-0 h-[3px] bg-[#FBBF24]/90 transition-all duration-75"
                            style={{ width: `${cdPct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {mode !== 'pvp_local' && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto flex flex-col gap-1 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      simRef.current?.triggerPlayer1Action('mana_infusion');
                      const snap = simRef.current?.getHudSnapshot();
                      if (snap) setHud(snap);
                    }}
                    title={
                      isEn
                        ? 'Toggle Mana Blade Infusion (+32% Elemental Hit, -6 Mana/hit)'
                        : 'تفعيل/إيقاف شحن النصل بالمانا (+32% ضرر عنصري، -6 مانا/ضربة)'
                    }
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold flex items-center justify-between gap-1.5 whitespace-nowrap cursor-pointer ${
                      hud.manaInfusionActive
                        ? 'bg-[#0F2A3E] text-[#38BDF8] border-[#38BDF8]/70'
                        : 'bg-[#101829] text-[#94A3B8] border-white/15 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      <Flame className="w-3 h-3" />
                      {isEn ? 'Infuse' : 'شحن'}
                    </span>
                    <span className="font-mono-num opacity-80">
                      [{formatKeyCodeLabel(keyBindings.manaInfusion, language)}]
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={hud.transmuteCd > 0}
                    onClick={() => {
                      simRef.current?.triggerPlayer1Action('transmute');
                      const snap = simRef.current?.getHudSnapshot();
                      if (snap) setHud(snap);
                    }}
                    title={
                      isEn
                        ? 'Transmute Mana ↔ Stamina dynamically'
                        : 'تحويل متبادل بين المانا والستامينا فوراً'
                    }
                    className="px-2 py-0.5 rounded-md border border-[#C084FC]/45 bg-[#19112B] disabled:opacity-45 text-[#E9D5FF] text-[10px] font-bold flex items-center justify-between gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <span className="flex items-center gap-1">
                      <Zap className="w-3 h-3 text-[#C084FC]" />
                      {hud.transmuteCd > 0 ? `${hud.transmuteCd}s` : isEn ? 'Transmute' : 'تحويل'}
                    </span>
                    <span className="font-mono-num opacity-80">
                      [{formatKeyCodeLabel(keyBindings.energyTransmute, language)}]
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Center Zone: Notifications Feed & Active Combat States */}
            <div className="px-2.5 py-1.5 rounded-xl bg-[#070B14]/90 border border-white/10 flex flex-col justify-center gap-1 min-w-0">
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="flex items-center gap-1 font-bold text-[#E6B85C] shrink-0">
                  <Bell className="w-3 h-3" />
                  <span>{isEn ? 'Status & Alerts' : 'لوحة الإشعارات والحالات'}</span>
                </span>
                <div className="flex items-center gap-1 overflow-hidden">
                  {hud.mindOverclockSec > 0 && (
                    <span className="px-1.5 py-0.2 rounded bg-[#0E2B38] text-[#22D3EE] border border-[#22D3EE]/50 font-mono-num font-bold whitespace-nowrap">
                      {isEn ? 'Overclock' : 'تسريع'} {hud.mindOverclockSec}
                      {isEn ? 's' : 'ث'}
                    </span>
                  )}
                  {hud.staminaExhausted && (
                    <span className="px-1.5 py-0.2 rounded bg-[#2D1218] text-[#FCA5A5] border border-[#EF4444]/40 font-bold whitespace-nowrap">
                      {isEn ? 'Exhausted!' : 'إرهاق!'}
                    </span>
                  )}
                  {hud.sprintActive && !hud.staminaExhausted && (
                    <span className="px-1.5 py-0.2 rounded bg-[#0F2438] text-[#38BDF8] font-bold whitespace-nowrap">
                      {isEn ? 'Sprint' : 'ركض'}
                    </span>
                  )}
                  {hud.lockedTargetName && (
                    <span className="px-1.5 py-0.2 rounded bg-[#291F0C] text-[#FBBF24] font-bold truncate max-w-[90px]">
                      {isEn ? 'Lock' : 'تثبيت'}: {hud.lockedTargetName}
                    </span>
                  )}
                </div>
              </div>

              {hud.nearbyInteractable ? (
                <div className="text-[11px] font-bold text-[#FDE68A] truncate flex items-center gap-1.5">
                  <span className="px-1.5 py-0.2 rounded bg-[#E6B85C] text-[#0A0F1A] font-mono-num text-[10px] font-extrabold shrink-0">
                    [{formatKeyCodeLabel(keyBindings.interact, language)}]
                  </span>
                  <span className="truncate">{hud.nearbyInteractable.label}</span>
                </div>
              ) : (
                <div className="text-[11px] text-[#CBD5E1] truncate">
                  {koAnnouncement ||
                    hud.bannerText ||
                    recentNotices[0] ||
                    (hud.activeMission
                      ? `${isEn ? 'Mission' : 'المهمة'}: ${hud.activeMission.title} (${hud.activeMission.progress}/${hud.activeMission.target})`
                      : isEn
                        ? `Combat Ready — Press ${formatKeyCodeLabel(keyBindings.quickSwap, language)} to swap skills or ${formatKeyCodeLabel(keyBindings.swapDeck, language)} to switch deck`
                        : 'جاهز للمواجهة — اضغط B لتبديل المهارات أو N لتغيير الطقم')}
                </div>
              )}
            </div>

            {/* End Zone: Available Potions & Gadgets Readout */}
            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#0D1A16] border border-[#10B981]/30 text-[11px]">
                <Heart className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span className="text-[#A7F3D0] font-semibold hidden xl:inline">{isEn ? 'Heal' : 'شفاء'}</span>
                <span className="font-mono-num font-bold text-[#10B981]">×{hud.consumables.elixir_heal}</span>
                <span className="font-mono-num text-[9px] text-[#64748B]">[{formatKeyCodeLabel(keyBindings.potion1, language)}]</span>
              </div>

              <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#0D1924] border border-[#38BDF8]/30 text-[11px]">
                <Sparkles className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                <span className="text-[#BAE6FD] font-semibold hidden xl:inline">{isEn ? 'Mana' : 'مانا'}</span>
                <span className="font-mono-num font-bold text-[#38BDF8]">×{hud.consumables.scroll_energy}</span>
                <span className="font-mono-num text-[9px] text-[#64748B]">[{formatKeyCodeLabel(keyBindings.potion2, language)}]</span>
              </div>

              <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#21180D] border border-[#E6B85C]/30 text-[11px]">
                <Flame className="w-3.5 h-3.5 text-[#E6B85C] shrink-0" />
                <span className="text-[#FDE68A] font-semibold hidden xl:inline">{isEn ? 'Fury' : 'غضب'}</span>
                <span className="font-mono-num font-bold text-[#E6B85C]">×{hud.consumables.tonic_fury}</span>
                <span className="font-mono-num text-[9px] text-[#64748B]">[{formatKeyCodeLabel(keyBindings.potion3, language)}]</span>
              </div>

              <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#19132B] border border-[#A78BFA]/30 text-[11px]">
                <Zap className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
                <span className="font-mono-num font-bold text-[#C4B5FD]">×{gadgetCount}</span>
                <span className="font-mono-num text-[9px] text-[#64748B]">[{formatKeyCodeLabel(keyBindings.potion4, language)}]</span>
              </div>

              {(hud.consumables.loot_elixir || 0) > 0 && (
                <div
                  title={trEntity(language, 'loot_elixir', CONSUMABLES.loot_elixir.name)}
                  className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#23200D] border border-[#FDE047]/35 text-[11px]"
                >
                  <Coins className="w-3.5 h-3.5 text-[#FDE047] shrink-0" />
                  <span className="font-mono-num font-bold text-[#FDE047]">×{hud.consumables.loot_elixir}</span>
                </div>
              )}

              {(hud.consumables.soul_elixir || 0) > 0 && (
                <button
                  type="button"
                  onClick={() => simRef.current?.triggerConsumable('soul_elixir')}
                  title={trEntity(language, 'soul_elixir', CONSUMABLES.soul_elixir.name)}
                  className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#1C1030] hover:bg-[#291745] border border-[#C084FC]/45 text-[11px] cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C084FC] shrink-0" />
                  <span className="font-mono-num font-bold text-[#E9D5FF]">×{hud.consumables.soul_elixir}</span>
                </button>
              )}

              {(hud.consumables.phoenix_soul_crystal || 0) > 0 && (
                <button
                  type="button"
                  onClick={() => simRef.current?.triggerConsumable('phoenix_soul_crystal')}
                  title={trEntity(language, 'phoenix_soul_crystal', CONSUMABLES.phoenix_soul_crystal.name)}
                  className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#2B120C] hover:bg-[#411B11] border border-[#FB923C]/50 text-[11px] cursor-pointer transition-colors"
                >
                  <Flame className="w-3.5 h-3.5 text-[#FB923C] shrink-0" />
                  <span className="font-mono-num font-bold text-[#FED7AA]">×{hud.consumables.phoenix_soul_crystal}</span>
                </button>
              )}
            </div>
          </div>

          {/* V0.008 Desktop Passive Stance Indicator + Mental Toggles Strip */}
          {mode !== 'pvp_local' && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onContextMenu={(e) => {
                e.preventDefault();
                simRef.current?.switchMovementStance();
              }}
              className="pointer-events-auto w-full max-w-6xl bg-[#090E1A]/88 border border-[#38BDF8]/25 rounded-xl px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px]"
            >
              <div className="flex items-center gap-1.5 text-[#CBD5E1]">
                {(() => {
                  const activeStance = hud.martialSlots[hud.activeStanceIndex] || hud.martialSlots[0];
                  return (
                    <button
                      type="button"
                      onClick={openQuickSwap}
                      title={
                        isEn
                          ? 'Press [5], Right-Click, or open Quick Swap [B] to switch Stance (reshapes Attack, Heavy & Movement)'
                          : 'اضغط [5] أو الزر الأيمن أو افتح التبديل [B] لتغيير وضعية القتال (يغيّر الهجوم وضربة الوضعية والحركة)'
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#0D1322] hover:bg-[#142038] border border-[#E6B85C]/30 text-[#FDE68A] font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <span className="font-mono-num text-[#94A3B8]">
                        [{formatKeyCodeLabel(keyBindings.martialNode0, language)}]
                      </span>
                      <Move className="w-3.5 h-3.5 text-[#E6B85C]" />
                      <span>
                        {isEn
                          ? `Stance ${hud.activeStanceIndex + 1}/3`
                          : `وضعية ${hud.activeStanceIndex + 1}/3`}
                      </span>
                      {activeStance && (
                        <span className="text-[#F8FAFC]">
                          · {isEn ? activeStance.nameEn : activeStance.nameAr}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        {[0, 1, 2].map((idx) => (
                          <span
                            key={idx}
                            className={`w-1.5 h-1.5 rounded-full ${
                              idx === hud.activeStanceIndex ? 'bg-[#E6B85C]' : 'bg-white/25'
                            }`}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })()}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => simRef.current?.toggleManaBreathing()}
                  className={`px-2.5 py-1 rounded-lg border font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    hud.manaBreathingActive
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : hud.canManaBreathing
                      ? 'bg-[#0F172A] border-white/15 text-[#CBD5E1]'
                      : 'bg-[#090D16] border-white/10 text-[#64748B]'
                  }`}
                >
                  <Wind className="w-3 h-3" />
                  <span>{isEn ? 'Mana Breath 10x' : 'تنفس المانا 10x'}</span>
                  <span className="font-mono-num opacity-75">
                    [{formatKeyCodeLabel(keyBindings.manaBreathing, language)}]
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => simRef.current?.toggleEyeOfTruth()}
                  className={`px-2.5 py-1 rounded-lg border font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    hud.eyeOfTruthActive
                      ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                      : hud.canEyeOfTruth
                      ? 'bg-[#0F172A] border-white/15 text-[#CBD5E1]'
                      : 'bg-[#090D16] border-white/10 text-[#64748B]'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  <span>{isEn ? 'Eye of Truth' : 'عين الحقيقة'}</span>
                  <span className="font-mono-num opacity-75">
                    [{formatKeyCodeLabel(keyBindings.eyeOfTruth, language)}]
                  </span>
                </button>

                <div className="flex items-center rounded-lg border border-rose-500/45 bg-[#1B0D14] overflow-hidden">
                  <select
                    value={forbiddenMode}
                    onChange={(e) => setForbiddenMode(e.target.value as ForbiddenConversionMode)}
                    className="bg-transparent px-1.5 py-1 text-[10px] font-bold text-rose-200 focus:outline-none cursor-pointer"
                  >
                    <option value="blood_to_mana" className="bg-[#0B101D]">
                      {isEn ? 'Blood→Mana' : 'دم⇄مانا'}
                    </option>
                    <option value="blood_to_stamina" className="bg-[#0B101D]">
                      {isEn ? 'Blood→Stam' : 'دم⇄تحمل'}
                    </option>
                    <option value="mana_to_stamina" className="bg-[#0B101D]">
                      {isEn ? 'Mana→Stam' : 'مانا⇄تحمل'}
                    </option>
                    <option value="soul_to_full_restore" className="bg-[#0B101D]">
                      {isEn ? '1 Soul→Full' : '1 روح⇄استعادة'}
                    </option>
                  </select>
                  <button
                    type="button"
                    onClick={() => simRef.current?.triggerForbiddenConversion(forbiddenMode)}
                    className="px-2 py-1 bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 font-bold border-s border-rose-500/35 cursor-pointer whitespace-nowrap"
                  >
                    {isEn ? 'Convert' : 'تحويل محرم'} [{formatKeyCodeLabel(keyBindings.forbiddenConvert, language)}]
                  </button>
                </div>
              </div>
            </div>
          )}

          {hudConfig.widgets.controlsHint && adaptive.showDesktopShortcutLine && (
            <p className="text-[11px] text-[#94A3B8] bg-[#0B101D]/88 px-3 py-0.5 rounded border border-white/5">
              {formatKeyCodeLabel(keyBindings.moveForward, language)}/{formatKeyCodeLabel(keyBindings.moveBackward, language)}/{formatKeyCodeLabel(keyBindings.moveLeft, language)}/{formatKeyCodeLabel(keyBindings.moveRight, language)}{' '}
              {isEn ? 'Move' : 'حركة'} · {formatKeyCodeLabel(keyBindings.jump, language)}{' '}
              {isEn ? 'Jump' : 'قفز'} · {formatKeyCodeLabel(keyBindings.lockOn, language)}{' '}
              {isEn ? 'Lock-On' : 'تثبيت'} · {formatKeyCodeLabel(keyBindings.swapDeck, language)}{' '}
              {isEn ? 'Cycle Decks' : 'تبديل الأطقم'} · {formatKeyCodeLabel(keyBindings.quickSwap, language)}{' '}
              {isEn ? 'Swap & Stances' : 'التبديل والوضعيات'} · {formatKeyCodeLabel(keyBindings.manaInfusion, language)}{' '}
              {isEn ? 'Mana Blade' : 'شحن النصل'} · {formatKeyCodeLabel(keyBindings.martialNode0, language)}{' '}
              {isEn ? 'Stance' : 'وضعية'}
            </p>
          )}
        </div>
      )}

      {/* Overworld Fog-of-War Continent Map Modal [M] */}
      {showWorldMap && hud.isOverworld && !matchResult && (
        <WorldMapModal
          open
          onClose={() => setShowWorldMap(false)}
          profile={profile}
          language={language}
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          currentChunkKey={hud.currentChunkKey}
          cartographyActive={hud.cartographyActive}
          inCombat
          worldTimeHour={hud.worldTimeHour}
          onToggleCartography={(next) => {
            const target = next ?? !hud.cartographyActive;
            simRef.current?.setCartographyActive(target);
          }}
          onTeleportWaystone={(x, z, label) => {
            simRef.current?.teleportPlayer(x, z, label);
            setShowWorldMap(false);
          }}
          onPayGatekeeperToll={onPayGatekeeperToll}
          onTargetedScrollTeleport={(x, z, label) =>
            simRef.current?.teleportWithTargetedScroll(x, z, label) ?? false
          }
          onAddMapPin={(pin) => onAddMapPin?.(pin)}
          onUpdateMapPin={(id, patch) => onUpdateMapPin?.(id, patch)}
          onDeleteMapPin={(id) => onDeleteMapPin?.(id)}
        />
      )}

      {/* Mobile & HUD Quick Instant Teleport & Scrolls Drawer */}
      {showTeleportDrawer && hud.isOverworld && !matchResult && (() => {
        const randQty = hud.consumables.scroll_tp_random || 0;
        const targQty = hud.consumables.scroll_tp_targeted || 0;
        const unlockedWaystones = (OVERWORLD_MAP.worldWaystones || []).filter(
          (ws) => ws.regionId === 'haven_village' || profile.discoveredRegions.includes(ws.regionId)
        );
        const unlockedPortsAndCapitals = ATLAS_CITIES.filter(
          (c) =>
            (c.tier === 'capital' || c.isPort || c.id === 'haven_sanctuary') &&
            (c.id === 'haven_sanctuary' || profile.discoveredRegions.includes(c.regionId))
        );
        return (
          <div
            dir={isEn ? 'ltr' : 'rtl'}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowTeleportDrawer(false);
            }}
            className="absolute inset-0 z-40 bg-[#050812]/88 backdrop-blur-sm flex flex-col p-2.5 sm:p-5 overflow-y-auto overscroll-contain"
          >
            <div className="m-auto w-full max-w-3xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#E6B85C]/45 bg-[#080F1D] overflow-hidden shadow-2xl">
              <div className="landscape-modal-header px-4 py-3 border-b border-white/10 bg-[#0C1426] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Compass className="w-5 h-5 text-[#E6B85C] shrink-0" />
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-black text-[#F8FAFC] truncate">
                      {isEn ? 'Instant Teleport & Spatial Scrolls' : 'الانتقال الآني ولفائف التنقل'}
                    </h3>
                    <p className="landscape-modal-subtitle text-[11px] text-[#94A3B8] truncate font-mono-num">
                      {isEn ? 'Gold:' : 'الذهب:'} {profile.gold}G ·{' '}
                      {isEn ? `Random: ×${randQty} · Targeted: ×${targQty}` : `عشوائية: ×${randQty} · محدّدة: ×${targQty}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTeleportDrawer(false)}
                  className="p-2 rounded-lg bg-[#16223A] hover:bg-[#243658] text-[#CBD5E1] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {teleportDrawerNotice && (
                <div
                  className={`px-4 py-2 text-xs font-bold border-b shrink-0 ${
                    teleportDrawerNotice.kind === 'warn'
                      ? 'bg-[#2A1318] border-rose-500/40 text-rose-200'
                      : 'bg-[#0D2821] border-emerald-500/40 text-emerald-200'
                  }`}
                >
                  {teleportDrawerNotice.text}
                </div>
              )}

              <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3.5">
                {/* 0. Dimension Realm Portal (Peaceful Exploration Code — Isolated from PvP Rooms) */}
                {onChangeDimensionCode && (
                  <div className="p-3 rounded-xl bg-[#0A1629] border border-[#38BDF8]/40 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-black text-[#7DD3FC] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                          <span>
                            {isEn
                              ? 'Open-World Dimension Code (Peaceful Shared Realm)'
                              : 'كود بُعد الاستكشاف (عالم مشترك سلمي بعيداً عن غرف القتال)'}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-[#94A3B8] mt-0.5">
                          {isEn
                            ? `Active: ${activeDimension || sanitizeDimensionCode(dimensionCode)} · ${(dimensionExplorers?.length || 0) + 1} explorer(s) in this realm`
                            : `البُعد النشط: ${activeDimension || sanitizeDimensionCode(dimensionCode)} · ${(dimensionExplorers?.length || 0) + 1} مستكشف حالياً في هذا البُعد`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyTextSafe(activeDimension || sanitizeDimensionCode(dimensionCode));
                          if (ok) {
                            setDimCodeCopied(true);
                            window.setTimeout(() => setDimCodeCopied(false), 1600);
                          }
                        }}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#132540] hover:bg-[#1B3459] border border-[#38BDF8]/35 text-[11px] font-bold text-[#E0F2FE] flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {dimCodeCopied ? <Check className="w-3 h-3 text-[#34D399]" /> : <Copy className="w-3 h-3 text-[#38BDF8]" />}
                        <span>{dimCodeCopied ? (isEn ? 'Copied' : 'نُسخ') : (isEn ? 'Copy Code' : 'نسخ الكود')}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={20}
                        value={dimensionDraft}
                        onChange={(e) => setDimensionDraft(e.target.value.toUpperCase())}
                        placeholder="ETHERIA-PRIME"
                        className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#060C18] border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-[#38BDF8]"
                      />
                      <button
                        type="button"
                        onClick={() => setDimensionDraft(generateRandomDimensionCode())}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/14 border border-white/15 text-[11px] font-bold text-[#CBD5E1] whitespace-nowrap cursor-pointer shrink-0"
                      >
                        {isEn ? 'Random' : 'عشوائي'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await onChangeDimensionCode(dimensionDraft);
                          setTeleportDrawerNotice({
                            text: dimensionError || res.message,
                            kind: dimensionError ? 'warn' : 'ok',
                          });
                        }}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#06101E] text-xs font-black whitespace-nowrap cursor-pointer shrink-0"
                      >
                        {isEn ? 'Switch Dimension' : 'دخول البُعد'}
                      </button>
                    </div>
                  </div>
                )}

                {/* 1. Scrolls Tier Comparison & Instant Activation */}
                <div className="grid grid-cols-1 sm:grid-cols-2 landscape-grid-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#101829] border border-[#C084FC]/35 space-y-2 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[#E9D5FF]">
                          {isEn ? 'Random Warp Scroll' : 'لفافة انتقال عشوائي'}
                        </span>
                        <span className="font-mono-num text-xs font-bold text-[#C084FC]">×{randQty}</span>
                      </div>
                      <p className="text-[10.5px] text-[#94A3B8] leading-relaxed">
                        {isEn
                          ? 'Cheap wild escape (45G). Costs 18 Mana, warps 450–2200m onto dry land, 1.2s spatial dizziness.'
                          : 'هروب رخيص (45 ذهب). يستهلك 18 مانا، ينقلك عشوائياً ليابسة (450–2200م) مع دوار 1.2ث.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={randQty <= 0}
                      onClick={() => {
                        const ok = simRef.current?.triggerConsumable('scroll_tp_random');
                        if (ok) {
                          setShowTeleportDrawer(false);
                        } else {
                          setTeleportDrawerNotice({
                            text: isEn ? 'Need 1 Scroll & 18 Mana!' : 'تحتاج إلى لفافة و18 مانا!',
                            kind: 'warn',
                          });
                        }
                      }}
                      className="w-full py-1.5 rounded-lg bg-[#2A1944] hover:bg-[#3A225C] disabled:opacity-40 border border-[#C084FC]/50 text-[#F3E8FF] text-xs font-bold cursor-pointer"
                    >
                      {isEn ? 'Activate Random Warp' : 'تفعيل الانتقال العشوائي'}
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-[#17130A] border border-[#E6B85C]/50 space-y-2 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[#FEF3C7]">
                          {isEn ? 'Imperial Targeted Scroll' : 'لفافة انتقال محدّد إمبراطورية'}
                        </span>
                        <span className="font-mono-num text-xs font-bold text-[#E6B85C]">×{targQty}</span>
                      </div>
                      <p className="text-[10.5px] text-[#CBD5E1] leading-relaxed">
                        {isEn
                          ? 'High-tier precision warp (480G). 0 Stagger, waives Gatekeeper tolls, grants 3s Shield & +20% Mana!'
                          : 'لفافة فاخرة (480 ذهب). بلا دوار، تتجاوز رسوم الحراس، وتمنحك درع 3ث و+20% مانا!'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={targQty <= 0}
                      onClick={() => {
                        const ok = simRef.current?.teleportWithTargetedScroll(
                          0,
                          14,
                          isEn ? 'Haven Sanctuary' : 'قرية الملاذ الآمن'
                        );
                        if (ok) setShowTeleportDrawer(false);
                      }}
                      className="w-full py-1.5 rounded-lg bg-gradient-to-r from-[#E6B85C] to-[#F5D076] disabled:opacity-40 text-[#0A0F1A] text-xs font-extrabold cursor-pointer"
                    >
                      {isEn ? 'Precision Return to Haven' : 'عودة دقيقة فورية للملاذ الآمن'}
                    </button>
                  </div>
                </div>

                {/* 2. Guarded Waystones & Ports */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#F1F5F9]">
                    <span className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-[#E6B85C]" />
                      <span>{isEn ? 'Guarded Waystones & Royal Ports' : 'بوابات الأحجار والموانئ المحروسة'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowTeleportDrawer(false);
                        setShowWorldMap(true);
                      }}
                      className="text-[11px] text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      {isEn ? 'Open Continent Map' : 'فتح خريطة القارة'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 landscape-grid-2 gap-1.5">
                    {unlockedWaystones.map((ws) => {
                      const isFree = ws.id === GATEKEEPER_FREE_WAYSTONE_ID;
                      const toll = isFree ? 0 : computeGatekeeperTollGold(hud.playerX, hud.playerZ, ws.x, ws.z, 'waystone');
                      const wsLabel = trEntity(language, ws.id, ws.name);
                      return (
                        <div
                          key={`mob_ws_${ws.id}`}
                          className="p-2 rounded-xl bg-[#0D1526] border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#F8FAFC] truncate">{wsLabel}</div>
                            <div className="text-[10px] font-mono-num text-[#94A3B8]">
                              {isFree ? (isEn ? 'Free Sanctuary Gate' : 'بوابة مجانية') : `${toll}G ${isEn ? 'Toll' : 'رسوم حارس'}`}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (!isFree && toll > 0 && onPayGatekeeperToll) {
                                  const res = onPayGatekeeperToll(toll, wsLabel);
                                  if (!res.ok) {
                                    setTeleportDrawerNotice({ text: res.message, kind: 'warn' });
                                    return;
                                  }
                                }
                                simRef.current?.teleportPlayer(ws.x, ws.z, wsLabel);
                                setShowTeleportDrawer(false);
                              }}
                              className="px-2 py-1 rounded bg-[#162542] hover:bg-[#223863] text-[#F1F5F9] text-[10px] font-bold cursor-pointer"
                            >
                              {isFree ? (isEn ? 'Go' : 'انتقال') : `${toll}G`}
                            </button>
                            {!isFree && targQty > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (simRef.current?.teleportWithTargetedScroll(ws.x, ws.z, wsLabel)) {
                                    setShowTeleportDrawer(false);
                                  }
                                }}
                                title={isEn ? 'Use Targeted Scroll (0G Toll)' : 'استخدام اللفافة المحدّدة (مجاناً)'}
                                className="px-2 py-1 rounded bg-[#E6B85C] text-[#0A0F1A] text-[10px] font-extrabold cursor-pointer"
                              >
                                {isEn ? 'Scroll' : 'لفافة'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {unlockedPortsAndCapitals.slice(0, 6).map((city) => {
                      if (city.id === 'haven_sanctuary') return null;
                      const toll = computeGatekeeperTollGold(
                        hud.playerX,
                        hud.playerZ,
                        city.x,
                        city.z,
                        city.tier === 'capital' ? 'capital' : 'port'
                      );
                      const cityName = isEn ? city.nameEn : city.nameAr;
                      return (
                        <div
                          key={`mob_city_${city.id}`}
                          className="p-2 rounded-xl bg-[#0D1526] border border-[#E6B85C]/25 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#FEF3C7] truncate">{cityName}</div>
                            <div className="text-[10px] font-mono-num text-[#94A3B8]">
                              {city.isPort ? (isEn ? 'Port' : 'ميناء') : isEn ? 'Capital' : 'عاصمة'} · {toll}G
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (onPayGatekeeperToll) {
                                  const res = onPayGatekeeperToll(toll, cityName);
                                  if (!res.ok) {
                                    setTeleportDrawerNotice({ text: res.message, kind: 'warn' });
                                    return;
                                  }
                                }
                                simRef.current?.teleportPlayer(city.x, city.z, cityName);
                                setShowTeleportDrawer(false);
                              }}
                              className="px-2 py-1 rounded bg-[#162542] hover:bg-[#223863] text-[#F1F5F9] text-[10px] font-bold cursor-pointer"
                            >
                              {toll}G
                            </button>
                            {targQty > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (simRef.current?.teleportWithTargetedScroll(city.x, city.z, cityName)) {
                                    setShowTeleportDrawer(false);
                                  }
                                }}
                                className="px-2 py-1 rounded bg-[#E6B85C] text-[#0A0F1A] text-[10px] font-extrabold cursor-pointer"
                              >
                                {isEn ? 'Scroll' : 'لفافة'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Dual Storage Modal: Physical Bag (0 Mana) vs Spatial Storage Skill */}
      {showStorageModal && !matchResult && onTransferStorageItem && (
        <StorageAndBagModal
          open
          onClose={() => setShowStorageModal(false)}
          profile={profile}
          language={language}
          inCombat
          inSafeCity={Boolean(hud.inSafeCity)}
          onTransferItem={onTransferStorageItem}
          onUpgradeSpatial={hud.inSafeCity ? onUpgradeSpatialStorage : undefined}
          onRequestSpatialOpenInCombat={() =>
            simRef.current?.consumeSpatialMana(12, isEn ? 'Open Spatial Rift' : 'فتح المخزن الفراغي') ?? false
          }
          onRequestSpatialTransferInCombat={() =>
            simRef.current?.consumeSpatialMana(4, isEn ? 'Spatial Item Transfer' : 'نقل غرض فراغي') ?? false
          }
        />
      )}

      {/* Enterable Safe City Building Interior Modal */}
      {activeBuildingId && !matchResult && (
        <BuildingInteriorModal
          building={WORLD_BUILDINGS.find((b) => b.id === activeBuildingId) || null}
          profile={profile}
          language={language}
          onClose={() => setActiveBuildingId(null)}
          onRestAtInn={onRestAtInn}
          onPlayerFullRestore={() => simRef.current?.restorePlayerFull()}
          onBuyDungeonSeal={onBuyDungeonSeal}
          onUnlockCompanion={onUnlockCompanion}
          onSelectCompanionArchetype={onSelectCompanionArchetype}
          onUpgradeCompanionBond={onUpgradeCompanionBond}
          onSetCompanionOrder={onSetCompanionOrder}
          onAcceptNpcJob={onAcceptNpcJob}
          onCompleteNpcJob={onCompleteNpcJob}
          onSellAllResources={onSellAllResources}
          onUpgradeWeapon={onUpgradeWeapon}
          onCraftRecipe={onCraftRecipe}
          onBuyOrEquipPhysicalBag={onBuyOrEquipPhysicalBag}
          onBuyConsumable={onBuyConsumable}
          onOpenStorage={() => setShowStorageModal(true)}
          onUpgradeSpatialStorage={onUpgradeSpatialStorage}
        />
      )}

      {/* Physical 3D World Temple Blessing Altar Modal */}
      {activeTempleId && !matchResult && (() => {
        const temple = WORLD_TEMPLES.find((t) => t.id === activeTempleId);
        if (!temple) return null;
        const status = checkTempleQualification(
          temple,
          profile.level,
          profile.avatar.stats,
          profile.claimedTemples,
          language
        );
        const bonusText = Object.entries(temple.rewardStatBonus)
          .map(([k, v]) => `+${v} ${k.toUpperCase()}`)
          .join(' · ');
        return (
          <div
            dir={isEn ? 'ltr' : 'rtl'}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-0 z-35 bg-[#060A14]/94 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          >
            <div className="w-full max-w-lg isekai-panel rounded-2xl border border-[#E6B85C]/45 overflow-hidden shadow-2xl">
              <div className="p-4 sm:px-6 border-b border-white/10 bg-[#0A1120] flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: temple.accentColor }}>
                    <Sparkles className="w-4 h-4" />
                    <span>{isEn ? 'Sacred Trial Temple' : 'معبد الاختبار والبركة'}</span>
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#F8FAFC] mt-0.5">
                    {isEn ? temple.nameEn : temple.nameAr}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTempleId(null)}
                  className="p-2 rounded-lg bg-[#16223A] hover:bg-[#223254] text-[#F1F5F9] cursor-pointer"
                  aria-label={isEn ? 'Close' : 'إغلاق'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 sm:p-6 space-y-4">
                <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                  {isEn ? temple.loreEn : temple.loreAr}
                </p>

                <div className="p-3.5 rounded-xl bg-[#0B1222] border border-white/10 space-y-1.5 text-xs">
                  <div className="font-bold text-[#E6B85C]">
                    {isEn ? 'Blessing Reward:' : 'مكافأة البركة (مرة واحدة):'}
                  </div>
                  <div className="font-mono-num font-bold text-[#34D399]">
                    {bonusText} · +{temple.rewardGold}G · +{temple.rewardMarks}M ·{' '}
                    {isEn ? temple.rewardTitleEn : temple.rewardTitleAr}
                  </div>
                </div>

                {!status.alreadyClaimed && status.missing.length > 0 && (
                  <div className="p-3 rounded-xl bg-[#2A1419] border border-[#EF4444]/40 text-xs font-bold text-[#FCA5A5]">
                    {isEn ? 'Missing Requirements:' : 'الشروط الناقصة لنيل البركة:'}{' '}
                    {status.missing.join(' · ')}
                  </div>
                )}

                {templeModalNotice && (
                  <div className="p-3 rounded-xl bg-[#0F2438] border border-[#38BDF8]/40 text-xs font-bold text-[#7DD3FC]">
                    {templeModalNotice}
                  </div>
                )}

                <button
                  type="button"
                  disabled={!status.qualified || status.alreadyClaimed || !onClaimTempleBlessing}
                  onClick={() => {
                    if (!onClaimTempleBlessing) return;
                    const res = onClaimTempleBlessing(temple.id);
                    setTempleModalNotice(res.message);
                    if (res.ok) {
                      simRef.current?.restorePlayerFull();
                    }
                  }}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-black cursor-pointer ${
                    status.alreadyClaimed
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 cursor-default'
                      : status.qualified
                      ? 'system-btn-primary'
                      : 'bg-white/5 text-[#64748B] cursor-not-allowed'
                  }`}
                >
                  {status.alreadyClaimed
                    ? isEn ? 'Temple Blessing Already Claimed' : 'نلت بركة هذا المعبد بالفعل'
                    : status.qualified
                    ? isEn ? 'Claim Temple Blessing & Restore Full Vitality' : 'نيل بركة المعبد وتجديد الحيوية الكاملة'
                    : isEn ? 'Prove Attributes Before Returning' : 'طوّر سماتك أولاً ثم عُد للمعبد'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Peaceful NPC Work & Economy Modal */}
      {activeNpcDef && !matchResult && (() => {
        const npcDisplayName = trEntity(language, activeNpcDef.id, activeNpcDef.name);
        const npcTitle = trTitleLabel(language, activeNpcDef.title);
        const npcService = trNpcService(language, activeNpcDef.id, activeNpcDef.serviceLabel);
        const npcLine = trNpcLine(language, activeNpcDef.id, activeNpcDef.lines[0]);
        return (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-30 bg-[#070B14]/92 flex flex-col p-2 sm:p-6 overflow-y-auto overscroll-contain"
        >
          <div className="m-auto w-full max-w-2xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl overflow-hidden">
            <div className="landscape-modal-header flex items-start justify-between gap-3 border-b border-white/10 p-3.5 sm:px-6 sm:pt-5 sm:pb-3 shrink-0">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: activeNpcDef.accentColor }}>
                  <Briefcase className="w-4 h-4" />
                  <span>{npcTitle}</span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#F8FAFC] mt-0.5">
                  {npcDisplayName}
                </h2>
                <p className="landscape-modal-subtitle text-xs text-[#10B981] mt-1">
                  {isEn
                    ? `Restored 25% HP and full Mana via ${npcDisplayName} (${npcService})`
                    : `تم شفاء 25% من صحتك واستعادة طاقتك الكاملة عبر ${npcDisplayName} (${npcService})`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveNpcId(null)}
                className="p-2 rounded-lg bg-[#16223A] hover:bg-[#223254] text-[#F1F5F9] cursor-pointer shrink-0"
                aria-label={isEn ? 'Close Window' : 'إغلاق النافذة'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-6 space-y-4 sm:space-y-5">
            <div className="p-3.5 rounded-xl bg-[#0C1322] border border-white/10 text-xs sm:text-sm text-[#E2E8F0] leading-relaxed">
              {isEn ? `"${npcLine}"` : `«${npcLine}»`}
            </div>

            {npcNotice && (
              <div className="px-3.5 py-2 text-xs text-[#FDE68A] bg-[#1B1914] border border-[#E6B85C]/45 rounded-lg">
                {npcNotice}
              </div>
            )}

            {/* NPC Contracts or Local Civic Service */}
            {activeNpcJobs.length > 0 ? (
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#E6B85C]">
                  {isEn ? `Available Guild Contracts from ${npcDisplayName}` : `عقود العمل المتاحة لدى ${npcDisplayName}`}
                </h3>
                {activeNpcJobs.map((job) => {
                  const state = profile.activeNpcJobs[job.id];
                  const isAccepted = Boolean(state);
                  const isCompleted = Boolean(state?.completed);
                  const progress = state?.progress || 0;
                  const canComplete = isAccepted && !isCompleted && progress >= job.target;
                  return (
                    <div
                      key={job.id}
                      className="p-4 rounded-xl bg-[#101829] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="font-display text-sm font-bold text-[#F1F5F9]">
                          {trEntity(language, job.id, job.title)}
                        </div>
                        <p className="text-xs text-[#94A3B8]">{trDesc(language, job.id, job.description)}</p>
                        <div className="text-xs font-mono-num text-[#CBD5E1]">
                          {isEn ? 'Progress' : 'التقدم'}: <strong className="text-[#38BDF8]">{progress}/{job.target}</strong> ·{' '}
                          {isEn ? 'Reward' : 'المكافأة'}: +{job.rewardGold} {isEn ? 'Gold' : 'ذهب'} · +{job.rewardGems}{' '}
                          {isEn ? 'Gems' : 'جوهرة'} · +{job.rewardGuildMarks} {isEn ? 'Guild Marks' : 'وسام نقابة'}
                        </div>
                      </div>
                      <div className="shrink-0">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#10B981] bg-[#132924] rounded-lg">
                            <CheckCircle2 className="w-3.5 h-3.5" /> {isEn ? 'Completed' : 'مكتمل'}
                          </span>
                        ) : canComplete ? (
                          <button
                            type="button"
                            onClick={() => {
                              const res = onCompleteNpcJob?.(job.id);
                              if (res) showNpcToast(res.message);
                            }}
                            className="px-4 py-2 text-xs font-bold text-[#0A0F1A] bg-[#E6B85C] hover:bg-[#F5D076] rounded-lg cursor-pointer"
                          >
                            {isEn ? 'Claim Reward' : 'تسليم العقد والمكافأة'}
                          </button>
                        ) : isAccepted ? (
                          <span className="px-3 py-1.5 text-xs font-semibold text-[#38BDF8] bg-[#102036] rounded-lg inline-block">
                            {isEn ? 'Active Contract' : 'عقد نشط'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const res = onAcceptNpcJob?.(job.id);
                              if (res) showNpcToast(res.message);
                            }}
                            className="px-4 py-2 text-xs font-bold text-[#F1F5F9] bg-[#182640] hover:bg-[#23375C] border border-[#E6B85C]/30 rounded-lg cursor-pointer"
                          >
                            {isEn ? 'Accept Contract' : 'قبول العقد'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#101829] border border-white/10 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#E6B85C]">
                    {isEn ? 'Regional City Watch & Guidance' : 'معلومات الحامية والمدينة المحلية'}
                  </h3>
                  {activeNpcDef.rankGrade && (
                    <span className="px-2 py-0.5 rounded bg-[#0A0F1A] border border-[#E6B85C]/30 font-mono-num text-[11px] font-bold text-[#E6B85C]">
                      {isEn ? `Rank ${activeNpcDef.rankGrade}` : `الرتبة ${activeNpcDef.rankGrade}`}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  {isEn
                    ? `${npcDisplayName} patrols this city quarter, shares regional rumors, and restores your vitality. You can also trade your gathered herbs, ores, and crystals with the regional guild below.`
                    : `يمنحك ${npcDisplayName} بركة الشفاء الفورية وأخبار هذا الإقليم والحصن. كما يمكنك مقايضة الأعشاب والمعادن والبلورات التي جمعتها مقابل شارات النقابة في الأسفل مباشرة.`}
                </p>
              </div>
            )}

            {/* Resource Trade & Guild Marks Exchange */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-[#0D1422] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#F1F5F9]">
                    {isEn ? 'Sell Gathered Resources' : 'بيع مواردك للنقابة'}
                  </span>
                  <span className="font-mono-num text-[#10B981]">
                    {isEn ? 'Marks' : 'شاراتك'}: {profile.guildMarks}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono-num text-center">
                  <button
                    type="button"
                    disabled={profile.gatheredResources.herb <= 0}
                    onClick={() => {
                      const res = onSellSingleResource?.('herb');
                      if (res) showNpcToast(res.message);
                    }}
                    className="p-2 rounded bg-[#142034] disabled:opacity-40 text-[#CBD5E1] hover:text-white cursor-pointer"
                  >
                    {isEn ? 'Herbs' : 'أعشاب'} ({profile.gatheredResources.herb})
                  </button>
                  <button
                    type="button"
                    disabled={profile.gatheredResources.ore <= 0}
                    onClick={() => {
                      const res = onSellSingleResource?.('ore');
                      if (res) showNpcToast(res.message);
                    }}
                    className="p-2 rounded bg-[#142034] disabled:opacity-40 text-[#CBD5E1] hover:text-white cursor-pointer"
                  >
                    {isEn ? 'Ore' : 'خام'} ({profile.gatheredResources.ore})
                  </button>
                  <button
                    type="button"
                    disabled={profile.gatheredResources.crystal <= 0}
                    onClick={() => {
                      const res = onSellSingleResource?.('crystal');
                      if (res) showNpcToast(res.message);
                    }}
                    className="p-2 rounded bg-[#142034] disabled:opacity-40 text-[#CBD5E1] hover:text-white cursor-pointer"
                  >
                    {isEn ? 'Crystal' : 'بلور'} ({profile.gatheredResources.crystal})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = onSellAllResources?.();
                    if (res) showNpcToast(res.message);
                  }}
                  className="w-full py-2 text-xs font-bold text-[#0A0F1A] bg-[#10B981] hover:bg-[#34D399] rounded-lg cursor-pointer"
                >
                  {isEn ? 'Sell All Resources for Marks' : 'بيع كل الموارد مقابل شارات'}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0D1422] border border-white/10 space-y-2">
                <div className="text-xs font-bold text-[#F1F5F9]">
                  {isEn ? 'Guild Marks Exchange' : 'استبدال شارات النقابة'}
                </div>
                <div className="grid grid-cols-1 gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const res = onExchangeGuildMarks?.('gold');
                      if (res) showNpcToast(res.message);
                    }}
                    className="py-1.5 px-3 rounded bg-[#16223A] hover:bg-[#203050] flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 text-[#E6B85C]">
                      <Coins className="w-3.5 h-3.5" /> +300 {isEn ? 'Gold' : 'ذهب'}
                    </span>
                    <span className="font-mono-num text-[#94A3B8]">20 {isEn ? 'Marks' : 'وسام'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onExchangeGuildMarks?.('gems');
                      if (res) showNpcToast(res.message);
                    }}
                    className="py-1.5 px-3 rounded bg-[#16223A] hover:bg-[#203050] flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 text-[#38BDF8]">
                      <Gem className="w-3.5 h-3.5" /> +12 {isEn ? 'Gems' : 'جوهرة'}
                    </span>
                    <span className="font-mono-num text-[#94A3B8]">30 {isEn ? 'Marks' : 'وسام'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onExchangeGuildMarks?.('mythic_chest');
                      if (res) showNpcToast(res.message);
                    }}
                    className="py-1.5 px-3 rounded bg-[#16223A] hover:bg-[#203050] flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 text-[#C084FC]">
                      <Gift className="w-3.5 h-3.5" /> {isEn ? 'Mythic Chest' : 'صندوق أسطوري'}
                    </span>
                    <span className="font-mono-num text-[#94A3B8]">85 {isEn ? 'Marks' : 'وسام'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* City Market & Bazaar Storefront (Scrolls & Provisions) */}
            {onBuyConsumable && (
              <div className="p-3.5 rounded-xl bg-[#0D1422] border border-[#E6B85C]/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-display font-bold text-[#FDE68A]">
                    {isEn ? 'City Market & Teleport Scrolls Bazaar' : 'سوق المدينة وبازار اللفائف والمؤن'}
                  </span>
                  <span className="font-mono-num font-bold text-[#E6B85C]">
                    {isEn ? 'Your Gold:' : 'ذهبك:'} {profile.gold}G
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                  {(
                    [
                      'scroll_tp_random',
                      'scroll_tp_targeted',
                      'elixir_heal',
                      'scroll_energy',
                      'treasure_compass',
                      'soul_elixir',
                      'phoenix_soul_crystal',
                    ] as ConsumableId[]
                  ).map((itemId) => {
                    const itemDef = CONSUMABLES[itemId];
                    if (!itemDef) return null;
                    const owned = profile.consumables[itemId] || 0;
                    const canAfford = profile.gold >= itemDef.costGold;
                    return (
                      <button
                        key={`bz_${itemId}`}
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          const res = onBuyConsumable(itemId, 1);
                          if (res) showNpcToast(res.message);
                        }}
                        className={`p-2.5 rounded-lg border text-start flex flex-col justify-between gap-1.5 transition-colors cursor-pointer ${
                          canAfford
                            ? 'bg-[#121C32] hover:bg-[#1B2B4B] border-white/15'
                            : 'bg-[#0A101D] border-white/5 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-bold text-[#F8FAFC] truncate">
                            {trEntity(language, itemDef.id, itemDef.name)}
                          </span>
                          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#080E1A] text-[#38BDF8] shrink-0">
                            ×{owned}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#94A3B8] line-clamp-2 leading-snug">
                          {trDesc(language, itemDef.id, itemDef.description)}
                        </p>
                        <div className="flex items-center justify-between text-[11px] font-mono-num font-bold pt-1 border-t border-white/10">
                          <span className="text-[#E6B85C]">{itemDef.costGold}G</span>
                          <span className={canAfford ? 'text-[#34D399]' : 'text-[#FCA5A5]'}>
                            {isEn ? 'Buy 1' : 'شراء 1'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* Live In-Game Chat Drawer */}
      {showChatDrawer && !matchResult && onSendChat && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-30 bg-[#070B14]/88 flex flex-col p-2.5 sm:p-5 overflow-y-auto overscroll-contain"
        >
          <SystemChatPanel
            language={language}
            playerName={profile.avatar.name}
            playerRating={profile.rating}
            connected={chatConnected}
            connectionMode={chatMode}
            activeRoom={onlineRoom}
            activeDimension={mode === 'world_explore' ? (activeDimension || sanitizeDimensionCode(dimensionCode)) : null}
            worldMessages={worldMessages}
            roomMessages={roomMessages}
            dimensionMessages={dimensionMessages}
            onSendChat={onSendChat}
            manaCostPerSend={WORLD_MANA_STAMINA_LAWS.whisperCrystalManaCost}
            currentMana={hud.mana}
            inSafeCity={Boolean(hud.inSafeCity)}
            onBeforeSend={() =>
              simRef.current?.consumeManaForWhisperCrystal(WORLD_MANA_STAMINA_LAWS.whisperCrystalManaCost) ?? true
            }
            compact
            onClose={() => setShowChatDrawer(false)}
          />
        </div>
      )}

      {/* Live In-Combat Touch Layout Drag-to-Arrange Editor */}
      {isEditingTouchLayout && !matchResult && (() => {
        const swapSides = Boolean(hudConfig.swapTouchSides);
        const joyScale = adaptive.joystickAutoScale;
        const actScale = adaptive.touchDeckAutoScale;
        const joyEdgeInset = useCssLandscapeRotation
          ? swapSides
            ? 'max(0.65rem, var(--safe-bottom))'
            : 'max(0.65rem, var(--safe-top))'
          : swapSides
            ? 'max(0.5rem, var(--safe-left))'
            : 'max(0.5rem, var(--safe-right))';
        const actEdgeInset = useCssLandscapeRotation
          ? swapSides
            ? 'max(0.65rem, var(--safe-top))'
            : 'max(0.65rem, var(--safe-bottom))'
          : swapSides
            ? 'max(0.5rem, var(--safe-right))'
            : 'max(0.5rem, var(--safe-left))';

        const beginDragZone = (target: 'joystick' | 'actions', e: React.PointerEvent<HTMLDivElement>) => {
          e.stopPropagation();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore capture errors
          }
          const orig = target === 'joystick' ? hudConfig.joystickOffset : hudConfig.actionsOffset;
          layoutDragRef.current = {
            target,
            startClientX: e.clientX,
            startClientY: e.clientY,
            origX: orig.x,
            origY: orig.y,
          };
        };

        const moveDragZone = (e: React.PointerEvent<HTMLDivElement>) => {
          const drag = layoutDragRef.current;
          if (!drag) return;
          e.stopPropagation();
          const rawDx = e.clientX - drag.startClientX;
          const rawDy = e.clientY - drag.startClientY;
          const effDx = useCssLandscapeRef.current ? rawDy : rawDx;
          const effDy = useCssLandscapeRef.current ? -rawDx : rawDy;
          const clampedX = Math.max(-140, Math.min(140, Math.round(drag.origX + effDx)));
          const clampedY = Math.max(-140, Math.min(140, Math.round(drag.origY + effDy)));
          if (drag.target === 'joystick') {
            onChangeHudConfig?.({ ...hudConfig, joystickOffset: { x: clampedX, y: clampedY } });
          } else {
            onChangeHudConfig?.({ ...hudConfig, actionsOffset: { x: clampedX, y: clampedY } });
          }
        };

        const endDragZone = (e: React.PointerEvent<HTMLDivElement>) => {
          if (!layoutDragRef.current) return;
          e.stopPropagation();
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // Ignore release errors
          }
          layoutDragRef.current = null;
        };

        const stepJoyScale = (delta: number) => {
          const cur = hudConfig.joystickScale ?? hudConfig.mobileButtonsScale;
          const next = Number(Math.max(0.75, Math.min(1.4, cur + delta)).toFixed(2));
          onChangeHudConfig?.({ ...hudConfig, joystickScale: next });
        };

        const stepActScale = (delta: number) => {
          const cur = hudConfig.skillsScale ?? hudConfig.mobileButtonsScale;
          const next = Number(Math.max(0.75, Math.min(1.35, cur + delta)).toFixed(2));
          onChangeHudConfig?.({ ...hudConfig, skillsScale: next });
        };

        return (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-0 z-35 bg-[#050912]/72 select-none touch-none overflow-hidden"
          >
            {/* Subtle alignment grid */}
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(56,189,248,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.25) 1px, transparent 1px)',
                backgroundSize: '36px 36px',
              }}
            />

            {/* Floating Compact Top Toolbar */}
            <div className="absolute top-3 inset-x-3 flex justify-center pointer-events-none">
              <div className="pointer-events-auto max-w-full bg-[#091120]/95 border border-[#38BDF8]/50 rounded-2xl px-3 py-2 shadow-2xl flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#F8FAFC] me-1">
                  <Move className="w-4 h-4 text-[#38BDF8]" />
                  <span>{isEn ? 'Drag Pads to Arrange' : 'اسحب المجموعات لتخصيص التخطيط'}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onChangeHudConfig?.({ ...hudConfig, swapTouchSides: !swapSides })}
                  className="px-2.5 py-1 rounded-lg bg-[#132038] hover:bg-[#1B2D4E] border border-white/15 text-[11px] font-bold text-[#F1F5F9] flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#E6B85C]" />
                  <span>{isEn ? 'Swap Sides' : 'تبديل الجهتين'}</span>
                </button>

                <div className="flex items-center gap-1 bg-[#0E1728] border border-white/10 rounded-lg px-2 py-1 text-[10px] font-bold text-[#E6B85C]">
                  <span>{isEn ? 'Stick' : 'العصا'}</span>
                  <button
                    type="button"
                    onClick={() => stepJoyScale(-0.08)}
                    className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 text-white font-black cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => stepJoyScale(0.08)}
                    className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 text-white font-black cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <div className="flex items-center gap-1 bg-[#0E1728] border border-white/10 rounded-lg px-2 py-1 text-[10px] font-bold text-[#38BDF8]">
                  <span>{isEn ? 'Btns' : 'الأزرار'}</span>
                  <button
                    type="button"
                    onClick={() => stepActScale(-0.08)}
                    className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 text-white font-black cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => stepActScale(0.08)}
                    className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 text-white font-black cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onChangeHudConfig?.({
                      ...hudConfig,
                      joystickOffset: { x: 0, y: 0 },
                      actionsOffset: { x: 0, y: 0 },
                      joystickScale: 1,
                      skillsScale: 1,
                      swapTouchSides: false,
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#1A1320] hover:bg-[#2A1C33] border border-[#E6B85C]/35 text-[11px] font-bold text-[#E6B85C] flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Reset' : 'إعادة'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsEditingTouchLayout(false)}
                  className="px-3 py-1 rounded-lg bg-[#10B981] hover:bg-[#34D399] text-[#052E16] text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Done' : 'حفظ واستئناف'}</span>
                </button>
              </div>
            </div>

            {/* Draggable Joystick Cluster Frame */}
            <div
              onPointerDown={(e) => beginDragZone('joystick', e)}
              onPointerMove={moveDragZone}
              onPointerUp={endDragZone}
              onPointerCancel={endDragZone}
              style={{
                transform: `translate(${hudConfig.joystickOffset.x}px, ${hudConfig.joystickOffset.y}px) scale(${joyScale})`,
                transformOrigin: swapSides ? 'bottom left' : 'bottom right',
                bottom: useCssLandscapeRotation ? '0.5rem' : 'max(0.5rem, var(--safe-bottom))',
                ...(swapSides ? { left: joyEdgeInset } : { right: joyEdgeInset }),
              }}
              className="absolute p-2.5 rounded-2xl border-2 border-dashed border-[#E6B85C] bg-[#E6B85C]/12 shadow-xl cursor-move flex flex-col items-center gap-1.5 touch-none"
            >
              <span className="px-2 py-0.5 rounded bg-[#0A0F1A]/90 text-[10px] font-black text-[#FDE68A] font-mono-num">
                {isEn ? 'Joystick' : 'عصا الحركة'} ({hudConfig.joystickOffset.x}, {hudConfig.joystickOffset.y})
              </span>
              <div
                style={{ width: `${adaptive.joystickSizePx}px`, height: `${adaptive.joystickSizePx}px` }}
                className="rounded-full border-2 border-[#E6B85C]/70 bg-[#0B101D]/80 flex items-center justify-center"
              >
                <div className="w-9 h-9 rounded-full bg-[#E6B85C]/90 border border-[#FEF3C7]" />
              </div>
            </div>

            {/* Draggable Action Deck Frame */}
            <div
              onPointerDown={(e) => beginDragZone('actions', e)}
              onPointerMove={moveDragZone}
              onPointerUp={endDragZone}
              onPointerCancel={endDragZone}
              style={{
                transform: `translate(${hudConfig.actionsOffset.x}px, ${hudConfig.actionsOffset.y}px) scale(${actScale})`,
                transformOrigin: swapSides ? 'bottom right' : 'bottom left',
                bottom: useCssLandscapeRotation ? '0.5rem' : 'max(0.5rem, var(--safe-bottom))',
                ...(swapSides ? { right: actEdgeInset } : { left: actEdgeInset }),
              }}
              className="absolute p-2.5 rounded-2xl border-2 border-dashed border-[#38BDF8] bg-[#38BDF8]/12 shadow-xl cursor-move flex flex-col items-center gap-1.5 touch-none"
            >
              <span className="px-2 py-0.5 rounded bg-[#0A0F1A]/90 text-[10px] font-black text-[#BAE6FD] font-mono-num">
                {isEn ? 'Skills & Attack' : 'المهارات والهجوم'} ({hudConfig.actionsOffset.x}, {hudConfig.actionsOffset.y})
              </span>
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    style={{ width: `${Math.max(42, adaptive.skillTileWidthPx - 6)}px`, height: '32px' }}
                    className="rounded-lg bg-[#101A2F]/90 border border-[#38BDF8]/50 flex items-center justify-center text-[9px] font-bold text-[#E2E8F0]"
                  >
                    S{i + 1}
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-9 h-9 rounded-xl bg-[#121B2D]/90 border border-white/25" />
                <div className="w-9 h-9 rounded-xl bg-[#121B2D]/90 border border-white/25" />
                <div className="w-9 h-9 rounded-xl bg-[#121B2D]/90 border border-white/25" />
                <div className="w-12 h-12 rounded-full bg-[#E6B85C]/90 border-2 border-[#FEF3C7] flex items-center justify-center text-[10px] font-black text-[#0A0F1A]">
                  ATK
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Pause Overlay */}
      {paused && !matchResult && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-30 bg-[#0A0F1A]/90 flex flex-col p-2.5 sm:p-4 overflow-y-auto overscroll-contain"
        >
          <div className="m-auto w-full max-w-sm max-h-full overflow-y-auto overscroll-contain system-window rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 text-center">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]">
              {isEn ? 'Game Paused' : 'اللعبة متوقفة مؤقتاً'}
            </h2>
            <p className="text-xs text-[#94A3B8]">
              {isEn
                ? 'Switch between mobile and desktop controls, toggle landscape mode, change system theme, or adjust quality.'
                : 'يمكنك التحويل بين وضع الهاتف والحاسوب، تفعيل الوضع الأفقي، تبديل مظهر النظام، أو تعديل جودة الأداء.'}
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={togglePause}
                className="w-full py-2 sm:py-2.5 text-sm font-bold system-btn-primary rounded-xl cursor-pointer"
              >
                {isEn ? 'Resume Adventure' : 'استئناف المغامرة'}
              </button>
              {(isMobile || showTouchControls) && (
                <button
                  type="button"
                  onClick={() => {
                    setPaused(false);
                    setIsEditingTouchLayout(true);
                  }}
                  className="w-full py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#6EE7B7] bg-[#102922] hover:bg-[#173A30] border border-[#10B981]/40 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Move className="w-4 h-4 shrink-0" />
                  <span>{isEn ? 'Arrange Touch HUD Live' : 'ترتيب أزرار اللمس مباشرة'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPaused(false);
                  setShowStorageModal(true);
                }}
                className="w-full py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#E6B85C] bg-[#1B1726] hover:bg-[#2A2240] border border-[#E6B85C]/35 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Backpack className="w-4 h-4 shrink-0" />
                <span>{isEn ? 'Physical Bag & Spatial Storage' : 'الحقيبة المادية والمخزن الفراغي'}</span>
              </button>
              {hud.isOverworld && (
                <button
                  type="button"
                  onClick={() => {
                    setPaused(false);
                    setShowWorldMap(true);
                  }}
                  className="w-full py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#38BDF8] bg-[#102036] hover:bg-[#183052] border border-[#38BDF8]/35 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MapIcon className="w-4 h-4 shrink-0" />
                  <span>{isEn ? 'Continent Map & Cartography' : 'خريطة القارة ومهارة الرسم'}</span>
                </button>
              )}
              {onToggleSystemTheme && (
                <button
                  type="button"
                  onClick={onToggleSystemTheme}
                  className="w-full py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#F1F5F9] bg-[#16223A] hover:bg-[#203050] border border-white/15 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Palette className="w-4 h-4" style={{ color: 'var(--sys-primary)' }} />
                  <span>
                    {isEn ? 'Theme' : 'تبديل السمة'}:{' '}
                    {systemTheme === 'royal_cyan'
                      ? isEn
                        ? 'Royal System'
                        : 'النظام الملكي'
                      : isEn
                        ? 'Void Violet'
                        : 'الهاوية البنفسجية'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSessionNonce((n) => n + 1)}
                className="w-full py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#F1F5F9] bg-[#16223A] hover:bg-[#203050] border border-white/10 rounded-xl cursor-pointer"
              >
                {isEn ? 'Restart Match' : 'إعادة البدء'}
              </button>
              {launchedFromWorld && onReturnToWorld && (
                <button
                  type="button"
                  onClick={onReturnToWorld}
                  className="w-full py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-[#6EE7B7] bg-[#102922] hover:bg-[#163A30] border border-[#10B981]/40 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>{isEn ? 'Return to Etheria World' : 'العودة إلى عالم إيثيريا'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="w-full py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#FCA5A5] bg-[#24131A] hover:bg-[#351B22] border border-[#EF4444]/30 rounded-xl cursor-pointer"
              >
                {isEn ? 'Return to Notifications Hub' : 'العودة إلى مركز الإشعارات'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Match Summary Modal */}
      {matchResult && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-30 bg-[#0A0F1A]/92 flex flex-col p-2.5 sm:p-4 overflow-y-auto overscroll-contain"
        >
          <div className="m-auto w-full max-w-lg max-h-full overflow-y-auto overscroll-contain isekai-panel rounded-2xl p-4 sm:p-7 space-y-4 sm:space-y-5">
            <div className="text-center space-y-1.5">
              <p className="text-xs font-semibold text-[#E6B85C]">
                {trEntity(language, displayMap.id, displayMap.name)} · {isEn ? 'Duration' : 'المدة'}{' '}
                <span className="font-mono-num">{matchResult.durationSec}{isEn ? 's' : 'ث'}</span>
              </p>
              <h2 className="font-display text-3xl font-extrabold text-[#F8FAFC]">
                {matchResult.victory
                  ? isEn
                    ? 'Glorious Victory!'
                    : 'انتصار مستحق!'
                  : isEn
                  ? 'Battle Concluded'
                  : 'انتهت المعركة'}
              </h2>
              {matchResult.victory && (matchResult.starsEarned || 0) > 0 && (
                <div className="flex items-center justify-center gap-1.5 pt-1">
                  {[1, 2, 3].map((st) => (
                    <Star
                      key={st}
                      className={`w-6 h-6 ${
                        st <= (matchResult.starsEarned || 0)
                          ? 'text-[#FACC15] fill-[#FACC15]'
                          : 'text-[#334155]'
                      }`}
                    />
                  ))}
                </div>
              )}
              {matchResult.mode === 'pvp_local' && (
                <p className="text-sm text-[#9AA6B8]">
                  {isEn
                    ? `Final Score: Player 1 (${matchResult.p1Score}) — (${matchResult.p2Score}) Player 2`
                    : `النتيجة النهائية: اللاعب 1 (${matchResult.p1Score}) — (${matchResult.p2Score}) اللاعب 2`}
                </p>
              )}
              {(matchResult.missionsDone || 0) > 0 && (
                <p className="text-xs text-[#38BDF8] font-semibold">
                  {isEn ? 'Field Missions Completed' : 'مهام ميدانية منجزة داخل الخريطة'}: {matchResult.missionsDone}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-lg bg-[#10141C] border border-white/5">
                <div className="text-[11px] text-[#8F9BAE]">{isEn ? 'Kills' : 'المهزومون'}</div>
                <div className="font-mono-num text-lg font-bold text-[#F2F4F8] mt-0.5">
                  {matchResult.kills}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#10141C] border border-white/5">
                <div className="text-[11px] text-[#8F9BAE]">{isEn ? 'Best Combo' : 'أعلى كومبو'}</div>
                <div className="font-mono-num text-lg font-bold text-[#F59E0B] mt-0.5">
                  {matchResult.maxCombo}x
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#10141C] border border-white/5">
                <div className="text-[11px] text-[#8F9BAE]">{isEn ? 'Total Damage' : 'الضرر الكلي'}</div>
                <div className="font-mono-num text-lg font-bold text-[#F2F4F8] mt-0.5">
                  {matchResult.damageDealt}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#10141C] border border-white/5">
                <div className="text-[11px] text-[#8F9BAE]">{isEn ? 'Wave' : 'الموجة'}</div>
                <div className="font-mono-num text-lg font-bold text-[#38BDF8] mt-0.5">
                  {matchResult.waveReached}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#1A212C] border border-[#E59A24]/30 flex flex-wrap items-center justify-around gap-3 text-sm">
              <div>
                <span className="text-[#8F9BAE]">{isEn ? 'Gold' : 'الذهب'}: </span>
                <strong className="font-mono-num text-[#F59E0B]">+{matchResult.goldEarned}</strong>
              </div>
              <div>
                <span className="text-[#8F9BAE]">{isEn ? 'XP' : 'الخبرة'}: </span>
                <strong className="font-mono-num text-[#10B981]">+{matchResult.xpEarned} XP</strong>
              </div>
              {matchResult.gemsEarned > 0 && (
                <div>
                  <span className="text-[#8F9BAE]">{isEn ? 'Gems' : 'الجواهر'}: </span>
                  <strong className="font-mono-num text-[#38BDF8]">+{matchResult.gemsEarned}</strong>
                </div>
              )}
              {matchResult.ratingDelta !== 0 && (
                <div>
                  <span className="text-[#8F9BAE]">{isEn ? 'Rating' : 'التصنيف'}: </span>
                  <strong
                    className={`font-mono-num ${
                      matchResult.ratingDelta > 0 ? 'text-[#10B981]' : 'text-[#F87171]'
                    }`}
                  >
                    {matchResult.ratingDelta > 0 ? `+${matchResult.ratingDelta}` : matchResult.ratingDelta}
                  </strong>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSessionNonce((n) => n + 1)}
                className="flex-1 min-w-[120px] py-3 text-sm font-bold text-[#0D1015] bg-[#E59A24] hover:bg-[#F59E0B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {isEn ? 'Play Again' : 'لعب مجدداً'}
              </button>
              {launchedFromWorld && onReturnToWorld && (
                <button
                  type="button"
                  onClick={onReturnToWorld}
                  className="flex-1 min-w-[150px] py-3 px-4 text-sm font-bold text-[#06101E] bg-[#34D399] hover:bg-[#6EE7B7] rounded-lg transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>{isEn ? 'Return to Etheria' : 'العودة لعالم إيثيريا'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="flex-1 min-w-[120px] py-3 text-sm font-semibold text-[#F2F4F8] bg-[#1D2533] hover:bg-[#283244] border border-white/10 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {isEn ? 'Command Hub' : 'مركز الإشعارات'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-Combat Quick Swap Modal [B] — 4–6 Decks + Bound Combat Stances + 4% Bullet-Time */}
      {showQuickSwap && !matchResult && (() => {
        const decks: CombatDeckSlot[] =
          hud.combatDecks && hud.combatDecks.length > 0
            ? hud.combatDecks
            : profile.avatar.combatDecks && profile.avatar.combatDecks.length > 0
              ? profile.avatar.combatDecks
              : [
                  { id: 'deck_1', name: isEn ? 'Deck 1' : 'طقم 1', powerSlots: profile.avatar.powerSlots },
                  {
                    id: 'deck_2',
                    name: isEn ? 'Deck 2' : 'طقم 2',
                    powerSlots: profile.avatar.secondaryPowerSlots || profile.avatar.powerSlots,
                  },
                ];
        const editedDeckObj = decks.find((d) => d.id === quickSwapDeck) || decks[0];
        const editedDeckSlots = editedDeckObj.powerSlots;
        const editedSlotPowers = editedDeckSlots.map((pid) => resolvePowerDef(pid, profile.customSkills));
        const liveActiveDeckId = hud.activeCombatDeckId || decks[0]?.id;
        const isEditingActiveDeck = editedDeckObj.id === liveActiveDeckId;
        return (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeQuickSwap();
          }}
          className="absolute inset-0 z-30 bg-[#070B14]/65 flex flex-col p-2 sm:p-5 overflow-y-auto overscroll-contain"
        >
          <div className="m-auto w-full max-w-2xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl overflow-hidden shadow-2xl border border-[#38BDF8]/35">
            <div className="landscape-modal-header flex items-center justify-between gap-2 border-b border-white/10 p-3 sm:px-5 sm:py-3.5 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <ArrowLeftRight className="w-5 h-5 text-[#E6B85C] shrink-0" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-sm sm:text-lg font-extrabold text-[#F8FAFC] truncate">
                      {isEn ? 'Tactical Decks, Stances & Swap' : 'التبديل والأطقم ووضعيات القتال'}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold font-mono-num bg-[#0F2438] text-[#38BDF8] border border-[#38BDF8]/40 shrink-0">
                      <Clock className="w-3 h-3" />
                      {mode === 'pvp_online'
                        ? isEn
                          ? 'Real-Time 100%'
                          : 'زمن حقيقي 100%'
                        : isEn
                          ? 'Tactical Slow-Mo 4%'
                          : 'تباطؤ تكتيكي 4%'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold font-mono-num border shrink-0 ${
                        hud.swapCharges > 0
                          ? 'bg-[#10261F] text-[#34D399] border-[#10B981]/40'
                          : 'bg-[#281318] text-[#FCA5A5] border-[#EF4444]/40'
                      }`}
                    >
                      {isEn ? 'Swap Charges' : 'شحنات التبديل'}: {hud.swapCharges}/{hud.maxSwapCharges}
                      {hud.swapCharges < hud.maxSwapCharges && hud.swapRechargeSec > 0
                        ? ` (${hud.swapRechargeSec}${isEn ? 's' : 'ث'})`
                        : ''}
                    </span>
                  </div>
                  <p className="landscape-modal-subtitle text-[11px] text-[#94A3B8] truncate">
                    {isEn
                      ? 'Switch among up to 6 combat decks, bind Combat Stances (reshapes Attack & Heavy Strike), and swap skill slots.'
                      : 'بدّل بين حتى 6 أطقم قتالية، اختر وضعية القتال (تغيّر الهجوم وضربة الوضعية)، وعدّل الخانات التكتيكية.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeQuickSwap}
                className="p-2 rounded-lg bg-[#16223A] hover:bg-[#223254] text-[#F1F5F9] cursor-pointer shrink-0"
                aria-label={isEn ? 'Close Quick Swap' : 'إغلاق التبديل السريع'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {hud.swapBlockedReason && (
              <div className="px-4 py-1.5 bg-[#2A1419] border-b border-[#EF4444]/40 text-xs font-bold text-[#FCA5A5] shrink-0">
                {isEn ? 'Tactical Alert' : 'تنبيه تكتيكي'}: {hud.swapBlockedReason}
              </div>
            )}

            {/* Multi-Deck Selector Bar (2-6 Decks + Add New Deck) */}
            <div className="px-3 py-2 bg-[#080D18] border-b border-white/10 space-y-2 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {decks.map((d) => {
                    const selected = editedDeckObj.id === d.id;
                    const liveActive = liveActiveDeckId === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setQuickSwapDeck(d.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                          selected
                            ? 'bg-[#102944] text-[#38BDF8] border-[#38BDF8]'
                            : 'bg-[#0E1629] text-[#94A3B8] border-white/10 hover:text-[#F8FAFC]'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span>{d.name}</span>
                        {liveActive && (
                          <span className="px-1 py-0.2 rounded bg-emerald-500/20 text-[#34D399] text-[9px]">
                            {isEn ? 'Active' : 'نشط'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {onCreateCombatDeck && decks.length < 6 && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = onCreateCombatDeck();
                        setQuickSwapNotice({ text: res.message, kind: res.ok ? 'ok' : 'warn' });
                        if (res.ok && res.deckId) {
                          setQuickSwapDeck(res.deckId);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg border border-dashed border-[#E6B85C]/50 bg-[#E6B85C]/10 hover:bg-[#E6B85C]/20 text-[#FDE047] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{isEn ? 'New Deck' : 'طقم جديد'}</span>
                    </button>
                  )}
                </div>

                {!isEditingActiveDeck && (
                  <button
                    type="button"
                    onClick={() => {
                      simRef.current?.setCombatDeck(editedDeckObj.id);
                      const snap = simRef.current?.getHudSnapshot();
                      if (snap) setHud(snap);
                      setQuickSwapNotice({
                        text: isEn
                          ? `Activated "${editedDeckObj.name}" for live combat!`
                          : `تم تفعيل «${editedDeckObj.name}» للقتال فوراً!`,
                        kind: 'ok',
                      });
                    }}
                    className="px-3 py-1 rounded-lg bg-[#132924] hover:bg-[#193A32] border border-[#10B981]/50 text-[#34D399] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    {isEn ? `Activate "${editedDeckObj.name}"` : `تفعيل «${editedDeckObj.name}»`} [
                    {formatKeyCodeLabel(keyBindings.swapDeck, language)}]
                  </button>
                )}
              </div>

              {/* Combat Stance Selector inside Quick Swap (1/2/3) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                <span className="text-[11px] font-bold text-[#E6B85C] flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Combat Stance (Reshapes Attack & Heavy):' : 'وضعية القتال (تغيّر الهجوم وضربة الوضعية):'}</span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {hud.martialSlots.map((stance, sIdx) => {
                    const idx012 = (sIdx === 0 || sIdx === 1 || sIdx === 2 ? sIdx : 0) as 0 | 1 | 2;
                    const isCurrentStance = hud.activeStanceIndex === idx012;
                    const isDeckBound = editedDeckObj.stanceId === stance.id;
                    return (
                      <button
                        key={`${stance.id}_${idx012}`}
                        type="button"
                        onClick={() => {
                          simRef.current?.switchMovementStance(idx012);
                          simRef.current?.setCombatDeckStance(editedDeckObj.id, stance.id);
                          onSetCombatDeckStance?.(editedDeckObj.id, stance.id);
                          const snap = simRef.current?.getHudSnapshot();
                          if (snap) setHud(snap);
                          setQuickSwapNotice({
                            text: isEn
                              ? `Stance switched & bound to "${editedDeckObj.name}": ${stance.nameEn}`
                              : `تم تفعيل وربط وضعية «${stance.nameAr}» بـ ${editedDeckObj.name}`,
                            kind: 'ok',
                          });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                          isCurrentStance
                            ? 'bg-[#292011] border-[#E6B85C] text-[#FDE047]'
                            : isDeckBound
                              ? 'bg-[#112438] border-[#38BDF8]/60 text-[#38BDF8]'
                              : 'bg-[#0E1629] border-white/10 text-[#CBD5E1] hover:text-white'
                        }`}
                      >
                        <span>
                          {idx012 + 1}. {isEn ? stance.nameEn : stance.nameAr}
                        </span>
                        {isDeckBound && <Check className="w-3 h-3 text-emerald-300" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="landscape-modal-tabs grid grid-cols-4 gap-1.5 px-3 py-2.5 bg-[#090E1B] border-b border-white/10 shrink-0">
              {([0, 1, 2, 3] as const).map((slotIdx) => {
                const locked = slotIdx >= hud.unlockedSkillSlots;
                const actionKey = (`skill${slotIdx}`) as 'skill0' | 'skill1' | 'skill2' | 'skill3';
                const sp = editedSlotPowers[slotIdx];
                const active = quickSwapSlot === slotIdx;
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    disabled={locked}
                    onClick={() => setQuickSwapSlot(slotIdx)}
                    className={`px-2 py-1.5 rounded-xl border text-start transition-colors ${
                      locked
                        ? 'bg-[#080C15] border-white/5 opacity-45 cursor-not-allowed'
                        : active
                          ? 'bg-[#172642] border-[#E6B85C] text-[#F8FAFC]'
                          : 'bg-[#0E1728] border-white/10 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <span className="text-[#E6B85C] font-bold">
                        [{formatKeyCodeLabel(keyBindings[actionKey], language)}]
                      </span>
                      <span>
                        {locked ? (isEn ? 'Locked' : 'مقفلة') : `${isEn ? 'Slot' : 'خانة'} ${slotIdx + 1}`}
                      </span>
                    </div>
                    <div className="text-[11px] font-bold truncate mt-0.5">
                      {locked ? (isEn ? 'Not unlocked' : 'غير مفتوحة') : trEntity(language, sp.id, sp.name)}
                    </div>
                  </button>
                );
              })}
            </div>

            {quickSwapNotice && (
              <div
                className={`px-4 py-1.5 border-b text-xs font-bold shrink-0 ${
                  quickSwapNotice.kind === 'warn'
                    ? 'bg-[#2A1419] border-[#EF4444]/40 text-[#FCA5A5]'
                    : 'bg-[#10261F] border-[#10B981]/30 text-[#6EE7B7]'
                }`}
              >
                {quickSwapNotice.text}
              </div>
            )}

            <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 grid grid-cols-1 sm:grid-cols-2 landscape-grid-2 gap-2.5">
              {profile.unlockedPowers.map((pid) => {
                const pw = resolvePowerDef(pid, profile.customSkills);
                const pwName = trEntity(language, pw.id, pw.name);
                const rank = getPowerRank(pid, profile.powerLevels[pid] || 1, profile.customSkills);
                const rMeta = RANK_META[rank];
                const req = checkPowerRequirements(pw, profile.avatar.stats, profile.level, language);
                const isStarterOrOwned = true; // All entries in unlockedPowers are already owned/inherited by the hero
                const equippedInIdx = editedDeckSlots.findIndex((s) => s === pid);
                const isEquippedInSelected = equippedInIdx === quickSwapSlot;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      if (performance.now() - quickSwapOpenedAtRef.current < 260) return;
                      if (!isStarterOrOwned && !req.met) {
                        setQuickSwapNotice({
                          text: isEn
                            ? `Requirements unmet for "${pwName}": ${req.missingLabels.join(' · ')}`
                            : `متطلبات غير مكتملة لـ «${pwName}»: ${req.missingLabels.join(' · ')}`,
                          kind: 'warn',
                        });
                        return;
                      }
                      const swapRes = simRef.current?.swapSkillSlot(quickSwapSlot, pid, editedDeckObj.id);
                      if (swapRes && !swapRes.ok) {
                        setQuickSwapNotice({
                          text:
                            swapRes.reason ||
                            (isEn ? 'Unable to perform tactical swap right now.' : 'تعذّر التبديل التكتيكي حالياً.'),
                          kind: 'warn',
                        });
                        return;
                      }
                      onSwapCombatSkillSlot?.(quickSwapSlot, pid, editedDeckObj.id);
                      const snap = simRef.current?.getHudSnapshot();
                      if (snap) setHud(snap);
                      const inheritedSec = isEditingActiveDeck
                        ? Math.max(1.5, hud.slotCooldowns[quickSwapSlot] || 0).toFixed(1)
                        : '0.0';
                      setQuickSwapNotice({
                        text: isEditingActiveDeck
                          ? isEn
                            ? `${editedDeckObj.name} · Slot ${quickSwapSlot + 1}: "${pwName}" (CD ${inheritedSec}s).`
                            : `${editedDeckObj.name} · خانة ${quickSwapSlot + 1}: «${pwName}» (انتظار ${inheritedSec}ث).`
                          : isEn
                            ? `Updated ${editedDeckObj.name} · Slot ${quickSwapSlot + 1} to "${pwName}"!`
                            : `تم تحديث ${editedDeckObj.name} · خانة ${quickSwapSlot + 1} إلى «${pwName}»!`,
                        kind: 'ok',
                      });
                    }}
                    style={isEquippedInSelected ? { borderColor: '#E6B85C' } : undefined}
                    className={`text-start p-3 rounded-xl border transition-colors flex flex-col justify-between gap-1.5 cursor-pointer ${
                      isEquippedInSelected
                        ? 'bg-[#182845] text-[#F8FAFC]'
                        : 'bg-[#0D1526] hover:bg-[#15213A] border-white/10 text-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-xs sm:text-sm text-[#F8FAFC] truncate flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: pw.color }} />
                        <span className="truncate">{pwName}</span>
                      </span>
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold font-mono-num border shrink-0"
                        style={{ color: rMeta.color, backgroundColor: rMeta.bg, borderColor: rMeta.border }}
                      >
                        {rank}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94A3B8] line-clamp-1">
                      {!req.met
                        ? `${trTagline(language, pw.id, pw.tagline)} (${isEn ? 'Birth Skill' : 'فطرية/مملوكة'})`
                        : trTagline(language, pw.id, pw.tagline)}
                    </p>
                    <div className="flex items-center justify-between text-[10px] font-mono-num pt-1 border-t border-white/5">
                      <span className="text-[#38BDF8]">
                        {pw.energyCost} {isEn ? 'Mana' : 'مانا'} · {isEn ? 'Range' : 'مدى'} {pw.radius}
                        {isEn ? 'm' : 'م'}
                      </span>
                      <span className={equippedInIdx >= 0 ? 'text-[#10B981] font-bold' : 'text-[#E6B85C]'}>
                        {equippedInIdx >= 0
                          ? isEn
                            ? `Equipped (Slot ${equippedInIdx + 1})`
                            : `مجهزة (خانة ${equippedInIdx + 1})`
                          : isEn
                            ? 'Click to equip'
                            : 'اضغط للتجهيز هنا'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="landscape-modal-footer px-4 py-2.5 border-t border-white/10 bg-[#0A101D] flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] text-[#94A3B8] truncate">
                {isEn
                  ? `Key ${formatKeyCodeLabel(keyBindings.swapDeck, language)} cycles decks · [5] cycles stances`
                  : `زر ${formatKeyCodeLabel(keyBindings.swapDeck, language)} يبدّل الأطقم · [5] يبدّل الوضعية`}
              </span>
              <button
                type="button"
                onClick={closeQuickSwap}
                className="px-5 py-1.5 rounded-xl bg-gradient-to-r from-[#E6B85C] to-[#F5D076] text-[#0A0F1A] text-xs font-extrabold cursor-pointer shrink-0"
              >
                {isEn ? 'Resume Combat' : 'متابعة القتال'}
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Physical Open-World Arena Portal & Dungeon Gate Modal */}
      {pendingGate && !matchResult && (
        <WorldGateModal
          gate={pendingGate}
          profile={profile}
          language={language}
          endlessMode={endlessMode}
          activeModifiers={activeModifiers}
          onToggleEndlessMode={(next) => onToggleEndlessMode?.(next)}
          onToggleModifier={(id) => onToggleModifier?.(id)}
          onChangeDungeonDifficulty={(diff) => onChangeDungeonDifficulty?.(diff)}
          canEnterDungeon={canEnterDungeon}
          onEnterArena={(targetArenaId, targetMode) => {
            const worldPos = { x: hud.playerX, z: hud.playerZ };
            setPendingGate(null);
            onEnterArenaFromGate?.(targetArenaId, targetMode, worldPos);
          }}
          onEnterDungeon={(targetDungeonId) => {
            const worldPos = { x: hud.playerX, z: hud.playerZ };
            const res = onEnterDungeonFromGate?.(targetDungeonId, worldPos);
            setPendingGate(null);
            if (res && !res.ok && res.reason) {
              const msg = res.reason;
              setGateToast(msg);
              window.setTimeout(() => setGateToast((prev) => (prev === msg ? '' : prev)), 4000);
            }
          }}
          onClose={() => setPendingGate(null)}
        />
      )}

      {/* Zone-Aware Death Penalty / Half-Core / True Reset Alert Modal */}
      {deathPenaltyModal && (
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-50 bg-[#050811]/88 flex flex-col p-3 sm:p-5 overflow-y-auto overscroll-contain"
        >
          <div className="m-auto w-full max-w-md max-h-full landscape-modal-card overflow-y-auto isekai-panel rounded-2xl border border-rose-500/55 p-4 sm:p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base sm:text-lg font-black text-white">
                {deathPenaltyModal.trueResetTriggered
                  ? isEn ? 'TRUE RESET — Back From Zero' : 'العودة من الصفر — سقطت الشرارة الأخيرة!'
                  : deathPenaltyModal.rule === 'dungeon_awaken'
                  ? isEn ? 'Dungeon Oath — Awakened Unharmed' : 'عهد المغارة — الاستيقاظ بدون خسارة'
                  : isEn ? 'Wilds Defeat — Core Attributes Halved' : 'عقوبة البرية — تنصيف السمات المكتسبة'}
              </h3>
              <button
                type="button"
                onClick={() => setDeathPenaltyModal(null)}
                className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-[#CBD5E1] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              {deathPenaltyModal.trueResetTriggered
                ? isEn
                  ? 'You fell while already at minimum floor (1). Your attributes, gold, and progression have reset to zero — awaken anew!'
                  : 'تمت هزيمتك وأنت في «الشرارة الأخيرة» (جميع سماتك عند 1). تمت العودة من الصفر لإعادة بناء أسطورتك من البداية!'
                : deathPenaltyModal.rule === 'dungeon_awaken'
                ? isEn
                  ? 'By the Dungeon Oath, fallen challengers awaken inside the entrance with 0% stat loss until cleared.'
                  : 'داخل المغارات، تستيقظ عند المدخل بـ 0% خسارة للسمات مهما متّ حتى تُنهي المغارة!'
                : isEn
                  ? `Gained attribute points above base (1) were halved (-${deathPenaltyModal.statsLostTotal} total points, -${deathPenaltyModal.goldLost}G).`
                  : `تم تنصيف جميع نقاط السمات المكتسبة فوق الأساس (-${deathPenaltyModal.statsLostTotal} نقطة سمات و -${deathPenaltyModal.goldLost} ذهب).`}
            </p>
            {deathPenaltyModal.lastSparkActive && !deathPenaltyModal.trueResetTriggered && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/50 text-xs font-bold text-rose-200">
                {isEn
                  ? '⚠ LAST SPARK WARNING: All stats reached 1. One more wilds death resets your hero to zero!'
                  : '⚠ تحذير الشرارة الأخيرة: وصلت جميع سماتك للحد الأدنى (1). الموت القادم في البرية سيُعيدك من الصفر!'}
              </div>
            )}
            <button
              type="button"
              onClick={() => setDeathPenaltyModal(null)}
              className="w-full py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black cursor-pointer"
            >
              {isEn ? 'Acknowledge' : 'مفهوم — متابعة'}
            </button>
          </div>
        </div>
      )}

      {/* HUD, Keybindings, Quality, Display & Dual-Engine Customizer Modal */}
      <HudCustomizerModal
        open={showCustomizer}
        onClose={closeCustomizerStable}
        language={language}
        onChangeLanguage={onChangeLanguage}
        systemTheme={systemTheme}
        onToggleSystemTheme={onToggleSystemTheme}
        renderEngine={profile.renderEngine || 'auto'}
        onChangeRenderEngine={changeRenderEngineStable}
        quality={profile.quality}
        onChangeQuality={onChangeQuality}
        displaySettings={displaySettings}
        onChangeDisplaySettings={onChangeDisplaySettings}
        onResetDisplaySettings={onResetDisplaySettings}
        soundEnabled={profile.soundEnabled}
        onToggleSound={onToggleSound}
        deviceMode={profile.deviceMode}
        onChangeDeviceMode={onChangeDeviceMode}
        landscapeLocked={landscapeMode}
        onToggleLandscape={handleToggleLandscape}
        cameraView={profile.cameraView}
        onChangeCamera={onChangeCamera}
        hudConfig={hudConfig}
        onChangeHudConfig={changeHudConfigStable}
        onResetHudConfig={resetHudConfigStable}
        keyBindings={keyBindings}
        onChangeKeyBindings={changeKeyBindingsStable}
        onResetKeyBindings={resetKeyBindingsStable}
        onOpenTouchLayoutEditor={
          isMobile || showTouchControls ? () => setIsEditingTouchLayout(true) : undefined
        }
      />
    </div>
  );
};
