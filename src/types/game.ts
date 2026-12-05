export type AppDestination = 'hub' | 'forge' | 'armory' | 'rewards' | 'pvp' | 'combat';

export type AppLanguage = 'ar' | 'en';

export type ArenaId =
  | 'obsidian_citadel'
  | 'magma_caldera'
  | 'glacier_spire'
  | 'sunstone_dunes'
  | 'celestial_sanctuary'
  | 'abyssal_colosseum'
  | 'soul_sanctum_abyss';

export type DungeonId = 'bone_crypt' | 'crystal_cavern' | 'abyss_vault';
export type DungeonDifficulty = 'normal' | 'heroic' | 'mythic';

export type GameMode =
  | 'unified_clash'
  | 'free_combat'
  | 'monster_raid'
  | 'dungeon_raid'
  | 'world_explore'
  | 'pvp_ranked'
  | 'pvp_local'
  | 'pvp_online';

export type GraphicsQuality = 'eco' | 'balanced' | 'high' | 'ultra' | 'mythic' | 'impossible';

export type RenderEngineMode = 'auto' | 'hybrid' | 'canvas2d' | 'webgl';
export type ResolvedRenderEngine = 'hybrid' | 'canvas2d' | 'webgl';

export type ParticleDensity = 'low' | 'medium' | 'high';

export interface DisplaySettings {
  resolutionScale: number; // 0.6 .. 1.5
  fov: number; // 48 .. 82
  cameraDistance: number; // 0.75 .. 1.45
  shadowsEnabled: boolean;
  bloomIntensity: number; // 0 .. 1.5
  particleDensity: ParticleDensity;
  fpsLimit: 30 | 60 | 120;
  sfxVolume: number; // 0 .. 1
  ambientVolume: number; // 0 .. 1
}

export type KeyActionId =
  | 'moveForward'
  | 'moveBackward'
  | 'moveLeft'
  | 'moveRight'
  | 'attack'
  | 'heavy'
  | 'jump'
  | 'dodge'
  | 'block'
  | 'skill0'
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'sprint'
  | 'interact'
  | 'map'
  | 'camera'
  | 'toggleHud'
  | 'potion1'
  | 'potion2'
  | 'potion3'
  | 'potion4'
  | 'quickSwap'
  | 'swapDeck'
  | 'lockOn'
  | 'manaInfusion'
  | 'energyTransmute'
  | 'manaBreathing'
  | 'eyeOfTruth'
  | 'forbiddenConvert'
  | 'martialNode0'
  | 'martialNode1'
  | 'martialNode2'
  | 'sheatheWeapon';

export type KeyBindingsConfig = Record<KeyActionId, string>;

export type MobileLayoutPreset =
  | 'standard'
  | 'compact'
  | 'spread'
  | 'moba_arc'
  | 'ergonomic'
  | 'claw_4finger';

export type DesktopLayoutPreset = 'minimal_arpg' | 'classic_corner' | 'tactical_focus';

export type HudPresetId = 'clean' | 'balanced' | 'tactical_pro';

export type TacticalQuickActionId =
  | 'sheathe'
  | 'infuse'
  | 'transmute'
  | 'mana_breath'
  | 'eye_of_truth'
  | 'forbidden_convert'
  | 'warp'
  | 'chart'
  | 'map';

export interface HudWidgetVisibility {
  radar: boolean;
  mission: boolean;
  biomeStrip: boolean;
  fps: boolean;
  controlsHint: boolean;
  floatingDamage: boolean;
  bossBar: boolean;
  companionPanel?: boolean;
  worldClock?: boolean;
  potionsBar?: boolean;
  stanceBar?: boolean;
  worldLabels?: boolean;
  statusTicker?: boolean;
}

export interface HudCustomizationConfig {
  zenMode: boolean;
  hudPreset?: HudPresetId;
  desktopPreset?: DesktopLayoutPreset;
  desktopDockAlign?: 'center' | 'split_corners';
  cleanHubMode?: boolean;
  compactPlayerCard?: boolean;
  compactBottomBar?: boolean;
  uiTextScale?: number;
  pinnedTacticalActions?: TacticalQuickActionId[];
  hudScale: number;
  hudOpacity: number;
  cameraSensitivity?: number;
  autoDrinkHeal?: boolean;
  showOnboardingHints?: boolean;
  mobilePreset: MobileLayoutPreset;
  mobileButtonsScale: number;
  joystickScale?: number;
  skillsScale?: number;
  attackScale?: number;
  radarScale?: number;
  touchOpacity?: number;
  topHudOpacity?: number;
  touchButtonsGap?: number;
  touchButtonShape?: 'rounded' | 'circle' | 'sharp';
  touchLabelMode?: 'full' | 'compact' | 'icons_only';
  touchCooldownStyle?: 'timer_bar' | 'big_seconds' | 'minimal';
  touchCameraSensitivity?: number;
  swapTouchSides?: boolean;
  joystickMode?: 'fixed' | 'floating';
  joystickDeadzone?: number;
  actionPadLayout?: 'rows' | 'arc';
  mobileShowQuickPotions?: boolean;
  mobileShowDeckButtons?: boolean;
  mobileShowLockButton?: boolean;
  mobileShowSprintButton?: boolean;
  hapticFeedback?: boolean;
  autoLockOnAttack?: boolean;
  sprintToggleMode?: boolean;
  joystickOffset: { x: number; y: number };
  skillsOffset?: { x: number; y: number };
  actionsOffset: { x: number; y: number };
  widgets: HudWidgetVisibility;
}

export type CameraViewMode =
  | 'third_person'
  | 'over_shoulder'
  | 'isometric_3d'
  | 'side_fighter'
  | 'top_tactical'
  | 'cinematic_free';

export type DeviceMode = 'desktop' | 'mobile';

export type BodyBuild = 'agile' | 'balanced' | 'heavy';

export type HeadStyle =
  | 'spiky_hair'
  | 'knight_helm'
  | 'shadow_hood'
  | 'war_crown'
  | 'tech_visor'
  | 'horned_helm'
  | 'phoenix_crest'
  | 'void_mask'
  | 'royal_crown_helm';

export type ArmorStyle =
  | 'tunic'
  | 'plate'
  | 'mystic'
  | 'titan_mail'
  | 'nomad_cloak'
  | 'dragon_scale'
  | 'arcane_robe'
  | 'paladin_aegis';

export type BackGearStyle =
  | 'none'
  | 'battle_cape'
  | 'energy_wings'
  | 'back_scabbard'
  | 'flame_halo'
  | 'frost_wings'
  | 'war_banner'
  | 'arcane_orbit';

export type AuraStyle = 'none' | 'ember_sparks' | 'frost_mist' | 'royal_gold' | 'void_pulse';

export type WeaponRole = 'melee' | 'magic' | 'support' | 'defense';

export type WeaponId =
  | 'vanguard_sword'
  | 'shadow_daggers'
  | 'storm_hammer'
  | 'dragon_spear'
  | 'solar_bow'
  | 'void_staff'
  | 'arcane_tome'
  | 'crimson_wand'
  | 'radiant_scepter'
  | 'astral_censer'
  | 'bastion_mace'
  | 'aegis_greatshield'
  | 'soul_reaver_scythe'
  | 'celestial_halberd'
  | 'chrono_twinblades'
  | 'abyssal_greatsword'
  | 'astral_grimoire'
  | 'eclipse_catalyst'
  | 'phoenix_totem_staff'
  | 'immortal_prism_shield';

export type SystemTheme = 'royal_cyan' | 'crimson_abyss';

export type WarriorRank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS';

export type SkillElement = 'fire' | 'frost' | 'lightning' | 'void' | 'light' | 'earth';

export type SkillMotionKind = 'aoe_burst' | 'dash_strike' | 'sky_rain' | 'beam' | 'sanctuary_ward';

export type SkillRuneId = 'standard' | 'expand' | 'siphon' | 'haste';

export type MaterialFinish = 'matte' | 'metallic' | 'runic';

export type GearSetId = 'dragon' | 'bastion' | 'arcane' | 'wind';

export type ArenaModifierId = 'frenzy' | 'no_potions' | 'elite_swarm' | 'glass_cannon';

export type BasePowerId =
  | 'inferno_nova'
  | 'thunder_strike'
  | 'crystal_aegis'
  | 'shadow_blink'
  | 'frost_vortex'
  | 'titan_overdrive'
  | 'meteor_rain'
  | 'holy_sanctuary'
  | 'iron_fortress'
  | 'arcane_beam'
  | 'mind_overclock'
  | 'soul_tempest'
  | 'dark_eclipse_slash'
  | 'chrono_stasis_field'
  | 'void_singularity'
  | 'golden_seraph_judgment'
  | 'living_thorn_dominion'
  | 'heavenly_blade_barrage'
  | 'crimson_blood_ritual'
  | 'phoenix_rebirth_flare'
  | 'astral_soul_resonance'
  | 'fusion_plasma_tempest'
  | 'fusion_eternal_glacier'
  | 'fusion_void_eclipse'
  | 'fusion_dragon_bastion';

export type PowerId = BasePowerId | (string & {});

export type GearSlot = 'relic' | 'armor_core' | 'boots';

export type GearId =
  | 'ring_vitality'
  | 'amulet_arcane'
  | 'ring_crit'
  | 'core_bastion'
  | 'core_dragon'
  | 'core_radiant'
  | 'boots_wind'
  | 'gauntlet_fury'
  | 'greaves_titan';

export type ConsumableId =
  | 'elixir_heal'
  | 'scroll_energy'
  | 'tonic_fury'
  | 'stun_bomb'
  | 'healing_ward'
  | 'loot_elixir'
  | 'treasure_compass'
  | 'scroll_tp_random'
  | 'scroll_tp_targeted'
  | 'soul_elixir'
  | 'phoenix_soul_crystal';

export type MonsterArchetype =
  | 'ash_stalker'
  | 'ember_imp'
  | 'venom_crawler'
  | 'frost_specter'
  | 'frost_wolf'
  | 'sand_scorpion'
  | 'mummy_sentinel'
  | 'crystal_golem'
  | 'abyssal_mage'
  | 'obsidian_golem'
  | 'wraith_knight'
  | 'shadow_reaper'
  | 'forest_treant'
  | 'mire_slime'
  | 'storm_harpy'
  | 'crimson_drake'
  | 'magma_boss'
  | 'glacier_wyrm_boss'
  | 'sun_pharaoh_boss'
  | 'dungeon_overlord'
  | 'void_colossus';

export type StatKey = 'str' | 'agi' | 'vit' | 'int' | 'def' | 'dex' | 'spr' | 'lck';

export type AvatarStats = Record<StatKey, number>;

export type PowerSlots = [PowerId, PowerId, PowerId, PowerId];

export type IdleStance = 'warrior' | 'mage' | 'assassin';

export interface CombatDeckSlot {
  id: string;
  name: string;
  powerSlots: PowerSlots;
  stanceId?: string;
  auraElement?: MatrixElementId | null;
}

export interface AvatarConfig {
  name: string;
  title: string;
  build: BodyBuild;
  heightScale: number;
  shoulderScale: number;
  torsoScale?: number;
  weaponScale?: number;
  skinTone: string;
  hairColor?: string;
  headStyle: HeadStyle;
  helmetColor: string;
  eyeGlow: string;
  armorStyle: ArmorStyle;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  capeColor?: string;
  idleStance?: IdleStance;
  materialFinish?: MaterialFinish;
  slashColor?: string;
  backGear: BackGearStyle;
  auraStyle: AuraStyle;
  weaponId: WeaponId;
  powerId: PowerId;
  secondaryPowerId: PowerId;
  powerSlots: PowerSlots;
  secondaryPowerSlots?: PowerSlots;
  activeDeckIndex?: 0 | 1;
  combatDecks?: CombatDeckSlot[];
  activeCombatDeckId?: string;
  stats: AvatarStats;
}

export type CompanionRole = 'striker' | 'healer' | 'guardian';
export type CompanionOrder = 'aggressive' | 'guard' | 'support' | 'follow';

export interface CompanionArchetypeDef {
  id: string;
  kind: CompanionUnlockKind;
  role: CompanionRole;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  weaponId: WeaponId;
  headStyle: HeadStyle;
  armorStyle: ArmorStyle;
  backGear: BackGearStyle;
  auraStyle: AuraStyle;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  scale: number;
  baseHpMult: number;
  baseDmgMult: number;
  skillNameAr: string;
  skillNameEn: string;
}

export interface CompanionConfig {
  enabled: boolean;
  name: string;
  role: CompanionRole;
  archetypeId?: string;
  bondLevel?: number;
  order?: CompanionOrder;
  headStyle: HeadStyle;
  armorStyle: ArmorStyle;
  backGear: BackGearStyle;
  auraStyle: AuraStyle;
  weaponId: WeaponId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  scale: number;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  role: WeaponRole;
  category: string;
  description: string;
  damage: number;
  heavyDamage: number;
  range: number;
  attackSpeed: number;
  critBonus: number;
  knockback: number;
  isRanged: boolean;
  armorBonus?: number;
  healOnHitPct?: number;
  bladeColor: string;
  hiltColor: string;
  energyColor: string;
  costGold: number;
  costGems: number;
  heavySkillName: string;
}

export interface PowerDef {
  id: PowerId;
  name: string;
  role: WeaponRole;
  tagline: string;
  description: string;
  cooldown: number;
  energyCost: number;
  damage: number;
  radius: number;
  color: string;
  element?: SkillElement;
  motionKind?: SkillMotionKind;
  secondaryColor?: string;
  secondaryElement?: SkillElement;
  costGold: number;
  costGems: number;
  isFusion?: boolean;
  isCustom?: boolean;
  basePair?: [PowerId, PowerId];
  fusionPair?: [PowerId, PowerId];
  fusionCostGold?: number;
  fusionCostMarks?: number;
  statRequirements?: Partial<AvatarStats>;
  requiredLevel?: number;
  maxUsesPerWave?: number;
  createdAt?: number;
  blueprintMeta?: BlueprintSkillMeta;
}

export type BlueprintNodeCategory = 'root' | 'form' | 'kinetic' | 'trait' | 'stabilizer';

export interface SkillBlueprintNode {
  id: string;
  type: BlueprintNodeCategory;
  refId: string; // e.g. 'vitality_root', 'right_hand', 'fire', 'aoe_burst', 'spin_360', 'siphon', 'order_law'
  titleAr: string;
  titleEn: string;
  x: number;
  y: number;
  connectedTo: string[];
}

export interface SkillBlueprintGraph {
  id: string;
  nameAr: string;
  nameEn: string;
  nodes: SkillBlueprintNode[];
  rootElement: MatrixElementId;
  executionForm: SkillMotionKind;
  targetSlot?: 0 | 1 | 2 | 3;
  sourcePowerId?: PowerId;
  createdAt?: number;
}

export type BlueprintEffectTag =
  | 'overdrive'
  | 'time_overclock'
  | 'fortress_shield'
  | 'crystal_ward'
  | 'vortex_freeze'
  | 'holy_heal'
  | 'lightning_chain'
  | 'multi_fusion';

export interface BlueprintSkillMeta {
  graphId: string;
  matrixElement: MatrixElementId;
  secondaryElement?: MatrixElementId;
  bodyPart?: BodyPartId;
  kineticModifiers: KineticModifierId[];
  mentalTraits: MentalSkillId[];
  stabilizerRef?: string;
  effectTag?: BlueprintEffectTag;
  isUnstable: boolean;
  staminaCost: number;
  manaCost: number;
  guardBreak: boolean;
  spin360: boolean;
  siphonPct: number;
}

export type CustomSkillDef = PowerDef & {
  isCustom: true;
  element: SkillElement;
  motionKind: SkillMotionKind;
  secondaryElement: SkillElement;
  secondaryColor: string;
  basePair: [PowerId, PowerId];
  forgedWeaponId?: WeaponId;
  blueprintMeta?: BlueprintSkillMeta;
  blueprintGraph?: SkillBlueprintGraph;
  createdAt: number;
};

export interface SkillRuneDef {
  id: SkillRuneId;
  name: string;
  shortDesc: string;
  color: string;
  costGold: number;
  costMarks: number;
}

export interface GearSetDef {
  id: GearSetId;
  name: string;
  accentColor: string;
  bonus2Label: string;
  bonus3Label: string;
}

export interface CraftingRecipeDef {
  id: string;
  name: string;
  description: string;
  resultKind: 'consumable' | 'sharpening_stone';
  resultConsumableId?: ConsumableId;
  resultQty: number;
  costGold: number;
  costResources: Partial<Record<OverworldNodeKind, number>>;
  color: string;
}

export interface AvatarLoadoutSlot {
  name: string;
  avatar: AvatarConfig;
  equippedGear: Record<GearSlot, GearId | null>;
  equippedRunes: Record<string, SkillRuneId>;
  savedAt: number;
}

export interface SkillNetworkNodeDef {
  id: string;
  title: string;
  description: string;
  branch: 'core' | 'fury' | 'haste' | 'ether' | 'fusion';
  x: number;
  y: number;
  requires?: string;
  costGold: number;
  costMarks: number;
  bonusLabel: string;
  effects: {
    dmgMult?: number;
    cdrMult?: number;
    radiusMult?: number;
    energyCostMult?: number;
    bonusEnergy?: number;
    fusionMult?: number;
  };
}

export interface ChatMessage {
  id: string;
  channel: 'world' | 'room' | 'dimension';
  roomCode?: string;
  senderId: string;
  senderName: string;
  senderRank: string;
  text: string;
  isQuick?: boolean;
  isSystem?: boolean;
  timestamp: number;
}

export interface GearDef {
  id: GearId;
  name: string;
  slot: GearSlot;
  slotLabel: string;
  setId: GearSetId;
  description: string;
  hpBonus: number;
  dmgBonus: number;
  speedBonus: number;
  armorBonus: number;
  critBonus: number;
  pwrScaleBonus: number;
  costGold: number;
  costGems: number;
  accentColor: string;
}

export interface ConsumableDef {
  id: ConsumableId;
  name: string;
  description: string;
  costGold: number;
  color: string;
}

export interface MonsterDef {
  id: MonsterArchetype;
  name: string;
  tier: number;
  roleLabel: string;
  description: string;
  maxHp: number;
  damage: number;
  speed: number;
  attackRange: number;
  scale: number;
  bodyColor: string;
  accentColor: string;
  eyeColor: string;
  isRanged: boolean;
  isBoss: boolean;
  goldReward: number;
  xpReward: number;
}

export interface PillarDef {
  x: number;
  z: number;
  radius: number;
  height: number;
  style: 'column' | 'obsidian' | 'ice' | 'obelisk';
}

export interface PlatformDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  color: string;
  trimColor: string;
  label?: string;
}

export interface TerrainZoneDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  kind: 'magma_pool' | 'ice_patch' | 'healing_spring' | 'rune_pad' | 'meadow' | 'water_lake' | 'ash_land' | 'stone_plaza';
  label: string;
  color: string;
}

export interface ShrineDef {
  id: string;
  x: number;
  z: number;
  kind: 'heal' | 'energy' | 'fury';
  label: string;
  color: string;
}

export type BuildingInteriorKind =
  | 'guild_hall'
  | 'blacksmith'
  | 'bag_shop'
  | 'inn'
  | 'arcane_tower';

export interface WorldCityDef {
  id: string;
  nameAr: string;
  nameEn: string;
  regionId: string;
  subtitleAr: string;
  subtitleEn: string;
  x: number;
  z: number;
  safeRadius: number;
  accentColor: string;
}

export interface WorldBuildingDef {
  id: string;
  cityId: string;
  interiorKind: BuildingInteriorKind;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn: string;
  keeperNameAr: string;
  keeperNameEn: string;
  x: number;
  z: number;
  accentColor: string;
}

export interface SceneryPropDef {
  id: string;
  kind:
    | 'pine_tree'
    | 'oak_tree'
    | 'frost_pine'
    | 'cottage'
    | 'citadel_keep'
    | 'city_wall_segment'
    | 'watch_tower'
    | 'guild_manor'
    | 'market_pavilion'
    | 'harbor_dock'
    | 'elf_canopy_spire'
    | 'fountain'
    | 'crystal_cluster'
    | 'boulder'
    | 'ruin_pillar'
    | 'campfire'
    | 'stone_bridge'
    | 'cliff_spire'
    | 'dungeon_gate'
    | 'torch_stand';
  x: number;
  z: number;
  scale?: number;
  rotY?: number;
  color?: string;
  accentColor?: string;
  dungeonId?: DungeonId;
  buildingId?: string;
  interiorKind?: BuildingInteriorKind;
  cityId?: string;
}

export type NpcRole =
  | 'guide'
  | 'guild_master'
  | 'blacksmith'
  | 'alchemist'
  | 'merchant'
  | 'dungeoneer'
  | 'companion_trainer'
  | 'lorekeeper'
  | 'guard'
  | 'gatekeeper'
  | 'villager'
  | 'woman'
  | 'child'
  | 'caravan';

export interface WorldNpcDef {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  serviceLabel: string;
  x: number;
  z: number;
  yaw: number;
  robeColor: string;
  accentColor: string;
  jobIds: string[];
  lines: string[];
  worldSchedule?: 'citizen' | 'guard' | 'caravan';
  cityId?: string;
  rankGrade?: string;
  speciesFamily?: SpeciesFamilyId;
}

export interface RenderWorldNpc extends WorldNpcDef {
  isMoving?: boolean;
  walkPhase?: number;
  aiState?: 'patrol' | 'work' | 'rest' | 'flee' | 'guard_engage' | 'caravan';
  chatLine?: string;
  hp?: number;
  maxHp?: number;
  dead?: boolean;
  hitFlash?: number;
  isHostile?: boolean;
  recognizedCrime?: boolean;
  homeX?: number;
  homeZ?: number;
}

export type SpeciesFamilyId =
  | 'human'
  | 'elf'
  | 'fairy'
  | 'demon'
  | 'beast'
  | 'dragon'
  | 'elemental'
  | 'undead'
  | 'construct'
  | 'mythic_sea';

export type SpeciesRankGrade = 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';

export interface SpeciesCodexEntry {
  id: string;
  index: number;
  family: SpeciesFamilyId;
  rank: SpeciesRankGrade;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  baseArchetype: MonsterArchetype;
  element: MatrixElementId;
  biomeIds: string[];
  hpMult: number;
  dmgMult: number;
  scaleMult: number;
  bodyColor: string;
  accentColor: string;
  dropHintAr: string;
  dropHintEn: string;
  loreAr: string;
  loreEn: string;
}

export type OverworldNodeKind = 'herb' | 'ore' | 'crystal';

export interface OverworldNodeDef {
  id: string;
  kind: OverworldNodeKind;
  label: string;
  x: number;
  z: number;
  regionId: string;
  color: string;
}

export interface WorldFastTravelDef {
  id: string;
  name: string;
  regionId: string;
  x: number;
  z: number;
  color: string;
}

export interface NpcJobDef {
  id: string;
  npcId: string;
  title: string;
  description: string;
  kind: 'gather_herb' | 'gather_ore' | 'gather_crystal' | 'hunt_monsters' | 'explore_regions';
  target: number;
  rewardGold: number;
  rewardGuildMarks: number;
  rewardGems: number;
  rewardXp: number;
}

export interface WorldChestDef {
  id: string;
  x: number;
  z: number;
  tier: 'standard' | 'mythic';
  regionId: string;
  gold: number;
  gems: number;
  xp: number;
}

export interface WorldPortalDef {
  id: string;
  arenaId: ArenaId;
  label: string;
  x: number;
  z: number;
  color: string;
}

export interface WorldRegionDef {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  radius: number;
  color: string;
  safeZone?: boolean;
  monsterPool?: MonsterArchetype[];
  rewardGold: number;
  rewardXp: number;
}

export interface ArenaDef {
  id: ArenaId | 'etheria_overworld';
  name: string;
  subtitle: string;
  description: string;
  imagePath: string;
  radius: number;
  isOverworld?: boolean;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  floorMain: string;
  floorAlt: string;
  floorTrim: string;
  platformWall: string;
  pillarColor: string;
  pillarAccent: string;
  ambientParticleColor: string;
  hazardType: 'none' | 'lava_vents' | 'frost_pulse' | 'sand_gust';
  rewardMultiplier: number;
  pillars: PillarDef[];
  platforms: PlatformDef[];
  terrainZones: TerrainZoneDef[];
  shrines: ShrineDef[];
  arches: { x: number; z: number; rotY: number; width: number; height: number }[];
  sceneryProps?: SceneryPropDef[];
  worldNpcs?: WorldNpcDef[];
  worldChests?: WorldChestDef[];
  worldPortals?: WorldPortalDef[];
  worldNodes?: OverworldNodeDef[];
  worldWaystones?: WorldFastTravelDef[];
  worldReplicators?: WorldReplicatorDef[];
  regions?: WorldRegionDef[];
  monsterPool?: MonsterArchetype[];
  bossArchetype?: MonsterArchetype;
  recommendedPower?: number;
  totalWaves?: number;
  isDungeon?: boolean;
  dungeonId?: DungeonId;
  continentRegionId?: string;
  worldCoord?: { x: number; z: number };
  componentsSummary: { title: string; detail: string }[];
}

export interface DungeonDef {
  id: DungeonId;
  name: string;
  subtitle: string;
  description: string;
  imagePath: string;
  recommendedPower: number;
  requiredLevel: number;
  entryKeyCost: number;
  regionId: string;
  worldCoord: { x: number; z: number };
  baseArenaId: ArenaId;
  chambers: { title: string; kind: 'skirmish' | 'hazard' | 'elite' | 'boss'; hazard?: string }[];
  monsterPool: MonsterArchetype[];
  bossArchetype: MonsterArchetype;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  floorMain: string;
  floorAlt: string;
  floorTrim: string;
  pillarAccent: string;
  ambientParticleColor: string;
  rewardGold: number;
  rewardGems: number;
  rewardMarks: number;
  rewardXp: number;
}

export interface ArenaCompletionInfo {
  stars: number; // 1..3
  bestTimeSec: number;
  clears: number;
}

export interface ActiveGameEventDef {
  id: string;
  title: string;
  subtitle: string;
  kind: 'gold_rush' | 'ether_storm' | 'undead_invasion' | 'world_boss_hunt' | 'arena_gauntlet';
  bonusGoldPct: number;
  bonusXpPct: number;
  accentColor: string;
  targetMode: GameMode;
  targetArena?: ArenaId;
  targetDungeon?: DungeonId;
  durationLabel: string;
}

export interface QuestProgress {
  id: string;
  title: string;
  description: string;
  target: number;
  current: number;
  rewardGold: number;
  rewardGems: number;
  rewardXp: number;
  claimed: boolean;
  category: 'combat' | 'pvp' | 'forge';
}

export interface MapChallengeDef {
  id: string;
  title: string;
  arenaId: ArenaId | 'etheria_overworld';
  description: string;
  metric: 'kills' | 'bossKills' | 'missions' | 'rating' | 'regions';
  target: number;
  rewardGold: number;
  rewardGems: number;
  rewardXp: number;
}

export interface RivalChampion {
  id: string;
  name: string;
  rankTitle: string;
  rating: number;
  wins: number;
  arenaFavorite: ArenaId;
  avatar: AvatarConfig;
  aiDifficulty: number;
}

export type StarterBlessing = 'vanguard' | 'arcane' | 'fortune';

export type ConnectionMode = 'live_server' | 'p2p_peer' | 'static_local' | 'connecting';

export interface SecretBossDef {
  id: string;
  name: string;
  title: string;
  archetype: MonsterArchetype;
  hpMult: number;
  dmgMult: number;
  scaleMult: number;
  chunkX: number;
  chunkZ: number;
  x: number;
  z: number;
  accentColor: string;
  auraColor: string;
  rewardGold: number;
  rewardGems: number;
  rewardMarks: number;
  rewardXp: number;
  unlockTitle?: string;
}

export interface WorldEventZoneDef {
  id: string;
  name: string;
  kind: 'ether_storm' | 'meteor_rift' | 'blood_altar';
  description: string;
  chunkX: number;
  chunkZ: number;
  x: number;
  z: number;
  radius: number;
  color: string;
  waveCount: number;
  rewardGold: number;
  rewardGems: number;
  rewardMarks: number;
  rewardXp: number;
}

export type DailyMetric = 'kills' | 'crits' | 'fusions' | 'bossKills' | 'chunks' | 'gather' | 'pvpWins';

export interface DailyChallengeDef {
  id: string;
  title: string;
  description: string;
  metric: DailyMetric;
  target: number;
  rewardGold: number;
  rewardGems: number;
  rewardMarks: number;
  rewardXp: number;
}

export interface DailyChallengeProgress extends DailyChallengeDef {
  current: number;
  claimed: boolean;
}

export type AchievementMetric =
  | 'kills'
  | 'bossKills'
  | 'secretBosses'
  | 'worldEvents'
  | 'crits'
  | 'fusions'
  | 'chunks'
  | 'regions'
  | 'rating'
  | 'level';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  metric: AchievementMetric;
  target: number;
  rewardTitle: string;
  rewardGold: number;
  rewardGems: number;
  rewardMarks: number;
}

export interface TitleDef {
  id: string;
  label: string;
  source: string;
  accentColor: string;
}

export type ElementalType = SkillElement | 'physical';

export type PhysicalBagId = 'leather_pouch' | 'explorer_pack' | 'merchant_satchel';

export interface PhysicalBagDef {
  id: PhysicalBagId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  capacityM3: number;
  costGold: number;
  accentColor: string;
}

export interface SpatialStorageTier {
  level: number;
  capacityM3: number;
  upgradeCostGold: number;
  upgradeCostMarks: number;
  upgradeCostGems: number;
  nameAr: string;
  nameEn: string;
}

export type StorageContainer = 'bag' | 'spatial';

export type WorldTempleId =
  | 'temple_valor'
  | 'temple_ether'
  | 'temple_wind'
  | 'temple_aegis';

export interface WorldTempleDef {
  id: WorldTempleId;
  nameAr: string;
  nameEn: string;
  regionId: string;
  x: number;
  z: number;
  subtitleAr: string;
  subtitleEn: string;
  loreAr: string;
  loreEn: string;
  accentColor: string;
  requiredLevel: number;
  requiredStats: Partial<AvatarStats>;
  rewardStatBonus: Partial<AvatarStats>;
  rewardGold: number;
  rewardMarks: number;
  rewardTitleAr: string;
  rewardTitleEn: string;
}

export type MapPinIcon = 'danger' | 'loot' | 'resource' | 'temple' | 'note';

export interface WorldMapPin {
  id: string;
  x: number;
  z: number;
  label: string;
  note: string;
  icon: MapPinIcon;
  color: string;
  createdAt: number;
}

export type CompanionUnlockKind = 'mercenary' | 'summon';

// =====================================================================
// V0.008 CORE COMBAT, ENERGY CASCADE, 12-ELEMENT MATRIX & NODE-COMBO
// =====================================================================

export type BaseElementId = 'fire' | 'ice' | 'water' | 'lightning' | 'earth' | 'wind';
export type ForbiddenElementId = 'light' | 'darkness' | 'space' | 'time' | 'wood' | 'metal';
export type MatrixElementId = BaseElementId | ForbiddenElementId;

export type SoulArchetypeId =
  | 'soul_fragile'
  | 'soul_split'
  | 'soul_mortal'
  | 'soul_spiritual_sea'
  | 'soul_martial_beast'
  | 'soul_guardian'
  | 'soul_golden_nascent'
  | 'soul_pure_celestial'
  | 'soul_dark_abyss'
  | 'soul_devourer'
  | 'soul_astral_void'
  | 'soul_eternal_frost'
  | 'soul_phoenix_rebirth'
  | 'soul_endless_regen'
  | 'soul_dao_sovereign';

export type SoulTierRarity = 'flawed' | 'mortal' | 'refined' | 'cursed' | 'mythic';

export interface CharacterAccountSlotMeta {
  id: string;
  heroName: string;
  level: number;
  soulArchetypeId: SoulArchetypeId;
  innateElement: MatrixElementId;
  hasCreatedHero: boolean;
  soulFreezeUntil: number | null;
  soulFreezeDurationMs?: number;
  lastPlayedAt: number;
}

export type MentalSkillId =
  | 'vitality_root'
  | 'mana_sensing'
  | 'mana_manipulation'
  | 'thought_acceleration'
  | 'forbidden_conversion'
  | 'aura_mastery'
  | 'eye_of_truth'
  | 'order_law'
  | 'chaos_entropy'
  | 'blood_control'
  | 'gravity_bend'
  | 'psychic_assault'
  | 'soul_breathing_suturing'
  | 'soul_vessel_tempering'
  | 'soul_siphon_harvest'
  | 'soul_phoenix_revival'
  | 'soul_immortal_anchor'
  | 'soul_active_recovery'
  | 'elem_fire'
  | 'elem_ice'
  | 'elem_water'
  | 'elem_lightning'
  | 'elem_earth'
  | 'elem_wind'
  | 'elem_light'
  | 'elem_darkness'
  | 'elem_space'
  | 'elem_time'
  | 'elem_wood'
  | 'elem_metal';

export type BodyPartId =
  | 'head_neck'
  | 'eyes'
  | 'ears'
  | 'right_hand'
  | 'left_hand'
  | 'right_foot'
  | 'left_foot'
  | 'torso_spine'
  | 'chest_lungs'
  | 'heart_arteries'
  | 'muscles_tendons'
  | 'bones_skeleton'
  | 'skin_touch'
  | 'nose_smell'
  | 'tongue_taste';

export type KineticModifierId =
  | 'forward_pierce'
  | 'backward_retreat'
  | 'right_flank'
  | 'left_flank'
  | 'up_lift'
  | 'down_slasher'
  | 'spin_360'
  | 'flash_speed'
  | 'heavy_mass'
  | 'max_extension'
  | 'frame_cancel'
  | 'fluid_combo'
  | 'sense_identify';

export interface MartialComboSlot {
  id: string;
  nameAr: string;
  nameEn: string;
  bodyPart: BodyPartId;
  modifiers: KineticModifierId[]; // 1..3
  mentalSkillId?: MentalSkillId;
  isPreset?: boolean;
  createdAt?: number;
}

export type ZoneDeathRule = 'safe_no_loss' | 'dungeon_awaken' | 'wilds_half_core';

export interface DeathPenaltyResult {
  rule: ZoneDeathRule;
  trueResetTriggered: boolean;
  lastSparkActive: boolean;
  statsLostTotal: number;
  goldLost: number;
  previousStats: AvatarStats;
  nextStats: AvatarStats;
  timestamp: number;
}

export interface FourBarSnapshot {
  blood: number;
  maxBlood: number;
  bloodRegenPerSec: number;
  stamina: number;
  maxStamina: number;
  staminaRegenPerSec: number;
  mana: number;
  maxMana: number;
  manaRegenPerSec: number;
  soul: number;
  maxSoul: number;
  soulRegenPerSec: number;
}

export interface PlayerProfile {
  avatar: AvatarConfig;
  hasCreatedHero: boolean;
  isGuest?: boolean;
  companionUnlocked: boolean;
  companionUnlockKind?: CompanionUnlockKind;
  claimedTemples: string[];
  dungeonKeys: number;
  restedMatchesLeft: number;
  spatialStorageLevel: number;
  unlockedPhysicalBags: PhysicalBagId[];
  equippedPhysicalBag: PhysicalBagId | null;
  spatialStorageItems: Record<string, number>;
  physicalBagItems: Record<string, number>;
  cartographySkillActive: boolean;
  mapPins: WorldMapPin[];
  gold: number;
  gems: number;
  guildMarks: number;
  xp: number;
  level: number;
  rating: number;
  wins: number;
  losses: number;
  totalKills: number;
  bossKills: number;
  critsLanded: number;
  fusionCasts: number;
  bestCombo: number;
  missionsCompleted: number;
  unspentStatPoints: number;
  warriorChests: number;
  mythicChests: number;
  unlockedWeapons: WeaponId[];
  weaponLevels: Partial<Record<WeaponId, number>>;
  unlockedPowers: PowerId[];
  powerLevels: Partial<Record<PowerId, number>>;
  customSkills: CustomSkillDef[];
  unlockedRunes: SkillRuneId[];
  equippedRunes: Record<string, SkillRuneId>;
  unlockedSkillSlots: 1 | 2 | 3 | 4;
  unlockedNetworkNodes: string[];
  unlockedGear: GearId[];
  gearLevels: Partial<Record<GearId, number>>;
  equippedGear: Record<GearSlot, GearId | null>;
  loadouts: (AvatarLoadoutSlot | null)[];
  sharpeningStones: number;
  claimedCodexRegions: string[];
  consumables: Record<ConsumableId, number>;
  monsterKillsByType: Partial<Record<MonsterArchetype, number>>;
  speciesKills?: Record<string, number>;
  claimedChallenges: string[];
  discoveredRegions: string[];
  exploredChunks: string[];
  openedWorldChests: string[];
  defeatedSecretBossIds: string[];
  completedWorldEventIds: string[];
  dailyChallengesDate: string;
  dailyChallenges: DailyChallengeProgress[];
  claimedAchievements: string[];
  unlockedTitles: string[];
  activeNpcJobs: Record<string, { progress: number; completed: boolean }>;
  completedNpcJobsCount: number;
  gatheredResources: Record<OverworldNodeKind, number>;
  hasSeenIntro: boolean;
  starterBlessing?: StarterBlessing;
  quests: QuestProgress[];
  systemTheme: SystemTheme;
  language: AppLanguage;
  quality: GraphicsQuality;
  renderEngine: RenderEngineMode;
  displaySettings: DisplaySettings;
  cameraView: CameraViewMode;
  deviceMode: DeviceMode;
  landscapeLocked: boolean;
  soundEnabled: boolean;
  favoriteArena: ArenaId;
  selectedDungeon: DungeonId;
  dungeonDifficulty: DungeonDifficulty;
  arenaEndlessUnlocked: Partial<Record<ArenaId, boolean>>;
  arenaCompletions: Partial<Record<ArenaId, ArenaCompletionInfo>>;
  dungeonCompletions: Partial<Record<DungeonId, ArenaCompletionInfo>>;
  companion: CompanionConfig;
  keyBindings: KeyBindingsConfig;
  hudConfig: HudCustomizationConfig;
  // V0.008 Core Architecture Fields
  accountId?: string;
  dimensionCode?: string;
  innateElement: MatrixElementId;
  innateElements?: MatrixElementId[];
  weakElement: MatrixElementId;
  hasRolledAffinity: boolean;
  hasRolledSoul?: boolean;
  soulArchetypeId: SoulArchetypeId;
  affinityRollCount: number;
  ritualAttempts?: number;
  unlockedForbiddenElements: ForbiddenElementId[];
  unlockedMentalSkills: MentalSkillId[];
  mentalSkillLevels: Partial<Record<MentalSkillId, number>>;
  manaBreathingEnabled: boolean;
  eyeOfTruthEnabled: boolean;
  auraMasteryElement: MatrixElementId | null;
  martialBodyLevels: Partial<Record<BodyPartId, number>>;
  customMartialCombos: MartialComboSlot[];
  equippedMartialSlotIds: [string, string, string];
  soulEnergy: number;
  soulFrozenAt?: number | null;
  soulFreezeUntil?: number | null;
  soulFreezeDurationMs?: number;
  lastSparkWarning: boolean;
  deathCount: number;
  trueResetCount: number;
  lastDeathPenalty: DeathPenaltyResult | null;
  // Unified Blueprint Node Library & Saved Graphs
  unlockedBlueprintNodes: string[];
  savedBlueprints: SkillBlueprintGraph[];
  dismantledPowerIds: PowerId[];
  // V0.0083 Expanded Blacksmith, Sheathing, City Crime & Save Integrity
  weaponInfusions?: Partial<Record<WeaponId, WeaponInfusionSpec>>;
  weaponFusions?: Partial<Record<WeaponId, number>>;
  weaponSheathed?: boolean;
  bannedCities?: string[];
  cityCrimeBounties?: Record<string, number>;
  localJsonImported?: boolean;
  knownNpcIds?: string[];
}

export interface WeaponInfusionSpec {
  ore?: number;
  crystal?: number;
  herb?: number;
}

export interface WorldReplicatorDef {
  id: string;
  nameAr: string;
  nameEn: string;
  regionId: string;
  x: number;
  z: number;
  color: string;
}

export interface MatchResult {
  mode: GameMode;
  arenaId: ArenaId;
  dungeonId?: DungeonId;
  dungeonDifficulty?: DungeonDifficulty;
  endlessMode?: boolean;
  victory: boolean;
  starsEarned?: number;
  kills: number;
  bossKills: number;
  critsLanded?: number;
  fusionCasts?: number;
  secretBossesDefeated?: number;
  worldEventsCompleted?: number;
  waveReached: number;
  maxCombo: number;
  damageDealt: number;
  durationSec: number;
  goldEarned: number;
  gemsEarned: number;
  xpEarned: number;
  ratingDelta: number;
  missionsDone: number;
  activeModifiers?: ArenaModifierId[];
  monsterKillsByType?: Partial<Record<MonsterArchetype, number>>;
  speciesKills?: Record<string, number>;
  opponentName?: string;
  p1Score?: number;
  p2Score?: number;
}

export interface OnlineRoomSummary {
  id: string;
  code: string;
  name: string;
  arenaId: ArenaId;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  status: 'open' | 'fighting';
}

export interface OnlineFighterSnapshot {
  id: string;
  name: string;
  avatar: AvatarConfig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  energy: number;
  animState: 'idle' | 'run' | 'attack' | 'heavy' | 'power' | 'dodge' | 'block' | 'hurt' | 'dead';
  animTimer: number;
  comboStep: number;
  shieldActive: boolean;
  overdriveActive: boolean;
  kills: number;
  weaponLevel: number;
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

export interface ServerAccountSummary {
  id: string;
  username: string;
  email: string | null;
  dimensionCode: string;
  createdAt: number;
  updatedAt: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  rating: number;
  wins: number;
  weaponId: WeaponId;
  rankTitle?: string;
  championId?: string;
  isLiveUser?: boolean;
}
