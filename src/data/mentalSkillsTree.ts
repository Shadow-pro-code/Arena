import type { AvatarStats, MatrixElementId, MentalSkillId } from '../types/game';
import { MATRIX_ELEMENTS } from './elementsMatrix';

export interface MentalSkillDef {
  id: MentalSkillId;
  index: number;
  category: 'foundation' | 'tactical' | 'arcane_law' | 'soul_mastery' | 'elemental_control';
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  effectBadgeAr: string;
  effectBadgeEn: string;
  cannotDismantle?: boolean;
  requiresSkills?: MentalSkillId[];
  requiresElement?: MatrixElementId;
  minStats: Partial<AvatarStats>;
  costGold: number;
  costMarks: number;
  maxLevel: number;
  elementId?: MatrixElementId;
  color: string;
}

export const MENTAL_SKILLS_LIST: MentalSkillDef[] = [
  // 1-7: Core & Tactical Mental Foundations
  {
    id: 'vitality_root',
    index: 1,
    category: 'foundation',
    nameAr: 'جذر تعويض الحياة',
    nameEn: 'Vitality Root',
    descAr: 'عقدة الأساس المغلقة (لا تُفكّك). تربط التحمل بالمانا والدم عبر الميزان الكوني لتفادي الشلل التام (3 ثوانٍ) عند نفاد التحمل.',
    descEn: 'Locked root skill (cannot be dismantled). Enables the Cascade Drain bridge (Stamina -> Mana -> Blood) instead of 3s Total Paralysis.',
    effectBadgeAr: 'جسر الاستنزاف التعاقبي',
    effectBadgeEn: 'Cascade Drain Bridge',
    cannotDismantle: true,
    minStats: { vit: 1, spr: 1 },
    costGold: 60,
    costMarks: 0,
    maxLevel: 3,
    color: '#10B981',
  },
  {
    id: 'mana_sensing',
    index: 2,
    category: 'foundation',
    nameAr: 'استشعار المانا',
    nameEn: 'Mana Sensing',
    descAr: 'تفتح إدراك الطاقة وتُفعّل مهارة «تنفس المانا» التي تضاعف تجدد المانا 10 مرات أثناء القتال والتركيز.',
    descEn: 'Unlocks energy perception and its derived toggle Mana Breathing (10x Mana regen during combat/focus).',
    effectBadgeAr: 'تُفعّل تنفس المانا 10x',
    effectBadgeEn: 'Unlocks 10x Mana Breathing',
    requiresSkills: ['vitality_root'],
    minStats: { spr: 2, int: 2 },
    costGold: 140,
    costMarks: 1,
    maxLevel: 5,
    color: '#38BDF8',
  },
  {
    id: 'mana_manipulation',
    index: 3,
    category: 'foundation',
    nameAr: 'تلاعب بالمانا',
    nameEn: 'Mana Manipulation',
    descAr: 'تشكيل المانا الخام خارج الجسد إلى مقذوفات وحواجز أوسع مدى وأقل تكلفة.',
    descEn: 'Shapes raw mana outside the body into wider barriers and stronger projectiles.',
    effectBadgeAr: '+18% مدى وقوة المهارات',
    effectBadgeEn: '+18% Skill Power & Range',
    requiresSkills: ['mana_sensing'],
    minStats: { int: 3, spr: 2 },
    costGold: 210,
    costMarks: 2,
    maxLevel: 5,
    color: '#60A5FA',
  },
  {
    id: 'thought_acceleration',
    index: 4,
    category: 'tactical',
    nameAr: 'تسريع التفكير',
    nameEn: 'Thought Acceleration',
    descAr: 'تمديد زمني تكتيكي يقلل تبريد المهارات ويسرّع استجابة الحركات بالتناغم مع DEX و INT.',
    descEn: 'Tactical time-dilation reducing skill Cooldowns & speeding reaction frames with DEX & INT.',
    effectBadgeAr: 'تقليل التبريد وتسرّع الضرب',
    effectBadgeEn: 'Tactical CDR & Action Speed',
    requiresSkills: ['mana_sensing'],
    minStats: { int: 3, dex: 3 },
    costGold: 260,
    costMarks: 2,
    maxLevel: 5,
    color: '#E6B85C',
  },
  {
    id: 'forbidden_conversion',
    index: 5,
    category: 'tactical',
    nameAr: 'التحويل المحرم',
    nameEn: 'Forbidden Conversion',
    descAr: 'محوّل موارد يدوي عالي الخطورة يفرض التحويل بين التحمل والمانا والدم والروح بالميزان الكوني.',
    descEn: 'Manual high-risk converter allowing forced Cosmic Ratio exchange across Stamina, Mana, Blood, and Soul.',
    effectBadgeAr: 'تحويل قسري بالميزان الكوني',
    effectBadgeEn: 'Manual Cosmic Converter',
    requiresSkills: ['vitality_root', 'mana_manipulation'],
    minStats: { spr: 4, int: 3 },
    costGold: 320,
    costMarks: 3,
    maxLevel: 3,
    color: '#F43F5E',
  },
  {
    id: 'aura_mastery',
    index: 6,
    category: 'tactical',
    nameAr: 'مهارة الهالة',
    nameEn: 'Aura Mastery',
    descAr: 'تغلف السلاح والقفاز بهالة عنصرية حية تضيف ضرراً عنصرياً وذيلاً ضوئياً ثلاثي الأبعاد على النصل.',
    descEn: 'Coats equipped weapon/blades with elemental mana, adding bonus elemental damage & 3D glowing weapon trails.',
    effectBadgeAr: 'طلاء النصل بالهالة ثلاثية الأبعاد',
    effectBadgeEn: '3D Glowing Weapon Aura',
    requiresSkills: ['mana_manipulation'],
    minStats: { dex: 3, spr: 3 },
    costGold: 300,
    costMarks: 3,
    maxLevel: 5,
    color: '#F59E0B',
  },
  {
    id: 'eye_of_truth',
    index: 7,
    category: 'tactical',
    nameAr: 'عين الحقيقة',
    nameEn: 'Eye of Truth',
    descAr: 'تكشف الأشرطة الـ 4 للعدو (الدم/التحمل/المانا/الروح) وسمته العنصرية وتبطل التخفي والأوهام.',
    descEn: 'Reveals enemy 4 bars (Blood/Stamina/Mana/Soul), innate elemental affinity, and cancels stealth/illusions.',
    effectBadgeAr: 'كشف أشرطة وعنصر العدو',
    effectBadgeEn: 'Reveal 4 Bars & Affinity',
    requiresSkills: ['mana_sensing'],
    minStats: { int: 4, lck: 2 },
    costGold: 280,
    costMarks: 3,
    maxLevel: 3,
    color: '#2DD4BF',
  },

  // 8-12: High Arcane Laws
  {
    id: 'order_law',
    index: 8,
    category: 'arcane_law',
    nameAr: 'النظام',
    nameEn: 'Order',
    descAr: 'تتطلب عنصر الضوء؛ تفرض توازن الساحة وتطهّر الحالات السلبية وتُرسّخ الدفاع.',
    descEn: 'Requires Light resonance; imposes field regulation, purges debuffs, and stabilizes stats.',
    effectBadgeAr: 'تطهير الحالات + تنظيم القوة',
    effectBadgeEn: 'Purge & Stat Regulation',
    requiresSkills: ['thought_acceleration', 'elem_light'],
    requiresElement: 'light',
    minStats: { spr: 6, int: 6 },
    costGold: 520,
    costMarks: 6,
    maxLevel: 3,
    color: '#FDE047',
  },
  {
    id: 'chaos_entropy',
    index: 9,
    category: 'arcane_law',
    nameAr: 'الفوضى',
    nameEn: 'Chaos',
    descAr: 'تتطلب عنصر الظلام؛ توجه طاقة الفناء التدميرية لمضاعفة الضرر الحرج والانفجار.',
    descEn: 'Requires Darkness resonance; channels destructive entropy for massive damage multipliers.',
    effectBadgeAr: '+35% مضاعف دمار الفوضى',
    effectBadgeEn: '+35% Chaos Damage Mult',
    requiresSkills: ['forbidden_conversion', 'elem_darkness'],
    requiresElement: 'darkness',
    minStats: { int: 6, str: 5 },
    costGold: 540,
    costMarks: 6,
    maxLevel: 3,
    color: '#A855F7',
  },
  {
    id: 'blood_control',
    index: 10,
    category: 'arcane_law',
    nameAr: 'الدم',
    nameEn: 'Blood',
    descAr: 'تتطلب الظلام + الماء؛ تحكّم بسائل الحياة وامتصاص الدم من كل ضربة قاضية.',
    descEn: 'Requires Darkness + Water; liquid life manipulation & potent life-steal siphon.',
    effectBadgeAr: 'امتصاص الدم + تجدد إضافي',
    effectBadgeEn: 'Life-Steal Siphon',
    requiresSkills: ['elem_darkness', 'elem_water'],
    minStats: { vit: 5, spr: 5 },
    costGold: 480,
    costMarks: 5,
    maxLevel: 3,
    color: '#EF4444',
  },
  {
    id: 'gravity_bend',
    index: 11,
    category: 'arcane_law',
    nameAr: 'الجاذبية',
    nameEn: 'Gravity',
    descAr: 'تتطلب الفضاء/الفراغ؛ تثني الوزن وتجذب الأعداء وتسحقهم في المجال ثلاثي الأبعاد.',
    descEn: 'Requires Space/Void; bends weight, pulls & crushes enemies inside 3D spatial wells.',
    effectBadgeAr: 'جذب وسحق في الفضاء 3D',
    effectBadgeEn: '3D Pull & Weight Crush',
    requiresSkills: ['mana_manipulation', 'elem_space'],
    requiresElement: 'space',
    minStats: { int: 6, str: 4 },
    costGold: 510,
    costMarks: 6,
    maxLevel: 3,
    color: '#6366F1',
  },
  {
    id: 'psychic_assault',
    index: 12,
    category: 'arcane_law',
    nameAr: 'الطاقة العقلية',
    nameEn: 'Psychic',
    descAr: 'تتطلب الزمن + الفضاء؛ هجوم ذهني مباشر يمزق مانا الخصوم ويقطع إلقاء مهاراتهم.',
    descEn: 'Requires Time + Space; direct mental assault shredding enemy Mana & interrupting casts.',
    effectBadgeAr: 'تمزيق المانا وقطع الإلقاء',
    effectBadgeEn: 'Mana Shred & Interrupt',
    requiresSkills: ['elem_time', 'elem_space'],
    minStats: { int: 7, spr: 6 },
    costGold: 560,
    costMarks: 7,
    maxLevel: 3,
    color: '#EC4899',
  },

  // 13-18: Spiritual & Soul Recovery Mastery Skills (مهارات استعادة الروح وكسر التجمد)
  {
    id: 'soul_breathing_suturing',
    index: 13,
    category: 'soul_mastery',
    nameAr: 'خياطة الروح وتنفس الأثير',
    nameEn: 'Soul Suturing Breathing',
    descAr: 'تربط تنفسك ببحر الروح لتسريع تعافي تجمد الروح +45% وتزيد التجدد التلقائي خارج وداخل القتال.',
    descEn: 'Weaves Mana breathing into your Soul vessel: +45% faster Soul Freeze recovery & steady Soul regeneration.',
    effectBadgeAr: '+45% فك التجمد · +0.025 روح/ث',
    effectBadgeEn: '+45% Freeze Recovery · +0.025 Soul/s',
    requiresSkills: ['mana_sensing'],
    minStats: { spr: 4, int: 3 },
    costGold: 280,
    costMarks: 3,
    maxLevel: 5,
    color: '#A855F7',
  },
  {
    id: 'soul_vessel_tempering',
    index: 14,
    category: 'soul_mastery',
    nameAr: 'صقل وعاء الروح المقاوم',
    nameEn: 'Soul Vessel Tempering',
    descAr: 'يقوّي جدران الروح ضد استنزاف المحرمات (-35% تكلفة روح للمحرمات) ويسرّع فك تجمد الروح +100%.',
    descEn: 'Tempers the Spirit Sea: -35% Forbidden Soul drain and +100% Soul Freeze recovery speed.',
    effectBadgeAr: '-35% استنزاف المحرمات · +100% تعافٍ',
    effectBadgeEn: '-35% Forbidden Drain · +100% Recovery',
    requiresSkills: ['soul_breathing_suturing'],
    minStats: { spr: 6, vit: 5 },
    costGold: 420,
    costMarks: 5,
    maxLevel: 4,
    color: '#C084FC',
  },
  {
    id: 'soul_siphon_harvest',
    index: 15,
    category: 'soul_mastery',
    nameAr: 'حصاد شظايا الأرواح',
    nameEn: 'Soul Shard Harvest',
    descAr: 'يمتص +0.18 نقطة روح نقية عند القضاء على كل عدو و+0.50 عند هزيمة الزعماء.',
    descEn: 'Absorbs +0.18 Soul per defeated enemy (+0.50 per Boss) directly into your Soul bar.',
    effectBadgeAr: '+0.18 روح/قتل · +0.50 زعيم',
    effectBadgeEn: '+0.18 Soul/Kill · +0.50 Boss',
    requiresSkills: ['soul_breathing_suturing'],
    minStats: { spr: 6, int: 5 },
    costGold: 460,
    costMarks: 5,
    maxLevel: 3,
    color: '#F43F5E',
  },
  {
    id: 'soul_phoenix_revival',
    index: 16,
    category: 'soul_mastery',
    nameAr: 'انبعاث العنقاء الروحي',
    nameEn: 'Phoenix Soul Revival',
    descAr: 'لهب روحي متقد يضاعف سرعة فك تجمد الروح (+250%) ويمنح تجدداً قتالياً مستمراً.',
    descEn: 'Ignites immortal phoenix essence inside the Soul: +250% Freeze Recovery & combat Soul regen.',
    effectBadgeAr: '+250% فك التجمد · تجدد قتالي',
    effectBadgeEn: '+250% Freeze Recovery · Combat Regen',
    requiresSkills: ['soul_vessel_tempering'],
    minStats: { spr: 9, int: 7 },
    costGold: 680,
    costMarks: 8,
    maxLevel: 3,
    color: '#FB7185',
  },
  {
    id: 'soul_immortal_anchor',
    index: 17,
    category: 'soul_mastery',
    nameAr: 'مرساة الروح الخالدة',
    nameEn: 'Immortal Soul Anchor',
    descAr: 'تحمي روحك عند الحافة: إذا هبطت الروح إلى 0 في القتال تنقذك مرة واحدة وتعيد 28% من روحك فوراً.',
    descEn: 'Emergency Spirit Anchor: prevents Soul collapse once per expedition by snapping back to 28% Soul.',
    effectBadgeAr: 'إنقاذ تلقائي عند 0 روح',
    effectBadgeEn: 'Collapse Save at 0 Soul',
    requiresSkills: ['soul_phoenix_revival'],
    minStats: { spr: 11, vit: 8 },
    costGold: 860,
    costMarks: 10,
    maxLevel: 2,
    color: '#FDE047',
  },
  {
    id: 'soul_active_recovery',
    index: 18,
    category: 'soul_mastery',
    nameAr: 'استخدام الروح وقت الاستعادة',
    nameEn: 'Active Soul Recovery Mastery',
    descAr: 'الذروة الروحية: تلغي قفل الـ 27 ساعة تماماً! تمكّنك من القتال واستخدام الروح وهي تتعافى بسرعة مضاعفة (+32x).',
    descEn: 'Master Spirit Law: Bypasses the 27-hour Soul Freeze lockout completely! Fight & channel Soul while rapidly recovering (+32x).',
    effectBadgeAr: 'كسر تجمد 27س · استخدام أثناء الاستعادة',
    effectBadgeEn: 'Bypass 27h Freeze · Active Recovery',
    requiresSkills: ['soul_phoenix_revival', 'soul_siphon_harvest'],
    minStats: { spr: 13, int: 11 },
    costGold: 1280,
    costMarks: 14,
    maxLevel: 3,
    color: '#10B981',
  },
];

// 19-30: 12 Elemental Control Skills (التحكم الذهني بالعناصر الـ 12)
const ELEMENTAL_SKILL_ORDER: MatrixElementId[] = [
  'fire',
  'ice',
  'water',
  'lightning',
  'earth',
  'wind',
  'light',
  'darkness',
  'space',
  'time',
  'wood',
  'metal',
];

ELEMENTAL_SKILL_ORDER.forEach((elId, idx) => {
  const def = MATRIX_ELEMENTS[elId];
  const isForbidden = def.tier === 'forbidden';
  MENTAL_SKILLS_LIST.push({
    id: `elem_${elId}` as MentalSkillId,
    index: 19 + idx,
    category: 'elemental_control',
    nameAr: `التحكم بعنصر ${def.nameAr}`,
    nameEn: `${def.nameEn} Control`,
    descAr: isForbidden
      ? `إتقان العنصر المحرّم (${def.nameAr}) لتجنّب عقوبة قانون الموت وتفعيل رنينه الكامل.`
      : `إتقان التوجيه الذهني لعنصر ${def.nameAr} لرفع ضرره وتقليص استهلاكه بالهالة والمهارات.`,
    descEn: isForbidden
      ? `Mastery over Forbidden Element (${def.nameEn}) to authorize casting without Law of Death backlash.`
      : `Mental mastery over ${def.nameEn}, boosting elemental potency and aura infusion.`,
    effectBadgeAr: isForbidden ? 'تصريح العنصر المحرّم' : '+14% قوة عنصرية',
    effectBadgeEn: isForbidden ? 'Forbidden Authorization' : '+14% Elemental Mastery',
    requiresSkills: isForbidden ? ['forbidden_conversion'] : ['mana_sensing'],
    minStats: isForbidden ? { int: 5, spr: 5 } : { int: 2, spr: 2 },
    costGold: isForbidden ? 460 : 180,
    costMarks: isForbidden ? 5 : 2,
    maxLevel: 5,
    elementId: elId,
    color: def.color,
  });
});

export const MENTAL_SKILLS_MAP: Record<MentalSkillId, MentalSkillDef> = MENTAL_SKILLS_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MentalSkillId, MentalSkillDef>
);

export function canUnlockMentalSkill(
  skillId: MentalSkillId,
  unlocked: MentalSkillId[],
  stats: AvatarStats,
  gold: number,
  guildMarks: number
): { ok: boolean; reasonAr: string; reasonEn: string } {
  const def = MENTAL_SKILLS_MAP[skillId];
  if (!def) return { ok: false, reasonAr: 'مهارة غير موجودة', reasonEn: 'Skill not found' };
  if (unlocked.includes(skillId)) {
    return { ok: false, reasonAr: 'مفتوحة بالفعل', reasonEn: 'Already unlocked' };
  }
  if (def.requiresSkills) {
    const missing = def.requiresSkills.filter((req) => !unlocked.includes(req));
    if (missing.length > 0) {
      const namesAr = missing.map((m) => MENTAL_SKILLS_MAP[m]?.nameAr || m).join('، ');
      const namesEn = missing.map((m) => MENTAL_SKILLS_MAP[m]?.nameEn || m).join(', ');
      return {
        ok: false,
        reasonAr: `تتطلب: ${namesAr}`,
        reasonEn: `Requires: ${namesEn}`,
      };
    }
  }
  for (const [k, minV] of Object.entries(def.minStats) as [keyof AvatarStats, number][]) {
    if ((stats[k] || 1) < minV) {
      return {
        ok: false,
        reasonAr: `تتطلب ${k.toUpperCase()} ≥ ${minV}`,
        reasonEn: `Requires ${k.toUpperCase()} ≥ ${minV}`,
      };
    }
  }
  if (gold < def.costGold) {
    return { ok: false, reasonAr: `تحتاج ${def.costGold} ذهب`, reasonEn: `Need ${def.costGold} Gold` };
  }
  if (guildMarks < def.costMarks) {
    return { ok: false, reasonAr: `تحتاج ${def.costMarks} علامة نقابة`, reasonEn: `Need ${def.costMarks} Guild Marks` };
  }
  return { ok: true, reasonAr: '', reasonEn: '' };
}
