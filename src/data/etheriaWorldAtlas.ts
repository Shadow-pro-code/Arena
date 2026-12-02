import type { MonsterArchetype, OverworldNodeKind, SceneryPropDef } from '../types/game';

/**
 * Etheria Canonical Master World Atlas (V0.008 — Stage 1)
 * ---------------------------------------------------------------------------
 * 100% deterministic, zero-randomness geographic & political foundation.
 * Proportions calibrated mathematically to:
 *  - ~40% Land / ~60% Ocean & Seas
 *  - ~45% of Land Civilized (1 Empire + 3 Kingdoms + Elf & Fairy Realms + 100 Fixed Cities)
 *  - ~55% of Land Wild (2 Volcanoes, Mountain Ranges, Plateaus, 5 Great Forests, Frontiers)
 *  - Central Subcontinent attached to both West & East Continents, forming
 *    two Inner Seas linked by Straits to the surrounding Great Ocean, plus
 *    one Small Enclosed Eastern Sea, with 7 Major Named Rivers & Bridges.
 */

export const WORLD_ATLAS_RADIUS = 10000; // 20,000m total world diameter

export type AtlasWaterKind =
  | 'land'
  | 'great_ocean'
  | 'north_inner_sea'
  | 'south_inner_sea'
  | 'north_strait'
  | 'south_strait'
  | 'enclosed_east_sea'
  | 'river';

export type AtlasRealmId =
  | 'kingdom_solis'
  | 'empire_etheria'
  | 'kingdom_frostcrown'
  | 'kingdom_orient'
  | 'realm_elf'
  | 'realm_fairy'
  | 'wilderness';

export type AtlasTerrainKind =
  | 'ocean'
  | 'inner_sea'
  | 'strait'
  | 'enclosed_sea'
  | 'river'
  | 'subcontinent_heart'
  | 'plains'
  | 'plateau'
  | 'mountain'
  | 'volcano'
  | 'forest_emerald'
  | 'forest_elf'
  | 'forest_fairy'
  | 'forest_west_pines'
  | 'forest_east_ironwood';

export interface AtlasForestDef {
  id: string;
  nameAr: string;
  nameEn: string;
  ownerTagAr: string;
  ownerTagEn: string;
  x: number;
  z: number;
  rx: number;
  rz: number;
  rot: number;
  color: string;
  biomeId: string;
}

export interface AtlasVolcanoDef {
  id: string;
  nameAr: string;
  nameEn: string;
  x: number;
  z: number;
  craterRadius: number;
  slopeRadius: number;
  color: string;
}

export interface AtlasMountainRangeDef {
  id: string;
  nameAr: string;
  nameEn: string;
  points: Array<{ x: number; z: number }>;
  width: number;
  isPlateau?: boolean;
  color: string;
}

export interface AtlasRiverDef {
  id: string;
  nameAr: string;
  nameEn: string;
  width: number;
  color: string;
  points: Array<{ x: number; z: number }>;
}

export interface AtlasRoadDef {
  id: string;
  nameAr: string;
  nameEn: string;
  points: Array<{ x: number; z: number }>;
  isImperialHighway?: boolean;
}

export interface AtlasBridgeDef {
  id: string;
  riverId: string;
  roadId: string;
  x: number;
  z: number;
  rotY: number;
  width: number;
  length: number;
}

export interface AtlasRealmDef {
  id: AtlasRealmId;
  kind: 'empire' | 'kingdom' | 'forest_realm' | 'wilderness';
  nameAr: string;
  nameEn: string;
  capitalCityId?: string;
  color: string;
  borderColor: string;
}

export type AtlasCityTier = 'capital' | 'citadel' | 'port' | 'town';

export interface AtlasCityDef {
  id: string;
  index: number;
  nameAr: string;
  nameEn: string;
  realmId: Exclude<AtlasRealmId, 'wilderness'>;
  tier: AtlasCityTier;
  x: number;
  z: number;
  safeRadius: number;
  isPort: boolean;
  accentColor: string;
  regionId: string;
  populationEstimate: number;
}

export interface AtlasSeaRouteDef {
  id: string;
  fromCityId: string;
  toCityId: string;
  points: Array<{ x: number; z: number }>;
  nameAr: string;
  nameEn: string;
}

export interface AtlasSample {
  x: number;
  z: number;
  distFromOrigin: number;
  elevation: number; // < 0 water, >= 0 land (0..1+)
  isLand: boolean;
  isShallowShore: boolean;
  waterKind: AtlasWaterKind;
  terrainKind: AtlasTerrainKind;
  realmId: AtlasRealmId;
  isCivilized: boolean;
  riverHit: { river: AtlasRiverDef; dist: number } | null;
  bridgeHit: AtlasBridgeDef | null;
  forestHit: AtlasForestDef | null;
  volcanoHit: AtlasVolcanoDef | null;
  nearestCity: { city: AtlasCityDef; dist: number } | null;
  biomeId: string;
  biomeNameAr: string;
  biomeNameEn: string;
  biomeColor: string;
  skyTint: string;
  props: SceneryPropDef['kind'][];
  nodeKinds: OverworldNodeKind[];
  monsters: MonsterArchetype[];
}

// ---------------------------------------------------------------------------
// 1. Political Realms (1 Empire + 3 Kingdoms + Elf Sanctuary + Fairy Glade)
// ---------------------------------------------------------------------------
export const ATLAS_REALMS: Record<AtlasRealmId, AtlasRealmDef> = {
  empire_etheria: {
    id: 'empire_etheria',
    kind: 'empire',
    nameAr: 'الإمبراطورية الأثيرية العظمى',
    nameEn: 'Grand Etherian Empire',
    capitalCityId: 'aurelia_capital',
    color: '#E6B85C',
    borderColor: '#FDE68A',
  },
  kingdom_solis: {
    id: 'kingdom_solis',
    kind: 'kingdom',
    nameAr: 'مملكة الملاذ والضوء (الوسطى)',
    nameEn: 'Kingdom of Haven & Solis',
    capitalCityId: 'haven_sanctuary',
    color: '#38BDF8',
    borderColor: '#7DD3FC',
  },
  kingdom_frostcrown: {
    id: 'kingdom_frostcrown',
    kind: 'kingdom',
    nameAr: 'مملكة التيجان الصقيعية (الشمال)',
    nameEn: 'Kingdom of Frostcrown',
    capitalCityId: 'stormheim_capital',
    color: '#60A5FA',
    borderColor: '#BAE6FD',
  },
  kingdom_orient: {
    id: 'kingdom_orient',
    kind: 'kingdom',
    nameAr: 'مملكة المشرق الحصينة (الشرق)',
    nameEn: 'Orient Bastion Kingdom',
    capitalCityId: 'orient_capital',
    color: '#F97316',
    borderColor: '#FDBA74',
  },
  realm_elf: {
    id: 'realm_elf',
    kind: 'forest_realm',
    nameAr: 'معقل الإلف الأخضر',
    nameEn: 'Sylvan Elf Canopy Realm',
    capitalCityId: 'sylvanor_capital',
    color: '#10B981',
    borderColor: '#6EE7B7',
  },
  realm_fairy: {
    id: 'realm_fairy',
    kind: 'forest_realm',
    nameAr: 'ملاذ الجنيات المضيء',
    nameEn: 'Luminous Fairy Glade Realm',
    capitalCityId: 'tirnanog_capital',
    color: '#EC4899',
    borderColor: '#F9A8D4',
  },
  wilderness: {
    id: 'wilderness',
    kind: 'wilderness',
    nameAr: 'الأراضي البرية غير المعمورة',
    nameEn: 'Untamed Wildlands',
    color: '#475569',
    borderColor: '#64748B',
  },
};

// ---------------------------------------------------------------------------
// 2. Five Great Forests (including Elf Forest & Fairy Forest)
// ---------------------------------------------------------------------------
export const ATLAS_FORESTS: AtlasForestDef[] = [
  {
    id: 'forest_emerald_sub',
    nameAr: 'غابة الزمرد الوسطى',
    nameEn: 'Central Emerald Forest',
    ownerTagAr: 'إقليم الملاذ الشمالي',
    ownerTagEn: 'Central Subcontinent',
    x: -220,
    z: -390,
    rx: 560,
    rz: 340,
    rot: -0.25,
    color: '#10B981',
    biomeId: 'emerald_forest',
  },
  {
    id: 'forest_elf_sanctuary',
    nameAr: 'غابة الإلف السماوية',
    nameEn: 'Celestial Elf Sanctuary Forest',
    ownerTagAr: 'خاصة بكائنات الإلف',
    ownerTagEn: 'Home of the Elves',
    x: -5100,
    z: -2900,
    rx: 1550,
    rz: 1180,
    rot: 0.22,
    color: '#059669',
    biomeId: 'elf_forest',
  },
  {
    id: 'forest_fairy_glade',
    nameAr: 'غابة الجنيات المضيئة',
    nameEn: 'Luminous Fairy Glade Forest',
    ownerTagAr: 'خاصة بكائنات الجنيات',
    ownerTagEn: 'Home of the Fairies',
    x: 4250,
    z: -1650,
    rx: 1280,
    rz: 980,
    rot: -0.18,
    color: '#EC4899',
    biomeId: 'fairy_forest',
  },
  {
    id: 'forest_west_pines',
    nameAr: 'غابة الصنوبر الغربية العتيقة',
    nameEn: 'Ancient Western Pinewoods',
    ownerTagAr: 'البراري الغربية الجنوبية',
    ownerTagEn: 'South-West Frontier',
    x: -4800,
    z: 3650,
    rx: 1450,
    rz: 1120,
    rot: -0.3,
    color: '#15803D',
    biomeId: 'emerald_forest',
  },
  {
    id: 'forest_east_ironwood',
    nameAr: 'غابة خشب الحديد الشرقية',
    nameEn: 'Eastern Ironwood Forest',
    ownerTagAr: 'المرتفعات الشرقية',
    ownerTagEn: 'Eastern Highlands',
    x: 5650,
    z: 3050,
    rx: 1380,
    rz: 1080,
    rot: 0.28,
    color: '#047857',
    biomeId: 'emerald_forest',
  },
];

// ---------------------------------------------------------------------------
// 3. Two Volcanoes + Mountain Ranges & Plateaus
// ---------------------------------------------------------------------------
export const ATLAS_VOLCANOES: AtlasVolcanoDef[] = [
  {
    id: 'volcano_ignis_west',
    nameAr: 'بركان لهب التنين الغربي',
    nameEn: 'Mount Ignis (West Volcano)',
    x: -6700,
    z: -800,
    craterRadius: 340,
    slopeRadius: 1150,
    color: '#EA580C',
  },
  {
    id: 'volcano_caldera_east',
    nameAr: 'بركان كالديرا الصدع الشرقي',
    nameEn: 'East Caldera Volcano',
    x: 7450,
    z: 1050,
    craterRadius: 320,
    slopeRadius: 1080,
    color: '#DC2626',
  },
];

export const ATLAS_MOUNTAINS: AtlasMountainRangeDef[] = [
  {
    id: 'mtn_west_spine',
    nameAr: 'سلسلة جبال العمود الغربي',
    nameEn: 'Western Sky-Spine Mountains',
    width: 520,
    color: '#64748B',
    points: [
      { x: -6400, z: -4800 },
      { x: -6100, z: -2600 },
      { x: -6500, z: -300 },
      { x: -5800, z: 2200 },
      { x: -6100, z: 4600 },
    ],
  },
  {
    id: 'mtn_north_crown',
    nameAr: 'جبال التاج الصقيعي الشمالية',
    nameEn: 'Northern Frostcrown Peaks',
    width: 480,
    color: '#93C5FD',
    points: [
      { x: -4500, z: -5600 },
      { x: -2900, z: -5200 },
      { x: -1600, z: -4500 },
    ],
  },
  {
    id: 'mtn_east_titan',
    nameAr: 'سلسلة جبال التيتان الشرقية',
    nameEn: 'Eastern Titan Range',
    width: 520,
    color: '#78716C',
    points: [
      { x: 6500, z: -4200 },
      { x: 6900, z: -1800 },
      { x: 7200, z: 800 },
      { x: 6600, z: 3600 },
    ],
  },
  {
    id: 'plateau_west_sky',
    nameAr: 'هضبة السماء الغربية',
    nameEn: 'Western Sky Plateau',
    width: 780,
    isPlateau: true,
    color: '#A8A29E',
    points: [
      { x: -4500, z: -700 },
      { x: -3700, z: -200 },
      { x: -3900, z: 950 },
    ],
  },
  {
    id: 'plateau_east_golden',
    nameAr: 'هضبة المشرق الذهبية',
    nameEn: 'Golden Eastern Plateau',
    width: 760,
    isPlateau: true,
    color: '#D97706',
    points: [
      { x: 3400, z: 1650 },
      { x: 4550, z: 2100 },
      { x: 5400, z: 1350 },
    ],
  },
  {
    id: 'plateau_sub_dragon',
    nameAr: 'هضبة التنين والتلال الوسطى',
    nameEn: 'Subcontinent Dragon Ridge Plateau',
    width: 240,
    isPlateau: true,
    color: '#B45309',
    points: [
      { x: -620, z: 120 },
      { x: -390, z: 60 },
      { x: -250, z: -400 },
    ],
  },
];

// ---------------------------------------------------------------------------
// 4. Seven Major Named Rivers (Guaranteed Continuous Splines to Seas/Ocean)
// ---------------------------------------------------------------------------
export const ATLAS_RIVERS: AtlasRiverDef[] = [
  {
    id: 'river_silver',
    nameAr: 'النهر الفضي الملكي',
    nameEn: 'Royal Silver River',
    width: 26,
    color: '#38BDF8',
    points: [
      { x: -210, z: -560 },
      { x: -40, z: -410 },
      { x: 175, z: -240 }, // Passes right through silver_river starting region!
      { x: 360, z: -480 },
      { x: 520, z: -960 },
      { x: 560, z: -1350 }, // Empties into Northern Inner Sea
    ],
  },
  {
    id: 'river_crystal',
    nameAr: 'نهر الكريستال الجنوبي',
    nameEn: 'Crystal Basin River',
    width: 24,
    color: '#0EA5E9',
    points: [
      { x: -310, z: 190 },
      { x: -120, z: 280 },
      { x: 40, z: 365 }, // Feeds Crystal Lake!
      { x: 140, z: 640 },
      { x: 190, z: 1020 }, // Empties into Southern Inner Sea
    ],
  },
  {
    id: 'river_arcadia_west',
    nameAr: 'نهر أركاديا الإمبراطوري',
    nameEn: 'Arcadia Imperial River',
    width: 38,
    color: '#0284C7',
    points: [
      { x: -6200, z: -950 },
      { x: -5000, z: -1050 },
      { x: -3800, z: -1250 },
      { x: -2600, z: -1550 },
      { x: -1650, z: -1850 }, // Empties into Northern Inner Sea
    ],
  },
  {
    id: 'river_sylvan_elf',
    nameAr: 'نهر الإلف الخالد',
    nameEn: 'Eternal Sylvan River',
    width: 32,
    color: '#2DD4BF',
    points: [
      { x: -4450, z: -4400 },
      { x: -5050, z: -3250 },
      { x: -5650, z: -2450 },
      { x: -6900, z: -2650 },
      { x: -7900, z: -2900 }, // Empties into Western Great Ocean
    ],
  },
  {
    id: 'river_dawn_south_west',
    nameAr: 'نهر الفجر الجنوبي الغربي',
    nameEn: 'Southwest Dawn River',
    width: 34,
    color: '#0EA5E9',
    points: [
      { x: -5600, z: 2350 },
      { x: -4450, z: 2450 },
      { x: -3250, z: 2300 },
      { x: -2100, z: 1950 }, // Empties into Southern Inner Sea
    ],
  },
  {
    id: 'river_orient_enclosed',
    nameAr: 'نهر المشرق المقدس',
    nameEn: 'Sacred Orient River',
    width: 34,
    color: '#06B6D4',
    points: [
      { x: 6400, z: -3100 },
      { x: 5450, z: -2450 },
      { x: 4400, z: -1700 }, // Passes right along Fairy Forest!
      { x: 4950, z: -900 },
      { x: 5450, z: -350 }, // Feeds Small Enclosed Eastern Sea!
    ],
  },
  {
    id: 'river_ash_east',
    nameAr: 'نهر الرماد والحديد الشرقي',
    nameEn: 'Eastern Ash & Iron River',
    width: 36,
    color: '#0284C7',
    points: [
      { x: 6450, z: 1300 },
      { x: 5100, z: 1950 },
      { x: 3750, z: 2550 },
      { x: 2500, z: 2350 },
      { x: 1650, z: 1950 }, // Empties into Southern Inner Sea
    ],
  },
];

// ---------------------------------------------------------------------------
// 5. Fixed Geometry & Coastline Field Equation (Zero Randomness!)
// ---------------------------------------------------------------------------
function distPointToSegmentSq(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq <= 0.0001) return wx * wx + wz * wz;
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  const dx = wx - t * vx;
  const dz = wz - t * vz;
  return dx * dx + dz * dz;
}

function distToPolyline(px: number, pz: number, pts: Array<{ x: number; z: number }>): { dist: number; segAngle: number } {
  let bestSq = Infinity;
  let bestAngle = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const sq = distPointToSegmentSq(px, pz, a.x, a.z, b.x, b.z);
    if (sq < bestSq) {
      bestSq = sq;
      bestAngle = Math.atan2(b.z - a.z, b.x - a.x);
    }
  }
  return { dist: Math.sqrt(bestSq), segAngle: bestAngle };
}

function rotatedEllipseScore(
  px: number,
  pz: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  rot = 0
): number {
  const dx = px - cx;
  const dz = pz - cz;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const lx = dx * c + dz * s;
  const lz = -dx * s + dz * c;
  const norm = Math.hypot(lx / rx, lz / rz);
  return 1 - norm; // > 0 inside ellipse, 0 on boundary, < 0 outside
}

interface LobeSpec {
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  rot?: number;
  weight?: number;
}

// Primary Continental Landmass Lobes (calibrated so total land == ~40.0% of 10,000m circle!)
const CONTINENT_LOBES: LobeSpec[] = [
  // Central Subcontinent (houses all 9 starting regions cleanly around 0,0)
  { cx: 0, cz: 0, rx: 1140, rz: 980, rot: 0.05, weight: 1.05 },
  // Western Isthmus attaching Subcontinent to West Continent
  { cx: -1250, cz: 40, rx: 840, rz: 590, rot: -0.05, weight: 1.0 },
  // Eastern Isthmus attaching Subcontinent to East Continent
  { cx: 1250, cz: -40, rx: 840, rz: 590, rot: 0.05, weight: 1.0 },

  // WEST CONTINENT (Arcadia + Frostcrown + Empire)
  { cx: -4550, cz: 0, rx: 2920, rz: 2520, rot: -0.08, weight: 1.0 },
  { cx: -4800, cz: -3050, rx: 2620, rz: 2520, rot: 0.16, weight: 1.0 },
  { cx: -4450, cz: 3150, rx: 2520, rz: 2420, rot: -0.18, weight: 1.0 },
  { cx: -2750, cz: -4850, rx: 1900, rz: 1240, rot: -0.25, weight: 0.96 }, // North arm bordering North Inner Sea
  { cx: -2650, cz: 4850, rx: 1850, rz: 1180, rot: 0.24, weight: 0.96 }, // South arm bordering South Inner Sea
  { cx: -6850, cz: -1200, rx: 1500, rz: 2300, rot: 0.08, weight: 0.98 }, // Far West Volcanic & Coastal Spur

  // EAST CONTINENT (Orient Kingdom + Fairy Glade + Enclosed Sea Basin)
  { cx: 4650, cz: 0, rx: 2880, rz: 2520, rot: 0.06, weight: 1.0 },
  { cx: 4550, cz: -2950, rx: 2420, rz: 2220, rot: -0.16, weight: 1.0 },
  { cx: 4650, cz: 3000, rx: 2460, rz: 2320, rot: 0.14, weight: 1.0 },
  { cx: 2650, cz: -4650, rx: 1800, rz: 1150, rot: 0.24, weight: 0.96 }, // Northeast arm shaping North Strait
  { cx: 2600, cz: 4650, rx: 1800, rz: 1150, rot: -0.22, weight: 0.96 }, // Southeast arm shaping South Strait
  { cx: 7050, cz: 600, rx: 1450, rz: 2350, rot: -0.06, weight: 0.98 }, // Far East Coast enclosing the Eastern Sea
];

// Subtracted Water Basins (Two Inner Seas + Straits to Great Ocean + Small Enclosed Eastern Sea)
interface SeaCarveSpec {
  id: Exclude<AtlasWaterKind, 'land' | 'great_ocean' | 'river'>;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  rot?: number;
}

const SEA_CARVES: SeaCarveSpec[] = [
  // Northern Inner Sea (between West Continent, East Continent, and north of Subcontinent)
  { id: 'north_inner_sea', cx: 0, cz: -2650, rx: 1750, rz: 1620, rot: 0 },
  // Northern Strait linking Northern Inner Sea to Great Northern Ocean
  { id: 'north_strait', cx: 0, cz: -5350, rx: 760, rz: 1750, rot: 0.04 },
  // Southern Inner Sea (between West Continent, East Continent, and south of Subcontinent)
  { id: 'south_inner_sea', cx: 0, cz: 2650, rx: 1750, rz: 1620, rot: 0 },
  // Southern Strait linking Southern Inner Sea to Great Southern Ocean
  { id: 'south_strait', cx: 0, cz: 5350, rx: 760, rz: 1750, rot: -0.04 },
  // Small Enclosed Eastern Sea (completely landlocked inside East Continent)
  { id: 'enclosed_east_sea', cx: 5650, cz: -200, rx: 860, rz: 740, rot: 0.14 },
];

// Deterministic coastline harmonic perturbation (zero randomness)
function coastlineRipple(x: number, z: number): number {
  const n1 = Math.sin(x * 0.00145 + z * 0.0011) * 0.045;
  const n2 = Math.cos(x * 0.0031 - z * 0.0027) * 0.024;
  const n3 = Math.sin((x + z) * 0.0062) * 0.012;
  return n1 + n2 + n3;
}

export function evaluateBaseGeography(x: number, z: number): {
  elevation: number;
  isLand: boolean;
  isShallowShore: boolean;
  waterKind: AtlasWaterKind;
} {
  const r = Math.hypot(x, z);
  // Protect starter 9-region heart inside Central Subcontinent as guaranteed dry land
  if (r < 680) {
    return { elevation: 0.68, isLand: true, isShallowShore: false, waterKind: 'land' };
  }
  // Outer ocean rim buffer
  if (r > WORLD_ATLAS_RADIUS - 700) {
    return { elevation: -0.85, isLand: false, isShallowShore: false, waterKind: 'great_ocean' };
  }

  let maxLand = -2.0;
  for (const lobe of CONTINENT_LOBES) {
    const sc = rotatedEllipseScore(x, z, lobe.cx, lobe.cz, lobe.rx, lobe.rz, lobe.rot || 0) * (lobe.weight ?? 1);
    if (sc > maxLand) maxLand = sc;
  }

  const ripple = coastlineRipple(x, z);
  let elevation = maxLand + ripple;

  // Check Inner Seas, Straits & Small Enclosed Eastern Sea
  let carvedBy: SeaCarveSpec['id'] | null = null;
  let maxCarve = -2.0;
  for (const carve of SEA_CARVES) {
    const cs = rotatedEllipseScore(x, z, carve.cx, carve.cz, carve.rx, carve.rz, carve.rot || 0);
    const perturbedCs = cs + ripple * 0.6;
    if (perturbedCs > 0 && perturbedCs > maxCarve) {
      maxCarve = perturbedCs;
      carvedBy = carve.id;
    }
  }

  if (carvedBy && maxCarve > 0) {
    elevation = Math.min(elevation, -maxCarve);
    return {
      elevation,
      isLand: false,
      isShallowShore: elevation > -0.055,
      waterKind: carvedBy,
    };
  }

  if (elevation <= 0) {
    // Classify water outside continent lobes cleanly
    if (Math.abs(x) < 1200 && z < -3900) {
      return { elevation, isLand: false, isShallowShore: elevation > -0.055, waterKind: 'north_strait' };
    }
    if (Math.abs(x) < 1200 && z > 3900) {
      return { elevation, isLand: false, isShallowShore: elevation > -0.055, waterKind: 'south_strait' };
    }
    return { elevation, isLand: false, isShallowShore: elevation > -0.055, waterKind: 'great_ocean' };
  }

  return {
    elevation,
    isLand: true,
    isShallowShore: elevation < 0.045,
    waterKind: 'land',
  };
}

// ---------------------------------------------------------------------------
// 6. Political Borders & Civilized Land (~45% of Total Land)
// ---------------------------------------------------------------------------
function classifyPoliticalRealm(x: number, z: number, isLand: boolean): AtlasRealmId {
  if (!isLand) return 'wilderness';

  // Elf Forest Realm
  const elfScore = rotatedEllipseScore(x, z, -5100, -2900, 1450, 1100, 0.22);
  if (elfScore > 0) return 'realm_elf';

  // Fairy Forest Realm
  const fairyScore = rotatedEllipseScore(x, z, 4250, -1650, 1180, 900, -0.18);
  if (fairyScore > 0) return 'realm_fairy';

  // Kingdom 1: Solis / Haven (Central Subcontinent + both Isthmuses)
  if (rotatedEllipseScore(x, z, 0, 0, 1680, 1080, 0) > 0) {
    return 'kingdom_solis';
  }

  // Empire: Western Imperial Heartland (central & south-central West Continent)
  if (
    rotatedEllipseScore(x, z, -3650, -50, 2180, 1960, -0.06) > 0 ||
    rotatedEllipseScore(x, z, -3250, 2350, 1740, 1340, 0.1) > 0
  ) {
    return 'empire_etheria';
  }

  // Kingdom 2: Frostcrown (North-West & North-Central Continent)
  if (rotatedEllipseScore(x, z, -3450, -4050, 2080, 1450, -0.15) > 0) {
    return 'kingdom_frostcrown';
  }

  // Kingdom 3: Orient Bastion (East Continent civilized basin & Enclosed Sea shores)
  if (
    rotatedEllipseScore(x, z, 3750, 400, 2060, 1980, 0.05) > 0 ||
    rotatedEllipseScore(x, z, 5200, -1750, 1700, 1300, -0.1) > 0 ||
    rotatedEllipseScore(x, z, 4150, 2750, 1540, 1240, 0.15) > 0
  ) {
    return 'kingdom_orient';
  }

  return 'wilderness';
}

// ---------------------------------------------------------------------------
// 7. 100 Fixed Named Cities + Fixed Roads + River Bridges + Sea Routes
// ---------------------------------------------------------------------------
interface CityBlueprint {
  id?: string;
  nameAr: string;
  nameEn: string;
  realmId: Exclude<AtlasRealmId, 'wilderness'>;
  tier: AtlasCityTier;
  x: number;
  z: number;
  isPort?: boolean;
  regionId?: string;
}

const RAW_CITY_BLUEPRINTS: CityBlueprint[] = [
  // --- KINGDOM OF SOLIS / HAVEN (22 Cities, incl. 4 existing safe cities at exact coordinates) ---
  { id: 'haven_sanctuary', nameAr: 'مدينة الملاذ الآمنة', nameEn: 'Haven Sanctuary City', realmId: 'kingdom_solis', tier: 'capital', x: 0, z: 0, regionId: 'haven_village' },
  { id: 'crystal_harbor', nameAr: 'ميناء البلورات الجنوبي', nameEn: 'Crystal Harbor', realmId: 'kingdom_solis', tier: 'port', x: 45, z: 310, isPort: true, regionId: 'crystal_lake' },
  { id: 'ironforge_bastion', nameAr: 'حصن الحدّادين البركاني', nameEn: 'Ironforge Bastion', realmId: 'kingdom_solis', tier: 'citadel', x: -335, z: 38, regionId: 'dragon_ridge' },
  { id: 'frostwatch_citadel', nameAr: 'قلعة مراقبة الصقيع', nameEn: 'Frostwatch Citadel', realmId: 'kingdom_solis', tier: 'citadel', x: -245, z: -390, regionId: 'frost_peaks' },
  { nameAr: 'بلدة المرج الهامس', nameEn: 'Whispering Meadow Town', realmId: 'kingdom_solis', tier: 'town', x: 10, z: -165, regionId: 'whispering_meadow' },
  { nameAr: 'حاضرة النهر الفضي', nameEn: 'Silver Riverhold', realmId: 'kingdom_solis', tier: 'town', x: 215, z: -265, regionId: 'silver_river' },
  { nameAr: 'ثغر الأطلال المنسية', nameEn: 'Ruins Watch', realmId: 'kingdom_solis', tier: 'town', x: 345, z: -45, regionId: 'forgotten_ruins' },
  { nameAr: 'حاضرة مرصد النجوم', nameEn: 'Astral Observatory Burg', realmId: 'kingdom_solis', tier: 'town', x: 315, z: 275, regionId: 'arcane_observatory' },
  { nameAr: 'ميناء الخليج الشمالي', nameEn: 'Northbay Haven Port', realmId: 'kingdom_solis', tier: 'port', x: -90, z: -760, isPort: true },
  { nameAr: 'ميناء مضيق الفضة', nameEn: 'Silvermouth Port', realmId: 'kingdom_solis', tier: 'port', x: 540, z: -760, isPort: true },
  { nameAr: 'ميناء المرج الجنوبي', nameEn: 'Southshore Haven Port', realmId: 'kingdom_solis', tier: 'port', x: 240, z: 740, isPort: true },
  { nameAr: 'بوابة الجسر الغربي', nameEn: 'Westbridge Gatehouse', realmId: 'kingdom_solis', tier: 'citadel', x: -880, z: -40 },
  { nameAr: 'بوابة الجسر الشرقي', nameEn: 'Eastbridge Gatehouse', realmId: 'kingdom_solis', tier: 'citadel', x: 880, z: 20 },
  { nameAr: 'قرية بساتين الأثير', nameEn: 'Ether Orchard Village', realmId: 'kingdom_solis', tier: 'town', x: -560, z: -240 },
  { nameAr: 'حصن المنحدر الأوسط', nameEn: 'Midridge Fort', realmId: 'kingdom_solis', tier: 'town', x: -580, z: 360 },
  { nameAr: 'بلدة الخزف الذهبي', nameEn: 'Goldkiln Crossing', realmId: 'kingdom_solis', tier: 'town', x: 560, z: -360 },
  { nameAr: 'رباط الرصد الجنوبي', nameEn: 'Southwatch Post', realmId: 'kingdom_solis', tier: 'town', x: -240, z: 680 },
  { nameAr: 'مدينة المضيق العتيق', nameEn: 'Old Causeway Town', realmId: 'kingdom_solis', tier: 'town', x: -1250, z: 120 },
  { nameAr: 'بلدة القنطرة الشرقية', nameEn: 'Eastarch Settlement', realmId: 'kingdom_solis', tier: 'town', x: 1220, z: -110 },
  { nameAr: 'ميناء ضفة الريح', nameEn: 'Windbank Wharf', realmId: 'kingdom_solis', tier: 'port', x: 820, z: 460, isPort: true },
  { nameAr: 'قلعة ممر التوأم', nameEn: 'Twinpass Bastion', realmId: 'kingdom_solis', tier: 'citadel', x: -1020, z: -380 },
  { nameAr: 'مدينة النبع الشافي', nameEn: 'Springwell Sanctuary', realmId: 'kingdom_solis', tier: 'town', x: 640, z: 220 },

  // --- GRAND ETHERIAN EMPIRE (West Continent Center & South — 32 Cities) ---
  { id: 'aurelia_capital', nameAr: 'أوريليا الكبرى — عاصمة الإمبراطورية', nameEn: 'Grand Aurelia (Imperial Capital)', realmId: 'empire_etheria', tier: 'capital', x: -3450, z: -200 },
  { nameAr: 'قلعة النسور الإمبراطورية', nameEn: 'Imperial Eagle Citadel', realmId: 'empire_etheria', tier: 'citadel', x: -2400, z: -200 },
  { nameAr: 'ميناء التاج الغربي', nameEn: 'Westcrown Grand Harbor', realmId: 'empire_etheria', tier: 'port', x: -1820, z: -980, isPort: true },
  { nameAr: 'ميناء اللؤلؤ الداخلي', nameEn: 'Inner Pearl Port', realmId: 'empire_etheria', tier: 'port', x: -1850, z: 960, isPort: true },
  { nameAr: 'حاضرة أركاديا النهرية', nameEn: 'Arcadia Rivercity', realmId: 'empire_etheria', tier: 'citadel', x: -3750, z: -1150 },
  { nameAr: 'معقل الدرع الذهبي', nameEn: 'Golden Shield Keep', realmId: 'empire_etheria', tier: 'citadel', x: -4650, z: -350 },
  { nameAr: 'مدينة الأسود الملكية', nameEn: 'Lionhearth City', realmId: 'empire_etheria', tier: 'town', x: -3050, z: 680 },
  { nameAr: 'بلدة القمح السماوي', nameEn: 'Skywheat Granary', realmId: 'empire_etheria', tier: 'town', x: -2750, z: -850 },
  { nameAr: 'حاضرة الرخام الأبيض', nameEn: 'Whitemarble Plaza', realmId: 'empire_etheria', tier: 'town', x: -4150, z: 550 },
  { nameAr: 'حصن البوابة البركانية', nameEn: 'Ignis Gate Fortress', realmId: 'empire_etheria', tier: 'citadel', x: -5350, z: -650 },
  { nameAr: 'مدينة القوافل الفضية', nameEn: 'Silvercaravan Hub', realmId: 'empire_etheria', tier: 'town', x: -3850, z: 1650 },
  { nameAr: 'قلعة الفجر الجنوبية', nameEn: 'Southdawn Keep', realmId: 'empire_etheria', tier: 'citadel', x: -3150, z: 2250 },
  { nameAr: 'ميناء المرسى الجنوبي', nameEn: 'Imperial Southdock', realmId: 'empire_etheria', tier: 'port', x: -1950, z: 2250, isPort: true },
  { nameAr: 'بلدة طواحين الريح', nameEn: 'Windmill Plains', realmId: 'empire_etheria', tier: 'town', x: -4550, z: 1200 },
  { nameAr: 'ثكنة الحرس السادس', nameEn: 'Sixth Legion Garrison', realmId: 'empire_etheria', tier: 'town', x: -2350, z: 1350 },
  { nameAr: 'حاضرة العرش العتيق', nameEn: 'Oldthrone Borough', realmId: 'empire_etheria', tier: 'town', x: -3200, z: -1550 },
  { nameAr: 'بلدة الكروم المقدسة', nameEn: 'Sacred Vines Town', realmId: 'empire_etheria', tier: 'town', x: -2150, z: -1550 },
  { nameAr: 'مدينة الأحجار الزرقاء', nameEn: 'Bluestone Quarry', realmId: 'empire_etheria', tier: 'town', x: -4850, z: -1350 },
  { nameAr: 'رباط السهول الغربي', nameEn: 'Westplain Outpost', realmId: 'empire_etheria', tier: 'town', x: -5350, z: 450 },
  { nameAr: 'قرية العسل والبلور', nameEn: 'Honeycrystal Hamlet', realmId: 'empire_etheria', tier: 'town', x: -2850, z: 280 },
  { nameAr: 'حصن نهر أركاديا', nameEn: 'Arcadia Ford Keep', realmId: 'empire_etheria', tier: 'citadel', x: -2650, z: -1380 },
  { nameAr: 'مدينة الصقور البيضاء', nameEn: 'Whitehawk City', realmId: 'empire_etheria', tier: 'town', x: -4250, z: -2050 },
  { nameAr: 'ميناء المحيط الغربي', nameEn: 'Great Ocean West Port', realmId: 'empire_etheria', tier: 'port', x: -7550, z: 450, isPort: true },
  { nameAr: 'منارة الخليج الغربي', nameEn: 'Westbay Beacon Town', realmId: 'empire_etheria', tier: 'port', x: -7150, z: 1950, isPort: true },
  { nameAr: 'حصن الهضبة الغربي', nameEn: 'Skyplateau Bastion', realmId: 'empire_etheria', tier: 'citadel', x: -3950, z: -250 },
  { nameAr: 'مدينة النحاس المصفى', nameEn: 'Brassworks City', realmId: 'empire_etheria', tier: 'town', x: -4950, z: 2150 },
  { nameAr: 'بلدة بوابة الصنوبر', nameEn: 'Pinegate Town', realmId: 'empire_etheria', tier: 'town', x: -4250, z: 2850 },
  { nameAr: 'ميناء خليج الأباطرة', nameEn: 'Emperors Bay Harbor', realmId: 'empire_etheria', tier: 'port', x: -2450, z: 3650, isPort: true },
  { nameAr: 'معقل الحرس الجنوبي', nameEn: 'Southern Watch Keep', realmId: 'empire_etheria', tier: 'citadel', x: -3350, z: 3600 },
  { nameAr: 'مدينة المعبر البركاني', nameEn: 'Cinderpass Town', realmId: 'empire_etheria', tier: 'town', x: -5650, z: -1350 },
  { nameAr: 'قرية الصيادين الغربية', nameEn: 'Westfisher Village', realmId: 'empire_etheria', tier: 'town', x: -6450, z: 2850 },
  { nameAr: 'ساحة المبارزين الكبرى', nameEn: 'Imperial Arena City', realmId: 'empire_etheria', tier: 'town', x: -2850, z: 1950 },

  // --- KINGDOM OF FROSTCROWN (Northern West Continent — 16 Cities) ---
  { id: 'stormheim_capital', nameAr: 'شتورمهايم — عاصمة التيجان الصقيعية', nameEn: 'Stormheim (Frostcrown Capital)', realmId: 'kingdom_frostcrown', tier: 'capital', x: -3350, z: -4150 },
  { nameAr: 'قلعة الجليد الأبدي', nameEn: 'Everfrost Citadel', realmId: 'kingdom_frostcrown', tier: 'citadel', x: -4150, z: -4750 },
  { nameAr: 'ميناء مضيق الشمال الغربي', nameEn: 'Northstrait West Harbor', realmId: 'kingdom_frostcrown', tier: 'port', x: -1350, z: -4450, isPort: true },
  { nameAr: 'ميناء الجبال البيضاء', nameEn: 'Whitepeak Harbor', realmId: 'kingdom_frostcrown', tier: 'port', x: -1850, z: -3150, isPort: true },
  { nameAr: 'بلدة الثلوج الفضية', nameEn: 'Silversnow Burg', realmId: 'kingdom_frostcrown', tier: 'town', x: -2650, z: -3650 },
  { nameAr: 'حصن الذئاب الرمادية', nameEn: 'Graywolf Keep', realmId: 'kingdom_frostcrown', tier: 'citadel', x: -3850, z: -3450 },
  { nameAr: 'مدينة مناجم الياقوت البارد', nameEn: 'Frostgem Mines', realmId: 'kingdom_frostcrown', tier: 'town', x: -4850, z: -4350 },
  { nameAr: 'رباط الرصد القطبي', nameEn: 'Polar Watch Outpost', realmId: 'kingdom_frostcrown', tier: 'town', x: -2950, z: -4950 },
  { nameAr: 'قرية الرعاة الشمالية', nameEn: 'Northherd Village', realmId: 'kingdom_frostcrown', tier: 'town', x: -2250, z: -4350 },
  { nameAr: 'ميناء الساحل الجليدي', nameEn: 'Icecoast Wharf', realmId: 'kingdom_frostcrown', tier: 'port', x: -5750, z: -4650, isPort: true },
  { nameAr: 'قلعة الدببة المدرعة', nameEn: 'Ironbear Bastion', realmId: 'kingdom_frostcrown', tier: 'citadel', x: -3450, z: -2950 },
  { nameAr: 'بلدة الينابيع الحارة', nameEn: 'Hotspring Lodge', realmId: 'kingdom_frostcrown', tier: 'town', x: -4350, z: -4050 },
  { nameAr: 'مدينة الجسر الشمالي', nameEn: 'Northspan Town', realmId: 'kingdom_frostcrown', tier: 'town', x: -2550, z: -2650 },
  { nameAr: 'معبر البرد القارس', nameEn: 'Frostbite Pass', realmId: 'kingdom_frostcrown', tier: 'town', x: -5350, z: -3750 },
  { nameAr: 'ميناء أقصى الشمال', nameEn: 'Far North Port', realmId: 'kingdom_frostcrown', tier: 'port', x: -4150, z: -5550, isPort: true },
  { nameAr: 'بلدة الشفق القطبي', nameEn: 'Aurora Veil Town', realmId: 'kingdom_frostcrown', tier: 'town', x: -3150, z: -3450 },

  // --- ORIENT BASTION KINGDOM (East Continent — 20 Cities) ---
  { id: 'orient_capital', nameAr: 'قسطنطينة الشرق — عاصمة المشرق', nameEn: 'Eastern Bastion (Orient Capital)', realmId: 'kingdom_orient', tier: 'capital', x: 3850, z: 350 },
  { nameAr: 'ميناء البحر المغلق الغربي', nameEn: 'Enclosed Sea West Port', realmId: 'kingdom_orient', tier: 'port', x: 4680, z: -120, isPort: true },
  { nameAr: 'ميناء البحر المغلق الشرقي', nameEn: 'Enclosed Sea East Port', realmId: 'kingdom_orient', tier: 'port', x: 6450, z: -250, isPort: true },
  { nameAr: 'ميناء البحر المغلق الشمالي', nameEn: 'Enclosed Sea North Dock', realmId: 'kingdom_orient', tier: 'port', x: 5450, z: -1020, isPort: true },
  { nameAr: 'ميناء البحر المغلق الجنوبي', nameEn: 'Enclosed Sea South Dock', realmId: 'kingdom_orient', tier: 'port', x: 5650, z: 680, isPort: true },
  { nameAr: 'ميناء الفجر الداخلي', nameEn: 'East Inner Sea Harbor', realmId: 'kingdom_orient', tier: 'port', x: 1850, z: -950, isPort: true },
  { nameAr: 'ميناء العنبر الجنوبي', nameEn: 'Amber Shore Port', realmId: 'kingdom_orient', tier: 'port', x: 1920, z: 1250, isPort: true },
  { nameAr: 'قلعة الهضبة الذهبية', nameEn: 'Goldplateau Citadel', realmId: 'kingdom_orient', tier: 'citadel', x: 4450, z: 1850 },
  { nameAr: 'مدينة القوافل العظمى', nameEn: 'Grand Caravan Oasis', realmId: 'kingdom_orient', tier: 'town', x: 3150, z: 1150 },
  { nameAr: 'حصن البوابة الرمادية', nameEn: 'Graygate Eastern Keep', realmId: 'kingdom_orient', tier: 'citadel', x: 2550, z: -150 },
  { nameAr: 'بلدة التوابل والحرير', nameEn: 'Silk & Spice Market', realmId: 'kingdom_orient', tier: 'town', x: 3250, z: -850 },
  { nameAr: 'مدينة الرماد المحصنة', nameEn: 'Ashenwall Stronghold', realmId: 'kingdom_orient', tier: 'citadel', x: 6050, z: 1450 },
  { nameAr: 'حاضرة النهر الشرقي', nameEn: 'Eastriver Crossing', realmId: 'kingdom_orient', tier: 'town', x: 3750, z: 2450 },
  { nameAr: 'بلدة المناجم البرونزية', nameEn: 'Bronzepit Settlement', realmId: 'kingdom_orient', tier: 'town', x: 5150, z: 2350 },
  { nameAr: 'ميناء المحيط الشرقي الأعظم', nameEn: 'Great East Ocean Port', realmId: 'kingdom_orient', tier: 'port', x: 7850, z: -650, isPort: true },
  { nameAr: 'حصن مضيق الشمال الشرقي', nameEn: 'Northeast Strait Fort', realmId: 'kingdom_orient', tier: 'citadel', x: 1850, z: -3450 },
  { nameAr: 'ميناء المشرق الشمالي', nameEn: 'North Orient Port', realmId: 'kingdom_orient', tier: 'port', x: 2550, z: -4350, isPort: true },
  { nameAr: 'قلعة الجنوب الشرقي', nameEn: 'Southeast Bastion', realmId: 'kingdom_orient', tier: 'citadel', x: 2950, z: 3850 },
  { nameAr: 'بلدة الصقور الصحراوية', nameEn: 'Sandhawk Outpost', realmId: 'kingdom_orient', tier: 'town', x: 4950, z: -2350 },
  { nameAr: 'حاضرة السماوات العالية', nameEn: 'Highsky Pavilion', realmId: 'kingdom_orient', tier: 'town', x: 6050, z: -1850 },

  // --- ELF CANOPY FOREST REALM (5 Cities) ---
  { id: 'sylvanor_capital', nameAr: 'سيلفانور — عاصمة الإلف الكبرى', nameEn: 'Sylvanor (Elf Canopy Capital)', realmId: 'realm_elf', tier: 'capital', x: -5050, z: -2900 },
  { nameAr: 'مدينة الأوراق الفضية', nameEn: 'Silverleaf Canopy', realmId: 'realm_elf', tier: 'town', x: -4550, z: -2550 },
  { nameAr: 'برج النهر الساحر', nameEn: 'Enchanted River Spire', realmId: 'realm_elf', tier: 'citadel', x: -5550, z: -2600 },
  { nameAr: 'ملاذ الغصن الأعلى', nameEn: 'Highbough Sanctuary', realmId: 'realm_elf', tier: 'town', x: -4750, z: -3450 },
  { nameAr: 'ميناء الإلف النهري', nameEn: 'Sylvan River Haven', realmId: 'realm_elf', tier: 'port', x: -5950, z: -3150, isPort: true },

  // --- FAIRY LUMINOUS FOREST REALM (5 Cities) ---
  { id: 'tirnanog_capital', nameAr: 'تيرنانوغ — عاصمة الجنيات المضيئة', nameEn: 'Tir-na-Nog (Fairy Capital)', realmId: 'realm_fairy', tier: 'capital', x: 4250, z: -1650 },
  { nameAr: 'قرية أجنحة الفجر', nameEn: 'Dawnwing Glade', realmId: 'realm_fairy', tier: 'town', x: 3750, z: -1450 },
  { nameAr: 'روضة الزهر المتوهج', nameEn: 'Glowbloom Hollow', realmId: 'realm_fairy', tier: 'town', x: 4650, z: -1950 },
  { nameAr: 'حرم بحيرة الفراشات', nameEn: 'Flutterpool Shrine City', realmId: 'realm_fairy', tier: 'citadel', x: 4050, z: -2150 },
  { nameAr: 'ميناء النسيم المتلألئ', nameEn: 'Shimmerbreeze Wharf', realmId: 'realm_fairy', tier: 'port', x: 4850, z: -1250, isPort: true },
];

// Build exact 100-city array, guaranteeing every coordinate lands on dry habitable soil and every ID is unique
function buildAtlasCities(): AtlasCityDef[] {
  const usedIds = new Set<string>();
  return RAW_CITY_BLUEPRINTS.map((bp, idx) => {
    let id = bp.id || `city_${String(idx + 1).padStart(3, '0')}`;
    if (usedIds.has(id)) {
      id = `${id}_${idx + 1}`;
    }
    usedIds.add(id);
    const realm = ATLAS_REALMS[bp.realmId];
    let x = bp.x;
    let z = bp.z;

    // Deterministic spiral safety snap if a blueprint sits too close to water/volcano crater
    if (idx >= 4) {
      const check = evaluateBaseGeography(x, z);
      if (!check.isLand || check.elevation < 0.05) {
        for (let r = 80; r <= 1200; r += 80) {
          let snapped = false;
          for (let a = 0; a < 16; a++) {
            const ang = (a / 16) * Math.PI * 2;
            const tx = Math.round(x + Math.cos(ang) * r);
            const tz = Math.round(z + Math.sin(ang) * r);
            const tGeo = evaluateBaseGeography(tx, tz);
            if (tGeo.isLand && tGeo.elevation >= 0.07) {
              x = tx;
              z = tz;
              snapped = true;
              break;
            }
          }
          if (snapped) break;
        }
      }
    }

    const safeRadius =
      id === 'haven_sanctuary'
        ? 78
        : bp.tier === 'capital'
          ? 54
          : bp.tier === 'citadel' || bp.tier === 'port'
            ? 36
            : 28;

    const pop =
      id === 'haven_sanctuary'
        ? 28500
        : bp.tier === 'capital'
          ? 42000 + (idx % 5) * 4500
          : bp.tier === 'citadel'
            ? 14000 + (idx % 7) * 1200
            : bp.tier === 'port'
              ? 11500 + (idx % 6) * 1100
              : 4500 + (idx % 9) * 650;

    return {
      id,
      index: idx + 1,
      nameAr: bp.nameAr,
      nameEn: bp.nameEn,
      realmId: bp.realmId,
      tier: bp.tier,
      x,
      z,
      safeRadius,
      isPort: Boolean(bp.isPort || bp.tier === 'port'),
      accentColor: realm.color,
      regionId: bp.regionId || bp.realmId,
      populationEstimate: pop,
    };
  });
}

export const ATLAS_CITIES: AtlasCityDef[] = buildAtlasCities();

// ---------------------------------------------------------------------------
// 8. Fixed Continental Highways & River Bridges (Zero Randomness!)
// ---------------------------------------------------------------------------
export const ATLAS_ROADS: AtlasRoadDef[] = [
  {
    id: 'road_imperial_transcontinental',
    nameAr: 'الطريق الإمبراطوري العابر للقارات',
    nameEn: 'Transcontinental Imperial Highway',
    isImperialHighway: true,
    points: [
      { x: -7550, z: 450 },
      { x: -5350, z: -650 },
      { x: -4650, z: -350 },
      { x: -3450, z: -200 },
      { x: -2400, z: -200 },
      { x: -1250, z: 120 },
      { x: -880, z: -40 },
      { x: -335, z: 38 },
      { x: 0, z: 0 },
      { x: 345, z: -45 },
      { x: 880, z: 20 },
      { x: 1220, z: -110 },
      { x: 2550, z: -150 },
      { x: 3850, z: 350 },
      { x: 4680, z: -120 },
    ],
  },
  {
    id: 'road_west_north_frost',
    nameAr: 'طريق الصقيع وملجأ الإلف',
    nameEn: 'Frostcrown & Elf Canopy Road',
    points: [
      { x: -3450, z: -200 },
      { x: -3750, z: -1150 },
      { x: -4250, z: -2050 },
      { x: -5050, z: -2900 },
      { x: -3850, z: -3450 },
      { x: -3350, z: -4150 },
    ],
  },
  {
    id: 'road_west_south',
    nameAr: 'طريق الجنوب الغربي الإمبراطوري',
    nameEn: 'Imperial Southern Trade Road',
    points: [
      { x: -3450, z: -200 },
      { x: -3050, z: 680 },
      { x: -3850, z: 1650 },
      { x: -3150, z: 2250 },
      { x: -3350, z: 3600 },
    ],
  },
  {
    id: 'road_east_fairy_enclosed',
    nameAr: 'طريق الجنيات والبحر المغلق',
    nameEn: 'Fairy Glade & Enclosed Sea Road',
    points: [
      { x: 3850, z: 350 },
      { x: 3250, z: -850 },
      { x: 4250, z: -1650 },
      { x: 4950, z: -2350 },
      { x: 5450, z: -1020 },
      { x: 6450, z: -250 },
      { x: 7850, z: -650 },
    ],
  },
  {
    id: 'road_east_south_highland',
    nameAr: 'طريق الهضبة الشرقية الجنوبي',
    nameEn: 'Eastern Golden Plateau Road',
    points: [
      { x: 3850, z: 350 },
      { x: 3150, z: 1150 },
      { x: 4450, z: 1850 },
      { x: 3750, z: 2450 },
      { x: 2950, z: 3850 },
    ],
  },
  {
    id: 'road_subcontinent_north_south',
    nameAr: 'طريق شبه القارة الشمالي الجنوبي',
    nameEn: 'Subcontinent Meridian Road',
    points: [
      { x: -90, z: -760 },
      { x: -245, z: -390 },
      { x: 10, z: -165 },
      { x: 0, z: 0 },
      { x: 45, z: 310 },
      { x: 240, z: 740 },
    ],
  },
];

// Compute exact deterministic River-Road intersections as walkable Stone Bridges!
function computeSegmentIntersection(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number
): { x: number; z: number } | null {
  const rX = bx - ax;
  const rZ = bz - az;
  const sX = dx - cx;
  const sZ = dz - cz;
  const denom = rX * sZ - rZ * sX;
  if (Math.abs(denom) < 1e-4) return null;
  const u = ((cx - ax) * rZ - (cz - az) * rX) / denom;
  const t = ((cx - ax) * sZ - (cz - az) * sX) / denom;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return { x: Math.round(ax + t * rX), z: Math.round(az + t * rZ) };
  }
  return null;
}

function buildAtlasBridges(): AtlasBridgeDef[] {
  const bridges: AtlasBridgeDef[] = [];
  for (const river of ATLAS_RIVERS) {
    for (const road of ATLAS_ROADS) {
      for (let ri = 0; ri < river.points.length - 1; ri++) {
        const rA = river.points[ri];
        const rB = river.points[ri + 1];
        for (let rj = 0; rj < road.points.length - 1; rj++) {
          const dA = road.points[rj];
          const dB = road.points[rj + 1];
          const hit = computeSegmentIntersection(rA.x, rA.z, rB.x, rB.z, dA.x, dA.z, dB.x, dB.z);
          if (hit) {
            // Road direction angle so the stone bridge spans cleanly across the river
            const roadAngle = Math.atan2(dB.x - dA.x, dB.z - dA.z);
            bridges.push({
              id: `bridge_${river.id}_${road.id}_${bridges.length + 1}`,
              riverId: river.id,
              roadId: road.id,
              x: hit.x,
              z: hit.z,
              rotY: roadAngle,
              width: 14,
              length: river.width + 26,
            });
          }
        }
      }
    }
  }
  // Always ensure a canonical bridge over Silver River near starter crossroads & Crystal River
  bridges.push({
    id: 'bridge_silver_starter',
    riverId: 'river_silver',
    roadId: 'road_imperial_transcontinental',
    x: 175,
    z: -240,
    rotY: Math.PI / 4,
    width: 14,
    length: 44,
  });
  return bridges;
}

export const ATLAS_BRIDGES: AtlasBridgeDef[] = buildAtlasBridges();

export const ATLAS_SEA_ROUTES: AtlasSeaRouteDef[] = [
  {
    id: 'sea_north_inner',
    fromCityId: 'city_025', // Westcrown Grand Harbor
    toCityId: 'city_076', // East Inner Sea Harbor
    nameAr: 'ممر البحر الداخلي الشمالي',
    nameEn: 'Northern Inner Sea Lane',
    points: [
      { x: -1820, z: -980 },
      { x: -90, z: -760 },
      { x: 540, z: -760 },
      { x: 1850, z: -950 },
    ],
  },
  {
    id: 'sea_south_inner',
    fromCityId: 'city_026', // Inner Pearl Port
    toCityId: 'city_077', // Amber Shore Port
    nameAr: 'ممر البحر الداخلي الجنوبي',
    nameEn: 'Southern Inner Sea Lane',
    points: [
      { x: -1850, z: 960 },
      { x: 240, z: 740 },
      { x: 820, z: 460 },
      { x: 1920, z: 1250 },
    ],
  },
  {
    id: 'sea_north_strait_voyage',
    fromCityId: 'city_057', // Northstrait West Harbor
    toCityId: 'city_087', // North Orient Port
    nameAr: 'عبور المضيق الشمالي للمحيط',
    nameEn: 'Northern Strait Passage',
    points: [
      { x: -1350, z: -4450 },
      { x: 0, z: -5350 },
      { x: 2550, z: -4350 },
    ],
  },
  {
    id: 'sea_enclosed_east',
    fromCityId: 'city_072', // Enclosed Sea West Port
    toCityId: 'city_073', // Enclosed Sea East Port
    nameAr: 'عبارة البحر المغلق الشرقي',
    nameEn: 'Enclosed Eastern Sea Ferry',
    points: [
      { x: 4680, z: -120 },
      { x: 5550, z: -200 },
      { x: 6450, z: -250 },
    ],
  },
];

// ---------------------------------------------------------------------------
// 9. Master Sampler: sampleAtlasPoint(x, z) — Single Source of Truth
// ---------------------------------------------------------------------------
export function sampleAtlasPoint(x: number, z: number): AtlasSample {
  const distFromOrigin = Math.hypot(x, z);
  const baseGeo = evaluateBaseGeography(x, z);

  // Check bridge first (bridges make river crossings walkable dry stone!)
  let bridgeHit: AtlasBridgeDef | null = null;
  for (const br of ATLAS_BRIDGES) {
    if (Math.hypot(x - br.x, z - br.z) <= br.length * 0.55) {
      bridgeHit = br;
      break;
    }
  }

  // Check River splines (only on land)
  let riverHit: { river: AtlasRiverDef; dist: number } | null = null;
  if (baseGeo.isLand) {
    for (const rv of ATLAS_RIVERS) {
      const d = distToPolyline(x, z, rv.points).dist;
      if (d <= rv.width) {
        riverHit = { river: rv, dist: d };
        break;
      }
    }
  }

  // Check Forests
  let forestHit: AtlasForestDef | null = null;
  if (baseGeo.isLand) {
    for (const f of ATLAS_FORESTS) {
      if (rotatedEllipseScore(x, z, f.x, f.z, f.rx, f.rz, f.rot) > 0) {
        forestHit = f;
        break;
      }
    }
  }

  // Check Volcanoes
  let volcanoHit: AtlasVolcanoDef | null = null;
  if (baseGeo.isLand) {
    for (const v of ATLAS_VOLCANOES) {
      if (Math.hypot(x - v.x, z - v.z) <= v.slopeRadius) {
        volcanoHit = v;
        break;
      }
    }
  }

  // Check Mountains & Plateaus
  let mtnHit: AtlasMountainRangeDef | null = null;
  if (baseGeo.isLand && !volcanoHit) {
    for (const m of ATLAS_MOUNTAINS) {
      if (distToPolyline(x, z, m.points).dist <= m.width) {
        mtnHit = m;
        break;
      }
    }
  }

  // Nearest City lookup
  let nearestCity: { city: AtlasCityDef; dist: number } | null = null;
  let bestCityDist = Infinity;
  for (const city of ATLAS_CITIES) {
    const d = Math.hypot(x - city.x, z - city.z);
    if (d < bestCityDist) {
      bestCityDist = d;
      nearestCity = { city, dist: d };
    }
  }

  const waterKind: AtlasWaterKind =
    riverHit && !bridgeHit ? 'river' : baseGeo.waterKind;

  const realmId = classifyPoliticalRealm(x, z, baseGeo.isLand);
  const isCivilized = baseGeo.isLand && realmId !== 'wilderness';

  // Determine canonical Terrain Kind & Biome Specs
  let terrainKind: AtlasTerrainKind = 'plains';
  let biomeId = 'whispering_meadow';
  let biomeNameAr = 'السهول الوسطى المفتوحة';
  let biomeNameEn = 'Open Midland Plains';
  let biomeColor = '#22C55E';
  let skyTint = '#1D4258';
  let props: SceneryPropDef['kind'][] = ['pine_tree', 'oak_tree', 'boulder', 'campfire'];
  let nodeKinds: OverworldNodeKind[] = ['herb', 'ore'];
  let monsters: MonsterArchetype[] = ['ash_stalker', 'ember_imp', 'mire_slime'];

  if (!baseGeo.isLand) {
    if (baseGeo.waterKind === 'north_inner_sea' || baseGeo.waterKind === 'south_inner_sea') {
      terrainKind = 'inner_sea';
      biomeId = baseGeo.waterKind;
      biomeNameAr = baseGeo.waterKind === 'north_inner_sea' ? 'البحر الداخلي الشمالي' : 'البحر الداخلي الجنوبي';
      biomeNameEn = baseGeo.waterKind === 'north_inner_sea' ? 'Northern Inner Sea' : 'Southern Inner Sea';
      biomeColor = '#0284C7';
      skyTint = '#0F2B4C';
    } else if (baseGeo.waterKind === 'north_strait' || baseGeo.waterKind === 'south_strait') {
      terrainKind = 'strait';
      biomeId = baseGeo.waterKind;
      biomeNameAr = baseGeo.waterKind === 'north_strait' ? 'المضيق الشمالي للمحيط' : 'المضيق الجنوبي للمحيط';
      biomeNameEn = baseGeo.waterKind === 'north_strait' ? 'Northern Ocean Strait' : 'Southern Ocean Strait';
      biomeColor = '#0EA5E9';
      skyTint = '#11335C';
    } else if (baseGeo.waterKind === 'enclosed_east_sea') {
      terrainKind = 'enclosed_sea';
      biomeId = 'enclosed_east_sea';
      biomeNameAr = 'البحر الشرقي المغلق';
      biomeNameEn = 'Small Enclosed Eastern Sea';
      biomeColor = '#06B6D4';
      skyTint = '#123A52';
    } else {
      terrainKind = 'ocean';
      biomeId = 'great_ocean';
      biomeNameAr = 'المحيط العظيم المحيط بالعالم';
      biomeNameEn = 'The Encircling Great Ocean';
      biomeColor = '#0369A1';
      skyTint = '#091E3A';
    }
    props = ['boulder', 'crystal_cluster'];
    nodeKinds = ['crystal'];
    monsters = baseGeo.isShallowShore ? ['frost_specter', 'mire_slime'] : [];
  } else if (riverHit) {
    terrainKind = 'river';
    biomeId = riverHit.river.id;
    biomeNameAr = riverHit.river.nameAr;
    biomeNameEn = riverHit.river.nameEn;
    biomeColor = riverHit.river.color;
    skyTint = '#14385A';
    props = ['oak_tree', 'boulder', 'crystal_cluster'];
    nodeKinds = ['herb', 'crystal'];
    monsters = ['mire_slime', 'frost_specter', 'storm_harpy'];
  } else if (volcanoHit) {
    terrainKind = 'volcano';
    biomeId = volcanoHit.id;
    biomeNameAr = volcanoHit.nameAr;
    biomeNameEn = volcanoHit.nameEn;
    biomeColor = volcanoHit.color;
    skyTint = '#3E1818';
    props = ['boulder', 'cliff_spire', 'campfire'];
    nodeKinds = ['ore', 'crystal'];
    monsters = ['ember_imp', 'obsidian_golem', 'crimson_drake', 'magma_boss'];
  } else if (forestHit) {
    if (forestHit.id === 'forest_elf_sanctuary') {
      terrainKind = 'forest_elf';
      biomeId = 'elf_forest';
      biomeNameAr = forestHit.nameAr;
      biomeNameEn = forestHit.nameEn;
      biomeColor = '#10B981';
      skyTint = '#0D3B36';
      props = ['oak_tree', 'pine_tree', 'crystal_cluster', 'ruin_pillar'];
      nodeKinds = ['herb', 'crystal'];
      monsters = ['forest_treant', 'storm_harpy', 'venom_crawler'];
    } else if (forestHit.id === 'forest_fairy_glade') {
      terrainKind = 'forest_fairy';
      biomeId = 'fairy_forest';
      biomeNameAr = forestHit.nameAr;
      biomeNameEn = forestHit.nameEn;
      biomeColor = '#EC4899';
      skyTint = '#2A1845';
      props = ['crystal_cluster', 'oak_tree', 'pine_tree', 'campfire'];
      nodeKinds = ['crystal', 'herb'];
      monsters = ['storm_harpy', 'frost_specter', 'mire_slime'];
    } else {
      terrainKind =
        forestHit.id === 'forest_west_pines'
          ? 'forest_west_pines'
          : forestHit.id === 'forest_east_ironwood'
            ? 'forest_east_ironwood'
            : 'forest_emerald';
      biomeId = forestHit.biomeId;
      biomeNameAr = forestHit.nameAr;
      biomeNameEn = forestHit.nameEn;
      biomeColor = forestHit.color;
      skyTint = '#133A3E';
      props = ['oak_tree', 'pine_tree', 'boulder', 'ruin_pillar'];
      nodeKinds = ['herb', 'crystal'];
      monsters = ['venom_crawler', 'forest_treant', 'ash_stalker', 'wraith_knight'];
    }
  } else if (mtnHit) {
    if (mtnHit.isPlateau) {
      terrainKind = 'plateau';
      biomeId = mtnHit.id;
      biomeNameAr = mtnHit.nameAr;
      biomeNameEn = mtnHit.nameEn;
      biomeColor = mtnHit.color;
      skyTint = '#2E263D';
      props = ['boulder', 'cliff_spire', 'ruin_pillar'];
      nodeKinds = ['ore', 'crystal'];
      monsters = ['obsidian_golem', 'sand_scorpion', 'crimson_drake', 'storm_harpy'];
    } else {
      terrainKind = 'mountain';
      biomeId = mtnHit.id;
      biomeNameAr = mtnHit.nameAr;
      biomeNameEn = mtnHit.nameEn;
      biomeColor = mtnHit.color;
      skyTint = '#162844';
      props = ['cliff_spire', 'frost_pine', 'boulder'];
      nodeKinds = ['ore', 'crystal'];
      monsters = ['frost_wolf', 'crystal_golem', 'storm_harpy', 'obsidian_golem'];
    }
  } else if (distFromOrigin < 780) {
    // Preserve exact starter 9-region atmosphere inside Central Subcontinent heart
    terrainKind = 'subcontinent_heart';
    if (distFromOrigin < 90) {
      biomeId = 'haven_sanctuary';
      biomeNameAr = 'مدينة الملاذ الآمنة';
      biomeNameEn = 'Haven Sanctuary City';
      biomeColor = '#E6B85C';
      skyTint = '#18365C';
      monsters = [];
    } else {
      const ang = Math.atan2(z, x);
      if (distFromOrigin < 250) {
        biomeId = 'whispering_meadow';
        biomeNameAr = 'شبه القارة الوسطى — المرج الهامس';
        biomeNameEn = 'Central Subcontinent — Whispering Meadow';
        biomeColor = '#22C55E';
        monsters = ['ash_stalker', 'ember_imp'];
      } else if (ang >= -2.5 && ang < -1.4) {
        biomeId = 'frost_peaks';
        biomeNameAr = 'قمم الصقيع الشمالية';
        biomeNameEn = 'Northern Frost Peaks';
        biomeColor = '#7DD3FC';
        skyTint = '#142A4A';
        props = ['frost_pine', 'crystal_cluster', 'boulder', 'cliff_spire'];
        nodeKinds = ['crystal', 'ore'];
        monsters = ['frost_wolf', 'frost_specter', 'crystal_golem'];
      } else if (ang >= -1.4 && ang < -0.5) {
        biomeId = 'silver_mines';
        biomeNameAr = 'أودية النهر الفضي والمناجم';
        biomeNameEn = 'Silver River & Mines';
        biomeColor = '#F59E0B';
        skyTint = '#2E2A42';
        monsters = ['obsidian_golem', 'ember_imp', 'storm_harpy'];
      } else if (ang >= -0.5 && ang < 0.5) {
        biomeId = 'forgotten_ruins';
        biomeNameAr = 'أطلال الإمبراطورية المنسية';
        biomeNameEn = 'Forgotten Empire Ruins';
        biomeColor = '#60A5FA';
        skyTint = '#1C2545';
        props = ['ruin_pillar', 'crystal_cluster', 'boulder', 'cliff_spire'];
        monsters = ['mummy_sentinel', 'wraith_knight', 'storm_harpy'];
      } else if (ang >= 0.5 && ang < 1.7) {
        biomeId = 'crystal_lake';
        biomeNameAr = 'حوض بحيرة الكريستال';
        biomeNameEn = 'Crystal Lake Basin';
        biomeColor = '#38BDF8';
        skyTint = '#11335C';
        props = ['crystal_cluster', 'pine_tree', 'boulder'];
        monsters = ['frost_specter', 'crystal_golem', 'frost_wolf'];
      } else {
        biomeId = 'dragon_ridge';
        biomeNameAr = 'تلال التنين الوسطى';
        biomeNameEn = 'Dragon Ridge Foothills';
        biomeColor = '#F97316';
        skyTint = '#3B1E2A';
        props = ['boulder', 'cliff_spire', 'campfire'];
        monsters = ['ember_imp', 'obsidian_golem', 'crimson_drake'];
      }
    }
  } else {
    // Continental Plains by Political Realm or Wild Frontier
    const realm = ATLAS_REALMS[realmId];
    if (realmId === 'empire_etheria') {
      biomeId = 'empire_plains';
      biomeNameAr = 'أراضي الإمبراطورية الأثيرية';
      biomeNameEn = 'Grand Etherian Empire Lands';
      biomeColor = realm.color;
      skyTint = '#1F2F4D';
      monsters = ['ash_stalker', 'wraith_knight', 'mummy_sentinel', 'storm_harpy'];
    } else if (realmId === 'kingdom_frostcrown') {
      biomeId = 'frost_peaks';
      biomeNameAr = 'مملكة التيجان الصقيعية';
      biomeNameEn = 'Frostcrown Highlands';
      biomeColor = '#7DD3FC';
      skyTint = '#142A4A';
      props = ['frost_pine', 'crystal_cluster', 'boulder'];
      nodeKinds = ['crystal', 'ore'];
      monsters = ['frost_wolf', 'frost_specter', 'crystal_golem'];
    } else if (realmId === 'kingdom_orient') {
      biomeId = 'orient_plains';
      biomeNameAr = 'سهول مملكة المشرق الحصينة';
      biomeNameEn = 'Orient Bastion Plains';
      biomeColor = '#F59E0B';
      skyTint = '#31253B';
      props = ['boulder', 'ruin_pillar', 'campfire', 'oak_tree'];
      nodeKinds = ['ore', 'crystal'];
      monsters = ['sand_scorpion', 'mummy_sentinel', 'obsidian_golem', 'crimson_drake'];
    } else if (realmId === 'kingdom_solis') {
      biomeId = 'solis_subcontinent';
      biomeNameAr = 'شبه القارة الوسطى — أراضي الملاذ';
      biomeNameEn = 'Central Subcontinent — Haven Realm';
      biomeColor = '#38BDF8';
      skyTint = '#18365C';
      monsters = ['ash_stalker', 'venom_crawler', 'obsidian_golem'];
    } else {
      // Untamed wilderness outside realms (~55% of land!)
      biomeId = 'abyssal_frontiers';
      biomeNameAr = 'البراري البكر وتخوم القارة';
      biomeNameEn = 'Untamed Continental Wildlands';
      biomeColor = '#A855F7';
      skyTint = '#22133B';
      props = ['cliff_spire', 'boulder', 'ruin_pillar', 'pine_tree'];
      nodeKinds = ['crystal', 'ore', 'herb'];
      monsters = ['abyssal_mage', 'shadow_reaper', 'crimson_drake', 'void_colossus'];
    }
  }

  return {
    x,
    z,
    distFromOrigin,
    elevation: baseGeo.elevation,
    isLand: baseGeo.isLand,
    isShallowShore: baseGeo.isShallowShore,
    waterKind,
    terrainKind,
    realmId,
    isCivilized,
    riverHit,
    bridgeHit,
    forestHit,
    volcanoHit,
    nearestCity,
    biomeId,
    biomeNameAr,
    biomeNameEn,
    biomeColor,
    skyTint,
    props,
    nodeKinds,
    monsters,
  };
}

// Fast lookup: check if point is blocked by deep ocean / deep inner sea (not shallow shore, not bridge, not land)
export function isDeepWaterBlocked(x: number, z: number): boolean {
  const geo = evaluateBaseGeography(x, z);
  if (geo.isLand) return false;
  if (geo.isShallowShore) return false;
  // Allow walking across bridges if any span near shore
  for (const br of ATLAS_BRIDGES) {
    if (Math.hypot(x - br.x, z - br.z) <= br.length * 0.6) return false;
  }
  return true;
}

// Road proximity check for keeping trees/boulders clear of continental roads
export function isOnAtlasRoad(x: number, z: number, halfWidth = 10): boolean {
  for (const road of ATLAS_ROADS) {
    if (distToPolyline(x, z, road.points).dist <= halfWidth) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// 10. Verified Deterministic Atlas Proportions & Map Grid Render Data
// ---------------------------------------------------------------------------
export interface AtlasAreaStats {
  totalRadiusM: number;
  landPct: number;
  waterPct: number;
  civilizedOfLandPct: number;
  wildOfLandPct: number;
  cityCount: number;
  forestCount: number;
  volcanoCount: number;
  riverCount: number;
  bridgeCount: number;
}

export interface AtlasMapTile {
  x: number;
  z: number;
  size: number;
  color: string;
  isLand: boolean;
  realmId: AtlasRealmId;
}

function computeAtlasStatsAndGrid(): { stats: AtlasAreaStats; tiles: AtlasMapTile[] } {
  const step = 280; // Deterministic ~71x71 circle grid (~3,980 samples)
  let totalSamples = 0;
  let landSamples = 0;
  let civSamples = 0;
  const tiles: AtlasMapTile[] = [];

  for (let gx = -WORLD_ATLAS_RADIUS + step * 0.5; gx < WORLD_ATLAS_RADIUS; gx += step) {
    for (let gz = -WORLD_ATLAS_RADIUS + step * 0.5; gz < WORLD_ATLAS_RADIUS; gz += step) {
      if (Math.hypot(gx, gz) > WORLD_ATLAS_RADIUS) continue;
      totalSamples++;
      const s = sampleAtlasPoint(gx, gz);
      if (s.isLand) {
        landSamples++;
        if (s.isCivilized) civSamples++;
      }

      let tileColor = '#071B36'; // great ocean
      if (!s.isLand) {
        if (s.waterKind === 'north_inner_sea' || s.waterKind === 'south_inner_sea') {
          tileColor = '#0C315E';
        } else if (s.waterKind === 'north_strait' || s.waterKind === 'south_strait') {
          tileColor = '#0E3B70';
        } else if (s.waterKind === 'enclosed_east_sea') {
          tileColor = '#0D4A6B';
        }
      } else {
        if (s.terrainKind === 'volcano') tileColor = '#7C2D12';
        else if (s.terrainKind === 'mountain') tileColor = '#475569';
        else if (s.terrainKind === 'plateau') tileColor = '#785A3C';
        else if (s.terrainKind === 'forest_elf') tileColor = '#065F46';
        else if (s.terrainKind === 'forest_fairy') tileColor = '#701A75';
        else if (
          s.terrainKind === 'forest_emerald' ||
          s.terrainKind === 'forest_west_pines' ||
          s.terrainKind === 'forest_east_ironwood'
        ) {
          tileColor = '#14532D';
        } else if (s.realmId === 'empire_etheria') tileColor = '#3A3528';
        else if (s.realmId === 'kingdom_solis') tileColor = '#1E3A52';
        else if (s.realmId === 'kingdom_frostcrown') tileColor = '#273D59';
        else if (s.realmId === 'kingdom_orient') tileColor = '#453225';
        else tileColor = '#20332C'; // wild continental terrain
      }

      tiles.push({
        x: Math.round(gx - step * 0.5),
        z: Math.round(gz - step * 0.5),
        size: step + 8, // slight overlap removes hairline SVG anti-alias gaps
        color: tileColor,
        isLand: s.isLand,
        realmId: s.realmId,
      });
    }
  }

  const landPct = Number(((landSamples / Math.max(1, totalSamples)) * 100).toFixed(1));
  const waterPct = Number((100 - landPct).toFixed(1));
  const civilizedOfLandPct = Number(((civSamples / Math.max(1, landSamples)) * 100).toFixed(1));

  return {
    stats: {
      totalRadiusM: WORLD_ATLAS_RADIUS,
      landPct,
      waterPct,
      civilizedOfLandPct,
      wildOfLandPct: Number((100 - civilizedOfLandPct).toFixed(1)),
      cityCount: ATLAS_CITIES.length,
      forestCount: ATLAS_FORESTS.length,
      volcanoCount: ATLAS_VOLCANOES.length,
      riverCount: ATLAS_RIVERS.length,
      bridgeCount: ATLAS_BRIDGES.length,
    },
    tiles,
  };
}

const ATLAS_COMPUTED = computeAtlasStatsAndGrid();
export const ATLAS_AREA_STATS: AtlasAreaStats = ATLAS_COMPUTED.stats;
export const ATLAS_MAP_TILES: AtlasMapTile[] = ATLAS_COMPUTED.tiles;

export function getAtlasChunkTerrainZones(
  cx: number,
  cz: number,
  chunkSize: number
): import('../types/game').TerrainZoneDef[] {
  const zones: import('../types/game').TerrainZoneDef[] = [];
  const centerX = cx * chunkSize;
  const centerZ = cz * chunkSize;
  const half = chunkSize * 0.5 + 36;

  // 1. River spline segments overlapping this chunk (smooth overlapping circular water patches)
  for (const rv of ATLAS_RIVERS) {
    for (let i = 0; i < rv.points.length - 1; i++) {
      const a = rv.points[i];
      const b = rv.points[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.z - a.z);
      const steps = Math.max(2, Math.ceil(segLen / (rv.width * 1.15)));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const rx = a.x + (b.x - a.x) * t;
        const rz = a.z + (b.z - a.z) * t;
        if (Math.abs(rx - centerX) > half || Math.abs(rz - centerZ) > half) continue;
        // Leave clean visual bridge gap where a stone bridge crosses
        let underBridge = false;
        for (const br of ATLAS_BRIDGES) {
          if (Math.hypot(rx - br.x, rz - br.z) < 10) {
            underBridge = true;
            break;
          }
        }
        if (underBridge) continue;
        zones.push({
          id: `atlas_rv_${rv.id}_${i}_${s}`,
          x: Math.round(rx),
          z: Math.round(rz),
          radius: rv.width,
          kind: 'water_lake',
          label: rv.nameAr,
          color: rv.color,
        });
      }
    }
  }

  // 2. Center sample for Volcano, Sea Shorelines, Forests & Plateaus
  const sample = sampleAtlasPoint(centerX, centerZ);
  if (!sample.isLand) {
    zones.push({
      id: `atlas_sea_${cx}_${cz}`,
      x: centerX,
      z: centerZ,
      radius: chunkSize * 0.62,
      kind: 'water_lake',
      label: sample.biomeNameAr,
      color: sample.isShallowShore ? '#0EA5E9' : '#0369A1',
    });
  } else if (sample.volcanoHit) {
    const dCrater = Math.hypot(centerX - sample.volcanoHit.x, centerZ - sample.volcanoHit.z);
    zones.push({
      id: `atlas_vol_${cx}_${cz}`,
      x: centerX,
      z: centerZ,
      radius: chunkSize * 0.48,
      kind: dCrater <= sample.volcanoHit.craterRadius + 90 ? 'magma_pool' : 'ash_land',
      label: sample.volcanoHit.nameAr,
      color: dCrater <= sample.volcanoHit.craterRadius + 90 ? '#EA580C' : '#F97316',
    });
  } else if (sample.forestHit && !(cx === 0 && cz === 0)) {
    zones.push({
      id: `atlas_for_${cx}_${cz}`,
      x: centerX,
      z: centerZ,
      radius: chunkSize * 0.45,
      kind: 'meadow',
      label: sample.forestHit.nameAr,
      color: sample.forestHit.color,
    });
  }

  return zones;
}
