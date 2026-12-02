import type {
  BaseElementId,
  ForbiddenElementId,
  MatrixElementId,
  SkillElement,
} from '../types/game';

export interface MatrixElementDef {
  id: MatrixElementId;
  tier: 'base' | 'forbidden';
  nameAr: string;
  nameEn: string;
  opposingId?: BaseElementId;
  color: string;
  glowColor: string;
  shortLoreAr: string;
  shortLoreEn: string;
}

export const BASE_ELEMENT_PAIRS: [BaseElementId, BaseElementId][] = [
  ['fire', 'ice'],
  ['water', 'lightning'],
  ['earth', 'wind'],
];

export const OPPOSING_ELEMENT_MAP: Record<BaseElementId, BaseElementId> = {
  fire: 'ice',
  ice: 'fire',
  water: 'lightning',
  lightning: 'water',
  earth: 'wind',
  wind: 'earth',
};

export const BASE_ELEMENT_IDS: BaseElementId[] = ['fire', 'ice', 'water', 'lightning', 'earth', 'wind'];
export const FORBIDDEN_ELEMENT_IDS: ForbiddenElementId[] = ['light', 'darkness', 'space', 'time', 'wood', 'metal'];

export const MATRIX_ELEMENTS: Record<MatrixElementId, MatrixElementDef> = {
  fire: {
    id: 'fire',
    tier: 'base',
    nameAr: 'النار',
    nameEn: 'Fire',
    opposingId: 'ice',
    color: '#F97316',
    glowColor: '#FDBA74',
    shortLoreAr: 'لهب متقد يضاعف قوة الهجوم ويحرق الدروع.',
    shortLoreEn: 'Raging flame that surges damage and chars armor.',
  },
  ice: {
    id: 'ice',
    tier: 'base',
    nameAr: 'الجليد',
    nameEn: 'Ice',
    opposingId: 'fire',
    color: '#38BDF8',
    glowColor: '#BAE6FD',
    shortLoreAr: 'صقيع متجمد يبطئ الخصوم ويبني دروعاً صلبة.',
    shortLoreEn: 'Crystal frost that chills targets and fortifies guard.',
  },
  water: {
    id: 'water',
    tier: 'base',
    nameAr: 'الماء',
    nameEn: 'Water',
    opposingId: 'lightning',
    color: '#0EA5E9',
    glowColor: '#7DD3FC',
    shortLoreAr: 'تدفق مرن يغذي التعافي ويطيل سلاسل الكومبو.',
    shortLoreEn: 'Fluid current that sustains flow and accelerates recovery.',
  },
  lightning: {
    id: 'lightning',
    tier: 'base',
    nameAr: 'البرق',
    nameEn: 'Lightning',
    opposingId: 'water',
    color: '#FACC15',
    glowColor: '#FEF08A',
    shortLoreAr: 'صاعقة خاطفة تسرّع الضربات وتخترق الحرس.',
    shortLoreEn: 'Sudden arc that speeds strikes and pierces guard.',
  },
  earth: {
    id: 'earth',
    tier: 'base',
    nameAr: 'الأرض',
    nameEn: 'Earth',
    opposingId: 'wind',
    color: '#D97706',
    glowColor: '#FCD34D',
    shortLoreAr: 'صلابة جبلية تعزز الثبات وكسر التوازن.',
    shortLoreEn: 'Tectonic weight that reinforces poise and poise-break.',
  },
  wind: {
    id: 'wind',
    tier: 'base',
    nameAr: 'الريح',
    nameEn: 'Wind',
    opposingId: 'earth',
    color: '#34D399',
    glowColor: '#A7F3D0',
    shortLoreAr: 'تيار هوائي يوسع مدى القفز والاندفاع والمراوغة.',
    shortLoreEn: 'Gale current extending dash distance, leap, and evade.',
  },
  light: {
    id: 'light',
    tier: 'forbidden',
    nameAr: 'الضوء',
    nameEn: 'Light',
    color: '#FEF3C7',
    glowColor: '#FDE047',
    shortLoreAr: 'عنصر محرّم يفرض النظام ويطهّر اللعنات بضوء مقدس.',
    shortLoreEn: 'Forbidden radiance enforcing Order and purifying curses.',
  },
  darkness: {
    id: 'darkness',
    tier: 'forbidden',
    nameAr: 'الظلام',
    nameEn: 'Darkness',
    color: '#9333EA',
    glowColor: '#C084FC',
    shortLoreAr: 'عنصر محرّم يستدعي الفوضى ويمتص طاقة الحياة.',
    shortLoreEn: 'Forbidden abyss channeling Chaos and life-steal siphon.',
  },
  space: {
    id: 'space',
    tier: 'forbidden',
    nameAr: 'الفضاء/الفراغ',
    nameEn: 'Space / Void',
    color: '#6366F1',
    glowColor: '#A5B4FC',
    shortLoreAr: 'عنصر محرّم يطوي المسافات ويسحق الأعداء بالجاذبية.',
    shortLoreEn: 'Forbidden void bending distance and crushing gravity.',
  },
  time: {
    id: 'time',
    tier: 'forbidden',
    nameAr: 'الزمن',
    nameEn: 'Time',
    color: '#2DD4BF',
    glowColor: '#99F6E4',
    shortLoreAr: 'عنصر محرّم يسرّع التفكير ويكسر تبريد المهارات.',
    shortLoreEn: 'Forbidden chronos accelerating thought and skill cooldowns.',
  },
  wood: {
    id: 'wood',
    tier: 'forbidden',
    nameAr: 'الخشب',
    nameEn: 'Wood',
    color: '#22C55E',
    glowColor: '#86EFAC',
    shortLoreAr: 'عنصر محرّم يجدد الجذور الحيوية ويمتص طاقة الأرض.',
    shortLoreEn: 'Forbidden vitality binding living roots and natural regen.',
  },
  metal: {
    id: 'metal',
    tier: 'forbidden',
    nameAr: 'المعدن',
    nameEn: 'Metal',
    color: '#CBD5E1',
    glowColor: '#F1F5F9',
    shortLoreAr: 'عنصر محرّم يصقل النصل إلى حد القطع المطلق.',
    shortLoreEn: 'Forbidden edge tempering blades to absolute cutting density.',
  },
};

export interface AffinityRollOutcome {
  innateElement: BaseElementId;
  weakElement: BaseElementId;
  resonanceBonusPct: number; // Luck-driven roll quality
  rarityTier: 'standard' | 'resonant' | 'awakened';
  bonusForbiddenSpark: ForbiddenElementId | null;
}

/**
 * محرك الحظ الفطري (Innate Affinity Engine)
 * Higher LCK boosts resonance potency and gives a rare chance to awaken a Forbidden Spark.
 */
export function rollInnateAffinity(
  lck: number,
  preferredSeed?: number,
  currentElement?: BaseElementId
): AffinityRollOutcome {
  const safeLck = Math.max(1, lck || 1);
  const rand = typeof preferredSeed === 'number'
    ? Math.abs(Math.sin(preferredSeed * 12.9898) * 43758.5453) % 1
    : Math.random();

  // Slightly avoid rolling the exact same element on explicit reroll when possible
  const candidates = currentElement && BASE_ELEMENT_IDS.length > 1
    ? BASE_ELEMENT_IDS.filter((e) => e !== currentElement)
    : BASE_ELEMENT_IDS;

  const pickedIndex = Math.min(candidates.length - 1, Math.floor(rand * candidates.length));
  const innateElement = candidates[pickedIndex];
  const weakElement = OPPOSING_ELEMENT_MAP[innateElement];

  // LCK scales roll resonance quality (0%..+18% bonus potency above base +25%)
  const lckFactor = Math.min(1, safeLck / 40);
  const qualityRoll = (typeof preferredSeed === 'number' ? ((preferredSeed * 7) % 100) / 100 : Math.random()) * 0.55 + lckFactor * 0.45;
  const rarityTier: AffinityRollOutcome['rarityTier'] =
    qualityRoll >= 0.82 ? 'awakened' : qualityRoll >= 0.52 ? 'resonant' : 'standard';

  const resonanceBonusPct = rarityTier === 'awakened' ? 12 : rarityTier === 'resonant' ? 6 : 0;

  // Ultra-rare LCK spark (requires LCK >= 12 or lucky high roll >= 0.96)
  let bonusForbiddenSpark: ForbiddenElementId | null = null;
  if (safeLck >= 12 && qualityRoll >= 0.94) {
    const fIdx = Math.floor((rand * 97) % FORBIDDEN_ELEMENT_IDS.length);
    bonusForbiddenSpark = FORBIDDEN_ELEMENT_IDS[fIdx];
  }

  return {
    innateElement,
    weakElement,
    resonanceBonusPct,
    rarityTier,
    bonusForbiddenSpark,
  };
}

/**
 * Maps legacy V0.007 SkillElement ('fire' | 'frost' | 'lightning' | 'void' | 'light' | 'earth')
 * cleanly onto the V0.008 12-Element Matrix.
 */
export function mapSkillElementToMatrix(element?: SkillElement | string): MatrixElementId {
  switch (element) {
    case 'fire':
      return 'fire';
    case 'frost':
    case 'ice':
      return 'ice';
    case 'water':
      return 'water';
    case 'lightning':
      return 'lightning';
    case 'earth':
      return 'earth';
    case 'wind':
      return 'wind';
    case 'light':
      return 'light';
    case 'void':
    case 'space':
      return 'space';
    case 'darkness':
      return 'darkness';
    case 'time':
      return 'time';
    case 'wood':
      return 'wood';
    case 'metal':
      return 'metal';
    default:
      return 'earth';
  }
}

export function matrixToSkillElement(element: MatrixElementId): SkillElement {
  switch (element) {
    case 'fire':
      return 'fire';
    case 'ice':
    case 'water':
      return 'frost';
    case 'lightning':
    case 'metal':
      return 'lightning';
    case 'earth':
    case 'wood':
      return 'earth';
    case 'light':
      return 'light';
    case 'wind':
    case 'darkness':
    case 'space':
    case 'time':
    default:
      return 'void';
  }
}

export const INNATE_MAX_TRAITS = 5;

export interface InnateRitualRequirement {
  mode: 'reforge' | 'expand';
  targetTier: number; // 1 = أحادية ... 5 = خماسية
  tierLabelAr: string;
  tierLabelEn: string;
  goldCost: number;
  materials: Record<string, number>;
  requiredMentalSkills: string[];
  minBlueprintNodes: number;
  minLevel: number;
  minStats: Partial<Record<'str' | 'agi' | 'vit' | 'int' | 'def' | 'dex' | 'spr' | 'lck', number>>;
  baseSuccessPct: number;
  lckBonusPct: number;
  mentalBonusPct: number;
  successChancePct: number;
  backlashRiskPct: number;
  allowedElements: MatrixElementId[];
}

const TRAIT_TIER_NAMES_AR = ['', 'أحادية الفطرة', 'مزدوجة السمات (2)', 'ثلاثية السمات (3)', 'رباعية السمات (4)', 'خماسية الأركان (5)'];
const TRAIT_TIER_NAMES_EN = ['', 'Single Affinity', 'Dual Affinity (2)', 'Triple Affinity (3)', 'Quad Affinity (4)', 'Quintuple Zenith (5)'];

export function getInnateRitualRequirement(
  mode: 'reforge' | 'expand',
  input: {
    innateElements: MatrixElementId[];
    level: number;
    ritualAttempts?: number;
    unlockedMentalSkills: string[];
    unlockedBlueprintNodes: string[];
    stats: Partial<Record<'str' | 'agi' | 'vit' | 'int' | 'def' | 'dex' | 'spr' | 'lck', number>>;
  }
): InnateRitualRequirement {
  const currentCount = Math.max(1, Math.min(INNATE_MAX_TRAITS, input.innateElements.length || 1));
  const targetTier = mode === 'reforge' ? currentCount : Math.min(INNATE_MAX_TRAITS, currentCount + 1);
  const attempts = Math.max(0, input.ritualAttempts || 0);
  const lck = Math.max(1, input.stats.lck || 1);
  const mental = input.unlockedMentalSkills || [];

  let goldCost = 420 + attempts * 140;
  let materials: Record<string, number> = { crystal: 3, ore: 2, awakening_crystal: 1 };
  let requiredMentalSkills: string[] = ['eye_of_truth'];
  let minBlueprintNodes = 12;
  let minLevel = 3;
  let minStats: InnateRitualRequirement['minStats'] = { int: 4, lck: 3 };
  let baseSuccessPct = 78;
  let allowedElements: MatrixElementId[] = [...BASE_ELEMENT_IDS];

  if (mode === 'expand') {
    if (targetTier === 2) {
      goldCost = 750;
      materials = { crystal: 5, herb: 4, awakening_crystal: 1 };
      requiredMentalSkills = ['mana_manipulation', 'eye_of_truth'];
      minBlueprintNodes = 18;
      minLevel = 5;
      minStats = { spr: 5, int: 5, vit: 4 };
      baseSuccessPct = 68;
      allowedElements = [...BASE_ELEMENT_IDS];
    } else if (targetTier === 3) {
      goldCost = 1450;
      materials = { crystal: 8, ore: 6, awakening_crystal: 2, void_essence: 1 };
      requiredMentalSkills = ['mana_manipulation', 'eye_of_truth', 'mana_sensing'];
      minBlueprintNodes = 24;
      minLevel = 8;
      minStats = { spr: 9, int: 9, vit: 7, lck: 5 };
      baseSuccessPct = 56;
      allowedElements = [...BASE_ELEMENT_IDS, 'light', 'darkness', 'wood', 'metal'];
    } else if (targetTier === 4) {
      goldCost = 2400;
      materials = { crystal: 12, ore: 10, awakening_crystal: 3, void_essence: 2 };
      requiredMentalSkills = ['mana_manipulation', 'eye_of_truth', 'forbidden_conversion'];
      minBlueprintNodes = 30;
      minLevel = 12;
      minStats = { spr: 14, int: 14, vit: 11, lck: 8 };
      baseSuccessPct = 44;
      allowedElements = [...BASE_ELEMENT_IDS, ...FORBIDDEN_ELEMENT_IDS];
    } else {
      goldCost = 3800;
      materials = { crystal: 16, ore: 14, herb: 12, awakening_crystal: 4, void_essence: 3 };
      requiredMentalSkills = ['mana_manipulation', 'eye_of_truth', 'forbidden_conversion', 'order_law'];
      minBlueprintNodes = 36;
      minLevel = 16;
      minStats = { spr: 20, int: 20, vit: 16, lck: 12 };
      baseSuccessPct = 34;
      allowedElements = [...BASE_ELEMENT_IDS, ...FORBIDDEN_ELEMENT_IDS];
    }
  } else if (currentCount >= 3) {
    allowedElements = [...BASE_ELEMENT_IDS, ...FORBIDDEN_ELEMENT_IDS];
    materials = { crystal: 5, ore: 4, awakening_crystal: 2, void_essence: currentCount >= 4 ? 1 : 0 };
    if (materials.void_essence === 0) delete materials.void_essence;
  }

  const lckBonusPct = Math.round(Math.min(28, lck * 0.9));
  let mentalBonusPct = 0;
  if (mental.includes('aura_mastery')) mentalBonusPct += 6;
  if (mental.includes('thought_acceleration')) mentalBonusPct += 5;
  if (mental.includes('order_law')) mentalBonusPct += 6;

  const successChancePct = Math.max(15, Math.min(98, baseSuccessPct + lckBonusPct + mentalBonusPct));
  const backlashRiskPct = 100 - successChancePct;

  return {
    mode,
    targetTier,
    tierLabelAr: TRAIT_TIER_NAMES_AR[targetTier] || TRAIT_TIER_NAMES_AR[1],
    tierLabelEn: TRAIT_TIER_NAMES_EN[targetTier] || TRAIT_TIER_NAMES_EN[1],
    goldCost,
    materials,
    requiredMentalSkills,
    minBlueprintNodes,
    minLevel,
    minStats,
    baseSuccessPct,
    lckBonusPct,
    mentalBonusPct,
    successChancePct,
    backlashRiskPct,
    allowedElements,
  };
}

export interface ElementalAffinityModifier {
  element: MatrixElementId;
  isForbidden: boolean;
  relation: 'innate' | 'weak' | 'neutral' | 'forbidden_authorized' | 'forbidden_law_of_death';
  costMult: number;
  damageMult: number;
  bloodBacklashCost: number;
  soulBacklashCost: number;
}

/**
 * Evaluates cost/damage multipliers and Law of Death backlash for casting any element.
 * Supports 1..5 bonded innate traits (`innateElements`).
 * - Innate Element(s): -20% resource cost, +25% damage (+ resonance bonus).
 * - Opposing Weak Element (unless bonded as innate): +30% resource cost, -25% damage.
 * - Forbidden Element WITHOUT affinity: Law of Death -> converts Mana cost into immediate lethal Blood + Soul drain via Cosmic Ratio!
 */
export function evaluateElementalCast(
  element: MatrixElementId,
  baseManaCost: number,
  innateElement: BaseElementId,
  weakElement: BaseElementId,
  unlockedForbidden: ForbiddenElementId[] = [],
  unlockedMentalSkills: string[] = [],
  innateElements?: MatrixElementId[]
): ElementalAffinityModifier {
  const def = MATRIX_ELEMENTS[element];
  const masteryBonus = unlockedMentalSkills.includes(`elem_${element}`) ? 0.14 : 0;
  const activeInnates: MatrixElementId[] =
    innateElements && innateElements.length > 0 ? innateElements : [innateElement];
  const isBondedInnate = activeInnates.includes(element);

  if (def.tier === 'forbidden') {
    const isAuthorized =
      isBondedInnate ||
      unlockedForbidden.includes(element as ForbiddenElementId) ||
      unlockedMentalSkills.includes(`elem_${element}`);
    if (isAuthorized) {
      return {
        element,
        isForbidden: true,
        relation: 'forbidden_authorized',
        costMult: isBondedInnate ? 0.8 : 1.0,
        damageMult: (isBondedInnate ? 1.4 : 1.35) + masteryBonus,
        bloodBacklashCost: 0,
        soulBacklashCost: 0,
      };
    }

    // LAW OF DEATH (قانون الموت للمحرمات):
    // Casting an unlearned Forbidden Element converts Mana cost directly into lethal Blood + Soul drain!
    // Cosmic scale: 1 Blood = 10 Mana (amplified x3.5 forbidden backlash), plus 1 Soul (or extra lethal Blood bleed if 0 Soul).
    const safeCost = Math.max(10, baseManaCost);
    const bloodBacklashCost = Math.max(12, Math.round((safeCost / 10) * 3.5));
    const soulBacklashCost = 1;
    return {
      element,
      isForbidden: true,
      relation: 'forbidden_law_of_death',
      costMult: 0, // Mana is bypassed -> hits Blood & Soul instead!
      damageMult: 1.45,
      bloodBacklashCost,
      soulBacklashCost,
    };
  }

  if (isBondedInnate) {
    return {
      element,
      isForbidden: false,
      relation: 'innate',
      costMult: 0.8,
      damageMult: 1.25 + masteryBonus,
      bloodBacklashCost: 0,
      soulBacklashCost: 0,
    };
  }

  if (element === weakElement) {
    return {
      element,
      isForbidden: false,
      relation: 'weak',
      costMult: 1.3,
      damageMult: Math.max(0.65, 0.75 + masteryBonus * 0.5),
      bloodBacklashCost: 0,
      soulBacklashCost: 0,
    };
  }

  return {
    element,
    isForbidden: false,
    relation: 'neutral',
    costMult: 1.0,
    damageMult: 1.0 + masteryBonus,
    bloodBacklashCost: 0,
    soulBacklashCost: 0,
  };
}
