import type {
  ForbiddenElementId,
  MatrixElementId,
  MentalSkillId,
  SoulArchetypeId,
  SoulTierRarity,
} from '../types/game';

/**
 * 27 Real-Hour Base Soul Exhaustion Freeze Duration (97,200,000 ms)
 * When Soul hits 0 without Active Soul Recovery or Endless Soul,
 * the character enters total Soul Recovery Stasis until Soul reaches 100%.
 */
export const SOUL_FREEZE_BASE_MS = 27 * 60 * 60 * 1000;

export interface SoulArchetypeDef {
  id: SoulArchetypeId;
  rarity: SoulTierRarity;
  weight: number; // Lottery spawn weight (1000-scale)
  nameAr: string;
  nameEn: string;
  loreOriginAr: string;
  loreOriginEn: string;
  shortDescAr: string;
  shortDescEn: string;
  color: string;
  glowColor: string;
  // Quantitative Modifiers (SPR & INT govern raw maxSoul; archetype scales & specializes it)
  maxSoulMult: number;
  passiveSoulRegenBonus: number; // +Soul/sec passive base
  inCombatSoulRegen: number; // +Soul/sec active in combat
  soulOnKill: number; // +Soul restored on enemy defeat
  forbiddenBacklashMult: number; // 0.2 = 80% lighter forbidden backlash
  freezeRecoverySpeedMult: number; // 1.0 baseline, 2.0 = 2x faster freeze recovery
  forbiddenLotteryBoost: number; // Multiplier on rolling Forbidden affinities
  boostedElements: MatrixElementId[];
  manaCostMult: number;
  cooldownMult: number;
  allDamageMult: number;
  forbiddenDamageMult: number;
  immuneToSoulFreeze?: boolean;
}

/**
 * Complete 15-Archetype Soul Series inspired by Manhwa, Xianxia Cultivation, & Dark Fantasy RPG lore:
 * Mortal / Phantom -> Spiritual Sea -> Martial -> Guardian -> Nascent -> Pure Celestial -> Dark Abyss -> Devourer -> Astral -> Phoenix -> Endless Regen -> Dao Chaos Sovereign.
 */
export const SOUL_ARCHETYPES: Record<SoulArchetypeId, SoulArchetypeDef> = {
  soul_fragile: {
    id: 'soul_fragile',
    rarity: 'flawed',
    weight: 120,
    nameAr: 'الروح الهشّة الشفافة',
    nameEn: 'Fragile Phantom Soul',
    loreOriginAr: 'روح واهية الترابط من رتب الفانين الدنيا (Mortal Phantom)، تتطلب حذراً شديداً أمام المحرمات.',
    loreOriginEn: 'A translucent mortal phantom vessel easily strained by forbidden arts, yet light on Mana.',
    shortDescAr: '-18% سعة الروح القصوى · -12% استهلاك المانا · تعافٍ أبطأ قليلاً عند التجمد',
    shortDescEn: '-18% Max Soul · -12% Mana Cost · +15% longer Soul freeze recovery',
    color: '#94A3B8',
    glowColor: '#CBD5E1',
    maxSoulMult: 0.82,
    passiveSoulRegenBonus: 0,
    inCombatSoulRegen: 0,
    soulOnKill: 0,
    forbiddenBacklashMult: 1.15,
    freezeRecoverySpeedMult: 0.88,
    forbiddenLotteryBoost: 0.8,
    boostedElements: ['wind', 'water'],
    manaCostMult: 0.88,
    cooldownMult: 1.0,
    allDamageMult: 1.0,
    forbiddenDamageMult: 0.95,
  },
  soul_split: {
    id: 'soul_split',
    rarity: 'flawed',
    weight: 85,
    nameAr: 'الروح المنشطرة (التوأم)',
    nameEn: 'Split Twin Soul',
    loreOriginAr: 'وعي مزدوج يتشاطر الجسد الواحد كما في روايات التناسخ، يمنح تعددية ذهنية مقابل سعة روح أضيق.',
    loreOriginEn: 'Two echoing fragments sharing one vessel, accelerating skill cadence at the cost of thinner Soul capacity.',
    shortDescAr: '-10% سعة الروح · -8% تبريد جميع المهارات · فرصة مضاعفة لتعدد السمات',
    shortDescEn: '-10% Max Soul · -8% Skill Cooldowns · Dual-mind agility',
    color: '#F472B6',
    glowColor: '#FBCFE8',
    maxSoulMult: 0.9,
    passiveSoulRegenBonus: 0.004,
    inCombatSoulRegen: 0,
    soulOnKill: 0,
    forbiddenBacklashMult: 1.0,
    freezeRecoverySpeedMult: 1.0,
    forbiddenLotteryBoost: 1.25,
    boostedElements: ['lightning', 'time'],
    manaCostMult: 0.95,
    cooldownMult: 0.92,
    allDamageMult: 1.03,
    forbiddenDamageMult: 1.05,
  },
  soul_mortal: {
    id: 'soul_mortal',
    rarity: 'mortal',
    weight: 240,
    nameAr: 'الروح الفانية المتوازنة',
    nameEn: 'Balanced Mortal Soul',
    loreOriginAr: 'الروح القياسية المستقرة لأغلب أبطال القارة؛ متزنة النمو مع تدريب الروح والذكاء.',
    loreOriginEn: 'Steady and resilient mortal soul; scales cleanly with SPR & INT training without drawbacks.',
    shortDescAr: '100% توازن قياسي · تعتمد كلياً على تدريب الروح (SPR) والذكاء (INT)',
    shortDescEn: '100% Standard Balance · Cleanly scales with SPR & INT training',
    color: '#38BDF8',
    glowColor: '#7DD3FC',
    maxSoulMult: 1.0,
    passiveSoulRegenBonus: 0.006,
    inCombatSoulRegen: 0.002,
    soulOnKill: 0.02,
    forbiddenBacklashMult: 1.0,
    freezeRecoverySpeedMult: 1.0,
    forbiddenLotteryBoost: 1.0,
    boostedElements: [],
    manaCostMult: 1.0,
    cooldownMult: 1.0,
    allDamageMult: 1.02,
    forbiddenDamageMult: 1.0,
  },
  soul_spiritual_sea: {
    id: 'soul_spiritual_sea',
    rarity: 'mortal',
    weight: 140,
    nameAr: 'روح البحر الروحي الواعي',
    nameEn: 'Conscious Spiritual Sea Soul',
    loreOriginAr: 'رتبة «بحر الوعي» في فنون الزراعة؛ يتسع فيها الأثير لتخزين فيض هائل من الروح والمانا.',
    loreOriginEn: 'Cultivation Spiritual Sea realm; consciousness opens like a tranquil ocean storing deeper Soul & Mana.',
    shortDescAr: '+18% سعة الروح · +15% تجدد أسرع · انسجام أفضل مع المانا',
    shortDescEn: '+18% Max Soul · +15% Recovery Speed · Deeper Mana flow',
    color: '#2DD4BF',
    glowColor: '#99F6E4',
    maxSoulMult: 1.18,
    passiveSoulRegenBonus: 0.012,
    inCombatSoulRegen: 0.004,
    soulOnKill: 0.03,
    forbiddenBacklashMult: 0.9,
    freezeRecoverySpeedMult: 1.15,
    forbiddenLotteryBoost: 1.15,
    boostedElements: ['water', 'ice', 'space'],
    manaCostMult: 0.92,
    cooldownMult: 0.97,
    allDamageMult: 1.04,
    forbiddenDamageMult: 1.05,
  },
  soul_martial_beast: {
    id: 'soul_martial_beast',
    rarity: 'refined',
    weight: 85,
    nameAr: 'الروح القتالية الجامحة',
    nameEn: 'Martial Beast Soul',
    loreOriginAr: 'مستوحاة من أرواح القتال الحيوانية (Martial Soul)؛ توحّد غضب الجسد مع صلابة الروح.',
    loreOriginEn: 'Awakened predator Martial Soul fusing physical ferocity with battle-hardened spirit.',
    shortDescAr: '+12% سعة الروح · +12% ضرر هجومي · +25% استرداد عند التجمد',
    shortDescEn: '+12% Max Soul · +12% Combat Damage · +25% Freeze Recovery',
    color: '#F97316',
    glowColor: '#FDBA74',
    maxSoulMult: 1.12,
    passiveSoulRegenBonus: 0.01,
    inCombatSoulRegen: 0.005,
    soulOnKill: 0.06,
    forbiddenBacklashMult: 0.85,
    freezeRecoverySpeedMult: 1.25,
    forbiddenLotteryBoost: 1.1,
    boostedElements: ['fire', 'metal', 'earth'],
    manaCostMult: 0.96,
    cooldownMult: 0.96,
    allDamageMult: 1.12,
    forbiddenDamageMult: 1.08,
  },
  soul_guardian: {
    id: 'soul_guardian',
    rarity: 'refined',
    weight: 70,
    nameAr: 'الروح الحارسة المقدسة',
    nameEn: 'Bound Guardian Soul',
    loreOriginAr: 'روح حارس قديم يعقد ميثاق حماية مع البطل، تردّ صدمات الفوضى وتثبت الدرع الداخلي.',
    loreOriginEn: 'Ancient sentinel pact shielding the vessel from fatal backlash and speeding recovery.',
    shortDescAr: '+22% سعة الروح · -25% ارتداد المحرمات · +35% سرعة فك التجمد',
    shortDescEn: '+22% Max Soul · -25% Forbidden Backlash · +35% Freeze Recovery',
    color: '#60A5FA',
    glowColor: '#BFDBFE',
    maxSoulMult: 1.22,
    passiveSoulRegenBonus: 0.014,
    inCombatSoulRegen: 0.006,
    soulOnKill: 0.04,
    forbiddenBacklashMult: 0.75,
    freezeRecoverySpeedMult: 1.35,
    forbiddenLotteryBoost: 1.2,
    boostedElements: ['earth', 'light', 'metal'],
    manaCostMult: 0.95,
    cooldownMult: 0.98,
    allDamageMult: 1.06,
    forbiddenDamageMult: 1.1,
  },
  soul_golden_nascent: {
    id: 'soul_golden_nascent',
    rarity: 'refined',
    weight: 60,
    nameAr: 'روح الجنين الذهبي المتسامية',
    nameEn: 'Golden Nascent Soul',
    loreOriginAr: 'مرحلة «النواة الذهبية والوليد الروحي» (Nascent Soul)؛ جوهر صلب يكاد ينفصل عن قيود الجسد الفاني.',
    loreOriginEn: 'Cultivation Nascent Soul condensed into golden essence, vastly expanding spiritual reserves.',
    shortDescAr: '+38% سعة الروح · -35% ارتداد المحرمات · +50% سرعة تعافي التجمد',
    shortDescEn: '+38% Max Soul · -35% Forbidden Backlash · +50% Freeze Recovery',
    color: '#FACC15',
    glowColor: '#FEF08A',
    maxSoulMult: 1.38,
    passiveSoulRegenBonus: 0.02,
    inCombatSoulRegen: 0.01,
    soulOnKill: 0.05,
    forbiddenBacklashMult: 0.65,
    freezeRecoverySpeedMult: 1.5,
    forbiddenLotteryBoost: 1.45,
    boostedElements: ['light', 'metal', 'fire'],
    manaCostMult: 0.9,
    cooldownMult: 0.94,
    allDamageMult: 1.1,
    forbiddenDamageMult: 1.15,
  },
  soul_pure_celestial: {
    id: 'soul_pure_celestial',
    rarity: 'refined',
    weight: 50,
    nameAr: 'الروح النقية السماوية',
    nameEn: 'Pristine Celestial Soul',
    loreOriginAr: 'روح بيضاء نقية تخلو من الشوائب واللعنات؛ محبوبة لقوانين السماء وعنصر النور والطبيعة.',
    loreOriginEn: 'Untainted luminous soul immune to mental fog, resonating deeply with Light, Wood & Water.',
    shortDescAr: '+30% سعة الروح · تعزز قرعة النور والطبيعة · -40% زمن التجمد',
    shortDescEn: '+30% Max Soul · Boosts Light & Wood odds · +45% Freeze Recovery',
    color: '#FEF3C7',
    glowColor: '#FFFFFF',
    maxSoulMult: 1.3,
    passiveSoulRegenBonus: 0.024,
    inCombatSoulRegen: 0.012,
    soulOnKill: 0.04,
    forbiddenBacklashMult: 0.68,
    freezeRecoverySpeedMult: 1.45,
    forbiddenLotteryBoost: 1.75,
    boostedElements: ['light', 'wood', 'water'],
    manaCostMult: 0.86,
    cooldownMult: 0.93,
    allDamageMult: 1.09,
    forbiddenDamageMult: 1.18,
  },
  soul_dark_abyss: {
    id: 'soul_dark_abyss',
    rarity: 'cursed',
    weight: 45,
    nameAr: 'الروح المظلمة (سليلة الهاوية)',
    nameEn: 'Dark Nether Soul',
    loreOriginAr: 'روح مشبعة بظلال الملوك والسحرة المحرمين؛ تعشق الظلام وتفتح بوابات المحرمات بيسر في القرعة.',
    loreOriginEn: 'Abyss-born soul favored by Shadow Monarchs; dramatically raises Forbidden & Dark affinity odds.',
    shortDescAr: '×3.2 فرصة قرعة المحرمات والظلام · -55% ارتداد المحرمات · +24% ضرر الظلام والمحرمات',
    shortDescEn: '3.2x Dark/Forbidden Roll Odds · -55% Forbidden Drain · +24% Forbidden DMG',
    color: '#A855F7',
    glowColor: '#D8B4FE',
    maxSoulMult: 1.24,
    passiveSoulRegenBonus: 0.018,
    inCombatSoulRegen: 0.014,
    soulOnKill: 0.08,
    forbiddenBacklashMult: 0.45,
    freezeRecoverySpeedMult: 1.4,
    forbiddenLotteryBoost: 3.2,
    boostedElements: ['darkness', 'space', 'time'],
    manaCostMult: 0.9,
    cooldownMult: 0.93,
    allDamageMult: 1.08,
    forbiddenDamageMult: 1.24,
  },
  soul_devourer: {
    id: 'soul_devourer',
    rarity: 'cursed',
    weight: 35,
    nameAr: 'الروح الملتهمة للكيانات',
    nameEn: 'Soul Devourer',
    loreOriginAr: 'من مانهوات الصيادين والأشباح: تقتات على أرواح الوحوش المهزومة لتشحن شريط روحك أثناء القتال.',
    loreOriginEn: 'Predatory spirit that harvests soul sparks from slain enemies and bosses in combat.',
    shortDescAr: 'تمتص +0.16 روح عند قتل كل عدو · -35% زمن تجمد الروح · +15% ضرر محرم',
    shortDescEn: 'Harvests +0.16 Soul per kill · +50% Freeze Recovery · +15% Forbidden DMG',
    color: '#F43F5E',
    glowColor: '#FDA4AF',
    maxSoulMult: 1.15,
    passiveSoulRegenBonus: 0.012,
    inCombatSoulRegen: 0.01,
    soulOnKill: 0.16,
    forbiddenBacklashMult: 0.6,
    freezeRecoverySpeedMult: 1.5,
    forbiddenLotteryBoost: 2.1,
    boostedElements: ['darkness', 'fire', 'metal'],
    manaCostMult: 0.92,
    cooldownMult: 0.94,
    allDamageMult: 1.12,
    forbiddenDamageMult: 1.18,
  },
  soul_astral_void: {
    id: 'soul_astral_void',
    rarity: 'cursed',
    weight: 30,
    nameAr: 'روح الفراغ والزمن النجمي',
    nameEn: 'Astral Void-Chrono Soul',
    loreOriginAr: 'روح هائمة بين الأبعاد؛ تسرّع الإلقاء وتجذب عناصر الفضاء والزمن في قرعة القدر.',
    loreOriginEn: 'Trans-dimensional astral soul accelerating cooldowns and attracting Space & Time affinities.',
    shortDescAr: '-16% تبريد جميع المهارات · تجذب الفضاء والزمن بالقرعة · +65% سرعة فك التجمد',
    shortDescEn: '-16% Cooldowns · Boosts Space & Time Lottery Odds · +65% Freeze Recovery',
    color: '#6366F1',
    glowColor: '#A5B4FC',
    maxSoulMult: 1.28,
    passiveSoulRegenBonus: 0.022,
    inCombatSoulRegen: 0.015,
    soulOnKill: 0.06,
    forbiddenBacklashMult: 0.52,
    freezeRecoverySpeedMult: 1.65,
    forbiddenLotteryBoost: 2.4,
    boostedElements: ['space', 'time', 'lightning'],
    manaCostMult: 0.85,
    cooldownMult: 0.84,
    allDamageMult: 1.1,
    forbiddenDamageMult: 1.2,
  },
  soul_eternal_frost: {
    id: 'soul_eternal_frost',
    rarity: 'mythic',
    weight: 18,
    nameAr: 'روح الصقيع الأبدي المتبلورة',
    nameEn: 'Eternal Frost Soul',
    loreOriginAr: 'قلب روحي متجمد لا ينكسر؛ صامد ضد صدمات الإرهاق الروحي ويفك تجمد الروح بسرعة مضاعفة.',
    loreOriginEn: 'Crystalline frost-forged spirit with +38% Max Soul and rapid mental freeze immunity resistance.',
    shortDescAr: '+38% سعة الروح · تقلل زمن تجمد الروح للنصف · +20% ضرر الجليد والماء والزمن',
    shortDescEn: '+38% Max Soul · Halves Freeze Recovery Time · +20% Frost/Time Synergy',
    color: '#38BDF8',
    glowColor: '#BAE6FD',
    maxSoulMult: 1.38,
    passiveSoulRegenBonus: 0.03,
    inCombatSoulRegen: 0.02,
    soulOnKill: 0.08,
    forbiddenBacklashMult: 0.48,
    freezeRecoverySpeedMult: 2.0,
    forbiddenLotteryBoost: 1.9,
    boostedElements: ['ice', 'water', 'time'],
    manaCostMult: 0.86,
    cooldownMult: 0.9,
    allDamageMult: 1.12,
    forbiddenDamageMult: 1.18,
  },
  soul_phoenix_rebirth: {
    id: 'soul_phoenix_rebirth',
    rarity: 'mythic',
    weight: 14,
    nameAr: 'روح العنقاء المتجددة من الرماد',
    nameEn: 'Phoenix Rebirth Soul',
    loreOriginAr: 'أسطورة الولادة من الرماد؛ حتى لو انهارت الروح فإنها تتجدد أسرع بأضعاف وتنهض بقوة مضاعفة.',
    loreOriginEn: 'Immortal phoenix flame within the soul sea; cuts Soul freeze duration by 70% and amplifies Fire/Light.',
    shortDescAr: 'تقلّص تجمد الروح بنسبة 70% · +32% سعة روح · +25% تجدد وضرر النار والنور',
    shortDescEn: '-70% Soul Freeze Time · +32% Max Soul · +25% Fire & Light Potency',
    color: '#FB7185',
    glowColor: '#FDE047',
    maxSoulMult: 1.32,
    passiveSoulRegenBonus: 0.045,
    inCombatSoulRegen: 0.03,
    soulOnKill: 0.1,
    forbiddenBacklashMult: 0.4,
    freezeRecoverySpeedMult: 3.4,
    forbiddenLotteryBoost: 2.3,
    boostedElements: ['fire', 'light', 'wood'],
    manaCostMult: 0.84,
    cooldownMult: 0.9,
    allDamageMult: 1.14,
    forbiddenDamageMult: 1.22,
  },
  soul_endless_regen: {
    id: 'soul_endless_regen',
    rarity: 'mythic',
    weight: 10,
    nameAr: 'الروح المتجددة اللانهائية (الأبدية)',
    nameEn: 'Endless Rapid-Regen Soul',
    loreOriginAr: 'روح نادرة أسطورية لا ينضب نبعها مهما استُنزفت بالمحرمات، تتدفق باستمرار داخل وخارج المعركة.',
    loreOriginEn: 'Mythic bottomless spirit spring regenerating continuously even while unleashing Forbidden arts.',
    shortDescAr: 'تجدد روح فائق ومستمر (+0.32/ث) حتى أثناء المحرمات · محصنة ضد التجمد الطويل (-80% تكلفة روح)',
    shortDescEn: 'Rapid Endless Soul Regen (+0.32/s) even casting Forbidden · -80% Soul Drain · Freeze Immune',
    color: '#10B981',
    glowColor: '#6EE7B7',
    maxSoulMult: 1.35,
    passiveSoulRegenBonus: 0.35,
    inCombatSoulRegen: 0.28,
    soulOnKill: 0.2,
    forbiddenBacklashMult: 0.2,
    freezeRecoverySpeedMult: 12.0,
    forbiddenLotteryBoost: 2.6,
    boostedElements: ['wood', 'water', 'time', 'light'],
    manaCostMult: 0.82,
    cooldownMult: 0.88,
    allDamageMult: 1.14,
    forbiddenDamageMult: 1.25,
    immuneToSoulFreeze: true,
  },
  soul_dao_sovereign: {
    id: 'soul_dao_sovereign',
    rarity: 'mythic',
    weight: 5,
    nameAr: 'روح الداو والفوضى المطلقة (الذروة)',
    nameEn: 'Dao Chaos Sovereign Soul',
    loreOriginAr: 'أعلى مرتبة روحية عبر الأساطير (Dao / Chaos Sovereign)؛ متصلة بقوانين الكون والمحرمات العليا.',
    loreOriginEn: 'Apex transcendent Dao soul attuned to cosmic laws, Forbidden resonance, and supreme capacity.',
    shortDescAr: '+55% سعة الروح · ×4 فرصة قرعة المحرمات · -75% ارتداد وتجمد · +20% ضرر شامل',
    shortDescEn: '+55% Max Soul · 4x Forbidden Roll Odds · -75% Drain & Freeze · +20% All DMG',
    color: '#FDE047',
    glowColor: '#F59E0B',
    maxSoulMult: 1.55,
    passiveSoulRegenBonus: 0.14,
    inCombatSoulRegen: 0.09,
    soulOnKill: 0.25,
    forbiddenBacklashMult: 0.25,
    freezeRecoverySpeedMult: 4.5,
    forbiddenLotteryBoost: 4.0,
    boostedElements: ['light', 'darkness', 'space', 'time', 'wood', 'metal'],
    manaCostMult: 0.8,
    cooldownMult: 0.85,
    allDamageMult: 1.2,
    forbiddenDamageMult: 1.32,
  },
};

export const SOUL_ARCHETYPE_LIST: SoulArchetypeDef[] = Object.values(SOUL_ARCHETYPES);

export function getSoulArchetype(id?: SoulArchetypeId): SoulArchetypeDef {
  if (id && id in SOUL_ARCHETYPES) {
    return SOUL_ARCHETYPES[id];
  }
  return SOUL_ARCHETYPES.soul_mortal;
}

/**
 * Pure Random Weighted Lottery for Innate Birth Soul Type.
 * Luck (LCK) gently shifts probabilities slightly away from flawed toward refined/mythic souls
 * without ever guaranteeing a pick or letting the user manually choose.
 */
export function rollRandomSoulArchetype(lck = 1, seed?: number): SoulArchetypeDef {
  const safeLck = Math.max(1, lck || 1);
  const lckFactor = Math.min(1.8, (safeLck - 1) * 0.045);

  const weighted = SOUL_ARCHETYPE_LIST.map((def) => {
    let w = def.weight;
    if (def.rarity === 'flawed') {
      w = Math.max(25, w * (1 - lckFactor * 0.22));
    } else if (def.rarity === 'refined' || def.rarity === 'cursed') {
      w = w * (1 + lckFactor * 0.35);
    } else if (def.rarity === 'mythic') {
      w = w * (1 + lckFactor * 0.65);
    }
    return { def, w };
  });

  const total = weighted.reduce((acc, item) => acc + item.w, 0);
  const rnd =
    typeof seed === 'number'
      ? Math.abs(Math.sin(seed * 78.233 + 0.13) * 43758.5453) % 1
      : Math.random();
  let cursor = rnd * total;

  for (const item of weighted) {
    cursor -= item.w;
    if (cursor <= 0) return item.def;
  }
  return SOUL_ARCHETYPES.soul_mortal;
}

export interface SoulFreezeRecoveryProfile {
  effectiveDurationMs: number;
  speedMultiplier: number;
  canBypassLockout: boolean;
  recoveryPct: number;
  remainingMs: number;
  isFrozen: boolean;
}

export function computeSoulRecoverySpeedMultiplier(
  soulArchetypeId?: SoulArchetypeId,
  unlockedMentalSkills: MentalSkillId[] = []
): { speedMultiplier: number; canBypassLockout: boolean; effectiveDurationMs: number } {
  const soul = getSoulArchetype(soulArchetypeId);
  let mult = soul.freezeRecoverySpeedMult || 1.0;

  if (unlockedMentalSkills.includes('soul_breathing_suturing')) mult += 0.45;
  if (unlockedMentalSkills.includes('soul_vessel_tempering')) mult += 1.0;
  if (unlockedMentalSkills.includes('soul_phoenix_revival')) mult += 2.5;
  if (unlockedMentalSkills.includes('soul_active_recovery')) mult += 32.0; // ~45 mins instead of 27h + active use

  const canBypassLockout =
    Boolean(soul.immuneToSoulFreeze) || unlockedMentalSkills.includes('soul_active_recovery');
  const clampedMult = Math.max(0.7, mult);
  const effectiveDurationMs = Math.max(
    60_000,
    Math.round(SOUL_FREEZE_BASE_MS / clampedMult)
  );

  return {
    speedMultiplier: Number(clampedMult.toFixed(2)),
    canBypassLockout,
    effectiveDurationMs,
  };
}

export function evaluateSoulFreezeStatus(input: {
  soulFreezeUntil?: number | null;
  soulFrozenAt?: number | null;
  soulFreezeDurationMs?: number;
  soulArchetypeId?: SoulArchetypeId;
  unlockedMentalSkills?: MentalSkillId[];
  now?: number;
}): SoulFreezeRecoveryProfile {
  const now = input.now ?? Date.now();
  const { speedMultiplier, canBypassLockout, effectiveDurationMs } =
    computeSoulRecoverySpeedMultiplier(input.soulArchetypeId, input.unlockedMentalSkills);

  if (!input.soulFreezeUntil || input.soulFreezeUntil <= now) {
    return {
      effectiveDurationMs,
      speedMultiplier,
      canBypassLockout,
      recoveryPct: 100,
      remainingMs: 0,
      isFrozen: false,
    };
  }

  const totalDur = Math.max(60_000, input.soulFreezeDurationMs || effectiveDurationMs);
  const remainingMs = Math.max(0, input.soulFreezeUntil - now);
  const elapsedMs = Math.max(0, totalDur - remainingMs);
  const recoveryPct = Math.min(99.9, Math.max(0, Number(((elapsedMs / totalDur) * 100).toFixed(1))));

  return {
    effectiveDurationMs: totalDur,
    speedMultiplier,
    canBypassLockout,
    recoveryPct,
    remainingMs,
    isFrozen: !canBypassLockout && remainingMs > 0,
  };
}

export function formatFreezeCountdown(ms: number, lang: 'ar' | 'en' = 'ar'): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (lang === 'en') {
    return `${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
  }
  return `${pad(hrs)}س ${pad(mins)}د ${pad(secs)}ث`;
}

export function getForbiddenElementsBoostedBySoul(id?: SoulArchetypeId): ForbiddenElementId[] {
  const def = getSoulArchetype(id);
  return def.boostedElements.filter(
    (e): e is ForbiddenElementId =>
      e === 'light' || e === 'darkness' || e === 'space' || e === 'time' || e === 'wood' || e === 'metal'
  );
}
