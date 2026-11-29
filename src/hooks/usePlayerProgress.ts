import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AchievementMetric,
  AppLanguage,
  ArenaId,
  AvatarConfig,
  AvatarLoadoutSlot,
  AvatarStats,
  CameraViewMode,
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
} from '../types/game';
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
  pickDailyChallengesForDate,
  resolvePowerDef,
  synthesizeCustomSkill,
  xpForNextLevel,
} from '../data/gameCatalog';
import {
  COMPANION_BOND_MAX_LEVEL,
  COMPANION_CONTRACTS,
  DUNGEON_SEAL_COST_GOLD,
  DUNGEON_SEAL_COST_MARKS,
  INN_REST_COST_GOLD,
  PHYSICAL_BAGS,
  SPATIAL_STORAGE_TIERS,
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

function syncDailyChallenges(
  date: string | undefined,
  existing: DailyChallengeProgress[] | undefined
): { dailyChallengesDate: string; dailyChallenges: DailyChallengeProgress[] } {
  const today = getTodayDateKey();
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

function createInitialProfile(): PlayerProfile {
  const today = getTodayDateKey();
  const starterSpatialItems: Record<string, number> = {
    elixir_heal: 2,
    scroll_energy: 1,
    tonic_fury: 1,
    stun_bomb: 1,
    healing_ward: 1,
    treasure_compass: 1,
  };
  const starterBagItems: Record<string, number> = {};
  const synced = syncStorageTotals(starterBagItems, starterSpatialItems);

  return {
    avatar: {
      ...DEFAULT_AVATAR,
      powerSlots: [...DEFAULT_AVATAR.powerSlots] as PowerSlots,
      secondaryPowerSlots: [
        ...(DEFAULT_AVATAR.secondaryPowerSlots || ['thunder_strike', 'shadow_blink', 'inferno_nova', 'holy_sanctuary']),
      ] as PowerSlots,
      activeDeckIndex: 0,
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
    claimedChallenges: [],
    exploredChunks: ['0,0'],
    warriorChests: 1,
    mythicChests: 0,
    quests: INITIAL_QUESTS.map((q) => ({ ...q })),
    systemTheme: 'royal_cyan',
    language: 'ar',
    soundEnabled: true,
    quality: 'balanced',
    renderEngine: 'auto',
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
  };
}

function migrateStats(rawStats: Record<string, number> | undefined, baseStats: AvatarConfig['stats']): AvatarConfig['stats'] {
  const next = { ...baseStats };
  if (!rawStats) return next;

  for (const def of STAT_DEFINITIONS) {
    if (typeof rawStats[def.key] === 'number' && Number.isFinite(rawStats[def.key])) {
      next[def.key] = Math.max(1, Math.round(rawStats[def.key]));
    }
  }
  // Safe migration from legacy 4-stat 'pwr'
  if (typeof rawStats.pwr === 'number' && rawStats.int === undefined && rawStats.spr === undefined) {
    const legacyPwr = Math.max(3, Math.round(rawStats.pwr));
    next.int = Math.max(3, legacyPwr);
    next.spr = Math.max(3, Math.round((legacyPwr + 3) * 0.5));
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
      mapPins: Array.isArray(parsed.mapPins) ? parsed.mapPins : [],
      guildMarks: typeof parsed.guildMarks === 'number' ? parsed.guildMarks : base.guildMarks,
      dungeonKeys: typeof parsed.dungeonKeys === 'number' ? Math.max(0, Math.round(parsed.dungeonKeys)) : 1,
      restedMatchesLeft:
        typeof parsed.restedMatchesLeft === 'number' ? Math.max(0, Math.round(parsed.restedMatchesLeft)) : 0,
      completedNpcJobsCount: typeof parsed.completedNpcJobsCount === 'number' ? parsed.completedNpcJobsCount : 0,
      hasSeenIntro,
      avatar: {
        ...base.avatar,
        ...(parsedAvatar || {}),
        auraStyle: parsedAvatar?.auraStyle || base.avatar.auraStyle,
        powerId: slot0,
        secondaryPowerId: slot1,
        powerSlots,
        secondaryPowerSlots,
        activeDeckIndex,
        stats: migrateStats(parsedAvatar?.stats, base.avatar.stats),
      },
      weaponLevels: { ...base.weaponLevels, ...(parsed.weaponLevels || {}) },
      unlockedPowers:
        Array.isArray(parsed.unlockedPowers) && parsed.unlockedPowers.length > 0
          ? (Array.from(new Set(parsed.unlockedPowers)) as PowerId[])
          : base.unlockedPowers,
      powerLevels: { ...base.powerLevels, ...(parsed.powerLevels || {}) },
      customSkills: Array.isArray(parsed.customSkills) ? parsed.customSkills : [],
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
      unlockedGear: Array.isArray(parsed.unlockedGear) ? parsed.unlockedGear : [],
      gearLevels: { ...(parsed.gearLevels || {}) },
      equippedGear: { ...base.equippedGear, ...(parsed.equippedGear || {}) },
      loadouts:
        Array.isArray(parsed.loadouts) && parsed.loadouts.length === 3
          ? parsed.loadouts
          : [null, null, null],
      sharpeningStones: typeof parsed.sharpeningStones === 'number' ? parsed.sharpeningStones : 0,
      claimedCodexRegions: Array.isArray(parsed.claimedCodexRegions) ? parsed.claimedCodexRegions : [],
      consumables: syncedContainers.consumables,
      gatheredResources: syncedContainers.gatheredResources,
      activeNpcJobs: { ...(parsed.activeNpcJobs || {}) },
      monsterKillsByType: { ...(parsed.monsterKillsByType || {}) },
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
      critsLanded: typeof parsed.critsLanded === 'number' ? parsed.critsLanded : 0,
      fusionCasts: typeof parsed.fusionCasts === 'number' ? parsed.fusionCasts : 0,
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
        parsed.renderEngine === 'canvas2d' ||
        parsed.renderEngine === 'webgl'
          ? parsed.renderEngine
          : 'auto',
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
    };
  } catch {
    return createInitialProfile();
  }
}

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProfile();
    return mergeLoadedProfile(JSON.parse(raw) as Partial<PlayerProfile>);
  } catch {
    return createInitialProfile();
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
  const [profile, setProfile] = useState<PlayerProfile>(loadProfile);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    audioSynth.enabled = profile.soundEnabled;
    audioSynth.setVolumes(
      profile.displaySettings?.sfxVolume ?? 0.8,
      profile.displaySettings?.ambientVolume ?? 0.35
    );
    applyDocumentLanguage(profile.language || 'ar');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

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
        return {
          ...prev,
          hasCreatedHero: true,
          unspentStatPoints: Math.max(0, remainingPoints),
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
            stats: { ...allocatedStats },
          },
        };
      });
    },
    []
  );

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
      return {
        ...prev,
        unspentStatPoints: prev.unspentStatPoints - delta,
        avatar: {
          ...prev.avatar,
          stats: {
            ...prev.avatar.stats,
            [stat]: prev.avatar.stats[stat] + delta,
          },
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
      const sum = Object.values(prev.avatar.stats).reduce((a, b) => a + b, 0);
      const resetBack = Math.max(0, sum - 8);
      return {
        ...prev,
        gold: prev.gold - fee,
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

  const unlockOrEquipWeapon = useCallback((weaponId: WeaponId): { ok: boolean; message: string } => {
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
      return {
        ...prev,
        gold: prev.gold - def.costGold,
        gems: prev.gems - def.costGems,
        unlockedWeapons: [...prev.unlockedWeapons, weaponId],
        avatar: { ...prev.avatar, weaponId },
      };
    });
    return {
      ok: true,
      message: isEn ? `Purchased and equipped ${wName}` : `تم شراء وتجهيز ${wName}`,
    };
  }, []);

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
    const costGold = currentLv * 220;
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
    setProfile((prev) => ({
      ...prev,
      gold: useStone ? prev.gold : prev.gold - costGold,
      sharpeningStones: useStone ? Math.max(0, prev.sharpeningStones - 1) : prev.sharpeningStones,
      weaponLevels: { ...prev.weaponLevels, [weaponId]: nextLv },
      quests: prev.quests.map((q) =>
        q.id === 'q_upgrade_weapon' ? { ...q, current: Math.max(q.current, 1) } : q
      ),
    }));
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
    (powerId: PowerId, slotIndex: 0 | 1 | 2 | 3 = 0, deckIndex?: 0 | 1): { ok: boolean; message: string } => {
      const curr = profileRef.current;
      const lang = curr.language || 'ar';
      const isEn = lang === 'en';
      const targetDeck: 0 | 1 = deckIndex ?? (curr.avatar.activeDeckIndex === 1 ? 1 : 0);
      const def = resolvePowerDef(powerId, curr.customSkills);
      const pName = trEntity(lang, powerId, def.name);
      const slotKeys = ['[Q]', '[R]', '[Z]', '[X]'] as const;
      const deckTag = isEn ? `Deck ${targetDeck + 1}` : `طقم ${targetDeck + 1}`;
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

      const req = checkPowerRequirements(def, curr.avatar.stats, curr.level, lang);
      if (!req.met) {
        return {
          ok: false,
          message: isEn
            ? `Unmet stat/level requirements: ${req.missingLabels.join(' · ')}`
            : `متطلبات السمات/المستوى غير مكتملة: ${req.missingLabels.join(' · ')}`,
        };
      }

      const buildNextSlots = (slots: PowerSlots): PowerSlots => {
        const next = [...slots] as PowerSlots;
        next[slotIndex] = powerId;
        return next;
      };

      const applyDeckUpdate = (prev: PlayerProfile) => {
        const baseSecondary: PowerSlots = prev.avatar.secondaryPowerSlots || [...prev.avatar.powerSlots];
        if (targetDeck === 1) {
          return {
            ...prev.avatar,
            secondaryPowerSlots: buildNextSlots(baseSecondary),
          };
        }
        const nextSlots = buildNextSlots(prev.avatar.powerSlots);
        return {
          ...prev.avatar,
          powerSlots: nextSlots,
          powerId: nextSlots[0],
          secondaryPowerId: nextSlots[1],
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

  const swapCombatSkillSlot = useCallback((slotIndex: 0 | 1 | 2 | 3, powerId: PowerId, deckIndex?: 0 | 1): boolean => {
    const curr = profileRef.current;
    if (slotIndex >= curr.unlockedSkillSlots || !curr.unlockedPowers.includes(powerId)) return false;
    const def = resolvePowerDef(powerId, curr.customSkills);
    if (!checkPowerRequirements(def, curr.avatar.stats, curr.level, curr.language || 'ar').met) return false;
    const targetDeck: 0 | 1 = deckIndex ?? (curr.avatar.activeDeckIndex === 1 ? 1 : 0);
    setProfile((prev) => {
      if (targetDeck === 1) {
        const nextDeck2 = [...(prev.avatar.secondaryPowerSlots || prev.avatar.powerSlots)] as PowerSlots;
        nextDeck2[slotIndex] = powerId;
        return {
          ...prev,
          avatar: {
            ...prev.avatar,
            secondaryPowerSlots: nextDeck2,
          },
        };
      }
      const nextSlots = [...prev.avatar.powerSlots] as PowerSlots;
      nextSlots[slotIndex] = powerId;
      return {
        ...prev,
        avatar: {
          ...prev.avatar,
          powerSlots: nextSlots,
          powerId: nextSlots[0],
          secondaryPowerId: nextSlots[1],
        },
      };
    });
    return true;
  }, []);

  const setActiveSkillDeck = useCallback((deckIndex: 0 | 1) => {
    setProfile((prev) => ({
      ...prev,
      avatar: {
        ...prev.avatar,
        activeDeckIndex: deckIndex,
      },
    }));
  }, []);

  const toggleActiveSkillDeck = useCallback((): 0 | 1 => {
    const next: 0 | 1 = profileRef.current.avatar.activeDeckIndex === 1 ? 0 : 1;
    setProfile((prev) => ({
      ...prev,
      avatar: {
        ...prev.avatar,
        activeDeckIndex: prev.avatar.activeDeckIndex === 1 ? 0 : 1,
      },
    }));
    return next;
  }, []);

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
    const def = CONSUMABLES[id];
    const totalCost = def.costGold * qty;
    const curr = profileRef.current;
    const lang = curr.language || 'ar';
    const isEn = lang === 'en';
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
      qty
    );
    if (trial.added < qty) {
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
        qty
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
    return { ok: true, message: isEn ? `Purchased ${cName} (×${qty})` : `تم شراء ${cName} (×${qty})` };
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
    audioSynth.playReward();
    setProfile((prev) => {
      const existing = prev.activeNpcJobs[jobId];
      if (existing && !existing.completed) return prev;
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
    audioSynth.playAchievementUnlock();
    setProfile((prev) => ({
      ...prev,
      gold: prev.gold + 150,
      guildMarks: prev.guildMarks + 12,
      warriorChests: prev.warriorChests + 1,
      claimedCodexRegions: [...prev.claimedCodexRegions, regionId],
    }));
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
      if (curr.guildMarks < 65) {
        return { ok: false, message: isEn ? 'Requires 65 Guild Marks.' : 'تحتاج إلى 65 وسام نقابة.' };
      }
      audioSynth.playReward();
      setProfile((prev) => ({
        ...prev,
        guildMarks: prev.guildMarks - 65,
        mythicChests: prev.mythicChests + 1,
      }));
      return {
        ok: true,
        message: isEn ? 'Exchanged 65 Marks for a Mythic Chest!' : 'تم استبدال 65 وساماً مقابل صندوق أسطوري!',
      };
    },
    []
  );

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

      return {
        ...prev,
        ...dailySync,
        gold: prev.gold + effGoldEarned,
        gems: prev.gems + res.gemsEarned,
        guildMarks: prev.guildMarks + Math.floor((res.kills * 1.5 + (res.bossKills > 0 ? 10 : 0)) * modMarksMult),
        dungeonKeys: prev.dungeonKeys + earnedDungeonSeal,
        restedMatchesLeft: hasRestedBonus ? Math.max(0, prev.restedMatchesLeft - 1) : prev.restedMatchesLeft,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
        rating: nextRating,
        wins: nextWins,
        losses: prev.losses + (res.victory ? 0 : 1),
        arenaCompletions: nextArenaCompletions,
        arenaEndlessUnlocked: nextArenaEndless,
        dungeonCompletions: nextDungeonCompletions,
        totalKills: prev.totalKills + res.kills,
        bossKills: prev.bossKills + res.bossKills,
        bestCombo: Math.max(prev.bestCombo, res.maxCombo),
        missionsCompleted: prev.missionsCompleted + (res.missionsDone || 0),
        monsterKillsByType: mergedMonsterKills,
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

    const gold =
      chestType === 'mythic'
        ? 360 + Math.floor(Math.random() * 240)
        : 150 + Math.floor(Math.random() * 120);
    const gems =
      chestType === 'mythic'
        ? 15 + Math.floor(Math.random() * 12)
        : 4 + Math.floor(Math.random() * 5);
    const xp = chestType === 'mythic' ? 200 : 95;
    const statPoints = chestType === 'mythic' ? 2 : 1;

    audioSynth.playReward();
    const outcome: ChestRewardOutcome = {
      chestType,
      gold,
      gems,
      xp,
      statPoints,
      headline:
        curr.language === 'en'
          ? chestType === 'mythic'
            ? 'Mythic Chest Spoils'
            : 'Warrior Chest Spoils'
          : chestType === 'mythic'
            ? 'غنائم الصندوق الأسطوري'
            : 'غنائم صندوق المحارب',
    };

    setProfile((prev) => {
      if (chestType === 'warrior' && prev.warriorChests <= 0) return prev;
      if (chestType === 'mythic' && prev.mythicChests <= 0) return prev;
      const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints + statPoints, xp);
      return {
        ...prev,
        gold: prev.gold + gold,
        gems: prev.gems + gems,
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
      if (curr.gold < 260) return false;
      audioSynth.playReward();
      setProfile((prev) => ({ ...prev, gold: prev.gold - 260, warriorChests: prev.warriorChests + 1 }));
      return true;
    } else {
      if (curr.gems < 18) return false;
      audioSynth.playReward();
      setProfile((prev) => ({ ...prev, gems: prev.gems - 18, mythicChests: prev.mythicChests + 1 }));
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

  const recordWorldChestOpened = useCallback(
    (chestId: string, gold: number, gems: number, xp: number): boolean => {
      const curr = profileRef.current;
      if (curr.openedWorldChests.includes(chestId)) return false;
      audioSynth.playReward();
      setProfile((prev) => {
        if (prev.openedWorldChests.includes(chestId)) return prev;
        const xpRes = applyXpGain(prev.level, prev.xp, prev.unspentStatPoints, xp);
        return {
          ...prev,
          gold: prev.gold + gold,
          gems: prev.gems + gems,
          guildMarks: prev.guildMarks + 8,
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
      const nextTitles =
        boss.unlockTitle && !prev.unlockedTitles.includes(boss.unlockTitle)
          ? [...prev.unlockedTitles, boss.unlockTitle]
          : prev.unlockedTitles;
      return {
        ...prev,
        ...dailySync,
        gold: prev.gold + boss.rewardGold,
        gems: prev.gems + boss.rewardGems,
        guildMarks: prev.guildMarks + boss.rewardMarks,
        bossKills: prev.bossKills + 1,
        level: xpRes.level,
        xp: xpRes.xp,
        unspentStatPoints: xpRes.unspentStatPoints,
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
      return {
        ...prev,
        gold: prev.gold + zone.rewardGold,
        gems: prev.gems + zone.rewardGems,
        guildMarks: prev.guildMarks + zone.rewardMarks,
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
    setProfile((prev) => ({
      ...prev,
      gold: prev.gold - INN_REST_COST_GOLD,
      restedMatchesLeft: 3,
    }));
    return {
      ok: true,
      message: isEn
        ? 'Rested! HP & Mana restored +20% Gold/XP for next 3 battles.'
        : 'تمت الراحة! استعدت 100% صحة ومانا مع بركة +20% ذهب وخبرة لـ 3 معارك.',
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

  const replaceProfileFromCloud = useCallback((rawProfile: Partial<PlayerProfile>) => {
    setProfile(mergeLoadedProfile(rawProfile));
  }, []);

  const importProfileJson = useCallback((rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson) as { profile?: Partial<PlayerProfile> } & Partial<PlayerProfile>;
      const target = parsed && typeof parsed === 'object' && parsed.profile ? parsed.profile : parsed;
      if (!target || typeof target !== 'object' || !target.avatar) {
        return { ok: false, error: 'ملف الحفظ غير صالح أو لا يحتوي على بيانات بطل.' };
      }
      setProfile(mergeLoadedProfile(target));
      return { ok: true };
    } catch {
      return { ok: false, error: 'تعذر قراءة ملف JSON.' };
    }
  }, []);

  return {
    profile,
    replaceProfileFromCloud,
    importProfileJson,
    completeHeroCreation,
    completeIntro,
    updateAvatar,
    allocateStat,
    respecStats,
    unlockOrEquipWeapon,
    upgradeWeapon,
    unlockOrEquipPower,
    swapCombatSkillSlot,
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
  };
}
