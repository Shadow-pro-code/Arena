import type {
  AppLanguage,
  ArenaDef,
  ArenaId,
  ArenaModifierId,
  AvatarConfig,
  BlueprintSkillMeta,
  CameraViewMode,
  CombatDeckSlot,
  CompanionConfig,
  CompanionOrder,
  CompanionRole,
  CompanionUnlockKind,
  ConsumableId,
  CustomSkillDef,
  DimensionExplorerSnapshot,
  DisplaySettings,
  DungeonDifficulty,
  DungeonId,
  ElementalType,
  GameMode,
  GearId,
  GearSlot,
  GraphicsQuality,
  KeyBindingsConfig,
  MatchResult,
  MonsterArchetype,
  OnlineFighterSnapshot,
  OverworldNodeDef,
  OverworldNodeKind,
  PowerId,
  PowerSlots,
  RenderWorldNpc,
  RivalChampion,
  SceneryPropDef,
  SecretBossDef,
  SkillElement,
  SkillRuneId,
  TerrainZoneDef,
  WeaponId,
  WorldChestDef,
  WorldEventZoneDef,
  WorldFastTravelDef,
  WorldTempleId,
  BaseElementId,
  BodyPartId,
  DeathPenaltyResult,
  ForbiddenElementId,
  MartialComboSlot,
  MatrixElementId,
  MentalSkillId,
  SoulArchetypeId,
  WeaponInfusionSpec,
  ZoneDeathRule,
} from '../types/game';
import {
  BASE_ELEMENT_IDS,
  MATRIX_ELEMENTS,
  evaluateElementalCast,
  mapSkillElementToMatrix,
  matrixToSkillElement,
} from '../data/elementsMatrix';
import { getEtheriaClockSnapshot, resolveWorldTimePhase } from './worldClock';
import { getSoulArchetype } from '../data/soulCatalog';
import {
  PARALYSIS_DURATION_SEC,
  SOUL_PASSIVE_REGEN_PER_SEC,
  computeFourBarCapacity,
  executeForbiddenConversion,
  spendResourceWithCascade,
  type ForbiddenConversionMode,
} from './energyCascadeEngine';
import {
  DEFAULT_MARTIAL_COMBOS,
  compileMartialCombo,
  type CompiledMartialAction,
} from './martialNodeEngine';
import { resolveSkillBlueprintMeta } from './skillBlueprintEngine';
import { DEFAULT_KEY_BINDINGS } from '../data/controlDefaults';
import {
  ACTIVE_GAME_EVENTS,
  ARENAS,
  ARENA_MODIFIERS,
  CONSUMABLES,
  DUNGEONS,
  MONSTERS,
  OVERWORLD_MAP,
  POWERS,
  RIVAL_CHAMPIONS,
  SECRET_WORLD_BOSSES,
  WEAPONS,
  WORLD_EVENT_ZONES,
  computeFighterDerivedStats,
  computeSkillNetworkBonuses,
  dungeonToArenaDef,
  resolvePowerDef,
} from '../data/gameCatalog';
import {
  WORLD_BUILDINGS,
  WORLD_CITIES,
  WORLD_MANA_STAMINA_LAWS,
  WORLD_REPLICATORS,
  WORLD_TEMPLES,
  computeElementalMultiplier,
  forgeWeaponElementSkill,
  getCompanionArchetype,
  getCompanionCombatScaling,
  isInSafeCity,
} from '../data/worldLaws';
import {
  ATLAS_CITIES,
  WORLD_ATLAS_RADIUS,
  evaluateBaseGeography,
  isDeepWaterBlocked,
  sampleAtlasPoint,
} from '../data/etheriaWorldAtlas';
import { pickOverworldSpecies } from '../data/speciesCodex1000';
import { trChamberTitle, trEntity, trNpcLine, trNpcService, trTitleLabel } from '../i18n/translations';
import {
  Camera3D,
  RenderDashTrail,
  RenderFighter,
  RenderFloatingText,
  RenderLightningVfx,
  RenderMonster,
  RenderParticle,
  RenderPickup,
  RenderProjectile,
  RenderRingVfx,
  RenderScenePayload,
  RenderSlashVfx,
} from './renderer3d';
import { audioSynth } from './audioSynth';
import { CHUNK_SIZE, ChunkWorldStreamer, classifyChunkBiome } from './worldStreamer';

interface SimFighter extends RenderFighter {
  vx: number;
  vy: number;
  vz: number;
  energy: number;
  maxEnergy: number;
  stamina: number;
  maxStamina: number;
  staminaExhaustTimer: number;
  staminaRegenDelayTimer: number;
  blockHoldTimer: number;
  parryFlash: number;
  burningTimer: number;
  shockedTimer: number;
  outOfCombatTimer: number;
  isAerialSlamming: boolean;
  attackCooldown: number;
  heavyCooldown: number;
  powerCooldown: number;
  secondaryCooldown: number;
  slotCooldowns: [number, number, number, number];
  dodgeCooldown: number;
  dodgeTimer: number;
  dodgeChainTimer: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  squashTimer: number;
  invulnTimer: number;
  shieldTimer: number;
  overdriveTimer: number;
  stunTimer: number;
  magmaTickTimer: number;
  onHighGround: boolean;
  terrainNote: string;
  isAi: boolean;
  aiDifficulty: number;
  aiDecisionTimer: number;
  aiStrafeDir: number;
  isCompanion?: boolean;
  companionRole?: CompanionRole;
  companionOrder?: CompanionOrder;
  companionHealTimer?: number;
  companionSkillTimer?: number;
  weaponLevel: number;
  statsDerived: ReturnType<typeof computeFighterDerivedStats>;
  isRemote?: boolean;
  // V0.008 4-Bar, Paralysis & Frame-State Machine
  soul: number;
  maxSoul: number;
  bloodDrainWarningTimer: number;
  martialCooldowns: [number, number, number];
  activeMartial: CompiledMartialAction | null;
  martialPhaseTimer: number;
  martialImpactApplied: boolean;
  luckySurvivesLeft: number;
}

interface SimMonster extends RenderMonster {
  vx: number;
  vy: number;
  vz: number;
  attackCooldown: number;
  stunTimer: number;
  burningTimer: number;
  shockedTimer: number;
  telegraphMax: number;
  pendingStrike: boolean;
  flankSlot: number;
  enraged: boolean;
  secretBossId?: string;
  eventZoneId?: string;
  dmgMult?: number;
}

interface ActiveHealingWard {
  id: string;
  ownerId: string;
  team: RenderFighter['team'];
  x: number;
  y: number;
  z: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  healAmt: number;
}

interface SimProjectile extends RenderProjectile {
  ownerId: string;
  team: 'player1' | 'player2' | 'enemy';
  damage: number;
  knockback: number;
  life: number;
  homing: boolean;
  critical: boolean;
  chillEffect?: boolean;
  element?: ElementalType;
}

interface SimParticle extends RenderParticle {
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface SimFloatingText extends RenderFloatingText {
  vy: number;
  life: number;
  maxLife: number;
}

interface SimSlash extends RenderSlashVfx {
  life: number;
  maxLife: number;
}

interface SimRing extends RenderRingVfx {
  life: number;
  maxLife: number;
  growSpeed: number;
}

interface SimLightning extends RenderLightningVfx {
  life: number;
  maxLife: number;
}

interface SimDashTrail extends RenderDashTrail {
  life: number;
  maxLife: number;
}

interface PendingMeteor {
  x: number;
  z: number;
  delay: number;
  damage: number;
  ownerId: string;
  color: string;
  element?: ElementalType;
}

export interface RadarPoint {
  x: number;
  z: number;
  kind:
    | 'player'
    | 'monster'
    | 'boss'
    | 'rival'
    | 'shrine_heal'
    | 'shrine_energy'
    | 'shrine_fury'
    | 'shrine_cd'
    | 'chest'
    | 'portal'
    | 'npc'
    | 'node'
    | 'waystone'
    | 'secret_boss'
    | 'event_zone'
    | 'replicator';
}

export interface LiveMissionStatus {
  title: string;
  progress: number;
  target: number;
  rewardText: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  staminaExhausted: boolean;
  wave: number;
  kills: number;
  combo: number;
  comboTimer: number;
  parryCount: number;
  heavyCd: number;
  heavyMaxCd: number;
  powerCd: number;
  powerMaxCd: number;
  secondaryCd: number;
  secondaryMaxCd: number;
  slotCooldowns: [number, number, number, number];
  slotMaxCooldowns: [number, number, number, number];
  slotPowers: PowerSlots;
  primarySlotPowers: PowerSlots;
  secondarySlotPowers: PowerSlots;
  activeDeckIndex: 0 | 1;
  timeScale: number;
  swapCharges: number;
  maxSwapCharges: number;
  swapRechargeSec: number;
  swapBlockedReason: string | null;
  mindOverclockSec: number;
  mindOverclockUsesLeft: number;
  dodgeCd: number;
  sprintActive: boolean;
  lockedTargetName?: string;
  lockedTargetHpRatio?: number;
  activeModifiers: ArenaModifierId[];
  playerX: number;
  playerZ: number;
  scoreP1: number;
  scoreP2: number;
  opponentName?: string;
  opponentHp?: number;
  opponentMaxHp?: number;
  bossName?: string;
  bossHp?: number;
  bossMaxHp?: number;
  elapsedSec: number;
  bannerText: string;
  fps: number;
  onlineCount: number;
  arenaRadius: number;
  playerYaw: number;
  radarPoints: RadarPoint[];
  onHighGround: boolean;
  terrainNote: string;
  activeMission: LiveMissionStatus | null;
  missionsDone: number;
  consumables: Record<ConsumableId, number>;
  isOverworld: boolean;
  currentRegionName?: string;
  nearbyInteractable?: {
    label: string;
    kind: 'chest' | 'npc' | 'portal' | 'node' | 'secret_boss' | 'event_zone' | 'dungeon_gate' | 'building' | 'temple' | 'replicator';
    sublabel?: string;
  } | null;
  inSafeCity?: boolean;
  npcDialogue?: string | null;
  discoveredRegionsCount?: number;
  totalRegionsCount?: number;
  openedChestsCount?: number;
  totalChestsCount?: number;
  discoveredWaystonesCount?: number;
  totalWaystonesCount?: number;
  unlockedSkillSlots: 1 | 2 | 3 | 4;
  currentChunkKey?: string;
  activeChunksCount?: number;
  discoveredChunksCount?: number;
  currentBiomeColor?: string;
  activeSecretBossName?: string;
  activeEventZoneName?: string;
  activeEventProgress?: string;
  totalWaves?: number;
  isDungeon?: boolean;
  companionHp?: number;
  companionMaxHp?: number;
  companionName?: string;
  companionUnlocked?: boolean;
  companionDeployed?: boolean;
  companionOrder?: CompanionOrder;
  companionKind?: CompanionUnlockKind;
  companionRole?: CompanionRole;
  companionBondLevel?: number;
  cartographyActive: boolean;
  manaInfusionActive: boolean;
  transmuteCd: number;
  worldTimeHour: number;
  worldTimePhase: 'dawn' | 'day' | 'dusk' | 'night';
  worldForgedCount: number;
  // V0.008 Live HUD Telemetry
  blood: number;
  maxBlood: number;
  soul: number;
  maxSoul: number;
  bloodDrainingWarning: boolean;
  paralysisSeconds: number;
  innateElement: MatrixElementId;
  innateElements: MatrixElementId[];
  weakElement: MatrixElementId;
  manaBreathingActive: boolean;
  canManaBreathing: boolean;
  eyeOfTruthActive: boolean;
  canEyeOfTruth: boolean;
  canForbiddenConvert: boolean;
  hasVitalityRoot: boolean;
  auraMasteryElement: MatrixElementId | null;
  zoneDeathRule: ZoneDeathRule;
  lastSparkWarning: boolean;
  lastDeathPenalty: DeathPenaltyResult | null;
  rearThreatAlert: boolean;
  sensoryNote: string;
  activeStanceIndex: 0 | 1 | 2;
  martialSlots: MartialComboSlot[];
  martialCooldowns: [number, number, number];
  martialMaxCooldowns: [number, number, number];
  combatDecks: CombatDeckSlot[];
  activeCombatDeckId: string;
  luckySurvivesTriggered: number;
  eyeTargetInfo: {
    name: string;
    element: MatrixElementId;
    blood: number;
    maxBlood: number;
    stamina: number;
    maxStamina: number;
    mana: number;
    maxMana: number;
    soul: number;
    maxSoul: number;
  } | null;
  weaponSheathed?: boolean;
  bannedCities?: string[];
  cityCrimeAlert?: {
    cityName: string;
    recognized: boolean;
  } | null;
}

export interface CombatInitOptions {
  mode: GameMode;
  arenaId: ArenaId;
  playerAvatar: AvatarConfig;
  playerWeaponLevel: number;
  equippedGear?: Record<GearSlot, GearId | null>;
  gearLevels?: Partial<Record<GearId, number>>;
  unlockedSkillSlots?: 1 | 2 | 3 | 4;
  powerLevels?: Partial<Record<PowerId, number>>;
  customSkills?: CustomSkillDef[];
  equippedRunes?: Record<string, SkillRuneId>;
  unlockedNetworkNodes?: string[];
  activeModifiers?: ArenaModifierId[];
  autoDrinkHeal?: boolean;
  autoLockOnAttack?: boolean;
  initialExploredChunks?: string[];
  onExploreChunk?: (chunkKey: string) => void;
  consumables?: Record<ConsumableId, number>;
  bagItems?: Record<string, number>;
  spatialItems?: Record<string, number>;
  onConsumeItem?: (id: ConsumableId, source?: 'bag' | 'spatial') => boolean;
  claimedTemples?: string[];
  onInteractBuilding?: (buildingId: string) => void;
  onInteractTemple?: (templeId: WorldTempleId) => void;
  initialDiscoveredRegions?: string[];
  initialOpenedChests?: string[];
  initialDefeatedSecretBossIds?: string[];
  initialCompletedWorldEventIds?: string[];
  initialKnownNpcIds?: string[];
  onDiscoverRegion?: (regionId: string, name: string, gold: number, xp: number) => void;
  onMeetNpc?: (npcId: string) => void;
  onOpenWorldChest?: (chest: WorldChestDef) => void;
  onWarpPortal?: (arenaId: ArenaId) => void;
  onGatherNode?: (kind: OverworldNodeKind, label: string) => void;
  onOpenNpcWork?: (npcId: string) => void;
  onDefeatSecretBoss?: (boss: SecretBossDef) => void;
  onCompleteWorldEvent?: (zone: WorldEventZoneDef) => void;
  onForgeCombatSkill?: (skill: CustomSkillDef) => boolean;
  onCritLanded?: () => void;
  onFusionCast?: () => void;
  onOpenQuickSwap?: () => void;
  onToggleCombatDeck?: (nextDeck: 0 | 1) => void;
  onSelectCombatDeck?: (deckIdOrIdx: string | number) => void;
  quality: GraphicsQuality;
  displaySettings?: DisplaySettings;
  language?: AppLanguage;
  cameraView: CameraViewMode;
  keyBindings?: KeyBindingsConfig;
  showFloatingDamage?: boolean;
  showWorldLabels?: boolean;
  companion?: CompanionConfig;
  companionUnlocked?: boolean;
  companionUnlockKind?: CompanionUnlockKind;
  initialWorldPos?: { x: number; z: number };
  initialCartographyActive?: boolean;
  onToggleCartography?: (active: boolean) => void;
  endlessMode?: boolean;
  dungeonId?: DungeonId;
  dungeonDifficulty?: DungeonDifficulty;
  onEnterDungeonGate?: (dungeonId: DungeonId) => void;
  rivalChampion?: RivalChampion;
  localP2Avatar?: AvatarConfig;
  onlineSelfId?: string;
  // V0.008 Init Options & Callbacks
  innateElement?: MatrixElementId;
  innateElements?: MatrixElementId[];
  weakElement?: MatrixElementId;
  unlockedForbiddenElements?: ForbiddenElementId[];
  unlockedMentalSkills?: MentalSkillId[];
  mentalSkillLevels?: Partial<Record<MentalSkillId, number>>;
  manaBreathingEnabled?: boolean;
  eyeOfTruthEnabled?: boolean;
  auraMasteryElement?: MatrixElementId | null;
  martialBodyLevels?: Partial<Record<BodyPartId, number>>;
  customMartialCombos?: MartialComboSlot[];
  equippedMartialSlotIds?: [string, string, string];
  soulArchetypeId?: SoulArchetypeId;
  soulEnergy?: number;
  lastSparkWarning?: boolean;
  onSyncSoul?: (nextSoul: number) => void;
  onSoulFreezeTriggered?: () => void;
  onDeathPenalty?: (rule: ZoneDeathRule) => DeathPenaltyResult;
  onToggleManaBreathing?: (active: boolean) => void;
  onToggleEyeOfTruth?: (active: boolean) => void;
  weaponInfusions?: Record<string, WeaponInfusionSpec>;
  weaponFusions?: Record<string, number>;
  initialWeaponSheathed?: boolean;
  bannedCities?: string[];
  onToggleWeaponSheathe?: (sheathed: boolean) => void;
  onBanCity?: (cityId: string, cityNameAr: string, bountyGold: number) => void;
  onOpenReplicator?: (replicatorId: string) => void;
  onOnlineStateSend?: (state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    animState: RenderFighter['animState'];
    animTimer: number;
    comboStep: number;
    shieldActive: boolean;
    overdriveActive: boolean;
    energy: number;
  }) => void;
  onOnlineHitSend?: (payload: {
    targetId: string;
    damage: number;
    critical: boolean;
    knockX: number;
    knockZ: number;
  }) => void;
  onOnlineVfxSend?: (payload: { kind: string; x: number; z: number; color: string; radius: number }) => void;
  onFinish: (result: MatchResult) => void;
}

export class CombatSimulation {
  public arena: ArenaDef;
  public mode: GameMode;
  public quality: GraphicsQuality;
  public cameraView: CameraViewMode;
  public paused = false;
  public timeScale = 1;
  public finished = false;

  public fighters: SimFighter[] = [];
  public monsters: SimMonster[] = [];
  public projectiles: SimProjectile[] = [];
  public rings: SimRing[] = [];
  public slashes: SimSlash[] = [];
  public lightnings: SimLightning[] = [];
  public dashTrails: SimDashTrail[] = [];
  public pickups: RenderPickup[] = [];
  public particles: SimParticle[] = [];
  public floatingTexts: SimFloatingText[] = [];
  private pendingMeteors: PendingMeteor[] = [];

  public camera: Camera3D;
  private camYaw = 0;
  private camPitch = 0.42;
  private camZoom = 1.0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private keyBindings: KeyBindingsConfig;
  private showFloatingDamage = true;
  private showWorldLabels = true;

  private time = 0;
  private wave = 1;
  private waveDelayTimer = 0;
  private hazardTimer = 5.5;
  private pickupTimer = 7.0;
  private kills = 0;
  private bossKills = 0;
  private monsterKillsByType: Partial<Record<MonsterArchetype, number>> = {};
  private speciesKills: Record<string, number> = {};
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private damageDealt = 0;
  private scoreP1 = 0;
  private scoreP2 = 0;
  private bannerText = '';
  private bannerTimer = 0;
  private onlineSendTimer = 0;

  private missionIndex = 0;
  private missionProgress = 0;
  private missionsDone = 0;
  private bonusMissionGold = 0;
  private localConsumables: Record<ConsumableId, number>;
  private localBagItems: Record<string, number> = {};
  private localSpatialItems: Record<string, number> = {};
  private claimedTemples = new Set<string>();

  private keys = new Set<string>();
  private virtualInput = { mx: 0, mz: 0 };
  private shrineCooldowns: Record<string, number> = {};
  private fpsSamples = 60;
  private idCounter = 1;

  private opts: CombatInitOptions;
  private rivalChampion: RivalChampion;

  private discoveredRegions = new Set<string>(['haven_village']);
  private discoveredWaystones = new Set<string>(['ws_haven']);
  private knownNpcIds = new Set<string>();
  private openedChests = new Set<string>();
  private nodeRespawns: Record<string, number> = {};
  private sprintActive = false;
  private bufferedAction: {
    kind: 'attack' | 'heavy' | 'skill0' | 'skill1' | 'skill2' | 'skill3' | 'dodge';
    expiresAt: number;
  } | null = null;
  private currentRegionId = 'haven_village';
  private currentRegionName = 'قرية الملاذ الآمنة';
  private npcDialogue: string | null = null;
  private npcDialogueTimer = 0;
  private npcLineIdx = 0;
  private overworldRespawnTimer = 0;
  private unlockedSkillSlots: 1 | 2 | 3 | 4 = 1;
  private powerLevels: Partial<Record<PowerId, number>> = {};
  private unlockedNetworkNodes: string[] = ['node_core_awakening'];
  private chunkStreamer: ChunkWorldStreamer | null = null;
  private streamedProps: SceneryPropDef[] = [];
  private streamedTerrainZones: TerrainZoneDef[] = [];
  private streamedNodes: OverworldNodeDef[] = [];
  private streamedChests: WorldChestDef[] = [];
  private streamedWaystones: WorldFastTravelDef[] = [];
  private currentChunkKey = '0,0';
  private activeChunksCount = 9;
  private currentBiomeColor = '#22C55E';
  private currentBiomeSkyTint = '#18365C';
  private critsLanded = 0;
  private fusionCasts = 0;
  private parryCount = 0;
  private secretBossesDefeatedCount = 0;
  private worldEventsCompletedCount = 0;
  private defeatedSecretBossIds = new Set<string>();
  private completedWorldEventIds = new Set<string>();
  private activeEventZone: { def: WorldEventZoneDef; wave: number; waveCount: number } | null = null;
  private customSkills: CustomSkillDef[] = [];
  private equippedRunes: Record<string, SkillRuneId> = {};
  private activeModifiers: ArenaModifierId[] = [];
  private autoDrinkHeal = true;
  private autoLockOnAttack = true;
  private autoHealCooldown = 0;
  private lockedTargetId: string | null = null;
  private activeWards: ActiveHealingWard[] = [];
  private lootElixirActive = false;
  private compassTimer = 0;
  private elementTickTimer = 0;
  private activeDeckIndex: 0 | 1 = 0;
  private swapCharges = 3;
  private readonly maxSwapCharges = 3;
  private swapRechargeTimer = 0;
  private mindOverclockTimer = 0;
  private mindOverclockUsesLeft = 2;
  private readonly maxMindOverclockUses = 2;
  private overworldOverclockRecharge = 0;
  private displaySettings?: DisplaySettings;
  private language: AppLanguage = 'ar';
  private companionConfig?: CompanionConfig;
  private companionRespawnTimer = 0;
  private companionDeployed = false;
  private companionOrder: CompanionOrder = 'aggressive';
  private companionUnlocked = false;
  private endlessMode = false;
  private dungeonId?: DungeonId;
  private dungeonDifficulty: DungeonDifficulty = 'normal';
  private cartographyActive = false;
  private companionUnlockKind?: CompanionUnlockKind;
  private manaInfusionActive = false;
  private transmuteCooldown = 0;
  private worldTimeHour = 9.5;
  private worldTimeSaveTimer = 0;
  private npcStates: (RenderWorldNpc & {
    homeX: number;
    homeZ: number;
    homeYaw: number;
    targetX: number;
    targetZ: number;
    pauseTimer: number;
    waypointIdx: number;
    attackCd: number;
    hp: number;
    maxHp: number;
    dead: boolean;
    hitFlash: number;
    isHostile: boolean;
    recognizedCrime: boolean;
  })[] = [];
  private lastWeaponStrikeRecord: { time: number; weaponId: WeaponId; isHeavy: boolean } | null = null;
  private lastElementSkillRecord: { time: number; element: SkillElement; powerId: PowerId } | null = null;
  private forgedSkillIdsSession = new Set<string>();
  private forgedCountSession = 0;
  private nearbyInteractable: {
    label: string;
    sublabel?: string;
    kind: 'chest' | 'npc' | 'portal' | 'node' | 'secret_boss' | 'event_zone' | 'dungeon_gate' | 'building' | 'temple' | 'replicator';
    targetId: string;
    arenaId?: ArenaId;
    dungeonId?: DungeonId;
  } | null = null;
  private roundResetTimer: ReturnType<typeof setTimeout> | null = null;
  // V0.008 Combat State
  private innateElement: MatrixElementId = 'fire';
  private innateElements: MatrixElementId[] = ['fire'];
  private weakElement: MatrixElementId = 'ice';
  private activeCombatDeckId = 'deck_1';
  private luckySurvivesTriggered = 0;
  private unlockedForbiddenElements: ForbiddenElementId[] = [];
  private unlockedMentalSkills: MentalSkillId[] = [];
  private mentalSkillLevels: Partial<Record<MentalSkillId, number>> = {};
  private manaBreathingActive = false;
  private eyeOfTruthActive = false;
  private auraMasteryElement: MatrixElementId | null = null;
  private martialBodyLevels: Partial<Record<BodyPartId, number>> = {};
  private customMartialCombos: MartialComboSlot[] = [...DEFAULT_MARTIAL_COMBOS];
  private equippedMartialSlotIds: [string, string, string] = [
    DEFAULT_MARTIAL_COMBOS[0].id,
    DEFAULT_MARTIAL_COMBOS[1].id,
    DEFAULT_MARTIAL_COMBOS[2].id,
  ];
  public activeStanceIndex: 0 | 1 | 2 = 0;
  private soulArchetypeId?: SoulArchetypeId;
  private immortalAnchorUsed = false;
  private soulFreezeTriggeredInMatch = false;
  private soulSyncAccum = 0;
  private sensoryAlertTimer = 0;
  private sensoryNoteText = '';
  private lastSparkWarning = false;
  private lastDeathPenaltyResult: DeathPenaltyResult | null = null;
  private dimensionExplorers: DimensionExplorerSnapshot[] = [];
  private weaponSheathed = false;
  private bannedCities = new Set<string>();
  private activeCityCrime: {
    cityId: string;
    cityNameAr: string;
    cityNameEn: string;
    recognized: boolean;
    warnCooldown: number;
    lastCrimeTime: number;
  } | null = null;
  private sheatheWarnCooldown = 0;

  constructor(opts: CombatInitOptions) {
    this.opts = opts;
    this.mode = opts.mode;
    this.dungeonId = opts.dungeonId;
    this.dungeonDifficulty = opts.dungeonDifficulty || 'normal';
    this.endlessMode = Boolean(opts.endlessMode);
    this.companionConfig = opts.companion;
    this.companionUnlockKind = opts.companionUnlockKind;
    this.companionUnlocked = Boolean(opts.companionUnlocked ?? opts.companion?.enabled);
    this.companionOrder = opts.companion?.order || (opts.companion?.role === 'healer' ? 'support' : opts.companion?.role === 'guardian' ? 'guard' : 'aggressive');
    this.cartographyActive = Boolean(opts.initialCartographyActive);
    this.displaySettings = opts.displaySettings;
    this.language = opts.language || 'ar';
    this.currentRegionName = trEntity(this.language, 'haven_village', 'قرية الملاذ الآمنة');
    this.arena =
      opts.mode === 'world_explore'
        ? OVERWORLD_MAP
        : opts.mode === 'dungeon_raid'
          ? dungeonToArenaDef(opts.dungeonId || 'bone_crypt', this.dungeonDifficulty)
          : ARENAS[opts.arenaId];
    this.quality = opts.quality;
    this.cameraView = opts.cameraView;
    this.keyBindings = { ...DEFAULT_KEY_BINDINGS, ...(opts.keyBindings || {}) };
    this.showFloatingDamage = opts.showFloatingDamage ?? true;
    this.showWorldLabels = false;
    this.rivalChampion = opts.rivalChampion || RIVAL_CHAMPIONS[0];
    this.unlockedSkillSlots = opts.unlockedSkillSlots ?? 1;
    this.powerLevels = opts.powerLevels || {};
    this.customSkills = opts.customSkills || [];
    this.customSkills.forEach((s) => this.forgedSkillIdsSession.add(s.id));
    this.equippedRunes = opts.equippedRunes || {};
    this.unlockedNetworkNodes = opts.unlockedNetworkNodes || ['node_core_awakening'];
    this.activeModifiers = this.mode === 'world_explore' ? [] : (opts.activeModifiers || []);
    this.autoDrinkHeal = opts.autoDrinkHeal ?? true;
    this.autoLockOnAttack = opts.autoLockOnAttack ?? true;
    this.activeDeckIndex = opts.playerAvatar.activeDeckIndex === 1 ? 1 : 0;
    this.activeCombatDeckId =
      opts.playerAvatar.activeCombatDeckId ||
      opts.playerAvatar.combatDecks?.[this.activeDeckIndex]?.id ||
      (this.activeDeckIndex === 1 ? 'deck_2' : 'deck_1');
    this.innateElement = opts.innateElement || 'fire';
    this.innateElements =
      opts.innateElements && opts.innateElements.length > 0 ? [...opts.innateElements] : [this.innateElement];
    this.weakElement = opts.weakElement || 'ice';
    this.unlockedForbiddenElements = opts.unlockedForbiddenElements || [];
    this.unlockedMentalSkills = opts.unlockedMentalSkills || [];
    this.mentalSkillLevels = opts.mentalSkillLevels || {};
    this.manaBreathingActive = Boolean(opts.manaBreathingEnabled && this.unlockedMentalSkills.includes('mana_sensing'));
    this.eyeOfTruthActive = Boolean(opts.eyeOfTruthEnabled && this.unlockedMentalSkills.includes('eye_of_truth'));
    this.auraMasteryElement = opts.auraMasteryElement ?? null;
    if (this.unlockedMentalSkills.includes('thought_acceleration')) {
      this.mindOverclockUsesLeft = 3;
    }
    this.martialBodyLevels = opts.martialBodyLevels || {};
    this.customMartialCombos =
      opts.customMartialCombos && opts.customMartialCombos.length > 0
        ? opts.customMartialCombos
        : [...DEFAULT_MARTIAL_COMBOS];
    this.equippedMartialSlotIds = opts.equippedMartialSlotIds || [
      DEFAULT_MARTIAL_COMBOS[0].id,
      DEFAULT_MARTIAL_COMBOS[1].id,
      DEFAULT_MARTIAL_COMBOS[2].id,
    ];
    const activeDeckStance = opts.playerAvatar.combatDecks?.find((d) => d.id === this.activeCombatDeckId)?.stanceId;
    if (activeDeckStance) {
      const sIdx = this.equippedMartialSlotIds.indexOf(activeDeckStance);
      if (sIdx === 0 || sIdx === 1 || sIdx === 2) {
        this.activeStanceIndex = sIdx;
      }
    }
    this.soulArchetypeId = opts.soulArchetypeId;
    this.lastSparkWarning = Boolean(opts.lastSparkWarning);
    this.weaponSheathed = Boolean(opts.initialWeaponSheathed);
    if (opts.bannedCities) {
      opts.bannedCities.forEach((cid) => this.bannedCities.add(cid));
    }
    if (opts.initialDiscoveredRegions) {
      opts.initialDiscoveredRegions.forEach((id) => this.discoveredRegions.add(id));
    }
    if (opts.initialKnownNpcIds) {
      opts.initialKnownNpcIds.forEach((id) => this.knownNpcIds.add(id));
    }
    if (opts.initialOpenedChests) {
      opts.initialOpenedChests.forEach((id) => this.openedChests.add(id));
    }
    if (opts.initialDefeatedSecretBossIds) {
      opts.initialDefeatedSecretBossIds.forEach((id) => this.defeatedSecretBossIds.add(id));
    }
    if (opts.initialCompletedWorldEventIds) {
      opts.initialCompletedWorldEventIds.forEach((id) => this.completedWorldEventIds.add(id));
    }
    if (opts.claimedTemples) {
      opts.claimedTemples.forEach((id) => this.claimedTemples.add(id));
    }
    this.localBagItems = { ...(opts.bagItems || {}) };
    this.localSpatialItems = { ...(opts.spatialItems || {}) };
    if (!opts.bagItems && !opts.spatialItems && opts.consumables) {
      this.localSpatialItems = { ...opts.consumables };
    }
    this.localConsumables = {
      elixir_heal: (this.localBagItems.elixir_heal || 0) + (this.localSpatialItems.elixir_heal || 0) || (opts.consumables?.elixir_heal ?? 0),
      scroll_energy: (this.localBagItems.scroll_energy || 0) + (this.localSpatialItems.scroll_energy || 0) || (opts.consumables?.scroll_energy ?? 0),
      tonic_fury: (this.localBagItems.tonic_fury || 0) + (this.localSpatialItems.tonic_fury || 0) || (opts.consumables?.tonic_fury ?? 0),
      stun_bomb: (this.localBagItems.stun_bomb || 0) + (this.localSpatialItems.stun_bomb || 0) || (opts.consumables?.stun_bomb ?? 0),
      healing_ward: (this.localBagItems.healing_ward || 0) + (this.localSpatialItems.healing_ward || 0) || (opts.consumables?.healing_ward ?? 0),
      loot_elixir: (this.localBagItems.loot_elixir || 0) + (this.localSpatialItems.loot_elixir || 0) || (opts.consumables?.loot_elixir ?? 0),
      treasure_compass: (this.localBagItems.treasure_compass || 0) + (this.localSpatialItems.treasure_compass || 0) || (opts.consumables?.treasure_compass ?? 0),
      scroll_tp_random: (this.localBagItems.scroll_tp_random || 0) + (this.localSpatialItems.scroll_tp_random || 0) || (opts.consumables?.scroll_tp_random ?? 0),
      scroll_tp_targeted: (this.localBagItems.scroll_tp_targeted || 0) + (this.localSpatialItems.scroll_tp_targeted || 0) || (opts.consumables?.scroll_tp_targeted ?? 0),
      soul_elixir: (this.localBagItems.soul_elixir || 0) + (this.localSpatialItems.soul_elixir || 0) || (opts.consumables?.soul_elixir ?? 0),
      phoenix_soul_crystal: (this.localBagItems.phoenix_soul_crystal || 0) + (this.localSpatialItems.phoenix_soul_crystal || 0) || (opts.consumables?.phoenix_soul_crystal ?? 0),
    };

    this.worldTimeHour = getEtheriaClockSnapshot().worldTimeHour;

    if (this.mode === 'world_explore') {
      this.chunkStreamer = new ChunkWorldStreamer(OVERWORLD_MAP, opts.initialExploredChunks || ['0,0']);
      this.npcStates = [];
    }

    this.camera = {
      pos: { x: 0, y: 10, z: 14 },
      target: { x: 0, y: 1.5, z: 0 },
      fov: opts.displaySettings?.fov || 48,
      near: 0.45,
    };

    this.initEntities();
  }

  private nextId(prefix: string): string {
    return `${prefix}_${this.idCounter++}`;
  }

  public getTerrainHeight(x: number, z: number): number {
    let h = 0;
    for (const plat of this.arena.platforms) {
      if (Math.hypot(x - plat.x, z - plat.z) <= plat.radius) {
        if (plat.height > h) h = plat.height;
      }
    }
    return h;
  }

  private createFighter(
    id: string,
    avatar: AvatarConfig,
    x: number,
    z: number,
    yaw: number,
    team: RenderFighter['team'],
    weaponLevel: number,
    isAi: boolean,
    aiDifficulty = 0.7,
    isRemote = false,
    equippedGear?: Record<GearSlot, GearId | null>
  ): SimFighter {
    const derived = computeFighterDerivedStats(
      avatar,
      weaponLevel,
      equippedGear,
      team === 'player1' ? this.opts.gearLevels : undefined,
      team === 'player1' ? this.unlockedNetworkNodes : undefined,
      team === 'player1'
        ? {
            bodyLevels: this.martialBodyLevels,
            unlockedMentalSkills: this.unlockedMentalSkills,
            mentalSkillLevels: this.mentalSkillLevels,
            manaBreathingActive: this.manaBreathingActive,
            soulArchetypeId: this.soulArchetypeId,
            weaponInfusion: this.opts.weaponInfusions?.[avatar.weaponId],
            weaponFusionTier: this.opts.weaponFusions?.[avatar.weaponId] || 0,
          }
        : undefined
    );
    const bonusMaxEnergy = derived.maxMana;
    const isGlassCannon = this.activeModifiers.includes('glass_cannon');
    const effMaxHp = isGlassCannon && team === 'player1' ? Math.max(80, Math.round(derived.maxHp * 0.65)) : derived.maxHp;
    const groundY = this.getTerrainHeight(x, z);
    const maxSoul = derived.maxSoul || 4;
    const initialSoul = team === 'player1' && typeof this.opts.soulEnergy === 'number'
      ? Math.max(0, Math.min(maxSoul, this.opts.soulEnergy))
      : maxSoul;
    return {
      id,
      name: avatar.name,
      avatar,
      x,
      y: groundY,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw,
      hp: effMaxHp,
      maxHp: effMaxHp,
      energy: bonusMaxEnergy,
      maxEnergy: bonusMaxEnergy,
      stamina: derived.maxStamina,
      maxStamina: derived.maxStamina,
      staminaExhaustTimer: 0,
      staminaRegenDelayTimer: 0,
      blockHoldTimer: 0,
      parryFlash: 0,
      burningTimer: 0,
      shockedTimer: 0,
      outOfCombatTimer: 0,
      isAerialSlamming: false,
      animState: 'idle',
      animTime: 0,
      walkPhase: 0,
      comboStep: 0,
      hitFlash: 0,
      shieldActive: false,
      overdriveActive: false,
      frozenTimer: 0,
      bankAngle: 0,
      squash: 1,
      isAirborne: false,
      team,
      attackCooldown: 0,
      heavyCooldown: 0,
      powerCooldown: 0,
      secondaryCooldown: 0,
      slotCooldowns: [0, 0, 0, 0],
      dodgeCooldown: 0,
      dodgeTimer: 0,
      dodgeChainTimer: 0,
      coyoteTimer: 0.12,
      jumpBufferTimer: 0,
      squashTimer: 0,
      invulnTimer: 0,
      shieldTimer: 0,
      overdriveTimer: 0,
      stunTimer: 0,
      magmaTickTimer: 0,
      onHighGround: groundY > 0.2,
      terrainNote: '',
      isAi,
      aiDifficulty,
      aiDecisionTimer: 0.4,
      aiStrafeDir: 1,
      weaponLevel,
      statsDerived: derived,
      isRemote,
      soul: initialSoul,
      maxSoul,
      bloodDrainWarningTimer: 0,
      martialCooldowns: [0, 0, 0],
      activeMartial: null,
      martialPhaseTimer: 0,
      martialImpactApplied: false,
      paralysisTimer: 0,
      luckySurvivesLeft: team === 'player1' && !isAi ? 2 : 0,
      weaponSheathed: team === 'player1' && !isAi ? this.weaponSheathed : false,
    };
  }

  private initEntities() {
    const selfId = this.opts.onlineSelfId || 'p1';
    const startX =
      this.mode === 'world_explore' && this.opts.initialWorldPos
        ? this.opts.initialWorldPos.x
        : this.mode === 'pvp_ranked' || this.mode === 'pvp_local'
          ? -6.8
          : 0;
    const startZ =
      this.mode === 'world_explore' && this.opts.initialWorldPos
        ? this.opts.initialWorldPos.z
        : this.mode === 'pvp_ranked' || this.mode === 'pvp_local'
          ? 0
          : this.mode === 'world_explore'
            ? 8.2
            : 6.2;
    const startYaw = this.mode === 'pvp_ranked' || this.mode === 'pvp_local' ? Math.PI / 2 : Math.PI;

    const p1 = this.createFighter(
      selfId,
      this.opts.playerAvatar,
      startX,
      startZ,
      startYaw,
      'player1',
      this.opts.playerWeaponLevel,
      false,
      0,
      false,
      this.opts.equippedGear
    );
    this.fighters.push(p1);

    // Spawn Player Companion Ally in PvE / Overworld / Dungeon modes
    const isPvECompanionMode =
      this.mode === 'world_explore' ||
      this.mode === 'monster_raid' ||
      this.mode === 'unified_clash' ||
      this.mode === 'free_combat' ||
      this.mode === 'dungeon_raid';
    if (isPvECompanionMode && this.companionUnlocked && this.companionConfig?.enabled) {
      this.spawnCompanionEntity(p1, true);
    }

    const en = this.language === 'en';
    if (this.mode === 'world_explore') {
      this.updateOverworldStreaming(p1.x, p1.z, true);
      this.showBanner(
        en
          ? 'Etheria Master World (20,000m · 2 Continents, Subcontinent, Rivers & 100 Cities) — Explore & Gather!'
          : 'عالم إيثيريا الأعظم (20,000م · قارتان وشبه قارة و7 أنهار و100 مدينة) — استكشف المقاطع والموارد!',
        3.2
      );
    } else if (this.mode === 'dungeon_raid') {
      const dgId = this.dungeonId || 'bone_crypt';
      const dg = DUNGEONS[dgId];
      const dgName = trEntity(this.language, dgId, dg.name);
      const ch0 = trChamberTitle(this.language, dgId, 0, dg.chambers[0]?.title || (en ? 'Chamber 1' : 'الغرفة 1'));
      this.spawnWave(1);
      this.showBanner(en ? `Dungeon: ${dgName} — ${ch0}` : `مغارة ${dgName} — ${ch0}`, 3.0);
    } else if (this.mode === 'pvp_ranked') {
      const rival = this.createFighter(
        'rival_champ',
        this.rivalChampion.avatar,
        6.8,
        0,
        -Math.PI / 2,
        'enemy',
        Math.max(1, Math.min(4, Math.floor(this.rivalChampion.rating / 450))),
        true,
        this.rivalChampion.aiDifficulty
      );
      this.fighters.push(rival);
      const rivalName = trEntity(this.language, this.rivalChampion.id, this.rivalChampion.name);
      this.showBanner(en ? `Ranked Duel: vs ${rivalName}` : `نزال مصنف: ضد ${rivalName}`, 2.6);
    } else if (this.mode === 'pvp_local') {
      const p2Avatar = this.opts.localP2Avatar || RIVAL_CHAMPIONS[1].avatar;
      const p2 = this.createFighter('p2', p2Avatar, 6.8, 0, -Math.PI / 2, 'player2', 2, false);
      this.fighters.push(p2);
      this.showBanner(en ? 'Local 1v1 Duel — Round 1' : 'مبارزة محلية 1 ضد 1 — الجولة 1', 2.6);
    } else if (this.mode === 'pvp_online') {
      this.showBanner(en ? 'Online Multiplayer Arena' : 'ساحة التنافس المباشر أونلاين', 2.4);
    } else if (this.mode === 'monster_raid') {
      const maxW = this.endlessMode ? '∞' : String(this.arena.totalWaves || 5);
      this.spawnWave(1);
      this.showBanner(en ? `Arena Trial — Wave 1 of ${maxW}` : `غارة سلسلة الوحوش — الموجة 1 من ${maxW}`, 2.4);
    } else if (this.mode === 'unified_clash') {
      const maxW = this.endlessMode ? '∞' : String(this.arena.totalWaves || 5);
      this.spawnWave(1);
      this.showBanner(
        en ? `Unified Clash (${maxW} Waves): Monsters + Rivals + Missions!` : `الميدان الموحد (${maxW} موجات): وحوش + أبطال + مهام!`,
        2.6
      );
    } else {
      this.spawnWave(1);
      this.showBanner(en ? 'Free Combat — Take control of the arena!' : 'قتال حر — ابدأ السيطرة على الساحة!', 2.4);
    }

    const ambCount =
      this.quality === 'eco'
        ? 6
        : this.quality === 'balanced'
          ? 16
          : this.quality === 'high'
            ? 24
            : this.quality === 'impossible'
              ? 36
              : 32;
    for (let i = 0; i < ambCount; i++) {
      this.spawnAmbientMote();
    }
  }

  private updateOverworldStreaming(px: number, pz: number, initial = false) {
    if (!this.chunkStreamer) return;
    const res = this.chunkStreamer.update(px, pz, this.quality, this.cartographyActive);
    if (!res.changed && !initial && res.newlyEnteredKeys.length === 0) return;

    this.currentChunkKey = res.currentChunkKey;
    this.activeChunksCount = res.activeChunksCount;
    this.currentBiomeColor = res.currentBiomeColor;
    const biomeSpec = classifyChunkBiome(res.currentChunkCoord.cx, res.currentChunkCoord.cz);
    this.currentBiomeSkyTint = biomeSpec.skyTint;
    this.streamedProps = res.activeProps;
    this.streamedTerrainZones = res.activeTerrainZones;
    this.streamedNodes = res.activeNodes;
    this.streamedChests = res.activeChests;
    this.streamedWaystones = res.activeWaystones;

    for (const nk of res.newlyEnteredKeys) {
      const canMapChunk = nk === '0,0' || this.cartographyActive;
      if (!canMapChunk) continue;
      this.opts.onExploreChunk?.(nk);
      if (!initial && nk !== '0,0') {
        const chunkText =
          this.language === 'en' ? `Charted Sector [${nk}] +20 Gold` : `توثيق مقطع [${nk}] +20 ذهب`;
        this.spawnFloatingText(px, 2.8, pz, chunkText, '#38BDF8', 1.08);
      }
    }

    // Unload distant monsters cleanly when chunks unload (protect active secret bosses & event mobs)
    const maxMonsterDist = CHUNK_SIZE * (res.streamRadiusChunks + 1.5);
    this.monsters = this.monsters.filter(
      (m) => Boolean(m.secretBossId) || Boolean(m.eventZoneId) || Math.hypot(m.x - px, m.z - pz) <= maxMonsterDist
    );

    // Sync streamed living NPC population across all nearby cities (preserving live states)
    const existingNpcMap = new Map(this.npcStates.map((n) => [n.id, n]));
    this.npcStates = res.activeNpcs.map((npc, idx) => {
      const prev = existingNpcMap.get(npc.id);
      if (prev) return prev;
      const maxHp =
        npc.role === 'gatekeeper'
          ? 420
          : npc.role === 'guard'
            ? 280
            : npc.role === 'dungeoneer'
              ? 240
              : 90;
      return {
        ...npc,
        homeX: npc.x,
        homeZ: npc.z,
        homeYaw: npc.yaw,
        targetX: npc.x,
        targetZ: npc.z,
        pauseTimer: 1.5 + (idx % 4) * 1.2,
        waypointIdx: idx % 4,
        attackCd: 0,
        hp: maxHp,
        maxHp,
        dead: false,
        hitFlash: 0,
        isHostile: false,
        recognizedCrime: false,
        isMoving: false,
        walkPhase: idx * 0.7,
        aiState: npc.role === 'guard' ? 'patrol' : npc.role === 'caravan' ? 'caravan' : 'work',
      };
    });

    // Spawn chunk monsters up to cap (22 active monsters for optimal framerate)
    for (const spot of res.pendingPatrols) {
      if (this.monsters.length >= 22) break;
      this.spawnSingleOverworldMonster(spot.archetype, spot.x, spot.z);
    }
  }

  private spawnSingleOverworldMonster(archetype: MonsterArchetype, x: number, z: number) {
    if (isInSafeCity(x, z)) return;
    const def = MONSTERS[archetype] || MONSTERS.ash_stalker;
    const sample = sampleAtlasPoint(x, z);
    const sp = pickOverworldSpecies(x, z, sample.biomeId, sample.realmId, archetype, this.idCounter);
    const en = this.language === 'en';
    const dist = Math.hypot(x, z);
    const isNoviceRing = dist <= 165 && !def.isBoss;
    const level = isNoviceRing
      ? Math.max(1, Math.min(4, 1 + Math.floor(Math.max(0, dist - 82) / 26)))
      : Math.min(65, Math.max(def.isBoss ? 18 : 3, Math.round((def.tier || 1) * 3 + dist / 185)));
    const hpTierFactor = isNoviceRing ? 0.58 + level * 0.12 : sp.hpMult || 1;
    const scaledHp = Math.max(45, Math.round(def.maxHp * hpTierFactor));

    this.monsters.push({
      id: this.nextId('wmon'),
      archetype: sp.baseArchetype || archetype,
      speciesId: sp.id,
      speciesRank: sp.rank,
      scaleMult: sp.scaleMult,
      customBodyColor: sp.bodyColor,
      customAccentColor: sp.accentColor,
      dmgMult: isNoviceRing ? 0.72 + level * 0.06 : sp.dmgMult,
      name: isNoviceRing
        ? en
          ? sp.nameEn
          : sp.nameAr
        : en
          ? `[${sp.rank}] ${sp.nameEn}`
          : `[${sp.rank}] ${sp.nameAr}`,
      level,
      x,
      y: this.getTerrainHeight(x, z),
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.random() * Math.PI * 2,
      hp: scaledHp,
      maxHp: scaledHp,
      walkPhase: Math.random() * 5,
      attackTimer: 0,
      attackCooldown: 1.0 + Math.random() * 0.8,
      telegraphTimer: 0,
      telegraphMax: 0.75,
      telegraphRadius: (def.isBoss ? 4.8 : 2.9) * Math.max(0.85, Math.min(1.3, sp.scaleMult || 1)),
      pendingStrike: false,
      hitFlash: 0,
      frozenTimer: 0,
      burningTimer: 0,
      shockedTimer: 0,
      stunTimer: 0,
      isBoss: def.isBoss,
      flankSlot: slotHash(sp.id),
      enraged: false,
      innateElement: sp.element || this.getMonsterInnateElement(archetype),
      stamina: def.isBoss ? 220 : 90,
      maxStamina: def.isBoss ? 220 : 90,
      mana: def.isBoss ? 180 : 60,
      maxMana: def.isBoss ? 180 : 60,
      soul: def.isBoss ? 12 : 3,
      maxSoul: def.isBoss ? 12 : 3,
    });
  }

  private getMonsterInnateElement(archetype: MonsterArchetype): MatrixElementId {
    if (archetype.includes('frost') || archetype === 'glacier_wyrm_boss') return 'ice';
    if (archetype.includes('ember') || archetype.includes('magma') || archetype.includes('drake')) return 'fire';
    if (archetype.includes('storm')) return 'lightning';
    if (archetype.includes('mire') || archetype.includes('treant')) return 'wood';
    if (archetype.includes('void') || archetype.includes('abyss')) return 'space';
    if (archetype.includes('wraith') || archetype.includes('shadow')) return 'darkness';
    if (archetype.includes('sand') || archetype.includes('mummy') || archetype.includes('obsidian')) return 'earth';
    return BASE_ELEMENT_IDS[slotHash(archetype) % BASE_ELEMENT_IDS.length];
  }

  private getActiveZoneDeathRule(p1?: SimFighter | null): ZoneDeathRule {
    if (this.mode === 'pvp_local') return 'safe_no_loss';
    if (this.mode === 'dungeon_raid') return 'dungeon_awaken';
    if (this.mode === 'world_explore' && this.isInSafeVillage(p1)) return 'safe_no_loss';
    return 'wilds_half_core';
  }

  private spendFighterResource(
    fighter: SimFighter,
    kind: 'stamina' | 'mana' | 'blood' | 'soul',
    amount: number
  ): { ok: boolean; drainedBlood: boolean; triggeredParalysis: boolean } {
    const isP1 = fighter.team === 'player1' && !fighter.isCompanion;
    const hasVitalityRoot = isP1 ? this.unlockedMentalSkills.includes('vitality_root') : true;
    const inSafe = isP1 ? this.isInSafeVillage(fighter) : false;

    const res = spendResourceWithCascade({
      kind,
      amount,
      hasVitalityRoot,
      inSafeCity: inSafe,
      state: {
        blood: fighter.hp,
        stamina: fighter.stamina,
        mana: fighter.energy,
        soul: fighter.soul,
      },
    });

    fighter.hp = res.nextState.blood;
    fighter.stamina = res.nextState.stamina;
    fighter.energy = res.nextState.mana;
    fighter.soul = res.nextState.soul;

    if (kind === 'soul' && isP1 && fighter.soul <= 0.0001) {
      if (this.unlockedMentalSkills.includes('soul_immortal_anchor') && !this.immortalAnchorUsed) {
        this.immortalAnchorUsed = true;
        fighter.soul = Math.max(0.5, Number((fighter.maxSoul * 0.28).toFixed(2)));
        this.opts.onSyncSoul?.(fighter.soul);
        audioSynth.playAchievementUnlock();
        this.rings.push({
          x: fighter.x,
          y: fighter.y + 0.16,
          z: fighter.z,
          radius: 0.5,
          maxRadius: 5.5,
          color: '#FDE047',
          alpha: 0.98,
          life: 0.6,
          maxLife: 0.6,
          growSpeed: 12,
        });
        this.spawnFloatingText(
          fighter.x,
          fighter.y + 2.9,
          fighter.z,
          this.language === 'en' ? 'Immortal Soul Anchor! +28% Soul' : 'مرساة الروح الخالدة! +28% روح',
          '#FDE047',
          1.3
        );
      } else {
        const soulDef = getSoulArchetype(this.soulArchetypeId);
        const canBypassFreeze =
          Boolean(soulDef.immuneToSoulFreeze) ||
          this.unlockedMentalSkills.includes('soul_active_recovery');
        if (!canBypassFreeze && !this.soulFreezeTriggeredInMatch) {
          this.soulFreezeTriggeredInMatch = true;
          this.opts.onSyncSoul?.(0);
          this.showBanner(
            this.language === 'en'
              ? 'Soul Exhausted (0)! Entering 27-Hour Soul Recovery Stasis until 100%...'
              : 'نفدت الروح تماماً (0)! دخول تجمد الاستعادة لـ 27 ساعة حتى تعود 100%...',
            3.0
          );
          window.setTimeout(() => {
            this.opts.onSoulFreezeTriggered?.();
          }, 320);
        }
      }
    }

    if (kind === 'stamina') {
      fighter.staminaRegenDelayTimer = WORLD_MANA_STAMINA_LAWS.staminaRegenDelaySec;
    }

    if (res.triggeredParalysis) {
      fighter.staminaExhaustTimer = PARALYSIS_DURATION_SEC;
      fighter.paralysisTimer = PARALYSIS_DURATION_SEC;
      fighter.stunTimer = Math.max(fighter.stunTimer, PARALYSIS_DURATION_SEC);
      if (isP1) {
        this.spawnFloatingText(
          fighter.x,
          fighter.y + 2.5,
          fighter.z,
          this.language === 'en' ? 'TOTAL PARALYSIS (3.0s)!' : 'شلل تام (3.0ث)!',
          '#A855F7',
          1.28
        );
        this.showBanner(
          this.language === 'en'
            ? 'Stamina depleted without Vitality Root -> Total Paralysis (3.0s)!'
            : 'نفد التحمل دون «جذر تعويض الحياة» -> شلل تام لـ 3.0 ثوانٍ!',
          2.6
        );
      }
    }

    if (res.drainedBloodAsFuel && isP1) {
      fighter.bloodDrainWarningTimer = 1.4;
      this.spawnFloatingText(
        fighter.x,
        fighter.y + 2.7,
        fighter.z,
        this.language === 'en'
          ? `Blood Drain -${Math.max(1, Math.round(res.bloodSpent))}!`
          : `استنزاف دم -${Math.max(1, Math.round(res.bloodSpent))}!`,
        '#F43F5E',
        1.15
      );
    }

    if (res.lethalSacrifice && fighter.hp <= 0) {
      fighter.animState = 'dead';
      audioSynth.playKo();
      this.handleFighterDefeat(fighter);
      return { ok: false, drainedBlood: true, triggeredParalysis: res.triggeredParalysis };
    }

    return {
      ok: !res.triggeredParalysis,
      drainedBlood: res.drainedBloodAsFuel,
      triggeredParalysis: res.triggeredParalysis,
    };
  }

  private spawnOverworldBiomesMonsters(targetCount: number) {
    const p1 = this.getPlayer1();
    const px = p1 ? p1.x : 0;
    const pz = p1 ? p1.z : 0;
    const coord = { cx: Math.round(px / CHUNK_SIZE), cz: Math.round(pz / CHUNK_SIZE) };
    const biome = classifyChunkBiome(coord.cx, coord.cz);
    if (!biome.monsters || biome.monsters.length === 0) return;

    let attempts = 0;
    while (this.monsters.length < Math.min(20, targetCount) && attempts < 14) {
      attempts++;
      const ang = Math.random() * Math.PI * 2;
      const dist = 28 + Math.random() * 75;
      const mx = px + Math.cos(ang) * dist;
      const mz = pz + Math.sin(ang) * dist;
      if (Math.hypot(mx, mz) < 26 || Math.hypot(mx, mz) > this.arena.radius - 12) continue;
      const arch = biome.monsters[Math.floor(Math.random() * biome.monsters.length)];
      this.spawnSingleOverworldMonster(arch, mx, mz);
    }
  }

  public showBanner(text: string, duration = 2.2) {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  public setKey(code: string, down: boolean) {
    if (down) {
      this.keys.add(code);
      this.handleInstantKeyPress(code);
    } else {
      this.keys.delete(code);
    }
  }

  public setVirtualMove(mx: number, mz: number) {
    this.virtualInput.mx = mx;
    this.virtualInput.mz = mz;
  }

  public clearAllKeys() {
    this.keys.clear();
    this.virtualInput.mx = 0;
    this.virtualInput.mz = 0;
  }

  public setKeyBindings(kb: KeyBindingsConfig) {
    this.keyBindings = { ...DEFAULT_KEY_BINDINGS, ...kb };
  }

  public setShowFloatingDamage(show: boolean) {
    this.showFloatingDamage = show;
  }

  public setShowWorldLabels(show: boolean) {
    this.showWorldLabels = show;
  }

  public setKnownNpcIds(ids: string[]) {
    this.knownNpcIds.clear();
    ids.forEach((id) => this.knownNpcIds.add(id));
  }

  public setDisplaySettings(ds: DisplaySettings) {
    this.displaySettings = { ...ds };
  }

  public setLanguage(lang: AppLanguage) {
    this.language = lang;
    const regionKnown =
      this.discoveredRegions.has(this.currentRegionId) ||
      this.currentRegionId === 'haven_village' ||
      this.eyeOfTruthActive;
    this.currentRegionName = regionKnown
      ? trEntity(lang, this.currentRegionId, this.currentRegionName)
      : lang === 'en'
        ? 'Uncharted Wilds'
        : 'أرض مجهولة';
    for (const m of this.monsters) {
      if (m.secretBossId) {
        const sb = SECRET_WORLD_BOSSES.find((b) => b.id === m.secretBossId);
        if (sb) m.name = trEntity(lang, sb.id, sb.name);
      } else {
        const def = MONSTERS[m.archetype];
        if (def) {
          const base = trEntity(lang, m.archetype, def.name);
          m.name = m.eventZoneId ? `${base} (${lang === 'en' ? 'Event' : 'حدث'})` : base;
        }
      }
    }
  }

  public rotateCameraYaw(delta: number) {
    this.camYaw += delta;
  }

  public rotateCamera(dYaw: number, dPitch = 0) {
    this.camYaw += dYaw;
    if (dPitch !== 0) {
      this.camPitch = Math.max(0.08, Math.min(1.25, this.camPitch + dPitch));
    }
  }

  public zoomCamera(delta: number) {
    this.camZoom = Math.max(0.65, Math.min(1.5, this.camZoom + delta));
  }

  public syncDimensionExplorers(explorers: DimensionExplorerSnapshot[], selfId?: string) {
    this.dimensionExplorers = explorers.filter((ex) => ex && ex.id !== selfId);
  }

  public syncBannedCities(banned: string[]) {
    this.bannedCities = new Set(banned);
    if (this.activeCityCrime && !this.bannedCities.has(this.activeCityCrime.cityId)) {
      this.activeCityCrime = null;
    }
    for (const npc of this.npcStates) {
      if (npc.cityId && !this.bannedCities.has(npc.cityId)) {
        npc.isHostile = false;
        npc.recognizedCrime = false;
      }
    }
  }

  public syncOnlineFighters(remoteSnapshots: OnlineFighterSnapshot[]) {
    if (this.mode !== 'pvp_online') return;
    const selfId = this.opts.onlineSelfId;
    const seen = new Set<string>();
    for (const snap of remoteSnapshots) {
      if (snap.id === selfId) {
        const self = this.getPlayer1();
        if (self) {
          self.hp = snap.hp;
          self.maxHp = snap.maxHp;
          this.scoreP1 = snap.kills;
        }
        continue;
      }
      seen.add(snap.id);
      const existing = this.fighters.find((f) => f.id === snap.id);
      if (existing) {
        existing.x += (snap.x - existing.x) * 0.45;
        existing.z += (snap.z - existing.z) * 0.45;
        existing.y = this.getTerrainHeight(existing.x, existing.z);
        existing.yaw = snap.yaw;
        existing.hp = snap.hp;
        existing.maxHp = snap.maxHp;
        existing.animState = snap.animState;
        existing.animTime = snap.animTimer;
        existing.comboStep = snap.comboStep;
        existing.shieldActive = snap.shieldActive;
        existing.overdriveActive = snap.overdriveActive;
      } else {
        const rf = this.createFighter(
          snap.id,
          snap.avatar,
          snap.x,
          snap.z,
          snap.yaw,
          'enemy',
          snap.weaponLevel,
          false,
          0,
          true
        );
        rf.hp = snap.hp;
        rf.maxHp = snap.maxHp;
        this.fighters.push(rf);
        this.showBanner(
          this.language === 'en' ? `${snap.name} joined the arena!` : `انضم المقاتل ${snap.name} إلى الساحة!`,
          2.2
        );
      }
    }
    this.fighters = this.fighters.filter((f) => !f.isRemote || seen.has(f.id));
  }

  public applyOnlineDamageEvent(ev: {
    attackerId: string;
    targetId: string;
    damage: number;
    critical: boolean;
    hp: number;
    knockX: number;
    knockZ: number;
  }) {
    const target = this.fighters.find((f) => f.id === ev.targetId);
    if (!target) return;
    target.hp = ev.hp;
    target.hitFlash = 1;
    target.vx += ev.knockX;
    target.vz += ev.knockZ;
    this.spawnFloatingText(
      target.x,
      target.y + 2.2,
      target.z,
      ev.critical ? (this.language === 'en' ? `CRIT -${ev.damage}!` : `حاسمة -${ev.damage}!`) : `-${ev.damage}`,
      ev.critical ? '#FDE047' : '#F87171',
      ev.critical ? 1.25 : 1.0
    );
    this.spawnBurst(target.x, target.y + 1.2, target.z, ev.critical ? '#F59E0B' : '#EF4444', 8);
    audioSynth.playHit(ev.critical);
    if (ev.targetId === this.getPlayer1()?.id) {
      this.addCameraShake(0.2, 0.3);
    }
  }

  public applyOnlineVfx(ev: { kind: string; x: number; z: number; color: string; radius: number }) {
    this.rings.push({
      x: ev.x,
      y: this.getTerrainHeight(ev.x, ev.z) + 0.08,
      z: ev.z,
      radius: 0.6,
      maxRadius: ev.radius,
      color: ev.color,
      alpha: 0.9,
      life: 0.45,
      maxLife: 0.45,
      growSpeed: ev.radius * 2.1,
    });
    this.spawnBurst(ev.x, 1.0, ev.z, ev.color, 10);
  }

  public getPlayer1(): SimFighter | undefined {
    return this.fighters.find((f) => f.team === 'player1');
  }

  public getPlayer2(): SimFighter | undefined {
    return this.fighters.find((f) => f.team === 'player2');
  }

  public toggleSprint() {
    this.sprintActive = !this.sprintActive;
    const en = this.language === 'en';
    const bonusText =
      this.mode === 'world_explore'
        ? en
          ? '+75% Speed'
          : '+75% سرعة'
        : en
          ? '+22% Combat Agility'
          : '+22% رشاقة قتالية';
    this.showBanner(
      this.sprintActive
        ? en
          ? `Sprint Enabled (${bonusText})`
          : `تم تفعيل الركض السريع (${bonusText})`
        : en
          ? 'Returned to Normal Walk'
          : 'عودة إلى المشي العادي',
      1.4
    );
  }

  public teleportPlayer(x: number, z: number, label: string) {
    const p1 = this.getPlayer1();
    if (!p1 || this.mode !== 'world_explore') return;
    p1.x = x;
    p1.z = z;
    p1.y = this.getTerrainHeight(x, z);
    p1.vx = 0;
    p1.vz = 0;
    p1.invulnTimer = 1.5;
    audioSynth.playPower();
    this.spawnBurst(x, p1.y + 1.2, z, '#38BDF8', 18);
    this.rings.push({
      x,
      y: p1.y + 0.1,
      z,
      radius: 0.5,
      maxRadius: 4.5,
      color: '#38BDF8',
      alpha: 0.95,
      life: 0.48,
      maxLife: 0.48,
      growSpeed: 9,
    });
    this.showBanner(this.language === 'en' ? `Fast Travel to: ${label}` : `انتقال سريع إلى: ${label}`, 2.4);
  }

  public teleportWithTargetedScroll(x: number, z: number, label: string): boolean {
    const p1 = this.getPlayer1();
    const en = this.language === 'en';
    if (!p1 || p1.hp <= 0 || this.mode !== 'world_explore') {
      this.showBanner(
        en ? 'Targeted Imperial Scroll only works in Etheria Open World!' : 'لفافة الانتقال المحدّد تعمل في عالم إيثيريا المفتوح فقط!',
        2.0
      );
      return false;
    }
    const bagQty = this.localBagItems.scroll_tp_targeted || 0;
    const spatialQty = this.localSpatialItems.scroll_tp_targeted || 0;
    const totalQty = Math.max(this.localConsumables.scroll_tp_targeted || 0, bagQty + spatialQty);
    if (totalQty <= 0) {
      this.showBanner(
        en ? 'No Targeted Imperial Scroll owned! Buy one at a City Market.' : 'لا تملك لفافة انتقال محدّد! اشترها من سوق المدينة.',
        2.2
      );
      return false;
    }

    const useSource: 'bag' | 'spatial' = bagQty > 0 ? 'bag' : spatialQty > 0 ? 'spatial' : 'bag';
    if (this.opts.onConsumeItem && !this.opts.onConsumeItem('scroll_tp_targeted', useSource)) {
      return false;
    }
    if (useSource === 'bag' && bagQty > 0) {
      this.localBagItems.scroll_tp_targeted = Math.max(0, bagQty - 1);
    } else if (useSource === 'spatial' && spatialQty > 0) {
      this.localSpatialItems.scroll_tp_targeted = Math.max(0, spatialQty - 1);
    }
    this.localConsumables.scroll_tp_targeted = Math.max(
      0,
      bagQty + spatialQty > 0
        ? (this.localBagItems.scroll_tp_targeted || 0) + (this.localSpatialItems.scroll_tp_targeted || 0)
        : (this.localConsumables.scroll_tp_targeted || 0) - 1
    );

    p1.x = x;
    p1.z = z;
    p1.y = this.getTerrainHeight(x, z);
    p1.vx = 0;
    p1.vz = 0;
    p1.stunTimer = 0;
    p1.invulnTimer = Math.max(p1.invulnTimer, 3.0);
    p1.shieldTimer = Math.max(p1.shieldTimer, 3.0);
    p1.energy = Math.min(p1.maxEnergy, p1.energy + Math.round(p1.maxEnergy * 0.2));
    audioSynth.playReward();
    this.spawnBurst(x, p1.y + 1.25, z, '#FDE047', 26);
    this.rings.push({
      x,
      y: p1.y + 0.12,
      z,
      radius: 0.4,
      maxRadius: 5.5,
      color: '#FDE047',
      alpha: 0.96,
      life: 0.55,
      maxLife: 0.55,
      growSpeed: 10,
      isFusion: true,
      secondaryColor: '#38BDF8',
    });
    this.spawnFloatingText(
      x,
      p1.y + 2.6,
      z,
      en ? 'Imperial Warp · Shield +20% Mana' : 'انتقال إمبراطوري · درع +20% مانا',
      '#FDE047',
      1.25
    );
    this.showBanner(
      en ? `Imperial Precision Warp -> ${label} (0 Stagger, Toll Waived!)` : `انتقال إمبراطوري دقيق إلى: ${label} (بلا دوار وبلا رسوم!)`,
      2.8
    );
    return true;
  }

  private queueOrRunPlayerAction(
    kind: 'attack' | 'heavy' | 'skill0' | 'skill1' | 'skill2' | 'skill3' | 'dodge'
  ) {
    const p1 = this.getPlayer1();
    if (!p1 || p1.hp <= 0) return;
    const ran = this.executeBufferedKind(p1, kind);
    if (!ran) {
      this.bufferedAction = { kind, expiresAt: this.time + 0.16 };
    } else {
      this.bufferedAction = null;
    }
  }

  private executeBufferedKind(
    fighter: SimFighter,
    kind: 'attack' | 'heavy' | 'skill0' | 'skill1' | 'skill2' | 'skill3' | 'dodge'
  ): boolean {
    if (kind === 'attack') return this.triggerPrimaryAttack(fighter);
    if (kind === 'heavy') return this.triggerHeavySkill(fighter);
    if (kind === 'skill0') return this.triggerSkillSlot(fighter, 0);
    if (kind === 'skill1') return this.triggerSkillSlot(fighter, 1);
    if (kind === 'skill2') return this.triggerSkillSlot(fighter, 2);
    if (kind === 'skill3') return this.triggerSkillSlot(fighter, 3);
    if (kind === 'dodge') return this.triggerDodge(fighter);
    return false;
  }

  private getPlayerDecks(avatar: AvatarConfig): CombatDeckSlot[] {
    if (Array.isArray(avatar.combatDecks) && avatar.combatDecks.length > 0) {
      return avatar.combatDecks;
    }
    const primary: PowerSlots = avatar.powerSlots || ['inferno_nova', 'holy_sanctuary', 'thunder_strike', 'shadow_blink'];
    const secondary: PowerSlots = avatar.secondaryPowerSlots || [primary[2], primary[3], primary[0], primary[1]];
    return [
      { id: 'deck_1', name: this.language === 'en' ? 'Deck 1' : 'طقم 1', powerSlots: primary },
      { id: 'deck_2', name: this.language === 'en' ? 'Deck 2' : 'طقم 2', powerSlots: secondary },
    ];
  }

  private getActiveSlots(fighter: SimFighter): PowerSlots {
    if (fighter.team === 'player1' && !fighter.isCompanion) {
      const decks = this.getPlayerDecks(fighter.avatar);
      const found = decks.find((d) => d.id === this.activeCombatDeckId) || decks[this.activeDeckIndex] || decks[0];
      if (found?.powerSlots) return found.powerSlots;
    }
    if (fighter.team === 'player1' && this.activeDeckIndex === 1 && fighter.avatar.secondaryPowerSlots) {
      return fighter.avatar.secondaryPowerSlots;
    }
    return fighter.avatar.powerSlots;
  }

  private isInSafeVillage(p1?: SimFighter | null): boolean {
    if (this.mode !== 'world_explore') return false;
    return p1 ? Boolean(isInSafeCity(p1.x, p1.z)) : false;
  }

  public getSwapBlockedReason(): string | null {
    const p1 = this.getPlayer1();
    if (!p1) return 'المقاتل غير جاهز.';
    if (this.isInSafeVillage(p1)) return null;
    if (p1.stunTimer > 0) return 'لا يمكن التبديل أثناء الصعق!';
    if (p1.staminaExhaustTimer > 0) return 'لا يمكن التبديل أثناء إرهاق الستامينا!';
    if (this.swapCharges <= 0) {
      return `نفدت شحنات التبديل (تُشحن خلال ${Math.max(1, Math.ceil(18 - this.swapRechargeTimer))}ث)`;
    }
    return null;
  }

  public swapSkillSlot(
    slotIdx: 0 | 1 | 2 | 3,
    powerId: PowerId,
    deckIdxOrId?: 0 | 1 | number | string
  ): { ok: boolean; reason?: string } {
    const p1 = this.getPlayer1();
    if (!p1) return { ok: false, reason: 'المقاتل غير جاهز.' };
    const inSafe = this.isInSafeVillage(p1);
    if (!inSafe) {
      const blocked = this.getSwapBlockedReason();
      if (blocked) {
        this.showBanner(blocked, 1.8);
        return { ok: false, reason: blocked };
      }
    }

    const decks = this.getPlayerDecks(p1.avatar).map((d) => ({ ...d, powerSlots: [...d.powerSlots] as PowerSlots }));
    let targetIdx = decks.findIndex((d) =>
      typeof deckIdxOrId === 'string'
        ? d.id === deckIdxOrId
        : typeof deckIdxOrId === 'number'
          ? false
          : d.id === this.activeCombatDeckId
    );
    if (targetIdx < 0 && typeof deckIdxOrId === 'number' && deckIdxOrId >= 0 && deckIdxOrId < decks.length) {
      targetIdx = deckIdxOrId;
    }
    if (targetIdx < 0) targetIdx = Math.max(0, decks.findIndex((d) => d.id === this.activeCombatDeckId));

    const targetDeckObj = decks[targetIdx] || decks[0];
    targetDeckObj.powerSlots[slotIdx] = powerId;

    const nextDeck0Slots = decks[0]?.powerSlots || p1.avatar.powerSlots;
    const nextDeck1Slots = decks[1]?.powerSlots || p1.avatar.secondaryPowerSlots || nextDeck0Slots;

    p1.avatar = {
      ...p1.avatar,
      combatDecks: decks,
      powerSlots: nextDeck0Slots,
      secondaryPowerSlots: nextDeck1Slots,
      powerId: nextDeck0Slots[0],
      secondaryPowerId: nextDeck0Slots[1],
    };

    if (!inSafe) {
      this.swapCharges = Math.max(0, this.swapCharges - 1);
    }
    const isEditingActiveDeck = targetDeckObj.id === this.activeCombatDeckId;
    if (isEditingActiveDeck) {
      const inheritedCd = Number(Math.max(p1.slotCooldowns[slotIdx] || 0, 1.5).toFixed(2));
      p1.slotCooldowns[slotIdx] = inheritedCd;
      if (slotIdx === 0) p1.powerCooldown = inheritedCd;
      if (slotIdx === 1) p1.secondaryCooldown = inheritedCd;
    }
    const pDef = resolvePowerDef(powerId, this.customSkills);
    this.showBanner(
      `${targetDeckObj.name} — خانة ${slotIdx + 1}: «${pDef.name}»${isEditingActiveDeck ? ` (انتظار ${Math.max(1.5, p1.slotCooldowns[slotIdx]).toFixed(1)}ث)` : ''}`,
      1.8
    );
    return { ok: true };
  }

  public setCombatDeckStance(deckId: string, stanceId: string) {
    const p1 = this.getPlayer1();
    if (!p1) return;
    const decks = this.getPlayerDecks(p1.avatar).map((d) =>
      d.id === deckId ? { ...d, stanceId } : d
    );
    p1.avatar = { ...p1.avatar, combatDecks: decks };
    if (deckId === this.activeCombatDeckId) {
      const sIdx = this.equippedMartialSlotIds.indexOf(stanceId);
      if (sIdx === 0 || sIdx === 1 || sIdx === 2) {
        this.activeStanceIndex = sIdx;
      }
    }
  }

  public syncCombatDecks(decks: CombatDeckSlot[], activeId?: string) {
    const p1 = this.getPlayer1();
    if (!p1 || !decks || decks.length === 0) return;
    const cloned = decks.map((d) => ({ ...d, powerSlots: [...d.powerSlots] as PowerSlots }));
    const nextActiveId =
      activeId && cloned.some((d) => d.id === activeId)
        ? activeId
        : cloned.some((d) => d.id === this.activeCombatDeckId)
          ? this.activeCombatDeckId
          : cloned[0].id;
    const idx = Math.max(0, cloned.findIndex((d) => d.id === nextActiveId));
    this.activeCombatDeckId = nextActiveId;
    this.activeDeckIndex = idx === 1 ? 1 : 0;
    const deck0 = cloned[0]?.powerSlots || p1.avatar.powerSlots;
    const deck1 = cloned[1]?.powerSlots || p1.avatar.secondaryPowerSlots || deck0;
    p1.avatar = {
      ...p1.avatar,
      combatDecks: cloned,
      activeCombatDeckId: nextActiveId,
      activeDeckIndex: this.activeDeckIndex,
      powerSlots: deck0,
      secondaryPowerSlots: deck1,
    };
  }

  public setCombatDeck(deckIdxOrId: 0 | 1 | number | string): 0 | 1 {
    const p1 = this.getPlayer1();
    if (!p1) return this.activeDeckIndex;
    const decks = this.getPlayerDecks(p1.avatar);
    let targetIdx =
      typeof deckIdxOrId === 'string'
        ? decks.findIndex((d) => d.id === deckIdxOrId)
        : Math.max(0, Math.min(decks.length - 1, deckIdxOrId));
    if (targetIdx < 0) targetIdx = 0;

    const chosen = decks[targetIdx];
    if (!chosen || (chosen.id === this.activeCombatDeckId && targetIdx === (this.activeDeckIndex as number))) {
      return this.activeDeckIndex;
    }

    this.activeCombatDeckId = chosen.id;
    this.activeDeckIndex = targetIdx === 1 ? 1 : 0;
    p1.avatar = {
      ...p1.avatar,
      activeDeckIndex: this.activeDeckIndex,
      activeCombatDeckId: chosen.id,
      combatDecks: decks,
    };
    if (chosen.stanceId) {
      const sIdx = this.equippedMartialSlotIds.indexOf(chosen.stanceId);
      if (sIdx === 0 || sIdx === 1 || sIdx === 2) {
        this.activeStanceIndex = sIdx;
      }
    }
    for (let i = 0; i < 4; i++) {
      p1.slotCooldowns[i] = Math.max(p1.slotCooldowns[i] || 0, 0.55);
    }
    p1.powerCooldown = p1.slotCooldowns[0];
    p1.secondaryCooldown = p1.slotCooldowns[1];
    audioSynth.playParry();
    const deckColors = ['#E6B85C', '#38BDF8', '#34D399', '#C084FC', '#F97316', '#F43F5E'];
    const deckColor = deckColors[targetIdx % deckColors.length];
    this.rings.push({
      x: p1.x,
      y: p1.y + 0.14,
      z: p1.z,
      radius: 0.4,
      maxRadius: 2.8,
      color: deckColor,
      alpha: 0.88,
      life: 0.35,
      maxLife: 0.35,
      growSpeed: 7.5,
    });
    this.spawnFloatingText(
      p1.x,
      p1.y + 2.4,
      p1.z,
      chosen.name,
      deckColor,
      1.12
    );
    this.showBanner(
      this.language === 'en' ? `Switched to ${chosen.name}!` : `تم التبديل الفوري إلى ${chosen.name}!`,
      1.4
    );
    this.opts.onToggleCombatDeck?.(this.activeDeckIndex);
    this.opts.onSelectCombatDeck?.(chosen.id);
    return this.activeDeckIndex;
  }

  public toggleCombatDeck(): 0 | 1 {
    const p1 = this.getPlayer1();
    if (!p1) return this.activeDeckIndex;
    const decks = this.getPlayerDecks(p1.avatar);
    const curIdx = Math.max(0, decks.findIndex((d) => d.id === this.activeCombatDeckId));
    const nextIdx = (curIdx + 1) % decks.length;
    return this.setCombatDeck(nextIdx);
  }

  public toggleLockOn() {
    const p1 = this.getPlayer1();
    if (!p1) return;
    if (this.lockedTargetId) {
      this.lockedTargetId = null;
      this.showBanner('تم إلغاء تثبيت الهدف', 1.2);
      return;
    }
    let bestId: string | null = null;
    let bestDist = 28;
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      const d = Math.hypot(m.x - p1.x, m.z - p1.z);
      if (d < bestDist) {
        bestDist = d;
        bestId = m.id;
      }
    }
    for (const f of this.fighters) {
      if (f.id === p1.id || f.team === p1.team || f.hp <= 0) continue;
      const d = Math.hypot(f.x - p1.x, f.z - p1.z);
      if (d < bestDist) {
        bestDist = d;
        bestId = f.id;
      }
    }
    if (bestId) {
      this.lockedTargetId = bestId;
      audioSynth.playParry();
      this.showBanner('تم تثبيت الهدف بنجاح', 1.2);
    } else {
      this.showBanner('لا يوجد هدف قريب لتثبيته', 1.2);
    }
  }

  private getLockedTarget(): { id: string; name: string; x: number; y: number; z: number; hp: number; maxHp: number; radius: number } | null {
    if (!this.lockedTargetId) return null;
    const m = this.monsters.find((x) => x.id === this.lockedTargetId && x.hp > 0);
    if (m) {
      const sc = (MONSTERS[m.archetype]?.scale || 1) * 1.15;
      return { id: m.id, name: m.name, x: m.x, y: m.y, z: m.z, hp: m.hp, maxHp: m.maxHp, radius: Math.max(1.1, sc) };
    }
    const f = this.fighters.find((x) => x.id === this.lockedTargetId && x.hp > 0);
    if (f) {
      return { id: f.id, name: f.name, x: f.x, y: f.y, z: f.z, hp: f.hp, maxHp: f.maxHp, radius: 1.05 };
    }
    this.lockedTargetId = null;
    return null;
  }

  private triggerJump(fighter: SimFighter): boolean {
    if (fighter.stunTimer > 0) return false;
    const groundY = this.getTerrainHeight(fighter.x, fighter.z);
    const canJumpNow = fighter.y <= groundY + 0.08 || fighter.coyoteTimer > 0;
    if (!canJumpNow) {
      fighter.jumpBufferTimer = 0.14;
      return false;
    }
    fighter.vy = (11.4 + Math.min(2.4, fighter.avatar.stats.agi * 0.08)) * fighter.statsDerived.jumpHeightMult;
    fighter.y = Math.max(fighter.y, groundY + 0.04);
    fighter.coyoteTimer = 0;
    fighter.jumpBufferTimer = 0;
    fighter.isAirborne = true;
    fighter.squash = 1.18;
    fighter.squashTimer = 0.16;
    if (fighter.team === 'player1') {
      audioSynth.playJump();
    }
    this.spawnBurst(fighter.x, groundY + 0.15, fighter.z, '#E2E8F0', 5);
    return true;
  }

  private handleInstantKeyPress(code: string) {
    if (this.paused || this.finished) return;
    const p1 = this.getPlayer1();
    const kb = this.keyBindings;
    if (p1 && p1.hp > 0) {
      if (code === kb.jump) this.triggerJump(p1);
      else if (code === kb.attack) this.queueOrRunPlayerAction('attack');
      else if (code === kb.heavy) this.queueOrRunPlayerAction('heavy');
      else if (code === kb.skill0) this.queueOrRunPlayerAction('skill0');
      else if (code === kb.skill1) this.queueOrRunPlayerAction('skill1');
      else if (code === kb.skill2) this.queueOrRunPlayerAction('skill2');
      else if (code === kb.skill3) this.queueOrRunPlayerAction('skill3');
      else if (code === kb.sprint) this.toggleSprint();
      else if (code === kb.dodge || (kb.dodge === 'ShiftLeft' && code === 'ShiftRight'))
        this.queueOrRunPlayerAction('dodge');
      else if (code === kb.interact) this.triggerInteract();
      else if (code === kb.lockOn) this.toggleLockOn();
      else if (code === kb.manaInfusion) this.toggleManaInfusion();
      else if (code === kb.energyTransmute) this.triggerEnergyTransmute();
      else if (code === kb.manaBreathing) this.toggleManaBreathing();
      else if (code === kb.eyeOfTruth) this.toggleEyeOfTruth();
      else if (code === kb.forbiddenConvert) this.triggerForbiddenConversion('blood_to_mana');
      else if (code === kb.martialNode0) this.switchMovementStance();
      else if (code === kb.martialNode1) this.switchMovementStance(1);
      else if (code === kb.martialNode2) this.switchMovementStance(2);
      else if (code === kb.quickSwap) this.opts.onOpenQuickSwap?.();
      else if (code === kb.swapDeck && this.mode !== 'pvp_local') this.toggleCombatDeck();
      else if (code === kb.sheatheWeapon && !(this.mode === 'pvp_local' && code === 'KeyL')) {
        this.toggleWeaponSheathe();
      }
      else if (code === kb.potion1) this.triggerConsumable('elixir_heal');
      else if (code === kb.potion2) this.triggerConsumable('scroll_energy');
      else if (code === kb.potion3) this.triggerConsumable('tonic_fury');
      else if (code === kb.potion4) {
        if ((this.localConsumables.stun_bomb || 0) > 0) this.triggerConsumable('stun_bomb');
        else if ((this.localConsumables.healing_ward || 0) > 0) this.triggerConsumable('healing_ward');
        else this.triggerConsumable('treasure_compass');
      }
      else if (code === 'Equal' || code === 'NumpadAdd') this.zoomCamera(-0.1);
      else if (code === 'Minus' || code === 'NumpadSubtract') this.zoomCamera(0.1);
    }
    if (this.mode === 'pvp_local') {
      const p2 = this.getPlayer2();
      if (p2 && p2.hp > 0) {
        if (code === 'KeyK') this.triggerPrimaryAttack(p2);
        else if (code === 'KeyL') this.triggerHeavySkill(p2);
        else if (code === 'KeyO') this.triggerSkillSlot(p2, 0);
        else if (code === 'KeyP') this.triggerDodge(p2);
      }
    }
  }

  public triggerPlayer1Action(
    action:
      | 'attack'
      | 'heavy'
      | 'power'
      | 'secondary'
      | 'skill0'
      | 'skill1'
      | 'skill2'
      | 'skill3'
      | 'dodge'
      | 'jump'
      | 'block_start'
      | 'block_end'
      | 'interact'
      | 'sprint'
      | 'lock_on'
      | 'swap_deck'
      | 'mana_infusion'
      | 'transmute'
      | 'mana_breathing'
      | 'eye_of_truth'
      | 'forbidden_convert'
      | 'switch_stance'
      | 'martial0'
      | 'martial1'
      | 'martial2'
      | 'sheathe_weapon'
  ) {
    if (this.paused || this.finished) return;
    const p1 = this.getPlayer1();
    if (!p1 || p1.hp <= 0) return;
    if (action === 'attack') this.queueOrRunPlayerAction('attack');
    else if (action === 'heavy') this.queueOrRunPlayerAction('heavy');
    else if (action === 'power' || action === 'skill0') this.queueOrRunPlayerAction('skill0');
    else if (action === 'secondary' || action === 'skill1') this.queueOrRunPlayerAction('skill1');
    else if (action === 'skill2') this.queueOrRunPlayerAction('skill2');
    else if (action === 'skill3') this.queueOrRunPlayerAction('skill3');
    else if (action === 'dodge') this.queueOrRunPlayerAction('dodge');
    else if (action === 'jump') this.triggerJump(p1);
    else if (action === 'interact') this.triggerInteract();
    else if (action === 'sprint') this.toggleSprint();
    else if (action === 'lock_on') this.toggleLockOn();
    else if (action === 'swap_deck') this.toggleCombatDeck();
    else if (action === 'sheathe_weapon') this.toggleWeaponSheathe();
    else if (action === 'mana_infusion') this.toggleManaInfusion();
    else if (action === 'transmute') this.triggerEnergyTransmute();
    else if (action === 'mana_breathing') this.toggleManaBreathing();
    else if (action === 'eye_of_truth') this.toggleEyeOfTruth();
    else if (action === 'forbidden_convert') this.triggerForbiddenConversion('blood_to_mana');
    else if (action === 'switch_stance' || action === 'martial0') this.switchMovementStance();
    else if (action === 'martial1') this.switchMovementStance(1);
    else if (action === 'martial2') this.switchMovementStance(2);
    else if (action === 'block_start') this.keys.add(this.keyBindings.block);
    else if (action === 'block_end') this.keys.delete(this.keyBindings.block);
  }

  public triggerInteract() {
    if (this.mode !== 'world_explore' || !this.nearbyInteractable) return;
    const p1 = this.getPlayer1();
    if (!p1) return;
    const target = this.nearbyInteractable;

    if (target.kind === 'chest') {
      const chestList = this.mode === 'world_explore' ? this.streamedChests : this.arena.worldChests || [];
      const chest = chestList.find((c) => c.id === target.targetId);
      if (!chest || this.openedChests.has(chest.id)) return;
      this.openedChests.add(chest.id);
      this.bonusMissionGold += chest.gold;
      this.opts.onOpenWorldChest?.(chest);
      audioSynth.playReward();
      this.spawnBurst(chest.x, this.getTerrainHeight(chest.x, chest.z) + 1.0, chest.z, '#E6B85C', 18);
      this.rings.push({
        x: chest.x,
        y: this.getTerrainHeight(chest.x, chest.z) + 0.12,
        z: chest.z,
        radius: 0.4,
        maxRadius: 3.6,
        color: '#E6B85C',
        alpha: 0.95,
        life: 0.48,
        maxLife: 0.48,
        growSpeed: 8,
      });
      const en = this.language === 'en';
      this.spawnFloatingText(
        chest.x,
        this.getTerrainHeight(chest.x, chest.z) + 2.5,
        chest.z,
        en ? `+${chest.gold} Gold & +${chest.gems} Gems` : `+${chest.gold} ذهب و +${chest.gems} جواهر`,
        '#FDE047',
        1.25
      );
      const chestLabel =
        chest.tier === 'mythic'
          ? en
            ? 'Mythic Chest'
            : 'الصندوق الأسطوري'
          : en
            ? 'Treasure Chest'
            : 'صندوق الكنز';
      this.showBanner(
        en
          ? `Opened ${chestLabel}! (+${chest.gold} Gold, +${chest.gems} Gems, +${chest.xp} XP)`
          : `فتحت ${chestLabel}! (+${chest.gold} ذهب، +${chest.gems} جواهر، +${chest.xp} خبرة)`,
        2.8
      );
    } else if (target.kind === 'node') {
      const nodeList = this.mode === 'world_explore' ? this.streamedNodes : this.arena.worldNodes || [];
      const node = nodeList.find((n) => n.id === target.targetId);
      if (!node || (this.nodeRespawns[node.id] || 0) > 0) return;
      const en = this.language === 'en';
      const nodeLabel = trEntity(this.language, node.kind, node.label);
      this.nodeRespawns[node.id] = 18.0;
      this.opts.onGatherNode?.(node.kind, node.label);
      audioSynth.playReward();
      this.spawnBurst(node.x, 1.0, node.z, '#34D399', 14);
      this.spawnFloatingText(node.x, 2.2, node.z, `+1 ${nodeLabel}`, '#34D399', 1.15);
      this.showBanner(
        en
          ? `Gathered: ${nodeLabel} (added to Resource Bag & Guild Contracts)`
          : `جمعت: ${nodeLabel} (أُضيف إلى حقيبة الموارد وعقود النقابة)`,
        2.4
      );
    } else if (target.kind === 'npc') {
      const npc =
        this.npcStates.find((n) => n.id === target.targetId) ||
        this.arena.worldNpcs?.find((n) => n.id === target.targetId);
      if (!npc) return;
      if (!this.knownNpcIds.has(npc.id)) {
        this.knownNpcIds.add(npc.id);
        this.opts.onMeetNpc?.(npc.id);
      }
      const en = this.language === 'en';
      const npcName = trEntity(this.language, npc.id, npc.name);
      const line = en ? trNpcLine(this.language, npc.id, npc.lines[0]) : npc.lines[this.npcLineIdx % npc.lines.length];
      this.npcLineIdx += 1;
      this.npcDialogue = en ? `${npcName}: "${line}"` : `${npcName}: «${line}»`;
      this.npcDialogueTimer = 6.0;
      const heal = Math.round(p1.maxHp * 0.25);
      p1.hp = Math.min(p1.maxHp, p1.hp + heal);
      p1.energy = p1.maxEnergy;
      audioSynth.playReward();
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.4,
        p1.z,
        en ? `${npcName}'s Blessing (+HP & Mana)` : `بركة ${npcName} (+صحة وطاقة)`,
        '#38BDF8',
        1.12
      );
      this.opts.onOpenNpcWork?.(npc.id);
    } else if (target.kind === 'portal' && target.arenaId) {
      audioSynth.playPower();
      this.opts.onWarpPortal?.(target.arenaId);
    } else if (target.kind === 'secret_boss') {
      const sb = SECRET_WORLD_BOSSES.find((b) => b.id === target.targetId);
      if (!sb || this.defeatedSecretBossIds.has(sb.id)) return;
      if (this.monsters.some((m) => m.secretBossId === sb.id && m.hp > 0)) return;
      const def = MONSTERS[sb.archetype] || MONSTERS.magma_boss;
      const bossHp = Math.round(def.maxHp * sb.hpMult);
      const sx = sb.x + 5.5;
      const sz = sb.z + 5.5;
      const sbName = trEntity(this.language, sb.id, sb.name);
      const sbTitle = trTitleLabel(this.language, sb.title);
      this.monsters.push({
        id: this.nextId('sboss'),
        archetype: sb.archetype,
        name: sbName,
        x: sx,
        y: this.getTerrainHeight(sx, sz),
        z: sz,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: Math.atan2(p1.x - sx, p1.z - sz),
        hp: bossHp,
        maxHp: bossHp,
        walkPhase: 0,
        attackTimer: 0,
        attackCooldown: 1.1,
        telegraphTimer: 0,
        telegraphMax: 0.72,
        telegraphRadius: 5.2,
        pendingStrike: false,
        hitFlash: 0,
        frozenTimer: 0,
        burningTimer: 0,
        shockedTimer: 0,
        stunTimer: 0,
        isBoss: true,
        flankSlot: 0,
        enraged: false,
        secretBossId: sb.id,
        dmgMult: sb.dmgMult,
      });
      audioSynth.playWorldEventHorn();
      this.addCameraShake(0.32, 0.42);
      this.rings.push({
        x: sx,
        y: 0.14,
        z: sz,
        radius: 0.8,
        maxRadius: 9.5,
        color: sb.accentColor,
        alpha: 0.98,
        life: 0.65,
        maxLife: 0.65,
        growSpeed: 14,
        isFusion: true,
        secondaryColor: '#FEF08A',
      });
      this.spawnBurst(sx, 1.8, sz, sb.accentColor, 26);
      this.showBanner(
        this.language === 'en'
          ? `Secret Boss Summoned: ${sbName} (${sbTitle})!`
          : `ظهر الزعيم السري: ${sbName} (${sbTitle})!`,
        3.6
      );
    } else if (target.kind === 'event_zone') {
      const evt = WORLD_EVENT_ZONES.find((z) => z.id === target.targetId);
      if (!evt || this.completedWorldEventIds.has(evt.id) || this.activeEventZone) return;
      this.activeEventZone = { def: evt, wave: 1, waveCount: evt.waveCount };
      this.spawnWorldEventWave(evt, 1);
      audioSynth.playWorldEventHorn();
      this.addCameraShake(0.24, 0.34);
      this.rings.push({
        x: evt.x,
        y: 0.14,
        z: evt.z,
        radius: 1.0,
        maxRadius: evt.radius,
        color: evt.color,
        alpha: 0.94,
        life: 0.65,
        maxLife: 0.65,
        growSpeed: 22,
        isFusion: true,
        secondaryColor: '#FFFFFF',
      });
      const evtName = trEntity(this.language, evt.id, evt.name);
      this.showBanner(
        this.language === 'en'
          ? `World Event Started: ${evtName} — Wave 1 of ${evt.waveCount}!`
          : `بدأ حدث القارة: ${evtName} — الموجة 1 من ${evt.waveCount}!`,
        3.4
      );
    } else if (target.kind === 'dungeon_gate' && target.dungeonId) {
      audioSynth.playWorldEventHorn();
      this.opts.onEnterDungeonGate?.(target.dungeonId);
    } else if (target.kind === 'building') {
      const safeCity = isInSafeCity(p1.x, p1.z);
      if (safeCity && this.bannedCities.has(safeCity.id)) {
        const en = this.language === 'en';
        this.showBanner(
          en
            ? `Banned from ${safeCity.nameEn}! Pay pardon at another city's Inn or Battle Hub.`
            : `أنت محظور من دخول مباني ${safeCity.nameAr}! ادفع الكفالة من نُزل مدينة أخرى أو الشاشة الرئيسية.`,
          3.2
        );
        return;
      }
      audioSynth.playReward();
      this.opts.onInteractBuilding?.(target.targetId);
    } else if (target.kind === 'temple') {
      audioSynth.playPower();
      this.opts.onInteractTemple?.(target.targetId as WorldTempleId);
    } else if (target.kind === 'replicator') {
      audioSynth.playPower();
      this.opts.onOpenReplicator?.(target.targetId);
    }
  }

  private spawnWorldEventWave(evt: WorldEventZoneDef, wave: number) {
    const pool: MonsterArchetype[] =
      evt.kind === 'ether_storm'
        ? ['frost_specter', 'wraith_knight', 'ash_stalker']
        : evt.kind === 'meteor_rift'
          ? ['ember_imp', 'obsidian_golem', 'ash_stalker']
          : ['wraith_knight', 'venom_crawler', 'obsidian_golem'];
    const count = 3 + wave;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + wave * 0.6;
      const mx = evt.x + Math.cos(ang) * 9.5;
      const mz = evt.z + Math.sin(ang) * 9.5;
      const arch = pool[(i + wave) % pool.length];
      const def = MONSTERS[arch] || MONSTERS.ash_stalker;
      const hp = Math.round(def.maxHp * (1 + wave * 0.22));
      const mName = trEntity(this.language, arch, def.name);
      this.monsters.push({
        id: this.nextId('evmon'),
        archetype: arch,
        name: `${mName} (${this.language === 'en' ? 'Event' : 'حدث'})`,
        x: mx,
        y: this.getTerrainHeight(mx, mz),
        z: mz,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: Math.random() * Math.PI * 2,
        hp,
        maxHp: hp,
        walkPhase: Math.random() * 5,
        attackTimer: 0,
        attackCooldown: 0.9 + Math.random() * 0.6,
        telegraphTimer: 0,
        telegraphMax: 0.72,
        telegraphRadius: def.isBoss ? 4.8 : 2.9,
        pendingStrike: false,
        hitFlash: 0,
        frozenTimer: 0,
        burningTimer: 0,
        shockedTimer: 0,
        stunTimer: 0,
        isBoss: def.isBoss,
        flankSlot: i % 5,
        enraged: false,
        eventZoneId: evt.id,
      });
    }
  }

  public setCartographyActive(active: boolean): boolean {
    const en = this.language === 'en';
    const p1 = this.getPlayer1();
    if (active && this.mode === 'world_explore' && (!p1 || p1.energy < 2)) {
      this.cartographyActive = false;
      this.opts.onToggleCartography?.(false);
      this.showBanner(
        en ? 'Need Mana to activate the Cartography Skill!' : 'تحتاج إلى مانا لتفعيل مهارة رسم الخريطة!',
        2.0
      );
      return false;
    }
    this.cartographyActive = active;
    this.opts.onToggleCartography?.(active);
    if (active && p1 && this.mode === 'world_explore') {
      this.updateOverworldStreaming(p1.x, p1.z, true);
      this.showBanner(
        en
          ? `Cartography Skill ON (-${WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec} Mana/s)`
          : `مهارة رسم الخريطة مفعّلة (-${WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec} مانا/ث)`,
        2.0
      );
    } else if (!active && this.mode === 'world_explore') {
      this.showBanner(
        en ? 'Cartography Skill OFF (0 Mana — Fog charting paused)' : 'مهارة رسم الخريطة مغلقة (0 مانا — توقف رسم الضباب)',
        1.8
      );
    }
    return true;
  }

  public setClaimedTemples(ids: string[]) {
    this.claimedTemples = new Set(ids);
  }

  public restorePlayerFull() {
    const p1 = this.getPlayer1();
    if (!p1) return;
    const en = this.language === 'en';
    p1.hp = p1.maxHp;
    p1.energy = p1.maxEnergy;
    p1.stamina = p1.maxStamina;
    p1.staminaExhaustTimer = 0;
    p1.burningTimer = 0;
    p1.frozenTimer = 0;
    p1.shockedTimer = 0;
    audioSynth.playReward();
    this.spawnBurst(p1.x, p1.y + 1.1, p1.z, '#FBBF24', 18);
    this.spawnFloatingText(
      p1.x,
      p1.y + 2.5,
      p1.z,
      en ? 'Inn Restored: 100% HP & Mana!' : 'استراحة النُزل: 100% صحة ومانا!',
      '#FBBF24',
      1.25
    );
  }

  public syncStorageContainers(bagItems: Record<string, number>, spatialItems: Record<string, number>) {
    this.localBagItems = { ...bagItems };
    this.localSpatialItems = { ...spatialItems };
    const keys: ConsumableId[] = [
      'elixir_heal',
      'scroll_energy',
      'tonic_fury',
      'stun_bomb',
      'healing_ward',
      'loot_elixir',
      'treasure_compass',
      'scroll_tp_random',
      'scroll_tp_targeted',
      'soul_elixir',
      'phoenix_soul_crystal',
    ];
    for (const k of keys) {
      this.localConsumables[k] = (this.localBagItems[k] || 0) + (this.localSpatialItems[k] || 0);
    }
  }

  public toggleManaBreathing(): boolean {
    const p1 = this.getPlayer1();
    const en = this.language === 'en';
    if (!p1) return false;
    if (!this.unlockedMentalSkills.includes('mana_sensing')) {
      this.showBanner(
        en
          ? 'Unlock «Mana Sensing» in the Mental Skills Tree first!'
          : 'افتح مهارة «استشعار المانا» من شجرة المهارات الذهنية أولاً!',
        2.0
      );
      return false;
    }
    this.manaBreathingActive = !this.manaBreathingActive;
    audioSynth.playPower();
    this.opts.onToggleManaBreathing?.(this.manaBreathingActive);
    this.showBanner(
      this.manaBreathingActive
        ? en
          ? 'Mana Breathing ON (10x Mana Regen!)'
          : 'تم تفعيل «تنفس المانا» (10x تجدد مانا!)'
        : en
          ? 'Mana Breathing OFF'
          : 'تم إيقاف تنفس المانا',
      1.8
    );
    return this.manaBreathingActive;
  }

  public toggleEyeOfTruth(): boolean {
    const p1 = this.getPlayer1();
    const en = this.language === 'en';
    if (!p1) return false;
    if (!this.unlockedMentalSkills.includes('eye_of_truth')) {
      this.showBanner(
        en
          ? 'Unlock «Eye of Truth» in the Mental Skills Tree first!'
          : 'افتح مهارة «عين الحقيقة» من شجرة المهارات الذهنية أولاً!',
        2.0
      );
      return false;
    }
    this.eyeOfTruthActive = !this.eyeOfTruthActive;
    audioSynth.playParry();
    this.opts.onToggleEyeOfTruth?.(this.eyeOfTruthActive);
    this.showBanner(
      this.eyeOfTruthActive
        ? en
          ? 'Eye of Truth ON — Enemy 4 Bars & Elemental Affinity Revealed'
          : 'عين الحقيقة مفعّلة — كشف الأشرطة الـ 4 والسمة العنصرية للعدو!'
        : en
          ? 'Eye of Truth OFF'
          : 'تم إغلاق عين الحقيقة',
      1.8
    );
    return this.eyeOfTruthActive;
  }

  public toggleWeaponSheathe(): boolean {
    const p1 = this.getPlayer1();
    const en = this.language === 'en';
    this.weaponSheathed = !this.weaponSheathed;
    if (p1) p1.weaponSheathed = this.weaponSheathed;
    audioSynth.playParry();
    this.opts.onToggleWeaponSheathe?.(this.weaponSheathed);
    if (p1) {
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.35,
        p1.z,
        this.weaponSheathed
          ? en
            ? 'Weapon Sheathed'
            : 'تم إخفاء السلاح'
          : en
            ? 'Weapon Drawn'
            : 'تم إشهار السلاح',
        this.weaponSheathed ? '#34D399' : '#F59E0B',
        1.05
      );
    }
    this.showBanner(
      this.weaponSheathed
        ? en
          ? 'Weapon Sheathed — Safe & stealthy inside cities.'
          : 'أخفيت سلاحك — تجوال آمن داخل المدن.'
        : en
          ? 'Weapon Drawn — Guards watch unsheathed blades in safe cities!'
          : 'أشهرت سلاحك — انتبه لحراس المدينة داخل المناطق الآمنة!',
      2.2
    );
    return this.weaponSheathed;
  }

  public triggerForbiddenConversion(mode: ForbiddenConversionMode = 'blood_to_mana'): boolean {
    const p1 = this.getPlayer1();
    const en = this.language === 'en';
    if (!p1 || p1.hp <= 0) return false;
    if (!this.unlockedMentalSkills.includes('forbidden_conversion')) {
      this.showBanner(
        en
          ? 'Unlock «Forbidden Conversion» in the Mental Skills Tree first!'
          : 'افتح مهارة «التحويل المحرم» من شجرة المهارات الذهنية أولاً!',
        2.0
      );
      return false;
    }
    const outcome = executeForbiddenConversion(
      mode,
      {
        blood: p1.hp,
        maxBlood: p1.maxHp,
        stamina: p1.stamina,
        maxStamina: p1.maxStamina,
        mana: p1.energy,
        maxMana: p1.maxEnergy,
        soul: p1.soul,
      },
      this.isInSafeVillage(p1)
    );
    if (!outcome.success) {
      this.showBanner(en ? outcome.summaryEn : outcome.summaryAr, 1.8);
      return false;
    }
    p1.hp = outcome.nextState.blood;
    p1.stamina = outcome.nextState.stamina;
    p1.energy = outcome.nextState.mana;
    p1.soul = outcome.nextState.soul;
    if (mode === 'blood_to_mana' || mode === 'blood_to_stamina') {
      p1.bloodDrainWarningTimer = 1.4;
    }
    audioSynth.playFusionCast();
    this.spawnBurst(p1.x, p1.y + 1.2, p1.z, '#F43F5E', 16);
    this.spawnFloatingText(p1.x, p1.y + 2.6, p1.z, en ? outcome.summaryEn : outcome.summaryAr, '#F43F5E', 1.2);
    this.showBanner(en ? outcome.summaryEn : outcome.summaryAr, 2.2);
    return true;
  }

  public getEquippedMartialCombos(): MartialComboSlot[] {
    return this.equippedMartialSlotIds.map((id, idx) => {
      const found = this.customMartialCombos.find((c) => c.id === id);
      return found || DEFAULT_MARTIAL_COMBOS[idx % DEFAULT_MARTIAL_COMBOS.length];
    });
  }

  private getActivePlayerStance(fighter: SimFighter): CompiledMartialAction | null {
    if (fighter.team !== 'player1' || fighter.isCompanion) return null;
    const combos = this.getEquippedMartialCombos();
    const slot = combos[this.activeStanceIndex] || combos[0];
    if (!slot) return null;
    const bodyLv = this.martialBodyLevels[slot.bodyPart] || 1;
    const thoughtLv =
      this.mentalSkillLevels.thought_acceleration ||
      (this.unlockedMentalSkills.includes('thought_acceleration') ? 1 : 0);
    return compileMartialCombo(slot, fighter.avatar.stats, bodyLv, thoughtLv);
  }

  public switchMovementStance(targetIdx?: 0 | 1 | 2): 0 | 1 | 2 {
    const nextIdx: 0 | 1 | 2 =
      typeof targetIdx === 'number'
        ? targetIdx
        : (((this.activeStanceIndex + 1) % 3) as 0 | 1 | 2);
    this.activeStanceIndex = nextIdx;
    const p1 = this.getPlayer1();
    const combos = this.getEquippedMartialCombos();
    const slot = combos[nextIdx] || combos[0];
    const en = this.language === 'en';
    if (p1 && slot) {
      const stanceLabel = en ? slot.nameEn : slot.nameAr;
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.55,
        p1.z,
        en ? `Stance ${nextIdx + 1}: ${stanceLabel}` : `وضعية ${nextIdx + 1}: ${stanceLabel}`,
        '#E6B85C',
        1.14
      );
      this.rings.push({
        x: p1.x,
        y: p1.y + 0.12,
        z: p1.z,
        radius: 0.45,
        maxRadius: 2.8,
        color: '#E6B85C',
        alpha: 0.78,
        life: 0.32,
        maxLife: 0.32,
        growSpeed: 7.5,
      });
      if (p1.hp > 0) audioSynth.playRollCombo();
    }
    return nextIdx;
  }

  public triggerMartialNode(slotIdx: 0 | 1 | 2): boolean {
    const p1 = this.getPlayer1();
    const en = this.language === 'en';
    if (!p1 || p1.hp <= 0 || (p1.paralysisTimer || 0) > 0 || p1.stunTimer > 0) return false;
    if (p1.martialCooldowns[slotIdx] > 0) return false;

    const combos = this.getEquippedMartialCombos();
    const slot = combos[slotIdx];
    if (!slot) return false;

    const bodyLv = this.martialBodyLevels[slot.bodyPart] || 1;
    const thoughtLv = this.mentalSkillLevels.thought_acceleration || (this.unlockedMentalSkills.includes('thought_acceleration') ? 1 : 0);
    const compiled = compileMartialCombo(slot, p1.avatar.stats, bodyLv, thoughtLv);

    const isCancelingCurrent =
      p1.activeMartial !== null ||
      p1.animState === 'attack' ||
      p1.animState === 'heavy' ||
      p1.animState === 'power';
    if (isCancelingCurrent && !compiled.canFrameCancel && !compiled.fluidCombo) {
      return false;
    }

    const extraCancelStam = isCancelingCurrent && compiled.canFrameCancel ? Math.round(compiled.staminaCost * 0.35) : 0;
    const totalStamCost = compiled.staminaCost + extraCancelStam;

    const spent = this.spendFighterResource(p1, 'stamina', totalStamCost);
    if (!spent.ok) return false;

    if (compiled.manaCost > 0) {
      this.spendFighterResource(p1, 'mana', compiled.manaCost);
    }

    // Face nearest/locked enemy cleanly
    const nearest = this.findNearestHostile(p1);
    if (nearest && nearest.dist < 11) {
      p1.yaw = Math.atan2(nearest.x - p1.x, nearest.z - p1.z);
    }

    p1.martialCooldowns[slotIdx] = compiled.cooldownSec;
    p1.activeMartial = compiled;
    p1.martialPhaseTimer = 0;
    p1.martialImpactApplied = false;
    p1.martialPart = compiled.bodyPart;
    p1.martialSpin360 = compiled.spin360;
    p1.martialPhase = 'startup';
    p1.martialTimer = 0;
    p1.animState = 'attack';
    p1.animTime = 0;

    // Immediate impulse from kinetic modifiers (Forward/Backward/Right/Left/Up)
    if (compiled.dashImpulse !== 0) {
      p1.vx += Math.sin(p1.yaw) * compiled.dashImpulse;
      p1.vz += Math.cos(p1.yaw) * compiled.dashImpulse;
    }
    if (compiled.sideImpulse !== 0) {
      p1.vx += Math.cos(p1.yaw) * compiled.sideImpulse;
      p1.vz -= Math.sin(p1.yaw) * compiled.sideImpulse;
    }
    if (compiled.liftY > 0.5 && !p1.isAirborne) {
      p1.vy = compiled.liftY;
      p1.isAirborne = true;
    }

    if (isCancelingCurrent && compiled.canFrameCancel) {
      this.spawnFloatingText(p1.x, p1.y + 2.6, p1.z, en ? 'FRAME CANCEL!' : 'إلغاء الإطارات!', '#38BDF8', 1.12);
    }

    // Sensory Identify perk (Eyes / Ears / Nose / Tongue)
    if (compiled.senseIdentify) {
      this.sensoryAlertTimer = 3.2;
      const nearbyCount = this.monsters.filter((m) => m.hp > 0 && Math.hypot(m.x - p1.x, m.z - p1.z) <= 22).length;
      this.sensoryNoteText = en
        ? `Sensory Pulse: ${nearbyCount} hostiles tracked within 22m`
        : `نبض حسي: تم رصد ${nearbyCount} هدفاً في نطاق 22م`;
      this.rings.push({
        x: p1.x,
        y: p1.y + 0.1,
        z: p1.z,
        radius: 0.6,
        maxRadius: 10.5,
        color: '#2DD4BF',
        alpha: 0.72,
        life: 0.42,
        maxLife: 0.42,
        growSpeed: 22,
      });
    }

    audioSynth.playSwing(compiled.speedMult);
    return true;
  }

  public toggleManaInfusion(): boolean {
    const p1 = this.getPlayer1();
    const en = this.language === 'en';
    if (!p1) return false;
    const hasVitalityRoot = this.unlockedMentalSkills.includes('vitality_root');
    if (!this.manaInfusionActive && !hasVitalityRoot && p1.energy < WORLD_MANA_STAMINA_LAWS.manaBladeCostPerHit) {
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.4,
        p1.z,
        en ? `Need ${WORLD_MANA_STAMINA_LAWS.manaBladeCostPerHit} Mana!` : `تحتاج ${WORLD_MANA_STAMINA_LAWS.manaBladeCostPerHit} مانا!`,
        '#38BDF8',
        1.0
      );
      return false;
    }
    this.manaInfusionActive = !this.manaInfusionActive;
    audioSynth.playPower();
    const activeAuraEl = this.unlockedMentalSkills.includes('aura_mastery')
      ? (this.auraMasteryElement || this.innateElement)
      : this.innateElement;
    const elColor = MATRIX_ELEMENTS[activeAuraEl].color;
    this.spawnBurst(p1.x, p1.y + 1.2, p1.z, this.manaInfusionActive ? elColor : '#94A3B8', 10);
    this.showBanner(
      this.manaInfusionActive
        ? en
          ? `Aura Blade Infusion ON (${MATRIX_ELEMENTS[activeAuraEl].nameEn} · -${WORLD_MANA_STAMINA_LAWS.manaBladeCostPerHit} Mana/hit)`
          : `هالة النصل مفعّلة (${MATRIX_ELEMENTS[activeAuraEl].nameAr} · -${WORLD_MANA_STAMINA_LAWS.manaBladeCostPerHit} مانا/ضربة)`
        : en
        ? 'Aura Blade Infusion OFF'
        : 'تم إيقاف هالة النصل',
      1.8
    );
    return this.manaInfusionActive;
  }

  public triggerEnergyTransmute(): boolean {
    const p1 = this.getPlayer1();
    const en = this.language === 'en';
    if (!p1 || p1.hp <= 0 || this.transmuteCooldown > 0) return false;

    const stamRatio = p1.stamina / Math.max(1, p1.maxStamina);
    const manaRatio = p1.energy / Math.max(1, p1.maxEnergy);
    const needStamina = p1.staminaExhaustTimer > 0 || stamRatio < manaRatio;

    if (needStamina && p1.energy >= WORLD_MANA_STAMINA_LAWS.transmuteManaCost && p1.stamina < p1.maxStamina * 0.98) {
      p1.energy = Math.max(0, p1.energy - WORLD_MANA_STAMINA_LAWS.transmuteManaCost);
      p1.stamina = Math.min(p1.maxStamina, p1.stamina + WORLD_MANA_STAMINA_LAWS.transmuteStaminaGain);
      p1.staminaExhaustTimer = 0;
      p1.staminaRegenDelayTimer = 0;
      this.transmuteCooldown = 2.5;
      audioSynth.playReward();
      this.spawnBurst(p1.x, p1.y + 1.2, p1.z, '#F59E0B', 14);
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.5,
        p1.z,
        en
          ? `+${WORLD_MANA_STAMINA_LAWS.transmuteStaminaGain} Stamina (-${WORLD_MANA_STAMINA_LAWS.transmuteManaCost} Mana)`
          : `+${WORLD_MANA_STAMINA_LAWS.transmuteStaminaGain} ستامينا (-${WORLD_MANA_STAMINA_LAWS.transmuteManaCost} مانا)`,
        '#F59E0B',
        1.15
      );
      return true;
    }

    if (p1.stamina >= WORLD_MANA_STAMINA_LAWS.transmuteStaminaCost && p1.energy < p1.maxEnergy * 0.98) {
      p1.stamina = Math.max(0, p1.stamina - WORLD_MANA_STAMINA_LAWS.transmuteStaminaCost);
      p1.staminaRegenDelayTimer = WORLD_MANA_STAMINA_LAWS.staminaRegenDelaySec;
      p1.energy = Math.min(p1.maxEnergy, p1.energy + WORLD_MANA_STAMINA_LAWS.transmuteManaGain);
      this.transmuteCooldown = 2.5;
      audioSynth.playPower();
      this.spawnBurst(p1.x, p1.y + 1.2, p1.z, '#38BDF8', 14);
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.5,
        p1.z,
        en
          ? `+${WORLD_MANA_STAMINA_LAWS.transmuteManaGain} Mana (-${WORLD_MANA_STAMINA_LAWS.transmuteStaminaCost} Stamina)`
          : `+${WORLD_MANA_STAMINA_LAWS.transmuteManaGain} مانا (-${WORLD_MANA_STAMINA_LAWS.transmuteStaminaCost} ستامينا)`,
        '#38BDF8',
        1.15
      );
      return true;
    }

    this.spawnFloatingText(
      p1.x,
      p1.y + 2.3,
      p1.z,
      en ? 'Resources Full / Insufficient to Transmute!' : 'الموارد ممتلئة أو غير كافية للتحويل!',
      '#94A3B8',
      0.95
    );
    return false;
  }

  public consumeManaForWhisperCrystal(cost = WORLD_MANA_STAMINA_LAWS.whisperCrystalManaCost): boolean {
    const p1 = this.getPlayer1();
    const en = this.language === 'en';
    if (!p1 || this.isInSafeVillage(p1)) return true;
    if (p1.energy < cost) {
      this.showBanner(
        en
          ? `Whisper Crystal needs ${cost} Mana outside Safe Cities!`
          : `بلورة الهمس الأثيرية تحتاج ${cost} مانا خارج المدن الآمنة!`,
        2.2
      );
      return false;
    }
    p1.energy = Math.max(0, p1.energy - cost);
    this.spawnBurst(p1.x, p1.y + 1.4, p1.z, '#38BDF8', 8);
    this.spawnFloatingText(p1.x, p1.y + 2.3, p1.z, `-${cost} ${en ? 'Mana (Crystal)' : 'مانا (همس)'}`, '#38BDF8', 0.95);
    return true;
  }

  public consumeSpatialMana(cost: number, reason: string): boolean {
    const en = this.language === 'en';
    const p1 = this.getPlayer1();
    if (cost <= 0) return true;
    if (!p1 || p1.energy < cost) {
      if (p1) {
        this.spawnFloatingText(
          p1.x,
          p1.y + 2.5,
          p1.z,
          en ? `Need ${cost} Mana!` : `تحتاج ${cost} مانا!`,
          '#38BDF8',
          1.05
        );
      }
      this.showBanner(
        en
          ? `Insufficient Mana (${Math.floor(p1?.energy || 0)}/${cost}) to use Spatial Storage in combat — use your Physical Bag (0 Mana)!`
          : `المانا غير كافية (${Math.floor(p1?.energy || 0)}/${cost}) لاستخدام المخزن الفراغي أثناء القتال — استخدم الحقيبة المادية (0 مانا)!`,
        2.4
      );
      return false;
    }
    p1.energy = Math.max(0, p1.energy - cost);
    this.spawnBurst(p1.x, p1.y + 1.2, p1.z, '#A855F7', 8);
    this.spawnFloatingText(p1.x, p1.y + 2.4, p1.z, `-${cost} ${en ? 'Mana' : 'مانا'} (${reason})`, '#C084FC', 1.0);
    return true;
  }

  public syncLocalConsumables(consumables: Record<ConsumableId, number>) {
    this.localConsumables = {
      ...this.localConsumables,
      ...consumables,
    };
  }

  public triggerConsumable(id: ConsumableId, preferredSource?: 'bag' | 'spatial'): boolean {
    if (this.paused || this.finished) return false;
    const en = this.language === 'en';
    if (this.activeModifiers.includes('no_potions')) {
      this.showBanner(
        en
          ? 'Risk Modifier "No Potions" blocks consumable use in this match!'
          : 'مُعدِّل المخاطرة «حظر الجرعات» يمنع استخدام الأدوات في هذه المعركة!',
        1.8
      );
      return false;
    }
    const p1 = this.getPlayer1();
    if (!p1 || p1.hp <= 0) return false;

    const bagQty = this.localBagItems[id] || 0;
    const spatialQty = this.localSpatialItems[id] || 0;
    const totalQty = Math.max(this.localConsumables[id] || 0, bagQty + spatialQty);
    if (totalQty <= 0) return false;

    let useSource: 'bag' | 'spatial';
    if (preferredSource === 'bag') {
      if (bagQty <= 0) return false;
      useSource = 'bag';
    } else if (preferredSource === 'spatial') {
      if (spatialQty <= 0) return false;
      useSource = 'spatial';
    } else {
      useSource = bagQty > 0 ? 'bag' : spatialQty > 0 ? 'spatial' : 'bag';
    }

    if (id === 'scroll_tp_random' || id === 'scroll_tp_targeted') {
      if (this.mode !== 'world_explore') {
        this.showBanner(
          en ? 'Teleport Scrolls can only be used in the Open World!' : 'لفائف الانتقال الآني تُستخدم في العالم المفتوح فقط!',
          1.9
        );
        return false;
      }
      if (id === 'scroll_tp_random' && p1.energy < 18 && !this.unlockedMentalSkills.includes('vitality_root')) {
        this.showBanner(
          en ? 'Need 18 Mana to activate Random Teleport Scroll!' : 'تحتاج إلى 18 مانا لتفعيل لفافة الانتقال العشوائي!',
          1.9
        );
        return false;
      }
    }

    if (useSource === 'spatial' && !this.isInSafeVillage(p1)) {
      const okMana = this.consumeSpatialMana(
        WORLD_MANA_STAMINA_LAWS.spatialTransferMana,
        en ? 'Spatial Use' : 'استخراج فراغي'
      );
      if (!okMana) return false;
    }

    if (this.opts.onConsumeItem && !this.opts.onConsumeItem(id, useSource)) {
      return false;
    }

    if (useSource === 'bag' && bagQty > 0) {
      this.localBagItems[id] = Math.max(0, bagQty - 1);
    } else if (useSource === 'spatial' && spatialQty > 0) {
      this.localSpatialItems[id] = Math.max(0, spatialQty - 1);
    }
    this.localConsumables[id] = Math.max(
      0,
      bagQty + spatialQty > 0
        ? (this.localBagItems[id] || 0) + (this.localSpatialItems[id] || 0)
        : (this.localConsumables[id] || 0) - 1
    );
    const def = CONSUMABLES[id];

    if (id === 'elixir_heal') {
      const amt = Math.round(p1.maxHp * 0.42);
      p1.hp = Math.min(p1.maxHp, p1.hp + amt);
      this.spawnFloatingText(p1.x, p1.y + 2.5, p1.z, en ? `+${amt} Royal Heal` : `+${amt} شفاء ملكي`, def.color, 1.2);
      audioSynth.playReward();
    } else if (id === 'scroll_energy') {
      p1.energy = p1.maxEnergy;
      p1.stamina = p1.maxStamina;
      p1.staminaExhaustTimer = 0;
      p1.slotCooldowns = [0, 0, 0, 0];
      p1.powerCooldown = 0;
      p1.secondaryCooldown = 0;
      this.spawnFloatingText(p1.x, p1.y + 2.5, p1.z, en ? 'Full Stamina & Mana!' : 'طاقة ومانا كاملة!', def.color, 1.2);
      audioSynth.playPower();
    } else if (id === 'tonic_fury') {
      p1.overdriveTimer = Math.max(p1.overdriveTimer, 6.5);
      p1.overdriveActive = true;
      this.spawnFloatingText(p1.x, p1.y + 2.5, p1.z, en ? 'Battle Fury!' : 'إكسير الغضب!', def.color, 1.25);
      audioSynth.playPower();
    } else if (id === 'stun_bomb') {
      const rad = 7.5;
      audioSynth.playFusionCast();
      this.addCameraShake(0.25, 0.35);
      for (const m of this.monsters) {
        if (m.hp > 0 && Math.hypot(m.x - p1.x, m.z - p1.z) <= rad) {
          m.stunTimer = Math.max(m.stunTimer, 2.8);
          m.shockedTimer = Math.max(m.shockedTimer, 2.5);
          this.damageMonster(p1, m, Math.round(p1.statsDerived.heavyDamage * 0.9), 8.5, true);
        }
      }
      for (const f of this.fighters) {
        if (f.id !== p1.id && f.team !== p1.team && f.hp > 0 && Math.hypot(f.x - p1.x, f.z - p1.z) <= rad) {
          f.stunTimer = Math.max(f.stunTimer, 2.2);
          this.damageFighter(p1, f, Math.round(p1.statsDerived.heavyDamage * 0.8), 8.0, true);
        }
      }
      this.spawnFloatingText(p1.x, p1.y + 2.5, p1.z, en ? 'Field Stun Bomb!' : 'قنبلة صعق ميدانية!', def.color, 1.25);
    } else if (id === 'healing_ward') {
      this.activeWards.push({
        id: this.nextId('ward'),
        ownerId: p1.id,
        team: p1.team,
        x: p1.x,
        y: p1.y,
        z: p1.z,
        radius: 5.5,
        life: 7.0,
        maxLife: 7.0,
        tickTimer: 0.25,
        healAmt: Math.round(p1.maxHp * 0.09),
      });
      audioSynth.playReward();
      this.spawnFloatingText(p1.x, p1.y + 2.5, p1.z, en ? 'Healing Ward Placed (7s)' : 'نُصب وتد الشفاء (7ث)', def.color, 1.2);
    } else if (id === 'loot_elixir') {
      this.lootElixirActive = true;
      audioSynth.playReward();
      this.spawnFloatingText(p1.x, p1.y + 2.5, p1.z, en ? 'Loot Blessing (+35%)!' : 'بركة الغنائم (+35%)!', def.color, 1.25);
    } else if (id === 'treasure_compass') {
      this.compassTimer = 10.0;
      p1.stamina = Math.min(p1.maxStamina, p1.stamina + 35);
      p1.energy = Math.min(p1.maxEnergy, p1.energy + 30);
      if (this.mode === 'world_explore') {
        const unopened = (this.arena.worldChests || []).filter((c) => !this.openedChests.has(c.id));
        if (unopened.length > 0) {
          unopened.sort((a, b) => Math.hypot(a.x - p1.x, a.z - p1.z) - Math.hypot(b.x - p1.x, b.z - p1.z));
          const target = unopened[0];
          const ang = Math.atan2(target.x - p1.x, target.z - p1.z);
          for (let s = 1; s <= 6; s++) {
            this.particles.push({
              x: p1.x + Math.sin(ang) * (s * 2.2),
              y: p1.y + 1.1,
              z: p1.z + Math.cos(ang) * (s * 2.2),
              vx: Math.sin(ang) * 3,
              vy: 0.6,
              vz: Math.cos(ang) * 3,
              size: 4.5,
              color: '#FDE047',
              alpha: 1,
              life: 1.8,
              maxLife: 1.8,
            });
          }
          const dist = Math.round(Math.hypot(target.x - p1.x, target.z - p1.z));
          this.showBanner(
            en
              ? `Treasure Compass: Nearest chest is ${dist}m along the golden trail!`
              : `بوصلة الكنوز: أقرب صندوق يبعد ${dist}م باتجاه الأثر الذهبي!`,
            3.0
          );
        } else {
          this.showBanner(
            en ? 'All chests opened — +25% Speed & Mana restored!' : 'كل الصناديق مفتوحة — سرعة +25% وتجديد طاقة!',
            2.0
          );
        }
      } else {
        this.spawnFloatingText(p1.x, p1.y + 2.5, p1.z, en ? 'Gale Speed + Energy!' : 'سرعة الرياح + طاقة!', def.color, 1.2);
      }
      audioSynth.playPower();
    } else if (id === 'scroll_tp_random') {
      this.spendFighterResource(p1, 'mana', 18);
      let destX = 0;
      let destZ = 14;
      let foundDry = false;
      const limitR = WORLD_ATLAS_RADIUS - 420;
      for (let attempt = 0; attempt < 28; attempt++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 450 + Math.random() * 1750;
        const cx = Math.max(-limitR, Math.min(limitR, p1.x + Math.cos(ang) * dist));
        const cz = Math.max(-limitR, Math.min(limitR, p1.z + Math.sin(ang) * dist));
        if (!isDeepWaterBlocked(cx, cz) && sampleAtlasPoint(cx, cz).elevation >= 0.08) {
          destX = Math.round(cx);
          destZ = Math.round(cz);
          foundDry = true;
          break;
        }
      }
      if (!foundDry && ATLAS_CITIES.length > 0) {
        const fallbackCity = ATLAS_CITIES[Math.floor(Math.random() * ATLAS_CITIES.length)];
        destX = fallbackCity.x;
        destZ = fallbackCity.z;
      }
      p1.x = destX;
      p1.z = destZ;
      p1.y = this.getTerrainHeight(destX, destZ);
      p1.vx = 0;
      p1.vz = 0;
      p1.stunTimer = Math.max(p1.stunTimer, 1.2);
      audioSynth.playFusionCast();
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.5,
        p1.z,
        en ? 'Unstable Warp! Dizzy (1.2s)' : 'انتقال عشوائي! دوار فراغي (1.2ث)',
        def.color,
        1.22
      );
      this.showBanner(
        en
          ? `Random Scroll warped you to (${destX}, ${destZ}) — 1.2s spatial dizziness!`
          : `أرسلتك اللفافة العشوائية إلى (${destX}, ${destZ}) — دوار فراغي لمدة 1.2ث!`,
        2.8
      );
    } else if (id === 'scroll_tp_targeted') {
      // Direct hotbar/bag activation performs a safe Imperial Sanctuary Return to Haven
      p1.x = 0;
      p1.z = 14;
      p1.y = this.getTerrainHeight(0, 14);
      p1.vx = 0;
      p1.vz = 0;
      p1.stunTimer = 0;
      p1.invulnTimer = Math.max(p1.invulnTimer, 3.0);
      p1.shieldTimer = Math.max(p1.shieldTimer, 3.0);
      p1.energy = Math.min(p1.maxEnergy, p1.energy + Math.round(p1.maxEnergy * 0.2));
      audioSynth.playReward();
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.6,
        p1.z,
        en ? 'Sanctuary Return · +20% Mana' : 'عودة إمبراطورية للملاذ · +20% مانا',
        def.color,
        1.25
      );
      this.showBanner(
        en
          ? 'Imperial Scroll activated: Clean Sanctuary Return + 3s Shield!'
          : 'تم تفعيل اللفافة المحدّدة: عودة فورية آمنة للملاذ الآمن + درع 3ث!',
        2.6
      );
    } else if (id === 'soul_elixir') {
      p1.soul = Math.min(p1.maxSoul, Number((p1.soul + 1.5).toFixed(2)));
      this.opts.onSyncSoul?.(p1.soul);
      audioSynth.playReward();
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.6,
        p1.z,
        en ? '+1.5 Pure Soul!' : '+1.5 روح نقية!',
        def.color,
        1.25
      );
    } else if (id === 'phoenix_soul_crystal') {
      p1.soul = p1.maxSoul;
      p1.hp = Math.min(p1.maxHp, p1.hp + Math.round(p1.maxHp * 0.25));
      p1.energy = Math.min(p1.maxEnergy, p1.energy + Math.round(p1.maxEnergy * 0.25));
      this.opts.onSyncSoul?.(p1.soul);
      audioSynth.playAchievementUnlock();
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.8,
        p1.z,
        en ? '100% Soul Restored!' : 'استعادة الروح 100%!',
        def.color,
        1.32
      );
    }

    this.spawnBurst(p1.x, p1.y + 1.1, p1.z, def.color, 14);
    this.rings.push({
      x: p1.x,
      y: p1.y + 0.1,
      z: p1.z,
      radius: 0.4,
      maxRadius: id === 'stun_bomb' ? 7.5 : 3.6,
      color: def.color,
      alpha: 0.9,
      life: 0.45,
      maxLife: 0.45,
      growSpeed: id === 'stun_bomb' ? 18 : 8.2,
    });
    return true;
  }

  private findNearestHostile(attacker: { id?: string; team: RenderFighter['team']; x: number; z: number }): {
    x: number;
    z: number;
    dist: number;
  } | null {
    if (attacker.team === 'player1') {
      const locked = this.getLockedTarget();
      if (locked) {
        return { x: locked.x, z: locked.z, dist: Math.hypot(locked.x - attacker.x, locked.z - attacker.z) };
      }
    }
    let best: { x: number; z: number; dist: number } | null = null;
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      const d = Math.hypot(m.x - attacker.x, m.z - attacker.z);
      if (!best || d < best.dist) best = { x: m.x, z: m.z, dist: d };
    }
    for (const f of this.fighters) {
      if (f.id === attacker.id || f.team === attacker.team || f.hp <= 0) continue;
      const d = Math.hypot(f.x - attacker.x, f.z - attacker.z);
      if (!best || d < best.dist) best = { x: f.x, z: f.z, dist: d };
    }
    return best;
  }

  private resolveManaBladeInfusion(
    fighter: SimFighter,
    weapon: (typeof WEAPONS)[WeaponId]
  ): { active: boolean; dmgMult: number; element: ElementalType | null; color: string | null; aborted: boolean } {
    if (fighter.team !== 'player1' || fighter.isCompanion || !this.manaInfusionActive) {
      return { active: false, dmgMult: 1.0, element: null, color: null, aborted: false };
    }
    const hasAuraMastery = this.unlockedMentalSkills.includes('aura_mastery');
    const matrixEl = hasAuraMastery ? (this.auraMasteryElement || this.innateElement) : this.innateElement;
    const affinityMod = evaluateElementalCast(
      matrixEl,
      WORLD_MANA_STAMINA_LAWS.manaBladeCostPerHit,
      this.innateElement,
      this.weakElement,
      this.unlockedForbiddenElements,
      this.unlockedMentalSkills,
      this.innateElements,
      this.soulArchetypeId
    );

    if (affinityMod.relation === 'forbidden_law_of_death') {
      const bloodStrikeCost = Math.max(4, Math.round(affinityMod.bloodBacklashCost * 0.45));
      if (fighter.soul >= 1) {
        this.spendFighterResource(fighter, 'soul', 1);
      }
      const bloodRes = this.spendFighterResource(fighter, 'blood', bloodStrikeCost);
      if (fighter.hp <= 0 || !bloodRes.ok) {
        return { active: false, dmgMult: 1.0, element: null, color: null, aborted: true };
      }
    } else {
      const manaCost = Math.max(2, Math.round(WORLD_MANA_STAMINA_LAWS.manaBladeCostPerHit * affinityMod.costMult));
      const hasVitalityRoot = this.unlockedMentalSkills.includes('vitality_root');
      if (!hasVitalityRoot && fighter.energy < manaCost) {
        this.manaInfusionActive = false;
        this.showBanner(
          this.language === 'en' ? 'Mana depleted — Mana Blade Infusion disabled' : 'نفدت المانا — تم إيقاف شحن النصل',
          1.6
        );
        return { active: false, dmgMult: 1.0, element: null, color: null, aborted: false };
      }
      const spent = this.spendFighterResource(fighter, 'mana', manaCost);
      if (!spent.ok || fighter.hp <= 0) {
        return { active: false, dmgMult: 1.0, element: null, color: null, aborted: true };
      }
    }

    const mapped = matrixToSkillElement(matrixEl);
    const element: ElementalType =
      mapped === 'frost'
        ? 'frost'
        : mapped === 'void'
        ? 'void'
        : mapped === 'fire' || mapped === 'lightning' || mapped === 'light' || mapped === 'earth'
        ? mapped
        : this.getWeaponElement(weapon.id);
    const auraLvBonus = hasAuraMastery ? 1 + ((this.mentalSkillLevels.aura_mastery || 1) - 1) * 0.08 : 0.88;
    return {
      active: true,
      dmgMult: Number((WORLD_MANA_STAMINA_LAWS.manaBladeDmgMult * affinityMod.damageMult * auraLvBonus).toFixed(2)),
      element,
      color: MATRIX_ELEMENTS[matrixEl].color,
      aborted: false,
    };
  }

  private triggerPrimaryAttack(fighter: SimFighter): boolean {
    const activeStance = this.getActivePlayerStance(fighter);
    const canEarlyCancel = Boolean(activeStance?.canFrameCancel && fighter.attackCooldown <= 0.14);
    if ((fighter.attackCooldown > 0 && !canEarlyCancel) || fighter.stunTimer > 0 || (fighter.paralysisTimer ?? 0) > 0 || fighter.dodgeTimer > 0) return false;
    if (fighter.isAirborne && fighter.y > this.getTerrainHeight(fighter.x, fighter.z) + 0.68 && !fighter.isAerialSlamming) {
      fighter.isAerialSlamming = true;
      fighter.vy = -24;
      fighter.animState = 'heavy';
      fighter.animTime = 0;
      fighter.attackCooldown = 0.35;
      audioSynth.playSwing(0.7);
      return true;
    }

    if (fighter.team === 'player1' && !fighter.isCompanion) {
      const primStamCost = Math.max(4, Math.round((activeStance?.staminaCost || 9) * 0.42));
      const stamRes = this.spendFighterResource(fighter, 'stamina', primStamCost);
      if (!stamRes.ok || fighter.hp <= 0) return false;
    }

    const weapon = WEAPONS[fighter.avatar.weaponId] || WEAPONS.vanguard_sword;
    const lockedOnly = fighter.team === 'player1' && !fighter.isCompanion && !this.autoLockOnAttack;
    const nearest = lockedOnly
      ? (() => {
          const lk = this.getLockedTarget();
          return lk ? { x: lk.x, z: lk.z, dist: Math.hypot(lk.x - fighter.x, lk.z - fighter.z) } : null;
        })()
      : this.findNearestHostile(fighter);
    if (nearest && nearest.dist < (weapon.isRanged ? 16 : 6.0)) {
      fighter.yaw = Math.atan2(nearest.x - fighter.x, nearest.z - fighter.z);
    }

    const rollChainBonus = fighter.dodgeChainTimer > 0;
    if (rollChainBonus) {
      fighter.dodgeChainTimer = 0;
    }

    // Active Mana Blade Infusion consumption & 12-Element Matrix evaluation
    const bladeInfusion = this.resolveManaBladeInfusion(fighter, weapon);
    if (bladeInfusion.aborted) return false;
    const manaBladeActive = bladeInfusion.active;
    const infusedElement = bladeInfusion.element;
    const infusedColor = bladeInfusion.color;

    fighter.comboStep = (fighter.comboStep + 1) % 3;
    const comboMult = fighter.comboStep === 2 ? 1.3 : 1.0;
    const overdriveMult = fighter.overdriveActive ? 1.55 : 1.0;
    const highGroundMult = fighter.onHighGround ? 1.12 : 1.0;
    const rollMult = rollChainBonus ? 1.15 : 1.0;
    const infusionMult = bladeInfusion.dmgMult;
    const stanceDmgMult = activeStance ? Math.max(0.85, Math.min(1.38, 0.84 + activeStance.damageMult * 0.16)) : 1.0;
    const stanceSpeedMult = activeStance ? Math.max(0.82, Math.min(1.32, 0.85 + activeStance.speedMult * 0.16)) : 1.0;
    const baseDmg =
      fighter.statsDerived.attackDamage *
      comboMult *
      overdriveMult *
      highGroundMult *
      rollMult *
      infusionMult *
      stanceDmgMult;
    const isCrit = Math.random() * 100 < fighter.statsDerived.critChance + (rollChainBonus ? 12 : 0) + (manaBladeActive ? 6 : 0);
    const dmg = Math.round(baseDmg * (isCrit ? fighter.statsDerived.critMult : 1));

    fighter.animState = 'attack';
    fighter.animTime = 0;
    fighter.martialPart = activeStance?.bodyPart;
    fighter.martialSpin360 = Boolean(activeStance?.spin360 && fighter.comboStep === 2);
    const fluidBonus = activeStance?.fluidCombo ? 0.86 : 1.0;
    fighter.attackCooldown = (fluidBonus / (weapon.attackSpeed * fighter.statsDerived.attackSpeedMult * stanceSpeedMult));

    if (fighter.team === 'player1' && !fighter.isCompanion) {
      this.lastWeaponStrikeRecord = { time: this.time, weaponId: weapon.id, isHeavy: false };
      if (this.lastElementSkillRecord && this.time - this.lastElementSkillRecord.time <= 1.5) {
        this.tryForgeWeaponElementSkill(fighter, weapon.id, this.lastElementSkillRecord.element);
      }
    }

    if (rollChainBonus && !weapon.isRanged) {
      fighter.vx += Math.sin(fighter.yaw) * 6.4;
      fighter.vz += Math.cos(fighter.yaw) * 6.4;
      audioSynth.playRollCombo();
      if (fighter.team === 'player1') {
        this.spawnFloatingText(
          fighter.x,
          fighter.y + 2.4,
          fighter.z,
          this.language === 'en' ? 'Roll Strike +15%!' : 'ضربة التفاف +15%!',
          '#38BDF8',
          1.08
        );
      }
    } else {
      audioSynth.playSwing(
        weapon.id === 'shadow_daggers' || weapon.id === 'chrono_twinblades' || weapon.id === 'crimson_wand' || weapon.id === 'eclipse_catalyst'
          ? 1.45
          : weapon.id === 'storm_hammer' || weapon.id === 'aegis_greatshield' || weapon.id === 'abyssal_greatsword' || weapon.id === 'immortal_prism_shield'
            ? 0.72
            : 1.0
      );
    }

    const slashCol = infusedColor || fighter.avatar.slashColor || weapon.energyColor;
    const attackElement = infusedElement || this.getWeaponElement(weapon.id);

    if (weapon.isRanged) {
      const speed =
        weapon.id === 'solar_bow'
          ? 23
          : weapon.id === 'crimson_wand' || weapon.id === 'eclipse_catalyst'
            ? 24
            : weapon.id === 'arcane_tome' || weapon.id === 'astral_grimoire'
              ? 18
              : 17;

      if (weapon.id === 'arcane_tome' || weapon.id === 'astral_grimoire') {
        [-0.12, 0.12].forEach((offset) => {
          const a = fighter.yaw + offset;
          this.projectiles.push({
            id: this.nextId('proj'),
            ownerId: fighter.id,
            team: fighter.team,
            x: fighter.x + Math.sin(a) * 0.9,
            y: fighter.y + 1.25,
            z: fighter.z + Math.cos(a) * 0.9,
            vx: Math.sin(a) * speed,
            vz: Math.cos(a) * speed,
            color: slashCol,
            coreColor: '#FFFFFF',
            radius: manaBladeActive ? 0.32 : 0.25,
            kind: 'orb',
            damage: Math.round(dmg * 0.62),
            knockback: weapon.knockback * 0.7 * fighter.statsDerived.knockbackMult,
            life: 1.4,
            homing: true,
            critical: isCrit,
            element: attackElement,
          });
        });
      } else {
        this.projectiles.push({
          id: this.nextId('proj'),
          ownerId: fighter.id,
          team: fighter.team,
          x: fighter.x + Math.sin(fighter.yaw) * 0.9,
          y: fighter.y + 1.25,
          z: fighter.z + Math.cos(fighter.yaw) * 0.9,
          vx: Math.sin(fighter.yaw) * speed,
          vz: Math.cos(fighter.yaw) * speed,
          color: slashCol,
          coreColor: '#FFFFFF',
          radius: (weapon.role === 'magic' || weapon.role === 'support' ? 0.32 : 0.22) * (manaBladeActive ? 1.25 : 1),
          kind: weapon.id === 'solar_bow' ? 'arrow' : 'orb',
          damage: dmg,
          knockback: weapon.knockback * fighter.statsDerived.knockbackMult,
          life: 1.45,
          homing:
            weapon.id === 'void_staff' ||
            weapon.id === 'astral_censer' ||
            weapon.id === 'eclipse_catalyst' ||
            weapon.id === 'phoenix_totem_staff',
          critical: isCrit,
          element: attackElement,
        });
      }
    } else {
      const forwardImpulse = 2.6 + (activeStance ? activeStance.dashImpulse * 0.32 : 0);
      fighter.vx += Math.sin(fighter.yaw) * forwardImpulse;
      fighter.vz += Math.cos(fighter.yaw) * forwardImpulse;
      if (activeStance?.sideImpulse) {
        fighter.vx += Math.cos(fighter.yaw) * activeStance.sideImpulse * 0.42;
        fighter.vz -= Math.sin(fighter.yaw) * activeStance.sideImpulse * 0.42;
      }
      const stanceReachMult = activeStance ? Math.max(0.85, Math.min(1.42, activeStance.reachMult)) : 1.0;
      const isFinisher360 =
        Boolean(activeStance?.spin360 && fighter.comboStep === 2) ||
        (weapon.id === 'soul_reaver_scythe' && fighter.comboStep === 2);

      this.slashes.push({
        x: fighter.x,
        y: fighter.y + 1.15 * fighter.avatar.heightScale,
        z: fighter.z,
        yaw: fighter.yaw,
        radius: weapon.range * (manaBladeActive ? 1.14 : 0.92) * stanceReachMult,
        arcSpread: isFinisher360
          ? Math.PI * 1.9
          : weapon.id === 'dragon_spear' || weapon.id === 'celestial_halberd'
            ? 0.95
            : 2.15,
        color: slashCol,
        alpha: 0.9,
        tilt: fighter.comboStep === 1 ? -0.48 : 0.48,
        life: isCrit ? 0.28 : 0.22,
        maxLife: isCrit ? 0.28 : 0.22,
        critical: isCrit,
      });

      this.applyMeleeHitCone(
        fighter,
        weapon.range * (manaBladeActive ? 1.15 : 1) * stanceReachMult,
        isFinisher360
          ? Math.PI
          : weapon.id === 'dragon_spear' || weapon.id === 'celestial_halberd'
            ? 0.72
            : 1.4,
        dmg,
        weapon.knockback * fighter.statsDerived.knockbackMult * (activeStance?.guardBreak ? 1.25 : 1),
        isCrit,
        attackElement
      );
    }
    return true;
  }

  private triggerHeavySkill(fighter: SimFighter): boolean {
    const activeStance = this.getActivePlayerStance(fighter);
    const canCancel = Boolean(activeStance?.canFrameCancel && fighter.heavyCooldown <= 0.14);
    if ((fighter.heavyCooldown > 0 && !canCancel) || fighter.stunTimer > 0 || (fighter.paralysisTimer ?? 0) > 0) return false;
    if (fighter.isAirborne && fighter.y > this.getTerrainHeight(fighter.x, fighter.z) + 0.65 && !fighter.isAerialSlamming) {
      fighter.isAerialSlamming = true;
      fighter.vy = -26;
      fighter.animState = 'heavy';
      fighter.animTime = 0;
      fighter.heavyCooldown = 0.85;
      audioSynth.playSwing(0.6);
      return true;
    }
    const stamCost = activeStance
      ? Math.max(12, Math.round((16 + activeStance.staminaCost) * 0.58))
      : 16;
    if (fighter.team === 'player1' && !fighter.isCompanion) {
      const spent = this.spendFighterResource(fighter, 'stamina', stamCost);
      if (!spent.ok) return false;
      if (activeStance && activeStance.manaCost > 0) {
        this.spendFighterResource(fighter, 'mana', Math.round(activeStance.manaCost * 0.5));
      }
    } else {
      if (fighter.staminaExhaustTimer > 0 || fighter.stamina < stamCost) return false;
      fighter.stamina = Math.max(0, fighter.stamina - stamCost);
      fighter.staminaRegenDelayTimer = WORLD_MANA_STAMINA_LAWS.staminaRegenDelaySec;
      if (fighter.stamina <= 0) fighter.staminaExhaustTimer = 1.25;
    }

    const weapon = WEAPONS[fighter.avatar.weaponId] || WEAPONS.vanguard_sword;
    const lockedOnlyHeavy = fighter.team === 'player1' && !fighter.isCompanion && !this.autoLockOnAttack;
    const nearest = lockedOnlyHeavy
      ? (() => {
          const lk = this.getLockedTarget();
          return lk ? { x: lk.x, z: lk.z, dist: Math.hypot(lk.x - fighter.x, lk.z - fighter.z) } : null;
        })()
      : this.findNearestHostile(fighter);
    if (nearest && nearest.dist < 15) {
      fighter.yaw = Math.atan2(nearest.x - fighter.x, nearest.z - fighter.z);
    }

    const bladeHeavy = this.resolveManaBladeInfusion(fighter, weapon);
    if (bladeHeavy.aborted) return false;
    const manaBladeHeavy = bladeHeavy.active;

    const overdriveMult = fighter.overdriveActive ? 1.55 : 1.0;
    const highGroundMult = fighter.onHighGround ? 1.12 : 1.0;
    const stanceHeavyDmgMult = activeStance ? Math.max(0.88, Math.min(1.52, 0.82 + activeStance.damageMult * 0.22)) : 1.0;
    const isCrit =
      Math.random() * 100 <
      fighter.statsDerived.critChance + 15 + (manaBladeHeavy ? 8 : 0) + (activeStance?.guardBreak ? 8 : 0);
    const dmg = Math.round(
      fighter.statsDerived.heavyDamage *
        overdriveMult *
        highGroundMult *
        stanceHeavyDmgMult *
        bladeHeavy.dmgMult *
        (isCrit ? fighter.statsDerived.critMult : 1)
    );

    fighter.animState = 'heavy';
    fighter.animTime = 0;
    fighter.martialPart = activeStance?.bodyPart;
    fighter.martialSpin360 = Boolean(activeStance?.spin360);
    const stanceCdMult = activeStance?.fluidCombo ? 0.84 : 1.0;
    fighter.heavyCooldown = 0.95 * (1 - fighter.statsDerived.cooldownReduction) * stanceCdMult;
    fighter.attackCooldown = activeStance?.canFrameCancel ? 0.14 : 0.28;

    if (activeStance) {
      if (activeStance.dashImpulse !== 0) {
        fighter.vx += Math.sin(fighter.yaw) * activeStance.dashImpulse * 0.65;
        fighter.vz += Math.cos(fighter.yaw) * activeStance.dashImpulse * 0.65;
      }
      if (activeStance.sideImpulse !== 0) {
        fighter.vx += Math.cos(fighter.yaw) * activeStance.sideImpulse * 0.65;
        fighter.vz -= Math.sin(fighter.yaw) * activeStance.sideImpulse * 0.65;
      }
      if (activeStance.liftY > 0.5 && !fighter.isAirborne) {
        fighter.vy = Math.max(fighter.vy, activeStance.liftY);
        fighter.isAirborne = true;
      }
      if (activeStance.guardBreak) {
        for (const m of this.monsters) {
          if (m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= weapon.range * 1.65) {
            m.stunTimer = Math.max(m.stunTimer, 1.1);
            m.telegraphTimer = 0;
          }
        }
      }
      if (activeStance.spin360) {
        this.rings.push({
          x: fighter.x,
          y: fighter.y + 0.14,
          z: fighter.z,
          radius: 0.5,
          maxRadius: weapon.range * 1.7,
          color: fighter.avatar.slashColor || weapon.energyColor,
          alpha: 0.88,
          life: 0.36,
          maxLife: 0.36,
          growSpeed: 12.5,
        });
      }
      if (activeStance.senseIdentify) {
        this.sensoryAlertTimer = 3.0;
        const nearbyCount = this.monsters.filter((m) => m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= 22).length;
        this.sensoryNoteText =
          this.language === 'en'
            ? `Sensory Pulse: ${nearbyCount} hostiles tracked within 22m`
            : `نبض حسي: تم رصد ${nearbyCount} هدفاً في نطاق 22م`;
      }
    }

    if (fighter.team === 'player1' && !fighter.isCompanion) {
      this.lastWeaponStrikeRecord = { time: this.time, weaponId: weapon.id, isHeavy: true };
      if (this.lastElementSkillRecord && this.time - this.lastElementSkillRecord.time <= 1.5) {
        this.tryForgeWeaponElementSkill(fighter, weapon.id, this.lastElementSkillRecord.element);
      }
    }

    audioSynth.playSwing(0.65);

    const weaponElement = bladeHeavy.element || this.getWeaponElement(weapon.id);
    const heavyColor = bladeHeavy.color || weapon.energyColor;
    if (weapon.id === 'solar_bow') {
      [-0.22, 0, 0.22].forEach((offset) => {
        const a = fighter.yaw + offset;
        this.projectiles.push({
          id: this.nextId('proj'),
          ownerId: fighter.id,
          team: fighter.team,
          x: fighter.x + Math.sin(a) * 0.9,
          y: fighter.y + 1.25,
          z: fighter.z + Math.cos(a) * 0.9,
          vx: Math.sin(a) * 24,
          vz: Math.cos(a) * 24,
          color: heavyColor,
          coreColor: '#FFFFFF',
          radius: 0.24,
          kind: 'arrow',
          damage: dmg,
          knockback: 4.5,
          life: 1.35,
          homing: false,
          critical: isCrit,
          element: weaponElement,
        });
      });
    } else if (weapon.role === 'magic') {
      const cx = nearest && nearest.dist < 11 ? nearest.x : fighter.x + Math.sin(fighter.yaw) * 4.5;
      const cz = nearest && nearest.dist < 11 ? nearest.z : fighter.z + Math.cos(fighter.yaw) * 4.5;
      if (weapon.id === 'crimson_wand') {
        this.lightnings.push({ x: cx, z: cz, color: weapon.energyColor, alpha: 1, seed: Math.random() * 99, life: 0.36, maxLife: 0.36 });
      }
      this.rings.push({
        x: cx,
        y: this.getTerrainHeight(cx, cz) + 0.1,
        z: cz,
        radius: 0.5,
        maxRadius: 4.9,
        color: weapon.energyColor,
        alpha: 0.92,
        life: 0.42,
        maxLife: 0.42,
        growSpeed: 11.2,
      });
      this.applyRadialDamage(fighter, cx, cz, 4.9, dmg, 7.5, isCrit, weaponElement);
      this.spawnBurst(cx, 1.0, cz, weapon.energyColor, 14);
    } else if (weapon.role === 'support') {
      // Support heavy skill heals & restores energy/shield + radial light pulse
      const healAmt = Math.round(fighter.maxHp * 0.16);
      fighter.hp = Math.min(fighter.maxHp, fighter.hp + healAmt);
      fighter.energy = Math.min(fighter.maxEnergy, fighter.energy + 10);
      if (weapon.id === 'astral_censer') {
        fighter.shieldTimer = Math.max(fighter.shieldTimer, 3.0);
        fighter.shieldActive = true;
      }
      this.spawnFloatingText(
        fighter.x,
        fighter.y + 2.4,
        fighter.z,
        this.language === 'en' ? `+${healAmt} Support Heal` : `+${healAmt} شفاء ودعم`,
        weapon.energyColor,
        1.15
      );
      this.rings.push({
        x: fighter.x,
        y: fighter.y + 0.1,
        z: fighter.z,
        radius: 0.5,
        maxRadius: 4.8,
        color: weapon.energyColor,
        alpha: 0.92,
        life: 0.45,
        maxLife: 0.45,
        growSpeed: 10.5,
      });
      this.applyRadialDamage(fighter, fighter.x, fighter.z, 4.8, dmg, 7.0, isCrit, weaponElement);
      this.spawnBurst(fighter.x, fighter.y + 1.2, fighter.z, weapon.energyColor, 14);
    } else if (weapon.role === 'defense') {
      // Shield bash + shockwave + brief stun on enemies!
      fighter.vx += Math.sin(fighter.yaw) * 6.5;
      fighter.vz += Math.cos(fighter.yaw) * 6.5;
      const rad = 4.6;
      this.rings.push({
        x: fighter.x,
        y: fighter.y + 0.1,
        z: fighter.z,
        radius: 0.6,
        maxRadius: rad,
        color: weapon.energyColor,
        alpha: 0.92,
        life: 0.4,
        maxLife: 0.4,
        growSpeed: 11.5,
      });
      for (const m of this.monsters) {
        if (m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= rad + 0.6) {
          m.stunTimer = Math.max(m.stunTimer, 1.6);
        }
      }
      for (const f of this.fighters) {
        if (f.id !== fighter.id && f.team !== fighter.team && f.hp > 0 && Math.hypot(f.x - fighter.x, f.z - fighter.z) <= rad + 0.6) {
          f.stunTimer = Math.max(f.stunTimer, 1.1);
        }
      }
      this.applyRadialDamage(fighter, fighter.x, fighter.z, rad, dmg, weapon.knockback * 1.35, isCrit, weaponElement);
      if (fighter.team === 'player1') this.addCameraShake(0.18, 0.3);
    } else {
      // Heavy melee leap cleave / hammer quake / spear lunge
      fighter.vx += Math.sin(fighter.yaw) * 7.2;
      fighter.vz += Math.cos(fighter.yaw) * 7.2;
      if (weapon.id === 'storm_hammer' || weapon.id === 'vanguard_sword' || weapon.id === 'abyssal_greatsword') {
        fighter.vy = 5.4; // Luxurious 3D airborne leap strike!
      }
      const stanceHeavyReach = activeStance ? Math.max(0.88, Math.min(1.4, activeStance.reachMult)) : 1.0;
      const radius = (weapon.id === 'storm_hammer' || weapon.id === 'abyssal_greatsword' ? 4.8 : weapon.range * 1.32) * stanceHeavyReach;
      const isHeavy360 =
        Boolean(activeStance?.spin360) ||
        weapon.id === 'storm_hammer' ||
        weapon.id === 'soul_reaver_scythe' ||
        weapon.id === 'abyssal_greatsword';
      this.slashes.push({
        x: fighter.x,
        y: fighter.y + 1.15,
        z: fighter.z,
        yaw: fighter.yaw,
        radius,
        arcSpread: isHeavy360 ? Math.PI * 1.9 : 2.65,
        color: heavyColor,
        alpha: 0.96,
        tilt: 0.18,
        life: isCrit ? 0.38 : 0.32,
        maxLife: isCrit ? 0.38 : 0.32,
        critical: isCrit,
      });
      if (isHeavy360) {
        this.rings.push({
          x: fighter.x,
          y: fighter.y + 0.08,
          z: fighter.z,
          radius: 0.6,
          maxRadius: radius + 0.4,
          color: heavyColor,
          alpha: 0.9,
          life: 0.38,
          maxLife: 0.38,
          growSpeed: 12,
        });
        this.applyRadialDamage(fighter, fighter.x, fighter.z, radius + 0.4, dmg, weapon.knockback * 1.3, isCrit, weaponElement);
      } else {
        this.applyMeleeHitCone(fighter, radius, 1.85, dmg, weapon.knockback * 1.4, isCrit, weaponElement);
      }
      if (fighter.team === 'player1') this.addCameraShake(0.16, 0.28);
    }

    if (this.mode === 'pvp_online' && fighter.team === 'player1') {
      this.opts.onOnlineVfxSend?.({
        kind: 'heavy',
        x: fighter.x,
        z: fighter.z,
        color: weapon.energyColor,
        radius: 4.0,
      });
    }
    return true;
  }

  private triggerSkillSlot(fighter: SimFighter, slotIdx: 0 | 1 | 2 | 3): boolean {
    const en = this.language === 'en';
    if (fighter.team === 'player1' && slotIdx >= this.unlockedSkillSlots) {
      this.showBanner(
        en
          ? `Slot ${slotIdx + 1} is locked! Unlock a new skill slot in the Constellation Network.`
          : `الخانة ${slotIdx + 1} مقفلة! اشترِ خانة جديدة من شبكة المهارات لزيادة المهارات النشطة.`,
        2.0
      );
      return false;
    }

    const slots = this.getActiveSlots(fighter);
    const powerId: PowerId =
      slots?.[slotIdx] || (slotIdx === 0 ? fighter.avatar.powerId : fighter.avatar.secondaryPowerId);
    const power = resolvePowerDef(powerId, fighter.team === 'player1' ? this.customSkills : undefined);
    const skillLv = fighter.team === 'player1' ? (this.powerLevels[powerId] || 1) : 1;
    const netBonus = fighter.team === 'player1' ? computeSkillNetworkBonuses(this.unlockedNetworkNodes) : null;
    const rune: SkillRuneId = fighter.team === 'player1' ? (this.equippedRunes[powerId] || 'standard') : 'standard';

    const runeCostMult = rune === 'expand' ? 1.15 : rune === 'haste' ? 0.78 : 1.0;
    const runeRadMult = rune === 'expand' ? 1.25 : 1.0;
    const runeCdMult = rune === 'haste' ? 0.75 : 1.0;

    const effEnergyCost = Math.max(8, Math.round(power.energyCost * (netBonus ? netBonus.energyCostMult : 1) * runeCostMult));
    const effRadius = Number(
      (
        power.radius *
        (1 + (skillLv - 1) * 0.08) *
        (netBonus ? netBonus.radiusMult : 1) *
        fighter.statsDerived.powerRadiusMult *
        runeRadMult
      ).toFixed(2)
    );

    const cd = fighter.slotCooldowns[slotIdx];
    if (cd > 0 || fighter.stunTimer > 0 || (fighter.paralysisTimer ?? 0) > 0) return false;
    if (power.id === 'mind_overclock' && fighter.team === 'player1' && this.mindOverclockUsesLeft <= 0) {
      this.spawnFloatingText(
        fighter.x,
        fighter.y + 2.4,
        fighter.z,
        en ? 'Mind Overclock out of charges!' : 'انتهت شحنات تسريع التفكير!',
        '#F59E0B',
        1.05
      );
      this.showBanner(
        en
          ? 'Reached Mental Time Overclock limit (2/2) for this wave!'
          : 'وصلت للحد الأقصى لمهارة «تسريع التفكير الذهني» (2/2) في هذه الموجة!',
        2.0
      );
      return false;
    }

    // V0.008 Unified Node Blueprint & 12-Element Affinity / Law of Death Check
    const resolvedBpMeta =
      power.blueprintMeta ||
      resolveSkillBlueprintMeta(
        power,
        fighter.team === 'player1' ? this.customSkills : undefined,
        fighter.avatar.stats
      );
    const matrixEl = resolvedBpMeta?.matrixElement || mapSkillElementToMatrix(power.element);
    const affinityMod = fighter.team === 'player1' && !fighter.isCompanion
      ? evaluateElementalCast(
          matrixEl,
          effEnergyCost,
          this.innateElement,
          this.weakElement,
          this.unlockedForbiddenElements,
          this.unlockedMentalSkills,
          this.innateElements,
          this.soulArchetypeId
        )
      : { element: matrixEl, isForbidden: false, relation: 'neutral' as const, costMult: 1, damageMult: 1, bloodBacklashCost: 0, soulBacklashCost: 0 };

    const finalManaCost = Math.round(effEnergyCost * affinityMod.costMult);
    if (affinityMod.relation === 'forbidden_law_of_death' && fighter.team === 'player1' && !fighter.isCompanion) {
      this.showBanner(
        en
          ? `LAW OF DEATH: Casting ${MATRIX_ELEMENTS[matrixEl].nameEn} without affinity drains Blood (-${affinityMod.bloodBacklashCost}) & Soul (-${affinityMod.soulBacklashCost})!`
          : `قانون الموت للمحرمات: استدعاء ${MATRIX_ELEMENTS[matrixEl].nameAr} بلا سمة استنزف الدم (-${affinityMod.bloodBacklashCost}) والروح (-${affinityMod.soulBacklashCost})!`,
        2.6
      );
      this.spendFighterResource(fighter, 'soul', affinityMod.soulBacklashCost);
      const bloodRes = this.spendFighterResource(fighter, 'blood', affinityMod.bloodBacklashCost);
      if (fighter.hp <= 0 || !bloodRes.ok) return false;
    } else if (fighter.team === 'player1' && !fighter.isCompanion) {
      // Mental Tree: Order (purges negative effects) & Psychic (interrupts nearby telegraphs)
      if (this.unlockedMentalSkills.includes('order_law')) {
        fighter.burningTimer = 0;
        fighter.frozenTimer = 0;
        fighter.shockedTimer = 0;
      }
      if (this.unlockedMentalSkills.includes('psychic_assault')) {
        for (const m of this.monsters) {
          if (m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= effRadius + 2) {
            m.telegraphTimer = 0;
            m.mana = Math.max(0, (m.mana || 0) - 25);
          }
        }
      }
      if (this.unlockedMentalSkills.includes('gravity_bend')) {
        for (const m of this.monsters) {
          if (m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= effRadius + 3.5) {
            m.x += (fighter.x - m.x) * 0.28;
            m.z += (fighter.z - m.z) * 0.28;
          }
        }
      }
      const manaSpentRes = this.spendFighterResource(fighter, 'mana', finalManaCost);
      if (!manaSpentRes.ok && fighter.hp <= 0) return false;
    } else {
      if (fighter.energy < finalManaCost) return false;
      fighter.energy -= finalManaCost;
    }

    if (resolvedBpMeta?.staminaCost && resolvedBpMeta.staminaCost > 0 && fighter.team === 'player1' && !fighter.isCompanion) {
      const stamRes = this.spendFighterResource(fighter, 'stamina', resolvedBpMeta.staminaCost);
      if (!stamRes.ok && (fighter.hp <= 0 || (fighter.paralysisTimer ?? 0) > 0)) return false;
    }

    const bpSiphon = resolvedBpMeta?.siphonPct || 0;
    if (rune === 'siphon' || bpSiphon > 0 || (fighter.team === 'player1' && this.unlockedMentalSkills.includes('blood_control'))) {
      const pct = Math.max(rune === 'siphon' ? 0.1 : 0.05, bpSiphon);
      const siphonHeal = Math.round(fighter.maxHp * pct);
      fighter.hp = Math.min(fighter.maxHp, fighter.hp + siphonHeal);
      fighter.stamina = Math.min(fighter.maxStamina, fighter.stamina + 12);
    }

    const soulCdMult = fighter.team === 'player1' && !fighter.isCompanion
      ? getSoulArchetype(this.soulArchetypeId).cooldownMult
      : 1.0;
    const cdFactor = Math.max(
      0.32,
      (1 - fighter.statsDerived.cooldownReduction - (netBonus ? netBonus.cdrMult : 0) - (skillLv - 1) * 0.06) * runeCdMult * soulCdMult
    );
    const effCd = Math.max(0.35, power.cooldown * cdFactor);
    fighter.slotCooldowns[slotIdx] = effCd;
    if (slotIdx === 0) fighter.powerCooldown = effCd;
    if (slotIdx === 1) fighter.secondaryCooldown = effCd;

    fighter.animState = 'power';
    fighter.animTime = 0;

    const highGroundMult = fighter.onHighGround ? 1.12 : 1.0;
    const lvMult = 1 + (skillLv - 1) * 0.18;
    const netDmgMult = netBonus ? netBonus.dmgMult : 1;
    const fusionBonusMult = power.isFusion && netBonus ? netBonus.fusionMult : 1;
    const chaosMult = fighter.team === 'player1' && this.unlockedMentalSkills.includes('chaos_entropy') ? 1.28 : 1.0;
    const scaledDmg = Math.round(
      power.damage * fighter.statsDerived.powerScale * highGroundMult * lvMult * netDmgMult * fusionBonusMult * affinityMod.damageMult * chaosMult
    );
    if (power.isFusion) {
      audioSynth.playFusionCast();
      if (fighter.team === 'player1') {
        this.fusionCasts += 1;
        this.opts.onFusionCast?.();
        this.addCameraShake(0.32, 0.44);
      }
      this.rings.push({
        x: fighter.x,
        y: fighter.y + 0.12,
        z: fighter.z,
        radius: 0.8,
        maxRadius: effRadius * 1.08,
        color: power.color,
        alpha: 0.96,
        life: 0.58,
        maxLife: 0.58,
        growSpeed: effRadius * 2.35,
        isFusion: true,
        secondaryColor: power.secondaryColor || '#FDE047',
      });
    } else {
      audioSynth.playPower();
      if (fighter.team === 'player1') this.addCameraShake(0.22, 0.34);
    }

    if (resolvedBpMeta && fighter.team === 'player1' && !fighter.isCompanion) {
      if (resolvedBpMeta.bodyPart) {
        fighter.martialPart = resolvedBpMeta.bodyPart;
      }
      if (resolvedBpMeta.stabilizerRef) {
        this.rings.push({
          x: fighter.x,
          y: fighter.y + 0.16,
          z: fighter.z,
          radius: 0.42,
          maxRadius: effRadius * 0.85,
          color: '#2DD4BF',
          alpha: 0.85,
          life: 0.4,
          maxLife: 0.4,
          growSpeed: effRadius * 2.0,
        });
      }
      if (resolvedBpMeta.guardBreak) {
        for (const m of this.monsters) {
          if (m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= effRadius + 1.1) {
            m.stunTimer = Math.max(m.stunTimer, 0.95);
          }
        }
      }
      if (resolvedBpMeta.kineticModifiers.includes('up_lift')) {
        fighter.vy = Math.max(fighter.vy, 4.6);
      }
      if (resolvedBpMeta.kineticModifiers.includes('backward_retreat')) {
        fighter.vx -= Math.sin(fighter.yaw) * 7.2;
        fighter.vz -= Math.cos(fighter.yaw) * 7.2;
      }
    }

    this.executeUnifiedNodeSkill(fighter, power, resolvedBpMeta, effRadius, scaledDmg);

    if (power.element) {
      this.applyElementalSkillArea(fighter, power.element, effRadius, scaledDmg);
      if (fighter.team === 'player1' && !fighter.isCompanion) {
        this.lastElementSkillRecord = { time: this.time, element: power.element, powerId: power.id };
        if (
          (this.lastWeaponStrikeRecord && this.time - this.lastWeaponStrikeRecord.time <= 1.5) ||
          this.manaInfusionActive
        ) {
          this.tryForgeWeaponElementSkill(fighter, fighter.avatar.weaponId, power.element);
        }
      }
    }

    if (this.mode === 'pvp_online' && fighter.team === 'player1') {
      this.opts.onOnlineVfxSend?.({
        kind: power.id,
        x: fighter.x,
        z: fighter.z,
        color: power.color,
        radius: effRadius,
      });
    }
    return true;
  }

  private tryForgeWeaponElementSkill(fighter: SimFighter, weaponId: WeaponId, element: SkillElement) {
    const forged = forgeWeaponElementSkill(weaponId, element, this.language);
    if (this.forgedSkillIdsSession.has(forged.id) || this.customSkills.some((s) => s.id === forged.id)) {
      return;
    }
    this.forgedSkillIdsSession.add(forged.id);
    this.customSkills = [...this.customSkills, forged];
    this.forgedCountSession += 1;
    this.opts.onForgeCombatSkill?.(forged);
    audioSynth.playAchievementUnlock();
    this.rings.push({
      x: fighter.x,
      y: fighter.y + 0.15,
      z: fighter.z,
      radius: 0.5,
      maxRadius: 6.2,
      color: forged.color,
      alpha: 0.98,
      life: 0.65,
      maxLife: 0.65,
      growSpeed: 13.5,
      isFusion: true,
      secondaryColor: '#FDE047',
    });
    this.spawnBurst(fighter.x, fighter.y + 1.5, fighter.z, '#FDE047', 22);
    const en = this.language === 'en';
    this.spawnFloatingText(
      fighter.x,
      fighter.y + 3.0,
      fighter.z,
      en ? `★ Skill Forged: ${forged.name}!` : `★ ابتكار مهارة: ${forged.name}!`,
      '#FDE047',
      1.35
    );
    this.showBanner(
      en
        ? `Combat Awakening! Forged new art "${forged.name}" — unlocked in your Skill Forge Codex!`
        : `إلهام قتالي نادر! ابتكرت مهارة «${forged.name}» من دمج السلاح والعنصر وحُفظت في مخطوطتك!`,
      4.0
    );
  }

  /**
   * SINGLE UNIFIED NODE ENGINE EXECUTOR:
   * Executes EVERY skill (Built-in, Fusion, and Custom Blueprints) cleanly via BlueprintSkillMeta nodes,
   * executionForm, kineticModifiers, and effectTag without hardcoded skill ID branches.
   */
  private executeUnifiedNodeSkill(
    fighter: SimFighter,
    power: ReturnType<typeof resolvePowerDef>,
    bpMeta: BlueprintSkillMeta | undefined,
    effRadius: number,
    scaledDmg: number
  ) {
    const motion = power.motionKind || 'aoe_burst';
    const en = this.language === 'en';
    const label = trEntity(this.language, power.id, power.name);
    const skillElem: ElementalType = power.element || 'void';
    const secElem: ElementalType =
      power.secondaryElement ||
      (bpMeta?.secondaryElement ? matrixToSkillElement(bpMeta.secondaryElement) : skillElem);
    const kinetics = bpMeta?.kineticModifiers || [];
    const bpKbMult = bpMeta?.guardBreak || kinetics.includes('heavy_mass') ? 1.45 : 1.0;
    const tag = bpMeta?.effectTag;

    if (kinetics.includes('up_lift')) {
      fighter.vy = Math.max(fighter.vy, 5.2);
    }
    if (kinetics.includes('backward_retreat')) {
      fighter.vx -= Math.sin(fighter.yaw) * 8.5;
      fighter.vz -= Math.cos(fighter.yaw) * 8.5;
    }
    if (kinetics.includes('spin_360')) {
      this.slashes.push({
        x: fighter.x,
        y: fighter.y + 1.1,
        z: fighter.z,
        yaw: fighter.yaw,
        radius: Math.max(3.4, effRadius * 0.72),
        arcSpread: Math.PI * 1.92,
        color: power.secondaryColor || power.color,
        alpha: 0.92,
        tilt: 0.15,
        life: 0.34,
        maxLife: 0.34,
        critical: true,
      });
    }
    if (bpMeta?.guardBreak) {
      for (const m of this.monsters) {
        if (m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= effRadius + 1.2) {
          m.stunTimer = Math.max(m.stunTimer, 1.15);
        }
      }
    }

    if (tag === 'time_overclock') {
      if (fighter.team === 'player1') {
        this.mindOverclockUsesLeft = Math.max(0, this.mindOverclockUsesLeft - 1);
      }
      if (this.mode === 'pvp_online') {
        fighter.overdriveTimer = Math.max(fighter.overdriveTimer, 4.0);
        fighter.overdriveActive = true;
      } else {
        this.mindOverclockTimer = 4.0;
        this.showBanner(
          en
            ? `Mental Time Overclock: World slowed (0.32x), Hero boosted (1.25x) · Left ${this.mindOverclockUsesLeft}/${this.maxMindOverclockUses}`
            : `تسريع التفكير الذهني: تباطؤ العالم (0.32x) وتسريعك (1.25x) · متبقي ${this.mindOverclockUsesLeft}/${this.maxMindOverclockUses}`,
          2.4
        );
      }
      this.spawnFloatingText(fighter.x, fighter.y + 2.6, fighter.z, `${label}!`, '#22D3EE', 1.28);
      this.rings.push({
        x: fighter.x,
        y: fighter.y + 0.12,
        z: fighter.z,
        radius: 0.6,
        maxRadius: effRadius,
        color: power.color,
        alpha: 0.96,
        life: 0.55,
        maxLife: 0.55,
        growSpeed: effRadius * 2.2,
      });
      this.spawnBurst(fighter.x, fighter.y + 1.3, fighter.z, '#67E8F9', 20);
      return;
    }

    if (tag === 'overdrive') {
      fighter.overdriveTimer = 7.2;
      fighter.overdriveActive = true;
      fighter.vy = Math.max(fighter.vy, 5.0);
    } else if (tag === 'fortress_shield') {
      fighter.shieldTimer = 5.5;
      fighter.shieldActive = true;
      fighter.invulnTimer = Math.max(fighter.invulnTimer, 1.4);
    } else if (tag === 'crystal_ward') {
      fighter.shieldTimer = 5.2;
      fighter.shieldActive = true;
      const heal = Math.round(fighter.maxHp * 0.18);
      fighter.hp = Math.min(fighter.maxHp, fighter.hp + heal);
      this.spawnFloatingText(
        fighter.x,
        fighter.y + 2.3,
        fighter.z,
        en ? `+${heal} HP & Shield` : `+${heal} صحة ودرع`,
        power.color,
        1.15
      );
    } else if (tag === 'holy_heal') {
      const heal = Math.round(fighter.maxHp * 0.34);
      fighter.hp = Math.min(fighter.maxHp, fighter.hp + heal);
      fighter.energy = Math.min(fighter.maxEnergy, fighter.energy + 25);
      this.spawnFloatingText(fighter.x, fighter.y + 2.5, fighter.z, `+${heal} ${label}`, power.color, 1.22);
    } else if (power.id === 'astral_soul_resonance') {
      const soulGain = Math.min(Math.max(0, fighter.maxSoul - fighter.soul), 0.35);
      fighter.soul = Number((fighter.soul + soulGain).toFixed(3));
      fighter.energy = Math.min(fighter.maxEnergy, fighter.energy + 26);
      fighter.stamina = Math.min(fighter.maxStamina, fighter.stamina + 28);
      if (fighter.team === 'player1' && soulGain > 0.01) this.opts.onSyncSoul?.(fighter.soul);
      this.spawnFloatingText(
        fighter.x,
        fighter.y + 2.6,
        fighter.z,
        en ? `+${soulGain.toFixed(2)} Soul & Mana` : `+${soulGain.toFixed(2)} روح ومانا`,
        power.color,
        1.25
      );
    } else {
      this.spawnFloatingText(fighter.x, fighter.y + 2.6, fighter.z, `${label}!`, power.color, 1.28);
    }

    if (tag === 'lightning_chain') {
      const targets: Array<{ x: number; z: number; apply: () => void }> = [];
      for (const m of this.monsters) {
        if (m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= effRadius) {
          targets.push({
            x: m.x,
            z: m.z,
            apply: () => {
              m.stunTimer = Math.max(m.stunTimer, 1.4);
              this.damageMonster(fighter, m, scaledDmg, 3, true, 'lightning');
            },
          });
        }
      }
      for (const f of this.fighters) {
        if (f.id !== fighter.id && f.team !== fighter.team && f.hp > 0 && Math.hypot(f.x - fighter.x, f.z - fighter.z) <= effRadius) {
          targets.push({
            x: f.x,
            z: f.z,
            apply: () => {
              f.stunTimer = Math.max(f.stunTimer, 1.1);
              this.damageFighter(fighter, f, scaledDmg, 4, true);
            },
          });
        }
      }
      targets.sort((a, b) => Math.hypot(a.x - fighter.x, a.z - fighter.z) - Math.hypot(b.x - fighter.x, b.z - fighter.z));
      const chosen = targets.slice(0, 3);
      if (chosen.length === 0) {
        this.lightnings.push({
          x: fighter.x + Math.sin(fighter.yaw) * 4,
          z: fighter.z + Math.cos(fighter.yaw) * 4,
          color: power.color,
          alpha: 1,
          seed: Math.random() * 100,
          life: 0.35,
          maxLife: 0.35,
        });
      } else {
        chosen.forEach((t) => {
          this.lightnings.push({
            x: t.x,
            z: t.z,
            color: power.color,
            alpha: 1,
            seed: Math.random() * 100,
            life: 0.38,
            maxLife: 0.38,
          });
          this.spawnBurst(t.x, 1.3, t.z, '#38BDF8', 10);
          t.apply();
        });
      }
      return;
    }

    if (tag === 'vortex_freeze') {
      this.rings.push({
        x: fighter.x,
        y: fighter.y + 0.1,
        z: fighter.z,
        radius: 0.6,
        maxRadius: effRadius,
        color: power.color,
        alpha: 0.9,
        life: 0.55,
        maxLife: 0.55,
        growSpeed: effRadius * 2,
      });
      this.spawnBurst(fighter.x, fighter.y + 1.2, fighter.z, '#93C5FD', 18);
      for (const m of this.monsters) {
        if (m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= effRadius) {
          m.frozenTimer = 4.2;
          this.damageMonster(fighter, m, scaledDmg, 3.5, false, 'frost');
        }
      }
      for (const f of this.fighters) {
        if (f.id !== fighter.id && f.team !== fighter.team && f.hp > 0 && Math.hypot(f.x - fighter.x, f.z - fighter.z) <= effRadius) {
          f.frozenTimer = 3.2;
          this.damageFighter(fighter, f, scaledDmg, 3.5, false);
        }
      }
      return;
    }

    // Core Node Execution Shapes (AOE, Dash, Sky Rain, Beam, Sanctuary + Multi-Fusion secondary waves)
    if (motion === 'dash_strike') {
      const sx = fighter.x;
      const sz = fighter.z;
      for (let k = 0; k < 4; k++) {
        this.dashTrails.push({
          x: sx + Math.sin(fighter.yaw) * (k * 1.8),
          y: fighter.y,
          z: sz + Math.cos(fighter.yaw) * (k * 1.8),
          yaw: fighter.yaw,
          color: power.color,
          alpha: 0.9,
          hScale: fighter.avatar.heightScale,
          life: 0.38,
          maxLife: 0.38,
        });
      }
      fighter.x += Math.sin(fighter.yaw) * 6.8;
      fighter.z += Math.cos(fighter.yaw) * 6.8;
      fighter.invulnTimer = Math.max(fighter.invulnTimer, 0.55);
      this.constrainToArena(fighter);
      this.spawnBurst(fighter.x, fighter.y + 1.2, fighter.z, power.color, 16);
      this.applyRadialDamage(fighter, (sx + fighter.x) * 0.5, (sz + fighter.z) * 0.5, 4.2, Math.round(scaledDmg * 0.72), 6.5 * bpKbMult, true, skillElem);
      this.applyRadialDamage(fighter, fighter.x, fighter.z, effRadius * 0.75, Math.round(scaledDmg * 0.6), 7.5 * bpKbMult, true, skillElem);
    } else if (motion === 'sky_rain') {
      fighter.vy = Math.max(fighter.vy, 4.4);
      const count = tag === 'multi_fusion' ? 5 : 4;
      if (tag === 'multi_fusion') {
        fighter.shieldTimer = Math.max(fighter.shieldTimer, 5.5);
        fighter.shieldActive = true;
        fighter.invulnTimer = Math.max(fighter.invulnTimer, 1.2);
        this.applyRadialDamage(fighter, fighter.x, fighter.z, effRadius * 0.65, Math.round(scaledDmg * 0.52), 10.5 * bpKbMult, true, secElem);
      }
      for (let i = 0; i < count; i++) {
        const a = fighter.yaw + (i - (count - 1) / 2) * 0.5;
        const dist = 3.2 + i * 1.35;
        this.pendingMeteors.push({
          x: fighter.x + Math.sin(a) * dist,
          z: fighter.z + Math.cos(a) * dist,
          delay: 0.14 + i * 0.18,
          damage: Math.round(scaledDmg * 0.54),
          ownerId: fighter.id,
          color: power.color,
          element: skillElem,
        });
      }
    } else if (motion === 'beam') {
      fighter.vy = Math.max(fighter.vy, 3.6);
      const offsets = tag === 'multi_fusion' ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.28, -0.09, 0.09, 0.28];
      offsets.forEach((offset) => {
        const a = fighter.yaw + offset;
        this.projectiles.push({
          id: this.nextId('proj'),
          ownerId: fighter.id,
          team: fighter.team,
          x: fighter.x + Math.sin(a) * 1.0,
          y: fighter.y + 1.35,
          z: fighter.z + Math.cos(a) * 1.0,
          vx: Math.sin(a) * 21,
          vz: Math.cos(a) * 21,
          color: power.color,
          coreColor: power.secondaryColor || '#FFFFFF',
          radius: 0.35,
          kind: 'orb',
          damage: Math.round(scaledDmg * 0.45),
          knockback: 5.0 * bpKbMult,
          life: 1.55,
          homing: true,
          critical: true,
          element: skillElem,
        });
      });
    } else if (motion === 'sanctuary_ward') {
      const healPct = tag === 'multi_fusion' ? 0.38 : tag === 'holy_heal' ? 0 : 0.28;
      if (healPct > 0) {
        fighter.hp = Math.min(fighter.maxHp, fighter.hp + Math.round(fighter.maxHp * healPct));
      }
      fighter.shieldTimer = Math.max(fighter.shieldTimer, 4.5);
      fighter.shieldActive = true;
      this.rings.push({
        x: fighter.x,
        y: fighter.y + 0.12,
        z: fighter.z,
        radius: 0.6,
        maxRadius: effRadius,
        color: power.color,
        alpha: 0.92,
        life: 0.5,
        maxLife: 0.5,
        growSpeed: effRadius * 2.1,
      });
      this.spawnBurst(fighter.x, fighter.y + 1.2, fighter.z, power.secondaryColor || power.color, 18);
      if (tag === 'multi_fusion' && skillElem === 'frost') {
        for (const m of this.monsters) {
          if (m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= effRadius) {
            m.frozenTimer = 4.6;
          }
        }
      }
      this.applyRadialDamage(fighter, fighter.x, fighter.z, effRadius, Math.round(scaledDmg * 0.92), 9.0 * bpKbMult, false, skillElem);
    } else {
      this.rings.push({
        x: fighter.x,
        y: fighter.y + 0.12,
        z: fighter.z,
        radius: 0.6,
        maxRadius: effRadius,
        color: power.color,
        alpha: 0.94,
        life: 0.48,
        maxLife: 0.48,
        growSpeed: effRadius * 2.2,
      });
      this.spawnBurst(fighter.x, fighter.y + 1.2, fighter.z, power.color, 20);
      const primaryRatio = tag === 'crystal_ward' ? 0.72 : tag === 'overdrive' ? 0.8 : tag === 'multi_fusion' ? 0.78 : 1.0;
      this.applyRadialDamage(fighter, fighter.x, fighter.z, effRadius, Math.round(scaledDmg * primaryRatio), 10.5 * bpKbMult, true, skillElem);
      if (tag === 'multi_fusion') {
        let chainCount = 0;
        for (const m of this.monsters) {
          if (m.hp > 0 && Math.hypot(m.x - fighter.x, m.z - fighter.z) <= effRadius + 2 && chainCount < 4) {
            chainCount++;
            m.stunTimer = Math.max(m.stunTimer, 1.5);
            this.lightnings.push({ x: m.x, z: m.z, color: power.secondaryColor || '#38BDF8', alpha: 1, seed: Math.random() * 100, life: 0.4, maxLife: 0.4 });
            this.damageMonster(fighter, m, Math.round(scaledDmg * 0.42), 3, true, secElem);
          }
        }
      }
    }
  }

  private applyElementalSkillArea(
    attacker: SimFighter,
    element: SkillElement,
    radius: number,
    scaledDmg: number
  ) {
    if (element === 'light') {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(attacker.maxHp * 0.06));
      attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + 6);
    } else if (element === 'earth') {
      attacker.shieldTimer = Math.max(attacker.shieldTimer, 2.2);
      attacker.shieldActive = true;
    }

    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      if (Math.hypot(m.x - attacker.x, m.z - attacker.z) > radius + 1.2) continue;
      const en = this.language === 'en';

      if (element === 'fire') {
        if (m.frozenTimer > 0) {
          m.frozenTimer = 0;
          const bonus = Math.round(scaledDmg * 0.38);
          this.spawnFloatingText(
            m.x,
            m.y + 2.8,
            m.z,
            en ? `Melt Burst! -${bonus}` : `تبخّر متفجر! -${bonus}`,
            '#FB923C',
            1.26
          );
          this.damageMonster(attacker, m, bonus, 4.5, true, 'fire');
        }
        m.burningTimer = Math.max(m.burningTimer, 3.2);
      } else if (element === 'frost') {
        if (m.shockedTimer > 0) {
          m.shockedTimer = 0;
          m.stunTimer = Math.max(m.stunTimer, 1.4);
          const bonus = Math.round(scaledDmg * 0.4);
          this.spawnFloatingText(
            m.x,
            m.y + 2.8,
            m.z,
            en ? `Superconduct! -${bonus}` : `انفجار جليد صاعق! -${bonus}`,
            '#67E8F9',
            1.26
          );
          this.damageMonster(attacker, m, bonus, 4.5, true, 'frost');
        }
        m.frozenTimer = Math.max(m.frozenTimer, 3.0);
      } else if (element === 'lightning') {
        if (m.burningTimer > 0) {
          m.burningTimer = 0;
          const bonus = Math.round(scaledDmg * 0.42);
          this.spawnFloatingText(
            m.x,
            m.y + 2.8,
            m.z,
            en ? `Overload! -${bonus}` : `حمل حراري زائد! -${bonus}`,
            '#FDE047',
            1.3
          );
          this.damageMonster(attacker, m, bonus, 6.5, true, 'lightning');
        }
        m.shockedTimer = Math.max(m.shockedTimer, 3.0);
        m.stunTimer = Math.max(m.stunTimer, 0.8);
      } else if (element === 'void') {
        if (m.burningTimer > 0 || m.shockedTimer > 0) {
          m.burningTimer = 0;
          m.shockedTimer = 0;
          const bonus = Math.round(scaledDmg * 0.45);
          this.spawnFloatingText(
            m.x,
            m.y + 2.8,
            m.z,
            en ? `Void Rupture! -${bonus}` : `تمزّق أثيري! -${bonus}`,
            '#C084FC',
            1.3
          );
          this.damageMonster(attacker, m, bonus, 5.5, true, 'void');
        }
      }
    }
  }

  private triggerDodge(fighter: SimFighter): boolean {
    if (fighter.dodgeCooldown > 0 || fighter.stunTimer > 0 || (fighter.paralysisTimer ?? 0) > 0) return false;
    const stamCost = 20;
    if (fighter.team === 'player1' && !fighter.isCompanion) {
      const spent = this.spendFighterResource(fighter, 'stamina', stamCost);
      if (!spent.ok) return false;
    } else {
      if (fighter.staminaExhaustTimer > 0 || fighter.stamina < stamCost) return false;
      fighter.stamina = Math.max(0, fighter.stamina - stamCost);
      fighter.staminaRegenDelayTimer = WORLD_MANA_STAMINA_LAWS.staminaRegenDelaySec;
      if (fighter.stamina <= 0) fighter.staminaExhaustTimer = 1.25;
    }

    fighter.dodgeTimer = 0.24;
    fighter.dodgeChainTimer = 0.55;
    fighter.invulnTimer = 0.4;
    fighter.attackCooldown = Math.min(fighter.attackCooldown, 0.1);
    fighter.dodgeCooldown = Math.max(0.45, 0.95 - fighter.avatar.stats.agi * 0.025);
    fighter.animState = 'dodge';
    fighter.animTime = 0;
    this.dashTrails.push({
      x: fighter.x,
      y: fighter.y,
      z: fighter.z,
      yaw: fighter.yaw,
      color: fighter.avatar.accentColor,
      alpha: 0.85,
      hScale: fighter.avatar.heightScale,
      life: 0.28,
      maxLife: 0.28,
    });
    const activeStanceDodge = this.getActivePlayerStance(fighter);
    const stanceDodgeMult = activeStanceDodge && activeStanceDodge.dashImpulse < -2 ? 1.16 : 1.0;
    const dashSpeed = 16.5 * fighter.statsDerived.dodgeDistMult * stanceDodgeMult;
    fighter.vx = Math.sin(fighter.yaw) * dashSpeed;
    fighter.vz = Math.cos(fighter.yaw) * dashSpeed;
    audioSynth.playDodge();
    this.spawnBurst(fighter.x, fighter.y + 0.4, fighter.z, '#CBD5E1', 6);
    return true;
  }

  private getWeaponElement(weaponId: WeaponId): ElementalType {
    switch (weaponId) {
      case 'void_staff':
      case 'soul_reaver_scythe':
      case 'abyssal_greatsword':
      case 'astral_grimoire':
      case 'eclipse_catalyst':
        return 'void';
      case 'arcane_tome':
      case 'solar_bow':
      case 'phoenix_totem_staff':
        return 'fire';
      case 'crimson_wand':
      case 'storm_hammer':
        return 'lightning';
      case 'chrono_twinblades':
        return 'frost';
      case 'radiant_scepter':
      case 'astral_censer':
      case 'celestial_halberd':
      case 'immortal_prism_shield':
        return 'light';
      default:
        return 'physical';
    }
  }

  private applyMeleeHitCone(
    attacker: SimFighter,
    range: number,
    halfAngleRad: number,
    damage: number,
    knockback: number,
    critical: boolean,
    element: ElementalType = 'physical'
  ) {
    const fx = Math.sin(attacker.yaw);
    const fz = Math.cos(attacker.yaw);

    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      const dx = m.x - attacker.x;
      const dz = m.z - attacker.z;
      const dist = Math.hypot(dx, dz);
      const monRad = (MONSTERS[m.archetype]?.scale || 1) * 0.7;
      if (dist <= range + monRad) {
        const dot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
        if (dot >= Math.cos(halfAngleRad) || dist < 1.2) {
          this.damageMonster(attacker, m, damage, knockback, critical, element);
        }
      }
    }

    for (const f of this.fighters) {
      if (f.id === attacker.id || f.team === attacker.team || f.hp <= 0) continue;
      const dx = f.x - attacker.x;
      const dz = f.z - attacker.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= range + 0.75) {
        const dot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
        if (dot >= Math.cos(halfAngleRad) || dist < 1.2) {
          this.damageFighter(attacker, f, damage, knockback, critical);
        }
      }
    }

    if (this.mode === 'world_explore' && attacker.team === 'player1' && !attacker.isCompanion) {
      for (const npc of this.npcStates) {
        if (npc.dead) continue;
        const dx = npc.x - attacker.x;
        const dz = npc.z - attacker.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= range + 0.85) {
          const dot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
          if (dot >= Math.cos(halfAngleRad) || dist < 1.25) {
            this.damageOverworldNpc(attacker, npc, damage, knockback, critical);
          }
        }
      }
    }
  }

  private getActiveTerrainZones(): TerrainZoneDef[] {
    if (this.mode === 'world_explore' && this.streamedTerrainZones.length > 0) {
      return [...this.arena.terrainZones, ...this.streamedTerrainZones];
    }
    return this.arena.terrainZones;
  }

  private getTerrainZoneKindAt(
    x: number,
    z: number
  ): (typeof this.arena.terrainZones)[number]['kind'] | undefined {
    for (const tz of this.getActiveTerrainZones()) {
      if (Math.hypot(x - tz.x, z - tz.z) <= tz.radius) {
        return tz.kind;
      }
    }
    return undefined;
  }

  private applyRadialDamage(
    attacker: SimFighter,
    cx: number,
    cz: number,
    radius: number,
    damage: number,
    knockback: number,
    critical: boolean,
    element: ElementalType = 'physical'
  ) {
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      if (Math.hypot(m.x - cx, m.z - cz) <= radius + (MONSTERS[m.archetype]?.scale || 1) * 0.6) {
        this.damageMonster(attacker, m, damage, knockback, critical, element);
      }
    }
    for (const f of this.fighters) {
      if (f.id === attacker.id || f.team === attacker.team || f.hp <= 0) continue;
      if (Math.hypot(f.x - cx, f.z - cz) <= radius + 0.6) {
        this.damageFighter(attacker, f, damage, knockback, critical);
      }
    }
    if (this.mode === 'world_explore' && attacker.team === 'player1' && !attacker.isCompanion) {
      for (const npc of this.npcStates) {
        if (npc.dead) continue;
        if (Math.hypot(npc.x - cx, npc.z - cz) <= radius + 0.7) {
          this.damageOverworldNpc(attacker, npc, damage, knockback, critical);
        }
      }
    }
  }

  private damageOverworldNpc(
    attacker: SimFighter,
    npc: (typeof this.npcStates)[number],
    rawDamage: number,
    knockback: number,
    critical: boolean
  ) {
    if (npc.dead) return;
    const en = this.language === 'en';
    if (this.weaponSheathed) {
      this.weaponSheathed = false;
      attacker.weaponSheathed = false;
      this.opts.onToggleWeaponSheathe?.(false);
    }
    const dmg = Math.max(1, Math.round(rawDamage));
    npc.hp = Math.max(0, npc.hp - dmg);
    npc.hitFlash = 1.0;
    const dx = npc.x - attacker.x;
    const dz = npc.z - attacker.z;
    const d = Math.hypot(dx, dz) || 1;
    npc.x += (dx / d) * Math.min(1.4, knockback * 0.14);
    npc.z += (dz / d) * Math.min(1.4, knockback * 0.14);
    audioSynth.playHit(critical);
    this.spawnBurst(npc.x, 1.2, npc.z, '#EF4444', 10);
    this.spawnFloatingText(npc.x, 2.35, npc.z, `-${dmg}`, critical ? '#FDE047' : '#F87171', critical ? 1.2 : 1.0);

    if (npc.hp <= 0) {
      npc.dead = true;
      npc.isHostile = false;
      npc.isMoving = false;
      npc.recognizedCrime = false;
      audioSynth.playKo();
      this.spawnBurst(npc.x, 1.1, npc.z, '#991B1B', 16);
      this.spawnFloatingText(
        npc.x,
        2.5,
        npc.z,
        en ? `${npc.name} Fallen` : `سقط ${npc.name}`,
        '#EF4444',
        1.15
      );
    }

    const city =
      isInSafeCity(npc.x, npc.z) ||
      isInSafeCity(attacker.x, attacker.z) ||
      (npc.cityId ? ATLAS_CITIES.find((c) => c.id === npc.cityId) : null);

    if (city) {
      if (npc.hp > 0) {
        npc.recognizedCrime = true;
        if (npc.role === 'guard' || npc.role === 'gatekeeper' || npc.role === 'dungeoneer') {
          npc.isHostile = true;
        }
      }
      let witnessCount = npc.hp > 0 ? 1 : 0;
      for (const other of this.npcStates) {
        if (other.dead || other.id === npc.id) continue;
        const dw = Math.hypot(other.x - npc.x, other.z - npc.z);
        const da = Math.hypot(other.x - attacker.x, other.z - attacker.z);
        if (Math.min(dw, da) <= 26) {
          other.recognizedCrime = true;
          witnessCount += 1;
          if (other.role === 'guard' || other.role === 'gatekeeper' || other.role === 'dungeoneer') {
            other.isHostile = true;
          } else {
            other.aiState = 'flee';
          }
        } else if ((other.role === 'guard' || other.role === 'gatekeeper') && other.cityId === city.id && Math.min(dw, da) <= 55) {
          other.isHostile = true;
        }
      }
      const anyLivingWitness = this.npcStates.some(
        (w) => !w.dead && w.recognizedCrime && (!w.cityId || w.cityId === city.id)
      );
      this.activeCityCrime = {
        cityId: city.id,
        cityNameAr: city.nameAr,
        cityNameEn: city.nameEn,
        recognized: anyLivingWitness,
        warnCooldown: 0,
        lastCrimeTime: this.time,
      };
      this.showBanner(
        anyLivingWitness
          ? en
            ? `CRIME WITNESSED in ${city.nameEn}! Guards attack — escape or silence witnesses!`
            : `جريمة في ${city.nameAr} (${witnessCount} شاهد)! الحراس يطاردونك!`
          : en
            ? `Attacked citizen in ${city.nameEn} with no living witnesses — Guards alerted!`
            : `اعتداء في ${city.nameAr} دون شهود أحياء — الحراس في حالة تأهب!`,
        3.2
      );
    }
  }

  private triggerCityBan(cityId: string, cityNameAr: string, cityNameEn: string, bountyGold = 280) {
    this.bannedCities.add(cityId);
    this.opts.onBanCity?.(cityId, cityNameAr, bountyGold);
    const en = this.language === 'en';
    this.showBanner(
      en
        ? `BANNED from ${cityNameEn}! Clear your bounty at another city's Inn.`
        : `تم حظرك نهائياً من ${cityNameAr}! يمكنك رفع الحظر من النُزل أو الشاشة الرئيسية.`,
      4.0
    );
  }

  private applyWeaponOnHitEffects(attacker: SimFighter, damage: number) {
    const weapon = WEAPONS[attacker.avatar.weaponId];
    if (weapon?.healOnHitPct && attacker.hp > 0) {
      const heal = Math.max(2, Math.round(damage * weapon.healOnHitPct));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    }
    if (attacker.overdriveActive && attacker.hp > 0) {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(damage * 0.16));
    }
  }

  private damageMonster(
    attacker: SimFighter,
    monster: SimMonster,
    damage: number,
    knockback: number,
    critical: boolean,
    element: ElementalType = 'physical'
  ) {
    const terrainKind = this.getTerrainZoneKindAt(monster.x, monster.z);
    const elemRes = computeElementalMultiplier(element, monster.archetype, terrainKind);
    const finalDamage = Math.max(1, Math.round(damage * elemRes.multiplier));
    if (element === 'lightning' && (terrainKind === 'water_lake' || terrainKind === 'healing_spring')) {
      monster.stunTimer = Math.max(monster.stunTimer, 0.7);
      monster.shockedTimer = Math.max(monster.shockedTimer, 2.2);
    }

    monster.hp = Math.max(0, monster.hp - finalDamage);
    monster.hitFlash = 1.0;

    // Enrage trigger for Bosses below 50% HP
    if (monster.isBoss && !monster.enraged && monster.hp > 0 && monster.hp < monster.maxHp * 0.5) {
      monster.enraged = true;
      this.spawnFloatingText(
        monster.x,
        monster.y + 3.6,
        monster.z,
        this.language === 'en' ? 'Boss Enraged!' : 'غضب الزعيم!',
        '#F97316',
        1.3
      );
      this.rings.push({
        x: monster.x,
        y: monster.y + 0.1,
        z: monster.z,
        radius: 0.6,
        maxRadius: 5.5,
        color: '#F97316',
        alpha: 0.9,
        life: 0.45,
        maxLife: 0.45,
        growSpeed: 12,
      });
    }

    const dx = monster.x - attacker.x;
    const dz = monster.z - attacker.z;
    const d = Math.hypot(dx, dz) || 1;
    const kbScale = monster.isBoss ? 0.28 : 1.0;
    monster.vx += (dx / d) * knockback * kbScale;
    monster.vz += (dz / d) * knockback * kbScale;

    this.applyWeaponOnHitEffects(attacker, finalDamage);

    if (attacker.team === 'player1') {
      attacker.outOfCombatTimer = 0;
      this.damageDealt += finalDamage;
      this.combo += 1;
      this.comboTimer = 3.5;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + WORLD_MANA_STAMINA_LAWS.normalHitManaGain);
      attacker.stamina = Math.min(attacker.maxStamina, attacker.stamina + WORLD_MANA_STAMINA_LAWS.normalHitStaminaGain);
      if (critical) {
        this.critsLanded += 1;
        this.opts.onCritLanded?.();
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
        this.addCameraShake(0.14, 0.26);
        audioSynth.playCriticalSlash();
        if (this.quality !== 'eco') {
          this.lightnings.push({
            x: monster.x,
            z: monster.z,
            color: '#FDE047',
            alpha: 0.82,
            seed: Math.random() * 100,
            life: 0.2,
            maxLife: 0.2,
          });
        }
      }
    }

    audioSynth.playHit(critical);
    this.spawnBurst(monster.x, monster.y + 1.1, monster.z, critical ? '#FDE047' : '#F87171', critical ? 16 : 6);
    const elemTag =
      elemRes.tag === 'weakness' || elemRes.tag === 'terrain_boost'
        ? this.language === 'en'
          ? ' WEAK!'
          : ' ضعف!'
        : elemRes.tag === 'resist' || elemRes.tag === 'terrain_damp'
          ? this.language === 'en'
            ? ' RESIST'
            : ' مقاومة'
          : '';
    const isBoost = elemRes.tag === 'weakness' || elemRes.tag === 'terrain_boost';
    const isDamp = elemRes.tag === 'resist' || elemRes.tag === 'terrain_damp';
    this.spawnFloatingText(
      monster.x,
      monster.y + (monster.isBoss ? 3.2 : 2.1),
      monster.z,
      critical
        ? this.language === 'en'
          ? `CRIT -${finalDamage}!${elemTag}`
          : `حاسمة -${finalDamage}!${elemTag}`
        : `-${finalDamage}${elemTag}`,
      critical ? '#FDE047' : isBoost ? '#38BDF8' : isDamp ? '#94A3B8' : '#F8FAFC',
      critical || isBoost ? 1.28 : 1.0
    );

    if (monster.hp <= 0) {
      this.kills += 1;
      this.monsterKillsByType[monster.archetype] = (this.monsterKillsByType[monster.archetype] || 0) + 1;
      if (monster.speciesId) {
        this.speciesKills[monster.speciesId] = (this.speciesKills[monster.speciesId] || 0) + 1;
      }
      if (monster.isBoss && !monster.secretBossId) this.bossKills += 1;
      this.advanceMissionProgress('kill', 1);
      audioSynth.playKo();
      this.spawnBurst(monster.x, monster.y + 1.2, monster.z, MONSTERS[monster.archetype].accentColor, 20);

      const p1Killer = this.getPlayer1();
      if (p1Killer && p1Killer.hp > 0) {
        const soulDef = getSoulArchetype(this.soulArchetypeId);
        const harvestSkillBonus = this.unlockedMentalSkills.includes('soul_siphon_harvest')
          ? (monster.isBoss ? 0.5 : 0.18)
          : 0;
        const soulGain = soulDef.soulOnKill + harvestSkillBonus;
        if (soulGain > 0 && p1Killer.soul < p1Killer.maxSoul) {
          p1Killer.soul = Math.min(p1Killer.maxSoul, Number((p1Killer.soul + soulGain).toFixed(3)));
          if (soulGain >= 0.08) {
            this.spawnFloatingText(
              p1Killer.x,
              p1Killer.y + 2.35,
              p1Killer.z,
              this.language === 'en' ? `+${soulGain.toFixed(2)} Soul` : `+${soulGain.toFixed(2)} روح`,
              '#C084FC',
              1.02
            );
          }
        }
      }

      if (monster.secretBossId && !this.defeatedSecretBossIds.has(monster.secretBossId)) {
        const sb = SECRET_WORLD_BOSSES.find((b) => b.id === monster.secretBossId);
        if (sb) {
          this.defeatedSecretBossIds.add(sb.id);
          this.secretBossesDefeatedCount += 1;
          this.opts.onDefeatSecretBoss?.(sb);
          audioSynth.playAchievementUnlock();
          this.rings.push({
            x: monster.x,
            y: 0.14,
            z: monster.z,
            radius: 0.8,
            maxRadius: 9.0,
            color: sb.accentColor,
            alpha: 0.98,
            life: 0.65,
            maxLife: 0.65,
            growSpeed: 14,
            isFusion: true,
            secondaryColor: '#FDE047',
          });
          const sbName = trEntity(this.language, sb.id, sb.name);
          this.spawnFloatingText(
            monster.x,
            3.6,
            monster.z,
            this.language === 'en' ? `${sbName} Defeated!` : `سقط ${sbName}!`,
            '#FDE047',
            1.4
          );
          this.showBanner(
            this.language === 'en'
              ? `Mythic Victory! Defeated Secret Boss ${sbName} (+${sb.rewardGold} Gold, +${sb.rewardGems} Gems, +${sb.rewardMarks} Marks)`
              : `انتصار أسطوري! هزمت الزعيم السري ${sbName} (+${sb.rewardGold} ذهب، +${sb.rewardGems} جوهرة، +${sb.rewardMarks} شارة)`,
            4.2
          );
        }
      }

      if (Math.random() < 0.48 || monster.isBoss) {
        this.pickups.push({
          id: this.nextId('pk'),
          x: monster.x,
          z: monster.z,
          kind: Math.random() < 0.52 ? 'heal' : Math.random() < 0.7 ? 'energy' : 'gold',
          bobPhase: Math.random() * 6,
        });
      }
    }
  }

  private damageFighter(
    attacker: SimFighter | null,
    target: SimFighter,
    rawDamage: number,
    knockback: number,
    critical: boolean
  ) {
    if (target.invulnTimer > 0 || target.hp <= 0) return;

    if (this.mode === 'pvp_online' && target.isRemote && attacker?.team === 'player1') {
      const dx = target.x - attacker.x;
      const dz = target.z - attacker.z;
      const d = Math.hypot(dx, dz) || 1;
      this.opts.onOnlineHitSend?.({
        targetId: target.id,
        damage: rawDamage,
        critical,
        knockX: (dx / d) * knockback * 0.7,
        knockZ: (dz / d) * knockback * 0.7,
      });
      this.damageDealt += rawDamage;
      this.combo += 1;
      this.comboTimer = 3.2;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      return;
    }

    target.outOfCombatTimer = 0;
    const glassOut = this.activeModifiers.includes('glass_cannon') ? 1.45 : 1.0;
    let finalDmg = rawDamage * glassOut * (1 - target.statsDerived.armorReduction);
    if (target.shieldActive) finalDmg *= 0.35;

    const targetWeapon = WEAPONS[target.avatar.weaponId];
    if (target.animState === 'block') {
      const isPerfectParry = target.blockHoldTimer <= target.statsDerived.parryWindowSec;
      if (isPerfectParry) {
        audioSynth.playParry();
        target.parryFlash = 0.65;
        target.invulnTimer = Math.max(target.invulnTimer, 0.45);
        target.stamina = Math.min(target.maxStamina, target.stamina + 22);
        target.energy = Math.min(target.maxEnergy, target.energy + 18);
        if (target.team === 'player1') {
          this.parryCount += 1;
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
          this.addCameraShake(0.16, 0.28);
        }
        this.rings.push({
          x: target.x,
          y: target.y + 0.15,
          z: target.z,
          radius: 0.4,
          maxRadius: 3.4,
          color: '#FDE047',
          alpha: 0.96,
          life: 0.35,
          maxLife: 0.35,
          growSpeed: 9.5,
        });
        this.spawnFloatingText(
          target.x,
          target.y + 2.5,
          target.z,
          this.language === 'en' ? 'Perfect Parry!' : 'صدّ مثالي!',
          '#FDE047',
          1.32
        );
        if (attacker) {
          attacker.stunTimer = Math.max(attacker.stunTimer, 1.35);
          const reflectDmg = Math.max(12, Math.round(rawDamage * (targetWeapon?.role === 'defense' ? 0.5 : 0.28)));
          attacker.hp = Math.max(1, attacker.hp - reflectDmg);
          this.spawnFloatingText(
            attacker.x,
            attacker.y + 2.1,
            attacker.z,
            this.language === 'en' ? `Counter Shock -${reflectDmg}` : `صدمة ارتداد -${reflectDmg}`,
            '#38BDF8',
            1.1
          );
        }
        return;
      }

      const isP1Target = target.team === 'player1' && !target.isCompanion;
      const guardSpend = isP1Target
        ? this.spendFighterResource(target, 'stamina', 12)
        : {
            ok: target.stamina >= 12,
            drainedBlood: false,
            triggeredParalysis: false,
          };
      if (!isP1Target) {
        if (target.stamina < 12) {
          target.stamina = 0;
          target.staminaExhaustTimer = 1.25;
        } else {
          target.stamina = Math.max(0, target.stamina - 12);
          target.staminaRegenDelayTimer = WORLD_MANA_STAMINA_LAWS.staminaRegenDelaySec;
        }
      }

      if (!guardSpend.ok || guardSpend.triggeredParalysis) {
        target.animState = 'hurt';
        target.stunTimer = Math.max(target.stunTimer, 0.95);
        this.spawnFloatingText(
          target.x,
          target.y + 2.4,
          target.z,
          this.language === 'en' ? 'Guard Break!' : 'كسر دفاع!',
          '#EF4444',
          1.25
        );
      } else {
        finalDmg *= targetWeapon?.role === 'defense' ? 0.16 : 0.28;
        audioSynth.playParry();
        this.spawnFloatingText(
          target.x,
          target.y + 2.3,
          target.z,
          this.language === 'en' ? 'Blocked!' : 'صدّ!',
          '#38BDF8',
          1.12
        );
        if (attacker) {
          attacker.stunTimer = Math.max(attacker.stunTimer, targetWeapon?.role === 'defense' ? 0.85 : 0.45);
          if (targetWeapon?.role === 'defense') {
            const reflectDmg = Math.max(5, Math.round(rawDamage * 0.35));
            attacker.hp = Math.max(1, attacker.hp - reflectDmg);
            this.spawnFloatingText(
              attacker.x,
              attacker.y + 2.1,
              attacker.z,
              this.language === 'en' ? `Reflect -${reflectDmg}` : `انعكاس -${reflectDmg}`,
              '#60A5FA',
              1.0
            );
          }
        }
      }
    } else {
      audioSynth.playHit(critical);
    }

    const dmg = Math.max(1, Math.round(finalDmg));
    target.hp = Math.max(0, target.hp - dmg);
    target.hitFlash = 1.0;

    if (attacker) {
      attacker.outOfCombatTimer = 0;
      const dx = target.x - attacker.x;
      const dz = target.z - attacker.z;
      const d = Math.hypot(dx, dz) || 1;
      target.vx += (dx / d) * knockback;
      target.vz += (dz / d) * knockback;
      this.applyWeaponOnHitEffects(attacker, dmg);

      if (attacker.team === 'player1') {
        this.damageDealt += dmg;
        this.combo += 1;
        this.comboTimer = 3.4;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        if (critical) {
          this.critsLanded += 1;
          this.opts.onCritLanded?.();
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.04);
          this.addCameraShake(0.13, 0.24);
          audioSynth.playCriticalSlash();
        }
      }
    }

    if (target.team === 'player1') {
      this.addCameraShake(0.14, 0.25);
    }

    this.spawnBurst(target.x, target.y + 1.2, target.z, critical ? '#F59E0B' : '#EF4444', 9);
    this.spawnFloatingText(
      target.x,
      target.y + 2.3,
      target.z,
      critical ? (this.language === 'en' ? `CRIT -${dmg}!` : `حاسمة -${dmg}!`) : `-${dmg}`,
      target.team === 'player1' ? '#F87171' : critical ? '#FDE047' : '#F8FAFC',
      critical ? 1.22 : 1.0
    );

    if (target.hp <= 0) {
      if (
        target.team === 'player1' &&
        !target.isCompanion &&
        target.luckySurvivesLeft > 0 &&
        Math.random() * 100 < target.statsDerived.luckySurviveChance
      ) {
        target.luckySurvivesLeft -= 1;
        this.luckySurvivesTriggered += 1;
        target.hp = 1;
        target.invulnTimer = Math.max(target.invulnTimer, 0.9);
        audioSynth.playParry();
        this.rings.push({
          x: target.x,
          y: target.y + 0.16,
          z: target.z,
          radius: 0.5,
          maxRadius: 4.5,
          color: '#FDE047',
          alpha: 0.98,
          life: 0.55,
          maxLife: 0.55,
          growSpeed: 10,
        });
        this.spawnFloatingText(
          target.x,
          target.y + 2.8,
          target.z,
          this.language === 'en' ? 'Lucky Survive! 1 HP' : 'صمود الحظ! 1 HP',
          '#FDE047',
          1.35
        );
        return;
      }
      target.animState = 'dead';
      audioSynth.playKo();
      this.handleFighterDefeat(target);
    }
  }

  private handleFighterDefeat(defeated: SimFighter) {
    const en = this.language === 'en';
    if (this.mode === 'pvp_local') {
      if (defeated.team === 'player2') this.scoreP1 += 1;
      else this.scoreP2 += 1;

      if (this.scoreP1 >= 2 || this.scoreP2 >= 2) {
        this.finishMatch(this.scoreP1 >= 2);
      } else {
        this.showBanner(
          en ? `Score ${this.scoreP1} - ${this.scoreP2} — Next Round!` : `النتيجة ${this.scoreP1} - ${this.scoreP2} — جولة جديدة!`,
          2.2
        );
        if (this.roundResetTimer) {
          clearTimeout(this.roundResetTimer);
        }
        this.roundResetTimer = setTimeout(() => {
          this.roundResetTimer = null;
          if (this.finished) return;
          const p1 = this.getPlayer1();
          const p2 = this.getPlayer2();
          if (p1) {
            p1.hp = p1.maxHp;
            p1.energy = 100;
            p1.x = -6.8;
            p1.z = 0;
            p1.animState = 'idle';
          }
          if (p2) {
            p2.hp = p2.maxHp;
            p2.energy = 100;
            p2.x = 6.8;
            p2.z = 0;
            p2.animState = 'idle';
          }
        }, 1200);
      }
      return;
    }

    if (this.mode === 'pvp_ranked') {
      this.finishMatch(defeated.team !== 'player1');
      return;
    }

    if (this.mode === 'pvp_online') {
      return;
    }

    if (defeated.isCompanion) {
      defeated.hp = 0;
      defeated.animState = 'dead';
      this.companionRespawnTimer = 8.0;
      this.showBanner(
        en ? `Companion ${defeated.name} downed! Returning in 8s.` : `أُصيب المرافق ${defeated.name}! سيعود للقتال خلال 8 ثوانٍ.`,
        2.4
      );
      return;
    }

    if (this.mode === 'world_explore' && defeated.team === 'player1') {
      const safeCityNow = isInSafeCity(defeated.x, defeated.z);
      const crimeCity = this.activeCityCrime
        ? ATLAS_CITIES.find((c) => c.id === this.activeCityCrime!.cityId)
        : safeCityNow && this.bannedCities.has(safeCityNow.id)
          ? safeCityNow
          : null;
      if (crimeCity) {
        this.triggerCityBan(crimeCity.id, crimeCity.nameAr, crimeCity.nameEn, 280);
        this.activeCityCrime = null;
        const dx = defeated.x - crimeCity.x;
        const dz = defeated.z - crimeCity.z;
        const d = Math.hypot(dx, dz);
        const ejectDist = crimeCity.safeRadius + 18;
        const nx = d > 0.1 ? dx / d : 0;
        const nz = d > 0.1 ? dz / d : 1;
        defeated.x = crimeCity.x + nx * ejectDist;
        defeated.z = crimeCity.z + nz * ejectDist;
        defeated.y = this.getTerrainHeight(defeated.x, defeated.z);
        defeated.vx = 0;
        defeated.vz = 0;
        defeated.hp = Math.max(20, Math.round(defeated.maxHp * 0.45));
        defeated.energy = Math.round(defeated.maxEnergy * 0.5);
        defeated.stamina = defeated.maxStamina;
        defeated.paralysisTimer = 0;
        defeated.stunTimer = 0;
        defeated.invulnTimer = 3.0;
        defeated.animState = 'idle';
        this.spawnBurst(defeated.x, defeated.y + 1.2, defeated.z, '#EF4444', 20);
        return;
      }
      const rule = this.getActiveZoneDeathRule(defeated);
      const penalty = this.opts.onDeathPenalty?.(rule) ?? null;
      this.lastDeathPenaltyResult = penalty;
      if (penalty && (penalty.statsLostTotal > 0 || penalty.trueResetTriggered)) {
        defeated.avatar = { ...defeated.avatar, stats: { ...penalty.nextStats } };
        defeated.statsDerived = computeFighterDerivedStats(
          defeated.avatar,
          defeated.weaponLevel,
          this.opts.equippedGear,
          this.opts.gearLevels,
          this.unlockedNetworkNodes,
          {
            bodyLevels: this.martialBodyLevels,
            unlockedMentalSkills: this.unlockedMentalSkills,
            mentalSkillLevels: this.mentalSkillLevels,
            manaBreathingActive: this.manaBreathingActive,
            soulArchetypeId: this.soulArchetypeId,
          }
        );
        defeated.maxHp = defeated.statsDerived.maxBlood;
        defeated.maxEnergy = defeated.statsDerived.maxMana;
        defeated.maxStamina = defeated.statsDerived.maxStamina;
        defeated.maxSoul = defeated.statsDerived.maxSoul || 4;
        defeated.soul = Math.min(defeated.soul, defeated.maxSoul);
      }
      // Safe Overworld respawn at Haven Village Fountain!
      defeated.hp = defeated.maxHp;
      defeated.energy = defeated.maxEnergy;
      defeated.stamina = defeated.maxStamina;
      defeated.paralysisTimer = 0;
      defeated.stunTimer = 0;
      defeated.x = 0;
      defeated.z = 5.5;
      defeated.y = this.getTerrainHeight(0, 5.5);
      defeated.vx = 0;
      defeated.vz = 0;
      defeated.invulnTimer = 2.8;
      defeated.animState = 'idle';
      if (penalty?.trueResetTriggered) {
        this.lastSparkWarning = false;
        this.showBanner(
          en
            ? 'TRUE RESET! Died at minimum floor — Reborn from zero at Haven Village!'
            : 'العودة من الصفر! سقطت عند الحد الأدنى للصفات — بدء رحلة جديدة في قرية الملاذ!',
          4.0
        );
      } else if (penalty && penalty.statsLostTotal > 0) {
        this.lastSparkWarning = penalty.lastSparkActive;
        this.showBanner(
          en
            ? `Wilds Death: Core Halved (-${penalty.statsLostTotal} stats)! ${penalty.lastSparkActive ? 'LAST SPARK WARNING!' : ''}`
            : `سقوط في البرية: تنصيف النقاط (-${penalty.statsLostTotal} صفة)! ${penalty.lastSparkActive ? 'تحذير الشرارة الأخيرة!' : ''}`,
          3.8
        );
      } else {
        this.showBanner(
          en ? 'Safe Zone: Revived at Haven Village Fountain (0% loss)!' : 'منطقة آمنة: إحياء عند نافورة قرية الملاذ (0% خسارة)!',
          2.6
        );
      }
      this.spawnBurst(defeated.x, defeated.y + 1.2, defeated.z, penalty && penalty.statsLostTotal > 0 ? '#F43F5E' : '#38BDF8', 18);
      return;
    }

    if (this.mode === 'dungeon_raid' && defeated.team === 'player1') {
      // Trial Awakening Dungeon Rule: 0% stat halving, revives inside dungeon until cleared!
      const penalty = this.opts.onDeathPenalty?.('dungeon_awaken') ?? null;
      this.lastDeathPenaltyResult = penalty;
      defeated.hp = defeated.maxHp;
      defeated.energy = defeated.maxEnergy;
      defeated.stamina = defeated.maxStamina;
      defeated.paralysisTimer = 0;
      defeated.stunTimer = 0;
      defeated.x = 0;
      defeated.z = 6.2;
      defeated.y = this.getTerrainHeight(0, 6.2);
      defeated.vx = 0;
      defeated.vz = 0;
      defeated.invulnTimer = 3.0;
      defeated.animState = 'idle';
      this.spawnBurst(defeated.x, defeated.y + 1.2, defeated.z, '#2DD4BF', 18);
      this.showBanner(
        en
          ? 'Dungeon Covenant: Awakened inside the dungeon (0% Attribute Loss)!'
          : 'دنجون عهد البعث: استيقظت داخل المغارة (0% خسارة في الصفات)!',
        3.0
      );
      return;
    }

    if (defeated.team === 'player1') {
      const rule = this.getActiveZoneDeathRule(defeated);
      this.lastDeathPenaltyResult = this.opts.onDeathPenalty?.(rule) ?? null;
      this.finishMatch(false);
    } else {
      this.kills += 1;
      this.advanceMissionProgress('kill', 1);
      if (this.mode === 'unified_clash') {
        this.scoreP1 += 1;
        this.showBanner(
          en ? `Defeated Rival ${defeated.name}! (+14 Rating)` : `أسقطت البطل المنافس ${defeated.name}! (+14 تصنيف)`,
          2.2
        );
        this.pickups.push({
          id: this.nextId('pk'),
          x: defeated.x,
          z: defeated.z,
          kind: 'heal',
          bobPhase: 0,
        });
      }
      this.fighters = this.fighters.filter((f) => f.id !== defeated.id);
    }
  }

  private getActiveMissionDef(): { id: 'highground' | 'shrine' | 'kill'; title: string; target: number; rewardText: string } | null {
    if (this.mode === 'pvp_ranked' || this.mode === 'pvp_local' || this.mode === 'pvp_online') return null;
    const p1 = this.getPlayer1();
    if (this.mode === 'world_explore' && this.isInSafeVillage(p1)) return null;
    const en = this.language === 'en';
    if (this.mode === 'world_explore') {
      const worldCycle = this.missionIndex % 2;
      if (worldCycle === 0) {
        return {
          id: 'kill',
          title: en ? 'Hunt 5 Wilderness Monsters' : 'اصطد 5 وحوش في البرية',
          target: 5,
          rewardText: en ? '+120 Gold & Fury' : '+120 ذهب وغضب',
        };
      }
      return {
        id: 'shrine',
        title: en ? 'Activate 2 Exploration Shrines' : 'فعّل محرابين أثناء الاستكشاف',
        target: 2,
        rewardText: en ? '+100 Gold & Mana' : '+100 ذهب وطاقة',
      };
    }
    const cycle = this.missionIndex % 3;
    if (cycle === 0) {
      return {
        id: 'highground',
        title: en ? 'Hold High Ground for 4s' : 'سيطر على المرتفع 4 ثوانٍ',
        target: 4,
        rewardText: en ? '+80 Gold & Heal' : '+80 ذهب وشفاء',
      };
    }
    if (cycle === 1) {
      return {
        id: 'shrine',
        title: en ? 'Activate 2 Map Shrines' : 'فعّل محرابين في الخريطة',
        target: 2,
        rewardText: en ? '+100 Gold & Mana' : '+100 ذهب وطاقة',
      };
    }
    return {
      id: 'kill',
      title: en ? 'Defeat 5 Enemies Quickly' : 'اهزم 5 أعداء بسرعة',
      target: 5,
      rewardText: en ? '+120 Gold & Fury' : '+120 ذهب وغضب',
    };
  }

  private advanceMissionProgress(kind: 'highground' | 'shrine' | 'kill', amount: number) {
    const p1 = this.getPlayer1();
    if (this.mode === 'world_explore' && this.isInSafeVillage(p1)) return;
    const def = this.getActiveMissionDef();
    if (!def || def.id !== kind) return;
    this.missionProgress += amount;
    if (this.missionProgress >= def.target) {
      this.missionProgress = 0;
      this.missionIndex += 1;
      this.missionsDone += 1;
      if (def.id === 'highground') {
        this.bonusMissionGold += 80;
        if (p1) p1.hp = Math.min(p1.maxHp, p1.hp + Math.round(p1.maxHp * 0.25));
      } else if (def.id === 'shrine') {
        this.bonusMissionGold += 100;
        if (p1) p1.energy = p1.maxEnergy;
      } else {
        this.bonusMissionGold += 120;
        if (p1) {
          p1.overdriveTimer = Math.max(p1.overdriveTimer, 4.5);
          p1.overdriveActive = true;
        }
      }
      audioSynth.playReward();
      this.showBanner(
        this.language === 'en'
          ? `Mission Complete: ${def.title} (${def.rewardText})`
          : `أُنجزت المهمة: ${def.title} (${def.rewardText})`,
        2.8
      );
    }
  }

  private spawnWave(waveNum: number) {
    const en = this.language === 'en';
    this.wave = waveNum;
    this.swapCharges = this.maxSwapCharges;
    this.swapRechargeTimer = 0;
    this.mindOverclockUsesLeft = this.maxMindOverclockUses;

    const totalWaves = this.arena.totalWaves || 5;
    const isDungeonMode = this.mode === 'dungeon_raid';
    const dgId = this.dungeonId || 'bone_crypt';
    const dg = isDungeonMode ? DUNGEONS[dgId] : null;
    const chamber = dg?.chambers[waveNum - 1];

    const isBossWave = isDungeonMode
      ? chamber?.kind === 'boss' || waveNum >= totalWaves
      : !this.endlessMode
        ? waveNum === totalWaves || waveNum === 3
        : waveNum % 3 === 0;
    const isFinalBossWave = isDungeonMode
      ? waveNum >= totalWaves
      : !this.endlessMode
        ? waveNum >= totalWaves
        : waveNum >= 6 && waveNum % 3 === 0;

    const eliteBonus = (this.activeModifiers.includes('elite_swarm') ? 2 : 0) + (chamber?.kind === 'elite' ? 2 : 0);
    const count = (this.mode === 'unified_clash' ? Math.min(7, 2 + waveNum) : Math.min(8, 3 + waveNum)) + eliteBonus;

    // Ecology-driven monster pool per Arena / Dungeon
    const arenaPool = this.arena.monsterPool && this.arena.monsterPool.length > 0 ? this.arena.monsterPool : null;
    const fallbackPool: MonsterArchetype[] =
      waveNum === 1
        ? ['ash_stalker', 'ember_imp', 'venom_crawler']
        : waveNum === 2
          ? ['ash_stalker', 'ember_imp', 'venom_crawler', 'frost_specter', 'obsidian_golem']
          : waveNum === 3
            ? ['ember_imp', 'venom_crawler', 'frost_specter', 'obsidian_golem', 'wraith_knight']
            : ['venom_crawler', 'frost_specter', 'obsidian_golem', 'wraith_knight', 'shadow_reaper'];
    const pool: MonsterArchetype[] = arenaPool || fallbackPool;

    for (let i = 0; i < count; i++) {
      const arch = pool[Math.floor(Math.random() * pool.length)];
      this.spawnMonster(arch, waveNum, i);
    }

    const arenaBossArch: MonsterArchetype = this.arena.bossArchetype || (isFinalBossWave ? 'void_colossus' : 'magma_boss');
    const bossDisplayName = trEntity(this.language, arenaBossArch, MONSTERS[arenaBossArch]?.name || (en ? 'Dungeon Overlord' : 'سيد المغارة'));

    if (isDungeonMode && dg) {
      const dgName = trEntity(this.language, dgId, dg.name);
      const chTitle = trChamberTitle(this.language, dgId, waveNum - 1, chamber?.title || (en ? `Chamber ${waveNum}` : `غرفة ${waveNum}`));
      if (isFinalBossWave) {
        this.spawnMonster(arenaBossArch, waveNum, 99);
        this.showBanner(
          en ? `Boss Chamber: ${chTitle} — Face ${bossDisplayName}!` : `غرفة الزعيم: ${chTitle} — واجه ${bossDisplayName}!`,
          3.4
        );
      } else {
        this.showBanner(`${dgName} · ${chTitle}`, 2.6);
      }
      return;
    }

    if (this.mode === 'unified_clash') {
      const champ = RIVAL_CHAMPIONS[(waveNum - 1) % RIVAL_CHAMPIONS.length];
      const champName = trEntity(this.language, champ.id, champ.name);
      const ang = (waveNum * 1.9 + 0.6) % (Math.PI * 2);
      const spawnR = this.arena.radius - 4.5;
      const rival = this.createFighter(
        this.nextId('unified_rival'),
        champ.avatar,
        Math.cos(ang) * spawnR,
        Math.sin(ang) * spawnR,
        0,
        'enemy',
        Math.min(4, 1 + Math.floor(waveNum / 2)),
        true,
        Math.min(0.9, 0.58 + (waveNum - 1) * 0.06)
      );
      const hpScale = waveNum === 1 ? 0.68 : 0.78 + waveNum * 0.08;
      rival.maxHp = Math.round(rival.maxHp * hpScale);
      rival.hp = rival.maxHp;
      this.fighters.push(rival);

      if (isFinalBossWave) {
        this.spawnMonster(arenaBossArch, waveNum, 99);
        this.showBanner(
          en
            ? `Final Wave ${waveNum}: ${bossDisplayName} + Rival ${champName}!`
            : `الموجة الحاسمة ${waveNum}: ${bossDisplayName} + البطل ${champName}!`,
          3.2
        );
      } else if (isBossWave) {
        const bArch = this.arena.bossArchetype || 'magma_boss';
        this.spawnMonster(bArch, waveNum, 99);
        this.showBanner(
          en
            ? `Wave ${waveNum}: Arena Sovereign + Rival ${champName}!`
            : `الموجة ${waveNum}: زعيم الساحة + البطل ${champName}!`,
          3.0
        );
      } else {
        this.showBanner(
          en
            ? `Wave ${waveNum}${this.endlessMode ? ' (Endless)' : ` of ${totalWaves}`} — Monsters + Rival ${champName}!`
            : `الموجة ${waveNum}${this.endlessMode ? ' (لا نهائي)' : ` من ${totalWaves}`} — وحوش + البطل ${champName}!`,
          2.5
        );
      }
      return;
    }

    if (isFinalBossWave) {
      this.spawnMonster(arenaBossArch, waveNum, 99);
      this.showBanner(
        en ? `Final Wave! ${bossDisplayName} has appeared!` : `الموجة الحاسمة! ظهر ${bossDisplayName}!`,
        3.2
      );
    } else if (isBossWave) {
      const bArch = this.arena.bossArchetype || 'magma_boss';
      const bName = trEntity(this.language, bArch, MONSTERS[bArch]?.name || 'Boss');
      this.spawnMonster(bArch, waveNum, 99);
      this.showBanner(
        en ? `Warning: Arena Sovereign ${bName} has emerged!` : `تحذير: ظهر زعيم الساحة ${bName}!`,
        3.0
      );
    } else if (this.mode === 'free_combat' && waveNum >= 2) {
      const champ = RIVAL_CHAMPIONS[(waveNum - 2) % RIVAL_CHAMPIONS.length];
      const champName = trEntity(this.language, champ.id, champ.name);
      const ang = Math.random() * Math.PI * 2;
      const rival = this.createFighter(
        this.nextId('free_rival'),
        champ.avatar,
        Math.cos(ang) * (this.arena.radius - 4.0),
        Math.sin(ang) * (this.arena.radius - 4.0),
        0,
        'enemy',
        1,
        true,
        0.62
      );
      rival.maxHp = Math.round(rival.maxHp * 0.72);
      rival.hp = rival.maxHp;
      this.fighters.push(rival);
      this.showBanner(
        en ? `Wave ${waveNum} — Challenger ${champName} enters the arena!` : `الموجة ${waveNum} — اقتحم المقاتل ${champName} الساحة!`,
        2.6
      );
    } else {
      this.showBanner(
        this.mode === 'monster_raid'
          ? en
            ? `Arena Trial — Wave ${waveNum}${this.endlessMode ? ' (Endless)' : ` of ${totalWaves}`}`
            : `غارة سلسلة الوحوش — الموجة ${waveNum}${this.endlessMode ? ' (لا نهائي)' : ` من ${totalWaves}`}`
          : en
            ? `Wave ${waveNum} — Prepare for battle!`
            : `الموجة ${waveNum} — استعد للقتال!`,
        2.2
      );
    }
  }

  private spawnMonster(archetype: MonsterArchetype, waveNum: number, slot: number) {
    const def = MONSTERS[archetype] || MONSTERS.ash_stalker;
    const ang = Math.random() * Math.PI * 2;
    const dist = this.arena.radius - 3.0;
    const eliteHpMult = this.activeModifiers.includes('elite_swarm') ? 1.28 : 1.0;
    const dgDiffMult =
      this.mode === 'dungeon_raid'
        ? this.dungeonDifficulty === 'mythic'
          ? 1.65
          : this.dungeonDifficulty === 'heroic'
            ? 1.32
            : 1.0
        : 1.0;
    const scaleHp = (1 + (waveNum - 1) * 0.14) * eliteHpMult * dgDiffMult;
    const hp = Math.round(def.maxHp * scaleHp);
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;

    const level = Math.max(1, (def.tier || 1) * 2 + (waveNum - 1) * 2 + (def.isBoss ? 5 : 0));

    this.monsters.push({
      id: this.nextId('mon'),
      archetype,
      name: trEntity(this.language, archetype, def.name),
      level,
      x,
      y: this.getTerrainHeight(x, z),
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.atan2(-Math.cos(ang), -Math.sin(ang)),
      hp,
      maxHp: hp,
      walkPhase: Math.random() * 5,
      attackTimer: 0,
      attackCooldown: 0.9 + Math.random() * 0.8,
      telegraphTimer: 0,
      telegraphMax: 0.75,
      telegraphRadius: def.isBoss ? 4.8 : 2.9,
      pendingStrike: false,
      hitFlash: 0,
      frozenTimer: 0,
      burningTimer: 0,
      shockedTimer: 0,
      stunTimer: 0,
      isBoss: def.isBoss,
      flankSlot: slot % 5,
      enraged: false,
      dmgMult: dgDiffMult > 1 ? 1 + (dgDiffMult - 1) * 0.65 : 1,
      innateElement: this.getMonsterInnateElement(archetype),
      stamina: def.isBoss ? 220 : 90,
      maxStamina: def.isBoss ? 220 : 90,
      mana: def.isBoss ? 180 : 60,
      maxMana: def.isBoss ? 180 : 60,
      soul: def.isBoss ? 12 : 3,
      maxSoul: def.isBoss ? 12 : 3,
    });
  }

  public dispose() {
    if (this.roundResetTimer) {
      clearTimeout(this.roundResetTimer);
      this.roundResetTimer = null;
    }
    this.finished = true;
  }

  public finishMatch(victory: boolean) {
    if (this.finished) return;
    this.finished = true;
    if (this.roundResetTimer) {
      clearTimeout(this.roundResetTimer);
      this.roundResetTimer = null;
    }

    const mult = this.arena.rewardMultiplier;
    const modBonusPct = this.activeModifiers.reduce((acc, mId) => {
      const m = ARENA_MODIFIERS.find((x) => x.id === mId);
      return acc + (m ? m.rewardBonusPct : 0);
    }, 0);
    const matchingEvents = ACTIVE_GAME_EVENTS.filter(
      (ev) =>
        (!ev.targetMode || ev.targetMode === this.mode) &&
        (!ev.targetArena || ev.targetArena === this.arena.id) &&
        (!ev.targetDungeon || ev.targetDungeon === this.dungeonId)
    );
    const evtGoldPct = matchingEvents.reduce((s, e) => s + e.bonusGoldPct, 0);
    const evtXpPct = matchingEvents.reduce((s, e) => s + e.bonusXpPct, 0);
    const modMult = 1 + (victory ? modBonusPct : modBonusPct * 0.35) / 100 + (this.lootElixirActive ? 0.35 : 0) + evtGoldPct / 100;

    const dgBonusGold = this.mode === 'dungeon_raid' && victory ? (DUNGEONS[this.dungeonId || 'bone_crypt']?.rewardGold || 400) : 0;
    const baseGold =
      this.mode === 'pvp_ranked'
        ? victory
          ? 240
          : 75
        : this.mode === 'pvp_local'
          ? 140
          : this.mode === 'pvp_online'
            ? 120 + this.scoreP1 * 90
            : this.mode === 'dungeon_raid'
              ? this.kills * 28 + this.bossKills * 180 + dgBonusGold
              : this.mode === 'unified_clash'
                ? this.kills * 28 + this.bossKills * 165 + this.scoreP1 * 90 + (victory ? 180 : 50)
                : this.kills * 26 + this.bossKills * 150 + (victory ? 180 : 40);

    const p1 = this.getPlayer1();
    const lootMult = (p1?.statsDerived.lootMultiplier ?? 1) * modMult;
    const goldEarned = Math.round((baseGold * mult + this.bonusMissionGold) * lootMult);
    const dgBonusGems = this.mode === 'dungeon_raid' && victory ? (DUNGEONS[this.dungeonId || 'bone_crypt']?.rewardGems || 14) : 0;
    const gemsEarned = Math.round(
      (this.bossKills * 9 +
        this.missionsDone * 2 +
        dgBonusGems +
        (this.mode === 'unified_clash' ? this.scoreP1 * 3 : 0) +
        (victory && (this.mode === 'pvp_ranked' || this.mode === 'monster_raid' || this.mode === 'unified_clash' || this.mode === 'dungeon_raid') ? 10 : 0) +
        Math.floor(this.wave / 3) * 3 +
        (victory ? this.activeModifiers.length * 4 : 0)) *
        (this.lootElixirActive ? 1.25 : 1)
    );
    const xpEarned = Math.round(
      (this.kills * 24 + this.wave * 35 + this.scoreP1 * 35 + this.missionsDone * 45 + (victory ? 120 : 35)) *
        mult *
        lootMult *
        (1 + evtXpPct / 100)
    );
    const ratingDelta =
      this.mode === 'pvp_ranked'
        ? victory
          ? 34
          : -16
        : this.mode === 'pvp_online'
          ? this.scoreP1 * 18
          : this.mode === 'unified_clash'
            ? this.scoreP1 * 14 + (this.wave >= 3 ? 12 : 0)
            : 0;

    let starsEarned: 1 | 2 | 3 | undefined;
    if (victory && (this.mode === 'monster_raid' || this.mode === 'unified_clash' || this.mode === 'dungeon_raid')) {
      const hpRatio = p1 ? p1.hp / Math.max(1, p1.maxHp) : 0.5;
      starsEarned = hpRatio >= 0.72 && this.time < 220 ? 3 : hpRatio >= 0.38 ? 2 : 1;
    }

    if (victory) audioSynth.playReward();

    const resultArenaId: ArenaId =
      this.arena.id === 'etheria_overworld' ? this.opts.arenaId : (this.arena.id as ArenaId);

    this.opts.onFinish({
      mode: this.mode,
      arenaId: resultArenaId,
      dungeonId: this.mode === 'dungeon_raid' ? this.dungeonId || 'bone_crypt' : undefined,
      dungeonDifficulty: this.mode === 'dungeon_raid' ? this.dungeonDifficulty : undefined,
      victory,
      starsEarned,
      kills: this.kills,
      bossKills: this.bossKills,
      critsLanded: this.critsLanded,
      fusionCasts: this.fusionCasts,
      secretBossesDefeated: this.secretBossesDefeatedCount,
      worldEventsCompleted: this.worldEventsCompletedCount,
      waveReached: this.wave,
      maxCombo: this.maxCombo,
      damageDealt: Math.round(this.damageDealt),
      durationSec: Math.round(this.time),
      goldEarned,
      gemsEarned,
      xpEarned,
      ratingDelta,
      missionsDone: this.missionsDone,
      monsterKillsByType: { ...this.monsterKillsByType },
      speciesKills: { ...this.speciesKills },
      opponentName: this.mode === 'pvp_ranked' ? this.rivalChampion.name : undefined,
      p1Score: this.scoreP1,
      p2Score: this.scoreP2,
      activeModifiers: [...this.activeModifiers],
    });
  }

  public step(rawDt: number) {
    if (this.paused || this.finished) return;
    const wallDt = Math.min(0.05, Math.max(0.001, rawDt));
    this.fpsSamples = this.fpsSamples * 0.92 + (1 / wallDt) * 0.08;
    const scale = Math.max(0.015, Math.min(2, this.timeScale));
    const isQuickSwapSlowMo = this.timeScale < 0.95;

    if (!isQuickSwapSlowMo && this.swapCharges < this.maxSwapCharges) {
      this.swapRechargeTimer += wallDt;
      if (this.swapRechargeTimer >= 18) {
        this.swapRechargeTimer = 0;
        this.swapCharges = Math.min(this.maxSwapCharges, this.swapCharges + 1);
      }
    } else if (this.swapCharges >= this.maxSwapCharges) {
      this.swapRechargeTimer = 0;
    }

    if (this.mode === 'world_explore' && !isQuickSwapSlowMo && this.mindOverclockUsesLeft < this.maxMindOverclockUses) {
      this.overworldOverclockRecharge += wallDt;
      if (this.overworldOverclockRecharge >= 28) {
        this.overworldOverclockRecharge = 0;
        this.mindOverclockUsesLeft = Math.min(this.maxMindOverclockUses, this.mindOverclockUsesLeft + 1);
      }
    }

    let dt = wallDt * scale;
    let dtPlayer = dt;
    if (!isQuickSwapSlowMo && this.mindOverclockTimer > 0) {
      this.mindOverclockTimer = Math.max(0, this.mindOverclockTimer - wallDt);
      dt = wallDt * 0.32;
      dtPlayer = wallDt * 1.25;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.time += isQuickSwapSlowMo ? dt : wallDt;
    if (this.transmuteCooldown > 0) this.transmuteCooldown = Math.max(0, this.transmuteCooldown - wallDt);
    this.worldTimeHour = getEtheriaClockSnapshot().worldTimeHour;
    if (this.bannerTimer > 0) this.bannerTimer -= isQuickSwapSlowMo ? dt : wallDt;
    if (this.npcDialogueTimer > 0) {
      this.npcDialogueTimer -= wallDt;
      if (this.npcDialogueTimer <= 0) this.npcDialogue = null;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.shakeTimer > 0) this.shakeTimer -= dt;
    if (this.autoHealCooldown > 0) this.autoHealCooldown = Math.max(0, this.autoHealCooldown - dtPlayer);
    if (this.compassTimer > 0) this.compassTimer = Math.max(0, this.compassTimer - dtPlayer);

    // 0b. Active Healing Wards & Elemental Burn/Shock DoT ticks
    if (this.activeWards.length > 0) {
      const nextWards: ActiveHealingWard[] = [];
      for (const ward of this.activeWards) {
        ward.life -= dt;
        if (ward.life <= 0) continue;
        ward.tickTimer -= dt;
        if (ward.tickTimer <= 0) {
          ward.tickTimer = 1.0;
          this.rings.push({
            x: ward.x,
            y: ward.y + 0.08,
            z: ward.z,
            radius: 0.4,
            maxRadius: ward.radius,
            color: '#10B981',
            alpha: 0.72,
            life: 0.7,
            maxLife: 0.7,
            growSpeed: ward.radius * 1.4,
          });
          for (const f of this.fighters) {
            if (f.team === ward.team && f.hp > 0 && Math.hypot(f.x - ward.x, f.z - ward.z) <= ward.radius) {
              f.hp = Math.min(f.maxHp, f.hp + ward.healAmt);
              f.stamina = Math.min(f.maxStamina, f.stamina + 8);
              this.spawnFloatingText(
                f.x,
                f.y + 2.2,
                f.z,
                this.language === 'en' ? `+${ward.healAmt} Ward` : `+${ward.healAmt} وتد`,
                '#10B981',
                0.95
              );
            }
          }
        }
        nextWards.push(ward);
      }
      this.activeWards = nextWards;
    }

    this.elementTickTimer += dt;
    if (this.elementTickTimer >= 0.65) {
      this.elementTickTimer = 0;
      const p1 = this.getPlayer1();
      for (const m of this.monsters) {
        if (m.hp <= 0) continue;
        if (m.burningTimer > 0 && p1) {
          const burnDmg = Math.max(8, Math.round(p1.statsDerived.attackDamage * 0.25));
          m.hp = Math.max(0, m.hp - burnDmg);
          this.spawnFloatingText(
            m.x,
            m.y + 2.0,
            m.z,
            this.language === 'en' ? `Burn -${burnDmg}` : `حرق -${burnDmg}`,
            '#F97316',
            0.9
          );
          this.spawnBurst(m.x, m.y + 1.0, m.z, '#F97316', 4);
        }
      }
    }

    // 0. Pending Meteors from meteor_rain power
    if (this.pendingMeteors.length > 0) {
      const nextMeteors: PendingMeteor[] = [];
      for (const met of this.pendingMeteors) {
        met.delay -= dt;
        if (met.delay <= 0) {
          const owner = this.fighters.find((f) => f.id === met.ownerId);
          const gy = this.getTerrainHeight(met.x, met.z);
          this.rings.push({
            x: met.x,
            y: gy + 0.08,
            z: met.z,
            radius: 0.4,
            maxRadius: 3.8,
            color: met.color,
            alpha: 0.95,
            filled: true,
            life: 0.4,
            maxLife: 0.4,
            growSpeed: 9.5,
          });
          this.spawnBurst(met.x, gy + 1.2, met.z, met.color, 14);
          if (owner) this.applyRadialDamage(owner, met.x, met.z, 3.8, met.damage, 6.5, true, met.element || 'fire');
        } else {
          nextMeteors.push(met);
        }
      }
      this.pendingMeteors = nextMeteors;
    }

    // 1. Update Fighters (Player receives dtPlayer acceleration during Mind Overclock!)
    for (const f of this.fighters) {
      this.updateFighter(f, f.team === 'player1' ? dtPlayer : dt);
    }

    // Companion Respawn Timer if downed in PvE/Overworld
    if (this.companionRespawnTimer > 0 && this.companionDeployed) {
      this.companionRespawnTimer = Math.max(0, this.companionRespawnTimer - dt);
      if (this.companionRespawnTimer === 0) {
        const comp = this.fighters.find((f) => f.isCompanion);
        const owner = this.getPlayer1();
        if (comp && owner) {
          if (this.companionUnlockKind === 'summon') {
            const summonMana = Math.round(WORLD_MANA_STAMINA_LAWS.companionSummonCastMana * 0.6);
            if (owner.energy < summonMana) {
              this.companionRespawnTimer = 2.0;
              return;
            }
            owner.energy -= summonMana;
          }
          comp.hp = comp.maxHp;
          comp.energy = comp.maxEnergy;
          comp.x = owner.x + 2.2;
          comp.z = owner.z + 1.2;
          comp.y = this.getTerrainHeight(comp.x, comp.z);
          comp.animState = 'idle';
          comp.invulnTimer = 2.0;
          this.spawnBurst(comp.x, comp.y + 1.2, comp.z, '#10B981', 14);
          this.showBanner(
            this.language === 'en' ? `Companion ${comp.name} returned to battle!` : `عاد المرافق ${comp.name} إلى القتال!`,
            2.2
          );
        }
      }
    }

    // 2. Update Monsters
    for (const m of this.monsters) {
      this.updateMonster(m, dt);
    }
    this.monsters = this.monsters.filter((m) => m.hp > 0);

    // 3. Wave progression OR Overworld Biome Exploration
    if (this.mode === 'world_explore') {
      this.overworldRespawnTimer += dt;
      if (this.overworldRespawnTimer >= 5.5 && this.monsters.length < 18) {
        this.overworldRespawnTimer = 0;
        this.spawnOverworldBiomesMonsters(18);
      }
      for (const nodeId of Object.keys(this.nodeRespawns)) {
        if (this.nodeRespawns[nodeId] > 0) {
          this.nodeRespawns[nodeId] = Math.max(0, this.nodeRespawns[nodeId] - dt);
        }
      }
      const exploreP1 = this.getPlayer1();
      if (exploreP1 && exploreP1.hp > 0) {
        this.updateOverworldStreaming(exploreP1.x, exploreP1.z);
        this.updateOverworldNpcAi(dt);
        this.updateOverworldExplore(exploreP1, dtPlayer);
      }
    } else if (this.mode === 'unified_clash' || this.mode === 'free_combat' || this.mode === 'monster_raid' || this.mode === 'dungeon_raid') {
      const hostileFighters = this.fighters.filter((f) => f.team === 'enemy' && f.hp > 0);
      const maxWaves = this.arena.totalWaves || 5;
      if (this.monsters.length === 0 && hostileFighters.length === 0) {
        if (
          this.mode === 'dungeon_raid' && this.wave >= maxWaves ||
          ((this.mode === 'monster_raid' || this.mode === 'unified_clash') && !this.endlessMode && this.wave >= maxWaves)
        ) {
          this.finishMatch(true);
          return;
        }
        this.waveDelayTimer += dt;
        if (this.waveDelayTimer >= 1.8) {
          this.waveDelayTimer = 0;
          this.spawnWave(this.wave + 1);
        }
      }
    }

    // 4. Arena Environmental Hazards (e.g., Magma Vents)
    if (this.arena.hazardType === 'lava_vents') {
      this.hazardTimer -= dt;
      if (this.hazardTimer <= 0) {
        this.hazardTimer = 6.5;
        const ang = Math.random() * Math.PI * 2;
        const dist = 5.5 + Math.random() * (this.arena.radius - 7.5);
        const hx = Math.cos(ang) * dist;
        const hz = Math.sin(ang) * dist;
        this.rings.push({
          x: hx,
          y: 0.08,
          z: hz,
          radius: 0.5,
          maxRadius: 3.1,
          color: '#F97316',
          alpha: 0.9,
          filled: true,
          life: 0.8,
          maxLife: 0.8,
          growSpeed: 3.4,
        });
        this.spawnBurst(hx, 0.6, hz, '#FB923C', 10);
        for (const f of this.fighters) {
          if (f.hp > 0 && !f.onHighGround && Math.hypot(f.x - hx, f.z - hz) < 2.8) {
            this.damageFighter(null, f, 15, 4, false);
          }
        }
      }
    }

    // 5. Pickups Spawn & Collection
    this.pickupTimer -= dt;
    if (this.pickupTimer <= 0 && this.pickups.length < 4 && this.mode !== 'pvp_online') {
      this.pickupTimer = 9.5;
      const a = Math.random() * Math.PI * 2;
      const r = 3.0 + Math.random() * (this.arena.radius - 6);
      this.pickups.push({
        id: this.nextId('pk'),
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        kind: Math.random() < 0.55 ? 'heal' : 'energy',
        bobPhase: Math.random() * 6,
      });
    }

    const p1 = this.getPlayer1();
    if (p1 && p1.hp > 0) {
      if (p1.onHighGround) {
        this.advanceMissionProgress('highground', dtPlayer);
      }

      this.pickups = this.pickups.filter((pk) => {
        if (Math.hypot(p1.x - pk.x, p1.z - pk.z) < 1.65) {
          const en = this.language === 'en';
          if (pk.kind === 'heal') {
            const amt = Math.round(p1.maxHp * 0.24);
            p1.hp = Math.min(p1.maxHp, p1.hp + amt);
            this.spawnFloatingText(p1.x, p1.y + 2.4, p1.z, en ? `+${amt} HP` : `+${amt} صحة`, '#10B981', 1.1);
          } else if (pk.kind === 'energy') {
            p1.energy = p1.maxEnergy;
            this.spawnFloatingText(p1.x, p1.y + 2.4, p1.z, en ? 'Full Mana!' : 'طاقة كاملة!', '#38BDF8', 1.1);
          } else {
            this.bonusMissionGold += 30;
            this.spawnFloatingText(p1.x, p1.y + 2.4, p1.z, en ? '+30 Gold' : '+30 ذهب', '#F59E0B', 1.1);
          }
          audioSynth.playReward();
          return false;
        }
        return true;
      });
    }

    // 5b. Interactive 3D Arena Shrines (Player1 OR Smart Rival AI can activate!)
    for (const shrine of this.arena.shrines) {
      const rem = this.shrineCooldowns[shrine.id] || 0;
      if (rem > 0) {
        this.shrineCooldowns[shrine.id] = Math.max(0, rem - dt);
        continue;
      }
      for (const fighter of this.fighters) {
        if (fighter.hp <= 0 || fighter.isRemote) continue;
        if (Math.hypot(fighter.x - shrine.x, fighter.z - shrine.z) < 2.2) {
          this.shrineCooldowns[shrine.id] = 15.0;
          const baseH = this.getTerrainHeight(shrine.x, shrine.z);
          const en = this.language === 'en';
          const shrineName =
            shrine.kind === 'heal'
              ? en
                ? 'Healing Shrine'
                : shrine.label
              : shrine.kind === 'energy'
                ? en
                  ? 'Mana Shrine'
                  : shrine.label
                : en
                  ? 'Fury Shrine'
                  : shrine.label;
          if (shrine.kind === 'heal') {
            const healAmt = Math.round(fighter.maxHp * 0.28);
            fighter.hp = Math.min(fighter.maxHp, fighter.hp + healAmt);
            this.spawnFloatingText(shrine.x, baseH + 2.6, shrine.z, `${shrineName}: +${healAmt}`, '#10B981', 1.15);
            audioSynth.playReward();
          } else if (shrine.kind === 'energy') {
            fighter.energy = fighter.maxEnergy;
            for (let sIdx = 0; sIdx < 4; sIdx++) {
              fighter.slotCooldowns[sIdx] = Math.max(0, fighter.slotCooldowns[sIdx] - 3.5);
            }
            fighter.powerCooldown = fighter.slotCooldowns[0];
            fighter.secondaryCooldown = fighter.slotCooldowns[1];
            this.spawnFloatingText(
              shrine.x,
              baseH + 2.6,
              shrine.z,
              en ? `${shrineName}: Mana!` : `${shrineName}: طاقة!`,
              '#38BDF8',
              1.15
            );
            audioSynth.playReward();
          } else {
            fighter.overdriveTimer = Math.max(fighter.overdriveTimer, 5.5);
            fighter.overdriveActive = true;
            this.spawnFloatingText(
              shrine.x,
              baseH + 2.6,
              shrine.z,
              en ? `${shrineName}: +55% Power!` : `${shrineName}: +55% قوة!`,
              '#F59E0B',
              1.2
            );
            audioSynth.playPower();
          }
          if (fighter.team === 'player1') {
            this.advanceMissionProgress('shrine', 1);
          }
          this.rings.push({
            x: shrine.x,
            y: baseH + 0.1,
            z: shrine.z,
            radius: 0.5,
            maxRadius: 3.4,
            color: shrine.color,
            alpha: 0.9,
            life: 0.45,
            maxLife: 0.45,
            growSpeed: 7.2,
          });
          this.spawnBurst(shrine.x, baseH + 1.3, shrine.z, shrine.color, 12);
          break;
        }
      }
    }

    // 6. Update Projectiles & VFX
    this.updateProjectiles(dt);
    this.updateVfx(dt);

    // 7. Update Online Network Sync (20 Hz)
    if (this.mode === 'pvp_online' && p1) {
      this.onlineSendTimer += wallDt;
      if (this.onlineSendTimer >= 0.05) {
        this.onlineSendTimer = 0;
        this.opts.onOnlineStateSend?.({
          x: p1.x,
          y: p1.y,
          z: p1.z,
          yaw: p1.yaw,
          animState: p1.animState,
          animTimer: p1.animTime,
          comboStep: p1.comboStep,
          shieldActive: p1.shieldActive,
          overdriveActive: p1.overdriveActive,
          energy: p1.energy,
        });
      }
    }

    // 8. Smooth 3D Camera Choreography (responsive even during tactical slow-motion)
    this.updateCamera(Math.max(dtPlayer, wallDt * 0.45));
  }

  private updateFighter(f: SimFighter, dt: number) {
    if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt * 4.5);
    if (f.parryFlash > 0) f.parryFlash = Math.max(0, f.parryFlash - dt * 2.5);
    if (f.frozenTimer > 0) f.frozenTimer = Math.max(0, f.frozenTimer - dt);
    if (f.burningTimer > 0) f.burningTimer = Math.max(0, f.burningTimer - dt);
    if (f.shockedTimer > 0) f.shockedTimer = Math.max(0, f.shockedTimer - dt);
    if (f.stunTimer > 0) f.stunTimer = Math.max(0, f.stunTimer - dt);
    if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    if (f.attackCooldown > 0) f.attackCooldown = Math.max(0, f.attackCooldown - dt);
    if (f.heavyCooldown > 0) f.heavyCooldown = Math.max(0, f.heavyCooldown - dt);
    if (f.powerCooldown > 0) f.powerCooldown = Math.max(0, f.powerCooldown - dt);
    if (f.secondaryCooldown > 0) f.secondaryCooldown = Math.max(0, f.secondaryCooldown - dt);
    for (let i = 0; i < 4; i++) {
      if (f.slotCooldowns[i] > 0) f.slotCooldowns[i] = Math.max(0, f.slotCooldowns[i] - dt);
    }
    for (let i = 0; i < 3; i++) {
      if (f.martialCooldowns[i] > 0) f.martialCooldowns[i] = Math.max(0, f.martialCooldowns[i] - dt);
    }
    if ((f.paralysisTimer ?? 0) > 0) {
      f.paralysisTimer = Math.max(0, (f.paralysisTimer ?? 0) - dt);
    }
    if (f.bloodDrainWarningTimer > 0) {
      f.bloodDrainWarningTimer = Math.max(0, f.bloodDrainWarningTimer - dt);
    }
    if (f.team === 'player1' && !f.isCompanion) {
      this.sensoryAlertTimer = Math.max(0, this.sensoryAlertTimer - dt);
    }
    if (f.dodgeCooldown > 0) f.dodgeCooldown = Math.max(0, f.dodgeCooldown - dt);
    if (f.dodgeTimer > 0) f.dodgeTimer = Math.max(0, f.dodgeTimer - dt);
    if (f.dodgeChainTimer > 0) f.dodgeChainTimer = Math.max(0, f.dodgeChainTimer - dt);
    if (f.coyoteTimer > 0) f.coyoteTimer = Math.max(0, f.coyoteTimer - dt);
    if (f.jumpBufferTimer > 0) f.jumpBufferTimer = Math.max(0, f.jumpBufferTimer - dt);
    if (f.squashTimer > 0) f.squashTimer = Math.max(0, f.squashTimer - dt);
    if (f.magmaTickTimer > 0) f.magmaTickTimer = Math.max(0, f.magmaTickTimer - dt);

    if (f.shieldTimer > 0) {
      f.shieldTimer -= dt;
      if (f.shieldTimer <= 0) f.shieldActive = false;
    }
    if (f.overdriveTimer > 0) {
      f.overdriveTimer -= dt;
      if (f.overdriveTimer <= 0) f.overdriveActive = false;
    }

    if (f.isRemote || f.hp <= 0) return;

    // V0.008 Aura Mastery visual tint propagation
    if (f.team === 'player1' && !f.isCompanion) {
      const hasAura = this.manaInfusionActive || this.unlockedMentalSkills.includes('aura_mastery');
      const auraEl = this.auraMasteryElement || this.innateElement;
      f.auraColor = hasAura && this.manaInfusionActive ? MATRIX_ELEMENTS[auraEl].color : undefined;
    }

    // V0.008 Martial Frame-State Machine (startup -> active -> recovery)
    if (f.activeMartial) {
      const act = f.activeMartial;
      f.martialPhaseTimer += dt;
      f.martialTimer = f.martialPhaseTimer;
      if (f.martialPhaseTimer < act.startupSec) {
        f.martialPhase = 'startup';
      } else if (f.martialPhaseTimer < act.startupSec + act.activeSec) {
        f.martialPhase = 'active';
        if (!f.martialImpactApplied) {
          f.martialImpactApplied = true;
          const weapon = WEAPONS[f.avatar.weaponId] || WEAPONS.vanguard_sword;
          const hitRange = weapon.range * act.reachMult;
          const hitDmg = Math.round(f.statsDerived.attackDamage * act.damageMult);
          const isCrit = Math.random() * 100 < f.statsDerived.critChance + (act.guardBreak ? 10 : 0);
          const finalHitDmg = Math.round(hitDmg * (isCrit ? f.statsDerived.critMult : 1));
          const coneRad = act.spin360 ? Math.PI : 1.45;
          const auraEl = this.auraMasteryElement ? mapSkillElementToMatrix(this.auraMasteryElement) : undefined;
          const hitEl: ElementalType = (auraEl === 'ice' ? 'frost' : auraEl === 'space' ? 'void' : auraEl === 'fire' || auraEl === 'lightning' || auraEl === 'light' || auraEl === 'earth' ? auraEl : 'physical');
          const slashCol = this.auraMasteryElement ? MATRIX_ELEMENTS[this.auraMasteryElement].color : (f.avatar.slashColor || weapon.energyColor);

          this.slashes.push({
            x: f.x,
            y: f.y + 1.15 * f.avatar.heightScale,
            z: f.z,
            yaw: f.yaw,
            radius: hitRange,
            arcSpread: act.spin360 ? Math.PI * 1.92 : 2.1,
            color: slashCol,
            alpha: 0.94,
            tilt: act.guardBreak ? 0.08 : -0.35,
            life: 0.28,
            maxLife: 0.28,
            critical: isCrit,
          });
          if (act.guardBreak) {
            for (const m of this.monsters) {
              if (m.hp > 0 && Math.hypot(m.x - f.x, m.z - f.z) <= hitRange + 0.8) {
                m.stunTimer = Math.max(m.stunTimer, 0.9);
                m.telegraphTimer = 0;
              }
            }
          }
          if (this.unlockedMentalSkills.includes('gravity_bend') && f.team === 'player1') {
            for (const m of this.monsters) {
              if (m.hp > 0 && Math.hypot(m.x - f.x, m.z - f.z) <= hitRange + 3.2) {
                m.x += (f.x - m.x) * 0.22;
                m.z += (f.z - m.z) * 0.22;
              }
            }
          }
          this.applyMeleeHitCone(f, hitRange, coneRad, finalHitDmg, weapon.knockback * (act.guardBreak ? 1.55 : 1.15), isCrit, hitEl);
          this.spawnBurst(f.x + Math.sin(f.yaw) * 1.1, f.y + 1.1, f.z + Math.cos(f.yaw) * 1.1, slashCol, 10);
        }
      } else if (f.martialPhaseTimer < act.totalSec) {
        f.martialPhase = 'recovery';
      } else {
        f.activeMartial = null;
        f.martialPhase = 'idle';
        f.martialPart = undefined;
        f.martialSpin360 = false;
      }
    }

    // Drain 150ms input buffer if ready
    if (f.team === 'player1' && this.bufferedAction) {
      if (this.time > this.bufferedAction.expiresAt) {
        this.bufferedAction = null;
      } else if (this.executeBufferedKind(f, this.bufferedAction.kind)) {
        this.bufferedAction = null;
      }
    }

    // Dynamic Uncapped 4-Bar Regeneration (Blood, Stamina, Mana, Soul)
    const isP1 = f.team === 'player1' && !f.isCompanion;
    const hasManaSensing = isP1 && this.unlockedMentalSkills.includes('mana_sensing');
    const manaSensingLv = isP1 ? (this.mentalSkillLevels.mana_sensing || 1) : 1;
    const breathingMult = isP1 && this.manaBreathingActive && hasManaSensing
      ? 10 * (1 + (manaSensingLv - 1) * 0.15)
      : 1;
    const manaRateMult = (isP1 && this.manaInfusionActive ? 0.5 : 1.0) * breathingMult;
    f.energy = Math.min(f.maxEnergy, f.energy + f.statsDerived.manaRegen * manaRateMult * dt);
    if (f.animState === 'block') {
      // Focus Guard gently channels extra Mana while defending
      f.energy = Math.min(f.maxEnergy, f.energy + 4.8 * dt);
    }
    if (this.mode === 'world_explore' && isP1 && this.cartographyActive) {
      f.energy = Math.max(0, f.energy - WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec * dt);
      if (f.energy <= 0.1) {
        f.energy = 0;
        this.cartographyActive = false;
        this.opts.onToggleCartography?.(false);
        this.showBanner(
          this.language === 'en'
            ? 'Mana depleted — Cartography Skill paused!'
            : 'نفدت المانا — توقفت مهارة رسم الخريطة مؤقتاً!',
          2.2
        );
      }
    }
    if (f.staminaRegenDelayTimer > 0) {
      f.staminaRegenDelayTimer = Math.max(0, f.staminaRegenDelayTimer - dt);
    }
    if (f.staminaExhaustTimer > 0) {
      f.staminaExhaustTimer = Math.max(0, f.staminaExhaustTimer - dt);
    } else if (f.staminaRegenDelayTimer <= 0 && f.animState !== 'block' && f.dodgeTimer <= 0 && (f.paralysisTimer ?? 0) <= 0) {
      f.stamina = Math.min(f.maxStamina, f.stamina + f.statsDerived.staminaRegen * dt);
    }

    // Slow Blood passive regen (+0.1/s) & Soul specialized regen (in-combat + out-of-combat)
    f.outOfCombatTimer += dt;
    f.hp = Math.min(f.maxHp, f.hp + (f.statsDerived.bloodRegenPerSec ?? 0.1) * dt);
    if (isP1) {
      const inCombatNow = f.outOfCombatTimer < 4.0;
      const soulRate = computeFourBarCapacity({
        stats: f.avatar.stats,
        bodyLevels: this.martialBodyLevels,
        unlockedMentalSkills: this.unlockedMentalSkills,
        mentalSkillLevels: this.mentalSkillLevels,
        soulArchetypeId: this.soulArchetypeId,
        inCombat: inCombatNow,
      }).soulRegenPerSec;
      if (soulRate > 0) {
        f.soul = Math.min(f.maxSoul, f.soul + soulRate * dt);
      }
      this.soulSyncAccum += dt;
      if (this.soulSyncAccum >= 2.0) {
        this.soulSyncAccum = 0;
        this.opts.onSyncSoul?.(f.soul);
      }
    } else if (f.outOfCombatTimer >= 4.0) {
      f.soul = Math.min(f.maxSoul, f.soul + SOUL_PASSIVE_REGEN_PER_SEC * dt);
    }

    const safeCity = this.mode === 'world_explore' ? isInSafeCity(f.x, f.z) : null;

    // Smart Auto-Heal below 28% HP if enabled (never waste potions inside Safe Cities which already regen free)
    if (
      f.team === 'player1' &&
      !f.isCompanion &&
      !safeCity &&
      this.autoDrinkHeal &&
      this.autoHealCooldown <= 0 &&
      !this.activeModifiers.includes('no_potions') &&
      f.hp < f.maxHp * 0.28 &&
      (this.localConsumables.elixir_heal || 0) > 0
    ) {
      this.autoHealCooldown = 4.0;
      this.triggerConsumable('elixir_heal');
    }

    f.animTime += dt;

    // Terrain zone & elevation detection
    const groundY = this.getTerrainHeight(f.x, f.z);
    if (f.y <= groundY + 0.08 && f.vy <= 0) {
      f.coyoteTimer = 0.12;
      if (f.jumpBufferTimer > 0 && f.team === 'player1') {
        this.triggerJump(f);
      }
    }

    const en = this.language === 'en';
    f.onHighGround = groundY > 0.25;
    let zoneSpeedMult = this.compassTimer > 0 && f.team === 'player1' ? 1.25 : 1.0;
    f.terrainNote = f.onHighGround ? (en ? 'Tactical High Ground (+12% DMG)' : 'مرتفع تكتيكي (+12% ضرر)') : '';

    if (safeCity) {
      f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.025 * dt);
      f.energy = Math.min(f.maxEnergy, f.energy + f.maxEnergy * 0.03 * dt);
      const cityLabel = en ? safeCity.nameEn : safeCity.nameAr;
      f.terrainNote = en ? `${cityLabel} (Safe City · HP & Mana Regen)` : `${cityLabel} (مدينة آمنة · تجديد صحة ومانا)`;
    }

    for (const tz of this.getActiveTerrainZones()) {
      if (Math.hypot(f.x - tz.x, f.z - tz.z) <= tz.radius) {
        if (tz.kind === 'ice_patch' || tz.kind === 'rune_pad') {
          zoneSpeedMult = 1.24;
          const lbl = en ? (tz.kind === 'ice_patch' ? 'Frost Path' : 'Arcane Rune Pad') : tz.label;
          f.terrainNote = en ? `${lbl} (+24% Speed)` : `${lbl} (+24% سرعة)`;
        } else if (tz.kind === 'healing_spring') {
          f.burningTimer = 0;
          if ((f.avatar.stats.agi || 1) < 12) zoneSpeedMult = Math.min(zoneSpeedMult, 0.92);
          f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.032 * dt);
          const lbl = en ? 'Healing Spring' : tz.label;
          f.terrainNote = en ? `${lbl} (HP Regen & Quench)` : `${lbl} (شفاء وإطفاء حرق)`;
        } else if (tz.kind === 'meadow') {
          zoneSpeedMult = 1.1;
          const lbl = en ? 'Whispering Meadow' : tz.label;
          f.terrainNote = en ? `${lbl} (Agile Footing)` : `${lbl} (حركة مرنة)`;
        } else if (tz.kind === 'water_lake') {
          f.burningTimer = 0;
          if ((f.avatar.stats.agi || 1) < 12) {
            zoneSpeedMult = Math.min(zoneSpeedMult, 0.88);
            f.terrainNote = en ? 'Crystal Water (Quenches Fire · Slows Footing)' : 'مياه كريستالية (تطفئ الحرق · تبطئ الحركة)';
          } else {
            f.terrainNote = en ? 'Crystal Water (Quenches Fire · Lightning Boost)' : 'مياه كريستالية (تطفئ الحرق · تضخم الصعق)';
          }
        } else if (tz.kind === 'ash_land') {
          const lbl = en ? 'Abyssal Ashlands' : tz.label;
          f.terrainNote = en ? `${lbl} (Elite Monster Zone)` : `${lbl} (منطقة وحوش نخبة)`;
        } else if (tz.kind === 'magma_pool' && f.y <= groundY + 0.25 && !f.shieldActive) {
          f.terrainNote = en ? 'Warning: Magma Pool (+Fire / Burn)!' : 'تحذير: بركة حمم (+نار وحرق)!';
          if (f.magmaTickTimer <= 0) {
            f.magmaTickTimer = 1.25;
            this.damageFighter(null, f, 10, 1.5, false);
          }
        }
      }
    }

    const sprintMult =
      f.team === 'player1' && this.sprintActive ? (this.mode === 'world_explore' ? 1.75 : 1.22) : 1.0;
    const stanceMove = this.getActivePlayerStance(f);
    const stanceMoveMult = stanceMove ? Math.max(0.9, Math.min(1.18, 0.92 + (stanceMove.speedMult - 1) * 0.24)) : 1.0;
    const speedMult = (f.frozenTimer > 0 ? 0.5 : 1.0) * (f.overdriveActive ? 1.15 : 1.0) * zoneSpeedMult * sprintMult * stanceMoveMult;
    let moveX = 0;
    let moveZ = 0;
    let blocking = false;

    if (f.isCompanion) {
      const compMove = this.computeCompanionControl(f, dt);
      moveX = compMove.mx;
      moveZ = compMove.mz;
      blocking = compMove.blocking;
    } else if (f.team === 'player1') {
      const kb = this.keyBindings;
      if (this.keys.has(kb.moveForward) || (this.mode !== 'pvp_local' && this.keys.has('ArrowUp'))) moveZ -= 1;
      if (this.keys.has(kb.moveBackward) || (this.mode !== 'pvp_local' && this.keys.has('ArrowDown'))) moveZ += 1;
      if (this.keys.has(kb.moveLeft) || (this.mode !== 'pvp_local' && this.keys.has('ArrowLeft'))) moveX -= 1;
      if (this.keys.has(kb.moveRight) || (this.mode !== 'pvp_local' && this.keys.has('ArrowRight'))) moveX += 1;

      if (Math.abs(this.virtualInput.mx) > 0.05 || Math.abs(this.virtualInput.mz) > 0.05) {
        moveX += this.virtualInput.mx;
        moveZ += this.virtualInput.mz;
      }
      blocking = this.keys.has(kb.block);
    } else if (f.team === 'player2') {
      if (this.keys.has('ArrowUp')) moveZ -= 1;
      if (this.keys.has('ArrowDown')) moveZ += 1;
      if (this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('ArrowRight')) moveX += 1;
      blocking = this.keys.has('KeyM');
    } else if (f.isAi) {
      const aiMove = this.computeAiFighterControl(f, dt);
      moveX = aiMove.mx;
      moveZ = aiMove.mz;
      blocking = aiMove.blocking;
    }

    if (!f.isAi && (moveX !== 0 || moveZ !== 0)) {
      const len = Math.hypot(moveX, moveZ) || 1;
      moveX /= len;
      moveZ /= len;
      const cos = Math.cos(this.camYaw);
      const sin = Math.sin(this.camYaw);
      const rx = moveX * cos + moveZ * sin;
      const rz = -moveX * sin + moveZ * cos;
      moveX = rx;
      moveZ = rz;
    }

    let targetBank = 0;
    if (f.stunTimer <= 0 && f.dodgeTimer <= 0) {
      const isP1Unit = f.team === 'player1' && !f.isCompanion;
      const p1HasVitality = isP1Unit && this.unlockedMentalSkills.includes('vitality_root');
      if (blocking && !f.isAirborne && f.staminaExhaustTimer <= 0 && (f.stamina > 1 || p1HasVitality)) {
        f.blockHoldTimer += dt;
        if (f.stamina > 0.5) {
          f.stamina = Math.max(0, f.stamina - 8 * dt);
          f.staminaRegenDelayTimer = 0.45;
          if (f.stamina <= 0 && !p1HasVitality) {
            f.staminaExhaustTimer = PARALYSIS_DURATION_SEC;
            f.paralysisTimer = PARALYSIS_DURATION_SEC;
            f.stunTimer = Math.max(f.stunTimer, PARALYSIS_DURATION_SEC);
          }
        } else if (p1HasVitality) {
          this.spendFighterResource(f, 'stamina', 8 * dt);
        }
        f.animState = 'block';
        f.vx *= Math.pow(0.04, dt);
        f.vz *= Math.pow(0.04, dt);
      } else {
        f.blockHoldTimer = 0;
        if (Math.abs(moveX) > 0.01 || Math.abs(moveZ) > 0.01) {
          if (f.team === 'player1' && this.sprintActive && this.mode !== 'world_explore') {
            f.stamina = Math.max(0, f.stamina - 7.5 * dt);
            f.staminaRegenDelayTimer = 0.5;
            if (f.stamina <= 0.1) {
              f.stamina = 0;
              this.sprintActive = false;
            }
          }
          const sp = f.statsDerived.moveSpeed * speedMult;
          const curSpeed = Math.hypot(f.vx, f.vz);
          const turningAgainst = curSpeed > 0.4 && (moveX * f.vx + moveZ * f.vz) < 0 ? 1.38 : 1.0;
          const accel = (f.isAirborne ? 14.5 : 22.5) * turningAgainst;
          f.vx += (moveX * sp - f.vx) * Math.min(1, dt * accel);
          f.vz += (moveZ * sp - f.vz) * Math.min(1, dt * accel);
          const desiredYaw = Math.atan2(moveX, moveZ);
          let diffYaw = desiredYaw - f.yaw;
          while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
          while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
          if (f.animState !== 'attack' && f.animState !== 'heavy' && f.animState !== 'power') {
            f.yaw += diffYaw * (1 - Math.exp(-20 * dt));
            f.animState = 'run';
            targetBank = Math.max(-0.28, Math.min(0.28, diffYaw * 0.44));
          }
          f.walkPhase += dt * (sp / 5.4) * (f.isAirborne ? 0.35 : 1);
        } else {
          const damp = f.isAirborne ? 0.35 : 0.004;
          f.vx *= Math.pow(damp, dt);
          f.vz *= Math.pow(damp, dt);
          if (f.animState === 'run' || f.animState === 'block') {
            f.animState = 'idle';
          }
        }
      }
    } else {
      f.blockHoldTimer = 0;
      f.vx *= Math.pow(0.25, dt);
      f.vz *= Math.pow(0.25, dt);
    }

    f.bankAngle = (f.bankAngle || 0) + (targetBank - (f.bankAngle || 0)) * (1 - Math.exp(-12 * dt));

    if (
      (f.animState === 'attack' && f.animTime > 0.3) ||
      (f.animState === 'heavy' && f.animTime > 0.44) ||
      (f.animState === 'power' && f.animTime > 0.46) ||
      (f.animState === 'dodge' && f.dodgeTimer <= 0)
    ) {
      f.animState = 'idle';
    }

    f.x += f.vx * dt;
    f.z += f.vz * dt;
    this.constrainToArena(f, 0.54, f.y);

    // Smooth vertical platform stepping + airborne jump gravity + landing squash / Aerial Slam impact
    const targetGround = this.getTerrainHeight(f.x, f.z);
    if (f.vy > 0 || f.y > targetGround + 0.03) {
      f.isAirborne = true;
      const prevVy = f.vy;
      f.vy -= 26.5 * dt;
      f.y += f.vy * dt;
      if (f.y <= targetGround) {
        f.y = targetGround;
        f.vy = 0;
        f.isAirborne = false;
        if (f.isAerialSlamming) {
          f.isAerialSlamming = false;
          const slamDmg = Math.round(f.statsDerived.heavyDamage * 1.15);
          const col = f.avatar.slashColor || (WEAPONS[f.avatar.weaponId]?.energyColor || '#38BDF8');
          this.rings.push({
            x: f.x,
            y: targetGround + 0.1,
            z: f.z,
            radius: 0.5,
            maxRadius: 4.4,
            color: col,
            alpha: 0.96,
            life: 0.4,
            maxLife: 0.4,
            growSpeed: 11.5,
          });
          this.spawnBurst(f.x, targetGround + 0.5, f.z, col, 16);
          this.applyRadialDamage(f, f.x, f.z, 4.4, slamDmg, 9.5, true);
          this.spawnFloatingText(
            f.x,
            f.y + 2.5,
            f.z,
            this.language === 'en' ? 'Aerial Slam!' : 'ضربة السقوط!',
            '#FDE047',
            1.25
          );
          if (f.team === 'player1') {
            this.addCameraShake(0.2, 0.34);
            audioSynth.playPower();
          }
        } else if (prevVy < -2.6) {
          f.squash = 0.78;
          f.squashTimer = 0.18;
          this.spawnBurst(f.x, targetGround + 0.1, f.z, '#CBD5E1', 5);
          if (f.team === 'player1') {
            audioSynth.playLand();
          }
        }
      }
    } else {
      f.isAirborne = false;
      f.isAerialSlamming = false;
      f.y += (targetGround - f.y) * Math.min(1, dt * 14);
    }

    const desiredSquash = f.squashTimer > 0 ? (f.squash ?? 1) : f.isAirborne ? 1.1 : 1.0;
    f.squash = (f.squash ?? 1) + (desiredSquash - (f.squash ?? 1)) * (1 - Math.exp(-15 * dt));
  }

  private computeAiFighterControl(ai: SimFighter, dt: number): { mx: number; mz: number; blocking: boolean } {
    const p1 = this.getPlayer1();
    if (!p1 || p1.hp <= 0) return { mx: 0, mz: 0, blocking: false };

    ai.aiDecisionTimer -= dt;
    if (ai.aiDecisionTimer <= 0) {
      ai.aiDecisionTimer = 0.45 + Math.random() * 0.65;
      ai.aiStrafeDir = Math.random() < 0.5 ? -1 : 1;
    }

    // Smart AI Shrine Seeking: seek active Heal Shrine if HP < 55%, or close Fury Shrine
    if (ai.hp < ai.maxHp * 0.55) {
      for (const sh of this.arena.shrines) {
        if (sh.kind === 'heal' && (this.shrineCooldowns[sh.id] || 0) <= 0) {
          const sx = sh.x - ai.x;
          const sz = sh.z - ai.z;
          const sd = Math.hypot(sx, sz) || 1;
          ai.yaw = Math.atan2(sx, sz);
          return { mx: sx / sd, mz: sz / sd, blocking: false };
        }
      }
    } else {
      for (const sh of this.arena.shrines) {
        if (sh.kind === 'fury' && (this.shrineCooldowns[sh.id] || 0) <= 0) {
          const sx = sh.x - ai.x;
          const sz = sh.z - ai.z;
          const sd = Math.hypot(sx, sz);
          if (sd < 7.5) {
            ai.yaw = Math.atan2(sx, sz);
            return { mx: sx / (sd || 1), mz: sz / (sd || 1), blocking: false };
          }
        }
      }
    }

    const dx = p1.x - ai.x;
    const dz = p1.z - ai.z;
    const dist = Math.hypot(dx, dz) || 1;
    ai.yaw = Math.atan2(dx, dz);

    const weapon = WEAPONS[ai.avatar.weaponId] || WEAPONS.vanguard_sword;
    const idealDist = weapon.isRanged ? 8.6 : weapon.range * 0.85;

    // Reactive dodge/block against incoming heavy or power
    if (dist < 4.5 && (p1.animState === 'heavy' || p1.animState === 'power')) {
      if (ai.dodgeCooldown <= 0 && Math.random() < ai.aiDifficulty * 0.68) {
        ai.yaw = Math.atan2(-dz * ai.aiStrafeDir, dx * ai.aiStrafeDir);
        this.triggerDodge(ai);
        return { mx: 0, mz: 0, blocking: false };
      }
      if (Math.random() < ai.aiDifficulty * 0.45) {
        return { mx: 0, mz: 0, blocking: true };
      }
    }

    // Use Active Skills smartly in AI combat
    if (dist < 7.5 && ai.slotCooldowns[0] <= 0 && ai.energy >= 45 && Math.random() < 0.045 * ai.aiDifficulty) {
      this.triggerSkillSlot(ai, 0);
      return { mx: 0, mz: 0, blocking: false };
    }
    if (ai.slotCooldowns[1] <= 0 && ai.energy >= 40 && (ai.hp < ai.maxHp * 0.7 || dist < 6) && Math.random() < 0.035 * ai.aiDifficulty) {
      this.triggerSkillSlot(ai, 1);
      return { mx: 0, mz: 0, blocking: false };
    }

    if (dist <= weapon.range + 0.5) {
      if (ai.heavyCooldown <= 0 && Math.random() < 0.055 * ai.aiDifficulty) {
        this.triggerHeavySkill(ai);
      } else if (ai.attackCooldown <= 0 && Math.random() < 0.16 * ai.aiDifficulty) {
        this.triggerPrimaryAttack(ai);
      }
      return {
        mx: (-dz / dist) * ai.aiStrafeDir * 0.6,
        mz: (dx / dist) * ai.aiStrafeDir * 0.6,
        blocking: false,
      };
    }

    const dir = dist > idealDist ? 1 : -0.65;
    return {
      mx: (dx / dist) * dir + (-dz / dist) * ai.aiStrafeDir * 0.28,
      mz: (dz / dist) * dir + (dx / dist) * ai.aiStrafeDir * 0.28,
      blocking: false,
    };
  }

  private spawnCompanionEntity(p1: SimFighter, spendManaOnSummon: boolean): boolean {
    if (!this.companionUnlocked || !this.companionConfig) return false;
    const isPvECompanionMode =
      this.mode === 'world_explore' ||
      this.mode === 'monster_raid' ||
      this.mode === 'unified_clash' ||
      this.mode === 'free_combat' ||
      this.mode === 'dungeon_raid';
    if (!isPvECompanionMode) return false;

    const existing = this.fighters.find((f) => f.isCompanion);
    if (existing) {
      this.fighters = this.fighters.filter((f) => !f.isCompanion);
    }

    const summonMana =
      this.companionUnlockKind === 'summon' && spendManaOnSummon
        ? WORLD_MANA_STAMINA_LAWS.companionSummonCastMana
        : 0;
    if (summonMana > 0 && p1.energy < summonMana) {
      this.spawnFloatingText(
        p1.x,
        p1.y + 2.4,
        p1.z,
        this.language === 'en'
          ? `Need ${summonMana} Mana to Summon!`
          : `تحتاج ${summonMana} مانا للاستدعاء!`,
        '#F87171',
        1.1
      );
      return false;
    }

    const arch = getCompanionArchetype(this.companionConfig.archetypeId, this.companionUnlockKind);
    const scaling = getCompanionCombatScaling(
      this.opts.playerAvatar.stats,
      this.companionUnlockKind,
      this.companionConfig.bondLevel || 1,
      arch
    );

    const compAvatar: AvatarConfig = {
      ...this.opts.playerAvatar,
      name: this.companionConfig.name || (this.language === 'en' ? arch.nameEn : arch.nameAr),
      headStyle: this.companionConfig.headStyle || arch.headStyle,
      armorStyle: this.companionConfig.armorStyle || arch.armorStyle,
      backGear: this.companionConfig.backGear || arch.backGear,
      auraStyle: this.companionConfig.auraStyle || arch.auraStyle,
      weaponId: this.companionConfig.weaponId || arch.weaponId,
      primaryColor: this.companionConfig.primaryColor || arch.primaryColor,
      secondaryColor: this.companionConfig.secondaryColor || arch.secondaryColor,
      accentColor: this.companionConfig.accentColor || arch.accentColor,
      heightScale: this.companionConfig.scale || arch.scale,
      stats: { ...this.opts.playerAvatar.stats },
    };

    const spawnX = p1.x + 2.2;
    const spawnZ = p1.z + 1.2;
    const comp = this.createFighter(
      'companion_ally',
      compAvatar,
      spawnX,
      spawnZ,
      p1.yaw,
      'player1',
      Math.max(1, this.opts.playerWeaponLevel - 1 + Math.floor((scaling.bondLevel - 1) * 0.5)),
      true,
      0.86
    );
    comp.isCompanion = true;
    comp.companionRole = this.companionConfig.role || arch.role;
    comp.companionOrder = this.companionOrder;
    comp.companionHealTimer = 3.5;
    comp.companionSkillTimer = 4.2 * scaling.cooldownFactor;
    comp.maxHp = Math.max(90, Math.round(comp.maxHp * scaling.hpScale));
    comp.hp = comp.maxHp;
    comp.statsDerived = {
      ...comp.statsDerived,
      attackDamage: Math.max(8, Math.round(comp.statsDerived.attackDamage * scaling.dmgScale)),
      heavyDamage: Math.max(14, Math.round(comp.statsDerived.heavyDamage * scaling.dmgScale)),
    };
    this.fighters.push(comp);
    this.companionDeployed = true;
    this.companionRespawnTimer = 0;

    if (summonMana > 0) {
      p1.energy = Math.max(0, p1.energy - summonMana);
      this.spawnBurst(comp.x, comp.y + 1.2, comp.z, '#A855F7', 18);
      this.spawnFloatingText(
        comp.x,
        comp.y + 2.4,
        comp.z,
        this.language === 'en' ? `Ether Summon (-${summonMana} Mana)` : `استدعاء أثيري (-${summonMana} مانا)`,
        '#C084FC',
        1.15
      );
    } else {
      this.spawnBurst(comp.x, comp.y + 1.1, comp.z, '#E6B85C', 14);
      this.spawnFloatingText(
        comp.x,
        comp.y + 2.3,
        comp.z,
        this.language === 'en' ? `${comp.name} Deployed` : `انضم ${comp.name}`,
        '#E6B85C',
        1.08
      );
    }
    return true;
  }

  public toggleCompanionDeploy(): boolean {
    if (!this.companionUnlocked) return false;
    const p1 = this.getPlayer1();
    if (!p1 || p1.hp <= 0) return false;
    const activeComp = this.fighters.find((f) => f.isCompanion);
    if (activeComp || this.companionDeployed) {
      this.fighters = this.fighters.filter((f) => !f.isCompanion);
      this.companionDeployed = false;
      this.companionRespawnTimer = 0;
      this.spawnBurst(p1.x + 1.5, p1.y + 1, p1.z, '#94A3B8', 10);
      this.showBanner(
        this.language === 'en'
          ? 'Companion dismissed to reserve.'
          : 'تم صرف المرافق مؤقتاً.',
        1.8
      );
      return false;
    }
    return this.spawnCompanionEntity(p1, true);
  }

  public cycleCompanionOrder(): CompanionOrder {
    const orders: CompanionOrder[] = ['aggressive', 'guard', 'support', 'follow'];
    const idx = orders.indexOf(this.companionOrder);
    const next = orders[(idx + 1) % orders.length];
    this.companionOrder = next;
    const comp = this.fighters.find((f) => f.isCompanion);
    if (comp) {
      comp.companionOrder = next;
    }
    const labelsAr: Record<CompanionOrder, string> = {
      aggressive: 'هجوم كاسح',
      guard: 'حراسة البطل',
      support: 'إسناد وشفاء',
      follow: 'تتبّع مسالم',
    };
    const labelsEn: Record<CompanionOrder, string> = {
      aggressive: 'Aggressive',
      guard: 'Guard Hero',
      support: 'Support & Heal',
      follow: 'Follow Peacefully',
    };
    this.showBanner(
      this.language === 'en'
        ? `Companion Order: ${labelsEn[next]}`
        : `أمر المرافق: ${labelsAr[next]}`,
      1.8
    );
    return next;
  }

  public setCompanionOrder(next: CompanionOrder): void {
    this.companionOrder = next;
    const comp = this.fighters.find((f) => f.isCompanion);
    if (comp) {
      comp.companionOrder = next;
    }
  }

  private computeCompanionControl(comp: SimFighter, dt: number): { mx: number; mz: number; blocking: boolean } {
    const owner = this.fighters.find((f) => f.team === 'player1' && !f.isCompanion && f.hp > 0);
    if (!owner) return { mx: 0, mz: 0, blocking: false };

    const role = comp.companionRole || 'striker';
    const order = comp.companionOrder || this.companionOrder || 'aggressive';
    const arch = getCompanionArchetype(this.companionConfig?.archetypeId, this.companionUnlockKind);
    const scaling = getCompanionCombatScaling(
      this.opts.playerAvatar.stats,
      this.companionUnlockKind,
      this.companionConfig?.bondLevel || 1,
      arch
    );

    comp.aiDecisionTimer -= dt;
    if (comp.aiDecisionTimer <= 0) {
      comp.aiDecisionTimer = 0.7;
      comp.aiStrafeDir = comp.aiStrafeDir === 1 ? -1 : 1;
    }

    // Active Support / Healer Pulse (runs under aggressive, support, or guard when hero hurt)
    if (role === 'healer' || order === 'support') {
      comp.companionHealTimer = (comp.companionHealTimer || 0) - dt;
      if (comp.companionHealTimer <= 0 && owner.hp < owner.maxHp * 0.9) {
        comp.companionHealTimer = 5.8 * scaling.cooldownFactor;
        const healAmt = Math.max(12, Math.round(owner.maxHp * scaling.healPowerPct));
        owner.hp = Math.min(owner.maxHp, owner.hp + healAmt);
        comp.hp = Math.min(comp.maxHp, comp.hp + Math.round(comp.maxHp * 0.14));
        if (this.companionUnlockKind === 'summon') {
          owner.energy = Math.min(owner.maxEnergy, owner.energy + 10);
        }
        this.spawnFloatingText(
          owner.x,
          owner.y + 2.4,
          owner.z,
          this.language === 'en' ? `+${healAmt} Companion Aid` : `+${healAmt} مساندة المرافق`,
          '#34D399',
          1.08
        );
        this.rings.push({
          x: owner.x,
          y: owner.y + 0.1,
          z: owner.z,
          radius: 0.4,
          maxRadius: 3.6,
          color: '#34D399',
          alpha: 0.85,
          life: 0.42,
          maxLife: 0.42,
          growSpeed: 8.5,
        });
      }
    }

    const ox = owner.x - comp.x;
    const oz = owner.z - comp.z;
    const ownerDist = Math.hypot(ox, oz) || 1;
    const maxLeash = order === 'follow' ? 4.5 : order === 'guard' ? 8.5 : this.mode === 'world_explore' ? 15 : 18;
    if (ownerDist > maxLeash + 12) {
      // Unstick companion if separated far behind scenery obstacles
      comp.x = owner.x - Math.sin(owner.yaw) * 2.2;
      comp.z = owner.z - Math.cos(owner.yaw) * 2.2;
      this.constrainToArena(comp, 0.52, comp.y);
      comp.vx = 0;
      comp.vz = 0;
      return { mx: 0, mz: 0, blocking: false };
    }
    if (ownerDist > maxLeash) {
      comp.yaw = Math.atan2(ox, oz);
      return { mx: ox / ownerDist, mz: oz / ownerDist, blocking: false };
    }

    // Peaceful Follow Order: shadow owner closely without initiating fights
    if (order === 'follow') {
      const targetDist = 2.6;
      if (ownerDist > targetDist) {
        comp.yaw = Math.atan2(ox, oz);
        return { mx: (ox / ownerDist) * 0.95, mz: (oz / ownerDist) * 0.95, blocking: false };
      }
      return { mx: 0, mz: 0, blocking: false };
    }

    // Find closest relevant hostile (monsters/enemies near owner if guarding/supporting)
    let bestTarget: { x: number; z: number; dist: number } | null = null;
    const maxSearchFromOwner = order === 'guard' ? 10 : order === 'support' ? 13 : 19;
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      if (Math.hypot(m.x - owner.x, m.z - owner.z) > maxSearchFromOwner) continue;
      const d = Math.hypot(m.x - comp.x, m.z - comp.z);
      if (!bestTarget || d < bestTarget.dist) bestTarget = { x: m.x, z: m.z, dist: d };
    }
    for (const ef of this.fighters) {
      if (ef.team !== 'enemy' || ef.hp <= 0) continue;
      const d = Math.hypot(ef.x - comp.x, ef.z - comp.z);
      if (!bestTarget || d < bestTarget.dist) bestTarget = { x: ef.x, z: ef.z, dist: d };
    }

    if (!bestTarget) {
      const followDist = role === 'guardian' || order === 'guard' ? 2.4 : 3.2;
      if (ownerDist > followDist) {
        comp.yaw = Math.atan2(ox, oz);
        return { mx: (ox / ownerDist) * 0.9, mz: (oz / ownerDist) * 0.9, blocking: false };
      }
      return { mx: 0, mz: 0, blocking: false };
    }

    const dx = bestTarget.x - comp.x;
    const dz = bestTarget.z - comp.z;
    const dist = bestTarget.dist || 1;
    comp.yaw = Math.atan2(dx, dz);

    // Deterministic Active Archetype Skill on Cooldown (replaces old random chance checks)
    comp.companionSkillTimer = Math.max(0, (comp.companionSkillTimer || 0) - dt);
    if (comp.companionSkillTimer <= 0 && dist <= 7.5) {
      comp.companionSkillTimer = 7.2 * scaling.cooldownFactor;
      if (role === 'guardian') {
        comp.shieldActive = true;
        comp.shieldTimer = 3.5;
        owner.shieldActive = true;
        owner.shieldTimer = Math.max(owner.shieldTimer, 2.2);
        this.rings.push({
          x: comp.x,
          y: comp.y + 0.1,
          z: comp.z,
          radius: 0.5,
          maxRadius: 4.5,
          color: arch.accentColor,
          alpha: 0.9,
          life: 0.42,
          maxLife: 0.42,
          growSpeed: 10.5,
        });
        this.applyRadialDamage(
          comp,
          comp.x,
          comp.z,
          4.5,
          Math.round(comp.statsDerived.heavyDamage * 0.85),
          8.0,
          false,
          this.getWeaponElement(comp.avatar.weaponId)
        );
      } else if (role === 'striker') {
        if (!WEAPONS[comp.avatar.weaponId]?.isRanged) {
          comp.vx = (dx / dist) * 11;
          comp.vz = (dz / dist) * 11;
        }
        this.triggerHeavySkill(comp);
      } else {
        this.triggerHeavySkill(comp);
      }
    }

    const weapon = WEAPONS[comp.avatar.weaponId] || WEAPONS.vanguard_sword;
    const atkRange = weapon.isRanged ? 8.5 : weapon.range + 0.6;
    if (dist <= atkRange) {
      if (comp.attackCooldown <= 0) {
        this.triggerPrimaryAttack(comp);
      } else if (comp.heavyCooldown <= 0 && order === 'aggressive') {
        this.triggerHeavySkill(comp);
      }
      return {
        mx: (-dz / dist) * comp.aiStrafeDir * 0.45,
        mz: (dx / dist) * comp.aiStrafeDir * 0.45,
        blocking: (role === 'guardian' || order === 'guard') && dist < 3.2 && comp.attackCooldown > 0.15,
      };
    }

    return {
      mx: dx / dist,
      mz: dz / dist,
      blocking: false,
    };
  }

  private updateMonster(m: SimMonster, dt: number) {
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt * 4.5);
    if (m.frozenTimer > 0) m.frozenTimer = Math.max(0, m.frozenTimer - dt);
    if (m.burningTimer > 0) m.burningTimer = Math.max(0, m.burningTimer - dt);
    if (m.shockedTimer > 0) m.shockedTimer = Math.max(0, m.shockedTimer - dt);
    if (m.stunTimer > 0) m.stunTimer = Math.max(0, m.stunTimer - dt);
    const monZone = this.getTerrainZoneKindAt(m.x, m.z);
    if (monZone === 'water_lake' || monZone === 'healing_spring') {
      m.burningTimer = 0;
    }
    if (m.attackTimer > 0) m.attackTimer = Math.max(0, m.attackTimer - dt);
    if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);

    const def = MONSTERS[m.archetype] || MONSTERS.ash_stalker;
    const p1 = this.getPlayer1();
    if (!p1 || p1.hp <= 0) return;

    let targetFighter: SimFighter = p1;
    let bestD = Math.hypot(p1.x - m.x, p1.z - m.z);
    for (const f of this.fighters) {
      if (f.team !== 'player1' || f.hp <= 0 || f.id === p1.id) continue;
      const fd = Math.hypot(f.x - m.x, f.z - m.z);
      if (fd + 1.2 < bestD) {
        bestD = fd;
        targetFighter = f;
      }
    }

    const dx = targetFighter.x - m.x;
    const dz = targetFighter.z - m.z;
    const dist = Math.hypot(dx, dz) || 1;
    const frenzyMult = this.activeModifiers.includes('frenzy') ? 1.28 : 1.0;
    const speedMult = (m.frozenTimer > 0 ? 0.42 : 1.0) * (m.enraged ? 1.25 : 1.0) * frenzyMult;

    // Overworld leash: don't aggro from across the continent or chase player into any Safe City
    if (this.mode === 'world_explore') {
      const p1InSafeCity = Boolean(isInSafeCity(p1.x, p1.z));
      if (Math.hypot(p1.x - m.x, p1.z - m.z) > 22 || p1InSafeCity) {
        m.vx *= Math.pow(0.08, dt);
        m.vz *= Math.pow(0.08, dt);
        m.telegraphTimer = 0;
        m.pendingStrike = false;
        const monsterCity = isInSafeCity(m.x, m.z);
        if (monsterCity) {
          const dCity = Math.hypot(m.x - monsterCity.x, m.z - monsterCity.z);
          const minDist = monsterCity.safeRadius + 1.5;
          if (dCity < minDist && dCity > 0.05) {
            m.x = monsterCity.x + ((m.x - monsterCity.x) / dCity) * minDist;
            m.z = monsterCity.z + ((m.z - monsterCity.z) / dCity) * minDist;
          }
        }
        return;
      }
      const monsterOwnCity = isInSafeCity(m.x, m.z);
      if (monsterOwnCity) {
        const dCity = Math.hypot(m.x - monsterOwnCity.x, m.z - monsterOwnCity.z);
        const minDist = monsterOwnCity.safeRadius + 1.5;
        if (dCity < minDist && dCity > 0.05) {
          m.x = monsterOwnCity.x + ((m.x - monsterOwnCity.x) / dCity) * minDist;
          m.z = monsterOwnCity.z + ((m.z - monsterOwnCity.z) / dCity) * minDist;
        }
        return;
      }
    }

    if (m.telegraphTimer > 0) {
      m.telegraphTimer -= dt;
      m.vx *= 0.85;
      m.vz *= 0.85;
      if (m.telegraphTimer <= 0 && m.pendingStrike) {
        m.pendingStrike = false;
        m.attackTimer = 0.36;
        if (m.archetype === 'venom_crawler' || m.archetype === 'sand_scorpion' || m.archetype === 'mire_slime') {
          // Toxic / Sand / Acid Lunge Dash!
          const dashForce = m.archetype === 'mire_slime' ? 12.5 : 14.5;
          m.vx = (dx / dist) * dashForce;
          m.vz = (dz / dist) * dashForce;
        }
        this.rings.push({
          x: m.x,
          y: m.y + 0.08,
          z: m.z,
          radius: 0.5,
          maxRadius: m.telegraphRadius,
          color: def.accentColor,
          alpha: 0.9,
          life: 0.35,
          maxLife: 0.35,
          growSpeed: m.telegraphRadius * 2.8,
        });
        this.spawnBurst(m.x, m.y + 0.8, m.z, def.accentColor, 12);
        const strikeDmg = Math.round(def.damage * (m.dmgMult || 1));
        for (const tf of this.fighters) {
          if (tf.team === 'player1' && tf.hp > 0 && Math.hypot(tf.x - m.x, tf.z - m.z) <= m.telegraphRadius + 0.45) {
            this.damageFighter(null, tf, strikeDmg, m.isBoss ? 9.5 : 6.5, m.isBoss);
          }
        }
        // Void Colossus fires 3 dark void orbs after slam!
        if (m.archetype === 'void_colossus') {
          const baseAng = Math.atan2(dx, dz);
          [-0.35, 0, 0.35].forEach((off) => {
            const a = baseAng + off;
            this.projectiles.push({
              id: this.nextId('mp'),
              ownerId: m.id,
              team: 'enemy',
              x: m.x + Math.sin(a) * 1.1,
              y: m.y + 1.5,
              z: m.z + Math.cos(a) * 1.1,
              vx: Math.sin(a) * 12.5,
              vz: Math.cos(a) * 12.5,
              color: def.accentColor,
              coreColor: '#38BDF8',
              radius: 0.34,
              kind: 'orb',
              damage: Math.round(def.damage * 0.72),
              knockback: 5,
              life: 2.0,
              homing: false,
              critical: false,
            });
          });
        }
      }
    } else if (m.stunTimer <= 0) {
      m.yaw = Math.atan2(dx, dz);

      if (def.isRanged && dist < 4.2) {
        // Ranged monsters kite away smartly when player rushes them!
        const sp = def.speed * speedMult * 0.88;
        m.vx += (-(dx / dist) * sp - m.vx) * Math.min(1, dt * 6);
        m.vz += (-(dz / dist) * sp - m.vz) * Math.min(1, dt * 6);
        m.walkPhase += dt * (sp / 4.2);
      } else if (dist > def.attackRange) {
        // Smart Flanking Angle offset so monsters surround instead of stacking linearly!
        const flankAng = m.yaw + (m.flankSlot - 2) * (dist > 4.5 ? 0.42 : 0.12);
        const sp = def.speed * speedMult;
        m.vx += (Math.sin(flankAng) * sp - m.vx) * Math.min(1, dt * 6);
        m.vz += (Math.cos(flankAng) * sp - m.vz) * Math.min(1, dt * 6);
        m.walkPhase += dt * (sp / 4.2);
      } else {
        m.vx *= Math.pow(0.08, dt);
        m.vz *= Math.pow(0.08, dt);
        if (m.attackCooldown <= 0) {
          const cdMult = (m.enraged ? 0.76 : 1.0) * (this.activeModifiers.includes('frenzy') ? 0.75 : 1.0);
          if (def.isRanged) {
            m.attackCooldown = 1.75 * cdMult;
            m.attackTimer = 0.25;
            this.projectiles.push({
              id: this.nextId('mp'),
              ownerId: m.id,
              team: 'enemy',
              x: m.x + (dx / dist) * 0.8,
              y: m.y + 1.2,
              z: m.z + (dz / dist) * 0.8,
              vx: (dx / dist) * 12.2,
              vz: (dz / dist) * 12.2,
              color:
                m.archetype === 'frost_specter' || m.archetype === 'storm_harpy'
                  ? '#38BDF8'
                  : m.archetype === 'abyssal_mage'
                    ? '#A855F7'
                    : '#F97316',
              coreColor: m.archetype === 'storm_harpy' ? '#FFFFFF' : '#FEF08A',
              radius: m.archetype === 'crimson_drake' ? 0.34 : 0.28,
              kind: m.archetype === 'storm_harpy' ? 'orb' : 'fireball',
              damage: Math.round(def.damage * (m.dmgMult || 1)),
              knockback: 4,
              life: 1.85,
              homing: false,
              critical: false,
              chillEffect: m.archetype === 'frost_specter',
            });
          } else if (
            m.archetype === 'obsidian_golem' ||
            m.archetype === 'crystal_golem' ||
            m.archetype === 'forest_treant' ||
            m.archetype === 'venom_crawler' ||
            m.archetype === 'sand_scorpion' ||
            m.archetype === 'mire_slime' ||
            m.isBoss
          ) {
            m.telegraphTimer =
              m.archetype === 'venom_crawler' || m.archetype === 'sand_scorpion' || m.archetype === 'mire_slime'
                ? 0.45
                : m.isBoss
                  ? 0.7
                  : 0.78;
            m.pendingStrike = true;
            m.attackCooldown = (m.isBoss ? 2.0 : 2.4) * cdMult;
          } else {
            m.attackCooldown = 1.2 * cdMult;
            m.attackTimer = 0.28;
            if (dist <= def.attackRange + 0.75) {
              this.damageFighter(null, targetFighter, Math.round(def.damage * (m.dmgMult || 1)), 4.2, false);
            }
          }
        }
      }
    }

    for (const other of this.monsters) {
      if (other.id === m.id) continue;
      const sx = m.x - other.x;
      const sz = m.z - other.z;
      const sd = Math.hypot(sx, sz);
      if (sd > 0.01 && sd < 1.48) {
        m.vx += (sx / sd) * 3.8 * dt;
        m.vz += (sz / sd) * 3.8 * dt;
      }
    }

    m.x += m.vx * dt;
    m.z += m.vz * dt;
    if (this.mode === 'world_explore') {
      for (const city of WORLD_CITIES) {
        const dCity = Math.hypot(m.x - city.x, m.z - city.z);
        const minDist = city.safeRadius + 1.5;
        if (dCity < minDist && dCity > 0.05) {
          m.x = city.x + ((m.x - city.x) / dCity) * minDist;
          m.z = city.z + ((m.z - city.z) / dCity) * minDist;
        }
      }
    }
    this.constrainToArena(m, Math.max(0.5, (def.scale || 1) * 0.52), m.y);
    const groundY = this.getTerrainHeight(m.x, m.z);
    m.y += (groundY - m.y) * Math.min(1, dt * 12);
  }

  private updateOverworldNpcAi(dt: number) {
    if (this.npcStates.length === 0) return;
    const p1 = this.getPlayer1();
    const en = this.language === 'en';
    const isNight = this.worldTimeHour >= 19 || this.worldTimeHour < 5.5;
    if (this.sheatheWarnCooldown > 0) this.sheatheWarnCooldown = Math.max(0, this.sheatheWarnCooldown - dt);

    // Track escape / witness recognition for active city crime
    if (p1 && this.activeCityCrime) {
      const crimeCity = ATLAS_CITIES.find((c) => c.id === this.activeCityCrime!.cityId);
      const anyLivingWitness = this.npcStates.some(
        (w) => !w.dead && w.recognizedCrime && (!w.cityId || w.cityId === this.activeCityCrime!.cityId)
      );
      this.activeCityCrime.recognized = anyLivingWitness;
      if (crimeCity) {
        const distFromCity = Math.hypot(p1.x - crimeCity.x, p1.z - crimeCity.z);
        if (distFromCity > crimeCity.safeRadius + 10) {
          if (anyLivingWitness) {
            this.triggerCityBan(crimeCity.id, crimeCity.nameAr, crimeCity.nameEn, 280);
          } else {
            this.showBanner(
              en
                ? `Escaped ${crimeCity.nameEn} unseen — no ban recorded!`
                : `خرجت من ${crimeCity.nameAr} دون شهود أحياء — أفلتّ من الحظر!`,
              3.0
            );
          }
          for (const n of this.npcStates) {
            if (!n.cityId || n.cityId === crimeCity.id) {
              n.isHostile = false;
              n.recognizedCrime = false;
            }
          }
          this.activeCityCrime = null;
        }
      }
    }

    const safeCityP1 = p1 ? isInSafeCity(p1.x, p1.z) : null;
    if (p1 && safeCityP1 && !this.bannedCities.has(safeCityP1.id) && !this.activeCityCrime && !this.weaponSheathed && this.sheatheWarnCooldown <= 0) {
      const nearbyGuard = this.npcStates.find(
        (n) => !n.dead && (n.role === 'guard' || n.role === 'gatekeeper') && Math.hypot(n.x - p1.x, n.z - p1.z) <= 13
      );
      if (nearbyGuard) {
        this.sheatheWarnCooldown = 9.0;
        this.npcDialogue = en
          ? `${nearbyGuard.name}: "Sheathe your weapon [L] inside the sanctuary walls!"`
          : `${nearbyGuard.name}: «أخفِ سلاحك [L] داخل أسوار المدينة الآمنة!»`;
        this.npcDialogueTimer = 4.2;
      }
    }

    const havenCaravanRoutes = [
      { x: 16, z: 10 },
      { x: 12, z: 62 },
      { x: -12, z: 54 },
      { x: 24, z: -22 },
      { x: -6, z: -26 },
    ];

    for (let i = 0; i < this.npcStates.length; i++) {
      const npc = this.npcStates[i];
      if (npc.hitFlash > 0) npc.hitFlash = Math.max(0, npc.hitFlash - dt * 3.5);
      if (npc.dead) continue;
      if (p1 && Math.hypot(npc.x - p1.x, npc.z - p1.z) > 135) continue;
      if (npc.attackCd > 0) npc.attackCd = Math.max(0, npc.attackCd - dt);

      const homeCity = npc.cityId ? ATLAS_CITIES.find((c) => c.id === npc.cityId) : null;
      const cityCenterX = homeCity ? homeCity.x : 0;
      const cityCenterZ = homeCity ? homeCity.z : 0;

      // Banned city immediate guard hostility on sight
      if (
        p1 &&
        (npc.role === 'guard' || npc.role === 'gatekeeper') &&
        npc.cityId &&
        this.bannedCities.has(npc.cityId) &&
        Math.hypot(npc.x - p1.x, npc.z - p1.z) <= 36
      ) {
        npc.isHostile = true;
      }

      // 1. Utility threat assessment: nearest alive monster
      let nearestMonster: SimMonster | null = null;
      let nearestMonsterDist = Infinity;
      for (const m of this.monsters) {
        if (m.hp <= 0) continue;
        const d = Math.hypot(m.x - npc.x, m.z - npc.z);
        if (d < nearestMonsterDist) {
          nearestMonsterDist = d;
          nearestMonster = m;
        }
      }

      let desiredSpeed = 0;
      let faceX = npc.x + Math.sin(npc.homeYaw);
      let faceZ = npc.z + Math.cos(npc.homeYaw);
      const isCombatResponder = npc.role === 'guard' || npc.role === 'dungeoneer' || npc.role === 'gatekeeper';
      const isDuskOrNight = this.worldTimeHour >= 17.5 || this.worldTimeHour < 6.0;

      if (isCombatResponder && npc.isHostile && p1 && p1.hp > 0) {
        const distP1 = Math.hypot(p1.x - npc.x, p1.z - npc.z);
        if (distP1 > 65) {
          npc.isHostile = false;
        } else {
          npc.aiState = 'guard_engage';
          npc.targetX = p1.x;
          npc.targetZ = p1.z;
          faceX = p1.x;
          faceZ = p1.z;
          if (distP1 > 2.4) {
            desiredSpeed = npc.role === 'gatekeeper' ? 6.0 : 5.5;
          } else if (npc.attackCd <= 0) {
            const strikeDmg = npc.role === 'gatekeeper' ? 34 : npc.rankGrade === 'A' ? 28 : 22;
            npc.attackCd = 1.05;
            this.spawnBurst(p1.x, p1.y + 1.1, p1.z, '#EF4444', 8);
            this.damageFighter(null, p1, strikeDmg, 4.2, false);
          }
        }
      } else if (isCombatResponder) {
        const engageRadius = npc.role === 'guard' ? 25 : npc.role === 'gatekeeper' ? 24 : 21;
        const monsterNearGate =
          nearestMonster && Math.hypot(nearestMonster.x - npc.homeX, nearestMonster.z - npc.homeZ) <= engageRadius;
        if (nearestMonster && monsterNearGate) {
          npc.aiState = 'guard_engage';
          npc.targetX = nearestMonster.x;
          npc.targetZ = nearestMonster.z;
          faceX = nearestMonster.x;
          faceZ = nearestMonster.z;
          if (nearestMonsterDist > 2.6) {
            desiredSpeed = npc.role === 'dungeoneer' ? 5.2 : 4.7;
          } else if (npc.attackCd <= 0) {
            const strikeDmg = npc.rankGrade === 'A' ? 42 : npc.rankGrade === 'B' ? 34 : 28;
            npc.attackCd = 1.15;
            nearestMonster.hp = Math.max(0, nearestMonster.hp - strikeDmg);
            nearestMonster.hitFlash = 0.9;
            this.spawnBurst(nearestMonster.x, 1.1, nearestMonster.z, npc.accentColor || '#E6B85C', 8);
            this.spawnFloatingText(
              nearestMonster.x,
              2.2,
              nearestMonster.z,
              this.language === 'en'
                ? `${npc.role === 'dungeoneer' ? 'Adventurer' : npc.role === 'gatekeeper' ? 'Gatekeeper' : 'Guard'} Strike -${strikeDmg}`
                : `${npc.role === 'dungeoneer' ? 'ضربة مغامر' : npc.role === 'gatekeeper' ? 'ضربة حارس البوابة' : 'ضربة حارس'} -${strikeDmg}`,
              npc.accentColor || '#E6B85C',
              0.92
            );
          }
        } else {
          npc.aiState = 'patrol';
          npc.pauseTimer -= dt;
          if (npc.pauseTimer <= 0) {
            npc.pauseTimer = npc.role === 'gatekeeper' ? 4.8 + (i % 3) : 3.6 + (i % 3) * 1.3;
            const ang = (i * 1.7 + this.time * 0.25) % (Math.PI * 2);
            const patrolSpan = npc.role === 'dungeoneer' ? 12 : npc.role === 'gatekeeper' ? 4.2 : 7.5;
            npc.targetX = npc.homeX + Math.cos(ang) * patrolSpan;
            npc.targetZ = npc.homeZ + Math.sin(ang) * patrolSpan;
          }
          desiredSpeed = Math.hypot(npc.targetX - npc.x, npc.targetZ - npc.z) > 0.6 ? (npc.role === 'gatekeeper' ? 1.8 : 2.25) : 0;
          if (desiredSpeed > 0) {
            faceX = npc.targetX;
            faceZ = npc.targetZ;
          }
        }
      } else if ((nearestMonster && nearestMonsterDist < 14) || npc.aiState === 'flee' || (npc.recognizedCrime && this.activeCityCrime)) {
        // Non-combat civilian/woman/child/merchant flees toward their City Sanctuary Plaza
        npc.aiState = 'flee';
        npc.targetX = cityCenterX;
        npc.targetZ = cityCenterZ;
        faceX = cityCenterX;
        faceZ = cityCenterZ;
        desiredSpeed = Math.hypot(npc.x - cityCenterX, npc.z - cityCenterZ) > 9 ? (npc.role === 'child' ? 5.0 : 4.4) : 0;
      } else if (p1 && Math.hypot(p1.x - npc.x, p1.z - npc.z) < 5.2) {
        // Greet hero when standing nearby
        desiredSpeed = 0;
        faceX = p1.x;
        faceZ = p1.z;
      } else if (npc.worldSchedule === 'caravan') {
        npc.aiState = 'caravan';
        const routes =
          !npc.cityId || npc.cityId === 'haven_sanctuary'
            ? havenCaravanRoutes
            : [
                { x: cityCenterX + 14, z: cityCenterZ + 6 },
                { x: cityCenterX + 6, z: cityCenterZ + 18 },
                { x: cityCenterX - 14, z: cityCenterZ + 8 },
                { x: cityCenterX - 6, z: cityCenterZ - 16 },
              ];
        const wp = routes[npc.waypointIdx % routes.length];
        npc.targetX = wp.x;
        npc.targetZ = wp.z;
        const dWp = Math.hypot(wp.x - npc.x, wp.z - npc.z);
        if (dWp < 1.8) {
          npc.pauseTimer -= dt;
          desiredSpeed = 0;
          if (npc.pauseTimer <= 0) {
            npc.waypointIdx = (npc.waypointIdx + 1) % routes.length;
            npc.pauseTimer = 3.5;
          }
        } else {
          desiredSpeed = 2.4;
          faceX = wp.x;
          faceZ = wp.z;
        }
      } else if (isNight || (isDuskOrNight && (npc.role === 'child' || npc.role === 'woman'))) {
        // Dusk / Night: children & citizens hurry home near the City Hearth & Plaza
        npc.aiState = 'rest';
        const baseRestX = homeCity ? cityCenterX - 8 : -18;
        const baseRestZ = homeCity ? cityCenterZ + 8 : 16;
        const restX = baseRestX + ((i % 3) - 1) * 3.8;
        const restZ = baseRestZ + (Math.floor(i / 3) - 1) * 3.2;
        npc.targetX = restX;
        npc.targetZ = restZ;
        if (Math.hypot(restX - npc.x, restZ - npc.z) > 1.3) {
          desiredSpeed = npc.role === 'child' ? 3.1 : 2.25;
          faceX = restX;
          faceZ = restZ;
        } else {
          desiredSpeed = 0;
          faceX = cityCenterX;
          faceZ = cityCenterZ;
        }
      } else if (npc.role === 'child') {
        // Children play energetically around the city fountain/plaza by day
        npc.aiState = 'work';
        npc.pauseTimer -= dt;
        const distTarget = Math.hypot(npc.targetX - npc.x, npc.targetZ - npc.z);
        if (distTarget > 0.65) {
          desiredSpeed = 2.75;
          faceX = npc.targetX;
          faceZ = npc.targetZ;
        } else if (npc.pauseTimer <= 0) {
          npc.pauseTimer = 1.2 + (i % 3) * 0.55;
          const seedAng = ((Math.sin(this.time * 0.85 + i * 3.1) + 1) * 0.5) * Math.PI * 2;
          npc.targetX = cityCenterX + Math.cos(seedAng) * 8.5;
          npc.targetZ = cityCenterZ + Math.sin(seedAng) * 8.5;
        }
      } else if (npc.role === 'woman') {
        // Townswomen circulate between market stalls & city square by day
        npc.aiState = 'work';
        npc.pauseTimer -= dt;
        const distTarget = Math.hypot(npc.targetX - npc.x, npc.targetZ - npc.z);
        if (distTarget > 0.7) {
          desiredSpeed = 1.85;
          faceX = npc.targetX;
          faceZ = npc.targetZ;
        } else if (npc.pauseTimer <= 0) {
          npc.pauseTimer = 3.2 + (i % 4) * 1.1;
          const seedAng = ((Math.sin(this.time * 0.45 + i * 2.4) + 1) * 0.5) * Math.PI * 2;
          npc.targetX = (homeCity ? cityCenterX + 8 : npc.homeX) + Math.cos(seedAng) * 7.2;
          npc.targetZ = (homeCity ? cityCenterZ + 6 : npc.homeZ) + Math.sin(seedAng) * 7.2;
        }
      } else {
        // Daytime artisan / merchant / villager wander
        npc.aiState = 'work';
        npc.pauseTimer -= dt;
        const distTarget = Math.hypot(npc.targetX - npc.x, npc.targetZ - npc.z);
        if (distTarget > 0.7) {
          desiredSpeed = 1.65;
          faceX = npc.targetX;
          faceZ = npc.targetZ;
        } else if (npc.pauseTimer <= 0) {
          npc.pauseTimer = 4.5 + (i % 4) * 1.5;
          const seedAng = ((Math.sin(this.time * 0.37 + i * 2.1) + 1) * 0.5) * Math.PI * 2;
          npc.targetX = npc.homeX + Math.cos(seedAng) * 5.8;
          npc.targetZ = npc.homeZ + Math.sin(seedAng) * 5.8;
        }
      }

      if (desiredSpeed > 0) {
        const dx = npc.targetX - npc.x;
        const dz = npc.targetZ - npc.z;
        const d = Math.hypot(dx, dz) || 1;
        npc.x += (dx / d) * Math.min(d, desiredSpeed * dt);
        npc.z += (dz / d) * Math.min(d, desiredSpeed * dt);
        this.constrainToArena(npc, 0.45, 0);
        npc.isMoving = true;
        npc.walkPhase = (npc.walkPhase || 0) + dt * (desiredSpeed / 2.2);
      } else {
        npc.isMoving = false;
      }

      const desiredYaw = Math.atan2(faceX - npc.x, faceZ - npc.z);
      let diffYaw = desiredYaw - npc.yaw;
      while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
      while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
      npc.yaw += diffYaw * (1 - Math.exp(-8 * dt));
    }
  }

  private updateOverworldExplore(p1: SimFighter, _dt: number) {
    const en = this.language === 'en';
    // Region discovery check (or biome chunk name fallback)
    const regions = this.arena.regions || [];
    const coord = { cx: Math.round(p1.x / CHUNK_SIZE), cz: Math.round(p1.z / CHUNK_SIZE) };
    const chunkBiome = classifyChunkBiome(coord.cx, coord.cz);
    let matchedRegionId = chunkBiome.id;
    let matchedRegionName = trEntity(this.language, chunkBiome.id, chunkBiome.name);
    for (const reg of regions) {
      if (Math.hypot(p1.x - reg.x, p1.z - reg.z) <= reg.radius) {
        matchedRegionId = reg.id;
        matchedRegionName = trEntity(this.language, reg.id, reg.name);
        if (!this.discoveredRegions.has(reg.id)) {
          this.discoveredRegions.add(reg.id);
          this.bonusMissionGold += reg.rewardGold;
          this.opts.onDiscoverRegion?.(reg.id, matchedRegionName, reg.rewardGold, reg.rewardXp);
          audioSynth.playReward();
          this.showBanner(
            en
              ? `Discovered New Region: ${matchedRegionName}! (+${reg.rewardGold} Gold, +${reg.rewardXp} XP)`
              : `اكتشفت إقليماً جديداً: ${matchedRegionName}! (+${reg.rewardGold} ذهب، +${reg.rewardXp} خبرة)`,
            3.2
          );
          this.spawnFloatingText(
            p1.x,
            p1.y + 2.6,
            p1.z,
            en ? `New Region: ${matchedRegionName}` : `إقليم جديد: ${matchedRegionName}`,
            '#38BDF8',
            1.2
          );
        }
        break;
      }
    }
    const regionKnown =
      this.discoveredRegions.has(matchedRegionId) ||
      matchedRegionId === 'haven_village' ||
      this.eyeOfTruthActive;
    this.currentRegionId = matchedRegionId;
    this.currentRegionName = regionKnown
      ? matchedRegionName
      : en
        ? 'Uncharted Wilds'
        : 'أرض مجهولة';

    // Auto-discover Waystones when passing nearby
    for (const ws of this.arena.worldWaystones || []) {
      if (!this.discoveredWaystones.has(ws.id) && Math.hypot(p1.x - ws.x, p1.z - ws.z) <= 10.5) {
        this.discoveredWaystones.add(ws.id);
        audioSynth.playReward();
        const wsName = trEntity(this.language, ws.id, ws.name);
        this.showBanner(
          en
            ? `Waystone Activated: ${wsName} (Press [M] for Fast Travel)`
            : `تم تفعيل حجر انتقال: ${wsName} (اضغط [M] للانتقال السريع)`,
          3.0
        );
        this.spawnFloatingText(
          ws.x,
          3.4,
          ws.z,
          en ? `Activated ${wsName}` : `تم تفعيل ${wsName}`,
          '#38BDF8',
          1.2
        );
      }
    }

    // Proximity Interactable check using streamed chunks (Chest -> Gatherable Node -> Peaceful NPC -> Portal)
    let best: typeof this.nearbyInteractable = null;
    let bestDist = Infinity;

    for (const chest of this.streamedChests) {
      if (this.openedChests.has(chest.id)) continue;
      const d = Math.hypot(p1.x - chest.x, p1.z - chest.z);
      if (d <= 4.0 && d < bestDist) {
        bestDist = d;
        const chestLabel =
          chest.tier === 'mythic'
            ? en
              ? 'Mythic Chest'
              : 'الصندوق الأسطوري'
            : en
              ? 'Treasure Chest'
              : 'صندوق الكنز';
        best = {
          kind: 'chest',
          targetId: chest.id,
          label: en ? `Open ${chestLabel}` : `افتح ${chestLabel}`,
          sublabel: en ? `+${chest.gold} Gold & ${chest.gems} Gems` : `+${chest.gold} ذهب و ${chest.gems} جواهر`,
        };
      }
    }

    for (const node of this.streamedNodes) {
      if ((this.nodeRespawns[node.id] || 0) > 0) continue;
      const d = Math.hypot(p1.x - node.x, p1.z - node.z);
      if (d <= 3.8 && d < bestDist) {
        bestDist = d;
        const nodeLabel = trEntity(this.language, node.kind, node.label);
        best = {
          kind: 'node',
          targetId: node.id,
          label: en ? `Gather ${nodeLabel}` : `اجمع ${nodeLabel}`,
          sublabel: en ? 'Resource for Guild Bag & Contracts' : 'مورد لحقيبة النقابة والعقود',
        };
      }
    }

    const activeNpcList = this.npcStates.length > 0 ? this.npcStates : this.arena.worldNpcs || [];
    for (const npc of activeNpcList) {
      if ('dead' in npc && npc.dead) continue;
      if ('isHostile' in npc && npc.isHostile) continue;
      const d = Math.hypot(p1.x - npc.x, p1.z - npc.z);
      if (d <= 4.2 && d < bestDist) {
        bestDist = d;
        const knowsNpc = this.knownNpcIds.has(npc.id) || this.eyeOfTruthActive;
        const npcName = trEntity(this.language, npc.id, npc.name);
        const npcService = trNpcService(this.language, npc.id, npc.serviceLabel);
        const npcTitle = trTitleLabel(this.language, npc.title);
        best = {
          kind: 'npc',
          targetId: npc.id,
          label: knowsNpc
            ? en ? `Talk to ${npcName} (${npcService})` : `تحدّث مع ${npcName} (${npcService})`
            : en ? 'Talk to Unknown Person' : 'تحدّث مع شخص غير معروف',
          sublabel: knowsNpc
            ? npcTitle
            : en ? 'Speak to learn their name and role' : 'تحدّث معه لتعرف اسمه ودوره',
        };
      }
    }

    for (const portal of this.arena.worldPortals || []) {
      const d = Math.hypot(p1.x - portal.x, p1.z - portal.z);
      if (d <= 4.0 && d < bestDist) {
        bestDist = d;
        const portalName = trEntity(this.language, portal.id, portal.label);
        best = {
          kind: 'portal',
          targetId: portal.id,
          arenaId: portal.arenaId,
          label: en ? `Enter ${portalName}` : `ادخل ${portalName}`,
          sublabel: en ? 'Instant warp to battle arena' : 'انتقال فوري إلى ساحة القتال',
        };
      }
    }

    for (const sb of SECRET_WORLD_BOSSES) {
      if (this.defeatedSecretBossIds.has(sb.id)) continue;
      if (this.monsters.some((m) => m.secretBossId === sb.id && m.hp > 0)) continue;
      const d = Math.hypot(p1.x - sb.x, p1.z - sb.z);
      if (d <= 5.5 && d < bestDist) {
        bestDist = d;
        const sbName = trEntity(this.language, sb.id, sb.name);
        const sbTitle = trTitleLabel(this.language, sb.title);
        best = {
          kind: 'secret_boss',
          targetId: sb.id,
          label: this.eyeOfTruthActive
            ? en ? `Summon Secret Boss: ${sbName}` : `استدعِ الزعيم السري: ${sbName}`
            : en ? 'Inspect Mysterious Shrine' : 'افحص المزار الغامض',
          sublabel: this.eyeOfTruthActive
            ? en
              ? `${sbTitle} · Reward +${sb.rewardGold} Gold & Exclusive Title`
              : `${sbTitle} · جائزة +${sb.rewardGold} ذهب ولقب حصري`
            : en
              ? 'A faint ancient presence resonates inside'
              : 'تنبعث من داخله هالة قديمة غامضة',
        };
      }
    }

    for (const evt of WORLD_EVENT_ZONES) {
      if (this.completedWorldEventIds.has(evt.id) || this.activeEventZone) continue;
      const d = Math.hypot(p1.x - evt.x, p1.z - evt.z);
      if (d <= 6.5 && d < bestDist) {
        bestDist = d;
        const evtName = trEntity(this.language, evt.id, evt.name);
        best = {
          kind: 'event_zone',
          targetId: evt.id,
          label: this.eyeOfTruthActive
            ? en ? `Start Dynamic Event: ${evtName}` : `ابدأ الحدث الديناميكي: ${evtName}`
            : en ? 'Investigate Arcane Anomaly' : 'استكشف الشذوذ الأثيري',
          sublabel: this.eyeOfTruthActive
            ? en
              ? `${evt.waveCount} Waves · +${evt.rewardGold} Gold & +${evt.rewardGems} Gems`
              : `${evt.waveCount} موجات · +${evt.rewardGold} ذهب و +${evt.rewardGems} جوهرة`
            : en
              ? 'Unstable mana surges nearby'
              : 'اضطراب مانا قريب يتصاعد هنا',
        };
      }
    }

    for (const sp of this.streamedProps) {
      if (sp.kind === 'dungeon_gate' && sp.dungeonId) {
        const d = Math.hypot(p1.x - sp.x, p1.z - sp.z);
        if (d <= 5.2 && d < bestDist) {
          const dg = DUNGEONS[sp.dungeonId];
          const dgName = trEntity(this.language, sp.dungeonId, dg?.name || sp.dungeonId);
          bestDist = d;
          best = {
            kind: 'dungeon_gate',
            targetId: sp.id,
            dungeonId: sp.dungeonId,
            label: en ? `Enter Dungeon: ${dgName}` : `ادخل مغارة: ${dgName}`,
            sublabel: en
              ? `Lv.${dg?.requiredLevel || 1}+ · ${dg?.entryKeyCost || 1} Seal · +${dg?.rewardGold || 500} Gold`
              : `مستوى ${dg?.requiredLevel || 1}+ · ${dg?.entryKeyCost || 1} ختم · +${dg?.rewardGold || 500} ذهب`,
          };
        }
      } else if (sp.buildingId) {
        const b = WORLD_BUILDINGS.find((wb) => wb.id === sp.buildingId);
        if (!b) continue;
        const d = Math.hypot(p1.x - sp.x, p1.z - sp.z);
        if (d <= 5.5 && d < bestDist) {
          const safeCity = isInSafeCity(p1.x, p1.z);
          const isCityBanned = Boolean(safeCity && this.bannedCities.has(safeCity.id));
          bestDist = d;
          best = {
            kind: 'building',
            targetId: b.id,
            label: isCityBanned
              ? en
                ? `🚫 ${b.nameEn} (BANNED)`
                : `🚫 ${b.nameAr} (محظور من المدينة)`
              : en
                ? `Enter ${b.nameEn}`
                : `دخول ${b.nameAr}`,
            sublabel: isCityBanned
              ? en
                ? 'Clear your ban at another Inn or Battle Hub'
                : 'ارفع الحظر من نُزل آخر أو القائمة الرئيسية'
              : en
                ? b.subtitleEn
                : b.subtitleAr,
          };
        }
      }
    }

    for (const temple of WORLD_TEMPLES) {
      const d = Math.hypot(p1.x - temple.x, p1.z - temple.z);
      if (d <= 4.5 && d < bestDist) {
        bestDist = d;
        const claimed = this.claimedTemples.has(temple.id);
        best = {
          kind: 'temple',
          targetId: temple.id,
          label: en
            ? claimed
              ? `Inspect ${temple.nameEn} (Blessed)`
              : `Commune at ${temple.nameEn}`
            : claimed
              ? `فحص ${temple.nameAr} (نلت البركة)`
              : `ادخل محراب ${temple.nameAr}`,
          sublabel: en
            ? `Lv.${temple.requiredLevel}+ Trial · Reward: ${temple.rewardTitleEn}`
            : `اختبار مستوى ${temple.requiredLevel}+ · المكافأة: ${temple.rewardTitleAr}`,
        };
      }
    }

    for (const rep of WORLD_REPLICATORS) {
      const d = Math.hypot(p1.x - rep.x, p1.z - rep.z);
      if (d <= 4.5 && d < bestDist) {
        bestDist = d;
        best = {
          kind: 'replicator',
          targetId: rep.id,
          label: en ? `Use ${rep.nameEn}` : `استخدم ${rep.nameAr}`,
          sublabel: en
            ? 'Replicate Ore, Crystals & Herbs (requires 1 owned sample)'
            : 'نسخ الخامات والأعشاب والبلورات (يتطلب امتلاك عينة واحدة)',
        };
      }
    }

    // Track active dynamic event zone wave progression
    if (this.activeEventZone) {
      const evt = this.activeEventZone.def;
      const evtName = trEntity(this.language, evt.id, evt.name);
      const remaining = this.monsters.filter((m) => m.hp > 0 && m.eventZoneId === evt.id).length;
      if (remaining === 0) {
        if (this.activeEventZone.wave < this.activeEventZone.waveCount) {
          this.activeEventZone.wave += 1;
          this.spawnWorldEventWave(evt, this.activeEventZone.wave);
          audioSynth.playWorldEventHorn();
          this.showBanner(
            en
              ? `${evtName} — Wave ${this.activeEventZone.wave} of ${this.activeEventZone.waveCount}!`
              : `${evtName} — الموجة ${this.activeEventZone.wave} من ${this.activeEventZone.waveCount}!`,
            3.0
          );
        } else {
          this.completedWorldEventIds.add(evt.id);
          this.worldEventsCompletedCount += 1;
          this.opts.onCompleteWorldEvent?.(evt);
          audioSynth.playAchievementUnlock();
          this.rings.push({
            x: evt.x,
            y: 0.14,
            z: evt.z,
            radius: 0.8,
            maxRadius: 9.5,
            color: evt.color,
            alpha: 0.98,
            life: 0.65,
            maxLife: 0.65,
            growSpeed: 15,
            isFusion: true,
            secondaryColor: '#FDE047',
          });
          this.spawnFloatingText(
            p1.x,
            p1.y + 2.7,
            p1.z,
            en ? `Event Cleared: ${evtName}!` : `اكتمل حدث: ${evtName}!`,
            '#38BDF8',
            1.3
          );
          this.showBanner(
            en
              ? `Etheria Triumphed! Completed ${evtName} (+${evt.rewardGold} Gold, +${evt.rewardGems} Gems, +${evt.rewardMarks} Marks)`
              : `انتصر الأثير! أكملت ${evtName} (+${evt.rewardGold} ذهب، +${evt.rewardGems} جوهرة، +${evt.rewardMarks} شارة)`,
            4.0
          );
          this.activeEventZone = null;
        }
      }
    }

    this.nearbyInteractable = best;
  }

  public setAutoLockOnAttack(enabled: boolean) {
    this.autoLockOnAttack = enabled;
  }

  public setAutoDrinkHeal(enabled: boolean) {
    this.autoDrinkHeal = enabled;
  }

  private pushOutCircle(
    ent: { x: number; z: number; vx?: number; vz?: number },
    cx: number,
    cz: number,
    minD: number
  ) {
    const dx = ent.x - cx;
    const dz = ent.z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq >= minD * minD) return;
    const d = Math.sqrt(dSq);
    if (d < 0.001) {
      ent.x = cx + minD;
      return;
    }
    const nx = dx / d;
    const nz = dz / d;
    ent.x = cx + nx * minD;
    ent.z = cz + nz * minD;
    // Slide smoothly along tangent instead of bouncing/sticking
    if (typeof ent.vx === 'number' && typeof ent.vz === 'number') {
      const vn = ent.vx * nx + ent.vz * nz;
      if (vn < 0) {
        ent.vx -= vn * nx;
        ent.vz -= vn * nz;
      }
    }
  }

  private pushOutOrientedBox(
    ent: { x: number; z: number; vx?: number; vz?: number },
    bx: number,
    bz: number,
    rotY: number,
    halfW: number,
    halfD: number,
    entRadius: number
  ) {
    const dx = ent.x - bx;
    const dz = ent.z - bz;
    const maxBound = Math.hypot(halfW, halfD) + entRadius;
    if (Math.abs(dx) > maxBound || Math.abs(dz) > maxBound) return;

    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    // World -> local box coordinates (rotation around Y)
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;

    const clampedX = Math.max(-halfW, Math.min(halfW, lx));
    const clampedZ = Math.max(-halfD, Math.min(halfD, lz));
    const px = lx - clampedX;
    const pz = lz - clampedZ;
    const distSq = px * px + pz * pz;

    if (distSq >= entRadius * entRadius) return;

    let nLocalX = 0;
    let nLocalZ = 0;
    let pushLen = 0;

    if (distSq > 0.00001) {
      const dist = Math.sqrt(distSq);
      nLocalX = px / dist;
      nLocalZ = pz / dist;
      pushLen = entRadius - dist;
    } else {
      // Center of entity is inside the box: push along shallowest face
      const penX = halfW - Math.abs(lx);
      const penZ = halfD - Math.abs(lz);
      if (penX < penZ) {
        nLocalX = lx >= 0 ? 1 : -1;
        pushLen = penX + entRadius;
      } else {
        nLocalZ = lz >= 0 ? 1 : -1;
        pushLen = penZ + entRadius;
      }
    }

    // Local normal -> world normal
    const wx = nLocalX * cos + nLocalZ * sin;
    const wz = -nLocalX * sin + nLocalZ * cos;
    ent.x += wx * pushLen;
    ent.z += wz * pushLen;

    if (typeof ent.vx === 'number' && typeof ent.vz === 'number') {
      const vn = ent.vx * wx + ent.vz * wz;
      if (vn < 0) {
        ent.vx -= vn * wx;
        ent.vz -= vn * wz;
      }
    }
  }

  private constrainToArena(
    ent: { x: number; z: number; vx?: number; vz?: number },
    entityRadius = 0.55,
    entityY = 0
  ) {
    const maxR = this.arena.radius - 0.85;
    const dist = Math.hypot(ent.x, ent.z);
    if (dist > maxR && dist > 0.001) {
      ent.x = (ent.x / dist) * maxR;
      ent.z = (ent.z / dist) * maxR;
    }

    // Smooth shoreline barrier against deep ocean & deep inner seas in Overworld
    if (this.mode === 'world_explore' && isDeepWaterBlocked(ent.x, ent.z)) {
      const gx = evaluateBaseGeography(ent.x + 8, ent.z).elevation - evaluateBaseGeography(ent.x - 8, ent.z).elevation;
      const gz = evaluateBaseGeography(ent.x, ent.z + 8).elevation - evaluateBaseGeography(ent.x, ent.z - 8).elevation;
      const gLen = Math.hypot(gx, gz);
      if (gLen > 1e-5) {
        const nx = gx / gLen;
        const nz = gz / gLen;
        for (let step = 0; step < 6 && isDeepWaterBlocked(ent.x, ent.z); step++) {
          ent.x += nx * 1.6;
          ent.z += nz * 1.6;
        }
        if (typeof ent.vx === 'number' && typeof ent.vz === 'number') {
          const vn = ent.vx * nx + ent.vz * nz;
          if (vn < 0) {
            ent.vx -= vn * nx;
            ent.vz -= vn * nz;
          }
        }
      }
    }

    for (const pillar of this.arena.pillars) {
      this.pushOutCircle(ent, pillar.x, pillar.z, pillar.radius + entityRadius);
    }

    // Raised platform walls: block horizontal entry when too tall to step up without jumping
    for (const plat of this.arena.platforms) {
      if (plat.height - entityY > 0.92) {
        this.pushOutCircle(ent, plat.x, plat.z, plat.radius + entityRadius * 0.72);
      }
    }

    // Arena arch stone columns (keep center span walkable!)
    for (const arch of this.arena.arches) {
      if (Math.abs(ent.x - arch.x) > arch.width + 2 || Math.abs(ent.z - arch.z) > arch.width + 2) continue;
      const cos = Math.cos(arch.rotY);
      const sin = Math.sin(arch.rotY);
      const halfW = arch.width * 0.5;
      this.pushOutCircle(ent, arch.x - cos * halfW, arch.z + sin * halfW, 0.58 + entityRadius);
      this.pushOutCircle(ent, arch.x + cos * halfW, arch.z - sin * halfW, 0.58 + entityRadius);
    }

    // World Temple stone pedestals in Overworld
    if (this.mode === 'world_explore') {
      for (const temple of WORLD_TEMPLES) {
        if (Math.abs(ent.x - temple.x) > 5 || Math.abs(ent.z - temple.z) > 5) continue;
        this.pushOutCircle(ent, temple.x, temple.z, 2.25 + entityRadius);
      }
    }

    // Streamed / Arena Scenery Props (buildings, trees, boulders, fountains, cliffs, dungeon gate pillars, bridge rails, city fortifications)
    const props = this.mode === 'world_explore' ? this.streamedProps : this.arena.sceneryProps || [];
    for (const sp of props) {
      if (Math.abs(ent.x - sp.x) > 18 || Math.abs(ent.z - sp.z) > 18) continue;
      const s = sp.scale || 1;
      const rotY = sp.rotY || 0;

      if (sp.kind === 'cottage') {
        if (entityY < 3.4 * s) {
          this.pushOutOrientedBox(ent, sp.x, sp.z, rotY, 1.9 * s, 1.9 * s, entityRadius);
        }
      } else if (sp.kind === 'guild_manor') {
        if (entityY < 4.8 * s) {
          this.pushOutOrientedBox(ent, sp.x, sp.z, rotY, 2.25 * s, 2.05 * s, entityRadius);
        }
      } else if (sp.kind === 'citadel_keep') {
        if (entityY < 8.5 * s) {
          this.pushOutOrientedBox(ent, sp.x, sp.z, rotY, 3.95 * s, 3.95 * s, entityRadius);
        }
      } else if (sp.kind === 'city_wall_segment') {
        if (entityY < 5.2 * s) {
          this.pushOutOrientedBox(ent, sp.x, sp.z, rotY, 9.0 * s, 1.45 * s, entityRadius);
        }
      } else if (sp.kind === 'watch_tower') {
        if (entityY < 8.5 * s) {
          this.pushOutCircle(ent, sp.x, sp.z, 2.3 * s + entityRadius);
        }
      } else if (sp.kind === 'market_pavilion') {
        if (entityY < 2.8 * s) {
          this.pushOutOrientedBox(ent, sp.x, sp.z, rotY, 1.65 * s, 1.15 * s, entityRadius);
        }
      } else if (sp.kind === 'harbor_dock') {
        // Keep the wooden pier deck walkable; only collide with the coastal lighthouse tower
        if (entityY < 5.5 * s) {
          const cos = Math.cos(rotY);
          const sin = Math.sin(rotY);
          const lx = sp.x + (2.2 * s) * cos + (-2.8 * s) * sin;
          const lz = sp.z - (2.2 * s) * sin + (-2.8 * s) * cos;
          this.pushOutCircle(ent, lx, lz, 1.05 * s + entityRadius);
        }
      } else if (sp.kind === 'elf_canopy_spire') {
        if (entityY < 8.0 * s) {
          this.pushOutCircle(ent, sp.x, sp.z, 1.95 * s + entityRadius);
        }
      } else if (sp.kind === 'fountain') {
        if (entityY < 1.6 * s) {
          this.pushOutCircle(ent, sp.x, sp.z, 1.78 * s + entityRadius);
        }
      } else if (sp.kind === 'cliff_spire') {
        this.pushOutCircle(ent, sp.x, sp.z, 2.2 * s + entityRadius);
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        const sx = sp.x + (1.3 * s) * cos + (0.7 * s) * sin;
        const sz = sp.z - (1.3 * s) * sin + (0.7 * s) * cos;
        this.pushOutCircle(ent, sx, sz, 1.55 * s + entityRadius);
      } else if (sp.kind === 'pine_tree' || sp.kind === 'frost_pine') {
        this.pushOutCircle(ent, sp.x, sp.z, 0.42 * s + entityRadius);
      } else if (sp.kind === 'oak_tree') {
        this.pushOutCircle(ent, sp.x, sp.z, 0.52 * s + entityRadius);
      } else if (sp.kind === 'ruin_pillar') {
        if (entityY < 3.5 * s) {
          this.pushOutCircle(ent, sp.x, sp.z, 0.58 * s + entityRadius);
        }
      } else if (sp.kind === 'boulder') {
        if (entityY < 1.5 * s) {
          this.pushOutCircle(ent, sp.x, sp.z, 0.95 * s + entityRadius);
        }
      } else if (sp.kind === 'crystal_cluster') {
        this.pushOutCircle(ent, sp.x, sp.z, 0.8 * s + entityRadius);
      } else if (sp.kind === 'torch_stand') {
        this.pushOutCircle(ent, sp.x, sp.z, 0.28 * s + entityRadius);
      } else if (sp.kind === 'campfire') {
        if (entityY < 0.75 * s) {
          this.pushOutCircle(ent, sp.x, sp.z, 0.52 * s + entityRadius);
        }
      } else if (sp.kind === 'dungeon_gate') {
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        const sideOff = 1.65 * s;
        this.pushOutCircle(ent, sp.x - cos * sideOff, sp.z + sin * sideOff, 0.55 * s + entityRadius);
        this.pushOutCircle(ent, sp.x + cos * sideOff, sp.z - sin * sideOff, 0.55 * s + entityRadius);
      } else if (sp.kind === 'stone_bridge') {
        // Keep central bridge deck walkable while blocking walking off/through its side stone railings
        if (entityY < 1.15 * s) {
          const cos = Math.cos(rotY);
          const sin = Math.sin(rotY);
          const railX = 2.24 * s;
          this.pushOutOrientedBox(
            ent,
            sp.x - cos * railX,
            sp.z + sin * railX,
            rotY,
            0.22 * s,
            5.05 * s,
            entityRadius * 0.75
          );
          this.pushOutOrientedBox(
            ent,
            sp.x + cos * railX,
            sp.z - sin * railX,
            rotY,
            0.22 * s,
            5.05 * s,
            entityRadius * 0.75
          );
        }
      }
    }
  }

  private doesProjectileHitScenery(px: number, py: number, pz: number, pr: number): boolean {
    for (const pillar of this.arena.pillars) {
      if (py <= pillar.height && Math.hypot(px - pillar.x, pz - pillar.z) < pillar.radius + pr) {
        return true;
      }
    }
    if (this.mode === 'world_explore') {
      for (const temple of WORLD_TEMPLES) {
        if (Math.abs(px - temple.x) > 4 || Math.abs(pz - temple.z) > 4) continue;
        if (py < 3.4 && Math.hypot(px - temple.x, pz - temple.z) < 2.2 + pr) return true;
      }
    }
    const props = this.mode === 'world_explore' ? this.streamedProps : this.arena.sceneryProps || [];
    for (const sp of props) {
      if (Math.abs(px - sp.x) > 16 || Math.abs(pz - sp.z) > 16) continue;
      const s = sp.scale || 1;
      if (sp.kind === 'cottage' || sp.kind === 'guild_manor' || sp.kind === 'citadel_keep' || sp.kind === 'city_wall_segment' || sp.kind === 'market_pavilion') {
        const maxH =
          sp.kind === 'citadel_keep'
            ? 9.0 * s
            : sp.kind === 'city_wall_segment'
              ? 5.4 * s
              : sp.kind === 'guild_manor'
                ? 5.2 * s
                : sp.kind === 'market_pavilion'
                  ? 2.9 * s
                  : 3.6 * s;
        if (py <= maxH) {
          const halfW =
            sp.kind === 'city_wall_segment'
              ? 9.0 * s
              : sp.kind === 'citadel_keep'
                ? 3.95 * s
                : sp.kind === 'guild_manor'
                  ? 2.25 * s
                  : sp.kind === 'market_pavilion'
                    ? 1.65 * s
                    : 1.9 * s;
          const halfD =
            sp.kind === 'city_wall_segment'
              ? 1.45 * s
              : sp.kind === 'citadel_keep'
                ? 3.95 * s
                : sp.kind === 'guild_manor'
                  ? 2.05 * s
                  : sp.kind === 'market_pavilion'
                    ? 1.15 * s
                    : 1.9 * s;
          const rotY = sp.rotY || 0;
          const cos = Math.cos(rotY);
          const sin = Math.sin(rotY);
          const dx = px - sp.x;
          const dz = pz - sp.z;
          const lx = dx * cos - dz * sin;
          const lz = dx * sin + dz * cos;
          if (Math.abs(lx) < halfW + pr && Math.abs(lz) < halfD + pr) return true;
        }
      } else if (sp.kind === 'watch_tower' || sp.kind === 'elf_canopy_spire') {
        const rad = sp.kind === 'watch_tower' ? 2.25 * s : 1.9 * s;
        if (py <= 8.5 * s && Math.hypot(px - sp.x, pz - sp.z) < rad + pr) return true;
      } else if (sp.kind === 'harbor_dock') {
        if (py <= 5.6 * s) {
          const rotY = sp.rotY || 0;
          const cos = Math.cos(rotY);
          const sin = Math.sin(rotY);
          const lx = sp.x + (2.2 * s) * cos + (-2.8 * s) * sin;
          const lz = sp.z - (2.2 * s) * sin + (-2.8 * s) * cos;
          if (Math.hypot(px - lx, pz - lz) < 1.0 * s + pr) return true;
        }
      } else if (sp.kind === 'cliff_spire') {
        if (Math.hypot(px - sp.x, pz - sp.z) < 2.15 * s + pr) return true;
      } else if (sp.kind === 'boulder' || sp.kind === 'ruin_pillar' || sp.kind === 'crystal_cluster') {
        const rad = sp.kind === 'boulder' ? 0.9 * s : sp.kind === 'crystal_cluster' ? 0.75 * s : 0.55 * s;
        if (py < 3.2 * s && Math.hypot(px - sp.x, pz - sp.z) < rad + pr) return true;
      } else if (sp.kind === 'fountain') {
        if (py < 1.2 * s && Math.hypot(px - sp.x, pz - sp.z) < 1.75 * s + pr) return true;
      } else if (sp.kind === 'pine_tree' || sp.kind === 'frost_pine' || sp.kind === 'oak_tree') {
        if (py < 3.0 * s && Math.hypot(px - sp.x, pz - sp.z) < 0.45 * s + pr) return true;
      }
    }
    return false;
  }

  private updateProjectiles(dt: number) {
    const alive: SimProjectile[] = [];
    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.life <= 0) continue;

      if (p.homing && p.team === 'player1') {
        const target = this.findNearestHostile({ team: p.team, x: p.x, z: p.z });
        if (target && target.dist < 11) {
          const dx = target.x - p.x;
          const dz = target.z - p.z;
          const d = Math.hypot(dx, dz) || 1;
          const sp = Math.hypot(p.vx, p.vz);
          p.vx += ((dx / d) * sp - p.vx) * dt * 4.8;
          p.vz += ((dz / d) * sp - p.vz) * dt * 4.8;
        }
      }

      p.x += p.vx * dt;
      p.z += p.vz * dt;

      let hitSolid = false;
      if (this.doesProjectileHitScenery(p.x, p.y, p.z, p.radius)) {
        hitSolid = true;
        this.spawnBurst(p.x, p.y, p.z, p.color, 5);
      }
      if (hitSolid) continue;

      const ownerFighter = this.fighters.find((f) => f.id === p.ownerId) || null;
      if (p.team !== 'enemy') {
        for (const m of this.monsters) {
          if (m.hp <= 0) continue;
          if (Math.hypot(p.x - m.x, p.z - m.z) < (MONSTERS[m.archetype]?.scale || 1) * 0.8 + p.radius) {
            if (ownerFighter) this.damageMonster(ownerFighter, m, p.damage, p.knockback, p.critical, p.element || 'physical');
            hitSolid = true;
            break;
          }
        }
      }
      if (hitSolid) continue;

      for (const f of this.fighters) {
        if (f.id === p.ownerId || f.team === p.team || f.hp <= 0) continue;
        if (Math.hypot(p.x - f.x, p.z - f.z) < 0.85 + p.radius) {
          if (p.chillEffect) f.frozenTimer = Math.max(f.frozenTimer, 1.3);
          this.damageFighter(ownerFighter, f, p.damage, p.knockback, p.critical);
          hitSolid = true;
          break;
        }
      }
      if (!hitSolid && this.mode === 'world_explore' && ownerFighter && ownerFighter.team === 'player1' && !ownerFighter.isCompanion) {
        for (const npc of this.npcStates) {
          if (npc.dead) continue;
          if (Math.hypot(p.x - npc.x, p.z - npc.z) < 0.78 + p.radius) {
            this.damageOverworldNpc(ownerFighter, npc, p.damage, p.knockback, p.critical);
            hitSolid = true;
            break;
          }
        }
      }
      if (!hitSolid) alive.push(p);
    }
    this.projectiles = alive;
  }

  private updateVfx(dt: number) {
    this.slashes = this.slashes.filter((s) => {
      s.life -= dt;
      s.alpha = Math.max(0, (s.life / s.maxLife) * 0.88);
      return s.life > 0;
    });

    this.rings = this.rings.filter((r) => {
      r.life -= dt;
      r.radius = Math.min(r.maxRadius, r.radius + r.growSpeed * dt);
      r.alpha = Math.max(0, (r.life / r.maxLife) * 0.9);
      return r.life > 0;
    });

    this.lightnings = this.lightnings.filter((l) => {
      l.life -= dt;
      l.alpha = Math.max(0, l.life / l.maxLife);
      return l.life > 0;
    });

    this.dashTrails = this.dashTrails.filter((d) => {
      d.life -= dt;
      d.alpha = Math.max(0, (d.life / d.maxLife) * 0.82);
      return d.life > 0;
    });

    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.alpha = Math.max(0, ft.life / ft.maxLife);
      return ft.life > 0;
    });

    this.particles = this.particles.filter((pt) => {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      pt.alpha = Math.max(0, pt.life / pt.maxLife);
      return pt.life > 0;
    });

    const targetMotes = this.quality === 'eco' ? 5 : this.quality === 'balanced' ? 16 : 26;
    if (this.particles.length < targetMotes && Math.random() < 0.3) {
      this.spawnAmbientMote();
    }
  }

  private spawnAmbientMote() {
    const p1 = this.getPlayer1();
    const cx = this.mode === 'world_explore' && p1 ? p1.x : 0;
    const cz = this.mode === 'world_explore' && p1 ? p1.z : 0;
    const maxR = this.mode === 'world_explore' ? 52 : this.arena.radius;
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * maxR;
    const isSnow = this.arena.id === 'glacier_spire';
    this.particles.push({
      x: cx + Math.cos(a) * r,
      y: isSnow ? 5 + Math.random() * 4 : 0.4 + Math.random() * 2.5,
      z: cz + Math.sin(a) * r,
      vx: (Math.random() - 0.5) * 0.6,
      vy: isSnow ? -1.1 : 0.7 + Math.random() * 0.6,
      vz: (Math.random() - 0.5) * 0.6,
      size: isSnow ? 4 : 3.2,
      color: this.arena.ambientParticleColor,
      alpha: 0.55,
      life: 2.5 + Math.random() * 2,
      maxLife: 4.5,
    });
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number) {
    const actual = this.quality === 'eco' ? Math.max(3, Math.floor(count * 0.45)) : count;
    for (let i = 0; i < actual; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.8 + Math.random() * 4.5;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(a) * sp,
        vy: 1.5 + Math.random() * 3.8,
        vz: Math.sin(a) * sp,
        size: 3.5 + Math.random() * 3,
        color,
        alpha: 0.95,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, z: number, text: string, color: string, scale = 1.0) {
    this.floatingTexts.push({
      x: x + (Math.random() - 0.5) * 0.4,
      y,
      z,
      vy: 1.65,
      text,
      color,
      alpha: 1,
      scale,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  private addCameraShake(duration: number, intensity: number) {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private updateCamera(dt: number) {
    const p1 = this.getPlayer1();
    if (!p1) return;

    let focusX = p1.x;
    let focusZ = p1.z;

    if (this.mode === 'pvp_local' || this.mode === 'pvp_ranked') {
      const opp = this.fighters.find((f) => f.team !== 'player1');
      if (opp) {
        focusX = (p1.x + opp.x) * 0.5;
        focusZ = (p1.z + opp.z) * 0.5;
      }
    } else {
      const locked = this.getLockedTarget();
      if (locked) {
        focusX = p1.x * 0.78 + locked.x * 0.22;
        focusZ = p1.z * 0.78 + locked.z * 0.22;
      }
    }

    let baseDist = 11.8;
    let basePitch = 0.44;
    let targetY = 1.55 + p1.y * 0.42;
    let sideX = 0;
    let sideZ = 0;

    if (this.cameraView === 'third_person') {
      baseDist = 11.8;
      basePitch = 0.44;
      targetY = 1.6 + p1.y * 0.42;
      this.camera.fov = 50;
    } else if (this.cameraView === 'over_shoulder') {
      baseDist = 6.8;
      basePitch = 0.25;
      sideX = Math.cos(this.camYaw) * 1.15;
      sideZ = -Math.sin(this.camYaw) * 1.15;
      targetY = 1.65 + p1.y * 0.42;
      this.camera.fov = 54;
    } else if (this.cameraView === 'isometric_3d') {
      baseDist = 19.6;
      basePitch = 0.66;
      targetY = 1.0 + p1.y * 0.35;
      this.camera.fov = 44;
    } else if (this.cameraView === 'top_tactical') {
      baseDist = 23.8;
      basePitch = 1.04;
      targetY = 0.6 + p1.y * 0.3;
      this.camera.fov = 45;
    } else if (this.cameraView === 'cinematic_free') {
      baseDist = 9.4;
      basePitch = 0.22;
      targetY = 1.85 + p1.y * 0.42;
      this.camera.fov = 58;
    } else {
      // side_fighter
      baseDist = 13.4;
      basePitch = 0.26;
      targetY = 1.55 + p1.y * 0.42;
      this.camera.fov = 46;
    }

    const userFov = this.displaySettings?.fov;
    if (userFov && userFov >= 38 && userFov <= 75) {
      this.camera.fov = userFov;
    }

    const userCamDist = this.displaySettings?.cameraDistance ?? 1.0;
    const effPitch = Math.max(0.06, Math.min(1.32, basePitch + (this.camPitch - 0.42)));
    const dist = baseDist * this.camZoom * userCamDist;
    const horizDist = dist * Math.cos(effPitch);
    const vertOffset = dist * Math.sin(effPitch);

    const shoulderLookBias = this.cameraView === 'over_shoulder' ? 2.1 : 0;
    const desiredPos = {
      x: focusX + Math.sin(this.camYaw) * horizDist + sideX,
      y: Math.max(1.1, p1.y + 1.25 + vertOffset),
      z: focusZ + Math.cos(this.camYaw) * horizDist + sideZ,
    };
    const desiredTarget = {
      x: focusX - Math.sin(this.camYaw) * shoulderLookBias + sideX * 0.38,
      y: targetY,
      z: focusZ - Math.cos(this.camYaw) * shoulderLookBias + sideZ * 0.38,
    };

    const lerp = 1 - Math.exp(-9.5 * dt);
    this.camera.pos.x += (desiredPos.x - this.camera.pos.x) * lerp;
    this.camera.pos.y += (desiredPos.y - this.camera.pos.y) * lerp;
    this.camera.pos.z += (desiredPos.z - this.camera.pos.z) * lerp;

    this.camera.target.x += (desiredTarget.x - this.camera.target.x) * lerp;
    this.camera.target.y += (desiredTarget.y - this.camera.target.y) * lerp;
    this.camera.target.z += (desiredTarget.z - this.camera.target.z) * lerp;

    if (this.shakeTimer > 0) {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.25);
      this.camera.pos.x += (Math.random() - 0.5) * mag;
      this.camera.pos.y += (Math.random() - 0.5) * mag;
    }
  }

  public getRenderPayload(): RenderScenePayload {
    const gatheredNodeIds = Object.entries(this.nodeRespawns)
      .filter(([, rem]) => rem > 0)
      .map(([id]) => id);
    const activeArena =
      this.mode === 'world_explore'
        ? {
            ...this.arena,
            terrainZones: [...this.arena.terrainZones, ...this.streamedTerrainZones],
            sceneryProps: this.streamedProps,
            worldNodes: this.streamedNodes,
            worldChests: this.streamedChests,
            worldWaystones: this.streamedWaystones,
          }
        : this.arena;

    const dimRenderFighters: RenderFighter[] =
      this.mode === 'world_explore' && this.dimensionExplorers.length > 0
        ? this.dimensionExplorers.map((ex) => ({
            id: `dim_${ex.id}`,
            name: ex.name,
            avatar: ex.avatar,
            x: ex.x,
            y: this.getTerrainHeight(ex.x, ex.z),
            z: ex.z,
            yaw: ex.yaw,
            hp: 200,
            maxHp: 200,
            animState: ex.animState,
            animTime: ex.animTimer,
            walkPhase: ex.animState === 'run' ? this.time * 4 : 0,
            comboStep: 0,
            hitFlash: 0,
            shieldActive: false,
            overdriveActive: false,
            frozenTimer: 0,
            team: 'player2',
            isDimensionExplorer: true,
            weaponLevel: ex.weaponLevel,
          }))
        : [];

    return {
      arena: activeArena,
      time: this.time,
      quality: this.quality,
      displaySettings: this.displaySettings,
      fighters: dimRenderFighters.length > 0 ? [...this.fighters, ...dimRenderFighters] : this.fighters,
      monsters: this.monsters,
      projectiles: this.projectiles,
      rings: this.rings,
      slashes: this.slashes,
      lightnings: this.lightnings,
      dashTrails: this.dashTrails,
      pickups: this.pickups,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      shrineCooldowns: { ...this.shrineCooldowns },
      showFloorLabels: this.showWorldLabels,
      showFloatingDamage: this.showFloatingDamage,
      openedChests: Array.from(this.openedChests),
      gatheredNodeIds,
      discoveredWaystoneIds: Array.from(this.discoveredWaystones),
      knownNpcIds: Array.from(this.knownNpcIds),
      discoveredRegionIds: Array.from(this.discoveredRegions),
      nearbyInteractable: this.nearbyInteractable
        ? { label: this.nearbyInteractable.label, kind: this.nearbyInteractable.kind }
        : null,
      isOverworld: this.mode === 'world_explore',
      biomeSkyTint: this.mode === 'world_explore' ? this.currentBiomeSkyTint : undefined,
      worldTimeHour: this.worldTimeHour,
      dynamicNpcs: this.mode === 'world_explore' ? this.npcStates : undefined,
      secretBossShrines: this.mode === 'world_explore' ? SECRET_WORLD_BOSSES : undefined,
      defeatedSecretBossIds: Array.from(this.defeatedSecretBossIds),
      worldEventZones: this.mode === 'world_explore' ? WORLD_EVENT_ZONES : undefined,
      completedWorldEventIds: Array.from(this.completedWorldEventIds),
      claimedTemples: Array.from(this.claimedTemples),
      activeEventZoneId: this.activeEventZone?.def.id,
      lockedTargetPos: (() => {
        const lt = this.getLockedTarget();
        return lt ? { x: lt.x, y: lt.y, z: lt.z, radius: lt.radius } : null;
      })(),
      eyeOfTruthActive: this.eyeOfTruthActive,
    };
  }

  public getHudSnapshot(): HudSnapshot {
    const p1 = this.getPlayer1();
    const opp = this.fighters.find((f) => f.team !== 'player1' && f.hp > 0);
    const boss = this.monsters.find((m) => m.isBoss && m.hp > 0);
    const cdr = p1 ? p1.statsDerived.cooldownReduction : 0;
    const netBonus = computeSkillNetworkBonuses(this.unlockedNetworkNodes);
    const decks = p1 ? this.getPlayerDecks(p1.avatar) : [];
    const primarySlots: PowerSlots = decks[0]?.powerSlots || p1?.avatar.powerSlots || [
      p1?.avatar.powerId || 'inferno_nova',
      p1?.avatar.secondaryPowerId || 'holy_sanctuary',
      'thunder_strike',
      'shadow_blink',
    ];
    const secondarySlots: PowerSlots = decks[1]?.powerSlots || p1?.avatar.secondaryPowerSlots || [
      primarySlots[2],
      primarySlots[3],
      primarySlots[0],
      primarySlots[1],
    ];
    const activeDeckObj = decks.find((d) => d.id === this.activeCombatDeckId) || decks[this.activeDeckIndex] || decks[0];
    const slots: PowerSlots = activeDeckObj?.powerSlots || (this.activeDeckIndex === 1 ? secondarySlots : primarySlots);
    const calcSlotMax = (sIdx: 0 | 1 | 2 | 3) => {
      const pId = slots[sIdx];
      const lv = this.powerLevels[pId] || 1;
      const rune = this.equippedRunes[pId] || 'standard';
      const runeCdMult = rune === 'haste' ? 0.75 : 1.0;
      const pDef = resolvePowerDef(pId, this.customSkills);
      const factor = Math.max(0.35, (1 - cdr - netBonus.cdrMult - (lv - 1) * 0.06) * runeCdMult);
      return Number(Math.max(0.4, pDef.cooldown * factor).toFixed(1));
    };
    const slotMaxCooldowns: [number, number, number, number] = [
      calcSlotMax(0),
      calcSlotMax(1),
      calcSlotMax(2),
      calcSlotMax(3),
    ];
    const slotCooldowns: [number, number, number, number] = p1
      ? [
          Number(p1.slotCooldowns[0].toFixed(1)),
          Number(p1.slotCooldowns[1].toFixed(1)),
          Number(p1.slotCooldowns[2].toFixed(1)),
          Number(p1.slotCooldowns[3].toFixed(1)),
        ]
      : [0, 0, 0, 0];

    const radarPoints: RadarPoint[] = [];
    if (p1) {
      radarPoints.push({ x: p1.x, z: p1.z, kind: 'player' });
    }
    for (const s of this.arena.shrines) {
      const cd = this.shrineCooldowns[s.id] || 0;
      radarPoints.push({
        x: s.x,
        z: s.z,
        kind:
          cd > 0
            ? 'shrine_cd'
            : s.kind === 'heal'
              ? 'shrine_heal'
              : s.kind === 'energy'
                ? 'shrine_energy'
                : 'shrine_fury',
      });
    }
    if (this.mode === 'world_explore') {
      for (const c of this.streamedChests) {
        if (!this.openedChests.has(c.id)) radarPoints.push({ x: c.x, z: c.z, kind: 'chest' });
      }
      for (const nNode of this.streamedNodes) {
        if ((this.nodeRespawns[nNode.id] || 0) <= 0) {
          radarPoints.push({ x: nNode.x, z: nNode.z, kind: 'node' });
        }
      }
      for (const ws of this.arena.worldWaystones || []) {
        radarPoints.push({ x: ws.x, z: ws.z, kind: 'waystone' });
      }
      for (const pr of this.arena.worldPortals || []) {
        radarPoints.push({ x: pr.x, z: pr.z, kind: 'portal' });
      }
      const npcList = this.npcStates.length > 0 ? this.npcStates : this.arena.worldNpcs || [];
      for (const n of npcList) {
        radarPoints.push({ x: n.x, z: n.z, kind: 'npc' });
      }
      for (const sb of SECRET_WORLD_BOSSES) {
        if (!this.defeatedSecretBossIds.has(sb.id)) {
          radarPoints.push({ x: sb.x, z: sb.z, kind: 'secret_boss' });
        }
      }
      for (const evt of WORLD_EVENT_ZONES) {
        if (!this.completedWorldEventIds.has(evt.id)) {
          radarPoints.push({ x: evt.x, z: evt.z, kind: 'event_zone' });
        }
      }
      for (const rep of WORLD_REPLICATORS) {
        radarPoints.push({ x: rep.x, z: rep.z, kind: 'replicator' });
      }
    }
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      if (this.mode === 'world_explore' && p1 && Math.hypot(m.x - p1.x, m.z - p1.z) > 180) continue;
      radarPoints.push({ x: m.x, z: m.z, kind: m.isBoss ? 'boss' : 'monster' });
    }
    for (const f of this.fighters) {
      if (f.team === 'player1' || f.hp <= 0) continue;
      radarPoints.push({ x: f.x, z: f.z, kind: 'rival' });
    }

    const missionDef = this.getActiveMissionDef();
    const activeSecretBoss = this.monsters.find((m) => Boolean(m.secretBossId) && m.hp > 0);
    const activeEventRem = this.activeEventZone
      ? this.monsters.filter((m) => m.hp > 0 && m.eventZoneId === this.activeEventZone!.def.id).length
      : 0;
    const locked = this.getLockedTarget();

    return {
      hp: p1 ? Math.round(p1.hp) : 0,
      maxHp: p1 ? p1.maxHp : 100,
      energy: p1 ? Math.round(p1.energy) : 0,
      maxEnergy: p1 ? p1.maxEnergy : 100,
      mana: p1 ? Math.round(p1.energy) : 0,
      maxMana: p1 ? p1.maxEnergy : 100,
      stamina: p1 ? Math.round(p1.stamina) : 0,
      maxStamina: p1 ? p1.maxStamina : 100,
      staminaExhausted: p1 ? p1.staminaExhaustTimer > 0 : false,
      wave: this.wave,
      kills: this.kills,
      combo: this.combo,
      comboTimer: this.comboTimer,
      parryCount: this.parryCount,
      heavyCd: p1 ? Number(p1.heavyCooldown.toFixed(1)) : 0,
      heavyMaxCd: Number((0.95 * (1 - cdr)).toFixed(1)),
      powerCd: slotCooldowns[0],
      powerMaxCd: slotMaxCooldowns[0],
      secondaryCd: slotCooldowns[1],
      secondaryMaxCd: slotMaxCooldowns[1],
      slotCooldowns,
      slotMaxCooldowns,
      slotPowers: slots,
      primarySlotPowers: primarySlots,
      secondarySlotPowers: secondarySlots,
      activeDeckIndex: this.activeDeckIndex,
      timeScale: this.timeScale,
      swapCharges: this.swapCharges,
      maxSwapCharges: this.maxSwapCharges,
      swapRechargeSec:
        this.swapCharges < this.maxSwapCharges ? Math.max(1, Math.ceil(18 - this.swapRechargeTimer)) : 0,
      swapBlockedReason: this.getSwapBlockedReason(),
      mindOverclockSec: Number(this.mindOverclockTimer.toFixed(1)),
      mindOverclockUsesLeft: this.mindOverclockUsesLeft,
      dodgeCd: p1 ? Number(p1.dodgeCooldown.toFixed(1)) : 0,
      sprintActive: this.sprintActive,
      lockedTargetName: locked?.name,
      lockedTargetHpRatio: locked ? Math.max(0, Math.min(1, locked.hp / Math.max(1, locked.maxHp))) : undefined,
      activeModifiers: [...this.activeModifiers],
      playerX: p1 ? Math.round(p1.x) : 0,
      playerZ: p1 ? Math.round(p1.z) : 0,
      scoreP1: this.scoreP1,
      scoreP2: this.scoreP2,
      opponentName: opp?.name,
      opponentHp: opp ? Math.round(opp.hp) : undefined,
      opponentMaxHp: opp?.maxHp,
      bossName: boss?.name,
      bossHp: boss ? Math.round(boss.hp) : undefined,
      bossMaxHp: boss?.maxHp,
      elapsedSec: Math.floor(this.time),
      bannerText: this.bannerTimer > 0 ? this.bannerText : '',
      fps: Math.round(this.fpsSamples),
      onlineCount: this.fighters.length,
      arenaRadius: this.arena.radius,
      playerYaw: p1 ? p1.yaw : 0,
      radarPoints,
      onHighGround: p1 ? p1.onHighGround : false,
      terrainNote: p1 ? p1.terrainNote : '',
      activeMission: missionDef
        ? {
            title: missionDef.title,
            progress: Math.min(missionDef.target, Math.floor(this.missionProgress)),
            target: missionDef.target,
            rewardText: missionDef.rewardText,
          }
        : null,
      missionsDone: this.missionsDone,
      consumables: { ...this.localConsumables },
      isOverworld: this.mode === 'world_explore',
      currentRegionName: this.mode === 'world_explore' ? this.currentRegionName : undefined,
      nearbyInteractable: this.nearbyInteractable
        ? {
            label: this.nearbyInteractable.label,
            kind: this.nearbyInteractable.kind,
            sublabel: this.nearbyInteractable.sublabel,
          }
        : null,
      inSafeCity: this.isInSafeVillage(p1),
      npcDialogue: this.npcDialogue,
      discoveredRegionsCount: this.discoveredRegions.size,
      totalRegionsCount: this.arena.regions?.length || 0,
      openedChestsCount: this.openedChests.size,
      totalChestsCount: Math.max(this.arena.worldChests?.length || 0, this.streamedChests.length),
      discoveredWaystonesCount: this.discoveredWaystones.size,
      totalWaystonesCount: this.arena.worldWaystones?.length || 0,
      unlockedSkillSlots: this.unlockedSkillSlots,
      currentChunkKey: this.mode === 'world_explore' ? this.currentChunkKey : undefined,
      activeChunksCount: this.mode === 'world_explore' ? this.activeChunksCount : undefined,
      discoveredChunksCount: this.chunkStreamer ? this.chunkStreamer.getExploredCount() : undefined,
      currentBiomeColor: this.mode === 'world_explore' ? this.currentBiomeColor : undefined,
      activeSecretBossName: activeSecretBoss?.name,
      activeEventZoneName: this.activeEventZone ? trEntity(this.language, this.activeEventZone.def.id, this.activeEventZone.def.name) : undefined,
      activeEventProgress: this.activeEventZone
        ? this.language === 'en'
          ? `Wave ${this.activeEventZone.wave}/${this.activeEventZone.waveCount} · ${activeEventRem} left`
          : `موجة ${this.activeEventZone.wave}/${this.activeEventZone.waveCount} · متبقي ${activeEventRem}`
        : undefined,
      totalWaves: this.endlessMode ? undefined : this.arena.totalWaves || 5,
      isDungeon: this.mode === 'dungeon_raid',
      companionHp: (() => {
        const c = this.fighters.find((f) => f.isCompanion);
        return c ? Math.round(c.hp) : undefined;
      })(),
      companionMaxHp: (() => {
        const c = this.fighters.find((f) => f.isCompanion);
        return c ? c.maxHp : undefined;
      })(),
      companionName: (() => {
        const c = this.fighters.find((f) => f.isCompanion);
        return c?.name || this.companionConfig?.name;
      })(),
      companionUnlocked: this.companionUnlocked,
      companionDeployed: this.companionDeployed && this.fighters.some((f) => f.isCompanion),
      companionOrder: this.companionOrder,
      companionKind: this.companionUnlockKind,
      companionRole: this.companionConfig?.role,
      companionBondLevel: this.companionConfig?.bondLevel || 1,
      cartographyActive: this.cartographyActive,
      manaInfusionActive: this.manaInfusionActive,
      transmuteCd: Number(this.transmuteCooldown.toFixed(1)),
      worldTimeHour: Number(this.worldTimeHour.toFixed(4)),
      worldTimePhase: resolveWorldTimePhase(this.worldTimeHour),
      worldForgedCount: this.forgedCountSession,
      // V0.008 Live HUD Telemetry
      blood: p1 ? Math.round(p1.hp) : 0,
      maxBlood: p1 ? p1.maxHp : 100,
      soul: p1 ? Number(p1.soul.toFixed(2)) : 0,
      maxSoul: p1 ? p1.maxSoul : 4,
      bloodDrainingWarning: Boolean(p1 && (p1.bloodDrainWarningTimer > 0 || p1.hp < p1.maxHp * 0.25)),
      paralysisSeconds: p1 ? Number((p1.paralysisTimer ?? 0).toFixed(1)) : 0,
      innateElement: this.innateElement,
      innateElements: [...this.innateElements],
      weakElement: this.weakElement,
      manaBreathingActive: this.manaBreathingActive,
      canManaBreathing: this.unlockedMentalSkills.includes('mana_sensing'),
      eyeOfTruthActive: this.eyeOfTruthActive,
      canEyeOfTruth: this.unlockedMentalSkills.includes('eye_of_truth'),
      canForbiddenConvert: this.unlockedMentalSkills.includes('forbidden_conversion'),
      hasVitalityRoot: this.unlockedMentalSkills.includes('vitality_root'),
      auraMasteryElement: this.auraMasteryElement,
      zoneDeathRule: this.getActiveZoneDeathRule(p1),
      lastSparkWarning: this.lastSparkWarning,
      lastDeathPenalty: this.lastDeathPenaltyResult,
      rearThreatAlert: (() => {
        if (!p1) return false;
        const fx = Math.sin(p1.yaw);
        const fz = Math.cos(p1.yaw);
        return this.monsters.some((m) => {
          if (m.hp <= 0 || m.telegraphTimer <= 0) return false;
          const dx = m.x - p1.x;
          const dz = m.z - p1.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 7.5 || dist < 0.01) return false;
          return (dx * fx + dz * fz) / dist < -0.25;
        });
      })(),
      sensoryNote: this.sensoryAlertTimer > 0 ? this.sensoryNoteText : '',
      activeStanceIndex: this.activeStanceIndex,
      martialSlots: this.getEquippedMartialCombos(),
      martialCooldowns: p1
        ? [
            Number(p1.martialCooldowns[0].toFixed(1)),
            Number(p1.martialCooldowns[1].toFixed(1)),
            Number(p1.martialCooldowns[2].toFixed(1)),
          ]
        : [0, 0, 0],
      martialMaxCooldowns: this.getEquippedMartialCombos().map((slot) =>
        compileMartialCombo(
          slot,
          p1?.avatar.stats,
          this.martialBodyLevels[slot.bodyPart] || 1,
          this.mentalSkillLevels.thought_acceleration || 0
        ).cooldownSec
      ) as [number, number, number],
      combatDecks: p1 ? this.getPlayerDecks(p1.avatar) : [],
      activeCombatDeckId: activeDeckObj?.id || this.activeCombatDeckId,
      luckySurvivesTriggered: this.luckySurvivesTriggered,
      eyeTargetInfo: (() => {
        if (!this.eyeOfTruthActive || !p1) return null;
        const lockedId = this.lockedTargetId;
        const targetMon = lockedId
          ? this.monsters.find((m) => m.id === lockedId && m.hp > 0)
          : this.monsters
              .filter((m) => m.hp > 0)
              .sort((a, b) => Math.hypot(a.x - p1.x, a.z - p1.z) - Math.hypot(b.x - p1.x, b.z - p1.z))[0];
        if (!targetMon) return null;
        return {
          name: targetMon.name,
          element: targetMon.innateElement || 'earth',
          blood: Math.round(targetMon.hp),
          maxBlood: targetMon.maxHp,
          stamina: Math.round(targetMon.stamina ?? 60),
          maxStamina: targetMon.maxStamina ?? 60,
          mana: Math.round(targetMon.mana ?? 40),
          maxMana: targetMon.maxMana ?? 40,
          soul: Math.round(targetMon.soul ?? 3),
          maxSoul: targetMon.maxSoul ?? 3,
        };
      })(),
      weaponSheathed: this.weaponSheathed,
      bannedCities: Array.from(this.bannedCities),
      cityCrimeAlert: this.activeCityCrime
        ? {
            cityName: this.language === 'en' ? this.activeCityCrime.cityNameEn : this.activeCityCrime.cityNameAr,
            recognized: this.activeCityCrime.recognized,
          }
        : null,
    };
  }
}

function slotHash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}
