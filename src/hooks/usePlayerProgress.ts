import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AchievementMetric,
  AppLanguage,
  ArenaId,
  AvatarConfig,
  AvatarLoadoutSlot,
  AvatarStats,
  CameraViewMode,
  CombatDeckSlot,
  CompanionConfig,
  CompanionOrder,
  CompanionUnlockKind,
  ConsumableId,
  CustomSkillDef,
  DailyChallengeProgress,
  DailyMetric,
  DeviceMode,
  DisplaySettings,
  DungeonDifficulty,
  DungeonId,
  GearId,
  GearSlot,
  GraphicsQuality,
  HudCustomizationConfig,
  KeyBindingsConfig,
  MatchResult,
  OverworldNodeKind,
  PhysicalBagId,
  PlayerProfile,
  PowerId,
  PowerSlots,
  RenderEngineMode,
  SecretBossDef,
  SkillRuneId,
  StarterBlessing,
  StatKey,
  StorageContainer,
  SystemTheme,
  WeaponId,
  WorldEventZoneDef,
  WorldMapPin,
  WorldTempleId,
  BaseElementId,
  BodyPartId,
  CharacterAccountSlotMeta,
  DeathPenaltyResult,
  ForbiddenElementId,
  MartialComboSlot,
  MatrixElementId,
  MentalSkillId,
  SkillBlueprintGraph,
  SoulArchetypeId,
  ZoneDeathRule,
} from '../types/game';
import {
  ALL_MATRIX_ELEMENT_IDS,
  INNATE_MAX_TRAITS,
  MATRIX_ELEMENTS,
  getInnateRitualRequirement,
  getOpposingWeakElement,
  rollInnateAffinity,
  rollRandomMatrixElementFromPool,
} from '../data/elementsMatrix';
import {
  SOUL_ARCHETYPES,
  SOUL_FREEZE_BASE_MS,
  computeSoulRecoverySpeedMultiplier,
  getSoulArchetype,
  rollRandomSoulArchetype,
} from '../data/soulCatalog';
import {
  canUnlockMentalSkill,
  MENTAL_SKILLS_MAP,
} from '../data/mentalSkillsTree';
import {
  BODY_PARTS_MAP,
  DEFAULT_MARTIAL_COMBOS,
} from '../engine/martialNodeEngine';
import { computeFourBarCapacity } from '../engine/energyCascadeEngine';
import {
  STARTER_UNLOCKED_BLUEPRINT_NODES,
  buildCustomSkillFromBlueprint,
  compileSkillBlueprint,
  extractNodesFromPower,
  getAllBlueprintCatalogEntries,
  getBlueprintForgeCostGold,
  getDismantleCostGold,
} from '../engine/skillBlueprintEngine';
import {
  DEFAULT_DISPLAY_SETTINGS,
  DEFAULT_HUD_CONFIG,
  DEFAULT_KEY_BINDINGS,
} from '../data/controlDefaults';
import {
  ACHIEVEMENT_DEFS,
  ARENA_MODIFIERS,
  CONSUMABLES,
  CRAFTING_RECIPES,
  DEFAULT_AVATAR,
  DEFAULT_COMPANION,
  DEFAULT_TITLES,
  DUNGEONS,
  GEAR_ITEMS,
  INITIAL_QUESTS,
  MAP_CHALLENGES,
  NPC_JOBS,
  OVERWORLD_MAP,
  POWERS,
  SKILL_NETWORK_NODES,
  SKILL_RUNES,
  SKILL_SLOT_UNLOCK_COSTS,
  STAT_DEFINITIONS,
  WEAPONS,
  checkPowerRequirements,
  computeFighterDerivedStats,
  getNetworkRespecCost,
  getStatRespecCost,
  getTodayDateKey,
  getWeaponUpgradeCostGold,
  pickDailyChallengesForDate,
  resolvePowerDef,
  synthesizeCustomSkill,
  xpForNextLevel,
} from '../data/gameCatalog';
import {
  CITY_PARDON_BASE_GOLD,
  COMPANION_BOND_MAX_LEVEL,
  COMPANION_CONTRACTS,
  DUNGEON_SEAL_COST_GOLD,
  DUNGEON_SEAL_COST_MARKS,
  INN_REST_COST_GOLD,
  MAX_INFUSION_PER_MATERIAL,
  MAX_WEAPON_FUSION_TIER,
  PHYSICAL_BAGS,
  REPLICATABLE_MATERIALS,
  SPATIAL_STORAGE_TIERS,
  WEAPON_INFUSION_GOLD_COST,
  WORLD_CITIES,
  WORLD_TEMPLES,
  checkTempleQualification,
  computeContainerUsedM3,
  getCompanionArchetype,
  getCompanionBondUpgradeCost,
  getPhysicalBagCapacityM3,
  getSpatialCapacityM3,
  getStorageItemVolumeM3,
} from '../data/worldLaws';
import { audioSynth } from '../engine/audioSynth';
import { applyDocumentLanguage, trEntity, trNode } from '../i18n/translations';

const STORAGE_KEY = 'maydan_al_abtal_profile_v1';
const ACCOUNTS_INDEX_KEY = 'etheria_accounts_index_v8';
const ACCOUNT_SLOT_PREFIX = 'etheria_slot_v8_';
const ACTIVE_ACCOUNT_KEY = 'etheria_active_slot_v8';
const MAX_CHARACTER_SLOTS = 5;

function createAccountSlotId(): string {
  return `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function buildSlotMeta(p: PlayerProfile, accountId: string): CharacterAccountSlotMeta {
  return {
    id: accountId,
    heroName: p.avatar?.name || (p.language === 'en' ? 'Wanderer' : 'الرحّال'),
    level: p.level || 1,
    soulArchetypeId: p.soulArchetypeId || 'soul_mortal',
    innateElement: p.innateElement || 'fire',
    hasCreatedHero: Boolean(p.hasCreatedHero),
    soulFreezeUntil: p.soulFreezeUntil ?? null,
    soulFreezeDurationMs: p.soulFreezeDurationMs,
    lastPlayedAt: Date.now(),
  };
}

const RESOURCE_MARK_VALUES: Record<OverworldNodeKind, number> = {
  herb: 8,
  ore: 12,
  crystal: 18,
};

function detectInitialDeviceMode(): DeviceMode {
  if (typeof window === 'undefined') return 'desktop';
  const narrow = window.innerWidth < 820;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return narrow || coarse ? 'mobile' : 'desktop';
}

let syncedServerDateKey: string | null = null;

function getEffectiveDateKey(): string {
  return syncedServerDateKey || getTodayDateKey();
}

function syncDailyChallenges(
  date: string | undefined,
  existing: DailyChallengeProgress[] | undefined
): { dailyChallengesDate: string; dailyChallenges: DailyChallengeProgress[] } {
  const today = getEffectiveDateKey();
  if (date === today && Array.isArray(existing) && existing.length > 0) {
    return { dailyChallengesDate: today, dailyChallenges: existing };
  }
  return {
    dailyChallengesDate: today,
    dailyChallenges: pickDailyChallengesForDate(today),
  };
}

function advanceDailyList(
  challenges: DailyChallengeProgress[],
  date: string,
  metric: DailyMetric,
  delta: number
): { dailyChallengesDate: string; dailyChallenges: DailyChallengeProgress[] } {
  const synced = syncDailyChallenges(date, challenges);
  if (delta <= 0) return synced;
  return {
    dailyChallengesDate: synced.dailyChallengesDate,
    dailyChallenges: synced.dailyChallenges.map((d) =>
      d.metric === metric ? { ...d, current: Math.min(d.target, d.current + delta) } : d
    ),
  };
}

export function getAchievementCurrentValue(profile: PlayerProfile, metric: AchievementMetric): number {
  switch (metric) {
    case 'kills':
      return profile.totalKills;
    case 'bossKills':
      return profile.bossKills;
    case 'secretBosses':
      return profile.defeatedSecretBossIds.length;
    case 'worldEvents':
      return profile.completedWorldEventIds.length;
    case 'crits':
      return profile.critsLanded;
    case 'fusions':
      return profile.fusionCasts;
    case 'chunks':
      return profile.exploredChunks.length;
    case 'regions':
      return profile.discoveredRegions.length;
    case 'rating':
      return profile.rating;
    case 'level':
      return profile.level;
    default:
      return 0;
  }
}

const CONSUMABLE_KEYS: ConsumableId[] = [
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

const RESOURCE_KEYS: OverworldNodeKind[] = ['herb', 'ore', 'crystal'];

function syncStorageTotals(
  bagItems: Record<string, number>,
  spatialItems: Record<string, number>
): {
  consumables: Record<ConsumableId, number>;
  gatheredResources: Record<OverworldNodeKind, number>;
} {
  const consumables = {
    elixir_heal: 0,
    scroll_energy: 0,
    tonic_fury: 0,
    stun_bomb: 0,
    healing_ward: 0,
    loot_elixir: 0,
    treasure_compass: 0,
    scroll_tp_random: 0,
    scroll_tp_targeted: 0,
    soul_elixir: 0,
    phoenix_soul_crystal: 0,
  } as Record<ConsumableId, number>;
  for (const k of CONSUMABLE_KEYS) {
    consumables[k] = Math.max(0, (bagItems[k] || 0) + (spatialItems[k] || 0));
  }
  const gatheredResources = { herb: 0, ore: 0, crystal: 0 } as Record<OverworldNodeKind, number>;
  for (const r of RESOURCE_KEYS) {
    gatheredResources[r] = Math.max(0, (bagItems[r] || 0) + (spatialItems[r] || 0));
  }
  return { consumables, gatheredResources };
}

function deductFromContainers(
  bagItems: Record<string, number>,
  spatialItems: Record<string, number>,
  itemId: string,
  qty: number,
  preferBagFirst = true
): { bagItems: Record<string, number>; spatialItems: Record<string, number>; deducted: number } {
  const nextBag = { ...bagItems };
  const nextSpatial = { ...spatialItems };
  let remaining = qty;

  const takeFrom = (store: Record<string, number>) => {
    const have = store[itemId] || 0;
    if (have <= 0 || remaining <= 0) return;
    const take = Math.min(have, remaining);
    store[itemId] = have - take;
    if (store[itemId] <= 0) delete store[itemId];
    remaining -= take;
  };

  if (preferBagFirst) {
    takeFrom(nextBag);
    takeFrom(nextSpatial);
  } else {
    takeFrom(nextSpatial);
    takeFrom(nextBag);
  }

  return { bagItems: nextBag, spatialItems: nextSpatial, deducted: qty - remaining };
}

function addItemToAvailableContainer(
  bagItems: Record<string, number>,
  spatialItems: Record<string, number>,
  equippedBag: PhysicalBagId | null,
  spatialLevel: number,
  itemId: string,
  qty: number
): { bagItems: Record<string, number>; spatialItems: Record<string, number>; added: number } {
  const nextBag = { ...bagItems };
  const nextSpatial = { ...spatialItems };
  const volEach = getStorageItemVolumeM3(itemId);
  let remaining = qty;

  const bagCap = getPhysicalBagCapacityM3(equippedBag);
  if (bagCap > 0 && remaining > 0) {
    const bagFree = Math.max(0, bagCap - computeContainerUsedM3(nextBag) + 1e-6);
    const fitBag = Math.min(remaining, Math.floor(bagFree / volEach));
    if (fitBag > 0) {
      nextBag[itemId] = (nextBag[itemId] || 0) + fitBag;
      remaining -= fitBag;
    }
  }

  const spatialCap = getSpatialCapacityM3(spatialLevel);
  if (remaining > 0) {
    const spatialFree = Math.max(0, spatialCap - computeContainerUsedM3(nextSpatial) + 1e-6);
    const fitSpatial = Math.min(remaining, Math.floor(spatialFree / volEach));
    if (fitSpatial > 0) {
      nextSpatial[itemId] = (nextSpatial[itemId] || 0) + fitSpatial;
      remaining -= fitSpatial;
    }
  }

  return { bagItems: nextBag, spatialItems: nextSpatial, added: qty - remaining };
}

function buildDefaultCombatDecks(primary: PowerSlots, secondary: PowerSlots): CombatDeckSlot[] {
  return [
    {
      id: 'deck_1',
      name: 'طقم 1: الهجوم الأساسي',
      powerSlots: [...primary] as PowerSlots,
      stanceId: DEFAULT_MARTIAL_COMBOS[0].id,
      auraElement: null,
    },
    {
      id: 'deck_2',
      name: 'طقم 2: العاصفة والتنقل',
      powerSlots: [...secondary] as PowerSlots,
      stanceId: DEFAULT_MARTIAL_COMBOS[1].id,
      auraElement: null,
    },
    {
      id: 'deck_3',
      name: 'طقم 3: الصمود وكسر الدفاع',
      powerSlots: ['iron_fortress', 'crystal_aegis', primary[2], primary[3]],
      stanceId: DEFAULT_MARTIAL_COMBOS[2].id,
      auraElement: null,
    },
    {
      id: 'deck_4',
      name: 'طقم 4: التوازن الفطري',
      powerSlots: [primary[0], secondary[0], primary[1], secondary[1]],
      stanceId: DEFAULT_MARTIAL_COMBOS[0].id,
      auraElement: null,
    },
  ];
}

function createInitialProfile(accountId = 'slot_1'): PlayerProfile {
  const today = getTodayDateKey();
  const initialSoul = rollRandomSoulArchetype(1);
  const initialAffinity = rollInnateAffinity(1, undefined, undefined, initialSoul.id);
  const initialSoulCap = computeFourBarCapacity({
    stats: DEFAULT_AVATAR.stats,
    soulArchetypeId: initialSoul.id,
  }).maxSoul;
  const starterSpatialItems: Record<string, number> = {
    elixir_heal: 2,
    scroll_energy: 1,
    tonic_fury: 1,
    stun_bomb: 1,
    healing_ward: 1,
    treasure_compass: 1,
    scroll_tp_random: 1,
    soul_elixir: 1,
  };
  const starterBagItems: Record<string, number> = {};
  const synced = syncStorageTotals(starterBagItems, starterSpatialItems);
  const starterPrimary = [...DEFAULT_AVATAR.powerSlots] as PowerSlots;
  const starterSecondary = [
    ...(DEFAULT_AVATAR.secondaryPowerSlots || ['thunder_strike', 'shadow_blink', 'inferno_nova', 'holy_sanctuary']),
  ] as PowerSlots;
  const starterDecks = buildDefaultCombatDecks(starterPrimary, starterSecondary);

  return {
    accountId,
    avatar: {
      ...DEFAULT_AVATAR,
      powerSlots: starterPrimary,
      secondaryPowerSlots: starterSecondary,
      activeDeckIndex: 0,
      combatDecks: starterDecks,
      activeCombatDeckId: starterDecks[0].id,
      stats: { ...DEFAULT_AVATAR.stats },
    },
    hasCreatedHero: false,
    companionUnlocked: false,
    claimedTemples: [],
    spatialStorageLevel: 1,
    unlockedPhysicalBags: [],
    equippedPhysicalBag: null,
    spatialStorageItems: starterSpatialItems,
    physicalBagItems: starterBagItems,
    cartographySkillActive: false,
    mapPins: [],
    gold: 540,
    gems: 26,
    guildMarks: 15,
    dungeonKeys: 1,
    restedMatchesLeft: 0,
    xp: 0,
    level: 1,
    unspentStatPoints: 8,
    rating: 1000,
    wins: 0,
    losses: 0,
    totalKills: 0,
    bossKills: 0,
    critsLanded: 0,
    fusionCasts: 0,
    bestCombo: 0,
    missionsCompleted: 0,
    discoveredRegions: ['haven_village'],
    openedWorldChests: [],
    defeatedSecretBossIds: [],
    completedWorldEventIds: [],
    dailyChallengesDate: today,
    dailyChallenges: pickDailyChallengesForDate(today),
    claimedAchievements: [],
    unlockedTitles: DEFAULT_TITLES.map((t) => t.label),
    activeNpcJobs: {},
    completedNpcJobsCount: 0,
    gatheredResources: synced.gatheredResources,
    hasSeenIntro: false,
    unlockedWeapons: ['vanguard_sword'],
    weaponLevels: {
      vanguard_sword: 1,
      shadow_daggers: 1,
      storm_hammer: 1,
      dragon_spear: 1,
      solar_bow: 1,
      void_staff: 1,
      arcane_tome: 1,
      crimson_wand: 1,
      radiant_scepter: 1,
      astral_censer: 1,
      bastion_mace: 1,
      aegis_greatshield: 1,
      soul_reaver_scythe: 1,
      celestial_halberd: 1,
      chrono_twinblades: 1,
      abyssal_greatsword: 1,
      astral_grimoire: 1,
      eclipse_catalyst: 1,
      phoenix_totem_staff: 1,
      immortal_prism_shield: 1,
    },
    unlockedPowers: ['inferno_nova'],
    powerLevels: {
      inferno_nova: 1,
    },
    customSkills: [],
    unlockedRunes: ['standard'],
    equippedRunes: {},
    unlockedSkillSlots: 1,
    unlockedNetworkNodes: ['node_core_awakening'],
    unlockedGear: [],
    gearLevels: {},
    equippedGear: {
      relic: null,
      armor_core: null,
      boots: null,
    },
    loadouts: [null, null, null],
    sharpeningStones: 0,
    claimedCodexRegions: [],
    consumables: synced.consumables,
    monsterKillsByType: {},
    speciesKills: {},
    claimedChallenges: [],
    exploredChunks: ['0,0'],
    warriorChests: 1,
    mythicChests: 0,
    quests: INITIAL_QUESTS.map((q) => ({ ...q })),
    systemTheme: 'royal_cyan',
    language: 'ar',
    soundEnabled: true,
    quality: 'balanced',
    renderEngine: 'hybrid',
    displaySettings: { ...DEFAULT_DISPLAY_SETTINGS },
    cameraView: 'third_person',
    deviceMode: detectInitialDeviceMode(),
    landscapeLocked: false,
    favoriteArena: 'obsidian_citadel',
    selectedDungeon: 'bone_crypt',
    dungeonDifficulty: 'normal',
    arenaEndlessUnlocked: {},
    arenaCompletions: {},
    dungeonCompletions: {},
    companion: { ...DEFAULT_COMPANION, enabled: false },
    keyBindings: { ...DEFAULT_KEY_BINDINGS },
    hudConfig: {
      ...DEFAULT_HUD_CONFIG,
      joystickOffset: { ...DEFAULT_HUD_CONFIG.joystickOffset },
      actionsOffset: { ...DEFAULT_HUD_CONFIG.actionsOffset },
      widgets: { ...DEFAULT_HUD_CONFIG.widgets },
    },
    // V0.008 Core Architecture Defaults
    innateElement: initialAffinity.innateElement,
    innateElements: [initialAffinity.innateElement],
    weakElement: initialAffinity.weakElement,
    hasRolledAffinity: false,
    affinityRollCount: 0,
    ritualAttempts: 0,
    unlockedForbiddenElements: initialAffinity.bonusForbiddenSpark
      ? [initialAffinity.bonusForbiddenSpark]
      : [],
    unlockedMentalSkills: [],
    mentalSkillLevels: {},
    manaBreathingEnabled: false,
    eyeOfTruthEnabled: false,
    auraMasteryElement: null,
    martialBodyLevels: {},
    customMartialCombos: [...DEFAULT_MARTIAL_COMBOS],
    equippedMartialSlotIds: [
      DEFAULT_MARTIAL_COMBOS[0].id,
      DEFAULT_MARTIAL_COMBOS[1].id,
      DEFAULT_MARTIAL_COMBOS[2].id,
    ],
    soulArchetypeId: initialSoul.id,
    hasRolledSoul: false,
    soulEnergy: initialSoulCap,
    soulFrozenAt: null,
    soulFreezeUntil: null,
    soulFreezeDurationMs: SOUL_FREEZE_BASE_MS,
    lastSparkWarning: false,
    deathCount: 0,
    trueResetCount: 0,
    lastDeathPenalty: null,
    dimensionCode: 'ETHERIA-PRIME',
    unlockedBlueprintNodes: [...STARTER_UNLOCKED_BLUEPRINT_NODES],
    savedBlueprints: [],
    dismantledPowerIds: [],
    knownNpcIds: [],
  };
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function sanitizeDimCode(raw?: unknown): string {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
  return cleaned.length >= 2 ? cleaned : 'ETHERIA-PRIME';
}

const REGION_EXCLUSIVE_DROPS: Record<
  string,
  { gearId?: GearId; nodeKey?: string; labelAr: string; labelEn: string }
> = {
  bone_crypt: {
    gearId: 'ring_vitality',
    nodeKey: 'trait:blood_control',
    labelAr: 'خاتم الحياة المفقود + عقدة سيادة الدم',
    labelEn: 'Ring of Vitality + Blood Dominion Node',
  },
  crystal_cavern: {
    gearId: 'amulet_arcane',
    nodeKey: 'form:beam',
    labelAr: 'تميمة السحر الأثيري + شكل الشعاع المركز',
    labelEn: 'Arcane Amulet + Focused Beam Form',
  },
  abyss_vault: {
    gearId: 'core_dragon',
    nodeKey: 'trait:gravity_bend',
    labelAr: 'نواة درع التنين + عقدة ثني الجاذبية',
    labelEn: 'Dragon Plate Core + Gravity Crush Node',
  },
  obsidian_citadel: {
    gearId: 'core_bastion',
    labelAr: 'نواة الحصن المنيع',
    labelEn: 'Bastion Core Armor',
  },
  magma_caldera: {
    gearId: 'gauntlet_fury',
    labelAr: 'قفاز الغضب البركاني',
    labelEn: 'Fury Gauntlet',
  },
  glacier_spire: {
    gearId: 'boots_wind',
    labelAr: 'حذاء نسيم الجليد السريع',
    labelEn: 'Windstride Boots',
  },
  sunstone_dunes: {
    gearId: 'ring_crit',
    labelAr: 'خاتم القناص الحاسم',
    labelEn: 'Precision Crit Ring',
  },
  celestial_sanctuary: {
    gearId: 'core_radiant',
    labelAr: 'درع الإشراق السماوي',
    labelEn: 'Radiant Light Core',
  },
  abyssal_colosseum: {
    gearId: 'greaves_titan',
    labelAr: 'واقي ساق الجبار',
    labelEn: 'Titan Greaves',
  },
  soul_sanctum_abyss: {
    nodeKey: 'form:sky_rain',
    labelAr: 'عقدة مطر السماء الملحمي',
    labelEn: 'Sky Meteor Rain Form Node',
  },
  sb_crimson_ignis: {
    gearId: 'gauntlet_fury',
    nodeKey: 'trait:order_law',
    labelAr: 'قفاز القبضة الذهبية + عقدة قانون النظام',
    labelEn: 'Fury Gauntlet + Order Law Node',
  },
  sb_abyss_malakor: {
    gearId: 'core_dragon',
    nodeKey: 'trait:gravity_bend',
    labelAr: 'حراشف التنين + عقدة ثني الجاذبية',
    labelEn: 'Dragon Scale Core + Gravity Crush Node',
  },
  sb_glacier_valkor: {
    gearId: 'boots_wind',
    nodeKey: 'form:zone',
    labelAr: 'خفّ الريح + شكل الحقل الموسع',
    labelEn: 'Windstride Boots + Domain Form Node',
  },
  sb_obsidian_kranos: {
    gearId: 'greaves_titan',
    nodeKey: 'form:sky_rain',
    labelAr: 'ساقية العمالقة + عقدة مطر السماء',
    labelEn: 'Titan Greaves + Sky Meteor Rain Node',
  },
};

function migrateStats(rawStats: Record<string, number> | undefined, baseStats: AvatarConfig['stats']): AvatarConfig['stats'] {
  const next = { ...baseStats };
  if (!rawStats) return next;

  for (const def of STAT_DEFINITIONS) {
    if (typeof rawStats[def.key] === 'number' && Number.isFinite(rawStats[def.key])) {
      next[def.key] = clampInt(rawStats[def.key], 1, 250, 1);
    }
  }
  // Safe migration from legacy 4-stat 'pwr'
  if (typeof rawStats.pwr === 'number' && rawStats.int === undefined && rawStats.spr === undefined) {
    const legacyPwr = clampInt(rawStats.pwr, 3, 250, 3);
    next.int = Math.max(3, legacyPwr);
    next.spr = clampInt((legacyPwr + 3) * 0.5, 3, 250, 3);
  }
  return next;
}

export function mergeLoadedProfile(parsed: Partial<PlayerProfile>): PlayerProfile {
  try {
    if (!parsed || typeof parsed !== 'object') return createInitialProfile();
    const base = createInitialProfile();

    // Merge quests safely while preserving saved progress & appending new quests
    const existingQuests = Array.isArray(parsed.quests) ? parsed.quests : [];
    const mergedQuests = INITIAL_QUESTS.map((defQ) => {
      const savedQ = existingQuests.find((sq) => sq.id === defQ.id);
      return savedQ ? { ...defQ, ...savedQ } : { ...defQ };
    });

    const parsedAvatar = parsed.avatar as (Partial<AvatarConfig> & { stats?: Record<string, number> }) | undefined;
    const rawSlots = Array.isArray(parsedAvatar?.powerSlots) ? parsedAvatar.powerSlots : [];
    const slot0: PowerId = rawSlots[0] || parsedAvatar?.powerId || base.avatar.powerSlots[0];
    const slot1: PowerId = rawSlots[1] || parsedAvatar?.secondaryPowerId || base.avatar.powerSlots[1];
    const slot2: PowerId = rawSlots[2] || base.avatar.powerSlots[2];
    const slot3: PowerId = rawSlots[3] || base.avatar.powerSlots[3];
    const powerSlots: PowerSlots = [slot0, slot1, slot2, slot3];

    const fallbackDeck2: PowerSlots = base.avatar.secondaryPowerSlots || [slot2, slot3, slot0, slot1];
    const rawDeck2 = Array.isArray(parsedAvatar?.secondaryPowerSlots) ? parsedAvatar.secondaryPowerSlots : [];
    const secondaryPowerSlots: PowerSlots = [
      rawDeck2[0] || fallbackDeck2[0],
      rawDeck2[1] || fallbackDeck2[1],
      rawDeck2[2] || fallbackDeck2[2],
      rawDeck2[3] || fallbackDeck2[3],
    ];
    const activeDeckIndex: 0 | 1 = parsedAvatar?.activeDeckIndex === 1 ? 1 : 0;

    const legacyCons = { ...base.consumables, ...(parsed.consumables || {}) };
    const legacyRes = { ...base.gatheredResources, ...(parsed.gatheredResources || {}) };
    const hasExplicitContainers =
      parsed.spatialStorageItems && typeof parsed.spatialStorageItems === 'object';
    const loadedBagItems: Record<string, number> =
      parsed.physicalBagItems && typeof parsed.physicalBagItems === 'object'
        ? { ...parsed.physicalBagItems }
        : {};
    const loadedSpatialItems: Record<string, number> = hasExplicitContainers
      ? { ...parsed.spatialStorageItems }
      : { ...legacyCons, ...legacyRes };

    const syncedContainers = syncStorageTotals(loadedBagItems, loadedSpatialItems);
    const hasSeenIntro = typeof parsed.hasSeenIntro === 'boolean' ? parsed.hasSeenIntro : false;
    const hasCreatedHero =
      typeof parsed.hasCreatedHero === 'boolean' ? parsed.hasCreatedHero : hasSeenIntro;
    const companionUnlocked =
      typeof parsed.companionUnlocked === 'boolean'
        ? parsed.companionUnlocked
        : Boolean(hasSeenIntro && parsed.companion?.enabled);

    return {
      ...base,
      ...parsed,
      hasCreatedHero,
      isGuest: Boolean(parsed.isGuest),
      companionUnlocked,
      companionUnlockKind: parsed.companionUnlockKind,
      claimedTemples: Array.isArray(parsed.claimedTemples) ? parsed.claimedTemples : [],
      spatialStorageLevel:
        typeof parsed.spatialStorageLevel === 'number' && parsed.spatialStorageLevel >= 1
          ? Math.min(SPATIAL_STORAGE_TIERS.length, Math.round(parsed.spatialStorageLevel))
          : 1,
      unlockedPhysicalBags: Array.isArray(parsed.unlockedPhysicalBags)
        ? (parsed.unlockedPhysicalBags as PhysicalBagId[])
        : [],
      equippedPhysicalBag: parsed.equippedPhysicalBag ?? null,
      spatialStorageItems: loadedSpatialItems,
      physicalBagItems: loadedBagItems,
      cartographySkillActive: Boolean(parsed.cartographySkillActive),
      mapPins: Array.isArray(parsed.mapPins) ? parsed.mapPins.slice(0, 60) : [],
      gold: clampInt(parsed.gold, 0, 250000, base.gold),
      gems: clampInt(parsed.gems, 0, 25000, base.gems),
      guildMarks: clampInt(parsed.guildMarks, 0, 50000, base.guildMarks),
      xp: clampInt(parsed.xp, 0, 500000, base.xp),
      level: clampInt(parsed.level, 1, 120, base.level),
      rating: clampInt(parsed.rating, 800, 3200, base.rating),
      wins: clampInt(parsed.wins, 0, 100000, base.wins),
      losses: clampInt(parsed.losses, 0, 100000, base.losses),
      totalKills: clampInt(parsed.totalKills, 0, 500000, base.totalKills),
      bossKills: clampInt(parsed.bossKills, 0, 100000, base.bossKills),
      bestCombo: clampInt(parsed.bestCombo, 0, 999, base.bestCombo),
      missionsCompleted: clampInt(parsed.missionsCompleted, 0, 100000, base.missionsCompleted),
      unspentStatPoints: clampInt(parsed.unspentStatPoints, 0, 400, base.unspentStatPoints),
      warriorChests: clampInt(parsed.warriorChests, 0, 99, base.warriorChests),
      mythicChests: clampInt(parsed.mythicChests, 0, 99, base.mythicChests),
      dungeonKeys: clampInt(parsed.dungeonKeys, 0, 99, 1),
      restedMatchesLeft: clampInt(parsed.restedMatchesLeft, 0, 20, 0),
      completedNpcJobsCount: clampInt(parsed.completedNpcJobsCount, 0, 10000, 0),
      hasSeenIntro,
      avatar: {
        ...base.avatar,
        ...(parsedAvatar || {}),
        weaponId:
          parsedAvatar?.weaponId && parsedAvatar.weaponId in WEAPONS
            ? parsedAvatar.weaponId
            : base.avatar.weaponId,
        auraStyle: parsedAvatar?.auraStyle || base.avatar.auraStyle,
        powerId: slot0,
        secondaryPowerId: slot1,
        powerSlots,
        secondaryPowerSlots,
        activeDeckIndex,
        combatDecks:
          Array.isArray(parsedAvatar?.combatDecks) && parsedAvatar.combatDecks.length >= 2
            ? parsedAvatar.combatDecks.slice(0, 6).map((d, idx) => ({
                id: d.id || `deck_${idx + 1}`,
                name: d.name || `طقم ${idx + 1}`,
                powerSlots:
                  Array.isArray(d.powerSlots) && d.powerSlots.length === 4
                    ? (d.powerSlots as PowerSlots)
                    : idx === 1
                      ? secondaryPowerSlots
                      : powerSlots,
                stanceId: d.stanceId || DEFAULT_MARTIAL_COMBOS[idx % 3].id,
                auraElement: d.auraElement ?? null,
              }))
            : buildDefaultCombatDecks(powerSlots, secondaryPowerSlots),
        activeCombatDeckId:
          parsedAvatar?.activeCombatDeckId ||
          (Array.isArray(parsedAvatar?.combatDecks) && parsedAvatar.combatDecks[activeDeckIndex]?.id) ||
          (activeDeckIndex === 1 ? 'deck_2' : 'deck_1'),
        stats: migrateStats(parsedAvatar?.stats, base.avatar.stats),
      },
      unlockedWeapons:
        Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
          ? (Array.from(
              new Set(parsed.unlockedWeapons.filter((w) => typeof w === 'string' && w in WEAPONS))
            ) as WeaponId[])
          : base.unlockedWeapons,
      weaponLevels: { ...base.weaponLevels, ...(parsed.weaponLevels || {}) },
      unlockedPowers:
        Array.isArray(parsed.unlockedPowers) && parsed.unlockedPowers.length > 0
          ? (Array.from(new Set(parsed.unlockedPowers)) as PowerId[])
          : base.unlockedPowers,
      powerLevels: { ...base.powerLevels, ...(parsed.powerLevels || {}) },
      customSkills: Array.isArray(parsed.customSkills) ? parsed.customSkills.slice(0, 40) : [],
      unlockedRunes:
        Array.isArray(parsed.unlockedRunes) && parsed.unlockedRunes.length > 0
          ? (Array.from(new Set(['standard', ...parsed.unlockedRunes])) as SkillRuneId[])
          : ['standard'],
      equippedRunes: { ...(parsed.equippedRunes || {}) },
      unlockedSkillSlots:
        typeof parsed.unlockedSkillSlots === 'number' &&
        parsed.unlockedSkillSlots >= 1 &&
        parsed.unlockedSkillSlots <= 4
          ? (parsed.unlockedSkillSlots as 1 | 2 | 3 | 4)
          : 1,
      unlockedNetworkNodes:
        Array.isArray(parsed.unlockedNetworkNodes) && parsed.unlockedNetworkNodes.length > 0
          ? Array.from(new Set(['node_core_awakening', ...parsed.unlockedNetworkNodes]))
          : ['node_core_awakening'],
      unlockedGear: Array.isArray(parsed.unlockedGear)
        ? (Array.from(new Set(parsed.unlockedGear.filter((g) => typeof g === 'string' && g in GEAR_ITEMS))) as GearId[])
        : [],
      gearLevels: { ...(parsed.gearLevels || {}) },
      equippedGear: { ...base.equippedGear, ...(parsed.equippedGear || {}) },
      loadouts:
        Array.isArray(parsed.loadouts) && parsed.loadouts.length === 3
          ? parsed.loadouts
          : [null, null, null],
      sharpeningStones: clampInt(parsed.sharpeningStones, 0, 250, 0),
      claimedCodexRegions: Array.isArray(parsed.claimedCodexRegions) ? parsed.claimedCodexRegions : [],
      consumables: syncedContainers.consumables,
      gatheredResources: syncedContainers.gatheredResources,
      activeNpcJobs: { ...(parsed.activeNpcJobs || {}) },
      monsterKillsByType: { ...(parsed.monsterKillsByType || {}) },
      speciesKills: { ...(parsed.speciesKills || {}) },
      claimedChallenges: Array.isArray(parsed.claimedChallenges) ? parsed.claimedChallenges : [],
      discoveredRegions:
        Array.isArray(parsed.discoveredRegions) && parsed.discoveredRegions.length > 0
          ? Array.from(new Set(['haven_village', ...parsed.discoveredRegions]))
          : ['haven_village'],
      exploredChunks:
        Array.isArray(parsed.exploredChunks) && parsed.exploredChunks.length > 0
          ? Array.from(new Set(['0,0', ...parsed.exploredChunks])).slice(-800)
          : ['0,0'],
      openedWorldChests: Array.isArray(parsed.openedWorldChests) ? parsed.openedWorldChests : [],
      critsLanded: clampInt(parsed.critsLanded, 0, 500000, 0),
      fusionCasts: clampInt(parsed.fusionCasts, 0, 500000, 0),
      defeatedSecretBossIds: Array.isArray(parsed.defeatedSecretBossIds) ? parsed.defeatedSecretBossIds : [],
      completedWorldEventIds: Array.isArray(parsed.completedWorldEventIds) ? parsed.completedWorldEventIds : [],
      ...syncDailyChallenges(parsed.dailyChallengesDate, parsed.dailyChallenges),
      claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
      unlockedTitles: Array.from(
        new Set([
          ...DEFAULT_TITLES.map((t) => t.label),
          ...(Array.isArray(parsed.unlockedTitles) ? parsed.unlockedTitles : []),
          ...(parsedAvatar?.title ? [parsedAvatar.title] : []),
        ])
      ),
      systemTheme:
        parsed.systemTheme === 'crimson_abyss' || parsed.systemTheme === 'royal_cyan'
          ? parsed.systemTheme
          : 'royal_cyan',
      language: parsed.language === 'en' ? 'en' : 'ar',
      quality:
        parsed.quality === 'eco' ||
        parsed.quality === 'balanced' ||
        parsed.quality === 'high' ||
        parsed.quality === 'ultra' ||
        parsed.quality === 'mythic' ||
        parsed.quality === 'impossible'
          ? parsed.quality
          : base.quality,
      renderEngine:
        parsed.renderEngine === 'auto' ||
        parsed.renderEngine === 'hybrid' ||
        parsed.renderEngine === 'canvas2d' ||
        parsed.renderEngine === 'webgl'
          ? parsed.renderEngine
          : 'hybrid',
      displaySettings: {
        ...DEFAULT_DISPLAY_SETTINGS,
        ...(parsed.displaySettings && typeof parsed.displaySettings === 'object'
          ? parsed.displaySettings
          : {}),
      },
      selectedDungeon:
        parsed.selectedDungeon === 'bone_crypt' ||
        parsed.selectedDungeon === 'crystal_cavern' ||
        parsed.selectedDungeon === 'abyss_vault'
          ? parsed.selectedDungeon
          : 'bone_crypt',
      dungeonDifficulty:
        parsed.dungeonDifficulty === 'heroic' || parsed.dungeonDifficulty === 'mythic'
          ? parsed.dungeonDifficulty
          : 'normal',
      arenaEndlessUnlocked: { ...(parsed.arenaEndlessUnlocked || {}) },
      arenaCompletions: { ...(parsed.arenaCompletions || {}) },
      dungeonCompletions: { ...(parsed.dungeonCompletions || {}) },
      companion: {
        ...DEFAULT_COMPANION,
        ...(parsed.companion && typeof parsed.companion === 'object' ? parsed.companion : {}),
        archetypeId: parsed.companion?.archetypeId || (parsed.companionUnlockKind === 'summon' ? 'spirit_wisp' : 'merc_vanguard'),
        bondLevel: typeof parsed.companion?.bondLevel === 'number' ? Math.max(1, Math.min(COMPANION_BOND_MAX_LEVEL, parsed.companion.bondLevel)) : 1,
        order: parsed.companion?.order || 'aggressive',
        enabled: companionUnlocked ? Boolean(parsed.companion?.enabled ?? true) : false,
      },
      keyBindings: {
        ...DEFAULT_KEY_BINDINGS,
        ...(parsed.keyBindings && typeof parsed.keyBindings === 'object' ? parsed.keyBindings : {}),
      },
      hudConfig: {
        ...DEFAULT_HUD_CONFIG,
        ...(parsed.hudConfig && typeof parsed.hudConfig === 'object' ? parsed.hudConfig : {}),
        pinnedTacticalActions:
          Array.isArray(parsed.hudConfig?.pinnedTacticalActions)
            ? parsed.hudConfig.pinnedTacticalActions
            : [...(DEFAULT_HUD_CONFIG.pinnedTacticalActions || [])],
        joystickOffset: {
          ...DEFAULT_HUD_CONFIG.joystickOffset,
          ...(parsed.hudConfig?.joystickOffset || {}),
        },
        actionsOffset: {
          ...DEFAULT_HUD_CONFIG.actionsOffset,
          ...(parsed.hudConfig?.actionsOffset || {}),
        },
        widgets: {
          ...DEFAULT_HUD_CONFIG.widgets,
          ...(parsed.hudConfig?.widgets || {}),
        },
      },
      quests: mergedQuests,
      // V0.008 Migration Defaults (preserving V0.007 progress)
      accountId: parsed.accountId || base.accountId,
      dimensionCode: sanitizeDimCode(parsed.dimensionCode),
      innateElement: parsed.innateElement || base.innateElement,
      innateElements:
        Array.isArray(parsed.innateElements) && parsed.innateElements.length > 0
          ? (Array.from(new Set(parsed.innateElements)).slice(0, INNATE_MAX_TRAITS) as MatrixElementId[])
          : [parsed.innateElement || base.innateElement],
      weakElement: parsed.innateElement
        ? getOpposingWeakElement(parsed.innateElement)
        : parsed.weakElement || base.weakElement,
      hasRolledAffinity: typeof parsed.hasRolledAffinity === 'boolean' ? parsed.hasRolledAffinity : false,
      affinityRollCount: clampInt(parsed.affinityRollCount, 0, 5000, 0),
      ritualAttempts: clampInt(parsed.ritualAttempts, 0, 5000, 0),
      unlockedForbiddenElements: Array.isArray(parsed.unlockedForbiddenElements)
        ? (Array.from(new Set(parsed.unlockedForbiddenElements)) as ForbiddenElementId[])
        : base.unlockedForbiddenElements,
      unlockedMentalSkills: Array.isArray(parsed.unlockedMentalSkills)
        ? (Array.from(new Set(parsed.unlockedMentalSkills)) as MentalSkillId[])
        : [],
      mentalSkillLevels: { ...(parsed.mentalSkillLevels || {}) },
      manaBreathingEnabled: Boolean(parsed.manaBreathingEnabled),
      eyeOfTruthEnabled: Boolean(parsed.eyeOfTruthEnabled),
      auraMasteryElement: parsed.auraMasteryElement ?? null,
      martialBodyLevels: { ...(parsed.martialBodyLevels || {}) },
      customMartialCombos:
        Array.isArray(parsed.customMartialCombos) && parsed.customMartialCombos.length > 0
          ? parsed.customMartialCombos
          : [...DEFAULT_MARTIAL_COMBOS],
      equippedMartialSlotIds:
        Array.isArray(parsed.equippedMartialSlotIds) && parsed.equippedMartialSlotIds.length === 3
          ? (parsed.equippedMartialSlotIds as [string, string, string])
          : base.equippedMartialSlotIds,
      soulArchetypeId:
        parsed.soulArchetypeId && parsed.soulArchetypeId in SOUL_ARCHETYPES
          ? (parsed.soulArchetypeId as SoulArchetypeId)
          : rollRandomSoulArchetype(parsedAvatar?.stats?.lck || 1).id,
      hasRolledSoul:
        typeof parsed.hasRolledSoul === 'boolean'
          ? parsed.hasRolledSoul
          : Boolean(parsed.soulArchetypeId),
      soulFrozenAt:
        typeof parsed.soulFrozenAt === 'number' && Number.isFinite(parsed.soulFrozenAt)
          ? parsed.soulFrozenAt
          : null,
      soulFreezeUntil:
        typeof parsed.soulFreezeUntil === 'number' && Number.isFinite(parsed.soulFreezeUntil)
          ? parsed.soulFreezeUntil
          : null,
      soulFreezeDurationMs:
        typeof parsed.soulFreezeDurationMs === 'number' && parsed.soulFreezeDurationMs > 0
          ? parsed.soulFreezeDurationMs
          : SOUL_FREEZE_BASE_MS,
      soulEnergy:
        typeof parsed.soulEnergy === 'number' && Number.isFinite(parsed.soulEnergy)
          ? Math.max(0, Math.min(5000, parsed.soulEnergy))
          : base.soulEnergy,
      lastSparkWarning: Boolean(parsed.lastSparkWarning),
      deathCount: clampInt(parsed.deathCount, 0, 100000, 0),
      trueResetCount: clampInt(parsed.trueResetCount, 0, 1000, 0),
      lastDeathPenalty: parsed.lastDeathPenalty ?? null,
      unlockedBlueprintNodes: Array.from(
        new Set([
          ...STARTER_UNLOCKED_BLUEPRINT_NODES,
          ...(Array.isArray(parsed.unlockedBlueprintNodes) ? parsed.unlockedBlueprintNodes : []),
          ...(Array.isArray(parsed.unlockedMentalSkills)
            ? parsed.unlockedMentalSkills.map((id) => `root:${id}`)
            : []),
        ])
      ),
      savedBlueprints: Array.isArray(parsed.savedBlueprints) ? parsed.savedBlueprints : [],
      dismantledPowerIds: Array.isArray(parsed.dismantledPowerIds) ? (parsed.dismantledPowerIds as PowerId[]) : [],
      weaponInfusions:
        parsed.weaponInfusions && typeof parsed.weaponInfusions === 'object'
          ? { ...parsed.weaponInfusions }
          : {},
      weaponFusions:
        parsed.weaponFusions && typeof parsed.weaponFusions === 'object'
          ? { ...parsed.weaponFusions }
          : {},
      weaponSheathed: Boolean(parsed.weaponSheathed),
      bannedCities: Array.isArray(parsed.bannedCities)
        ? Array.from(new Set(parsed.bannedCities.filter((id) => typeof id === 'string')))
        : [],
      cityCrimeBounties:
        parsed.cityCrimeBounties && typeof parsed.cityCrimeBounties === 'object'
          ? { ...parsed.cityCrimeBounties }
          : {},
      localJsonImported: Boolean(parsed.localJsonImported),
      knownNpcIds: Array.isArray(parsed.knownNpcIds)
        ? Array.from(new Set(parsed.knownNpcIds.filter((id) => typeof id === 'string')))
        : [],
    };
  } catch {
    return createInitialProfile();
  }
}

function finalizeFreezeOnLoad(p: PlayerProfile): PlayerProfile {
  if (p.soulFreezeUntil && Date.now() >= p.soulFreezeUntil) {
    const cap = computeFourBarCapacity({
      stats: p.avatar.stats,
      bodyLevels: p.martialBodyLevels,
      unlockedMentalSkills: p.unlockedMentalSkills,
      mentalSkillLevels: p.mentalSkillLevels,
      soulArchetypeId: p.soulArchetypeId,
    }).maxSoul;
    return {
      ...p,
      soulFrozenAt: null,
      soulFreezeUntil: null,
      soulFreezeDurationMs: SOUL_FREEZE_BASE_MS,
      soulEnergy: cap,
    };
  }
  return p;
}

function readAccountSlotsIndex(): CharacterAccountSlotMeta[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item: Record<string, unknown>) => ({
      id: String(item.id || item.accountId || 'slot_1'),
      heroName: String(item.heroName || item.name || 'الرحّال'),
      level: Number(item.level || 1),
      soulArchetypeId: (item.soulArchetypeId as SoulArchetypeId) || 'soul_mortal',
      innateElement: (item.innateElement as MatrixElementId) || 'fire',
      hasCreatedHero: typeof item.hasCreatedHero === 'boolean' ? item.hasCreatedHero : true,
      soulFreezeUntil: typeof item.soulFreezeUntil === 'number' ? item.soulFreezeUntil : null,
      soulFreezeDurationMs:
        typeof item.soulFreezeDurationMs === 'number' ? item.soulFreezeDurationMs : undefined,
      lastPlayedAt: Number(item.lastPlayedAt || item.updatedAt || Date.now()),
    }));
  } catch {
    return [];
  }
}

function writeAccountSlotsIndex(list: CharacterAccountSlotMeta[]) {
  try {
    localStorage.setItem(ACCOUNTS_INDEX_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

function loadSlotProfile(slotId: string): PlayerProfile | null {
  try {
    const raw = localStorage.getItem(`${ACCOUNT_SLOT_PREFIX}${slotId}`);
    if (!raw) return null;
    const merged = mergeLoadedProfile(JSON.parse(raw) as Partial<PlayerProfile>);
    return finalizeFreezeOnLoad({ ...merged, accountId: slotId });
  } catch {
    return null;
  }
}

function saveSlotProfile(slotId: string, prof: PlayerProfile) {
  try {
    localStorage.setItem(`${ACCOUNT_SLOT_PREFIX}${slotId}`, JSON.stringify({ ...prof, accountId: slotId }));
  } catch {
    // ignore storage errors
  }
}

function loadInitialAccountState(): {
  activeAccountId: string;
  accountSlots: CharacterAccountSlotMeta[];
  profile: PlayerProfile;
} {
  try {
    const existingSlots = readAccountSlotsIndex();
    if (existingSlots.length > 0) {
      const savedActive = localStorage.getItem(ACTIVE_ACCOUNT_KEY) || existingSlots[0].id;
      const targetMeta = existingSlots.find((s) => s.id === savedActive) || existingSlots[0];
      const loaded = loadSlotProfile(targetMeta.id) || createInitialProfile(targetMeta.id);
      saveSlotProfile(targetMeta.id, loaded);
      const refreshedSlots = existingSlots.map((s) =>
        s.id === targetMeta.id ? buildSlotMeta(loaded, targetMeta.id) : s
      );
      writeAccountSlotsIndex(refreshedSlots);
      localStorage.setItem(ACTIVE_ACCOUNT_KEY, targetMeta.id);
      return {
        activeAccountId: targetMeta.id,
        accountSlots: refreshedSlots,
        profile: loaded,
      };
    }

    // Migrate legacy single-save STORAGE_KEY cleanly into Slot 1
    const legacyRaw = localStorage.getItem(STORAGE_KEY);
    const slot1Id = 'slot_1';
    const migrated = legacyRaw
      ? finalizeFreezeOnLoad({
          ...mergeLoadedProfile(JSON.parse(legacyRaw) as Partial<PlayerProfile>),
          accountId: slot1Id,
        })
      : createInitialProfile(slot1Id);
    const meta = buildSlotMeta(migrated, slot1Id);
    saveSlotProfile(slot1Id, migrated);
    writeAccountSlotsIndex([meta]);
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, slot1Id);
    return {
      activeAccountId: slot1Id,
      accountSlots: [meta],
      profile: migrated,
    };
  } catch {
    const fallback = createInitialProfile('slot_1');
    return {
      activeAccountId: 'slot_1',
      accountSlots: [buildSlotMeta(fallback, 'slot_1')],
      profile: fallback,
    };
  }
}

export interface ChestRewardOutcome {
  chestType: 'warrior' | 'mythic';
  gold: number;
  gems: number;
  xp: number;
  statPoints: number;
  headline: string;
}

export function usePlayerProgress() {
  const initialAccountBundleRef = useRef<ReturnType<typeof loadInitialAccountState> | null>(null);
  if (!initialAccountBundleRef.current) {
    initialAccountBundleRef.current = loadInitialAccountState();
  }
  const [activeAccountId, setActiveAccountId] = useState<string>(initialAccountBundleRef.current.activeAccountId);
  const [accountSlots, setAccountSlots] = useState<CharacterAccountSlotMeta[]>(initialAccountBundleRef.current.accountSlots);
  const [profile, setProfile] = useState<PlayerProfile>(initialAccountBundleRef.current.profile);
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const activeAccountIdRef = useRef(activeAccountId);
  activeAccountIdRef.current = activeAccountId;

  useEffect(() => {
    audioSynth.enabled = profile.soundEnabled;
    audioSynth.setVolumes(
      profile.displaySettings?.sfxVolume ?? 0.8,
      profile.displaySettings?.ambientVolume ?? 0.35
    );
    applyDocumentLanguage(profile.language || 'ar');
    const currentSlotId = profile.accountId || activeAccountId || 'slot_1';
    saveSlotProfile(currentSlotId, profile);
    const nextMeta = buildSlotMeta(profile, currentSlotId);
    setAccountSlots((prev) => {
      const exists = prev.some((s) => s.id === currentSlotId);
      const updated = exists
        ? prev.map((s) => (s.id === currentSlotId ? nextMeta : s))
        : [...prev, nextMeta];
      writeAccountSlotsIndex(updated);
      return updated;
    });
    try {
      localStorage.setItem(ACTIVE_ACCOUNT_KEY, currentSlotId);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile, activeAccountId]);

  // Real-time 27h Soul Exhaustion Freeze auto-release checker
  useEffect(() => {
    if (!profile.soulFreezeUntil) return;
    const checkUnlock = () => {
      const until = profileRef.current.soulFreezeUntil;
      if (until && Date.now() >= until) {
        setProfile((prev) => {
          if (!prev.soulFreezeUntil || Date.now() < prev.soulFreezeUntil) return prev;
          const cap = computeFourBarCapacity({
            stats: prev.avatar.stats,
            bodyLevels: prev.martialBodyLevels,
            unlockedMentalSkills: prev.unlockedMentalSkills,
            mentalSkillLevels: prev.mentalSkillLevels,
            soulArchetypeId: prev.soulArchetypeId,
          }).maxSoul;
          return {
            ...prev,
            soulFrozenAt: null,
            soulFreezeUntil: null,
            soulFreezeDurationMs: SOUL_FREEZE_BASE_MS,
            soulEnergy: cap,
          };
        });
      }
    };
    checkUnlock();
    const timer = window.setInterval(checkUnlock, 15_000);
    return () => window.clearInterval(timer);
  }, [profile.soulFreezeUntil]);

  const applyXpGain = (
    currentLevel: number,
    currentXp: number,
    unspent: number,
    xpGain: number
  ) => {
    let level = currentLevel;
    let xp = currentXp + xpGain;
    let points = unspent;
    let needed = xpForNextLevel(level);
    while (xp >= needed) {
      xp -= needed;
      level += 1;
      points += 3;
      needed = xpForNextLevel(level);
    }
    return { level, xp, unspentStatPoints: points };
  };

  const completeHeroCreation = useCallback(
    (
      draftAvatar: AvatarConfig,
      allocatedStats: AvatarStats,
      remainingPoints: number,
      starterPowerId?: PowerId
    ) => {
      audioSynth.playReward();
      setProfile((prev) => {
        const chosenPower = starterPowerId || draftAvatar.powerSlots[0];
        const baseSlots: PowerSlots = [...draftAvatar.powerSlots] as PowerSlots;
        const existingIdx = baseSlots.indexOf(chosenPower);
        if (existingIdx > 0) {
          const displaced = baseSlots[0];
          baseSlots[0] = chosenPower;
          baseSlots[existingIdx] = displaced;
        } else {
          baseSlots[0] = chosenPower;
        }
        const nextUnlockedPowers = prev.hasCreatedHero
          ? prev.unlockedPowers.includes(chosenPower)
            ? prev.unlockedPowers
            : [...prev.unlockedPowers, chosenPower]
          : [chosenPower];
        const chosenSoulId = prev.hasRolledSoul
          ? prev.soulArchetypeId
          : rollRandomSoulArchetype(allocatedStats.lck || 1).id;
        const autoRoll = !prev.hasRolledAffinity
          ? rollInnateAffinity(allocatedStats.lck || 1, undefined, undefined, chosenSoulId)
          : null;
        const nextForbidden = new Set<ForbiddenElementId>(prev.unlockedForbiddenElements);
        if (autoRoll?.isForbiddenBirth) {
          nextForbidden.add(autoRoll.innateElement as ForbiddenElementId);
        } else if (MATRIX_ELEMENTS[prev.innateElement]?.tier === 'forbidden') {
          nextForbidden.add(prev.innateElement as ForbiddenElementId);
        }
        if (autoRoll?.bonusForbiddenSpark) {
          nextForbidden.add(autoRoll.bonusForbiddenSpark);
        }
        const initialCap = computeFourBarCapacity({
          stats: allocatedStats,
          bodyLevels: prev.martialBodyLevels,
          unlockedMentalSkills: prev.unlockedMentalSkills,
          mentalSkillLevels: prev.mentalSkillLevels,
          soulArchetypeId: chosenSoulId,
        }).maxSoul;
        const anyStatAboveOne = Object.values(allocatedStats).some((v) => v > 1);
        return {
          ...prev,
          hasCreatedHero: true,
          isGuest: false,
          unspentStatPoints: Math.max(0, remainingPoints),
          lastSparkWarning: anyStatAboveOne ? false : prev.lastSparkWarning,
          soulArchetypeId: chosenSoulId,
          hasRolledSoul: true,
          soulEnergy: prev.hasCreatedHero ? prev.soulEnergy : initialCap,
          innateElement: autoRoll ? autoRoll.innateElement : prev.innateElement,
          innateElements: autoRoll ? [autoRoll.innateElement] : prev.innateElements || [prev.innateElement],
          weakElement: autoRoll ? autoRoll.weakElement : prev.weakElement,
          hasRolledAffinity: autoRoll ? true : prev.hasRolledAffinity,
          affinityRollCount: autoRoll ? (prev.affinityRollCount || 0) + 1 : prev.affinityRollCount,
          unlockedForbiddenElements: Array.from(nextForbidden),
          auraMasteryElement: autoRoll ? (prev.auraMasteryElement || autoRoll.innateElement) : prev.auraMasteryElement,
          unlockedWeapons: prev.unlockedWeapons.includes(draftAvatar.weaponId)
            ? prev.unlockedWeapons
            : [...prev.unlockedWeapons, draftAvatar.weaponId],
          weaponLevels: {
            ...prev.weaponLevels,
            [draftAvatar.weaponId]: prev.weaponLevels[draftAvatar.weaponId] || 1,
          },
          unlockedPowers: nextUnlockedPowers,
          powerLevels: {
            ...prev.powerLevels,
            [chosenPower]: prev.powerLevels[chosenPower] || 1,
          },
          avatar: {
            ...draftAvatar,
            powerSlots: baseSlots,
            powerId: baseSlots[0],
            secondaryPowerId: baseSlots[1],
            combatDecks: (prev.avatar.combatDecks || buildDefaultCombatDecks(baseSlots, prev.avatar.secondaryPowerSlots || baseSlots)).map((d, idx) =>
              idx === 0 ? { ...d, powerSlots: baseSlots } : d
            ),
            stats: { ...allocatedStats },
          },
        };
      });
    },
    []
  );

  const enterAsGuest = useCallback(() => {
    const guestStarterMap: Record<MatrixElementId, PowerId> = {
      fire: 'inferno_nova',
      ice: 'frost_vortex',
      water: 'holy_sanctuary',
      lightning: 'thunder_strike',
      earth: 'crystal_aegis',
      wind: 'shadow_blink',
      light: 'golden_seraph_judgment',
      darkness: 'dark_eclipse_slash',
      space: 'void_singularity',
      time: 'chrono_stasis_field',
      wood: 'living_thorn_dominion',
      metal: 'heavenly_blade_barrage',
    };
    audioSynth.playReward();
    setProfile((prev) => {
      const balancedStats: AvatarStats = {
        str: 2,
        def: 2,
        agi: 2,
        int: 2,
        spr: 2,
        vit: 2,
        dex: 2,
        lck: 2,
      };
      const chosenSoulId = prev.hasRolledSoul
        ? prev.soulArchetypeId
        : rollRandomSoulArchetype(balancedStats.lck).id;
      const autoRoll = !prev.hasRolledAffinity
        ? rollInnateAffinity(balancedStats.lck, undefined, undefined, chosenSoulId)
        : null;
      const innateEl = autoRoll ? autoRoll.innateElement : prev.innateElement;
      const weakEl = autoRoll ? autoRoll.weakElement : prev.weakElement;
      const starterPower: PowerId = guestStarterMap[innateEl] || 'inferno_nova';
      const baseSlots: PowerSlots = [starterPower, 'shadow_blink', 'crystal_aegis', 'holy_sanctuary'];
      const nextForbidden = new Set<ForbiddenElementId>(prev.unlockedForbiddenElements);
      if (autoRoll?.isForbiddenBirth) {
        nextForbidden.add(autoRoll.innateElement as ForbiddenElementId);
      } else if (MATRIX_ELEMENTS[innateEl]?.tier === 'forbidden') {
        nextForbidden.add(innateEl as ForbiddenElementId);
      }
      if (autoRoll?.bonusForbiddenSpark) {
        nextForbidden.add(autoRoll.bonusForbiddenSpark);
      }
      const initialCap = computeFourBarCapacity({
        stats: balancedStats,
        bodyLevels: prev.martialBodyLevels,
        unlockedMentalSkills: prev.unlockedMentalSkills,
        mentalSkillLevels: prev.mentalSkillLevels,
        soulArchetypeId: chosenSoulId,
      }).maxSoul;
      const isEnLang = prev.language === 'en';
      const guestName =
        prev.avatar.name && prev.avatar.name !== DEFAULT_AVATAR.name
          ? prev.avatar.name
          : isEnLang
            ? 'Guest Wanderer'
            : 'ضيف الرحّال';
      return {
        ...prev,
        isGuest: true,
        hasCreatedHero: true,
        hasSeenIntro: true,
        hasRolledSoul: true,
        hasRolledAffinity: true,
        soulArchetypeId: chosenSoulId,
        soulEnergy: initialCap,
        innateElement: innateEl,
        innateElements: [innateEl],
        weakElement: weakEl,
        affinityRollCount: autoRoll ? (prev.affinityRollCount || 0) + 1 : prev.affinityRollCount,
        unlockedForbiddenElements: Array.from(nextForbidden),
        auraMasteryElement: prev.auraMasteryElement || innateEl,
        unspentStatPoints: 0,
        lastSparkWarning: false,
        unlockedWeapons: prev.unlockedWeapons.includes(prev.avatar.weaponId)
          ? prev.unlockedWeapons
          : [...prev.unlockedWeapons, prev.avatar.weaponId],
        unlockedPowers: [starterPower],
        powerLevels: {
          ...prev.powerLevels,
          [starterPower]: prev.powerLevels[starterPower] || 1,
        },
        avatar: {
          ...prev.avatar,
          name: guestName,
          powerSlots: baseSlots,
          powerId: baseSlots[0],
          secondaryPowerId: baseSlots[1],
          combatDecks: (prev.avatar.combatDecks || buildDefaultCombatDecks(baseSlots, prev.avatar.secondaryPowerSlots || baseSlots)).map((d, idx) =>
            idx === 0 ? { ...d, powerSlots: baseSlots } : d
          ),
          stats: balancedStats,
        },
      };
    });
  }, []);

  const completeIntro = useCallback((_blessing?: StarterBlessing) => {
    audioSynth.playReward();
    setProfile((prev) => ({
      ...prev,
      hasSeenIntro: true,
    }));
  }, []);

  const updateAvatar = useCallback((nextAvatar: AvatarConfig, markForgeQuest = false) => {
    setProfile((prev) => ({
      ...prev,
      avatar: {
        ...nextAvatar,
        powerId: nextAvatar.powerSlots[0],
        secondaryPowerId: nextAvatar.powerSlots[1],
      },
      quests: markForgeQuest
        ? prev.quests.map((q) =>
            q.id === 'q_forge_avatar' ? { ...q, current: Math.max(q.current, 1) } : q
          )
        : prev.quests,
    }));
  }, []);

  const allocateStat = useCallback((stat: StatKey, delta: 1 | -1) => {
    setProfile((prev) => {
      if (delta === 1 && prev.unspentStatPoints <= 0) return prev;
      if (delta === -1 && prev.avatar.stats[stat] <= 1) return prev;
      const nextStats = {
        ...prev.avatar.stats,
        [stat]: prev.avatar.stats[stat] + delta,
      };
      const anyAboveOne = Object.values(nextStats).some((v) => v > 1);
      return {
        ...prev,
        unspentStatPoints: prev.unspentStatPoints - delta,
        lastSparkWarning: anyAboveOne ? false : prev.lastSparkWarning,
        avatar: {
          ...prev.avatar,
          stats: nextStats,
        },
      };
    });
  }, []);

  const respecStats = useCallback((): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const baseTotal = 8; // all 8 base stats start at 1
    const currentSum = Object.values(curr.avatar.stats).reduce((a, b) => a + b, 0);
    const refundPoints = Math.max(0, currentSum - baseTotal);
    if (refundPoints <= 0) {
      return {
        ok: false,
        message: isEn ? 'No allocated stat points available to reset.' : 'لا توجد نقاط سمات موزعة لإعادتها.',
      };
    }
    const fee = getStatRespecCost(curr.level, curr.avatar.stats);
    if (curr.gold < fee) {
      return {
        ok: false,
        message: isEn
          ? `You need ${fee} Gold as a stat respec fee.`
          : `تحتاج إلى ${fee} ذهب كرسوم لإعادة توزيع السمات.`,
      };
    }
    audioSynth.playReward();
    setProfile((prev) => {
      const liveFee = getStatRespecCost(prev.level, prev.avatar.stats);
      if (prev.gold < liveFee) return prev;
      const sum = Object.values(prev.avatar.stats).reduce((a, b) => a + b, 0);
      const resetBack = Math.max(0, sum - 8);
      if (resetBack <= 0) return prev;
      return {
        ...prev,
        gold: prev.gold - liveFee,
        unspentStatPoints: prev.unspentStatPoints + resetBack,
        avatar: {
          ...prev.avatar,
          stats: { str: 1, agi: 1, vit: 1, int: 1, def: 1, dex: 1, spr: 1, lck: 1 },
        },
      };
    });
    return {
      ok: true,
      message: isEn
        ? `Reset ${refundPoints} stat points for ${fee} Gold!`
        : `تمت إعادة توزيع ${refundPoints} نقطة سمات مقابل ${fee} ذهب!`,
    };
  }, []);

  const unlockOrEquipWeapon = useCallback(
    (weaponId: WeaponId, autoEquip = false): { ok: boolean; message: string } => {
      const def = WEAPONS[weaponId];
      const curr = profileRef.current;
      const lang = curr.language || 'ar';
      const isEn = lang === 'en';
      const wName = trEntity(lang, weaponId, def.name);
      if (curr.unlockedWeapons.includes(weaponId)) {
        setProfile((prev) => ({ ...prev, avatar: { ...prev.avatar, weaponId } }));
        return { ok: true, message: isEn ? `Equipped ${wName}` : `تم تجهيز ${wName}` };
      }
      if (curr.gold < def.costGold || curr.gems < def.costGems) {
        return {
          ok: false,
          message: isEn ? 'Not enough Gold or Gems.' : 'رصيد الذهب أو الجواهر غير كافٍ.',
        };
      }
      audioSynth.playReward();
      setProfile((prev) => {
        if (prev.unlockedWeapons.includes(weaponId)) return prev;
        if (prev.gold < def.costGold || prev.gems < def.costGems) return prev;
        return {
          ...prev,
          gold: prev.gold - def.costGold,
          gems: prev.gems - def.costGems,
          unlockedWeapons: [...prev.unlockedWeapons, weaponId],
          avatar: autoEquip ? { ...prev.avatar, weaponId } : prev.avatar,
        };
      });
      return {
        ok: true,
        message: autoEquip
          ? isEn
            ? `Purchased and equipped ${wName}`
            : `تم شراء وتجهيز ${wName}`
          : isEn
            ? `Purchased ${wName} (stored in armory without unequipping current weapon)`
            : `تم شراء ${wName} وإضافته لترسانتك بدون تبديل سلاحك الحالي`,
      };
    },
    []
  );

  const upgradeWeapon = useCallback((weaponId: WeaponId, useStone = false): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const currentLv = curr.weaponLevels[weaponId] || 1;
    if (currentLv >= 5) {
      return {
        ok: false,
        message: isEn ? 'Weapon reached max level (Lv 5).' : 'وصل السلاح للحد الأقصى (المستوى 5).',
      };
    }
    const costGold = getWeaponUpgradeCostGold(currentLv);
    if (useStone) {
      if (curr.sharpeningStones <= 0) {
        return {
          ok: false,
          message: isEn ? 'You do not have any Blade Reforge Stones.' : 'لا تملك أحجار صقل النصل حالياً.',
        };
      }
    } else if (curr.gold < costGold) {
      return {
        ok: false,
        message: isEn ? `You need ${costGold} Gold to upgrade.` : `تحتاج إلى ${costGold} ذهب للترقية.`,
      };
    }
    audioSynth.playReward();
    const nextLv = currentLv + 1;
    setProfile((prev) => {
      const liveLv = prev.weaponLevels[weaponId] || 1;
      if (liveLv >= 5) return prev;
      const liveCost = getWeaponUpgradeCostGold(liveLv);
      if (useStone ? prev.sharpeningStones <= 0 : prev.gold < liveCost) return prev;
      return {
        ...prev,
        gold: useStone ? prev.gold : prev.gold - liveCost,
        sharpeningStones: useStone ? Math.max(0, prev.sharpeningStones - 1) : prev.sharpeningStones,
        weaponLevels: { ...prev.weaponLevels, [weaponId]: liveLv + 1 },
        quests: prev.quests.map((q) =>
          q.id === 'q_upgrade_weapon' ? { ...q, current: Math.max(q.current, 1) } : q
        ),
      };
    });
    return {
      ok: true,
      message: useStone
        ? isEn
          ? `Upgraded weapon to Lv ${nextLv} using a Reforge Stone!`
          : `تمت ترقية السلاح إلى المستوى ${nextLv} بحجر الصقل!`
        : isEn
          ? `Weapon upgraded to Lv ${nextLv}`
          : `تمت ترقية السلاح إلى المستوى ${nextLv}`,
    };
  }, []);

  const unlockOrEquipPower = useCallback(
    (
      powerId: PowerId,
      slotIndex: 0 | 1 | 2 | 3 = 0,
      deckIndex?: 0 | 1 | number | string
    ): { ok: boolean; message: string } => {
      const curr = profileRef.current;
      const lang = curr.language || 'ar';
      const isEn = lang === 'en';
      const existingDecks =
        curr.avatar.combatDecks && curr.avatar.combatDecks.length > 0
          ? curr.avatar.combatDecks
          : [
              {
                id: 'deck_1',
                name: isEn ? 'Deck 1' : 'طقم 1',
                powerSlots: curr.avatar.powerSlots,
              },
              {
                id: 'deck_2',
                name: isEn ? 'Deck 2' : 'طقم 2',
                powerSlots: curr.avatar.secondaryPowerSlots || curr.avatar.powerSlots,
              },
            ];
      let targetIdx =
        typeof deckIndex === 'string'
          ? existingDecks.findIndex((d) => d.id === deckIndex)
          : typeof deckIndex === 'number'
            ? deckIndex
            : existingDecks.findIndex(
                (d) => d.id === (curr.avatar.activeCombatDeckId || '')
              );
      if (targetIdx < 0) {
        targetIdx = curr.avatar.activeDeckIndex === 1 ? 1 : 0;
      }
      targetIdx = Math.max(0, Math.min(existingDecks.length - 1, targetIdx));
      const targetDeckObj = existingDecks[targetIdx] || existingDecks[0];
      const def = resolvePowerDef(powerId, curr.customSkills);
      const pName = trEntity(lang, powerId, def.name);
      const slotKeys = ['[Q]', '[R]', '[Z]', '[X]'] as const;
      const deckTag = targetDeckObj?.name || (isEn ? `Deck ${targetIdx + 1}` : `طقم ${targetIdx + 1}`);
      const slotTag = isEn
        ? `Slot ${slotIndex + 1} ${slotKeys[slotIndex]} (${deckTag})`
        : `الخانة ${slotIndex + 1} ${slotKeys[slotIndex]} (${deckTag})`;

      if (slotIndex >= curr.unlockedSkillSlots) {
        return {
          ok: false,
          message: isEn
            ? `${slotTag} is locked! Unlock the extra slot first to expand active skills.`
            : `${slotTag} مقفلة حالياً! اشترِ الخانة الإضافية أولاً لترفع عدد مهاراتك النشطة.`,
        };
      }

      const alreadyUnlocked = curr.unlockedPowers.includes(powerId);
      if (!alreadyUnlocked) {
        const req = checkPowerRequirements(def, curr.avatar.stats, curr.level, lang);
        if (!req.met) {
          return {
            ok: false,
            message: isEn
              ? `Unmet stat/level requirements: ${req.missingLabels.join(' · ')}`
              : `متطلبات السمات/المستوى غير مكتملة: ${req.missingLabels.join(' · ')}`,
          };
        }
      }

      const buildNextSlots = (slots: PowerSlots): PowerSlots => {
        const next = [...slots] as PowerSlots;
        next[slotIndex] = powerId;
        return next;
      };

      const applyDeckUpdate = (prev: PlayerProfile) => {
        const decksNow =
          prev.avatar.combatDecks && prev.avatar.combatDecks.length > 0
            ? prev.avatar.combatDecks.map((d) => ({
                ...d,
                powerSlots: [...d.powerSlots] as PowerSlots,
              }))
            : [
                {
                  id: 'deck_1',
                  name: isEn ? 'Deck 1' : 'طقم 1',
                  powerSlots: [...prev.avatar.powerSlots] as PowerSlots,
                },
                {
                  id: 'deck_2',
                  name: isEn ? 'Deck 2' : 'طقم 2',
                  powerSlots: [
                    ...(prev.avatar.secondaryPowerSlots || prev.avatar.powerSlots),
                  ] as PowerSlots,
                },
              ];
        const resolveIdx =
          typeof deckIndex === 'string'
            ? decksNow.findIndex((d) => d.id === deckIndex)
            : typeof deckIndex === 'number'
              ? deckIndex
              : decksNow.findIndex(
                  (d) => d.id === (prev.avatar.activeCombatDeckId || '')
                );
        const safeIdx = Math.max(
          0,
          Math.min(decksNow.length - 1, resolveIdx < 0 ? (prev.avatar.activeDeckIndex === 1 ? 1 : 0) : resolveIdx)
        );
        decksNow[safeIdx] = {
          ...decksNow[safeIdx],
          powerSlots: buildNextSlots(decksNow[safeIdx].powerSlots),
        };
        const nextDeck0 = decksNow[0]?.powerSlots || prev.avatar.powerSlots;
        const nextDeck1 = decksNow[1]?.powerSlots || prev.avatar.secondaryPowerSlots || nextDeck0;
        return {
          ...prev.avatar,
          combatDecks: decksNow,
          powerSlots: nextDeck0,
          secondaryPowerSlots: nextDeck1,
          powerId: nextDeck0[0],
          secondaryPowerId: nextDeck0[1],
        };
      };

      if (curr.unlockedPowers.includes(powerId)) {
        setProfile((prev) => ({
          ...prev,
          avatar: applyDeckUpdate(prev),
        }));
        return {
          ok: true,
          message: isEn ? `Equipped ${pName} in ${slotTag}` : `تم تعيين ${pName} في ${slotTag}`,
        };
      }
      if (def.isFusion) {
        return {
          ok: false,
          message: isEn
            ? 'This is a Fusion Skill — unlock it in the Skill Fusion Lab!'
            : 'هذه مهارة مدمجة — افتحها من مختبر دمج المهارات!',
        };
      }
      if (curr.gold < def.costGold || curr.gems < def.costGems) {
        return {
          ok: false,
          message: isEn ? 'Not enough Gold or Gems.' : 'رصيد الذهب أو الجواهر غير كافٍ.',
        };
      }
      audioSynth.playReward();
      setProfile((prev) => ({
        ...prev,
        gold: prev.gold - def.costGold,
        gems: prev.gems - def.costGems,
        unlockedPowers: prev.unlockedPowers.includes(powerId)
          ? prev.unlockedPowers
          : [...prev.unlockedPowers, powerId],
        powerLevels: {
          ...prev.powerLevels,
          [powerId]: prev.powerLevels[powerId] || 1,
        },
        avatar: applyDeckUpdate(prev),
      }));
      return {
        ok: true,
        message: isEn
          ? `Unlocked and equipped ${pName} in ${slotTag}`
          : `تم فتح وتجهيز ${pName} في ${slotTag}`,
      };
    },
    []
  );

  const swapCombatSkillSlot = useCallback(
    (slotIndex: 0 | 1 | 2 | 3, powerId: PowerId, deckIndexOrId?: 0 | 1 | number | string): boolean => {
      const curr = profileRef.current;
      if (slotIndex >= curr.unlockedSkillSlots || !curr.unlockedPowers.includes(powerId)) return false;
      setProfile((prev) => {
        const decks = (
          prev.avatar.combatDecks && prev.avatar.combatDecks.length > 0
            ? prev.avatar.combatDecks
            : buildDefaultCombatDecks(prev.avatar.powerSlots, prev.avatar.secondaryPowerSlots || prev.avatar.powerSlots)
        ).map((d) => ({ ...d, powerSlots: [...d.powerSlots] as PowerSlots }));
        let idx =
          typeof deckIndexOrId === 'string'
            ? decks.findIndex((d) => d.id === deckIndexOrId)
            : typeof deckIndexOrId === 'number'
              ? deckIndexOrId
              : decks.findIndex((d) => d.id === prev.avatar.activeCombatDeckId);
        if (idx < 0 || idx >= decks.length) {
          idx = prev.avatar.activeDeckIndex === 1 && decks.length > 1 ? 1 : 0;
        }
        decks[idx].powerSlots[slotIndex] = powerId;
        const deck0 = decks[0].powerSlots;
        const deck1 = decks[1]?.powerSlots || prev.avatar.secondaryPowerSlots || deck0;
        return {
          ...prev,
          avatar: {
            ...prev.avatar,
            combatDecks: decks,
            powerSlots: deck0,
            secondaryPowerSlots: deck1,
            powerId: deck0[0],
            secondaryPowerId: deck0[1],
          },
        };
      });
      return true;
    },
    []
  );

  const selectCombatDeck = useCallback((deckIdOrIdx: string | number) => {
    setProfile((prev) => {
      const decks =
        prev.avatar.combatDecks && prev.avatar.combatDecks.length > 0
          ? prev.avatar.combatDecks
          : buildDefaultCombatDecks(prev.avatar.powerSlots, prev.avatar.secondaryPowerSlots || prev.avatar.powerSlots);
      let idx =
        typeof deckIdOrIdx === 'string'
          ? decks.findIndex((d) => d.id === deckIdOrIdx)
          : Math.max(0, Math.min(decks.length - 1, deckIdOrIdx));
      if (idx < 0) idx = 0;
      const chosen = decks[idx];
      return {
        ...prev,
        avatar: {
          ...prev.avatar,
          combatDecks: decks,
          activeCombatDeckId: chosen.id,
          activeDeckIndex: idx === 1 ? 1 : 0,
        },
      };
    });
  }, []);

  const createCombatDeck = useCallback((customName?: string): { ok: boolean; deckId?: string; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const decks =
      curr.avatar.combatDecks && curr.avatar.combatDecks.length > 0
        ? curr.avatar.combatDecks
        : buildDefaultCombatDecks(curr.avatar.powerSlots, curr.avatar.secondaryPowerSlots || curr.avatar.powerSlots);
    if (decks.length >= 6) {
      return {
        ok: false,
        message: isEn ? 'Maximum of 6 combat decks reached.' : 'بلغت الحد الأقصى (6 أطقم قتال).',
      };
    }
    const newId = `deck_${Date.now().toString(36)}`;
    const activeDeck = decks.find((d) => d.id === curr.avatar.activeCombatDeckId) || decks[0];
    const newDeck: CombatDeckSlot = {
      id: newId,
      name: (customName || '').trim() || (isEn ? `Deck ${decks.length + 1}` : `طقم ${decks.length + 1}`),
      powerSlots: [...activeDeck.powerSlots] as PowerSlots,
      stanceId: activeDeck.stanceId || curr.equippedMartialSlotIds[0],
      auraElement: activeDeck.auraElement ?? null,
    };
    audioSynth.playReward();
    setProfile((prev) => {
      const curDecks =
        prev.avatar.combatDecks && prev.avatar.combatDecks.length > 0
          ? prev.avatar.combatDecks
          : buildDefaultCombatDecks(prev.avatar.powerSlots, prev.avatar.secondaryPowerSlots || prev.avatar.powerSlots);
      if (curDecks.length >= 6) return prev;
      return {
        ...prev,
        avatar: {
          ...prev.avatar,
          combatDecks: [...curDecks, newDeck],
          activeCombatDeckId: newId,
        },
      };
    });
    return {
      ok: true,
      deckId: newId,
      message: isEn ? `Created & equipped "${newDeck.name}"!` : `تم إنشاء وتفعيل «${newDeck.name}»!`,
    };
  }, []);

  const renameCombatDeck = useCallback((deckId: string, name: string) => {
    const trimmed = name.trim().slice(0, 26);
    if (!trimmed) return;
    setProfile((prev) => ({
      ...prev,
      avatar: {
        ...prev.avatar,
        combatDecks: (prev.avatar.combatDecks || []).map((d) => (d.id === deckId ? { ...d, name: trimmed } : d)),
      },
    }));
  }, []);

  const deleteCombatDeck = useCallback((deckId: string): boolean => {
    const curr = profileRef.current;
    const decks = curr.avatar.combatDecks || [];
    if (decks.length <= 2) return false;
    const nextDecks = decks.filter((d) => d.id !== deckId);
    const nextActiveId =
      curr.avatar.activeCombatDeckId === deckId ? nextDecks[0].id : curr.avatar.activeCombatDeckId || nextDecks[0].id;
    setProfile((prev) => ({
      ...prev,
      avatar: {
        ...prev.avatar,
        combatDecks: nextDecks,
        activeCombatDeckId: nextActiveId,
      },
    }));
    return true;
  }, []);

  const setCombatDeckStance = useCallback((deckId: string, stanceId: string) => {
    setProfile((prev) => ({
      ...prev,
      avatar: {
        ...prev.avatar,
        combatDecks: (prev.avatar.combatDecks || []).map((d) => (d.id === deckId ? { ...d, stanceId } : d)),
      },
    }));
  }, []);

  const setActiveSkillDeck = useCallback(
    (deckIndex: 0 | 1) => {
      const decks = profileRef.current.avatar.combatDecks || [];
      selectCombatDeck(decks[deckIndex]?.id || deckIndex);
    },
    [selectCombatDeck]
  );

  const toggleActiveSkillDeck = useCallback((): 0 | 1 => {
    const curr = profileRef.current;
    const decks = curr.avatar.combatDecks || [];
    if (decks.length > 0) {
      const curIdx = Math.max(0, decks.findIndex((d) => d.id === curr.avatar.activeCombatDeckId));
      const nextIdx = (curIdx + 1) % decks.length;
      selectCombatDeck(decks[nextIdx].id);
      return nextIdx === 1 ? 1 : 0;
    }
    const next: 0 | 1 = curr.avatar.activeDeckIndex === 1 ? 0 : 1;
    setProfile((prev) => ({
      ...prev,
      avatar: {
        ...prev.avatar,
        activeDeckIndex: next,
      },
    }));
    return next;
  }, [selectCombatDeck]);

  const unlockNextSkillSlot = useCallback(
    (payWith: 'gold_marks' | 'gems'): { ok: boolean; message: string } => {
      const curr = profileRef.current;
      const lang = curr.language || 'ar';
      const isEn = lang === 'en';
      if (curr.unlockedSkillSlots >= 4) {
        return {
          ok: false,
          message: isEn ? 'All 4 active skill slots are already unlocked!' : 'جميع خانات المهارات الأربع مفتوحة بالفعل!',
        };
      }
      const nextSlot = (curr.unlockedSkillSlots + 1) as 2 | 3 | 4;
      const cost = SKILL_SLOT_UNLOCK_COSTS[nextSlot];
      const slotLabel = trEntity(lang, `skill_slot_${nextSlot}`, cost.label);
      if (payWith === 'gold_marks') {
        if (curr.gold < cost.gold || curr.guildMarks < cost.guildMarks) {
          return {
            ok: false,
            message: isEn
              ? `You need ${cost.gold} Gold and ${cost.guildMarks} Guild Marks to unlock ${slotLabel}.`
              : `تحتاج إلى ${cost.gold} ذهب و ${cost.guildMarks} وسام نقابة لفتح ${slotLabel}.`,
          };
        }
        audioSynth.playReward();
        setProfile((prev) => {
          if (prev.unlockedSkillSlots >= nextSlot) return prev;
          return {
            ...prev,
            gold: prev.gold - cost.gold,
            guildMarks: prev.guildMarks - cost.guildMarks,
            unlockedSkillSlots: nextSlot,
          };
        });
        return {
          ok: true,
          message: isEn ? `Congratulations! Unlocked ${slotLabel}!` : `تهانينا! تم فتح ${slotLabel} بنجاح!`,
        };
      } else {
        if (curr.gems < cost.gems) {
          return {
            ok: false,
            message: isEn
              ? `You need ${cost.gems} Gems to unlock ${slotLabel}.`
              : `تحتاج إلى ${cost.gems} جوهرة لفتح ${slotLabel}.`,
          };
        }
        audioSynth.playReward();
        setProfile((prev) => {
          if (prev.unlockedSkillSlots >= nextSlot) return prev;
          return {
            ...prev,
            gems: prev.gems - cost.gems,
            unlockedSkillSlots: nextSlot,
          };
        });
        return {
          ok: true,
          message: isEn ? `Congratulations! Unlocked ${slotLabel} with Gems!` : `تهانينا! تم فتح ${slotLabel} بالجواهر!`,
        };
      }
    },
    []
  );

  const upgradePower = useCallback((powerId: PowerId): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const lang = curr.language || 'ar';
    const isEn = lang === 'en';
    const def = resolvePowerDef(powerId, curr.customSkills);
    const pName = trEntity(lang, powerId, def.name);
    if (!curr.unlockedPowers.includes(powerId)) {
      return {
        ok: false,
        message: isEn ? 'Unlock the skill first before upgrading it.' : 'افتح المهارة أولاً قبل تطوير مستواها.',
      };
    }
    const currentLv = curr.powerLevels[powerId] || 1;
    if (currentLv >= 5) {
      return {
        ok: false,
        message: isEn ? 'Skill reached max level (Lv 5).' : 'وصلت المهارة للحد الأقصى (المستوى 5).',
      };
    }
    const costGold = currentLv * (def.isFusion ? 320 : 220);
    const costMarks = currentLv * (def.isFusion ? 8 : 5);
    if (curr.gold < costGold || curr.guildMarks < costMarks) {
      return {
        ok: false,
        message: isEn
          ? `You need ${costGold} Gold and ${costMarks} Guild Marks to upgrade.`
          : `تحتاج إلى ${costGold} ذهب و ${costMarks} وسام نقابة للتطوير.`,
      };
    }
    audioSynth.playReward();
    const nextLv = currentLv + 1;
    setProfile((prev) => ({
      ...prev,
      gold: prev.gold - costGold,
      guildMarks: prev.guildMarks - costMarks,
      powerLevels: {
        ...prev.powerLevels,
        [powerId]: nextLv,
      },
    }));
    return {
      ok: true,
      message: isEn ? `Upgraded ${pName} to Lv ${nextLv}!` : `تم تطوير ${pName} إلى المستوى ${nextLv}!`,
    };
  }, []);

  const unlockOrEquipRune = useCallback(
    (powerId: PowerId, runeId: SkillRuneId): { ok: boolean; message: string } => {
      const curr = profileRef.current;
      const lang = curr.language || 'ar';
      const isEn = lang === 'en';
      const rune = SKILL_RUNES[runeId];
      if (!rune) return { ok: false, message: isEn ? 'Rune not found.' : 'الرونة غير موجودة.' };
      const rName = trEntity(lang, runeId, rune.name);
      if (!curr.unlockedPowers.includes(powerId)) {
        return {
          ok: false,
          message: isEn ? 'Unlock the skill first before equipping runes.' : 'افتح المهارة أولاً قبل تركيب الرونات عليها.',
        };
      }
      if (curr.unlockedRunes.includes(runeId)) {
        setProfile((prev) => ({
          ...prev,
          equippedRunes: { ...prev.equippedRunes, [powerId]: runeId },
        }));
        return {
          ok: true,
          message: isEn ? `Equipped "${rName}" onto skill.` : `تم تركيب «${rName}» على المهارة.`,
        };
      }
      if (curr.gold < rune.costGold || curr.guildMarks < rune.costMarks) {
        return {
          ok: false,
          message: isEn
            ? `You need ${rune.costGold} Gold and ${rune.costMarks} Guild Marks to unlock ${rName}.`
            : `تحتاج إلى ${rune.costGold} ذهب و ${rune.costMarks} وسام نقابة لفتح ${rName}.`,
        };
      }
      audioSynth.playReward();
      setProfile((prev) => ({
        ...prev,
        gold: prev.gold - rune.costGold,
        guildMarks: prev.guildMarks - rune.costMarks,
        unlockedRunes: prev.unlockedRunes.includes(runeId) ? prev.unlockedRunes : [...prev.unlockedRunes, runeId],
        equippedRunes: { ...prev.equippedRunes, [powerId]: runeId },
      }));
      return {
        ok: true,
        message: isEn ? `Unlocked and equipped "${rName}"!` : `تم فتح وتركيب «${rName}»!`,
      };
    },
    []
  );

  const unlockNetworkNode = useCallback((nodeId: string): { ok: boolean; message: string } => {
    const node = SKILL_NETWORK_NODES.find((n) => n.id === nodeId);
    const curr = profileRef.current;
    const lang = curr.language || 'ar';
    const isEn = lang === 'en';
    if (!node) return { ok: false, message: isEn ? 'Node not found.' : 'العقدة غير موجودة.' };
    const nTitle = trNode(lang, node.id, 'title', node.title);
    const nBonus = trNode(lang, node.id, 'bonusLabel', node.bonusLabel);
    if (curr.unlockedNetworkNodes.includes(nodeId)) {
      return { ok: false, message: isEn ? 'This node is already activated.' : 'هذه العقدة مفعّلة بالفعل.' };
    }
    if (node.requires && !curr.unlockedNetworkNodes.includes(node.requires)) {
      const reqNode = SKILL_NETWORK_NODES.find((n) => n.id === node.requires);
      const reqTitle = reqNode ? trNode(lang, reqNode.id, 'title', reqNode.title) : isEn ? 'the previous node' : 'العقدة السابقة';
      return {
        ok: false,
        message: isEn ? `Unlock "${reqTitle}" first.` : `يجب فتح «${reqTitle}» أولاً.`,
      };
    }
    if (curr.gold < node.costGold || curr.guildMarks < node.costMarks) {
      return {
        ok: false,
        message: isEn
          ? `You need ${node.costGold} Gold and ${node.costMarks} Guild Marks.`
          : `تحتاج إلى ${node.costGold} ذهب و ${node.costMarks} وسام نقابة.`,
      };
    }
    audioSynth.playReward();
    setProfile((prev) => {
      if (prev.unlockedNetworkNodes.includes(nodeId)) return prev;
      return {
        ...prev,
        gold: prev.gold - node.costGold,
        guildMarks: prev.guildMarks - node.costMarks,
        unlockedNetworkNodes: [...prev.unlockedNetworkNodes, nodeId],
      };
    });
    return {
      ok: true,
      message: isEn ? `Activated node "${nTitle}" (${nBonus})!` : `تم تفعيل عقدة «${nTitle}» (${nBonus})!`,
    };
  }, []);

  const respecNetworkNodes = useCallback((): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const extras = curr.unlockedNetworkNodes.filter((id) => id !== 'node_core_awakening');
    if (extras.length === 0) {
      return {
        ok: false,
        message: isEn ? 'No extra constellation nodes to reset.' : 'لا توجد عقد إضافية لإعادة ضبطها.',
      };
    }
    const fee = getNetworkRespecCost(curr.unlockedNetworkNodes);
    if (curr.gold < fee) {
      return {
        ok: false,
        message: isEn
          ? `You need ${fee} Gold as a network reset fee.`
          : `تحتاج إلى ${fee} ذهب كرسوم لإعادة ضبط شبكة المهارات.`,
      };
    }
    let refundGold = 0;
    let refundMarks = 0;
    for (const id of extras) {
      const node = SKILL_NETWORK_NODES.find((n) => n.id === id);
      if (node) {
        refundGold += node.costGold;
        refundMarks += node.costMarks;
      }
    }
    const netGold = refundGold - fee;
    audioSynth.playReward();
    setProfile((prev) => ({
      ...prev,
      gold: Math.max(0, prev.gold + netGold),
      guildMarks: prev.guildMarks + refundMarks,
      unlockedNetworkNodes: ['node_core_awakening'],
    }));
    return {
      ok: true,
      message: isEn
        ? `Reset constellation for ${fee} Gold fee and refunded ${refundGold} Gold & +${refundMarks} Marks!`
        : `تمت إعادة ضبط الشبكة مقابل رسوم ${fee} ذهب واسترداد ${refundGold} ذهب و +${refundMarks} وسام!`,
    };
  }, []);

  const fusePowers = useCallback((fusionId: PowerId): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const lang = curr.language || 'ar';
    const isEn = lang === 'en';
    const def = resolvePowerDef(fusionId, curr.customSkills);
    if (!def || !def.isFusion || !def.fusionPair) {
      return { ok: false, message: isEn ? 'Invalid fusion recipe.' : 'وصفة دمج غير صالحة.' };
    }
    const fName = trEntity(lang, fusionId, def.name);
    if (curr.unlockedPowers.includes(fusionId)) {
      return {
        ok: false,
        message: isEn
          ? 'This fusion skill is already unlocked! Equip it in any active slot.'
          : 'هذه المهارة المدمجة مفتوحة بالفعل! عيّنها في أي خانة نشطة.',
      };
    }
    const req = checkPowerRequirements(def, curr.avatar.stats, curr.level, lang);
    if (!req.met) {
      return {
        ok: false,
        message: isEn
          ? `Unmet stat/level requirements for this fusion: ${req.missingLabels.join(' · ')}`
          : `متطلبات السمات/المستوى غير مكتملة لهذه المهارة المدمجة: ${req.missingLabels.join(' · ')}`,
      };
    }
    const [pA, pB] = def.fusionPair;
    const nameA = trEntity(lang, pA, resolvePowerDef(pA, curr.customSkills).name);
    const nameB = trEntity(lang, pB, resolvePowerDef(pB, curr.customSkills).name);
    if (!curr.unlockedPowers.includes(pA) || !curr.unlockedPowers.includes(pB)) {
      return {
        ok: false,
        message: isEn
          ? `You must unlock both "${nameA}" and "${nameB}" first.`
          : `يجب امتلاك كل من «${nameA}» و«${nameB}» أولاً.`,
      };
    }
    const lvA = curr.powerLevels[pA] || 1;
    const lvB = curr.powerLevels[pB] || 1;
    if (lvA < 2 || lvB < 2) {
      return {
        ok: false,
        message: isEn
          ? `Upgrade "${nameA}" and "${nameB}" to at least Lv 2 to fuse!`
          : `يجب ترقية «${nameA}» و«${nameB}» إلى المستوى 2 على الأقل للدمج!`,
      };
    }
    const goldCost = def.fusionCostGold || 700;
    const marksCost = def.fusionCostMarks || 16;
    if (curr.gold < goldCost || curr.guildMarks < marksCost) {
      return {
        ok: false,
        message: isEn
          ? `You need ${goldCost} Gold and ${marksCost} Guild Marks to fuse.`
          : `تحتاج إلى ${goldCost} ذهب و ${marksCost} وسام نقابة لإتمام الدمج.`,
      };
    }
    audioSynth.playReward();
    setProfile((prev) => {
      if (prev.unlockedPowers.includes(fusionId)) return prev;
      const nextSlots = [...prev.avatar.powerSlots] as PowerSlots;
      nextSlots[0] = fusionId;
      return {
        ...prev,
        gold: prev.gold - goldCost,
        guildMarks: prev.guildMarks - marksCost,
        unlockedPowers: [...prev.unlockedPowers, fusionId],
        powerLevels: {
          ...prev.powerLevels,
          [fusionId]: 1,
        },
        avatar: {
          ...prev.avatar,
          powerSlots: nextSlots,
          powerId: nextSlots[0],
        },
      };
    });
    return {
      ok: true,
      message: isEn
        ? `Fusion successful! Unlocked "${fName}" and equipped to [Q]!`
        : `اندماج ناجح! فُتحت مهارة «${fName}» وجهّزت في [Q]!`,
    };
  }, []);

  const synthesizeDynamicSkill = useCallback(
    (skillAId: PowerId, skillBId: PowerId, customName: string): { ok: boolean; message: string; createdSkill?: CustomSkillDef } => {
      const curr = profileRef.current;
      const isEn = curr.language === 'en';
      if (skillAId === skillBId) {
        return {
          ok: false,
          message: isEn ? 'Select two different skills to synthesize.' : 'اختر مهارتين مختلفتين لإجراء الدمج الشبكي.',
        };
      }
      if (!curr.unlockedPowers.includes(skillAId) || !curr.unlockedPowers.includes(skillBId)) {
        return {
          ok: false,
          message: isEn ? 'Unlock both base skills before synthesizing them.' : 'يجب فتح كلتا المهارتين قبل دمجهما.',
        };
      }
      const defA = resolvePowerDef(skillAId, curr.customSkills);
      const defB = resolvePowerDef(skillBId, curr.customSkills);

      // Check if a classic fusion recipe matches this exact pair
      const classicMatch = Object.values(POWERS).find(
        (p) =>
          p.isFusion &&
          p.fusionPair &&
          ((p.fusionPair[0] === skillAId && p.fusionPair[1] === skillBId) ||
            (p.fusionPair[1] === skillAId && p.fusionPair[0] === skillBId))
      );
      if (classicMatch && !curr.unlockedPowers.includes(classicMatch.id)) {
        const res = fusePowers(classicMatch.id);
        return res;
      }

      const goldCost = 520;
      const marksCost = 12;
      if (curr.gold < goldCost || curr.guildMarks < marksCost) {
        return {
          ok: false,
          message: isEn
            ? `You need ${goldCost} Gold and ${marksCost} Guild Marks to forge a new skill.`
            : `تحتاج إلى ${goldCost} ذهب و ${marksCost} وسام نقابة لابتكار مهارة جديدة.`,
        };
      }
      if (curr.customSkills.length >= 12) {
        return {
          ok: false,
          message: isEn ? 'Reached custom skill limit (12 skills).' : 'وصلت للحد الأقصى للمهارات المبتكرة (12 مهارة).',
        };
      }

      const forged = synthesizeCustomSkill(defA, defB, customName);
      audioSynth.playAchievementUnlock();
      setProfile((prev) => {
        const nextSlots = [...prev.avatar.powerSlots] as PowerSlots;
        nextSlots[0] = forged.id;
        return {
          ...prev,
          gold: prev.gold - goldCost,
          guildMarks: prev.guildMarks - marksCost,
          customSkills: [forged, ...prev.customSkills],
          unlockedPowers: [...prev.unlockedPowers, forged.id],
          powerLevels: { ...prev.powerLevels, [forged.id]: 1 },
          avatar: {
            ...prev.avatar,
            powerSlots: nextSlots,
            powerId: nextSlots[0],
          },
        };
      });
      return {
        ok: true,
        message: isEn
          ? `Forged and equipped custom skill "${forged.name}" to [Q]!`
          : `تم ابتكار وتجهيز مهارة «${forged.name}» بنجاح في [Q]!`,
        createdSkill: forged,
      };
    },
    [fusePowers]
  );

  const renameCustomSkill = useCallback((skillId: string, newName: string): boolean => {
    const clean = newName.trim().slice(0, 32);
    if (!clean) return false;
    setProfile((prev) => ({
      ...prev,
      customSkills: prev.customSkills.map((s) => (s.id === skillId ? { ...s, name: clean } : s)),
    }));
    return true;
  }, []);

  const registerCombatForgedSkill = useCallback((forged: CustomSkillDef): boolean => {
    const curr = profileRef.current;
    if (
      curr.unlockedPowers.includes(forged.id) ||
      curr.customSkills.some((s) => s.id === forged.id)
    ) {
      return false;
    }
    audioSynth.playAchievementUnlock();
    setProfile((prev) => {
      if (
        prev.unlockedPowers.includes(forged.id) ||
        prev.customSkills.some((s) => s.id === forged.id)
      ) {
        return prev;
      }
      const nextCustom = [forged, ...prev.customSkills].slice(0, 24);
      const nextUnlocked = prev.unlockedPowers.includes(forged.id)
        ? prev.unlockedPowers
        : [...prev.unlockedPowers, forged.id];
      return {
        ...prev,
        customSkills: nextCustom,
        unlockedPowers: nextUnlocked,
        powerLevels: {
          ...prev.powerLevels,
          [forged.id]: prev.powerLevels[forged.id] || 1,
        },
      };
    });
    return true;
  }, []);

  const unlockOrEquipGear = useCallback((gearId: GearId): { ok: boolean; message: string } => {
    const def = GEAR_ITEMS[gearId];
    const curr = profileRef.current;
    const lang = curr.language || 'ar';
    const isEn = lang === 'en';
    const gName = trEntity(lang, gearId, def.name);
    const isUnlocked = curr.unlockedGear.includes(gearId);

    if (isUnlocked) {
      setProfile((prev) => ({
        ...prev,
        equippedGear: { ...prev.equippedGear, [def.slot]: gearId },
        quests: prev.quests.map((q) =>
          q.id === 'q_buy_gear' ? { ...q, current: Math.max(q.current, 1) } : q
        ),
      }));
      return { ok: true, message: isEn ? `Equipped ${gName}` : `تم تجهيز ${gName}` };
    }

    if (curr.gold < def.costGold || curr.gems < def.costGems) {
      return {
        ok: false,
        message: isEn ? 'Not enough Gold or Gems to buy this gear.' : 'رصيد الذهب أو الجواهر غير كافٍ لشراء هذا السامان.',
      };
    }

    audioSynth.playReward();
    setProfile((prev) => ({
      ...prev,
      gold: prev.gold - def.costGold,
      gems: prev.gems - def.costGems,
      unlockedGear: prev.unlockedGear.includes(gearId) ? prev.unlockedGear : [...prev.unlockedGear, gearId],
      gearLevels: { ...prev.gearLevels, [gearId]: prev.gearLevels[gearId] || 1 },
      equippedGear: { ...prev.equippedGear, [def.slot]: gearId },
      quests: prev.quests.map((q) =>
        q.id === 'q_buy_gear' ? { ...q, current: Math.max(q.current, 1) } : q
      ),
    }));
    return {
      ok: true,
      message: isEn ? `Purchased and equipped ${gName}!` : `تم شراء وتجهيز ${gName}!`,
    };
  }, []);

  const upgradeGear = useCallback((gearId: GearId, useStone = false): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const lang = curr.language || 'ar';
    const isEn = lang === 'en';
    const gName = trEntity(lang, gearId, GEAR_ITEMS[gearId].name);
    if (!curr.unlockedGear.includes(gearId)) {
      return { ok: false, message: isEn ? 'Purchase this gear piece first.' : 'اشترِ القطعة أولاً قبل ترقيتها.' };
    }
    const currentLv = curr.gearLevels[gearId] || 1;
    if (currentLv >= 5) {
      return { ok: false, message: isEn ? 'Gear reached max level (Lv 5).' : 'وصل السامان للحد الأقصى (المستوى 5).' };
    }
    const costGold = currentLv * 210;
    const costMarks = currentLv * 4;
    if (useStone) {
      if (curr.sharpeningStones <= 0) {
        return {
          ok: false,
          message: isEn ? 'No Blade Reforge Stones available.' : 'لا تملك أحجار صقل النصل حالياً.',
        };
      }
    } else if (curr.gold < costGold || curr.guildMarks < costMarks) {
      return {
        ok: false,
        message: isEn
          ? `You need ${costGold} Gold and ${costMarks} Guild Marks to upgrade.`
          : `تحتاج إلى ${costGold} ذهب و ${costMarks} وسام للترقية.`,
      };
    }
    audioSynth.playReward();
    const nextLv = currentLv + 1;
    setProfile((prev) => ({
      ...prev,
      gold: useStone ? prev.gold : prev.gold - costGold,
      guildMarks: useStone ? prev.guildMarks : prev.guildMarks - costMarks,
      sharpeningStones: useStone ? Math.max(0, prev.sharpeningStones - 1) : prev.sharpeningStones,
      gearLevels: { ...prev.gearLevels, [gearId]: nextLv },
    }));
    return {
      ok: true,
      message: isEn ? `Upgraded ${gName} to Lv ${nextLv}!` : `تم تطوير ${gName} إلى المستوى ${nextLv}!`,
    };
  }, []);

  const unequipGearSlot = useCallback((slot: GearSlot) => {
    setProfile((prev) => ({
      ...prev,
      equippedGear: { ...prev.equippedGear, [slot]: null },
    }));
  }, []);

  const buyConsumable = useCallback((id: ConsumableId, qty = 1): { ok: boolean; message: string } => {
    const safeQty = Math.max(1, Math.min(99, Math.round(Number.isFinite(qty) ? qty : 1)));
    const def = CONSUMABLES[id];
    const curr = profileRef.current;
    const lang = curr.language || 'ar';
    const isEn = lang === 'en';
    if (!def) {
      return { ok: false, message: isEn ? 'Item not found.' : 'العنصر غير موجود.' };
    }
    const totalCost = def.costGold * safeQty;
    const cName = trEntity(lang, id, def.name);
    if (curr.gold < totalCost) {
      return {
        ok: false,
        message: isEn ? `You need ${totalCost} Gold to buy ${cName}.` : `تحتاج إلى ${totalCost} ذهب لشراء ${cName}.`,
      };
    }

    const trial = addItemToAvailableContainer(
      curr.physicalBagItems,
      curr.spatialStorageItems,
      curr.equippedPhysicalBag,
      curr.spatialStorageLevel,
      id,
      safeQty
    );
    if (trial.added < safeQty) {
      return {
        ok: false,
        message: isEn
          ? 'Not enough Bag or Spatial Storage space (m³)! Buy a Physical Bag or upgrade Spatial Storage.'
          : 'السعة الحجمية (م³) ممتلئة! اشترِ حقيبة مادية أو رقِّ المخزن الفراغي.',
      };
    }

    audioSynth.playReward();
    setProfile((prev) => {
      const placed = addItemToAvailableContainer(
        prev.physicalBagItems,
        prev.spatialStorageItems,
        prev.equippedPhysicalBag,
        prev.spatialStorageLevel,
        id,
        safeQty
      );
      const synced = syncStorageTotals(placed.bagItems, placed.spatialItems);
      return {
        ...prev,
        gold: prev.gold - totalCost,
        physicalBagItems: placed.bagItems,
        spatialStorageItems: placed.spatialItems,
        consumables: synced.consumables,
        gatheredResources: synced.gatheredResources,
      };
    });
    return { ok: true, message: isEn ? `Purchased ${cName} (×${safeQty})` : `تم شراء ${cName} (×${safeQty})` };
  }, []);

  const payGatekeeperToll = useCallback((costGold: number, destinationLabel: string): { ok: boolean; message: string } => {
    const toll = Math.max(0, Math.round(costGold));
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    if (toll === 0) {
      return {
        ok: true,
        message: isEn ? `Free passage granted to ${destinationLabel}` : `عبور مجاني إلى ${destinationLabel}`,
      };
    }
    if (curr.gold < toll) {
      return {
        ok: false,
        message: isEn
          ? `Gatekeeper demands ${toll} Gold to open the gate to ${destinationLabel}.`
          : `يطلب حارس البوابة ${toll} ذهب لفتح العبور إلى ${destinationLabel}.`,
      };
    }
    audioSynth.playReward();
    setProfile((prev) => ({
      ...prev,
      gold: Math.max(0, prev.gold - toll),
    }));
    return {
      ok: true,
      message: isEn
        ? `Paid ${toll} Gold Gatekeeper toll → ${destinationLabel}`
        : `دُفع ${toll} ذهب لحارس البوابة ← ${destinationLabel}`,
    };
  }, []);

  const consumeBattleItem = useCallback((id: ConsumableId, source?: 'bag' | 'spatial'): boolean => {
    const curr = profileRef.current;
    if (source === 'bag' && (curr.physicalBagItems[id] || 0) <= 0) return false;
    if (source === 'spatial' && (curr.spatialStorageItems[id] || 0) <= 0) return false;
    if (!source && (curr.consumables[id] || 0) <= 0) return false;

    setProfile((prev) => {
      let nextBag = { ...prev.physicalBagItems };
      let nextSpatial = { ...prev.spatialStorageItems };
      if (source === 'bag') {
        const have = nextBag[id] || 0;
        if (have <= 0) return prev;
        if (have === 1) delete nextBag[id];
        else nextBag[id] = have - 1;
      } else if (source === 'spatial') {
        const have = nextSpatial[id] || 0;
        if (have <= 0) return prev;
        if (have === 1) delete nextSpatial[id];
        else nextSpatial[id] = have - 1;
      } else {
        const res = deductFromContainers(nextBag, nextSpatial, id, 1, true);
        if (res.deducted <= 0) return prev;
        nextBag = res.bagItems;
        nextSpatial = res.spatialItems;
      }
      const synced = syncStorageTotals(nextBag, nextSpatial);
      return {
        ...prev,
        physicalBagItems: nextBag,
        spatialStorageItems: nextSpatial,
        consumables: synced.consumables,
        gatheredResources: synced.gatheredResources,
      };
    });
    return true;
  }, []);

  const acceptNpcJob = useCallback((jobId: string): { ok: boolean; message: string } => {
    const job = NPC_JOBS[jobId];
    const curr = profileRef.current;
    const lang = curr.language || 'ar';
    const isEn = lang === 'en';
    if (!job) return { ok: false, message: isEn ? 'Contract not found.' : 'العقد غير موجود.' };
    const prevState = curr.activeNpcJobs[jobId];
    if (prevState && !prevState.completed) {
      return { ok: false, message: isEn ? 'Contract is already active.' : 'هذا العقد قيد التنفيذ بالفعل.' };
    }
    if (jobId === 'job_explore' && prevState?.completed) {
      return {
        ok: false,
        message: isEn
          ? 'Continental Survey is a one-time Explorer Guild contract already completed.'
          : 'عقد مسح القارة أُنجز بالكامل ولا يمكن تكراره.',
      };
    }
    audioSynth.playReward();
    setProfile((prev) => {
      const existing = prev.activeNpcJobs[jobId];
      if (existing && !existing.completed) return prev;
      if (jobId === 'job_explore' && existing?.completed) return prev;
      return {
        ...prev,
        activeNpcJobs: {
          ...prev.activeNpcJobs,
          [jobId]: {
            progress: jobId === 'job_explore' ? Math.min(job.target, prev.discoveredRegions.length) : 0,
            completed: false,
          },
        },
      };
    });
    const jTitle = trEntity(lang, jobId, job.title);
    return { ok: true, message: isEn ? `Accepted contract: ${jTitle}` : `تم استلام عقد: ${jTitle}` };
  }, []);

  const craftRecipe = useCallback((recipeId: string): { ok: boolean; message: string } => {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    const curr = profileRef.current;
    const lang = curr.language || 'ar';
    const isEn = lang === 'en';
    if (!recipe) return { ok: false, message: isEn ? 'Recipe not found.' : 'الوصفة غير موجودة.' };
    if (curr.gold < recipe.costGold) {
      return {
        ok: false,
        message: isEn ? `You need ${recipe.costGold} Gold to craft.` : `تحتاج إلى ${recipe.costGold} ذهب لإتمام التصنيع.`,
      };
    }
    for (const [k, req] of Object.entries(recipe.costResources)) {
      const kind = k as OverworldNodeKind;
      if ((curr.gatheredResources[kind] || 0) < (req || 0)) {
        return {
          ok: false,
          message: isEn ? 'Not enough continent resources for crafting.' : 'موارد القارة المطلوبة غير كافية للتصنيع.',
        };
      }
    }
    if (recipe.resultKind !== 'sharpening_stone' && recipe.resultConsumableId) {
      let trialBag = { ...curr.physicalBagItems };
      let trialSpatial = { ...curr.spatialStorageItems };
      for (const [k, req] of Object.entries(recipe.costResources)) {
        const res = deductFromContainers(trialBag, trialSpatial, k, req || 0, true);
        trialBag = res.bagItems;
        trialSpatial = res.spatialItems;
      }
      const trialPlace = addItemToAvailableContainer(
        trialBag,
        trialSpatial,
        curr.equippedPhysicalBag,
        curr.spatialStorageLevel,
        recipe.resultConsumableId,
        recipe.resultQty
      );
      if (trialPlace.added < recipe.resultQty) {
        return {
          ok: false,
          message: isEn
            ? 'Not enough Bag or Spatial Storage space (m³) for crafted output.'
            : 'الحقيبة والمخزن الفراغي ممتلئان — فرّغ مساحة قبل التصنيع.',
        };
      }
    }
    audioSynth.playReward();
    setProfile((prev) => {
      let nextBag = { ...prev.physicalBagItems };
      let nextSpatial = { ...prev.spatialStorageItems };
      for (const [k, req] of Object.entries(recipe.costResources)) {
        const res = deductFromContainers(nextBag, nextSpatial, k, req || 0, true);
        nextBag = res.bagItems;
        nextSpatial = res.spatialItems;
      }
      let nextStones = prev.sharpeningStones;
      if (recipe.resultKind === 'sharpening_stone') {
        nextStones += recipe.resultQty;
      } else if (recipe.resultConsumableId) {
        const placed = addItemToAvailableContainer(
          nextBag,
          nextSpatial,
          prev.equippedPhysicalBag,
          prev.spatialStorageLevel,
          recipe.resultConsumableId,
          recipe.resultQty
        );
        nextBag = placed.bagItems;
        nextSpatial = placed.spatialItems;
      }
      const synced = syncStorageTotals(nextBag, nextSpatial);
      return {
        ...prev,
        gold: prev.gold - recipe.costGold,
        physicalBagItems: nextBag,
        spatialStorageItems: nextSpatial,
        gatheredResources: synced.gatheredResources,
        consumables: synced.consumables,
        sharpeningStones: nextStones,
      };
    });
    const rName = trEntity(lang, recipe.id, recipe.name);
    return { ok: true, message: isEn ? `Crafted ${rName} successfully!` : `تم تصنيع ${rName} بنجاح!` };
  }, []);

  const saveLoadoutSlot = useCallback((slotIdx: 0 | 1 | 2, label?: string): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const slot: AvatarLoadoutSlot = {
      name: (label || '').trim() || (isEn ? `Loadout ${slotIdx + 1} (${curr.avatar.name})` : `تشكيلة ${slotIdx + 1} (${curr.avatar.name})`),
      avatar: {
        ...curr.avatar,
        powerSlots: [...curr.avatar.powerSlots] as PowerSlots,
        secondaryPowerSlots: [
          ...(curr.avatar.secondaryPowerSlots || curr.avatar.powerSlots),
        ] as PowerSlots,
        activeDeckIndex: curr.avatar.activeDeckIndex === 1 ? 1 : 0,
        stats: { ...curr.avatar.stats },
      },
      equippedGear: { ...curr.equippedGear },
      equippedRunes: { ...curr.equippedRunes },
      savedAt: Date.now(),
    };
    audioSynth.playReward();
    setProfile((prev) => {
      const nextLoadouts = [...prev.loadouts];
      nextLoadouts[slotIdx] = slot;
      return { ...prev, loadouts: nextLoadouts };
    });
    return {
      ok: true,
      message: isEn ? `Saved loadout to slot ${slotIdx + 1}!` : `تم حفظ التشكيلة في الخانة ${slotIdx + 1}!`,
    };
  }, []);

  const applyLoadoutSlot = useCallback((slotIdx: 0 | 1 | 2): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const slot = curr.loadouts[slotIdx];
    if (!slot) return { ok: false, message: isEn ? `Slot ${slotIdx + 1} is empty.` : `الخانة ${slotIdx + 1} فارغة.` };
    audioSynth.playReward();
    setProfile((prev) => ({
      ...prev,
      avatar: {
        ...slot.avatar,
        powerSlots: [...slot.avatar.powerSlots] as PowerSlots,
        secondaryPowerSlots: [
          ...(slot.avatar.secondaryPowerSlots || prev.avatar.secondaryPowerSlots || slot.avatar.powerSlots),
        ] as PowerSlots,
        activeDeckIndex: slot.avatar.activeDeckIndex === 1 ? 1 : 0,
        stats: { ...slot.avatar.stats },
      },
      equippedGear: { ...slot.equippedGear },
      equippedRunes: { ...slot.equippedRunes },
    }));
    return {
      ok: true,
      message: isEn ? `Equipped "${slot.name}" successfully!` : `تم تطبيق «${slot.name}» بنجاح!`,
    };
  }, []);

  const claimCodexRegion = useCallback((regionId: string): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const lang = curr.language || 'ar';
    const isEn = lang === 'en';
    const region = OVERWORLD_MAP.regions?.find((r) => r.id === regionId);
    if (!region) return { ok: false, message: isEn ? 'Region not found.' : 'الإقليم غير موجود.' };
    if (!curr.discoveredRegions.includes(regionId)) {
      return {
        ok: false,
        message: isEn ? 'Discover this region in the Open World first.' : 'اكتشف هذا الإقليم في القارة المفتوحة أولاً.',
      };
    }
    if (curr.claimedCodexRegions.includes(regionId)) {
      return {
        ok: false,
        message: isEn ? 'Region Codex reward already claimed.' : 'تم استلام مكافأة هذا الإقليم بالفعل.',
      };
    }
    let granted = false;
    setProfile((prev) => {
      if (!prev.discoveredRegions.includes(regionId) || prev.claimedCodexRegions.includes(regionId)) {
        return prev;
      }
      granted = true;
      return {
        ...prev,
        gold: prev.gold + 150,
        guildMarks: prev.guildMarks + 12,
        warriorChests: prev.warriorChests + 1,
        claimedCodexRegions: [...prev.claimedCodexRegions, regionId],
      };
    });
    if (!granted) {
      return {
        ok: false,
        message: isEn ? 'Region Codex reward already claimed.' : 'تم استلام مكافأة هذا الإقليم بالفعل.',
      };
    }
    audioSynth.playAchievementUnlock();
    const regName = trEntity(lang, regionId, region.name);
    return {
      ok: true,
      message: isEn
        ? `Claimed "${regName}" Codex reward: +150 Gold, +12 Guild Marks, & Warrior Chest!`
        : `استلمت جائزة إقليم «${regName}»: +150 ذهب، +12 وسام، وصندوق محارب!`,
    };
  }, []);

  const recordResourceGathered = useCallback((kind: OverworldNodeKind) => {
    audioSynth.playReward();
    setProfile((prev) => {
      const derived = computeFighterDerivedStats(
        prev.avatar,
        prev.weaponLevels[prev.avatar.weaponId] || 1,
        prev.equippedGear,
        prev.gearLevels,
        prev.unlockedNetworkNodes
      );
      const bonusQty = Math.random() < Math.max(0, derived.resourceYieldMult - 1) ? 2 : 1;
      const placed = addItemToAvailableContainer(
        prev.physicalBagItems,
        prev.spatialStorageItems,
        prev.equippedPhysicalBag,
        prev.spatialStorageLevel,
        kind,
        bonusQty
      );
      const addedAmt = Math.max(0, placed.added);
      const synced = syncStorageTotals(placed.bagItems, placed.spatialItems);
      const nextJobs = { ...prev.activeNpcJobs };
      const matchingJobId =
        kind === 'herb' ? 'job_herbs' : kind === 'ore' ? 'job_ores' : 'job_crystals';
      const active = nextJobs[matchingJobId];
      const def = NPC_JOBS[matchingJobId];
      if (active && !active.completed && def && addedAmt > 0) {
        nextJobs[matchingJobId] = {
          ...active,
          progress: Math.min(def.target, active.progress + addedAmt),
        };
      }
      const dailySync = advanceDailyList(prev.dailyChallenges, prev.dailyChallengesDate, 'gather', addedAmt);
      return {
        ...prev,
        ...dailySync,
        physicalBagItems: placed.bagItems,
        spatialStorageItems: placed.spatialItems,
        gatheredResources: synced.gatheredResources,
        consumables: synced.consumables,
        activeNpcJobs: nextJobs,
      };
    });
  }, []);

  const completeNpcJob = useCallback(
    (jobId: string): { ok: boolean; message: string } => {
      const def = NPC_JOBS[jobId];
      const curr = profileRef.current;
      const isEn = curr.language === 'en';
      const state = curr.activeNpcJobs[jobId];
      if (!def || !state || state.completed || state.progress < def.target) {
        return {
          ok: false,
          message: isEn ? 'Contract requirement not completed yet.' : 'لم يكتمل شرط هذا العقد بعد.',
        };
      }
      audioSynth.playReward();
      setProfile((prev) => {
        const currentJob = prev.activeNpcJobs[jobId];
        if (!currentJob || currentJob.completed || currentJob.progress < def.target) return prev;
        const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, def.rewardXp);
        return {
          ...prev,
          gold: prev.gold + def.rewardGold,
          gems: prev.gems + def.rewardGems,
          guildMarks: prev.guildMarks + def.rewardGuildMarks,
          level: xpRes.level,
          xp: xpRes.xp,
          unspentStatPoints: xpRes.unspentStatPoints,
          completedNpcJobsCount: prev.completedNpcJobsCount + 1,
          activeNpcJobs: {
            ...prev.activeNpcJobs,
            [jobId]: { ...currentJob, completed: true },
          },
        };
      });
      return {
        ok: true,
        message: isEn
          ? `Well done! Claimed +${def.rewardGold} Gold & +${def.rewardGuildMarks} Guild Marks!`
          : `أحسنت! استلمت +${def.rewardGold} ذهب و +${def.rewardGuildMarks} وسام نقابة!`,
      };
    },
    []
  );

  const sellSingleResource = useCallback((kind: OverworldNodeKind): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const count = curr.gatheredResources[kind] || 0;
    if (count <= 0) {
      return {
        ok: false,
        message: isEn ? 'No resources of this type to sell.' : 'لا تملك موارد من هذا النوع للبيع.',
      };
    }
    const marks = count * RESOURCE_MARK_VALUES[kind];
    audioSynth.playReward();
    setProfile((prev) => {
      const c = prev.gatheredResources[kind] || 0;
      if (c <= 0) return prev;
      const nextBag = { ...prev.physicalBagItems };
      const nextSpatial = { ...prev.spatialStorageItems };
      delete nextBag[kind];
      delete nextSpatial[kind];
      const synced = syncStorageTotals(nextBag, nextSpatial);
      return {
        ...prev,
        guildMarks: prev.guildMarks + c * RESOURCE_MARK_VALUES[kind],
        physicalBagItems: nextBag,
        spatialStorageItems: nextSpatial,
        gatheredResources: synced.gatheredResources,
        consumables: synced.consumables,
      };
    });
    return {
      ok: true,
      message: isEn
        ? `Sold resources for +${marks} Guild Marks!`
        : `تم صرف الموارد مقابل +${marks} وسام نقابة!`,
    };
  }, []);

  const sellAllResourcesForMarks = useCallback((): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const totalMarks =
      (curr.gatheredResources.herb || 0) * RESOURCE_MARK_VALUES.herb +
      (curr.gatheredResources.ore || 0) * RESOURCE_MARK_VALUES.ore +
      (curr.gatheredResources.crystal || 0) * RESOURCE_MARK_VALUES.crystal;
    if (totalMarks <= 0) {
      return {
        ok: false,
        message: isEn ? 'Your resource bag is currently empty.' : 'حقيبة الموارد فارغة حالياً.',
      };
    }
    audioSynth.playReward();
    setProfile((prev) => {
      const earned =
        (prev.gatheredResources.herb || 0) * RESOURCE_MARK_VALUES.herb +
        (prev.gatheredResources.ore || 0) * RESOURCE_MARK_VALUES.ore +
        (prev.gatheredResources.crystal || 0) * RESOURCE_MARK_VALUES.crystal;
      const nextBag = { ...prev.physicalBagItems };
      const nextSpatial = { ...prev.spatialStorageItems };
      for (const rk of RESOURCE_KEYS) {
        delete nextBag[rk];
        delete nextSpatial[rk];
      }
      const synced = syncStorageTotals(nextBag, nextSpatial);
      return {
        ...prev,
        guildMarks: prev.guildMarks + earned,
        physicalBagItems: nextBag,
        spatialStorageItems: nextSpatial,
        gatheredResources: synced.gatheredResources,
        consumables: synced.consumables,
      };
    });
    return {
      ok: true,
      message: isEn
        ? `Sold all resources for +${totalMarks} Guild Marks!`
        : `تم بيع كل الموارد مقابل +${totalMarks} وسام نقابة!`,
    };
  }, []);

  const exchangeGuildMarks = useCallback(
    (option: 'gold' | 'gems' | 'mythic_chest'): { ok: boolean; message: string } => {
      const curr = profileRef.current;
      const isEn = curr.language === 'en';
      if (option === 'gold') {
        if (curr.guildMarks < 20) {
          return { ok: false, message: isEn ? 'Requires 20 Guild Marks.' : 'تحتاج إلى 20 وسام نقابة.' };
        }
        audioSynth.playReward();
        setProfile((prev) => ({
          ...prev,
          guildMarks: prev.guildMarks - 20,
          gold: prev.gold + 300,
        }));
        return {
          ok: true,
          message: isEn ? 'Exchanged 20 Marks for +300 Gold!' : 'تم استبدال 20 وساماً مقابل +300 ذهب!',
        };
      }
      if (option === 'gems') {
        if (curr.guildMarks < 30) {
          return { ok: false, message: isEn ? 'Requires 30 Guild Marks.' : 'تحتاج إلى 30 وسام نقابة.' };
        }
        audioSynth.playReward();
        setProfile((prev) => ({
          ...prev,
          guildMarks: prev.guildMarks - 30,
          gems: prev.gems + 12,
        }));
        return {
          ok: true,
          message: isEn ? 'Exchanged 30 Marks for +12 Gems!' : 'تم استبدال 30 وساماً مقابل +12 جوهرة!',
        };
      }
      if (curr.guildMarks < 85) {
        return { ok: false, message: isEn ? 'Requires 85 Guild Marks.' : 'تحتاج إلى 85 وسام نقابة.' };
      }
      audioSynth.playReward();
      setProfile((prev) => ({
        ...prev,
        guildMarks: prev.guildMarks - 85,
        mythicChests: prev.mythicChests + 1,
      }));
      return {
        ok: true,
        message: isEn ? 'Exchanged 85 Marks for a Mythic Chest!' : 'تم استبدال 85 وساماً مقابل صندوق أسطوري!',
      };
    },
    []
  );

  const buyGuildMarks = useCallback((pack: 'small' | 'large'): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const goldCost = pack === 'large' ? 550 : 150;
    const marksGain = pack === 'large' ? 20 : 5;
    if (curr.gold < goldCost) {
      return {
        ok: false,
        message: isEn
          ? `You need ${goldCost} Gold to purchase ${marksGain} Guild Marks.`
          : `تحتاج إلى ${goldCost} ذهب لشراء ${marksGain} أوسمة نقابة.`,
      };
    }
    audioSynth.playReward();
    setProfile((prev) => {
      if (prev.gold < goldCost) return prev;
      return {
        ...prev,
        gold: prev.gold - goldCost,
        guildMarks: prev.guildMarks + marksGain,
      };
    });
    return {
      ok: true,
      message: isEn
        ? `Purchased +${marksGain} Guild Marks for ${goldCost} Gold!`
        : `تم شراء +${marksGain} وسام نقابة مقابل ${goldCost} ذهب!`,
    };
  }, []);

  const recordMatchResult = useCallback((res: MatchResult) => {
    setProfile((prev) => {
      const hasRestedBonus = prev.restedMatchesLeft > 0 && (res.goldEarned > 0 || res.xpEarned > 0);
      const effGoldEarned = hasRestedBonus ? Math.round(res.goldEarned * 1.2) : res.goldEarned;
      const effXpEarned = hasRestedBonus ? Math.round(res.xpEarned * 1.2) : res.xpEarned;
      const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, effXpEarned);
      const nextWins = prev.wins + (res.victory ? 1 : 0);
      const nextRating = Math.max(800, prev.rating + res.ratingDelta);
      const earnedWarriorChest = res.victory && nextWins % 2 === 0 ? 1 : 0;
      const earnedMythicChest = res.bossKills > 0 ? 1 : 0;
      const earnedDungeonSeal = res.victory && (res.mode === 'dungeon_raid' || res.bossKills > 0) ? 1 : 0;

      const mergedMonsterKills = { ...prev.monsterKillsByType };
      if (res.monsterKillsByType) {
        for (const [k, v] of Object.entries(res.monsterKillsByType)) {
          const key = k as keyof typeof mergedMonsterKills;
          mergedMonsterKills[key] = (mergedMonsterKills[key] || 0) + (v || 0);
        }
      }

      const mergedSpeciesKills = { ...(prev.speciesKills || {}) };
      if (res.speciesKills) {
        for (const [spId, count] of Object.entries(res.speciesKills)) {
          mergedSpeciesKills[spId] = (mergedSpeciesKills[spId] || 0) + (count || 0);
        }
      }

      const nextJobs = { ...prev.activeNpcJobs };
      const monsterJob = nextJobs.job_monsters;
      const monsterDef = NPC_JOBS.job_monsters;
      if (monsterJob && !monsterJob.completed && monsterDef && res.kills > 0) {
        nextJobs.job_monsters = {
          ...monsterJob,
          progress: Math.min(monsterDef.target, monsterJob.progress + res.kills),
        };
      }
      const cryptJob = nextJobs.job_crypt_clear;
      const cryptDef = NPC_JOBS.job_crypt_clear;
      if (cryptJob && !cryptJob.completed && cryptDef && res.kills > 0) {
        nextJobs.job_crypt_clear = {
          ...cryptJob,
          progress: Math.min(cryptDef.target, cryptJob.progress + res.kills),
        };
      }

      const updatedQuests = prev.quests.map((q) => {
        if (q.id === 'q_slay_10') {
          return { ...q, current: Math.min(q.target, q.current + res.kills) };
        }
        if (q.id === 'q_combo_8') {
          return { ...q, current: Math.min(q.target, Math.max(q.current, res.maxCombo)) };
        }
        if (
          q.id === 'q_pvp_win' &&
          res.victory &&
          (res.mode === 'pvp_ranked' ||
            res.mode === 'pvp_online' ||
            res.mode === 'pvp_local' ||
            res.mode === 'unified_clash')
        ) {
          return { ...q, current: Math.min(q.target, q.current + 1) };
        }
        if (q.id === 'q_boss_slayer' && res.bossKills > 0) {
          return { ...q, current: Math.min(q.target, q.current + res.bossKills) };
        }
        return q;
      });

      let dailySync = advanceDailyList(prev.dailyChallenges, prev.dailyChallengesDate, 'kills', res.kills);
      if (res.bossKills > 0) {
        dailySync = advanceDailyList(dailySync.dailyChallenges, dailySync.dailyChallengesDate, 'bossKills', res.bossKills);
      }
      if (
        res.victory &&
        (res.mode === 'pvp_ranked' || res.mode === 'pvp_online' || res.mode === 'pvp_local' || res.mode === 'unified_clash')
      ) {
        dailySync = advanceDailyList(dailySync.dailyChallenges, dailySync.dailyChallengesDate, 'pvpWins', 1);
      }

      const modMarksMult =
        res.activeModifiers && res.activeModifiers.length > 0
          ? 1 +
            res.activeModifiers.reduce(
              (acc, id) => acc + (ARENA_MODIFIERS.find((m) => m.id === id)?.rewardBonusPct || 0),
              0
            ) /
              200
          : 1;

      const nextArenaCompletions = { ...prev.arenaCompletions };
      const nextArenaEndless = { ...prev.arenaEndlessUnlocked };
      if (res.victory && (res.mode === 'monster_raid' || res.mode === 'unified_clash') && !res.dungeonId) {
        const old = nextArenaCompletions[res.arenaId];
        const stars = Math.max(1, Math.min(3, res.starsEarned || (res.durationSec < 120 ? 3 : res.durationSec < 200 ? 2 : 1)));
        nextArenaCompletions[res.arenaId] = {
          stars: Math.max(old?.stars || 0, stars),
          bestTimeSec: old ? Math.min(old.bestTimeSec, Math.round(res.durationSec)) : Math.round(res.durationSec),
          clears: (old?.clears || 0) + 1,
        };
        nextArenaEndless[res.arenaId] = true;
      }

      const nextDungeonCompletions = { ...prev.dungeonCompletions };
      if (res.victory && res.mode === 'dungeon_raid' && res.dungeonId) {
        const oldD = nextDungeonCompletions[res.dungeonId];
        const stars = Math.max(1, Math.min(3, res.starsEarned || (res.durationSec < 150 ? 3 : 2)));
        nextDungeonCompletions[res.dungeonId] = {
          stars: Math.max(oldD?.stars || 0, stars),
          bestTimeSec: oldD ? Math.min(oldD.bestTimeSec, Math.round(res.durationSec)) : Math.round(res.durationSec),
          clears: (oldD?.clears || 0) + 1,
        };
      }

      // Region-Exclusive Boss & Dungeon Gear / Blueprint Drop (Suggestion 3)
      let bonusDropGold = 0;
      let bonusDropMarks = 0;
      const nextGear = [...prev.unlockedGear];
      const nextNodes = [...prev.unlockedBlueprintNodes];
      const dropKey = res.dungeonId || (res.bossKills > 0 ? res.arenaId : '');
      const excl = res.victory && dropKey ? REGION_EXCLUSIVE_DROPS[dropKey] : undefined;
      if (excl) {
        let grantedNew = false;
        if (excl.gearId && !nextGear.includes(excl.gearId)) {
          nextGear.push(excl.gearId);
          grantedNew = true;
        }
        if (excl.nodeKey && !nextNodes.includes(excl.nodeKey)) {
          nextNodes.push(excl.nodeKey);
          grantedNew = true;
        }
        if (!grantedNew) {
          bonusDropGold += 250;
          bonusDropMarks += 5;
        }
      }

      return {
        ...prev,
        ...dailySync,
        gold: prev.gold + effGoldEarned + bonusDropGold,
        gems: prev.gems + res.gemsEarned,
        guildMarks:
          prev.guildMarks +
          Math.floor((res.kills * 1.5 + (res.bossKills > 0 ? 10 : 0)) * modMarksMult) +
          bonusDropMarks,
        dungeonKeys: prev.dungeonKeys + earnedDungeonSeal,
        restedMatchesLeft: hasRestedBonus ? Math.max(0, prev.restedMatchesLeft - 1) : prev.restedMatchesLeft,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
        rating: nextRating,
        wins: nextWins,
        losses: prev.losses + (res.victory ? 0 : 1),
        unlockedGear: nextGear,
        unlockedBlueprintNodes: nextNodes,
        arenaCompletions: nextArenaCompletions,
        arenaEndlessUnlocked: nextArenaEndless,
        dungeonCompletions: nextDungeonCompletions,
        totalKills: prev.totalKills + res.kills,
        bossKills: prev.bossKills + res.bossKills,
        bestCombo: Math.max(prev.bestCombo, res.maxCombo),
        missionsCompleted: prev.missionsCompleted + (res.missionsDone || 0),
        monsterKillsByType: mergedMonsterKills,
        speciesKills: mergedSpeciesKills,
        warriorChests: prev.warriorChests + earnedWarriorChest,
        mythicChests: prev.mythicChests + earnedMythicChest,
        activeNpcJobs: nextJobs,
        quests: updatedQuests,
      };
    });
  }, []);

  const claimQuest = useCallback((questId: string) => {
    setProfile((prev) => {
      const target = prev.quests.find((q) => q.id === questId);
      if (!target || target.claimed || target.current < target.target) return prev;
      audioSynth.playReward();
      const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, target.rewardXp);
      return {
        ...prev,
        gold: prev.gold + target.rewardGold,
        gems: prev.gems + target.rewardGems,
        guildMarks: prev.guildMarks + 10,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
        warriorChests: prev.warriorChests + 1,
        quests: prev.quests.map((q) => (q.id === questId ? { ...q, claimed: true } : q)),
      };
    });
  }, []);

  const claimMapChallenge = useCallback((challengeId: string): boolean => {
    const ch = MAP_CHALLENGES.find((c) => c.id === challengeId);
    const curr = profileRef.current;
    if (!ch || curr.claimedChallenges.includes(challengeId)) return false;

    const currentVal =
      ch.metric === 'kills'
        ? curr.totalKills
        : ch.metric === 'bossKills'
          ? curr.bossKills
          : ch.metric === 'missions'
            ? curr.missionsCompleted
            : ch.metric === 'rating'
              ? curr.rating
              : ch.metric === 'regions'
                ? curr.discoveredRegions.length
                : 0;
    if (currentVal < ch.target) return false;

    audioSynth.playReward();
    setProfile((prev) => {
      if (prev.claimedChallenges.includes(challengeId)) return prev;
      const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, ch.rewardXp);
      return {
        ...prev,
        gold: prev.gold + ch.rewardGold,
        gems: prev.gems + ch.rewardGems,
        guildMarks: prev.guildMarks + 18,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
        mythicChests: prev.mythicChests + 1,
        claimedChallenges: [...prev.claimedChallenges, challengeId],
      };
    });
    return true;
  }, []);

  const openChest = useCallback((chestType: 'warrior' | 'mythic'): ChestRewardOutcome | null => {
    const curr = profileRef.current;
    if (chestType === 'warrior' && curr.warriorChests <= 0) return null;
    if (chestType === 'mythic' && curr.mythicChests <= 0) return null;

    const derived = computeFighterDerivedStats(
      curr.avatar,
      curr.weaponLevels[curr.avatar.weaponId] || 1,
      curr.equippedGear,
      curr.gearLevels,
      curr.unlockedNetworkNodes
    );
    const luckMult = Math.min(1.25, 1 + (derived.chestBonusPct || 0) / 140);
    const gold = Math.round(
      (chestType === 'mythic'
        ? 190 + Math.floor(Math.random() * 101)
        : 90 + Math.floor(Math.random() * 56)) * luckMult
    );
    const gems =
      chestType === 'mythic'
        ? 3 + Math.floor(Math.random() * 4)
        : 1 + Math.floor(Math.random() * 2);
    const xp = chestType === 'mythic' ? 140 : 65;
    const statPoints = chestType === 'mythic' ? 1 : 0;
    const dropAwakening = chestType === 'mythic' || Math.random() < 0.28 + Math.min(0.15, (curr.avatar.stats.lck || 1) * 0.005) ? 1 : 0;
    const dropVoid = chestType === 'mythic' && Math.random() < 0.35 + Math.min(0.15, (curr.avatar.stats.lck || 1) * 0.005) ? 1 : 0;

    audioSynth.playReward();
    const matNote =
      dropAwakening || dropVoid
        ? curr.language === 'en'
          ? ` + Rare Catalyst (${dropAwakening ? 'Awakening Crystal' : ''}${dropAwakening && dropVoid ? ' & ' : ''}${dropVoid ? 'Void Essence' : ''})`
          : ` + مواد فطرية (${dropAwakening ? 'بلورة إيقاظ' : ''}${dropAwakening && dropVoid ? ' و' : ''}${dropVoid ? 'جوهر فراغ' : ''})`
        : '';
    const outcome: ChestRewardOutcome = {
      chestType,
      gold,
      gems,
      xp,
      statPoints,
      headline:
        (curr.language === 'en'
          ? chestType === 'mythic'
            ? 'Mythic Chest Spoils'
            : 'Warrior Chest Spoils'
          : chestType === 'mythic'
            ? 'غنائم الصندوق الأسطوري'
            : 'غنائم صندوق المحارب') + matNote,
    };

    setProfile((prev) => {
      if (chestType === 'warrior' && prev.warriorChests <= 0) return prev;
      if (chestType === 'mythic' && prev.mythicChests <= 0) return prev;
      let nextBag = { ...prev.physicalBagItems };
      let nextSpatial = { ...prev.spatialStorageItems };
      if (dropAwakening > 0) {
        const resA = addItemToAvailableContainer(nextBag, nextSpatial, prev.equippedPhysicalBag, prev.spatialStorageLevel, 'awakening_crystal', dropAwakening);
        nextBag = resA.bagItems;
        nextSpatial = resA.spatialItems;
      }
      if (dropVoid > 0) {
        const resV = addItemToAvailableContainer(nextBag, nextSpatial, prev.equippedPhysicalBag, prev.spatialStorageLevel, 'void_essence', dropVoid);
        nextBag = resV.bagItems;
        nextSpatial = resV.spatialItems;
      }
      const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints + statPoints, xp);
      return {
        ...prev,
        gold: prev.gold + gold,
        gems: prev.gems + gems,
        physicalBagItems: nextBag,
        spatialStorageItems: nextSpatial,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
        warriorChests: chestType === 'warrior' ? prev.warriorChests - 1 : prev.warriorChests,
        mythicChests: chestType === 'mythic' ? prev.mythicChests - 1 : prev.mythicChests,
      };
    });
    return outcome;
  }, []);

  const buyChest = useCallback((chestType: 'warrior' | 'mythic'): boolean => {
    const curr = profileRef.current;
    if (chestType === 'warrior') {
      if (curr.gold < 480) return false;
      audioSynth.playReward();
      setProfile((prev) => {
        if (prev.gold < 480) return prev;
        return { ...prev, gold: prev.gold - 480, warriorChests: prev.warriorChests + 1 };
      });
      return true;
    } else {
      if (curr.gems < 45) return false;
      audioSynth.playReward();
      setProfile((prev) => {
        if (prev.gems < 45) return prev;
        return { ...prev, gems: prev.gems - 45, mythicChests: prev.mythicChests + 1 };
      });
      return true;
    }
  }, []);

  const recordRegionDiscovery = useCallback((regionId: string, gold: number, xp: number): boolean => {
    const curr = profileRef.current;
    if (curr.discoveredRegions.includes(regionId)) return false;
    audioSynth.playReward();
    setProfile((prev) => {
      if (prev.discoveredRegions.includes(regionId)) return prev;
      const nextRegions = [...prev.discoveredRegions, regionId];
      const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, xp);
      const nextJobs = { ...prev.activeNpcJobs };
      const expJob = nextJobs.job_explore;
      const expDef = NPC_JOBS.job_explore;
      if (expJob && !expJob.completed && expDef) {
        nextJobs.job_explore = {
          ...expJob,
          progress: Math.min(expDef.target, nextRegions.length),
        };
      }
      return {
        ...prev,
        gold: prev.gold + gold,
        guildMarks: prev.guildMarks + 5,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
        discoveredRegions: nextRegions,
        activeNpcJobs: nextJobs,
        quests: prev.quests.map((q) =>
          q.id === 'q_explore_world' ? { ...q, current: Math.min(q.target, nextRegions.length) } : q
        ),
      };
    });
    return true;
  }, []);

  const recordMetNpc = useCallback((npcId: string) => {
    if (!npcId) return;
    setProfile((prev) => {
      const existing = prev.knownNpcIds || [];
      if (existing.includes(npcId)) return prev;
      return {
        ...prev,
        knownNpcIds: [...existing, npcId],
      };
    });
  }, []);

  const recordWorldChestOpened = useCallback(
    (chestId: string, gold: number, gems: number, xp: number): boolean => {
      const curr = profileRef.current;
      if (curr.openedWorldChests.includes(chestId)) return false;
      audioSynth.playReward();
      setProfile((prev) => {
        if (prev.openedWorldChests.includes(chestId)) return prev;
        const lck = Math.max(1, prev.avatar.stats.lck || 1);
        // Capped bonus so overworld chest farming stays balanced
        const effGold = Math.round(gold * (1 + Math.min(0.45, lck * 0.012)));
        const effGems = gems + (Math.random() < Math.min(0.35, lck * 0.008) ? 1 : 0);
        let nextBag = { ...prev.physicalBagItems };
        let nextSpatial = { ...prev.spatialStorageItems };
        if (Math.random() < 0.25 + Math.min(0.2, lck * 0.008)) {
          const placed = addItemToAvailableContainer(nextBag, nextSpatial, prev.equippedPhysicalBag, prev.spatialStorageLevel, 'awakening_crystal', 1);
          nextBag = placed.bagItems;
          nextSpatial = placed.spatialItems;
        }
        const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, xp);
        return {
          ...prev,
          gold: prev.gold + effGold,
          gems: prev.gems + effGems,
          guildMarks: prev.guildMarks + 6,
          physicalBagItems: nextBag,
          spatialStorageItems: nextSpatial,
          level: xpRes.level,
          xp: xpRes.xp,
          unspentStatPoints: xpRes.unspentStatPoints,
          openedWorldChests: [...prev.openedWorldChests, chestId],
        };
      });
      return true;
    },
    []
  );

  const recordChunkExplored = useCallback((chunkKey: string): boolean => {
    const curr = profileRef.current;
    if (curr.exploredChunks.includes(chunkKey)) return false;
    setProfile((prev) => {
      if (prev.exploredChunks.includes(chunkKey)) return prev;
      const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, 18);
      const nextChunks = [...prev.exploredChunks, chunkKey];
      const capped = nextChunks.length > 800 ? nextChunks.slice(nextChunks.length - 800) : nextChunks;
      const dailySync = advanceDailyList(prev.dailyChallenges, prev.dailyChallengesDate, 'chunks', 1);
      return {
        ...prev,
        ...dailySync,
        gold: prev.gold + 20,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
        exploredChunks: capped,
      };
    });
    return true;
  }, []);

  const recordCritLanded = useCallback(() => {
    setProfile((prev) => {
      const dailySync = advanceDailyList(prev.dailyChallenges, prev.dailyChallengesDate, 'crits', 1);
      return {
        ...prev,
        ...dailySync,
        critsLanded: prev.critsLanded + 1,
      };
    });
  }, []);

  const recordFusionCast = useCallback(() => {
    setProfile((prev) => {
      const dailySync = advanceDailyList(prev.dailyChallenges, prev.dailyChallengesDate, 'fusions', 1);
      return {
        ...prev,
        ...dailySync,
        fusionCasts: prev.fusionCasts + 1,
      };
    });
  }, []);

  const recordSecretBossDefeated = useCallback((boss: SecretBossDef): boolean => {
    const curr = profileRef.current;
    if (curr.defeatedSecretBossIds.includes(boss.id)) return false;
    setProfile((prev) => {
      if (prev.defeatedSecretBossIds.includes(boss.id)) return prev;
      const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, boss.rewardXp);
      const dailySync = advanceDailyList(prev.dailyChallenges, prev.dailyChallengesDate, 'bossKills', 1);
      let nextBag = { ...prev.physicalBagItems };
      let nextSpatial = { ...prev.spatialStorageItems };
      const r1 = addItemToAvailableContainer(nextBag, nextSpatial, prev.equippedPhysicalBag, prev.spatialStorageLevel, 'awakening_crystal', 1);
      nextBag = r1.bagItems;
      nextSpatial = r1.spatialItems;
      const r2 = addItemToAvailableContainer(nextBag, nextSpatial, prev.equippedPhysicalBag, prev.spatialStorageLevel, 'void_essence', 1);
      nextBag = r2.bagItems;
      nextSpatial = r2.spatialItems;
      const nextTitles =
        boss.unlockTitle && !prev.unlockedTitles.includes(boss.unlockTitle)
          ? [...prev.unlockedTitles, boss.unlockTitle]
          : prev.unlockedTitles;
      // Grant Region/Boss-Exclusive Gear or Blueprint Node on Secret Boss Victory
      const excl = REGION_EXCLUSIVE_DROPS[boss.id];
      const nextGear = [...prev.unlockedGear];
      const nextNodes = [...prev.unlockedBlueprintNodes];
      let extraGold = 0;
      let extraMarks = 0;
      if (excl) {
        let granted = false;
        if (excl.gearId && !nextGear.includes(excl.gearId)) {
          nextGear.push(excl.gearId);
          granted = true;
        }
        if (excl.nodeKey && !nextNodes.includes(excl.nodeKey)) {
          nextNodes.push(excl.nodeKey);
          granted = true;
        }
        if (!granted) {
          extraGold = 250;
          extraMarks = 5;
        }
      }
      return {
        ...prev,
        ...dailySync,
        gold: prev.gold + boss.rewardGold + extraGold,
        gems: prev.gems + boss.rewardGems,
        guildMarks: prev.guildMarks + boss.rewardMarks + extraMarks,
        bossKills: prev.bossKills + 1,
        physicalBagItems: nextBag,
        spatialStorageItems: nextSpatial,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
        unlockedGear: nextGear,
        unlockedBlueprintNodes: nextNodes,
        defeatedSecretBossIds: [...prev.defeatedSecretBossIds, boss.id],
        unlockedTitles: nextTitles,
      };
    });
    return true;
  }, []);

  const recordWorldEventCompleted = useCallback((zone: WorldEventZoneDef): boolean => {
    const curr = profileRef.current;
    if (curr.completedWorldEventIds.includes(zone.id)) return false;
    setProfile((prev) => {
      if (prev.completedWorldEventIds.includes(zone.id)) return prev;
      const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, zone.rewardXp);
      const r1 = addItemToAvailableContainer(prev.physicalBagItems, prev.spatialStorageItems, prev.equippedPhysicalBag, prev.spatialStorageLevel, 'awakening_crystal', 1);
      return {
        ...prev,
        gold: prev.gold + zone.rewardGold,
        gems: prev.gems + zone.rewardGems,
        guildMarks: prev.guildMarks + zone.rewardMarks,
        physicalBagItems: r1.bagItems,
        spatialStorageItems: r1.spatialItems,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
        completedWorldEventIds: [...prev.completedWorldEventIds, zone.id],
      };
    });
    return true;
  }, []);

  const claimDailyChallenge = useCallback((dailyId: string): boolean => {
    const curr = profileRef.current;
    const synced = syncDailyChallenges(curr.dailyChallengesDate, curr.dailyChallenges);
    const target = synced.dailyChallenges.find((d) => d.id === dailyId);
    if (!target || target.claimed || target.current < target.target) return false;
    audioSynth.playDailyClaim();
    setProfile((prev) => {
      const s = syncDailyChallenges(prev.dailyChallengesDate, prev.dailyChallenges);
      const t = s.dailyChallenges.find((d) => d.id === dailyId);
      if (!t || t.claimed || t.current < t.target) return prev;
      const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, t.rewardXp);
      return {
        ...prev,
        gold: prev.gold + t.rewardGold,
        gems: prev.gems + t.rewardGems,
        guildMarks: prev.guildMarks + t.rewardMarks,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
        dailyChallengesDate: s.dailyChallengesDate,
        dailyChallenges: s.dailyChallenges.map((d) => (d.id === dailyId ? { ...d, claimed: true } : d)),
      };
    });
    return true;
  }, []);

  const claimAchievement = useCallback((achId: string): boolean => {
    const ach = ACHIEVEMENT_DEFS.find((a) => a.id === achId);
    const curr = profileRef.current;
    if (!ach || curr.claimedAchievements.includes(achId)) return false;
    if (getAchievementCurrentValue(curr, ach.metric) < ach.target) return false;
    audioSynth.playAchievementUnlock();
    setProfile((prev) => {
      if (prev.claimedAchievements.includes(achId)) return prev;
      if (getAchievementCurrentValue(prev, ach.metric) < ach.target) return prev;
      const nextTitles = prev.unlockedTitles.includes(ach.rewardTitle)
        ? prev.unlockedTitles
        : [...prev.unlockedTitles, ach.rewardTitle];
      return {
        ...prev,
        gold: prev.gold + ach.rewardGold,
        gems: prev.gems + ach.rewardGems,
        guildMarks: prev.guildMarks + ach.rewardMarks,
        claimedAchievements: [...prev.claimedAchievements, achId],
        unlockedTitles: nextTitles,
      };
    });
    return true;
  }, []);

  const equipTitle = useCallback((title: string): boolean => {
    const curr = profileRef.current;
    if (!curr.unlockedTitles.includes(title)) return false;
    audioSynth.playDailyClaim();
    setProfile((prev) => ({
      ...prev,
      avatar: { ...prev.avatar, title },
    }));
    return true;
  }, []);

  const setSystemTheme = useCallback((systemTheme: SystemTheme) => {
    setProfile((prev) => ({ ...prev, systemTheme }));
  }, []);

  const setQuality = useCallback((quality: GraphicsQuality) => {
    setProfile((prev) => ({ ...prev, quality }));
  }, []);

  const setRenderEngine = useCallback((renderEngine: RenderEngineMode) => {
    setProfile((prev) => ({ ...prev, renderEngine }));
  }, []);

  const setCameraView = useCallback((cameraView: CameraViewMode) => {
    setProfile((prev) => ({ ...prev, cameraView }));
  }, []);

  const setSoundEnabled = useCallback((soundEnabled: boolean) => {
    setProfile((prev) => ({ ...prev, soundEnabled }));
  }, []);

  const setDeviceMode = useCallback((deviceMode: DeviceMode) => {
    setProfile((prev) => ({ ...prev, deviceMode }));
  }, []);

  const setLandscapeLocked = useCallback((landscapeLocked: boolean) => {
    setProfile((prev) => ({ ...prev, landscapeLocked }));
  }, []);

  const setFavoriteArena = useCallback((favoriteArena: ArenaId) => {
    setProfile((prev) => ({ ...prev, favoriteArena }));
  }, []);

  const setKeyBindings = useCallback((nextBindings: KeyBindingsConfig) => {
    setProfile((prev) => ({ ...prev, keyBindings: { ...nextBindings } }));
  }, []);

  const resetKeyBindings = useCallback(() => {
    setProfile((prev) => ({ ...prev, keyBindings: { ...DEFAULT_KEY_BINDINGS } }));
  }, []);

  const setHudConfig = useCallback(
    (updater: HudCustomizationConfig | ((prev: HudCustomizationConfig) => HudCustomizationConfig)) => {
      setProfile((prev) => ({
        ...prev,
        hudConfig: typeof updater === 'function' ? updater(prev.hudConfig) : updater,
      }));
    },
    []
  );

  const resetHudConfig = useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      hudConfig: {
        ...DEFAULT_HUD_CONFIG,
        pinnedTacticalActions: [...(DEFAULT_HUD_CONFIG.pinnedTacticalActions || [])],
        joystickOffset: { ...DEFAULT_HUD_CONFIG.joystickOffset },
        actionsOffset: { ...DEFAULT_HUD_CONFIG.actionsOffset },
        widgets: { ...DEFAULT_HUD_CONFIG.widgets },
      },
    }));
  }, []);

  const setLanguage = useCallback((language: AppLanguage) => {
    setProfile((prev) => ({ ...prev, language }));
  }, []);

  const setDisplaySettings = useCallback(
    (updater: DisplaySettings | ((prev: DisplaySettings) => DisplaySettings)) => {
      setProfile((prev) => ({
        ...prev,
        displaySettings: typeof updater === 'function' ? updater(prev.displaySettings) : updater,
      }));
    },
    []
  );

  const resetDisplaySettings = useCallback(() => {
    setProfile((prev) => ({ ...prev, displaySettings: { ...DEFAULT_DISPLAY_SETTINGS } }));
  }, []);

  const updateCompanion = useCallback((nextCompanion: CompanionConfig) => {
    setProfile((prev) => {
      if (!prev.companionUnlocked) return prev;
      return { ...prev, companion: nextCompanion };
    });
  }, []);

  const unlockCompanion = useCallback((kind: CompanionUnlockKind, archetypeId?: string): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const contract = COMPANION_CONTRACTS[kind];
    if (curr.companionUnlocked) {
      return {
        ok: false,
        message: isEn ? 'Companion system already unlocked!' : 'تم فتح نظام المرافق بالفعل!',
      };
    }
    if (contract.requiresIntOrSpr) {
      const okStat =
        (curr.avatar.stats.int || 1) >= contract.requiresIntOrSpr ||
        (curr.avatar.stats.spr || 1) >= contract.requiresIntOrSpr;
      if (!okStat) {
        return {
          ok: false,
          message: isEn
            ? `Requires INT ≥ ${contract.requiresIntOrSpr} or SPR ≥ ${contract.requiresIntOrSpr} for Spirit Summon.`
            : `يتطلب استدعاء الكائن ذكاء (INT) ≥ ${contract.requiresIntOrSpr} أو روح (SPR) ≥ ${contract.requiresIntOrSpr}.`,
        };
      }
    }
    if (curr.gold < contract.costGold || curr.gems < contract.costGems) {
      return {
        ok: false,
        message: isEn ? 'Insufficient Gold or Gems.' : 'رصيد الذهب أو الجواهر غير كافٍ.',
      };
    }
    const arch = getCompanionArchetype(archetypeId, kind);
    audioSynth.playAchievementUnlock();
    setProfile((prev) => ({
      ...prev,
      gold: prev.gold - contract.costGold,
      gems: prev.gems - contract.costGems,
      companionUnlocked: true,
      companionUnlockKind: kind,
      companion: {
        ...prev.companion,
        enabled: true,
        archetypeId: arch.id,
        bondLevel: 1,
        order: arch.role === 'healer' ? 'support' : arch.role === 'guardian' ? 'guard' : 'aggressive',
        role: arch.role,
        name: isEn ? arch.nameEn : arch.nameAr,
        weaponId: arch.weaponId,
        headStyle: arch.headStyle,
        armorStyle: arch.armorStyle,
        backGear: arch.backGear,
        auraStyle: arch.auraStyle,
        primaryColor: arch.primaryColor,
        secondaryColor: arch.secondaryColor,
        accentColor: arch.accentColor,
        scale: arch.scale,
      },
    }));
    return {
      ok: true,
      message: isEn
        ? `${arch.nameEn} joined your squad!`
        : `انضم إليك: ${arch.nameAr}!`,
    };
  }, []);

  const selectCompanionArchetype = useCallback((archetypeId: string): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    if (!curr.companionUnlocked) {
      return {
        ok: false,
        message: isEn ? 'Unlock a companion pact first.' : 'افتح ميثاق المرافق أولاً.',
      };
    }
    const kind = curr.companionUnlockKind || 'mercenary';
    const arch = getCompanionArchetype(archetypeId, kind);
    if (arch.kind !== kind) {
      return {
        ok: false,
        message: isEn ? 'This form belongs to a different contract type.' : 'هذا المرافق يتبع نوع تعاقد مختلف.',
      };
    }
    audioSynth.playReward();
    setProfile((prev) => ({
      ...prev,
      companion: {
        ...prev.companion,
        archetypeId: arch.id,
        role: arch.role,
        name: isEn ? arch.nameEn : arch.nameAr,
        weaponId: arch.weaponId,
        headStyle: arch.headStyle,
        armorStyle: arch.armorStyle,
        backGear: arch.backGear,
        auraStyle: arch.auraStyle,
        primaryColor: arch.primaryColor,
        secondaryColor: arch.secondaryColor,
        accentColor: arch.accentColor,
        scale: arch.scale,
        order: arch.role === 'healer' ? 'support' : arch.role === 'guardian' ? 'guard' : 'aggressive',
      },
    }));
    return {
      ok: true,
      message: isEn ? `Switched companion to ${arch.nameEn}` : `تم تبديل المرافق إلى ${arch.nameAr}`,
    };
  }, []);

  const upgradeCompanionBond = useCallback((): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    if (!curr.companionUnlocked) {
      return { ok: false, message: isEn ? 'No companion unlocked.' : 'لا تملك مرافقاً بعد.' };
    }
    const curBond = Math.max(1, curr.companion.bondLevel || 1);
    if (curBond >= COMPANION_BOND_MAX_LEVEL) {
      return { ok: false, message: isEn ? 'Companion Bond is at Max Tier.' : 'وصل رابط المرافق للمستوى الأقصى.' };
    }
    const cost = getCompanionBondUpgradeCost(curBond);
    if (curr.gold < cost.gold || curr.guildMarks < cost.marks) {
      return {
        ok: false,
        message: isEn
          ? `Requires ${cost.gold} Gold and ${cost.marks} Guild Marks.`
          : `يتطلب ${cost.gold} ذهب و ${cost.marks} أوسمة نقابة.`,
      };
    }
    audioSynth.playAchievementUnlock();
    const nextBond = curBond + 1;
    setProfile((prev) => ({
      ...prev,
      gold: prev.gold - cost.gold,
      guildMarks: prev.guildMarks - cost.marks,
      companion: {
        ...prev.companion,
        bondLevel: nextBond,
      },
    }));
    return {
      ok: true,
      message: isEn ? `Companion Bond upgraded to Tier ${nextBond}!` : `ارتفع رابط المرافق إلى المستوى ${nextBond}!`,
    };
  }, []);

  const setCompanionOrder = useCallback((order: CompanionOrder) => {
    setProfile((prev) => {
      if (!prev.companionUnlocked) return prev;
      return {
        ...prev,
        companion: {
          ...prev.companion,
          order,
        },
      };
    });
  }, []);

  const buyOrEquipPhysicalBag = useCallback((bagId: PhysicalBagId): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const bag = PHYSICAL_BAGS[bagId];
    const owned = curr.unlockedPhysicalBags.includes(bagId);
    const bagUsed = computeContainerUsedM3(curr.physicalBagItems);

    if (owned) {
      if (bagUsed > bag.capacityM3 + 1e-6) {
        return {
          ok: false,
          message: isEn
            ? `Move items out first! Bag holds ${bag.capacityM3} m³ (current items: ${bagUsed} m³).`
            : `انقل بعض الأغراض للمخزن الفراغي أولاً! سعة الحقيبة ${bag.capacityM3} م³ والحالي ${bagUsed} م³.`,
        };
      }
      audioSynth.playReward();
      setProfile((prev) => ({ ...prev, equippedPhysicalBag: bagId }));
      return {
        ok: true,
        message: isEn ? `Equipped ${bag.nameEn} (${bag.capacityM3} m³)` : `تم تجهيز ${bag.nameAr} (${bag.capacityM3} م³)`,
      };
    }

    if (curr.gold < bag.costGold) {
      return {
        ok: false,
        message: isEn ? `Requires ${bag.costGold} Gold.` : `تحتاج إلى ${bag.costGold} ذهب للشراء.`,
      };
    }
    audioSynth.playReward();
    setProfile((prev) => ({
      ...prev,
      gold: prev.gold - bag.costGold,
      unlockedPhysicalBags: [...prev.unlockedPhysicalBags, bagId],
      equippedPhysicalBag: bagId,
    }));
    return {
      ok: true,
      message: isEn ? `Bought & equipped ${bag.nameEn}!` : `تم شراء وتجهيز ${bag.nameAr}!`,
    };
  }, []);

  const upgradeSpatialStorage = useCallback((): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const nextIdx = curr.spatialStorageLevel; // 0-indexed next tier
    const nextTier = SPATIAL_STORAGE_TIERS[nextIdx];
    if (!nextTier) {
      return {
        ok: false,
        message: isEn ? 'Spatial Storage is at Maximum Level.' : 'وصل المخزن الفراغي لأعلى مستوى.',
      };
    }
    if (
      curr.gold < nextTier.upgradeCostGold ||
      curr.guildMarks < nextTier.upgradeCostMarks ||
      curr.gems < nextTier.upgradeCostGems
    ) {
      return {
        ok: false,
        message: isEn ? 'Not enough Gold, Marks, or Gems to expand Spatial Storage.' : 'الموارد غير كافية لترقية سعة المخزن الفراغي.',
      };
    }
    audioSynth.playAchievementUnlock();
    setProfile((prev) => ({
      ...prev,
      gold: prev.gold - nextTier.upgradeCostGold,
      guildMarks: prev.guildMarks - nextTier.upgradeCostMarks,
      gems: prev.gems - nextTier.upgradeCostGems,
      spatialStorageLevel: nextTier.level,
    }));
    return {
      ok: true,
      message: isEn
        ? `Expanded Spatial Storage to ${nextTier.capacityM3} m³!`
        : `تمت ترقية المخزن الفراغي إلى ${nextTier.capacityM3} م³!`,
    };
  }, []);

  const transferStorageItem = useCallback(
    (itemId: string, from: StorageContainer, to: StorageContainer, qty = 1): { ok: boolean; message: string } => {
      const curr = profileRef.current;
      const isEn = curr.language === 'en';
      if (from === to || qty <= 0) {
        return { ok: false, message: isEn ? 'Invalid transfer.' : 'عملية نقل غير صالحة.' };
      }
      const srcMap = from === 'bag' ? curr.physicalBagItems : curr.spatialStorageItems;
      const dstMap = to === 'bag' ? curr.physicalBagItems : curr.spatialStorageItems;
      const avail = srcMap[itemId] || 0;
      if (avail < qty) {
        return { ok: false, message: isEn ? 'Insufficient quantity.' : 'الكمية غير متوفرة.' };
      }
      if (to === 'bag' && !curr.equippedPhysicalBag) {
        return {
          ok: false,
          message: isEn ? 'Buy and equip a Physical Bag in the Store first!' : 'اشترِ حقيبة مادية وجهزها من المتجر أولاً!',
        };
      }
      const dstCap =
        to === 'bag'
          ? getPhysicalBagCapacityM3(curr.equippedPhysicalBag)
          : getSpatialCapacityM3(curr.spatialStorageLevel);
      const dstUsed = computeContainerUsedM3(dstMap);
      const neededVol = qty * getStorageItemVolumeM3(itemId);
      if (dstUsed + neededVol > dstCap + 1e-6) {
        return {
          ok: false,
          message: isEn
            ? `Not enough space in target (${dstUsed}/${dstCap} m³)!`
            : `المساحة لا تكفي في الوجهة (${dstUsed}/${dstCap} م³)!`,
        };
      }

      setProfile((prev) => {
        const nextBag = { ...prev.physicalBagItems };
        const nextSpatial = { ...prev.spatialStorageItems };
        if (from === 'bag') {
          nextBag[itemId] = Math.max(0, (nextBag[itemId] || 0) - qty);
          if (nextBag[itemId] === 0) delete nextBag[itemId];
          nextSpatial[itemId] = (nextSpatial[itemId] || 0) + qty;
        } else {
          nextSpatial[itemId] = Math.max(0, (nextSpatial[itemId] || 0) - qty);
          if (nextSpatial[itemId] === 0) delete nextSpatial[itemId];
          nextBag[itemId] = (nextBag[itemId] || 0) + qty;
        }
        const synced = syncStorageTotals(nextBag, nextSpatial);
        return {
          ...prev,
          physicalBagItems: nextBag,
          spatialStorageItems: nextSpatial,
          consumables: synced.consumables,
          gatheredResources: synced.gatheredResources,
        };
      });
      return {
        ok: true,
        message: isEn ? `Transferred ×${qty}` : `تم نقل ×${qty}`,
      };
    },
    []
  );

  const toggleCartographySkill = useCallback((next?: boolean) => {
    setProfile((prev) => ({
      ...prev,
      cartographySkillActive: typeof next === 'boolean' ? next : !prev.cartographySkillActive,
    }));
  }, []);

  const addMapPin = useCallback((pin: Omit<WorldMapPin, 'id' | 'createdAt'>) => {
    setProfile((prev) => {
      const nextPin: WorldMapPin = {
        ...pin,
        id: `pin_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        createdAt: Date.now(),
      };
      const pins = [nextPin, ...prev.mapPins].slice(0, 60);
      return { ...prev, mapPins: pins };
    });
  }, []);

  const updateMapPin = useCallback((id: string, patch: Partial<Pick<WorldMapPin, 'label' | 'note' | 'icon' | 'color'>>) => {
    setProfile((prev) => ({
      ...prev,
      mapPins: prev.mapPins.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const deleteMapPin = useCallback((id: string) => {
    setProfile((prev) => ({
      ...prev,
      mapPins: prev.mapPins.filter((p) => p.id !== id),
    }));
  }, []);

  const claimTempleBlessing = useCallback((templeId: WorldTempleId): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const temple = WORLD_TEMPLES.find((t) => t.id === templeId);
    if (!temple) return { ok: false, message: isEn ? 'Temple not found.' : 'المعبد غير موجود.' };
    const status = checkTempleQualification(temple, curr.level, curr.avatar.stats, curr.claimedTemples, curr.language);
    if (status.alreadyClaimed) {
      return {
        ok: false,
        message: isEn ? 'Temple blessing already claimed (one-time only).' : 'تم نيل بركة هذا المعبد مسبقاً (مرة واحدة فقط).',
      };
    }
    if (!status.qualified) {
      return {
        ok: false,
        message: isEn
          ? `Requirements unmet: ${status.missing.join(' · ')}`
          : `لم تستوفِ مواصفات المعبد بعد: ${status.missing.join(' · ')}`,
      };
    }
    audioSynth.playAchievementUnlock();
    const rewardTitle = isEn ? temple.rewardTitleEn : temple.rewardTitleAr;
    setProfile((prev) => {
      if (prev.claimedTemples.includes(templeId)) return prev;
      const nextStats = { ...prev.avatar.stats };
      for (const [k, bonus] of Object.entries(temple.rewardStatBonus)) {
        const sk = k as StatKey;
        if (bonus) nextStats[sk] = (nextStats[sk] || 1) + bonus;
      }
      const nextTitles = prev.unlockedTitles.includes(rewardTitle)
        ? prev.unlockedTitles
        : [...prev.unlockedTitles, rewardTitle];
      return {
        ...prev,
        gold: prev.gold + temple.rewardGold,
        guildMarks: prev.guildMarks + temple.rewardMarks,
        claimedTemples: [...prev.claimedTemples, templeId],
        unlockedTitles: nextTitles,
        avatar: {
          ...prev.avatar,
          stats: nextStats,
        },
      };
    });
    return {
      ok: true,
      message: isEn
        ? `Blessed by ${temple.nameEn}! Stats increased & Title "${rewardTitle}" unlocked.`
        : `نلت بركة ${temple.nameAr}! ارتفعت سماتك وفُتح لقب «${rewardTitle}».`,
    };
  }, []);

  const buyDungeonSeal = useCallback((method: 'gold' | 'marks'): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    if (method === 'gold') {
      if (curr.gold < DUNGEON_SEAL_COST_GOLD) {
        return {
          ok: false,
          message: isEn ? `Requires ${DUNGEON_SEAL_COST_GOLD} Gold.` : `تحتاج إلى ${DUNGEON_SEAL_COST_GOLD} ذهب لشراء ختم المغارة.`,
        };
      }
      audioSynth.playReward();
      setProfile((prev) => ({
        ...prev,
        gold: prev.gold - DUNGEON_SEAL_COST_GOLD,
        dungeonKeys: prev.dungeonKeys + 1,
      }));
      return {
        ok: true,
        message: isEn ? 'Purchased +1 Dungeon Entry Seal!' : 'تم شراء +1 ختم دخول المغارات!',
      };
    }
    if (curr.guildMarks < DUNGEON_SEAL_COST_MARKS) {
      return {
        ok: false,
        message: isEn ? `Requires ${DUNGEON_SEAL_COST_MARKS} Guild Marks.` : `تحتاج إلى ${DUNGEON_SEAL_COST_MARKS} أوسمة نقابة.`,
      };
    }
    audioSynth.playReward();
    setProfile((prev) => ({
      ...prev,
      guildMarks: prev.guildMarks - DUNGEON_SEAL_COST_MARKS,
      dungeonKeys: prev.dungeonKeys + 1,
    }));
    return {
      ok: true,
      message: isEn ? 'Exchanged Guild Marks for +1 Dungeon Seal!' : 'تم استبدال الأوسمة بـ +1 ختم دخول المغارات!',
    };
  }, []);

  const restAtInn = useCallback((): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    if (curr.gold < INN_REST_COST_GOLD) {
      return {
        ok: false,
        message: isEn ? `Inn rest costs ${INN_REST_COST_GOLD} Gold.` : `تكلفة الراحة في النُزل ${INN_REST_COST_GOLD} ذهب.`,
      };
    }
    audioSynth.playReward();
    setProfile((prev) => {
      const cap = computeFourBarCapacity({
        stats: prev.avatar.stats,
        bodyLevels: prev.martialBodyLevels,
        unlockedMentalSkills: prev.unlockedMentalSkills,
        mentalSkillLevels: prev.mentalSkillLevels,
        soulArchetypeId: prev.soulArchetypeId,
      }).maxSoul;
      return {
        ...prev,
        gold: prev.gold - INN_REST_COST_GOLD,
        restedMatchesLeft: 3,
        soulEnergy: Math.min(cap, Number(((prev.soulEnergy || 0) + 1).toFixed(2))),
      };
    });
    return {
      ok: true,
      message: isEn
        ? 'Rested! HP, Mana & +1 Soul restored +20% Gold/XP for next 3 battles.'
        : 'تمت الراحة! استعدت 100% دم ومانا و +1 روح مع بركة +20% ذهب وخبرة لـ 3 معارك.',
    };
  }, []);

  const canEnterDungeon = useCallback((dungeonId: DungeonId): { ok: boolean; reason?: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const dg = DUNGEONS[dungeonId];
    if (!dg) return { ok: false, reason: isEn ? 'Dungeon not found.' : 'المغارة غير موجودة.' };
    if (curr.level < dg.requiredLevel) {
      return {
        ok: false,
        reason: isEn
          ? `Requires Level ${dg.requiredLevel}+ (You are Lv.${curr.level}).`
          : `يتطلب المستوى ${dg.requiredLevel}+ للدخول (مستواك الحالي ${curr.level}).`,
      };
    }
    if (curr.dungeonKeys < dg.entryKeyCost) {
      return {
        ok: false,
        reason: isEn
          ? `Requires ${dg.entryKeyCost} Dungeon Seal (Buy in Guild Hall or Armory).`
          : `يتطلب ${dg.entryKeyCost} ختم مغارة (اشترِه من قاعة النقابة أو الترسانة).`,
      };
    }
    return { ok: true };
  }, []);

  const consumeDungeonKeyForEntry = useCallback((dungeonId: DungeonId): boolean => {
    const curr = profileRef.current;
    const dg = DUNGEONS[dungeonId];
    if (!dg || curr.level < dg.requiredLevel || curr.dungeonKeys < dg.entryKeyCost) return false;
    setProfile((prev) => {
      if (prev.dungeonKeys < dg.entryKeyCost) return prev;
      return { ...prev, dungeonKeys: prev.dungeonKeys - dg.entryKeyCost };
    });
    return true;
  }, []);

  const setSelectedDungeon = useCallback((selectedDungeon: DungeonId) => {
    setProfile((prev) => ({ ...prev, selectedDungeon }));
  }, []);

  const setDungeonDifficulty = useCallback((dungeonDifficulty: DungeonDifficulty) => {
    setProfile((prev) => ({ ...prev, dungeonDifficulty }));
  }, []);

  // =====================================================================
  // V0.008 PROGRESSION: AFFINITY, MENTAL TREE, MARTIAL NODES & DEATH LAW
  // =====================================================================

  /**
   * Initial hero creation affinity & birth soul roll (free ONLY before hero creation completes).
   * Post-creation reforging/expansion MUST go through `performInnateAffinityRitual` (100% pure random).
   */
  const rollAffinity = useCallback((_isReroll = false, lckOverride?: number) => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    if (curr.hasCreatedHero && curr.hasRolledAffinity) {
      return {
        ok: false,
        message: isEn
          ? 'Innate Affinity is locked after Hero Creation! Use the Pure Random Ritual Altar with Gold, Rare Materials & Mental Skills.'
          : 'السمة الفطرية مقفلة بعد إنشاء البطل! استخدم مذبح الطقوس العشوائي بالذهب والمواد النادرة والمهارات.',
      };
    }
    const effectiveLck = typeof lckOverride === 'number' ? Math.max(1, lckOverride) : (curr.avatar.stats.lck || 1);
    const rolledSoul = !curr.hasCreatedHero
      ? rollRandomSoulArchetype(effectiveLck)
      : getSoulArchetype(curr.soulArchetypeId);
    const outcome = rollInnateAffinity(effectiveLck, undefined, curr.innateElement, rolledSoul.id);
    audioSynth.playReward();
    setProfile((prev) => {
      const nextForbidden = new Set<ForbiddenElementId>(prev.unlockedForbiddenElements);
      if (outcome.isForbiddenBirth) {
        nextForbidden.add(outcome.innateElement as ForbiddenElementId);
      }
      if (outcome.bonusForbiddenSpark) {
        nextForbidden.add(outcome.bonusForbiddenSpark);
      }
      const nextCap = computeFourBarCapacity({
        stats: prev.avatar.stats,
        bodyLevels: prev.martialBodyLevels,
        unlockedMentalSkills: prev.unlockedMentalSkills,
        mentalSkillLevels: prev.mentalSkillLevels,
        soulArchetypeId: rolledSoul.id,
      }).maxSoul;
      return {
        ...prev,
        soulArchetypeId: rolledSoul.id,
        hasRolledSoul: true,
        soulEnergy: !prev.hasCreatedHero ? nextCap : Math.min(prev.soulEnergy, nextCap),
        innateElement: outcome.innateElement,
        innateElements: [outcome.innateElement],
        weakElement: outcome.weakElement,
        hasRolledAffinity: true,
        affinityRollCount: (prev.affinityRollCount || 0) + 1,
        unlockedForbiddenElements: Array.from(nextForbidden),
        auraMasteryElement: prev.auraMasteryElement || outcome.innateElement,
      };
    });
    return {
      ok: true,
      outcome,
      soulDef: rolledSoul,
      message: outcome.isForbiddenBirth
        ? isEn
          ? `RARE FORBIDDEN BIRTH! ${MATRIX_ELEMENTS[outcome.innateElement].nameEn} + ${rolledSoul.nameEn}`
          : `ولادة محرّمة نادرة! ${MATRIX_ELEMENTS[outcome.innateElement].nameAr} · ${rolledSoul.nameAr}`
        : isEn
          ? `Awakened: ${MATRIX_ELEMENTS[outcome.innateElement].nameEn} · ${rolledSoul.nameEn}!`
          : `تم إيقاظ: ${MATRIX_ELEMENTS[outcome.innateElement].nameAr} · ${rolledSoul.nameAr}!`,
    };
  }, []);

  /**
   * Innate Affinity Ritual (1 -> 5 Traits & Post-Creation Reforge):
   * 100% Pure Random Lottery across ALL 12 Matrix Elements (including rare Forbidden Elements!).
   * No manual element picking — luck and Birth Soul Archetype influence Forbidden drop rates.
   */
  const performInnateAffinityRitual = useCallback(
    (mode: 'reforge' | 'expand'): { ok: boolean; succeeded?: boolean; rolledElement?: MatrixElementId; message: string } => {
      const curr = profileRef.current;
      const isEn = curr.language === 'en';
      const currentInnates: MatrixElementId[] =
        curr.innateElements && curr.innateElements.length > 0 ? curr.innateElements : [curr.innateElement];

      if (mode === 'expand' && currentInnates.length >= INNATE_MAX_TRAITS) {
        return {
          ok: false,
          message: isEn
            ? 'You have already awakened all 5 Innate Affinity slots (Quintuple Zenith)!'
            : 'وصلت بالفعل للحد الأقصى الخماسي للسمات الفطرية (5/5)!',
        };
      }

      const req = getInnateRitualRequirement(mode, {
        innateElements: currentInnates,
        level: curr.level,
        ritualAttempts: curr.ritualAttempts,
        unlockedMentalSkills: curr.unlockedMentalSkills,
        unlockedBlueprintNodes: curr.unlockedBlueprintNodes,
        stats: curr.avatar.stats,
      });

      if (curr.gold < req.goldCost) {
        return {
          ok: false,
          message: isEn ? `Requires ${req.goldCost} Gold.` : `الطقس يتطلب ${req.goldCost} ذهب.`,
        };
      }

      for (const [matId, qtyNeeded] of Object.entries(req.materials)) {
        if (qtyNeeded <= 0) continue;
        const have = (curr.physicalBagItems[matId] || 0) + (curr.spatialStorageItems[matId] || 0);
        if (have < qtyNeeded) {
          return {
            ok: false,
            message: isEn
              ? `Insufficient rare materials (${matId}: ${have}/${qtyNeeded}).`
              : `المواد النادرة غير كافية (${matId}: ${have}/${qtyNeeded}).`,
          };
        }
      }

      for (const mId of req.requiredMentalSkills) {
        if (!curr.unlockedMentalSkills.includes(mId as MentalSkillId)) {
          const def = MENTAL_SKILLS_MAP[mId as MentalSkillId];
          return {
            ok: false,
            message: isEn
              ? `Requires Mental Skill: ${def?.nameEn || mId}`
              : `يتطلب مهارة ذهنية: ${def?.nameAr || mId}`,
          };
        }
      }

      if (curr.unlockedBlueprintNodes.length < req.minBlueprintNodes) {
        return {
          ok: false,
          message: isEn
            ? `Requires ${req.minBlueprintNodes} unlocked Blueprint/Scroll nodes (${curr.unlockedBlueprintNodes.length}/${req.minBlueprintNodes}).`
            : `يتطلب فتح ${req.minBlueprintNodes} عقدة/لفيفة (${curr.unlockedBlueprintNodes.length}/${req.minBlueprintNodes}).`,
        };
      }

      if (curr.level < req.minLevel) {
        return {
          ok: false,
          message: isEn ? `Requires Hero Lv.${req.minLevel}.` : `يتطلب مستوى البطل ${req.minLevel}.`,
        };
      }

      for (const [sk, minVal] of Object.entries(req.minStats)) {
        const curVal = curr.avatar.stats[sk as StatKey] || 1;
        if (curVal < (minVal || 1)) {
          return {
            ok: false,
            message: isEn
              ? `Requires ${sk.toUpperCase()} ≥ ${minVal} (currently ${curVal}).`
              : `يتطلب السمة ${sk.toUpperCase()} ≥ ${minVal} (الحالي ${curVal}).`,
          };
        }
      }

      // 100% Pure Random Lottery across ALL 12 Matrix Elements (no manual choice!)
      const pool = mode === 'expand'
        ? ALL_MATRIX_ELEMENT_IDS.filter((el) => !currentInnates.includes(el))
        : ALL_MATRIX_ELEMENT_IDS;
      const targetEl: MatrixElementId = rollRandomMatrixElementFromPool(
        pool,
        curr.avatar.stats.lck || 1,
        curr.soulArchetypeId,
        mode === 'reforge' ? currentInnates[0] : undefined
      );

      // Roll success vs Backlash risk!
      const roll = Math.random() * 100;
      const succeeded = roll <= req.successChancePct;

      if (!succeeded) {
        audioSynth.playKo();
      } else {
        audioSynth.playAchievementUnlock();
      }

      setProfile((prev) => {
        let nextBag = { ...prev.physicalBagItems };
        let nextSpatial = { ...prev.spatialStorageItems };
        for (const [matId, qtyNeeded] of Object.entries(req.materials)) {
          if (qtyNeeded > 0) {
            const res = deductFromContainers(nextBag, nextSpatial, matId, qtyNeeded, true);
            nextBag = res.bagItems;
            nextSpatial = res.spatialItems;
          }
        }
        const synced = syncStorageTotals(nextBag, nextSpatial);
        if (!succeeded) {
          return {
            ...prev,
            gold: Math.max(0, prev.gold - req.goldCost),
            ritualAttempts: (prev.ritualAttempts || 0) + 1,
            physicalBagItems: nextBag,
            spatialStorageItems: nextSpatial,
            consumables: synced.consumables,
            gatheredResources: synced.gatheredResources,
          };
        }

        const prevList: MatrixElementId[] =
          prev.innateElements && prev.innateElements.length > 0 ? [...prev.innateElements] : [prev.innateElement];
        const nextList: MatrixElementId[] =
          mode === 'expand'
            ? Array.from(new Set([...prevList, targetEl])).slice(0, INNATE_MAX_TRAITS)
            : [targetEl, ...prevList.slice(1)];

        const primaryEl: MatrixElementId = nextList[0];
        const nextForbidden =
          MATRIX_ELEMENTS[targetEl]?.tier === 'forbidden' && !prev.unlockedForbiddenElements.includes(targetEl as ForbiddenElementId)
            ? [...prev.unlockedForbiddenElements, targetEl as ForbiddenElementId]
            : prev.unlockedForbiddenElements;

        return {
          ...prev,
          gold: Math.max(0, prev.gold - req.goldCost),
          ritualAttempts: (prev.ritualAttempts || 0) + 1,
          innateElement: primaryEl,
          innateElements: nextList,
          weakElement: getOpposingWeakElement(primaryEl),
          unlockedForbiddenElements: nextForbidden,
          unlockedBlueprintNodes: Array.from(new Set([...prev.unlockedBlueprintNodes, `root:${targetEl}`])),
          auraMasteryElement: targetEl,
          physicalBagItems: nextBag,
          spatialStorageItems: nextSpatial,
          consumables: synced.consumables,
          gatheredResources: synced.gatheredResources,
        };
      });

      const elName = isEn ? MATRIX_ELEMENTS[targetEl].nameEn : MATRIX_ELEMENTS[targetEl].nameAr;
      const isForbiddenDrop = MATRIX_ELEMENTS[targetEl].tier === 'forbidden';
      if (!succeeded) {
        return {
          ok: true,
          succeeded: false,
          message: isEn
            ? `Ritual Backlash (${Math.round(roll)}% > ${req.successChancePct}%)! Gold & materials consumed, but your Innate Core held.`
            : `ارتداد الطقس (${Math.round(roll)}% > ${req.successChancePct}%)! فُقد الذهب والمواد دون انعقاد السمة.`,
        };
      }
      return {
        ok: true,
        succeeded: true,
        rolledElement: targetEl,
        message:
          mode === 'expand'
            ? isEn
              ? `Fate Rolled ${isForbiddenDrop ? '[FORBIDDEN] ' : ''}${elName}! Bonded Slot #${currentInnates.length + 1}/5!`
              : `أسفرت القرعة عن ${isForbiddenDrop ? '[عنصر محرّم] ' : ''}${elName}! تم فتح السمة (${currentInnates.length + 1}/5)!`
            : isEn
              ? `Reforge Lottery Rolled ${isForbiddenDrop ? '[FORBIDDEN] ' : ''}${elName}! Primary Core transformed!`
              : `أسفرت قرعة إعادة الصياغة عن ${isForbiddenDrop ? '[عنصر محرّم] ' : ''}${elName}!`,
      };
    },
    []
  );

  const unlockOrUpgradeMentalSkill = useCallback((skillId: MentalSkillId): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const def = MENTAL_SKILLS_MAP[skillId];
    if (!def) return { ok: false, message: isEn ? 'Skill not found.' : 'المهارة غير موجودة.' };

    const isUnlocked = curr.unlockedMentalSkills.includes(skillId);
    if (!isUnlocked) {
      const check = canUnlockMentalSkill(skillId, curr.unlockedMentalSkills, curr.avatar.stats, curr.gold, curr.guildMarks);
      if (!check.ok) {
        return { ok: false, message: isEn ? check.reasonEn : check.reasonAr };
      }
      audioSynth.playReward();
      setProfile((prev) => {
        if (prev.unlockedMentalSkills.includes(skillId)) return prev;
        const nextForbidden = def.elementId && ['light', 'darkness', 'space', 'time', 'wood', 'metal'].includes(def.elementId)
          ? Array.from(new Set([...prev.unlockedForbiddenElements, def.elementId as ForbiddenElementId]))
          : prev.unlockedForbiddenElements;
        return {
          ...prev,
          gold: Math.max(0, prev.gold - def.costGold),
          guildMarks: Math.max(0, prev.guildMarks - def.costMarks),
          unlockedMentalSkills: [...prev.unlockedMentalSkills, skillId],
          mentalSkillLevels: { ...prev.mentalSkillLevels, [skillId]: 1 },
          unlockedForbiddenElements: nextForbidden,
          auraMasteryElement: skillId === 'aura_mastery' && !prev.auraMasteryElement ? prev.innateElement : prev.auraMasteryElement,
        };
      });
      return {
        ok: true,
        message: isEn ? `Unlocked ${def.nameEn}!` : `تم فتح ${def.nameAr}!`,
      };
    }

    const curLv = curr.mentalSkillLevels[skillId] || 1;
    if (curLv >= def.maxLevel) {
      return { ok: false, message: isEn ? 'Already at max mastery level.' : 'وصلت لأقصى مستوى إتقان.' };
    }
    const upGold = Math.round(def.costGold * (0.7 + curLv * 0.45));
    const upMarks = def.costMarks > 0 ? Math.max(1, Math.round(def.costMarks * 0.6)) : 0;
    if (curr.gold < upGold || curr.guildMarks < upMarks) {
      return {
        ok: false,
        message: isEn ? `Requires ${upGold} Gold${upMarks ? ` & ${upMarks} Marks` : ''}.` : `تحتاج ${upGold} ذهب${upMarks ? ` و ${upMarks} وسام` : ''}.`,
      };
    }
    audioSynth.playReward();
    setProfile((prev) => ({
      ...prev,
      gold: Math.max(0, prev.gold - upGold),
      guildMarks: Math.max(0, prev.guildMarks - upMarks),
      mentalSkillLevels: { ...prev.mentalSkillLevels, [skillId]: (prev.mentalSkillLevels[skillId] || 1) + 1 },
    }));
    return {
      ok: true,
      message: isEn ? `Upgraded ${def.nameEn} to Lv.${curLv + 1}!` : `تمت ترقية ${def.nameAr} للمستوى ${curLv + 1}!`,
    };
  }, []);

  const toggleManaBreathing = useCallback((forced?: boolean) => {
    setProfile((prev) => {
      if (!prev.unlockedMentalSkills.includes('mana_sensing')) return prev;
      return {
        ...prev,
        manaBreathingEnabled: typeof forced === 'boolean' ? forced : !prev.manaBreathingEnabled,
      };
    });
  }, []);

  const toggleEyeOfTruth = useCallback((forced?: boolean) => {
    setProfile((prev) => {
      if (!prev.unlockedMentalSkills.includes('eye_of_truth')) return prev;
      return {
        ...prev,
        eyeOfTruthEnabled: typeof forced === 'boolean' ? forced : !prev.eyeOfTruthEnabled,
      };
    });
  }, []);

  const setAuraMasteryElement = useCallback((el: MatrixElementId | null) => {
    setProfile((prev) => ({ ...prev, auraMasteryElement: el }));
  }, []);

  const upgradeMartialBodyPart = useCallback((partId: BodyPartId): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const def = BODY_PARTS_MAP[partId];
    if (!def) return { ok: false, message: isEn ? 'Body part not found.' : 'الجزء غير موجود.' };
    const lv = curr.martialBodyLevels[partId] || 1;
    const costGold = Math.round(90 + lv * 85);
    if (curr.gold < costGold) {
      return { ok: false, message: isEn ? `Requires ${costGold} Gold.` : `التدريب يتطلب ${costGold} ذهب.` };
    }
    audioSynth.playReward();
    setProfile((prev) => ({
      ...prev,
      gold: Math.max(0, prev.gold - costGold),
      martialBodyLevels: { ...prev.martialBodyLevels, [partId]: (prev.martialBodyLevels[partId] || 1) + 1 },
    }));
    return {
      ok: true,
      message: isEn ? `${def.nameEn} trained to Lv.${lv + 1}!` : `تم تدريب ${def.nameAr} إلى المستوى ${lv + 1}!`,
    };
  }, []);

  const saveCustomMartialCombo = useCallback((combo: MartialComboSlot, equipAtSlotIndex?: 0 | 1 | 2) => {
    audioSynth.playDailyClaim();
    setProfile((prev) => {
      const existingIdx = prev.customMartialCombos.findIndex((c) => c.id === combo.id);
      const nextCombos =
        existingIdx >= 0
          ? prev.customMartialCombos.map((c, i) => (i === existingIdx ? combo : c))
          : [...prev.customMartialCombos, combo];
      const nextSlots = [...prev.equippedMartialSlotIds] as [string, string, string];
      if (typeof equipAtSlotIndex === 'number') {
        nextSlots[equipAtSlotIndex] = combo.id;
      }
      return {
        ...prev,
        customMartialCombos: nextCombos,
        equippedMartialSlotIds: nextSlots,
      };
    });
  }, []);

  const equipMartialComboSlot = useCallback((slotIndex: 0 | 1 | 2, comboId: string) => {
    audioSynth.playRollCombo();
    setProfile((prev) => {
      const next = [...prev.equippedMartialSlotIds] as [string, string, string];
      next[slotIndex] = comboId;
      return { ...prev, equippedMartialSlotIds: next };
    });
  }, []);

  const syncSoulEnergy = useCallback((nextSoul: number) => {
    setProfile((prev) => {
      const cap = computeFourBarCapacity({
        stats: prev.avatar.stats,
        bodyLevels: prev.martialBodyLevels,
        unlockedMentalSkills: prev.unlockedMentalSkills,
        mentalSkillLevels: prev.mentalSkillLevels,
        soulArchetypeId: prev.soulArchetypeId,
      }).maxSoul;
      const clamped = Math.max(0, Math.min(cap, Number(nextSoul.toFixed(4))));

      // Trigger 27-Hour Soul Freeze ONLY when hitting total Soul exhaustion (0) without Active Soul Recovery or Endless Regen
      if (clamped <= 0.0001) {
        const recProfile = computeSoulRecoverySpeedMultiplier(
          prev.soulArchetypeId,
          prev.unlockedMentalSkills
        );
        if (!recProfile.canBypassLockout && (!prev.soulFreezeUntil || Date.now() >= prev.soulFreezeUntil)) {
          const now = Date.now();
          return {
            ...prev,
            soulEnergy: 0,
            soulFrozenAt: now,
            soulFreezeUntil: now + recProfile.effectiveDurationMs,
            soulFreezeDurationMs: recProfile.effectiveDurationMs,
          };
        }
      }

      if (Math.abs(clamped - prev.soulEnergy) < 0.001) return prev;
      return { ...prev, soulEnergy: clamped };
    });
  }, []);

  const triggerSoulFreezeNow = useCallback(() => {
    setProfile((prev) => {
      const recProfile = computeSoulRecoverySpeedMultiplier(
        prev.soulArchetypeId,
        prev.unlockedMentalSkills
      );
      if (recProfile.canBypassLockout) {
        return { ...prev, soulEnergy: 0 };
      }
      const now = Date.now();
      return {
        ...prev,
        soulEnergy: 0,
        soulFrozenAt: now,
        soulFreezeUntil: now + recProfile.effectiveDurationMs,
        soulFreezeDurationMs: recProfile.effectiveDurationMs,
      };
    });
  }, []);

  const useSoulRecoveryConsumable = useCallback(
    (itemId: 'soul_elixir' | 'phoenix_soul_crystal'): { ok: boolean; message: string } => {
      const curr = profileRef.current;
      const isEn = curr.language === 'en';
      const have = (curr.physicalBagItems[itemId] || 0) + (curr.spatialStorageItems[itemId] || 0);
      if (have <= 0) {
        return {
          ok: false,
          message: isEn ? 'You do not have this Soul item in your bag or storage.' : 'لا تملك هذا الترياق الروحي في الحقيبة أو المخزن.',
        };
      }
      audioSynth.playReward();
      const reductionMs = 6 * 60 * 60 * 1000;
      const syncNow = Date.now();
      const willFree =
        itemId === 'phoenix_soul_crystal' ||
        Boolean(curr.soulFreezeUntil && curr.soulFreezeUntil - reductionMs <= syncNow);
      setProfile((prev) => {
        const res = deductFromContainers(prev.physicalBagItems, prev.spatialStorageItems, itemId, 1, true);
        if (res.deducted <= 0) return prev;
        const synced = syncStorageTotals(res.bagItems, res.spatialItems);
        const cap = computeFourBarCapacity({
          stats: prev.avatar.stats,
          bodyLevels: prev.martialBodyLevels,
          unlockedMentalSkills: prev.unlockedMentalSkills,
          mentalSkillLevels: prev.mentalSkillLevels,
          soulArchetypeId: prev.soulArchetypeId,
        }).maxSoul;

        if (itemId === 'phoenix_soul_crystal') {
          return {
            ...prev,
            physicalBagItems: res.bagItems,
            spatialStorageItems: res.spatialItems,
            consumables: synced.consumables,
            gatheredResources: synced.gatheredResources,
            soulFrozenAt: null,
            soulFreezeUntil: null,
            soulFreezeDurationMs: SOUL_FREEZE_BASE_MS,
            soulEnergy: cap,
          };
        }

        // soul_elixir: shaves 6h off remaining freeze & restores +1.5 Soul
        const now = Date.now();
        const nextUntil = prev.soulFreezeUntil ? prev.soulFreezeUntil - reductionMs : null;
        if (nextUntil && nextUntil <= now) {
          return {
            ...prev,
            physicalBagItems: res.bagItems,
            spatialStorageItems: res.spatialItems,
            consumables: synced.consumables,
            gatheredResources: synced.gatheredResources,
            soulFrozenAt: null,
            soulFreezeUntil: null,
            soulFreezeDurationMs: SOUL_FREEZE_BASE_MS,
            soulEnergy: cap,
          };
        }
        return {
          ...prev,
          physicalBagItems: res.bagItems,
          spatialStorageItems: res.spatialItems,
          consumables: synced.consumables,
          gatheredResources: synced.gatheredResources,
          soulFreezeUntil: nextUntil,
          soulEnergy: nextUntil ? prev.soulEnergy : Math.min(cap, Number((prev.soulEnergy + 1.5).toFixed(2))),
        };
      });

      if (willFree) {
        return {
          ok: true,
          message: isEn
            ? 'Soul Freeze shattered! Soul restored to 100%.'
            : 'تم تحطيم تجمد الروح واستعادة طاقة الروح 100% بالكامل!',
        };
      }
      return {
        ok: true,
        message: isEn
          ? 'Consumed Soul Elixir: -6h Freeze / +1.5 Soul!'
          : 'تم شرب إكسير الروح: تقليص 6 ساعات من التجمد أو استعادة +1.5 روح!',
      };
    },
    []
  );

  const restoreSoulByRestOrVictory = useCallback((amount: number) => {
    setProfile((prev) => {
      const cap = computeFourBarCapacity({
        stats: prev.avatar.stats,
        bodyLevels: prev.martialBodyLevels,
        unlockedMentalSkills: prev.unlockedMentalSkills,
        mentalSkillLevels: prev.mentalSkillLevels,
        soulArchetypeId: prev.soulArchetypeId,
      }).maxSoul;
      return { ...prev, soulEnergy: Math.min(cap, Number((prev.soulEnergy + amount).toFixed(2))) };
    });
  }, []);

  // =====================================================================
  // MULTI-ACCOUNT CHARACTER SLOT MANAGER (Create / Switch / Delete / Reset)
  // =====================================================================

  const switchCharacterAccount = useCallback((slotId: string): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const currentId = curr.accountId || activeAccountIdRef.current;
    if (slotId === currentId) {
      return { ok: true, message: isEn ? 'Already active.' : 'هذا الحساب نشط بالفعل.' };
    }
    saveSlotProfile(currentId, curr);
    const loaded = loadSlotProfile(slotId);
    if (!loaded) {
      return { ok: false, message: isEn ? 'Account slot not found.' : 'تعذر العثور على ملف الشخصية.' };
    }
    setActiveAccountId(slotId);
    setProfile(loaded);
    audioSynth.playReward();
    return {
      ok: true,
      message: isEn
        ? `Switched to hero: ${loaded.avatar.name}!`
        : `تم التبديل إلى حساب البطل: ${loaded.avatar.name}!`,
    };
  }, []);

  const createNewCharacterAccount = useCallback((): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const currentSlots = readAccountSlotsIndex();
    if (currentSlots.length >= MAX_CHARACTER_SLOTS) {
      return {
        ok: false,
        message: isEn
          ? `Maximum ${MAX_CHARACTER_SLOTS} character slots reached. Delete a slot first.`
          : `وصلت للحد الأقصى (${MAX_CHARACTER_SLOTS} شخصيات). احذف حساباً قديماً أولاً.`,
      };
    }
    const currentId = curr.accountId || activeAccountIdRef.current;
    saveSlotProfile(currentId, curr);

    const newId = createAccountSlotId();
    const fresh = createInitialProfile(newId);
    fresh.language = curr.language;
    fresh.systemTheme = curr.systemTheme;
    fresh.quality = curr.quality;
    fresh.renderEngine = curr.renderEngine;
    fresh.deviceMode = curr.deviceMode;
    fresh.landscapeLocked = curr.landscapeLocked;
    fresh.soundEnabled = curr.soundEnabled;

    saveSlotProfile(newId, fresh);
    const updatedIndex = [...currentSlots.filter((s) => s.id !== newId), buildSlotMeta(fresh, newId)];
    writeAccountSlotsIndex(updatedIndex);
    setAccountSlots(updatedIndex);
    setActiveAccountId(newId);
    setProfile(fresh);
    audioSynth.playAchievementUnlock();
    return {
      ok: true,
      message: isEn ? 'New character slot initialized!' : 'تم فتح حساب شخصية جديد! ابدأ بتأسيس بطلك.',
    };
  }, []);

  const deleteCharacterAccount = useCallback((slotId: string): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const currentSlots = readAccountSlotsIndex();
    try {
      localStorage.removeItem(`${ACCOUNT_SLOT_PREFIX}${slotId}`);
    } catch {
      // ignore
    }
    const remaining = currentSlots.filter((s) => s.id !== slotId);
    if (remaining.length === 0) {
      // Deleting the last remaining slot resets cleanly into a brand new Slot 1 hero creation
      const freshId = 'slot_1';
      const fresh = createInitialProfile(freshId);
      fresh.language = curr.language;
      fresh.systemTheme = curr.systemTheme;
      fresh.quality = curr.quality;
      fresh.renderEngine = curr.renderEngine;
      fresh.deviceMode = curr.deviceMode;
      fresh.soundEnabled = curr.soundEnabled;
      saveSlotProfile(freshId, fresh);
      const nextMeta = [buildSlotMeta(fresh, freshId)];
      writeAccountSlotsIndex(nextMeta);
      setAccountSlots(nextMeta);
      setActiveAccountId(freshId);
      setProfile(fresh);
      return {
        ok: true,
        message: isEn
          ? 'Character deleted! Starting a fresh hero from scratch.'
          : 'تم حذف الشخصية بنجاح — يمكنك الآن إنشاء بطل جديد من البداية.',
      };
    }

    writeAccountSlotsIndex(remaining);
    setAccountSlots(remaining);
    const activeNow = curr.accountId || activeAccountIdRef.current;
    if (activeNow === slotId) {
      const nextTarget = loadSlotProfile(remaining[0].id) || createInitialProfile(remaining[0].id);
      setActiveAccountId(remaining[0].id);
      setProfile(nextTarget);
    }
    return {
      ok: true,
      message: isEn ? 'Character slot deleted.' : 'تم حذف حساب الشخصية بنجاح.',
    };
  }, []);

  const resetCurrentAccountToScratch = useCallback((): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const currentId = curr.accountId || activeAccountIdRef.current || 'slot_1';
    const fresh = createInitialProfile(currentId);
    fresh.language = curr.language;
    fresh.systemTheme = curr.systemTheme;
    fresh.quality = curr.quality;
    fresh.renderEngine = curr.renderEngine;
    fresh.displaySettings = curr.displaySettings;
    fresh.deviceMode = curr.deviceMode;
    fresh.landscapeLocked = curr.landscapeLocked;
    fresh.soundEnabled = curr.soundEnabled;
    fresh.keyBindings = curr.keyBindings;
    fresh.hudConfig = curr.hudConfig;
    saveSlotProfile(currentId, fresh);
    setProfile(fresh);
    audioSynth.playRollCombo();
    return {
      ok: true,
      message: isEn
        ? 'Hero reset to scratch! Design your new identity.'
        : 'تمت إعادة الحساب إلى البداية بنجاح!',
    };
  }, []);

  /**
   * ZONE-AWARE DEATH PENALTY & CORE HALVING ENGINE:
   * - safe_no_loss: Safe Village / friendly duel -> 0% stat loss.
   * - dungeon_awaken: Trial Dungeons -> 0% stat loss, wakes at dungeon entrance until cleared.
   * - wilds_half_core: Wilds / Bosses -> Halves gained attribute points above base 1:
   *     nextStat = 1 + Math.floor((stat - 1) / 2).
   *     Once all 8 stats reach 1 -> sets Last Spark Warning.
   *     If killed WHILE already at minimum floor (all 8 stats === 1) -> TRUE RESET (العودة من الصفر)!
   */
  const applyDeathPenalty = useCallback((rule: ZoneDeathRule): DeathPenaltyResult => {
    const curr = profileRef.current;
    const prevStats: AvatarStats = { ...curr.avatar.stats };

    if (rule === 'safe_no_loss' || rule === 'dungeon_awaken') {
      const result: DeathPenaltyResult = {
        rule,
        trueResetTriggered: false,
        lastSparkActive: curr.lastSparkWarning,
        statsLostTotal: 0,
        goldLost: 0,
        previousStats: prevStats,
        nextStats: prevStats,
        timestamp: Date.now(),
      };
      setProfile((prev) => ({
        ...prev,
        deathCount: (prev.deathCount || 0) + 1,
        lastDeathPenalty: result,
      }));
      return result;
    }

    // Check if hero is ALREADY at absolute minimum floor (all 8 stats === 1)
    const keys: StatKey[] = ['str', 'agi', 'vit', 'int', 'def', 'dex', 'spr', 'lck'];
    const totalAboveMin = keys.reduce((sum, k) => sum + Math.max(0, (prevStats[k] || 1) - 1), 0);

    if (totalAboveMin === 0 && curr.lastSparkWarning) {
      // TRUE RESET (العودة من الصفر)
      const fresh = createInitialProfile(curr.accountId || activeAccountIdRef.current || 'slot_1');
      const resetResult: DeathPenaltyResult = {
        rule,
        trueResetTriggered: true,
        lastSparkActive: false,
        statsLostTotal: 0,
        goldLost: curr.gold,
        previousStats: prevStats,
        nextStats: { ...fresh.avatar.stats },
        timestamp: Date.now(),
      };
      setProfile((prev) => ({
        ...fresh,
        accountId: prev.accountId || fresh.accountId,
        // Preserve player UI/device/control customizations & identity flag cleanly
        hasCreatedHero: true,
        hasSeenIntro: true,
        language: prev.language,
        systemTheme: prev.systemTheme,
        quality: prev.quality,
        renderEngine: prev.renderEngine,
        displaySettings: prev.displaySettings,
        cameraView: prev.cameraView,
        deviceMode: prev.deviceMode,
        landscapeLocked: prev.landscapeLocked,
        soundEnabled: prev.soundEnabled,
        keyBindings: prev.keyBindings,
        hudConfig: prev.hudConfig,
        avatar: {
          ...prev.avatar,
          stats: { ...fresh.avatar.stats },
        },
        hasRolledAffinity: false,
        hasRolledSoul: true,
        soulFrozenAt: null,
        soulFreezeUntil: null,
        trueResetCount: (prev.trueResetCount || 0) + 1,
        deathCount: (prev.deathCount || 0) + 1,
        lastSparkWarning: false,
        lastDeathPenalty: resetResult,
      }));
      return resetResult;
    }

    // Halve all gained attribute points above base 1
    const nextStats: AvatarStats = { ...prevStats };
    let statsLostTotal = 0;
    for (const k of keys) {
      const gained = Math.max(0, (prevStats[k] || 1) - 1);
      const nextVal = 1 + Math.floor(gained / 2);
      statsLostTotal += (prevStats[k] || 1) - nextVal;
      nextStats[k] = nextVal;
    }
    const nextAboveMin = keys.reduce((sum, k) => sum + Math.max(0, nextStats[k] - 1), 0);
    const nextLastSpark = nextAboveMin === 0;
    const goldLost = Math.floor(curr.gold * 0.25);

    const penaltyResult: DeathPenaltyResult = {
      rule,
      trueResetTriggered: false,
      lastSparkActive: nextLastSpark,
      statsLostTotal,
      goldLost,
      previousStats: prevStats,
      nextStats,
      timestamp: Date.now(),
    };

    setProfile((prev) => {
      const nextCap = computeFourBarCapacity({
        stats: nextStats,
        bodyLevels: prev.martialBodyLevels,
        unlockedMentalSkills: prev.unlockedMentalSkills,
        mentalSkillLevels: prev.mentalSkillLevels,
        soulArchetypeId: prev.soulArchetypeId,
      }).maxSoul;
      return {
        ...prev,
        gold: Math.max(0, prev.gold - goldLost),
        unspentStatPoints: Math.floor((prev.unspentStatPoints || 0) / 2),
        soulEnergy: Math.min(prev.soulEnergy, nextCap),
        avatar: { ...prev.avatar, stats: nextStats },
        lastSparkWarning: nextLastSpark,
        deathCount: (prev.deathCount || 0) + 1,
        lastDeathPenalty: penaltyResult,
      };
    });

    return penaltyResult;
  }, []);

  const buyBlueprintScroll = useCallback((nodeKey: string): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const catalog = getAllBlueprintCatalogEntries();
    const entry = catalog.find((e) => e.nodeKey === nodeKey);
    if (!entry) {
      return { ok: false, message: isEn ? 'Scroll not found.' : 'اللفيفة غير موجودة.' };
    }
    if (curr.unlockedBlueprintNodes.includes(nodeKey)) {
      return { ok: false, message: isEn ? 'You already know this node!' : 'تملك هذه العقدة بالفعل في مكتبتك!' };
    }
    const costGold = entry.scrollCostGold || 180;
    const costMarks = entry.scrollCostMarks || 0;
    if (curr.gold < costGold || curr.guildMarks < costMarks) {
      return {
        ok: false,
        message: isEn
          ? `Requires ${costGold}G${costMarks > 0 ? ` + ${costMarks} Marks` : ''}.`
          : `تحتاج إلى ${costGold} ذهب${costMarks > 0 ? ` و ${costMarks} وسام` : ''}.`,
      };
    }

    audioSynth.playAchievementUnlock();
    setProfile((prev) => ({
      ...prev,
      gold: Math.max(0, prev.gold - costGold),
      guildMarks: Math.max(0, prev.guildMarks - costMarks),
      unlockedBlueprintNodes: Array.from(new Set([...prev.unlockedBlueprintNodes, nodeKey])),
    }));
    return {
      ok: true,
      message: isEn
        ? `Learned Blueprint Node: ${entry.titleEn}!`
        : `تم تعلّم عقدة المخطط: «${entry.titleAr}»!`,
    };
  }, []);

  const compileAndSaveBlueprint = useCallback(
    (graph: SkillBlueprintGraph, equipSlotIndex: 0 | 1 | 2 | 3 = 0): { ok: boolean; message: string; skillId?: PowerId } => {
      const curr = profileRef.current;
      const isEn = curr.language === 'en';
      const maxAllowedNodes = 6 + Math.floor(curr.unlockedNetworkNodes.length / 4);
      const compiled = compileSkillBlueprint(graph, curr.avatar.stats, maxAllowedNodes);
      if (!compiled.ok) {
        return {
          ok: false,
          message: isEn ? (compiled.errorEn || 'Blueprint failed validation.') : (compiled.errorAr || 'فشل تصريف المخطط.'),
        };
      }

      const forgeGoldCost = getBlueprintForgeCostGold(curr, graph.nodes.length);
      if (curr.gold < forgeGoldCost) {
        return {
          ok: false,
          message: isEn
            ? `Requires ${forgeGoldCost} Gold to compile & materialize this Blueprint.`
            : `تحتاج إلى ${forgeGoldCost} ذهب لتصريف وتجسيد هذا المخطط.`,
        };
      }

      const safeSlot = Math.min(Math.max(0, equipSlotIndex), Math.max(0, curr.unlockedSkillSlots - 1)) as 0 | 1 | 2 | 3;
      const forged = buildCustomSkillFromBlueprint(graph, compiled);

      audioSynth.playAchievementUnlock();
      setProfile((prev) => {
        const decks = (
          prev.avatar.combatDecks && prev.avatar.combatDecks.length > 0
            ? prev.avatar.combatDecks
            : buildDefaultCombatDecks(prev.avatar.powerSlots, prev.avatar.secondaryPowerSlots || prev.avatar.powerSlots)
        ).map((d) => ({ ...d, powerSlots: [...d.powerSlots] as PowerSlots }));
        const activeIdx = Math.max(
          0,
          decks.findIndex((d) => d.id === prev.avatar.activeCombatDeckId)
        );
        decks[activeIdx].powerSlots[safeSlot] = forged.id;
        const nextDeck0 = decks[0].powerSlots;
        const nextDeck1 = decks[1]?.powerSlots || prev.avatar.secondaryPowerSlots || nextDeck0;
        const savedList = [graph, ...prev.savedBlueprints.filter((b) => b.id !== graph.id)].slice(0, 20);
        return {
          ...prev,
          gold: Math.max(0, prev.gold - forgeGoldCost),
          customSkills: [forged, ...prev.customSkills].slice(0, 24),
          unlockedPowers: Array.from(new Set([...prev.unlockedPowers, forged.id])),
          powerLevels: { ...prev.powerLevels, [forged.id]: 1 },
          savedBlueprints: savedList,
          avatar: {
            ...prev.avatar,
            combatDecks: decks,
            powerSlots: nextDeck0,
            secondaryPowerSlots: nextDeck1,
            powerId: nextDeck0[0],
            secondaryPowerId: nextDeck0[1],
          },
        };
      });

      return {
        ok: true,
        skillId: forged.id,
        message: isEn
          ? `Compiled "${forged.name}" and equipped to slot [${['Q', 'R', 'Z', 'X'][safeSlot]}]!`
          : `تم تصريف «${forged.name}» وتجهيزها في الخانة [${['Q', 'R', 'Z', 'X'][safeSlot]}]!`,
      };
    },
    []
  );

  const dismantleSkill = useCallback((powerId: PowerId): { ok: boolean; message: string; extractedKeys?: string[] } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';

    if ((powerId as string) === 'vitality_root') {
      return {
        ok: false,
        message: isEn
          ? 'Vitality Root is a locked core skill and cannot be dismantled.'
          : '«جذر تعويض الحياة» عقدة أساس مغلقة ولا يمكن تفكيكها!',
      };
    }

    if (!curr.unlockedPowers.includes(powerId)) {
      return {
        ok: false,
        message: isEn ? 'You do not own this skill.' : 'لا تملك هذه المهارة لتفكيكها.',
      };
    }

    const remaining = curr.unlockedPowers.filter((id) => id !== powerId);
    if (remaining.length === 0) {
      return {
        ok: false,
        message: isEn
          ? 'Keep at least 1 active combat skill before dismantling.'
          : 'يجب الاحتفاظ بمهارة واحدة على الأقل قبل تفكيك هذه التركيبة!',
      };
    }

    const goldCost = getDismantleCostGold(curr);
    if (curr.gold < goldCost) {
      return {
        ok: false,
        message: isEn
          ? `Dismantling requires ${goldCost} Gold (unlock Eye of Truth to reduce fee to 65G).`
          : `التفكيك يحتاج ${goldCost} ذهب (تعلّم «عين الحقيقة» يخفض التكلفة إلى 65 ذهب).`,
      };
    }

    const { nodeKeys } = extractNodesFromPower(powerId, curr.customSkills);
    const fallbackId = remaining[0];

    audioSynth.playRollCombo();
    setProfile((prev) => {
      const nextUnlocked = prev.unlockedPowers.filter((id) => id !== powerId);
      const nextCustom = prev.customSkills.filter((s) => s.id !== powerId);
      const fixSlots = (slots: PowerSlots): PowerSlots =>
        slots.map((id) => (id === powerId ? fallbackId : id)) as PowerSlots;
      const nextDeck0 = fixSlots(prev.avatar.powerSlots);
      const nextDeck1 = fixSlots(prev.avatar.secondaryPowerSlots || prev.avatar.powerSlots);
      const nextCombatDecks = (prev.avatar.combatDecks || []).map((d) => ({
        ...d,
        powerSlots: fixSlots(d.powerSlots),
      }));

      return {
        ...prev,
        gold: Math.max(0, prev.gold - goldCost),
        guildMarks: prev.guildMarks + 4,
        unlockedPowers: nextUnlocked,
        customSkills: nextCustom,
        unlockedBlueprintNodes: Array.from(new Set([...prev.unlockedBlueprintNodes, ...nodeKeys])),
        dismantledPowerIds: Array.from(new Set([...prev.dismantledPowerIds, powerId])),
        avatar: {
          ...prev.avatar,
          combatDecks: nextCombatDecks,
          powerSlots: nextDeck0,
          secondaryPowerSlots: nextDeck1,
          powerId: nextDeck0[0],
          secondaryPowerId: nextDeck0[1],
        },
      };
    });

    return {
      ok: true,
      extractedKeys: nodeKeys,
      message: isEn
        ? `Dismantled skill! Extracted ${nodeKeys.length} Blueprint node(s) + 4 Guild Marks.`
        : `تم تفكيك المهارة واستخراج ${nodeKeys.length} عقدة إلى مكتبتك + 4 أوسمة نقابة!`,
    };
  }, []);

  const infuseWeaponMaterial = useCallback(
    (weaponId: WeaponId, material: 'ore' | 'crystal' | 'herb'): { ok: boolean; message: string } => {
      const curr = profileRef.current;
      const isEn = curr.language === 'en';
      if (!curr.unlockedWeapons.includes(weaponId)) {
        return { ok: false, message: isEn ? 'Unlock this weapon first.' : 'افتح هذا السلاح أولاً.' };
      }
      const existing = curr.weaponInfusions?.[weaponId] || {};
      const currentCount = existing[material] || 0;
      if (currentCount >= MAX_INFUSION_PER_MATERIAL) {
        return {
          ok: false,
          message: isEn
            ? `Max infusion (${MAX_INFUSION_PER_MATERIAL}) reached for this material.`
            : `وصلت للحد الأقصى (${MAX_INFUSION_PER_MATERIAL}) لهذا النوع على السلاح.`,
        };
      }
      const ownedQty = (curr.physicalBagItems[material] || 0) + (curr.spatialStorageItems[material] || 0);
      if (ownedQty < 1) {
        return {
          ok: false,
          message: isEn ? `No ${material} in your Bag or Vault.` : 'لا تملك هذه الخامة في الحقيبة أو المخزن.',
        };
      }
      if (curr.gold < WEAPON_INFUSION_GOLD_COST) {
        return {
          ok: false,
          message: isEn
            ? `Need ${WEAPON_INFUSION_GOLD_COST} Gold to infuse.`
            : `تحتاج ${WEAPON_INFUSION_GOLD_COST} ذهب لدمج الخامة.`,
        };
      }
      audioSynth.playReward();
      setProfile((prev) => {
        const liveInf = prev.weaponInfusions?.[weaponId] || {};
        const liveCnt = liveInf[material] || 0;
        if (liveCnt >= MAX_INFUSION_PER_MATERIAL || prev.gold < WEAPON_INFUSION_GOLD_COST) return prev;
        const res = deductFromContainers(prev.physicalBagItems, prev.spatialStorageItems, material, 1, true);
        if (res.deducted < 1) return prev;
        const synced = syncStorageTotals(res.bagItems, res.spatialItems);
        return {
          ...prev,
          gold: prev.gold - WEAPON_INFUSION_GOLD_COST,
          physicalBagItems: res.bagItems,
          spatialStorageItems: res.spatialItems,
          consumables: synced.consumables,
          gatheredResources: synced.gatheredResources,
          weaponInfusions: {
            ...(prev.weaponInfusions || {}),
            [weaponId]: { ...liveInf, [material]: liveCnt + 1 },
          },
        };
      });
      const statDesc =
        material === 'ore'
          ? isEn
            ? '+5 ATK & +6 Heavy'
            : '+5 هجوم و+6 ثقيل'
          : material === 'crystal'
            ? isEn
              ? '+1% Crit & +2.5% Element'
              : '+1% حاسمة و+2.5% سحر'
            : isEn
              ? '+1.5% Speed & +0.4% Lifesteal'
              : '+1.5% سرعة و+0.4% سرقة حياة';
      return {
        ok: true,
        message: isEn ? `Infused into blade (${statDesc})!` : `تم صهر الخامة في السلاح (${statDesc})!`,
      };
    },
    []
  );

  const fuseWeapons = useCallback(
    (targetWeaponId: WeaponId, sacrificeWeaponId: WeaponId): { ok: boolean; message: string } => {
      const curr = profileRef.current;
      const isEn = curr.language === 'en';
      if (targetWeaponId === sacrificeWeaponId) {
        return {
          ok: false,
          message: isEn ? 'Pick a different sacrifice weapon.' : 'اختر سلاحاً مختلفاً لدمجه في السلاح الهدف.',
        };
      }
      if (!curr.unlockedWeapons.includes(targetWeaponId) || !curr.unlockedWeapons.includes(sacrificeWeaponId)) {
        return { ok: false, message: isEn ? 'Both weapons must be unlocked.' : 'يجب امتلاك السلاحين أولاً.' };
      }
      if (curr.unlockedWeapons.length <= 1) {
        return { ok: false, message: isEn ? 'Cannot sacrifice your last weapon.' : 'لا يمكن التضحية بآخر سلاح تملكه.' };
      }
      const tier = curr.weaponFusions?.[targetWeaponId] || 0;
      if (tier >= MAX_WEAPON_FUSION_TIER) {
        return {
          ok: false,
          message: isEn
            ? `Weapon reached max Fusion Tier (+${MAX_WEAPON_FUSION_TIER}).`
            : `وصل السلاح لأقصى رتبة دمج (+${MAX_WEAPON_FUSION_TIER}).`,
        };
      }
      const goldCost = 350 * (tier + 1);
      if (curr.gold < goldCost) {
        return {
          ok: false,
          message: isEn ? `Weapon fusion costs ${goldCost} Gold.` : `دمج الأسلحة يتطلب ${goldCost} ذهب.`,
        };
      }
      audioSynth.playAchievementUnlock();
      setProfile((prev) => {
        const liveTier = prev.weaponFusions?.[targetWeaponId] || 0;
        const liveCost = 350 * (liveTier + 1);
        if (
          targetWeaponId === sacrificeWeaponId ||
          liveTier >= MAX_WEAPON_FUSION_TIER ||
          prev.gold < liveCost ||
          !prev.unlockedWeapons.includes(targetWeaponId) ||
          !prev.unlockedWeapons.includes(sacrificeWeaponId) ||
          prev.unlockedWeapons.length <= 1
        ) {
          return prev;
        }
        const remainingWeapons = prev.unlockedWeapons.filter((w) => w !== sacrificeWeaponId);
        const nextEquipped =
          prev.avatar.weaponId === sacrificeWeaponId ? targetWeaponId : prev.avatar.weaponId;
        return {
          ...prev,
          gold: prev.gold - liveCost,
          unlockedWeapons: remainingWeapons,
          weaponFusions: {
            ...(prev.weaponFusions || {}),
            [targetWeaponId]: liveTier + 1,
          },
          avatar: {
            ...prev.avatar,
            weaponId: nextEquipped,
          },
        };
      });
      return {
        ok: true,
        message: isEn
          ? `Weapon fused to Tier +${tier + 1}! (+15% DMG, +3% Crit, +12% Aura)`
          : `تم دمج السلاح إلى الرتبة +${tier + 1}! (+15% ضرر، +3% حاسمة، +12% مهارة)`,
      };
    },
    []
  );

  const replicateRawMaterial = useCallback(
    (
      materialId: 'herb' | 'ore' | 'crystal' | 'awakening_crystal' | 'void_essence',
      count = 1
    ): { ok: boolean; message: string } => {
      const curr = profileRef.current;
      const isEn = curr.language === 'en';
      const meta = REPLICATABLE_MATERIALS.find((m) => m.id === materialId);
      if (!meta) return { ok: false, message: isEn ? 'Invalid material.' : 'خامة غير صالحة.' };
      const safeQty = Math.max(1, Math.min(10, Math.round(count)));
      const owned = (curr.physicalBagItems[materialId] || 0) + (curr.spatialStorageItems[materialId] || 0);
      if (owned < 1) {
        return {
          ok: false,
          message: isEn
            ? 'You need at least 1 sample of this material to replicate it.'
            : 'يجب أن تمتلك قطعة واحدة على الأقل من الخامة لنسخها.',
        };
      }
      const goldCost = meta.costGold * safeQty;
      const gemCost = meta.costGems * safeQty;
      if (curr.gold < goldCost || curr.gems < gemCost) {
        return {
          ok: false,
          message: isEn
            ? `Need ${goldCost}G${gemCost > 0 ? ` & ${gemCost} Gems` : ''}.`
            : `تحتاج ${goldCost} ذهب${gemCost > 0 ? ` و ${gemCost} جوهرة` : ''}.`,
        };
      }
      const trial = addItemToAvailableContainer(
        curr.physicalBagItems,
        curr.spatialStorageItems,
        curr.equippedPhysicalBag,
        curr.spatialStorageLevel,
        materialId,
        safeQty
      );
      if (trial.added < safeQty) {
        return {
          ok: false,
          message: isEn ? 'Storage bags are full! Upgrade or free space.' : 'الحقيبة والمخزن الفراغي ممتلئان! وسّع السعة أولاً.',
        };
      }
      audioSynth.playReward();
      setProfile((prev) => {
        if (prev.gold < goldCost || prev.gems < gemCost) return prev;
        const prevOwned = (prev.physicalBagItems[materialId] || 0) + (prev.spatialStorageItems[materialId] || 0);
        if (prevOwned < 1) return prev;
        const placed = addItemToAvailableContainer(
          prev.physicalBagItems,
          prev.spatialStorageItems,
          prev.equippedPhysicalBag,
          prev.spatialStorageLevel,
          materialId,
          safeQty
        );
        if (placed.added <= 0) return prev;
        const synced = syncStorageTotals(placed.bagItems, placed.spatialItems);
        return {
          ...prev,
          gold: prev.gold - meta.costGold * placed.added,
          gems: prev.gems - meta.costGems * placed.added,
          physicalBagItems: placed.bagItems,
          spatialStorageItems: placed.spatialItems,
          consumables: synced.consumables,
          gatheredResources: synced.gatheredResources,
        };
      });
      return {
        ok: true,
        message: isEn
          ? `Replicated +${safeQty} ${meta.nameEn}!`
          : `تم استنساخ +${safeQty} ${meta.nameAr}!`,
      };
    },
    []
  );

  const toggleWeaponSheathe = useCallback((force?: boolean): boolean => {
    const nextVal = typeof force === 'boolean' ? force : !profileRef.current.weaponSheathed;
    setProfile((prev) => ({
      ...prev,
      weaponSheathed: nextVal,
    }));
    return nextVal;
  }, []);

  const banCityForCrime = useCallback((cityId: string, fineGold = 120): { bannedNow: boolean; goldLost: number } => {
    const curr = profileRef.current;
    const goldLost = Math.min(curr.gold, Math.max(0, Math.round(fineGold)));
    const alreadyBanned = (curr.bannedCities || []).includes(cityId);
    setProfile((prev) => {
      const existing = prev.bannedCities || [];
      const nextBanned = existing.includes(cityId) ? existing : [...existing, cityId];
      const nextBounties = { ...(prev.cityCrimeBounties || {}), [cityId]: Math.max(CITY_PARDON_BASE_GOLD, fineGold) };
      return {
        ...prev,
        gold: Math.max(0, prev.gold - Math.min(prev.gold, Math.max(0, Math.round(fineGold)))),
        bannedCities: nextBanned,
        cityCrimeBounties: nextBounties,
      };
    });
    return { bannedNow: !alreadyBanned, goldLost };
  }, []);

  const pardonCityBan = useCallback((cityId: string): { ok: boolean; message: string } => {
    const curr = profileRef.current;
    const isEn = curr.language === 'en';
    const banned = curr.bannedCities || [];
    if (!banned.includes(cityId)) {
      return { ok: false, message: isEn ? 'This city has no active ban.' : 'لا يوجد حظر نشط لهذه المدينة.' };
    }
    const fee = curr.cityCrimeBounties?.[cityId] || CITY_PARDON_BASE_GOLD;
    if (curr.gold < fee) {
      return {
        ok: false,
        message: isEn ? `Need ${fee} Gold for Imperial Pardon.` : `تحتاج ${fee} ذهب لشراء العفو الإمبراطوري.`,
      };
    }
    const cityDef = WORLD_CITIES.find((c) => c.id === cityId);
    const cityName = cityDef ? (isEn ? cityDef.nameEn : cityDef.nameAr) : cityId;
    audioSynth.playAchievementUnlock();
    setProfile((prev) => {
      const liveFee = prev.cityCrimeBounties?.[cityId] || CITY_PARDON_BASE_GOLD;
      if (prev.gold < liveFee) return prev;
      const nextBounties = { ...(prev.cityCrimeBounties || {}) };
      delete nextBounties[cityId];
      return {
        ...prev,
        gold: prev.gold - liveFee,
        bannedCities: (prev.bannedCities || []).filter((id) => id !== cityId),
        cityCrimeBounties: nextBounties,
      };
    });
    return {
      ok: true,
      message: isEn
        ? `Imperial Pardon granted for ${cityName} (-${fee}G). Guards stand down.`
        : `تم رفع الحظر عن ${cityName} بعفو إمبراطوري (-${fee} ذهب)!`,
    };
  }, []);

  const syncServerDateKey = useCallback((serverDateKey: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(serverDateKey)) return;
    syncedServerDateKey = serverDateKey;
    setProfile((prev) => {
      if (prev.dailyChallengesDate === serverDateKey) return prev;
      return {
        ...prev,
        ...syncDailyChallenges(prev.dailyChallengesDate, prev.dailyChallenges),
      };
    });
  }, []);

  const replaceProfileFromCloud = useCallback((rawProfile: Partial<PlayerProfile>) => {
    setProfile(mergeLoadedProfile(rawProfile));
  }, []);

  const setDimensionCode = useCallback((rawCode: string): string => {
    const clean = sanitizeDimCode(rawCode);
    setProfile((prev) => ({
      ...prev,
      dimensionCode: clean,
    }));
    return clean;
  }, []);

  const importProfileJson = useCallback((rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson) as { profile?: Partial<PlayerProfile> } & Partial<PlayerProfile>;
      const target = parsed && typeof parsed === 'object' && parsed.profile ? parsed.profile : parsed;
      if (!target || typeof target !== 'object' || !target.avatar) {
        return { ok: false, error: 'ملف الحفظ غير صالح أو لا يحتوي على بيانات بطل.' };
      }
      setProfile(mergeLoadedProfile({ ...target, localJsonImported: true }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'تعذر قراءة ملف JSON.' };
    }
  }, []);

  return {
    profile,
    replaceProfileFromCloud,
    setDimensionCode,
    importProfileJson,
    enterAsGuest,
    completeHeroCreation,
    completeIntro,
    updateAvatar,
    allocateStat,
    respecStats,
    unlockOrEquipWeapon,
    upgradeWeapon,
    unlockOrEquipPower,
    swapCombatSkillSlot,
    selectCombatDeck,
    createCombatDeck,
    renameCombatDeck,
    deleteCombatDeck,
    setCombatDeckStance,
    setActiveSkillDeck,
    toggleActiveSkillDeck,
    unlockNextSkillSlot,
    upgradePower,
    unlockOrEquipRune,
    unlockNetworkNode,
    respecNetworkNodes,
    fusePowers,
    synthesizeDynamicSkill,
    renameCustomSkill,
    registerCombatForgedSkill,
    unlockOrEquipGear,
    upgradeGear,
    unequipGearSlot,
    buyConsumable,
    payGatekeeperToll,
    consumeBattleItem,
    craftRecipe,
    saveLoadoutSlot,
    applyLoadoutSlot,
    claimCodexRegion,
    acceptNpcJob,
    recordResourceGathered,
    completeNpcJob,
    sellSingleResource,
    sellAllResourcesForMarks,
    exchangeGuildMarks,
    recordMatchResult,
    recordRegionDiscovery,
    recordWorldChestOpened,
    recordChunkExplored,
    recordCritLanded,
    recordFusionCast,
    recordSecretBossDefeated,
    recordWorldEventCompleted,
    claimDailyChallenge,
    claimAchievement,
    equipTitle,
    claimQuest,
    claimMapChallenge,
    openChest,
    buyChest,
    setSystemTheme,
    setLanguage,
    setQuality,
    setRenderEngine,
    setDisplaySettings,
    resetDisplaySettings,
    updateCompanion,
    unlockCompanion,
    selectCompanionArchetype,
    upgradeCompanionBond,
    setCompanionOrder,
    buyOrEquipPhysicalBag,
    upgradeSpatialStorage,
    transferStorageItem,
    toggleCartographySkill,
    addMapPin,
    updateMapPin,
    deleteMapPin,
    claimTempleBlessing,
    buyDungeonSeal,
    restAtInn,
    canEnterDungeon,
    consumeDungeonKeyForEntry,
    setSelectedDungeon,
    setDungeonDifficulty,
    setCameraView,
    setSoundEnabled,
    setDeviceMode,
    setLandscapeLocked,
    setFavoriteArena,
    setKeyBindings,
    resetKeyBindings,
    setHudConfig,
    resetHudConfig,
    // V0.008 Actions
    rollAffinity,
    performInnateAffinityRitual,
    unlockOrUpgradeMentalSkill,
    toggleManaBreathing,
    toggleEyeOfTruth,
    setAuraMasteryElement,
    upgradeMartialBodyPart,
    saveCustomMartialCombo,
    equipMartialComboSlot,
    syncSoulEnergy,
    triggerSoulFreezeNow,
    useSoulRecoveryConsumable,
    restoreSoulByRestOrVictory,
    applyDeathPenalty,
    // Multi-Account Character Slots Manager
    accountSlots,
    activeAccountId,
    maxCharacterSlots: MAX_CHARACTER_SLOTS,
    switchCharacterAccount,
    createNewCharacterAccount,
    deleteCharacterAccount,
    resetCurrentAccountToScratch,
    // Unified Blueprint & Guild Marks Actions
    buyGuildMarks,
    buyBlueprintScroll,
    compileAndSaveBlueprint,
    dismantleSkill,
    // V0.0083 Expanded Blacksmith, Sheathing, City Crime & Server Clock Actions
    infuseWeaponMaterial,
    fuseWeapons,
    replicateRawMaterial,
    toggleWeaponSheathe,
    banCityForCrime,
    pardonCityBan,
    syncServerDateKey,
    recordMetNpc,
  };
}
