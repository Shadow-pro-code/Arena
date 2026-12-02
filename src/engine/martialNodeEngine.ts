import type {
  AvatarStats,
  BodyPartId,
  KineticModifierId,
  MartialComboSlot,
  MentalSkillId,
  WeaponId,
} from '../types/game';

export interface BodyPartDef {
  id: BodyPartId;
  index: number;
  nameAr: string;
  nameEn: string;
  perkAr: string;
  perkEn: string;
  baseDamageMult: number;
  baseStaminaCost: number;
  baseStartupSec: number;
  baseActiveSec: number;
  baseRecoverySec: number;
  baseReach: number;
  sensoryRole?: 'eyes' | 'ears' | 'nose' | 'tongue' | 'skin';
}

export const BODY_PARTS_LIST: BodyPartDef[] = [
  { id: 'head_neck', index: 1, nameAr: 'الرأس والرقبة', nameEn: 'Head & Neck', perkAr: 'نطحة قاطعة للارتكاز + مقاومة الدوار', perkEn: 'Poise-breaking headbutt + stagger resistance', baseDamageMult: 1.05, baseStaminaCost: 11, baseStartupSec: 0.14, baseActiveSec: 0.14, baseRecoverySec: 0.22, baseReach: 1.9 },
  { id: 'eyes', index: 2, nameAr: 'العيون', nameEn: 'Eyes', perkAr: 'توسيع مجال الرصد وكشف النقاط الضعيفة', perkEn: 'Extends lock-on range & weakpoint detection', baseDamageMult: 0.65, baseStaminaCost: 8, baseStartupSec: 0.08, baseActiveSec: 0.18, baseRecoverySec: 0.14, baseReach: 8.5, sensoryRole: 'eyes' },
  { id: 'ears', index: 3, nameAr: 'الأذنان', nameEn: 'Ears', perkAr: 'تحذير التهديد الخلفي وتنبيه الكمائن', perkEn: 'Rear-threat & ambush directional alert', baseDamageMult: 0.6, baseStaminaCost: 8, baseStartupSec: 0.08, baseActiveSec: 0.18, baseRecoverySec: 0.14, baseReach: 7.0, sensoryRole: 'ears' },
  { id: 'right_hand', index: 4, nameAr: 'اليد اليمنى', nameEn: 'Right Hand', perkAr: 'ضربة السلاح الأساسية أو القفاز القاطع', perkEn: 'Primary weapon hand / precision palm strike', baseDamageMult: 1.15, baseStaminaCost: 10, baseStartupSec: 0.11, baseActiveSec: 0.15, baseRecoverySec: 0.18, baseReach: 2.8 },
  { id: 'left_hand', index: 5, nameAr: 'اليد اليسرى', nameEn: 'Left Hand', perkAr: 'ضربة ثانوية سريعة / كف صدّ ومباغتة', perkEn: 'Off-hand quick parry jab & stagger check', baseDamageMult: 0.95, baseStaminaCost: 9, baseStartupSec: 0.09, baseActiveSec: 0.14, baseRecoverySec: 0.16, baseReach: 2.5 },
  { id: 'right_foot', index: 6, nameAr: 'القدم اليمنى', nameEn: 'Right Foot', perkAr: 'ركلة دفع قوية توسع المسافة أو تكسر الدفاع', perkEn: 'High-knockback thrust kick & guard break', baseDamageMult: 1.22, baseStaminaCost: 14, baseStartupSec: 0.15, baseActiveSec: 0.16, baseRecoverySec: 0.24, baseReach: 2.7 },
  { id: 'left_foot', index: 7, nameAr: 'القدم اليسرى', nameEn: 'Left Foot', perkAr: 'ركلة كاسحة سريعة ومناورة للخلف/الأطراف', perkEn: 'Rapid sweep kick & agile pivot footwork', baseDamageMult: 1.08, baseStaminaCost: 12, baseStartupSec: 0.12, baseActiveSec: 0.15, baseRecoverySec: 0.2, baseReach: 2.6 },
  { id: 'torso_spine', index: 8, nameAr: 'الجذع والعمود الفقري', nameEn: 'Torso & Spine', perkAr: 'اندفاع كتف ثقيل وتقوية الدوران 360°', perkEn: 'Heavy shoulder barge & 360° torque anchor', baseDamageMult: 1.3, baseStaminaCost: 16, baseStartupSec: 0.16, baseActiveSec: 0.18, baseRecoverySec: 0.26, baseReach: 2.3 },
  { id: 'chest_lungs', index: 9, nameAr: 'الصدر والرئتان', nameEn: 'Chest & Lungs', perkAr: 'زفير ضاغط يرفع أقصى التحمل وزخم الصدمة', perkEn: 'Boosts Max Stamina & forceful chest shockwave', baseDamageMult: 1.12, baseStaminaCost: 12, baseStartupSec: 0.13, baseActiveSec: 0.18, baseRecoverySec: 0.22, baseReach: 3.0 },
  { id: 'heart_arteries', index: 10, nameAr: 'القلب والشرايين', nameEn: 'Heart & Arteries', perkAr: 'ضخ أدرينالين يسرّع تعافي التحمل والاندفاع', perkEn: 'Surges adrenaline & Stamina recovery speed', baseDamageMult: 1.18, baseStaminaCost: 14, baseStartupSec: 0.1, baseActiveSec: 0.16, baseRecoverySec: 0.18, baseReach: 2.6 },
  { id: 'muscles_tendons', index: 11, nameAr: 'العضلات والأوتار', nameEn: 'Muscles & Tendons', perkAr: 'شد مرن يزيد قوة الضربات الثقيلة والوثب', perkEn: 'Tensile burst raising heavy damage & lunge', baseDamageMult: 1.35, baseStaminaCost: 17, baseStartupSec: 0.16, baseActiveSec: 0.17, baseRecoverySec: 0.24, baseReach: 2.8 },
  { id: 'bones_skeleton', index: 12, nameAr: 'العظام والهيكل', nameEn: 'Bones & Skeleton', perkAr: 'يقلل ضرر الكسور ويرفع سعة الدم الأساسية', perkEn: 'Hardens frame against impact & boosts Max Blood', baseDamageMult: 1.28, baseStaminaCost: 15, baseStartupSec: 0.17, baseActiveSec: 0.18, baseRecoverySec: 0.26, baseReach: 2.4 },
  { id: 'skin_touch', index: 13, nameAr: 'الجلد واللمس', nameEn: 'Skin & Touch', perkAr: 'حساسية قتالية للتفادي اللحظي Just-Frame', perkEn: 'Tactile aura sharpening Just-Frame parry/dodge', baseDamageMult: 0.9, baseStaminaCost: 9, baseStartupSec: 0.08, baseActiveSec: 0.2, baseRecoverySec: 0.16, baseReach: 2.5, sensoryRole: 'skin' },
  { id: 'nose_smell', index: 14, nameAr: 'الأنف والشم', nameEn: 'Nose & Smell', perkAr: 'تتبع آثار الدماء والموارد والوحوش الجريحة', perkEn: 'Tracks wounded blood trails & hidden loot nodes', baseDamageMult: 0.72, baseStaminaCost: 8, baseStartupSec: 0.09, baseActiveSec: 0.2, baseRecoverySec: 0.15, baseReach: 7.5, sensoryRole: 'nose' },
  { id: 'tongue_taste', index: 15, nameAr: 'اللسان والتذوق', nameEn: 'Tongue & Taste', perkAr: 'تحليل السموم ومضاعفة فاعلية الجرعات', perkEn: 'Identifies toxins & amplifies potion clarity', baseDamageMult: 0.7, baseStaminaCost: 7, baseStartupSec: 0.08, baseActiveSec: 0.18, baseRecoverySec: 0.14, baseReach: 4.5, sensoryRole: 'tongue' },
];

export const BODY_PARTS_MAP: Record<BodyPartId, BodyPartDef> = BODY_PARTS_LIST.reduce(
  (acc, part) => {
    acc[part.id] = part;
    return acc;
  },
  {} as Record<BodyPartId, BodyPartDef>
);

export interface KineticModifierDef {
  id: KineticModifierId;
  index: number;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  staminaMult: number;
  damageMult: number;
  speedMult: number;
  reachMult: number;
  dashImpulse: number; // + forward, - backward
  sideImpulse: number; // + right, - left
  liftY: number;
  guardBreak: boolean;
  spin360: boolean;
  frameCancel: boolean;
  fluidCombo: boolean;
  senseIdentify: boolean;
}

export const KINETIC_MODIFIERS_LIST: KineticModifierDef[] = [
  { id: 'forward_pierce', index: 1, nameAr: 'للأمام / اختراق', nameEn: 'Forward / Pierce', descAr: 'اندفاع للأمام يخترق الخطوط الأمامية.', descEn: 'Forward thrust penetrating enemy frontlines.', staminaMult: 1.08, damageMult: 1.15, speedMult: 1.05, reachMult: 1.15, dashImpulse: 7.5, sideImpulse: 0, liftY: 0, guardBreak: false, spin360: false, frameCancel: false, fluidCombo: false, senseIdentify: false },
  { id: 'backward_retreat', index: 2, nameAr: 'للخلف / انسحاب', nameEn: 'Backward / Retreat', descAr: 'تراجع تكتيكي سريع مع ضربة تغطية.', descEn: 'Tactical backstep slash creating safe spacing.', staminaMult: 1.05, damageMult: 0.95, speedMult: 1.12, reachMult: 1.0, dashImpulse: -7.0, sideImpulse: 0, liftY: 0.8, guardBreak: false, spin360: false, frameCancel: false, fluidCombo: false, senseIdentify: false },
  { id: 'right_flank', index: 3, nameAr: 'لليمين / التفاف', nameEn: 'Right / Flank', descAr: 'انحراف لليمين لكشف ثغرات الدرع.', descEn: 'Rightward flank step around target guard.', staminaMult: 1.06, damageMult: 1.08, speedMult: 1.08, reachMult: 1.05, dashImpulse: 2.5, sideImpulse: 6.2, liftY: 0, guardBreak: false, spin360: false, frameCancel: false, fluidCombo: false, senseIdentify: false },
  { id: 'left_flank', index: 4, nameAr: 'لليسار / التفاف', nameEn: 'Left / Flank', descAr: 'انحراف لليسار لمباغتة الخصم.', descEn: 'Leftward flank step bypassing blocks.', staminaMult: 1.06, damageMult: 1.08, speedMult: 1.08, reachMult: 1.05, dashImpulse: 2.5, sideImpulse: -6.2, liftY: 0, guardBreak: false, spin360: false, frameCancel: false, fluidCombo: false, senseIdentify: false },
  { id: 'up_lift', index: 5, nameAr: 'للأعلى / رفع', nameEn: 'Up / Lift', descAr: 'ضربة صاعدة ترفع المقاتل والعدو بالهواء.', descEn: 'Rising uppercut/vault launching into the air.', staminaMult: 1.14, damageMult: 1.18, speedMult: 1.0, reachMult: 1.08, dashImpulse: 2.0, sideImpulse: 0, liftY: 5.4, guardBreak: false, spin360: false, frameCancel: false, fluidCombo: false, senseIdentify: false },
  { id: 'down_slasher', index: 6, nameAr: 'للأسفل / سحق', nameEn: 'Down / Slasher', descAr: 'هوى قاطع يكسر الدفاع ويهز الأرض.', descEn: 'Overhead slam crushing guard & trembling ground.', staminaMult: 1.18, damageMult: 1.28, speedMult: 0.94, reachMult: 1.1, dashImpulse: 2.2, sideImpulse: 0, liftY: -2.5, guardBreak: true, spin360: false, frameCancel: false, fluidCombo: false, senseIdentify: false },
  { id: 'spin_360', index: 7, nameAr: 'دوران 360°', nameEn: 'Full 360° Spin', descAr: 'دوران كامل يصيب كل الأعداء المحيطين.', descEn: '360-degree radial sweep striking all surrounding foes.', staminaMult: 1.22, damageMult: 1.22, speedMult: 1.02, reachMult: 1.25, dashImpulse: 1.5, sideImpulse: 0, liftY: 0, guardBreak: false, spin360: true, frameCancel: false, fluidCombo: false, senseIdentify: false },
  { id: 'flash_speed', index: 8, nameAr: 'سرعة خاطفة', nameEn: 'Flash Speed', descAr: 'يقلص إطارات البداية (Startup) ويضاعف وتيرة الضربة.', descEn: 'Cuts startup frames dramatically for blitz strikes.', staminaMult: 1.12, damageMult: 0.98, speedMult: 1.48, reachMult: 1.02, dashImpulse: 4.5, sideImpulse: 0, liftY: 0, guardBreak: false, spin360: false, frameCancel: false, fluidCombo: false, senseIdentify: false },
  { id: 'heavy_mass', index: 9, nameAr: 'كتلة ثقيلة', nameEn: 'Heavy Mass', descAr: 'وزن هائل يضاعف الضرر وكسر الدرع.', descEn: 'High-mass impact smashing guards & staggering bosses.', staminaMult: 1.32, damageMult: 1.45, speedMult: 0.82, reachMult: 1.08, dashImpulse: 2.0, sideImpulse: 0, liftY: 0, guardBreak: true, spin360: false, frameCancel: false, fluidCombo: false, senseIdentify: false },
  { id: 'max_extension', index: 10, nameAr: 'أقصى امتداد', nameEn: 'Max Extension', descAr: 'يمد ذراع/مدى الضربة 1.45x لالتقاط الخصوم الأبعد.', descEn: 'Extends limb & weapon hitbox reach by 1.45x.', staminaMult: 1.12, damageMult: 1.1, speedMult: 0.98, reachMult: 1.45, dashImpulse: 3.0, sideImpulse: 0, liftY: 0, guardBreak: false, spin360: false, frameCancel: false, fluidCombo: false, senseIdentify: false },
  { id: 'frame_cancel', index: 11, nameAr: 'إلغاء الإطارات', nameEn: 'Frame Cancel', descAr: 'يقطع حركة القتال الحالية فوراً بتكلفة +35% تحمل إضافية ومخزن 150ms.', descEn: 'Interrupts active/recovery frames immediately (+35% Stamina, 150ms buffer).', staminaMult: 1.35, damageMult: 1.06, speedMult: 1.25, reachMult: 1.0, dashImpulse: 2.5, sideImpulse: 0, liftY: 0, guardBreak: false, spin360: false, frameCancel: true, fluidCombo: false, senseIdentify: false },
  { id: 'fluid_combo', index: 12, nameAr: 'سلسلة متصلة', nameEn: 'Fluid Combo', descAr: 'يربط الطرف الحالي بالضربة التالية بزمن تعافٍ شبه صفري (0ms).', descEn: 'Chains limbs seamlessly with near-zero recovery gap.', staminaMult: 1.05, damageMult: 1.12, speedMult: 1.2, reachMult: 1.05, dashImpulse: 2.0, sideImpulse: 0, liftY: 0, guardBreak: false, spin360: false, frameCancel: false, fluidCombo: true, senseIdentify: false },
  { id: 'sense_identify', index: 13, nameAr: 'استشعار وتمييز', nameEn: 'Sense / Identify', descAr: 'يفحص الضعف والدم والموارد في المحيط القريب.', descEn: 'Triggers sensory scan of nearby enemies, trails & loot.', staminaMult: 0.9, damageMult: 0.85, speedMult: 1.15, reachMult: 1.3, dashImpulse: 0, sideImpulse: 0, liftY: 0, guardBreak: false, spin360: false, frameCancel: false, fluidCombo: false, senseIdentify: true },
];

export const KINETIC_MODIFIERS_MAP: Record<KineticModifierId, KineticModifierDef> = KINETIC_MODIFIERS_LIST.reduce(
  (acc, mod) => {
    acc[mod.id] = mod;
    return acc;
  },
  {} as Record<KineticModifierId, KineticModifierDef>
);

export interface CompiledMartialAction {
  slotId: string;
  titleAr: string;
  titleEn: string;
  bodyPart: BodyPartId;
  modifiers: KineticModifierId[];
  mentalSkillId?: MentalSkillId;
  startupSec: number;
  activeSec: number;
  recoverySec: number;
  totalSec: number;
  cooldownSec: number;
  staminaCost: number;
  manaCost: number;
  damageMult: number;
  reachMult: number;
  speedMult: number;
  dashImpulse: number;
  sideImpulse: number;
  liftY: number;
  guardBreak: boolean;
  spin360: boolean;
  canFrameCancel: boolean;
  fluidCombo: boolean;
  senseIdentify: boolean;
}

/**
 * Compiles a custom or preset Martial Node ([Body Part 1..15] + [1..3 Modifiers 1..13] + [Optional Mental Skill])
 * into concrete combat frame timings, hitbox metrics, and Cosmic Stamina/Mana costs.
 */
export function compileMartialCombo(
  slot: MartialComboSlot,
  stats?: AvatarStats,
  bodyLevel = 1,
  thoughtAccelLevel = 0
): CompiledMartialAction {
  const part = BODY_PARTS_MAP[slot.bodyPart] || BODY_PARTS_LIST[3];
  const mods = (slot.modifiers || []).slice(0, 3).map((id) => KINETIC_MODIFIERS_MAP[id]).filter(Boolean);
  const effectiveMods = mods.length > 0 ? mods : [KINETIC_MODIFIERS_MAP.forward_pierce];

  let staminaMult = 1;
  let damageMult = part.baseDamageMult * (1 + Math.max(0, bodyLevel - 1) * 0.08);
  let speedMult = 1;
  let reachMult = 1;
  let dashImpulse = 0;
  let sideImpulse = 0;
  let liftY = 0;
  let guardBreak = false;
  let spin360 = false;
  let canFrameCancel = false;
  let fluidCombo = false;
  let senseIdentify = Boolean(part.sensoryRole);

  for (const m of effectiveMods) {
    staminaMult *= m.staminaMult;
    damageMult *= m.damageMult;
    speedMult *= m.speedMult;
    reachMult = Math.max(reachMult, m.reachMult);
    dashImpulse += m.dashImpulse;
    sideImpulse += m.sideImpulse;
    liftY += m.liftY;
    if (m.guardBreak) guardBreak = true;
    if (m.spin360) spin360 = true;
    if (m.frameCancel) canFrameCancel = true;
    if (m.fluidCombo) fluidCombo = true;
    if (m.senseIdentify) senseIdentify = true;
  }

  const dex = Math.max(1, stats?.dex || 1);
  const str = Math.max(1, stats?.str || 1);
  const dexRaw = dex * 0.02 + thoughtAccelLevel * 0.08;
  const dexSpeedBonus = 1 + (dexRaw <= 0.6 ? dexRaw : 0.6 + (dexRaw - 0.6) * 0.28);
  const totalSpeed = Math.max(0.6, speedMult * dexSpeedBonus);

  const startupSec = Number(Math.max(0.05, part.baseStartupSec / totalSpeed).toFixed(3));
  const activeSec = Number(Math.max(0.08, part.baseActiveSec / Math.sqrt(totalSpeed)).toFixed(3));
  const recoverySec = Number(
    Math.max(fluidCombo ? 0.03 : 0.08, (part.baseRecoverySec * (fluidCombo ? 0.25 : 1)) / totalSpeed).toFixed(3)
  );
  const totalSec = Number((startupSec + activeSec + recoverySec).toFixed(3));
  const cooldownSec = Number(Math.max(0.45, (1.1 + effectiveMods.length * 0.32) / (1 + thoughtAccelLevel * 0.12)).toFixed(2));

  const staminaCost = Math.round(part.baseStaminaCost * staminaMult * (1 + (effectiveMods.length - 1) * 0.15));
  const manaCost = slot.mentalSkillId ? 14 : 0;
  const strGain = (str - 1) * 0.025;
  const strBonus = 1 + (strGain <= 0.85 ? strGain : 0.85 + (strGain - 0.85) * 0.35);

  return {
    slotId: slot.id,
    titleAr: slot.nameAr,
    titleEn: slot.nameEn,
    bodyPart: part.id,
    modifiers: effectiveMods.map((m) => m.id),
    mentalSkillId: slot.mentalSkillId,
    startupSec,
    activeSec,
    recoverySec,
    totalSec,
    cooldownSec,
    staminaCost,
    manaCost,
    damageMult: Number((damageMult * strBonus).toFixed(2)),
    reachMult: Number((reachMult * (part.baseReach / 2.6)).toFixed(2)),
    speedMult: Number(totalSpeed.toFixed(2)),
    dashImpulse,
    sideImpulse,
    liftY,
    guardBreak,
    spin360,
    canFrameCancel,
    fluidCombo,
    senseIdentify,
  };
}

/**
 * Dual Skill Ceiling: Default casual presets automatically provided to every player
 * (plus weapon-matched flavor presets) so casual players jump right in without configuring nodes!
 */
export const DEFAULT_MARTIAL_COMBOS: MartialComboSlot[] = [
  {
    id: 'preset_piercing_dash',
    nameAr: 'اندفاع اليد الخاطف',
    nameEn: 'Flash Piercing Hand',
    bodyPart: 'right_hand',
    modifiers: ['forward_pierce', 'flash_speed'],
    isPreset: true,
  },
  {
    id: 'preset_cyclone_sweep',
    nameAr: 'إعصار 360° الكاسح',
    nameEn: '360° Cyclone Sweep',
    bodyPart: 'right_foot',
    modifiers: ['spin_360', 'max_extension', 'fluid_combo'],
    isPreset: true,
  },
  {
    id: 'preset_heavy_breaker',
    nameAr: 'ساحق الدفاع بالكتلة',
    nameEn: 'Heavy Mass Breaker',
    bodyPart: 'torso_spine',
    modifiers: ['down_slasher', 'heavy_mass', 'frame_cancel'],
    isPreset: true,
  },
  {
    id: 'preset_hawk_eye',
    nameAr: 'رصد الأفق والحواس',
    nameEn: 'Tactical Sensory Scan',
    bodyPart: 'eyes',
    modifiers: ['sense_identify', 'backward_retreat'],
    isPreset: true,
  },
];

export function getWeaponAutoMartialCombo(weaponId: WeaponId): MartialComboSlot {
  switch (weaponId) {
    case 'shadow_daggers':
      return {
        id: 'auto_dagger_flurry',
        nameAr: 'وميض الظل السريع',
        nameEn: 'Shadow Blitz Node',
        bodyPart: 'left_hand',
        modifiers: ['flash_speed', 'fluid_combo', 'left_flank'],
        isPreset: true,
      };
    case 'storm_hammer':
    case 'bastion_mace':
    case 'aegis_greatshield':
      return DEFAULT_MARTIAL_COMBOS[2];
    case 'dragon_spear':
      return {
        id: 'auto_spear_reach',
        nameAr: 'طعنة الامتداد الأقصى',
        nameEn: 'Max Extension Thrust',
        bodyPart: 'right_hand',
        modifiers: ['forward_pierce', 'max_extension'],
        isPreset: true,
      };
    default:
      return DEFAULT_MARTIAL_COMBOS[0];
  }
}
