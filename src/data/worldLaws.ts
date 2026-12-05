import type {
  AppLanguage,
  AvatarStats,
  CompanionUnlockKind,
  CustomSkillDef,
  ElementalType,
  MonsterArchetype,
  PhysicalBagDef,
  PhysicalBagId,
  PowerId,
  SkillElement,
  SkillMotionKind,
  SpatialStorageTier,
  TerrainZoneDef,
  WeaponId,
  WorldBuildingDef,
  WorldCityDef,
  WorldReplicatorDef,
  WorldTempleDef,
} from '../types/game';
import { ATLAS_CITIES, ATLAS_REALMS } from './etheriaWorldAtlas';

export const INN_REST_COST_GOLD = 40;
export const DUNGEON_SEAL_COST_GOLD = 240;
export const DUNGEON_SEAL_COST_MARKS = 6;
export const GATEKEEPER_FREE_WAYSTONE_ID = 'ws_haven';
export const MAX_INFUSION_PER_MATERIAL = 20;
export const WEAPON_INFUSION_GOLD_COST = 40;
export const MAX_WEAPON_FUSION_TIER = 5;
export const CITY_PARDON_BASE_GOLD = 280;

export interface ReplicatableMaterialDef {
  id: 'herb' | 'ore' | 'crystal' | 'awakening_crystal' | 'void_essence';
  nameAr: string;
  nameEn: string;
  costGold: number;
  costGems: number;
  color: string;
}

export const REPLICATABLE_MATERIALS: ReplicatableMaterialDef[] = [
  { id: 'herb', nameAr: 'أعشاب إيثيريا', nameEn: 'Etheria Herbs', costGold: 55, costGems: 0, color: '#22C55E' },
  { id: 'ore', nameAr: 'خام المعادن', nameEn: 'Iron & Gold Ore', costGold: 75, costGems: 0, color: '#F59E0B' },
  { id: 'crystal', nameAr: 'بلورات الأثير', nameEn: 'Ether Crystals', costGold: 95, costGems: 0, color: '#38BDF8' },
  { id: 'awakening_crystal', nameAr: 'بلورة الإيقاظ النادرة', nameEn: 'Awakening Crystal', costGold: 340, costGems: 2, color: '#FBBF24' },
  { id: 'void_essence', nameAr: 'جوهر الفراغ الفطري', nameEn: 'Void Core Essence', costGold: 420, costGems: 3, color: '#C084FC' },
];

export const WORLD_REPLICATORS: WorldReplicatorDef[] = [
  {
    id: 'rep_haven_forge',
    nameAr: 'مذبح استنساخ الخامات — الملاذ',
    nameEn: 'Haven Smithy Replication Altar',
    regionId: 'haven_village',
    x: -16,
    z: -24,
    color: '#F59E0B',
  },
  {
    id: 'rep_ironforge',
    nameAr: 'مذبح نسخ المعادن — حصن الحدادين',
    nameEn: 'Ironforge Replication Anvil',
    regionId: 'dragon_ridge',
    x: -322,
    z: 22,
    color: '#F97316',
  },
  {
    id: 'rep_crystal_harbor',
    nameAr: 'مذبح تبلور الميناء — بحيرة الكريستال',
    nameEn: 'Harbor Crystal Replicator',
    regionId: 'crystal_lake',
    x: 32,
    z: 294,
    color: '#38BDF8',
  },
  {
    id: 'rep_arcane_field',
    nameAr: 'منارة مضاعفة الأثير — المرصد',
    nameEn: 'Observatory Essence Replicator',
    regionId: 'arcane_observatory',
    x: 305,
    z: 295,
    color: '#C084FC',
  },
];

export function computeGatekeeperTollGold(
  targetX: number,
  targetZ: number,
  fromX = 0,
  fromZ = 0,
  tier?: 'capital' | 'citadel' | 'port' | 'town' | 'waystone',
  isFreeTarget = false
): number {
  if (isFreeTarget) return 0;
  const dist = Math.hypot(targetX - fromX, targetZ - fromZ);
  if (dist < 45) return 0;
  const distFee = Math.round(Math.min(180, dist * 0.024));
  const tierFee =
    tier === 'capital'
      ? 120
      : tier === 'citadel'
        ? 95
        : tier === 'port'
          ? 75
          : tier === 'town'
            ? 65
            : 55;
  return Math.max(60, Math.min(320, tierFee + distFee));
}

export const WORLD_MANA_STAMINA_LAWS = {
  spatialOpenMana: 12,
  spatialTransferMana: 4,
  cartographyManaPerSec: 1.2,
  companionSummonCastMana: 28,
  normalHitManaGain: 0,
  normalHitStaminaGain: 0,
  staminaRegenDelaySec: 0.7,
  manaBladeCostPerHit: 6,
  manaBladeDmgMult: 1.32,
  transmuteManaCost: 5,
  transmuteStaminaGain: 50,
  transmuteStaminaCost: 50,
  transmuteManaGain: 5,
  whisperCrystalManaCost: 5,
  waterMoveDragMult: 0.88,
  waterFireDmgMult: 0.7,
  waterLightningDmgMult: 1.45,
  magmaFireDmgMult: 1.15,
};

export const SPATIAL_STORAGE_TIERS: SpatialStorageTier[] = [
  {
    level: 1,
    capacityM3: 1.0,
    upgradeCostGold: 0,
    upgradeCostMarks: 0,
    upgradeCostGems: 0,
    nameAr: 'جيب فراغي ابتدائي',
    nameEn: 'Novice Spatial Pocket',
  },
  {
    level: 2,
    capacityM3: 2.5,
    upgradeCostGold: 320,
    upgradeCostMarks: 10,
    upgradeCostGems: 0,
    nameAr: 'خزانة فراغية متوسّعة',
    nameEn: 'Expanded Spatial Vault',
  },
  {
    level: 3,
    capacityM3: 5.0,
    upgradeCostGold: 680,
    upgradeCostMarks: 20,
    upgradeCostGems: 0,
    nameAr: 'مخزن أبعاد نخبوي',
    nameEn: 'Elite Dimensional Hold',
  },
  {
    level: 4,
    capacityM3: 10.0,
    upgradeCostGold: 1200,
    upgradeCostMarks: 0,
    upgradeCostGems: 15,
    nameAr: 'غرفة أثيرية ملكية',
    nameEn: 'Royal Etheric Chamber',
  },
];

export const PHYSICAL_BAGS: Record<PhysicalBagId, PhysicalBagDef> = {
  leather_pouch: {
    id: 'leather_pouch',
    nameAr: 'جراب الجلد الميداني',
    nameEn: 'Field Leather Pouch',
    descAr: 'حقيبة مادية خفيفة تُحمل على الخصر (1.5 م³) وتُفتح فوراً بدون استهلاك مانا.',
    descEn: 'Light belt pouch (1.5 m³). Opens instantly anywhere with zero Mana cost.',
    capacityM3: 1.5,
    costGold: 180,
    accentColor: '#D97706',
  },
  explorer_pack: {
    id: 'explorer_pack',
    nameAr: 'حقيبة الرحّال المدرّعة',
    nameEn: 'Explorer Reinforced Pack',
    descAr: 'حقيبة ظهر مزدوجة الجيوب للرحلات الطويلة (3.0 م³) — 0 مانا.',
    descEn: 'Dual-strapped expedition backpack (3.0 m³) — 0 Mana required.',
    capacityM3: 3.0,
    costGold: 420,
    accentColor: '#10B981',
  },
  merchant_satchel: {
    id: 'merchant_satchel',
    nameAr: 'حقيبة القوافل الكبرى',
    nameEn: 'Grand Caravan Satchel',
    descAr: 'أكبر حقيبة مادية معتمدة في نقابة إيثيريا (6.0 م³) لحمل الخامات والجرعات دون أي مانا.',
    descEn: 'Largest guild-grade physical pack (6.0 m³) for heavy loot runs without spending Mana.',
    capacityM3: 6.0,
    costGold: 850,
    accentColor: '#E6B85C',
  },
};

export const PHYSICAL_BAG_LIST: PhysicalBagDef[] = Object.values(PHYSICAL_BAGS);

export interface StorageItemMetaDef {
  id: string;
  category: 'resource' | 'consumable';
  volumeM3: number;
  nameAr: string;
  nameEn: string;
  color: string;
}

export const STORAGE_ITEM_META: Record<string, StorageItemMetaDef> = {
  herb: {
    id: 'herb',
    category: 'resource',
    volumeM3: 0.08,
    nameAr: 'أعشاب إيثيريا',
    nameEn: 'Etheria Herbs',
    color: '#22C55E',
  },
  ore: {
    id: 'ore',
    category: 'resource',
    volumeM3: 0.14,
    nameAr: 'خام المعادن',
    nameEn: 'Iron & Gold Ore',
    color: '#F59E0B',
  },
  crystal: {
    id: 'crystal',
    category: 'resource',
    volumeM3: 0.12,
    nameAr: 'بلورات الأثير',
    nameEn: 'Ether Crystals',
    color: '#38BDF8',
  },
  awakening_crystal: {
    id: 'awakening_crystal',
    category: 'resource',
    volumeM3: 0.06,
    nameAr: 'بلورة الإيقاظ النادرة',
    nameEn: 'Awakening Crystal',
    color: '#F59E0B',
  },
  void_essence: {
    id: 'void_essence',
    category: 'resource',
    volumeM3: 0.06,
    nameAr: 'جوهر الفراغ الفطري',
    nameEn: 'Void Core Essence',
    color: '#C084FC',
  },
  elixir_heal: {
    id: 'elixir_heal',
    category: 'consumable',
    volumeM3: 0.06,
    nameAr: 'إكسير الشفاء',
    nameEn: 'Healing Elixir',
    color: '#10B981',
  },
  scroll_energy: {
    id: 'scroll_energy',
    category: 'consumable',
    volumeM3: 0.05,
    nameAr: 'لفيفة المانا والستامينا',
    nameEn: 'Mana & Stamina Scroll',
    color: '#38BDF8',
  },
  tonic_fury: {
    id: 'tonic_fury',
    category: 'consumable',
    volumeM3: 0.06,
    nameAr: 'منشط الغضب',
    nameEn: 'Fury Tonic',
    color: '#F97316',
  },
  stun_bomb: {
    id: 'stun_bomb',
    category: 'consumable',
    volumeM3: 0.1,
    nameAr: 'قنبلة الصدمة',
    nameEn: 'Stun Bomb',
    color: '#A855F7',
  },
  healing_ward: {
    id: 'healing_ward',
    category: 'consumable',
    volumeM3: 0.14,
    nameAr: 'حجر الحماية الشافي',
    nameEn: 'Healing Ward',
    color: '#34D399',
  },
  loot_elixir: {
    id: 'loot_elixir',
    category: 'consumable',
    volumeM3: 0.06,
    nameAr: 'إكسير الغنائم',
    nameEn: 'Loot Elixir',
    color: '#FDE047',
  },
  treasure_compass: {
    id: 'treasure_compass',
    category: 'consumable',
    volumeM3: 0.08,
    nameAr: 'بوصلة الكنوز',
    nameEn: 'Treasure Compass',
    color: '#E6B85C',
  },
  scroll_tp_random: {
    id: 'scroll_tp_random',
    category: 'consumable',
    volumeM3: 0.04,
    nameAr: 'لفيفة الانتقال العشوائي',
    nameEn: 'Random Teleport Scroll',
    color: '#A855F7',
  },
  scroll_tp_targeted: {
    id: 'scroll_tp_targeted',
    category: 'consumable',
    volumeM3: 0.05,
    nameAr: 'لفيفة الانتقال المحدد الإمبراطورية',
    nameEn: 'Imperial Targeted Scroll',
    color: '#E6B85C',
  },
  soul_elixir: {
    id: 'soul_elixir',
    category: 'consumable',
    volumeM3: 0.06,
    nameAr: 'إكسير ترميم الروح النقي',
    nameEn: 'Pure Soul Restoration Elixir',
    color: '#C084FC',
  },
  phoenix_soul_crystal: {
    id: 'phoenix_soul_crystal',
    category: 'consumable',
    volumeM3: 0.05,
    nameAr: 'بلورة العنقاء لكسر التجمد',
    nameEn: 'Phoenix Soul Unfreeze Crystal',
    color: '#FB7185',
  },
};

export function getStorageItemVolumeM3(itemId: string): number {
  return STORAGE_ITEM_META[itemId]?.volumeM3 ?? 0.08;
}

export function getSpatialTier(level: number): SpatialStorageTier {
  const clamped = Math.max(1, Math.min(SPATIAL_STORAGE_TIERS.length, Math.round(level || 1)));
  return SPATIAL_STORAGE_TIERS[clamped - 1];
}

export function getSpatialCapacityM3(level: number): number {
  return getSpatialTier(level).capacityM3;
}

export function getPhysicalBagCapacityM3(bagId: PhysicalBagId | null): number {
  if (!bagId) return 0;
  return PHYSICAL_BAGS[bagId]?.capacityM3 ?? 0;
}

export function computeContainerUsedM3(items: Record<string, number> | undefined): number {
  if (!items) return 0;
  let total = 0;
  for (const [id, qty] of Object.entries(items)) {
    if (qty > 0) {
      total += qty * getStorageItemVolumeM3(id);
    }
  }
  return Number(total.toFixed(2));
}

export const MONSTER_WORLD_PROFILES: Record<
  MonsterArchetype,
  { element: ElementalType; weakness: ElementalType; resist: ElementalType }
> = {
  ash_stalker: { element: 'physical', weakness: 'light', resist: 'void' },
  ember_imp: { element: 'fire', weakness: 'frost', resist: 'fire' },
  venom_crawler: { element: 'earth', weakness: 'fire', resist: 'lightning' },
  frost_specter: { element: 'frost', weakness: 'fire', resist: 'frost' },
  frost_wolf: { element: 'frost', weakness: 'fire', resist: 'frost' },
  sand_scorpion: { element: 'earth', weakness: 'frost', resist: 'lightning' },
  mummy_sentinel: { element: 'earth', weakness: 'fire', resist: 'void' },
  crystal_golem: { element: 'earth', weakness: 'lightning', resist: 'physical' },
  abyssal_mage: { element: 'void', weakness: 'light', resist: 'void' },
  obsidian_golem: { element: 'earth', weakness: 'lightning', resist: 'fire' },
  wraith_knight: { element: 'void', weakness: 'light', resist: 'frost' },
  shadow_reaper: { element: 'void', weakness: 'light', resist: 'void' },
  magma_boss: { element: 'fire', weakness: 'frost', resist: 'fire' },
  glacier_wyrm_boss: { element: 'frost', weakness: 'fire', resist: 'frost' },
  sun_pharaoh_boss: { element: 'light', weakness: 'void', resist: 'fire' },
  dungeon_overlord: { element: 'void', weakness: 'light', resist: 'physical' },
  void_colossus: { element: 'void', weakness: 'light', resist: 'void' },
  forest_treant: { element: 'earth', weakness: 'fire', resist: 'lightning' },
  mire_slime: { element: 'earth', weakness: 'frost', resist: 'physical' },
  storm_harpy: { element: 'lightning', weakness: 'earth', resist: 'light' },
  crimson_drake: { element: 'fire', weakness: 'frost', resist: 'fire' },
};

export function computeElementalMultiplier(
  attackElement: ElementalType | undefined,
  targetArchetype: MonsterArchetype,
  terrainKind?: TerrainZoneDef['kind']
): { multiplier: number; tag: 'weakness' | 'resist' | 'terrain_boost' | 'terrain_damp' | 'neutral' } {
  const el = attackElement || 'physical';
  const profile = MONSTER_WORLD_PROFILES[targetArchetype];
  let mult = 1.0;
  let tag: 'weakness' | 'resist' | 'terrain_boost' | 'terrain_damp' | 'neutral' = 'neutral';

  if (profile) {
    if (profile.weakness === el) {
      mult *= 1.35;
      tag = 'weakness';
    } else if (profile.resist === el) {
      mult *= 0.72;
      tag = 'resist';
    }
  }

  if (terrainKind === 'water_lake' || terrainKind === 'healing_spring') {
    if (el === 'lightning') {
      mult *= WORLD_MANA_STAMINA_LAWS.waterLightningDmgMult;
      tag = 'terrain_boost';
    } else if (el === 'fire') {
      mult *= WORLD_MANA_STAMINA_LAWS.waterFireDmgMult;
      if (tag === 'neutral') tag = 'terrain_damp';
    }
  } else if (terrainKind === 'magma_pool' && el === 'fire') {
    mult *= WORLD_MANA_STAMINA_LAWS.magmaFireDmgMult;
    if (tag === 'neutral') tag = 'terrain_boost';
  }

  return { multiplier: Number(mult.toFixed(2)), tag };
}

export const WORLD_CITIES: WorldCityDef[] = [
  {
    id: 'haven_sanctuary',
    nameAr: 'مدينة الملاذ الآمنة',
    nameEn: 'Haven Sanctuary City',
    regionId: 'haven_village',
    subtitleAr: 'العاصمة المركزية للنقابة، الحدادين، النُزل، وبرج الأثير وبوابات الساحات.',
    subtitleEn: 'Central capital housing the Adventurers Guild, Forge, Inn, Arcane Tower, and Arena Gates.',
    x: 0,
    z: 0,
    safeRadius: 78,
    accentColor: '#E6B85C',
  },
  {
    id: 'crystal_harbor',
    nameAr: 'ميناء البلورات الجنوبي',
    nameEn: 'Crystal Harbor',
    regionId: 'crystal_lake',
    subtitleAr: 'مدينة تجارية آمنة على ضفاف بحيرة الكريستال تضم سوق قوافل ونُزلاً للمستكشفين.',
    subtitleEn: 'Safe lakeside trading port featuring a Caravan Exchange and Travelers Inn.',
    x: 45,
    z: 310,
    safeRadius: 28,
    accentColor: '#38BDF8',
  },
  {
    id: 'ironforge_bastion',
    nameAr: 'حصن الحدّادين البركاني',
    nameEn: 'Ironforge Bastion',
    regionId: 'dragon_ridge',
    subtitleAr: 'حصن جبلي محمي عند تخوم هضبة التنين، متخصص في صهر السيوف وتحصين الدروع.',
    subtitleEn: 'Fortified mountain outpost on Dragon Ridge specializing in master blacksmithing.',
    x: -335,
    z: 38,
    safeRadius: 28,
    accentColor: '#F97316',
  },
  {
    id: 'frostwatch_citadel',
    nameAr: 'قلعة مراقبة الصقيع',
    nameEn: 'Frostwatch Citadel',
    regionId: 'frost_peaks',
    subtitleAr: 'ثكنة شمالية آمنة لحراس الشمال توفر عقود النقابة وأختام المغارات العميقة.',
    subtitleEn: 'Northern border citadel providing Guild contracts and Dungeon Seals.',
    x: -245,
    z: -390,
    safeRadius: 28,
    accentColor: '#7DD3FC',
  },
];

export const WORLD_BUILDINGS: WorldBuildingDef[] = [
  {
    id: 'bld_haven_guild',
    cityId: 'haven_sanctuary',
    interiorKind: 'guild_hall',
    nameAr: 'مقر نقابة المغامرين',
    nameEn: 'Adventurers Guild Hall',
    subtitleAr: 'عقود النقابة · شراء أختام المغارات · تجنيد مرتزق',
    subtitleEn: 'Guild Contracts · Dungeon Seals · Mercenary Hire',
    keeperNameAr: 'القائد كايل',
    keeperNameEn: 'Commander Kael',
    x: 0,
    z: -36,
    accentColor: '#E6B85C',
  },
  {
    id: 'bld_haven_smith',
    cityId: 'haven_sanctuary',
    interiorKind: 'blacksmith',
    nameAr: 'حدادة برون الملكية',
    nameEn: 'Bronn Royal Smithy',
    subtitleAr: 'تطوير الأسلحة · شحذ النصل · صناعة أحجار الصقل',
    subtitleEn: 'Upgrade Weapons · Hone Blade · Craft Reforge Stones',
    keeperNameAr: 'الحدّاد برون',
    keeperNameEn: 'Master Smith Bronn',
    x: -28,
    z: -20,
    accentColor: '#F97316',
  },
  {
    id: 'bld_haven_shop',
    cityId: 'haven_sanctuary',
    interiorKind: 'bag_shop',
    nameAr: 'متجر الحقائب والجرعات',
    nameEn: 'Bag & Potion Outfitter',
    subtitleAr: 'شراء الحقائب المادية (0 مانا) · جرعات القتال · تنظيم المخزون',
    subtitleEn: 'Physical Bags (0 Mana) · Combat Potions · Storage Desk',
    keeperNameAr: 'الخيميائية ليرا',
    keeperNameEn: 'Outfitter Lyra',
    x: 28,
    z: -20,
    accentColor: '#10B981',
  },
  {
    id: 'bld_haven_inn',
    cityId: 'haven_sanctuary',
    interiorKind: 'inn',
    nameAr: 'نُزُل الملاذ الدافئ',
    nameEn: 'Haven Hearth Inn',
    subtitleAr: 'استراحة كاملة (40 ذهب): شفاء 100% + بركة +20% ذهب وخبرة لـ 3 جولات',
    subtitleEn: 'Full Rest (40 Gold): 100% Restore + Rested +20% Gold/XP for 3 battles',
    keeperNameAr: 'صاحبة النُزل ميرا',
    keeperNameEn: 'Innkeeper Mira',
    x: -28,
    z: 22,
    accentColor: '#F59E0B',
  },
  {
    id: 'bld_haven_arcane',
    cityId: 'haven_sanctuary',
    interiorKind: 'arcane_tower',
    nameAr: 'برج الأثير والأرواح',
    nameEn: 'Arcane Ether Tower',
    subtitleAr: 'ميثاق استدعاء المرافق · توسيع المخزن الفراغي · فحص المعابد',
    subtitleEn: 'Ether Summon Pact · Spatial Vault Upgrade · Temple Blessings',
    keeperNameAr: 'أوريون وإلينا',
    keeperNameEn: 'Orion & Elina',
    x: 28,
    z: 22,
    accentColor: '#38BDF8',
  },
  {
    id: 'bld_harbor_exchange',
    cityId: 'crystal_harbor',
    interiorKind: 'bag_shop',
    nameAr: 'سوق قوافل الميناء',
    nameEn: 'Harbor Caravan Exchange',
    subtitleAr: 'حقائب مادية وجرعات ومخزن آمن (0 مانا) على ضفة البحيرة',
    subtitleEn: 'Physical Bags, Potions & Safe Vault Access (0 Mana) at Crystal Harbor',
    keeperNameAr: 'التاجر سليم',
    keeperNameEn: 'Merchant Salim',
    x: 45,
    z: 304,
    accentColor: '#38BDF8',
  },
  {
    id: 'bld_harbor_inn',
    cityId: 'crystal_harbor',
    interiorKind: 'inn',
    nameAr: 'نُزُل البحيرة المتلألئة',
    nameEn: 'Crystal Harbor Inn',
    subtitleAr: 'استراحة المسافرين الكاملة (+20% ذهب وخبرة لـ 3 جولات)',
    subtitleEn: 'Full Harbor Rest (100% Recovery + 3-Match Rested Bonus)',
    keeperNameAr: 'حارس الميناء',
    keeperNameEn: 'Harbor Keeper',
    x: 62,
    z: 316,
    accentColor: '#F59E0B',
  },
  {
    id: 'bld_ironforge_smithy',
    cityId: 'ironforge_bastion',
    interiorKind: 'blacksmith',
    nameAr: 'مصهر التنين للحدادة',
    nameEn: 'Dragonscale Great Forge',
    subtitleAr: 'تطوير السيوف والعتاد وتصنيع أحجار الصقل قرب هضبة التنين',
    subtitleEn: 'Highland Forging, Weapon Honing & Sharpening Stones',
    keeperNameAr: 'الحدّاد ثورين',
    keeperNameEn: 'Forge Master Thorin',
    x: -345,
    z: 30,
    accentColor: '#F97316',
  },
  {
    id: 'bld_frostwatch_hall',
    cityId: 'frostwatch_citadel',
    interiorKind: 'guild_hall',
    nameAr: 'قاعة حرس الصقيع',
    nameEn: 'Frostwatch Guild Hall',
    subtitleAr: 'صرف الموارد بشارات النقابة وشراء أختام المغارات وتجنيد المرتزقة',
    subtitleEn: 'Trade Resources for Marks, Buy Dungeon Seals & Hire Mercenaries',
    keeperNameAr: 'القائدة أستريد',
    keeperNameEn: 'Warden Astrid',
    x: -252,
    z: -382,
    accentColor: '#7DD3FC',
  },
];

export function isInSafeCity(x: number, z: number): WorldCityDef | null {
  for (const city of WORLD_CITIES) {
    if (Math.hypot(x - city.x, z - city.z) <= city.safeRadius) {
      return city;
    }
  }
  for (const ac of ATLAS_CITIES) {
    if (Math.hypot(x - ac.x, z - ac.z) <= ac.safeRadius) {
      const realm = ATLAS_REALMS[ac.realmId];
      return {
        id: ac.id,
        nameAr: ac.nameAr,
        nameEn: ac.nameEn,
        regionId: ac.regionId,
        subtitleAr: `${realm.nameAr} · ${ac.isPort ? 'ميناء آمن' : 'مدينة آمنة'}`,
        subtitleEn: `${realm.nameEn} · ${ac.isPort ? 'Safe Harbor' : 'Safe City'}`,
        x: ac.x,
        z: ac.z,
        safeRadius: ac.safeRadius,
        accentColor: ac.accentColor,
      };
    }
  }
  return null;
}

export const WORLD_TEMPLES: WorldTempleDef[] = [
  {
    id: 'temple_valor',
    nameAr: 'معبد الشجاعة القرمزي',
    nameEn: 'Crimson Temple of Valor',
    regionId: 'dragon_ridge',
    x: -415,
    z: 85,
    subtitleAr: 'اختبار القوة والبسالة الجسدية',
    subtitleEn: 'Trial of Physical Might & Resolve',
    loreAr: 'لا تُمنح بركة اللهب إلا لمن بنى جسده بالانضباط؛ يرفع صاحبه قوة الضربات الثقيلة والحيوية.',
    loreEn: 'Only those who forge their body through discipline earn the Flame Oath.',
    accentColor: '#F97316',
    requiredLevel: 2,
    requiredStats: { str: 4, vit: 3 },
    rewardStatBonus: { str: 2, vit: 1 },
    rewardGold: 240,
    rewardMarks: 15,
    rewardTitleAr: 'مبارك الشجاعة',
    rewardTitleEn: 'Blessed of Valor',
  },
  {
    id: 'temple_ether',
    nameAr: 'معبد الأثير السماوي',
    nameEn: 'Celestial Temple of Ether',
    regionId: 'arcane_observatory',
    x: 330,
    z: 315,
    subtitleAr: 'اختبار الحكمة وتدفق المانا',
    subtitleEn: 'Trial of Arcane Intellect & Mana',
    loreAr: 'منارة معرفية تفتح قنوات المانا العميقة لمن أثبت إتقانه للسحر والروح.',
    loreEn: 'An arcane sanctuary expanding Mana channels for proven scholars.',
    accentColor: '#38BDF8',
    requiredLevel: 2,
    requiredStats: { int: 4, spr: 3 },
    rewardStatBonus: { int: 2, spr: 1 },
    rewardGold: 220,
    rewardMarks: 18,
    rewardTitleAr: 'حكيم الأثير',
    rewardTitleEn: 'Ether Sage',
  },
  {
    id: 'temple_wind',
    nameAr: 'معبد الرياح والمستكشفين',
    nameEn: 'Temple of Gale & Pathfinders',
    regionId: 'emerald_forest',
    x: -205,
    z: -355,
    subtitleAr: 'اختبار الخفة والدقة والحظ',
    subtitleEn: 'Trial of Agility, Precision & Fortune',
    loreAr: 'يمنح الرحّالة السريعين بصيرةً في القفز والمراوغة وكشف أسرار القارة.',
    loreEn: 'Grants swift pathfinders superior evasion and sharper strikes.',
    accentColor: '#10B981',
    requiredLevel: 2,
    requiredStats: { agi: 4, dex: 3 },
    rewardStatBonus: { agi: 2, lck: 1 },
    rewardGold: 260,
    rewardMarks: 16,
    rewardTitleAr: 'رفيق الرياح',
    rewardTitleEn: 'Wind Walker',
  },
  {
    id: 'temple_aegis',
    nameAr: 'معبد الحصن الأبدي',
    nameEn: 'Sanctuary of the Eternal Aegis',
    regionId: 'forgotten_ruins',
    x: 385,
    z: -55,
    subtitleAr: 'اختبار الصمود الأعلى والحماية',
    subtitleEn: 'Trial of Unbreakable Defense',
    loreAr: 'مزار الحراس الأقدم؛ لا يفتح أبوابه إلا للأبطال الذين صقلوا درعهم وبراعتهم.',
    loreEn: 'Ancient bastion honoring defenders who master parry and endurance.',
    accentColor: '#E6B85C',
    requiredLevel: 3,
    requiredStats: { def: 5, vit: 4 },
    rewardStatBonus: { def: 2, vit: 2 },
    rewardGold: 320,
    rewardMarks: 22,
    rewardTitleAr: 'درع القارة',
    rewardTitleEn: 'Continent Aegis',
  },
];

export function checkTempleQualification(
  temple: WorldTempleDef,
  level: number,
  stats: AvatarStats,
  claimedTemples: string[],
  lang: AppLanguage = 'ar'
): { qualified: boolean; alreadyClaimed: boolean; missing: string[] } {
  const alreadyClaimed = claimedTemples.includes(temple.id);
  const missing: string[] = [];
  const isEn = lang === 'en';
  if (level < temple.requiredLevel) {
    missing.push(isEn ? `Level ${temple.requiredLevel}` : `المستوى ${temple.requiredLevel}`);
  }
  for (const [k, reqVal] of Object.entries(temple.requiredStats)) {
    const statKey = k as keyof AvatarStats;
    const val = stats[statKey] || 1;
    if (reqVal && val < reqVal) {
      missing.push(`${statKey.toUpperCase()} ${val}/${reqVal}`);
    }
  }
  return {
    qualified: !alreadyClaimed && missing.length === 0,
    alreadyClaimed,
    missing,
  };
}

export interface CompanionContractDef {
  kind: CompanionUnlockKind;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  costGold: number;
  costGems: number;
  requiresIntOrSpr?: number;
  combatManaCost: number;
  accentColor: string;
}

export const COMPANION_CONTRACTS: Record<CompanionUnlockKind, CompanionContractDef> = {
  mercenary: {
    kind: 'mercenary',
    titleAr: 'تجنيد مرتزق من النقابة',
    titleEn: 'Hire Guild Mercenary',
    descAr: 'مقاتل مأجور من نقابة المغامرين يُستأجر بالذهب ويعمل في المعارك بـ 0 مانا صيانة.',
    descEn: 'Contracted Guild NPC hired with Gold; deploys to battle with 0 Mana summon upkeep.',
    costGold: 450,
    costGems: 0,
    combatManaCost: 0,
    accentColor: '#E6B85C',
  },
  summon: {
    kind: 'summon',
    titleAr: 'ميثاق استدعاء كائن أثيري',
    titleEn: 'Ether Spirit Summon Pact',
    descAr: 'كائن مستدعى يرتبط بروحك السحرية (يتطلب ذكاء أو روح ≥ 4، ويستهلك 28 مانا عند الاستدعاء بالمعركة).',
    descEn: 'Arcane summoned spirit bound to your mana (requires INT or SPR ≥ 4; costs 28 Mana to summon/resummon).',
    costGold: 280,
    costGems: 8,
    requiresIntOrSpr: 4,
    combatManaCost: WORLD_MANA_STAMINA_LAWS.companionSummonCastMana,
    accentColor: '#38BDF8',
  },
};

export const MERCENARY_ARCHETYPES: import('../types/game').CompanionArchetypeDef[] = [
  {
    id: 'merc_vanguard',
    kind: 'mercenary',
    role: 'striker',
    nameAr: 'كايدن — نصل الفجر المأجور',
    nameEn: 'Kaiden — Dawnblade Merc',
    titleAr: 'فارس نقابة مأجور',
    titleEn: 'Hired Guild Blade',
    descAr: 'مبارز هجومي متوازن يندفع لتمزيق الخطوط الأمامية بضربات حاسمة و0 تكلفة مانا.',
    descEn: 'Balanced vanguard mercenary who cleaves frontlines with zero Mana upkeep.',
    weaponId: 'vanguard_sword',
    headStyle: 'knight_helm',
    armorStyle: 'plate',
    backGear: 'back_scabbard',
    auraStyle: 'royal_gold',
    primaryColor: '#475569',
    secondaryColor: '#1E293B',
    accentColor: '#E6B85C',
    scale: 0.98,
    baseHpMult: 0.9,
    baseDmgMult: 0.86,
    skillNameAr: 'اندفاع النصل المأجور',
    skillNameEn: 'Vanguard Cleave',
  },
  {
    id: 'merc_warden',
    kind: 'mercenary',
    role: 'guardian',
    nameAr: 'دورين — حارس الحصن الصلب',
    nameEn: 'Dorin — Ironward Sentinel',
    titleAr: 'مدافع نقابة ثقيل',
    titleEn: 'Guild Heavy Sentinel',
    descAr: 'جندي ثقيل يمتص الصدمات ويطلق موجات درع تحمي البطل عند الاقتراب.',
    descEn: 'Heavy armored sentinel who absorbs boss aggro and deploys protective shockwaves.',
    weaponId: 'aegis_greatshield',
    headStyle: 'horned_helm',
    armorStyle: 'titan_mail',
    backGear: 'war_banner',
    auraStyle: 'none',
    primaryColor: '#334155',
    secondaryColor: '#0F172A',
    accentColor: '#38BDF8',
    scale: 1.06,
    baseHpMult: 1.25,
    baseDmgMult: 0.68,
    skillNameAr: 'صرخة الحصن الحديدي',
    skillNameEn: 'Aegis Taunt Pulse',
  },
  {
    id: 'merc_ranger',
    kind: 'mercenary',
    role: 'striker',
    nameAr: 'سيلين — رامية الشمس',
    nameEn: 'Seline — Sunburst Ranger',
    titleAr: 'صائدة بعيدة المدى',
    titleEn: 'Guild Longbow Scout',
    descAr: 'تغطي ميدان القتال بسهام شمسية بعيدة المدى وتدعم الهجوم من الخلف.',
    descEn: 'Ranged Guild scout firing solar arrows from safe flank distance.',
    weaponId: 'solar_bow',
    headStyle: 'shadow_hood',
    armorStyle: 'nomad_cloak',
    backGear: 'battle_cape',
    auraStyle: 'ember_sparks',
    primaryColor: '#1E3A2F',
    secondaryColor: '#0F172A',
    accentColor: '#F59E0B',
    scale: 0.94,
    baseHpMult: 0.78,
    baseDmgMult: 0.92,
    skillNameAr: 'وابل السهام الشمسية',
    skillNameEn: 'Solar Arrow Volley',
  },
];

export const SPIRIT_FORMS: import('../types/game').CompanionArchetypeDef[] = [
  {
    id: 'spirit_wisp',
    kind: 'summon',
    role: 'healer',
    nameAr: 'طيف الأثير المبارك',
    nameEn: 'Blessed Ether Wisp',
    titleAr: 'روح شافية مستدعاة',
    titleEn: 'Summoned Healing Spirit',
    descAr: 'كائن روحاني يرمم صحة البطل بنبضات دورية ويطلق أشعة أثيرية تتضاعف بالروح والذكاء.',
    descEn: 'Arcane spirit pulsing periodic heals and radiant bolts scaling with SPR & INT.',
    weaponId: 'astral_censer',
    headStyle: 'phoenix_crest',
    armorStyle: 'arcane_robe',
    backGear: 'energy_wings',
    auraStyle: 'royal_gold',
    primaryColor: '#0F766E',
    secondaryColor: '#042F2E',
    accentColor: '#34D399',
    scale: 0.86,
    baseHpMult: 0.78,
    baseDmgMult: 0.72,
    skillNameAr: 'نبضة ملاذ الأثير',
    skillNameEn: 'Ether Sanctuary Pulse',
  },
  {
    id: 'spirit_frost',
    kind: 'summon',
    role: 'striker',
    nameAr: 'شيطان الصقيع المستدعى',
    nameEn: 'Frostbite Familiar',
    titleAr: 'روح قتال عنصرية',
    titleEn: 'Elemental Battle Familiar',
    descAr: 'كائن جليدي هجومي يجمّد الوحوش بسحر الفراغ والصقيع ويتضخم مع سمات السحر.',
    descEn: 'Aggressive frost-void spirit slowing enemies with arcane shards.',
    weaponId: 'void_staff',
    headStyle: 'void_mask',
    armorStyle: 'mystic',
    backGear: 'frost_wings',
    auraStyle: 'frost_mist',
    primaryColor: '#1E3A8A',
    secondaryColor: '#0F172A',
    accentColor: '#38BDF8',
    scale: 0.9,
    baseHpMult: 0.84,
    baseDmgMult: 0.98,
    skillNameAr: 'رمح الصقيع الأثيري',
    skillNameEn: 'Frost Lance Surge',
  },
  {
    id: 'spirit_seraph',
    kind: 'summon',
    role: 'guardian',
    nameAr: 'سيراف الحماية الذهبي',
    nameEn: 'Aegis Seraph Spirit',
    titleAr: 'روح حارسة مستدعاة',
    titleEn: 'Summoned Guardian Seraph',
    descAr: 'روح حارسة تمنح هالة درع دورية للبطل وتتلقى الهجمات القريبة بصلابة عالية.',
    descEn: 'Guardian seraph projecting shields around the hero while holding frontline pressure.',
    weaponId: 'radiant_scepter',
    headStyle: 'war_crown',
    armorStyle: 'paladin_aegis',
    backGear: 'flame_halo',
    auraStyle: 'void_pulse',
    primaryColor: '#4C1D95',
    secondaryColor: '#1E1B4B',
    accentColor: '#C084FC',
    scale: 0.96,
    baseHpMult: 1.15,
    baseDmgMult: 0.76,
    skillNameAr: 'درع السيراف المبارك',
    skillNameEn: 'Seraphic Ward',
  },
];

export const ALL_COMPANION_ARCHETYPES = [...MERCENARY_ARCHETYPES, ...SPIRIT_FORMS];

export function getCompanionArchetype(
  archetypeId: string | undefined,
  kind: CompanionUnlockKind | undefined
): import('../types/game').CompanionArchetypeDef {
  if (archetypeId) {
    const found = ALL_COMPANION_ARCHETYPES.find((a) => a.id === archetypeId);
    if (found) return found;
  }
  return kind === 'summon' ? SPIRIT_FORMS[0] : MERCENARY_ARCHETYPES[0];
}

export const COMPANION_BOND_MAX_LEVEL = 5;

export function getCompanionBondUpgradeCost(currentBondLevel: number): {
  gold: number;
  marks: number;
} {
  const lv = Math.max(1, Math.round(currentBondLevel || 1));
  return {
    gold: 180 * lv,
    marks: 4 * lv,
  };
}

export function getCompanionCombatScaling(
  playerStats: AvatarStats,
  kind: CompanionUnlockKind | undefined,
  bondLevel = 1,
  archetype?: import('../types/game').CompanionArchetypeDef
): {
  hpScale: number;
  dmgScale: number;
  healPowerPct: number;
  bondLevel: number;
  cooldownFactor: number;
} {
  const bond = Math.max(1, Math.min(COMPANION_BOND_MAX_LEVEL, Math.round(bondLevel || 1)));
  const bondBonus = (bond - 1) * 0.14;
  const intSprBonus = ((playerStats.int || 1) + (playerStats.spr || 1)) * 0.018;
  const strDefBonus = ((playerStats.str || 1) + (playerStats.def || 1)) * 0.012;
  const statBonus = kind === 'summon' ? intSprBonus : strDefBonus;

  return {
    hpScale: Number(((archetype?.baseHpMult ?? 0.9) * (1 + bondBonus + statBonus * 0.5)).toFixed(2)),
    dmgScale: Number(((archetype?.baseDmgMult ?? 0.82) * (1 + bondBonus + statBonus)).toFixed(2)),
    healPowerPct: Number((0.12 + (bond - 1) * 0.025 + (playerStats.spr || 1) * 0.004).toFixed(3)),
    bondLevel: bond,
    cooldownFactor: Math.max(0.68, 1 - (bond - 1) * 0.06),
  };
}

export interface CombatForgeArtRecipe {
  key: string;
  weaponId: WeaponId;
  element: SkillElement;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  motionKind: SkillMotionKind;
  damage: number;
  radius: number;
  cooldown: number;
  energyCost: number;
}

const ELEMENT_VISUAL_META: Record<
  SkillElement,
  { color: string; secondaryColor: string; adjAr: string; adjEn: string; repPowerId: PowerId }
> = {
  fire: { color: '#F97316', secondaryColor: '#FDE047', adjAr: 'اللهب', adjEn: 'Blazing', repPowerId: 'inferno_nova' },
  frost: { color: '#38BDF8', secondaryColor: '#E0F2FE', adjAr: 'الصقيع', adjEn: 'Glacial', repPowerId: 'frost_vortex' },
  lightning: { color: '#FACC15', secondaryColor: '#60A5FA', adjAr: 'البرق', adjEn: 'Storm', repPowerId: 'thunder_strike' },
  void: { color: '#A855F7', secondaryColor: '#EC4899', adjAr: 'الهاوية', adjEn: 'Abyssal', repPowerId: 'shadow_blink' },
  light: { color: '#FDE68A', secondaryColor: '#34D399', adjAr: 'الضياء المقدس', adjEn: 'Radiant', repPowerId: 'holy_sanctuary' },
  earth: { color: '#D97706', secondaryColor: '#10B981', adjAr: 'الصخر والبلور', adjEn: 'Shattering', repPowerId: 'crystal_aegis' },
};

const WEAPON_LABEL_META: Record<
  WeaponId,
  { nounAr: string; nounEn: string; motionKind: SkillMotionKind; baseDmg: number; radius: number }
> = {
  vanguard_sword: { nounAr: 'سيف الفجر', nounEn: 'Vanguard Blade', motionKind: 'dash_strike', baseDmg: 175, radius: 6.8 },
  shadow_daggers: { nounAr: 'خناجر الظل', nounEn: 'Shadow Twinfang', motionKind: 'dash_strike', baseDmg: 162, radius: 6.0 },
  storm_hammer: { nounAr: 'مطرقة الزلزال', nounEn: 'Earthshaker Hammer', motionKind: 'aoe_burst', baseDmg: 198, radius: 7.4 },
  dragon_spear: { nounAr: 'رمح التنين', nounEn: 'Dragon Lance', motionKind: 'beam', baseDmg: 184, radius: 7.8 },
  solar_bow: { nounAr: 'قوس الشهب', nounEn: 'Solar Arrow Volley', motionKind: 'sky_rain', baseDmg: 168, radius: 7.5 },
  void_staff: { nounAr: 'صولجان الفراغ', nounEn: 'Arcane Staff Surge', motionKind: 'beam', baseDmg: 186, radius: 7.2 },
  arcane_tome: { nounAr: 'مخطوطة الأثير', nounEn: 'Runic Grimoire Burst', motionKind: 'sky_rain', baseDmg: 176, radius: 7.6 },
  crimson_wand: { nounAr: 'عصا السحر السريع', nounEn: 'Quickcast Wand Pulse', motionKind: 'aoe_burst', baseDmg: 164, radius: 6.6 },
  radiant_scepter: { nounAr: 'صولجان البركة', nounEn: 'Radiant Scepter Wave', motionKind: 'sanctuary_ward', baseDmg: 158, radius: 7.4 },
  astral_censer: { nounAr: 'مبخرة النجوم', nounEn: 'Astral Censer Nova', motionKind: 'sanctuary_ward', baseDmg: 155, radius: 7.5 },
  bastion_mace: { nounAr: 'صولجان الحصن', nounEn: 'Bastion Smash', motionKind: 'aoe_burst', baseDmg: 182, radius: 6.5 },
  aegis_greatshield: { nounAr: 'درع القلعة', nounEn: 'Aegis Shield Breaker', motionKind: 'sanctuary_ward', baseDmg: 170, radius: 6.8 },
  soul_reaver_scythe: { nounAr: 'منجل الأرواح', nounEn: 'Soul Reaver Cleave', motionKind: 'aoe_burst', baseDmg: 205, radius: 7.4 },
  celestial_halberd: { nounAr: 'مطرد السماء', nounEn: 'Celestial Halberd Thrust', motionKind: 'dash_strike', baseDmg: 192, radius: 7.6 },
  chrono_twinblades: { nounAr: 'نصلا الزمن', nounEn: 'Chrono Twin Slash', motionKind: 'dash_strike', baseDmg: 185, radius: 6.8 },
  abyssal_greatsword: { nounAr: 'سيف الهاوية العظيم', nounEn: 'Abyssal Greatsword Rend', motionKind: 'aoe_burst', baseDmg: 215, radius: 7.8 },
  astral_grimoire: { nounAr: 'مجلد النجوم', nounEn: 'Astral Grimoire Barrage', motionKind: 'beam', baseDmg: 194, radius: 8.2 },
  eclipse_catalyst: { nounAr: 'محفز الكسوف', nounEn: 'Eclipse Forbidden Nova', motionKind: 'sky_rain', baseDmg: 208, radius: 8.4 },
  phoenix_totem_staff: { nounAr: 'طوطم العنقاء', nounEn: 'Phoenix Spirit Surge', motionKind: 'sanctuary_ward', baseDmg: 176, radius: 7.8 },
  immortal_prism_shield: { nounAr: 'درع المنشور الخالد', nounEn: 'Prism Aegis Radiance', motionKind: 'sanctuary_ward', baseDmg: 184, radius: 7.2 },
};

export const FEATURED_COMBAT_FORGE_RECIPES: CombatForgeArtRecipe[] = [
  {
    key: 'vanguard_sword:fire',
    weaponId: 'vanguard_sword',
    element: 'fire',
    nameAr: 'نصل اللهب المندفع',
    nameEn: 'Blazing Sword Cleave',
    descAr: 'وليد دمج ضربة السيف مع سحر النار في لحظة واحدة؛ اندفاع ناري يحرق الصفوف.',
    descEn: 'Forged live by chaining Sword Strike into Fire Magic; ignites an explosive flame cleave.',
    motionKind: 'dash_strike',
    damage: 188,
    radius: 7.0,
    cooldown: 5.8,
    energyCost: 26,
  },
  {
    key: 'vanguard_sword:lightning',
    weaponId: 'vanguard_sword',
    element: 'lightning',
    nameAr: 'وميض سيف الرعد',
    nameEn: 'Stormblade Flash Arc',
    descAr: 'دمج قاطع بين ضربة السيف وصاعقة البرق لصدم الخصوم بسرعة الضوء.',
    descEn: 'Lightning-infused blade art forged by chaining Sword Strikes with Thunder Magic.',
    motionKind: 'dash_strike',
    damage: 182,
    radius: 7.2,
    cooldown: 5.4,
    energyCost: 25,
  },
  {
    key: 'dragon_spear:fire',
    weaponId: 'dragon_spear',
    element: 'fire',
    nameAr: 'رمح الجحيم الثاقب',
    nameEn: 'Inferno Dragon Piercer',
    descAr: 'شعاع طعنة نارية طويلة المدى مبتكرة من اندفاع الرمح وسط لهب القتال.',
    descEn: 'Long-range magma lance forged mid-combat from Dragon Spear + Fire.',
    motionKind: 'beam',
    damage: 196,
    radius: 8.0,
    cooldown: 6.2,
    energyCost: 28,
  },
  {
    key: 'storm_hammer:earth',
    weaponId: 'storm_hammer',
    element: 'earth',
    nameAr: 'مطرقة الصدع البلوري',
    nameEn: 'Tectonic Crystal Slam',
    descAr: 'هزة أرضية ثقيلة مبتكرة من ضربات المطرقة مع طاقة الأرض الواقية.',
    descEn: 'Shattering earth-crystal shockwave forged from Hammer + Earth.',
    motionKind: 'aoe_burst',
    damage: 205,
    radius: 7.8,
    cooldown: 6.8,
    energyCost: 30,
  },
  {
    key: 'shadow_daggers:frost',
    weaponId: 'shadow_daggers',
    element: 'frost',
    nameAr: 'رقصة خناجر الصقيع',
    nameEn: 'Frostfang Shadow Flurry',
    descAr: 'طعنات متتابعة باردة تبطئ الأعداء وتخترق دفاعاتهم.',
    descEn: 'Cryo-laced dagger flurry forged from Shadow Daggers + Frost.',
    motionKind: 'dash_strike',
    damage: 174,
    radius: 6.4,
    cooldown: 5.0,
    energyCost: 24,
  },
  {
    key: 'solar_bow:fire',
    weaponId: 'solar_bow',
    element: 'fire',
    nameAr: 'وابل سهام النيازك',
    nameEn: 'Meteor Arrow Rain',
    descAr: 'مطر من السهام المشتعلة مبتكر من إطلاق القوس مع طاقة النار.',
    descEn: 'Sky rain of scorching arrows forged by chaining Bow Fire with Inferno Magic.',
    motionKind: 'sky_rain',
    damage: 185,
    radius: 8.2,
    cooldown: 6.4,
    energyCost: 28,
  },
  {
    key: 'void_staff:void',
    weaponId: 'void_staff',
    element: 'void',
    nameAr: 'شعاع انهيار الفراغ',
    nameEn: 'Abyssal Singularity Beam',
    descAr: 'حزمة فراغ مركّزة تمزق دروع الزعماء وتستنزف طاقتهم.',
    descEn: 'Concentrated void beam forged by weaving Staff strikes with Abyssal Magic.',
    motionKind: 'beam',
    damage: 195,
    radius: 7.6,
    cooldown: 6.2,
    energyCost: 29,
  },
  {
    key: 'aegis_greatshield:light',
    weaponId: 'aegis_greatshield',
    element: 'light',
    nameAr: 'حصن السيف المقدس',
    nameEn: 'Radiant Bastion Surge',
    descAr: 'انفجار ضوئي حامٍ يمنح البطل درعاً ويدفع الوحوش المحيطة.',
    descEn: 'Protective light shockwave forged from Greatshield + Light.',
    motionKind: 'sanctuary_ward',
    damage: 168,
    radius: 7.4,
    cooldown: 6.5,
    energyCost: 26,
  },
];

export function forgeWeaponElementSkill(
  weaponId: WeaponId,
  element: SkillElement,
  lang: AppLanguage = 'ar'
): CustomSkillDef {
  const key = `${weaponId}:${element}`;
  const exact = FEATURED_COMBAT_FORGE_RECIPES.find((r) => r.key === key);
  const elMeta = ELEMENT_VISUAL_META[element] || ELEMENT_VISUAL_META.fire;
  const wpMeta = WEAPON_LABEL_META[weaponId] || WEAPON_LABEL_META.vanguard_sword;
  const isEn = lang === 'en';

  const name = exact
    ? isEn
      ? exact.nameEn
      : exact.nameAr
    : isEn
    ? `${elMeta.adjEn} ${wpMeta.nounEn}`
    : `${wpMeta.nounAr} — فن ${elMeta.adjAr}`;

  const description = exact
    ? isEn
      ? exact.descEn
      : exact.descAr
    : isEn
    ? `Combat-forged technique uniting ${wpMeta.nounEn} strikes with ${elMeta.adjEn} Mana.`
    : `تقنية قتالية مبتكرة تلقائياً من دمج ضربات ${wpMeta.nounAr} مع طاقة ${elMeta.adjAr}.`;

  return {
    id: `custom_forge_${weaponId}_${element}`,
    name,
    role: weaponId === 'radiant_scepter' || weaponId === 'astral_censer' ? 'support' : weaponId === 'aegis_greatshield' ? 'defense' : 'melee',
    tagline: isEn ? `Combat-Forged • ${elMeta.adjEn} Art` : `ابتكار ميداني • فن ${elMeta.adjAr}`,
    description,
    cooldown: exact?.cooldown ?? 5.8,
    energyCost: exact?.energyCost ?? 26,
    damage: exact?.damage ?? wpMeta.baseDmg,
    radius: exact?.radius ?? wpMeta.radius,
    color: elMeta.color,
    secondaryColor: elMeta.secondaryColor,
    element,
    secondaryElement: element,
    motionKind: exact?.motionKind ?? wpMeta.motionKind,
    costGold: 0,
    costGems: 0,
    isCustom: true,
    basePair: [elMeta.repPowerId, elMeta.repPowerId],
    forgedWeaponId: weaponId,
    createdAt: Date.now(),
  };
}
