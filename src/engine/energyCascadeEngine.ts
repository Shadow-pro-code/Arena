import type { AvatarStats, BodyPartId, FourBarSnapshot, MentalSkillId, SoulArchetypeId } from '../types/game';
import { getSoulArchetype } from '../data/soulCatalog';

/**
 * STRICT COSMIC RATIO CONSTANTS (الميزان الكوني)
 * 1 Mana  = 10 Stamina
 * 1 Blood = 10 Mana   = 100 Stamina
 * 1 Soul  = 10,000 Blood = 100,000 Mana = 1,000,000 Stamina
 */
export const COSMIC_RATIO = {
  STAMINA_PER_MANA: 10,
  MANA_PER_BLOOD: 10,
  STAMINA_PER_BLOOD: 100,
  BLOOD_PER_SOUL: 10000,
  MANA_PER_SOUL: 100000,
  STAMINA_PER_SOUL: 1000000,
} as const;

export const PARALYSIS_DURATION_SEC = 3.0;
export const SOUL_PASSIVE_REGEN_PER_SEC = 0.015; // Realistic baseline out-of-combat Soul recovery

export interface FourBarCapacityInput {
  stats: AvatarStats;
  bodyLevels?: Partial<Record<BodyPartId, number>>;
  unlockedMentalSkills?: MentalSkillId[];
  mentalSkillLevels?: Partial<Record<MentalSkillId, number>>;
  soulArchetypeId?: SoulArchetypeId;
  manaBreathingActive?: boolean;
  inCombat?: boolean;
  armorHpBonus?: number;
  bonusMana?: number;
  staminaRegenMult?: number;
  manaRegenMult?: number;
}

/**
 * Computes Uncapped 4 Dynamic Bars purely from the 8 Base Attributes (starting at 1, NO hardcoded caps)
 * + Martial Body Mastery + Mental Skills.
 */
export function computeFourBarCapacity(input: FourBarCapacityInput): FourBarSnapshot {
  const st = input.stats;
  const vit = Math.max(1, st.vit || 1);
  const def = Math.max(1, st.def || 1);
  const agi = Math.max(1, st.agi || 1);
  const dex = Math.max(1, st.dex || 1);
  const intStat = Math.max(1, st.int || 1);
  const spr = Math.max(1, st.spr || 1);

  const body = input.bodyLevels || {};
  const bonesLv = body.bones_skeleton || 0;
  const chestLv = body.chest_lungs || 0;
  const heartLv = body.heart_arteries || 0;
  const skinLv = body.skin_touch || 0;

  const mental = input.unlockedMentalSkills || [];
  const mentalLvs = input.mentalSkillLevels || {};
  const hasManaSensing = mental.includes('mana_sensing');
  const manaSensingLv = mentalLvs.mana_sensing || 1;
  const breathingMult = input.manaBreathingActive && hasManaSensing
    ? 10 * (1 + (manaSensingLv - 1) * 0.15)
    : 1;

  // 1. Blood / HP (الدم): scales dynamically with VIT & DEF + Bones mastery
  const maxBlood = Math.round(
    110 + vit * 22 + def * 8 + bonesLv * 18 + skinLv * 8 + (input.armorHpBonus || 0)
  );
  // Base passive regen: +0.1 / sec (very slow; boosted slightly only by Vitality/Blood mastery)
  const bloodRegenPerSec = Number((0.1 + (mental.includes('blood_control') ? 0.15 : 0)).toFixed(2));

  // 2. Stamina (التحمل): scales dynamically with AGI, VIT, DEX + Chest/Lungs mastery
  const maxStamina = Math.round(
    80 + agi * 12 + vit * 10 + dex * 8 + chestLv * 14
  );
  // Base regen: +10 / sec, scales further with SPR & Heart/Arteries mastery
  const staminaRegenPerSec = Number(
    ((10 + spr * 0.75 + heartLv * 1.4 + chestLv * 0.8) * (input.staminaRegenMult || 1)).toFixed(2)
  );

  const soulDef = getSoulArchetype(input.soulArchetypeId);

  // 3. Mana / Aether (المانا): scales dynamically with INT & SPR
  const maxMana = Math.round(
    60 + intStat * 14 + spr * 16 + (input.bonusMana || 0)
  );
  // Base regen: +1 / sec, scales with SPR & Mana Breathing (10x)
  const baseManaRegen = (1 + spr * 0.35 + intStat * 0.12) * (input.manaRegenMult || 1);
  const manaRegenPerSec = Number((baseManaRegen * breathingMult).toFixed(2));

  // 4. Soul (الروح): capacity scales strictly with SPR & INT, specialized by Birth Soul Archetype
  const rawBaseSoul = 2 + spr * 1.2 + intStat * 0.6;
  const maxSoul = Math.max(3, Math.round(rawBaseSoul * soulDef.maxSoulMult));

  let skillPassiveSoulBonus = 0;
  let skillCombatSoulBonus = 0;
  if (mental.includes('soul_breathing_suturing')) {
    skillPassiveSoulBonus += 0.025;
    skillCombatSoulBonus += 0.008;
  }
  if (mental.includes('soul_vessel_tempering')) {
    skillPassiveSoulBonus += 0.02;
    skillCombatSoulBonus += 0.01;
  }
  if (mental.includes('soul_phoenix_revival')) {
    skillPassiveSoulBonus += 0.04;
    skillCombatSoulBonus += 0.022;
  }
  if (mental.includes('soul_active_recovery')) {
    skillPassiveSoulBonus += 0.08;
    skillCombatSoulBonus += 0.055;
  }

  const soulRegenPerSec = input.inCombat
    ? Number((soulDef.inCombatSoulRegen + skillCombatSoulBonus).toFixed(4))
    : Number((SOUL_PASSIVE_REGEN_PER_SEC + soulDef.passiveSoulRegenBonus + skillPassiveSoulBonus).toFixed(4));

  return {
    blood: maxBlood,
    maxBlood,
    bloodRegenPerSec,
    stamina: maxStamina,
    maxStamina,
    staminaRegenPerSec,
    mana: maxMana,
    maxMana,
    manaRegenPerSec,
    soul: maxSoul,
    maxSoul,
    soulRegenPerSec,
  };
}

export type CascadeResourceKind = 'stamina' | 'mana' | 'blood' | 'soul';

export interface CascadeSpendRequest {
  kind: CascadeResourceKind;
  amount: number;
  hasVitalityRoot: boolean;
  inSafeCity: boolean;
  state: {
    blood: number;
    stamina: number;
    mana: number;
    soul: number;
  };
}

export interface CascadeSpendOutcome {
  paid: boolean;
  staminaSpent: number;
  manaSpent: number;
  bloodSpent: number;
  soulSpent: number;
  triggeredParalysis: boolean;
  paralysisSeconds: number;
  drainedBloodAsFuel: boolean;
  lethalSacrifice: boolean;
  soulExhausted: boolean;
  nextState: {
    blood: number;
    stamina: number;
    mana: number;
    soul: number;
  };
}

/**
 * Cascade Drain Evaluator (قانون الاستنزاف التعاقبي)
 * - Physical actions consume Stamina first.
 * - If Stamina hits 0:
 *   - WITHOUT Vitality Root -> triggers 3.0s Total Paralysis (شلل تام).
 *   - WITH Vitality Root -> overflow converts to Mana (1 Mana pays 10 Stamina).
 * - If Mana hits 0 -> overflow automatically drains Blood directly (1 Blood pays 10 Mana / 100 Stamina)
 *   with NO safety stop outside Safe Cities (inside Safe Cities, leaves 1 Blood so players don't die testing).
 */
export function spendResourceWithCascade(req: CascadeSpendRequest): CascadeSpendOutcome {
  const next = { ...req.state };
  const amount = Math.max(0, req.amount);
  let staminaSpent = 0;
  let manaSpent = 0;
  let bloodSpent = 0;
  let soulSpent = 0;
  let triggeredParalysis = false;
  let drainedBloodAsFuel = false;

  if (amount <= 0) {
    return {
      paid: true,
      staminaSpent: 0,
      manaSpent: 0,
      bloodSpent: 0,
      soulSpent: 0,
      triggeredParalysis: false,
      paralysisSeconds: 0,
      drainedBloodAsFuel: false,
      lethalSacrifice: false,
      soulExhausted: false,
      nextState: next,
    };
  }

  let paid = true;

  if (req.kind === 'stamina') {
    if (next.stamina <= 0.01 && !req.hasVitalityRoot) {
      next.stamina = 0;
      paid = false;
      triggeredParalysis = true;
    } else if (next.stamina >= amount) {
      next.stamina -= amount;
      staminaSpent = amount;
      if (next.stamina <= 0.01 && !req.hasVitalityRoot) {
        next.stamina = 0;
        triggeredParalysis = true;
      }
    } else {
      // Stamina is insufficient or reaches 0
      const overflowStamina = amount - Math.max(0, next.stamina);
      staminaSpent = Math.max(0, next.stamina);
      next.stamina = 0;

      if (!req.hasVitalityRoot) {
        // Had > 0 Stamina: allow the finishing move to fire, then impose 3.0s Total Paralysis at 0 Stamina
        triggeredParalysis = true;
      } else {
        // Vitality Root Cascade: Stamina overflow -> Mana (1 Mana = 10 Stamina)
        const manaNeeded = overflowStamina / COSMIC_RATIO.STAMINA_PER_MANA;
        if (next.mana >= manaNeeded) {
          next.mana -= manaNeeded;
          manaSpent = manaNeeded;
        } else {
          const overflowMana = manaNeeded - Math.max(0, next.mana);
          manaSpent = Math.max(0, next.mana);
          next.mana = 0;

          // Mana hits 0 -> Overflow drains Blood directly (1 Blood = 10 Mana)
          const bloodNeeded = overflowMana / COSMIC_RATIO.MANA_PER_BLOOD;
          if (bloodNeeded > 0) {
            drainedBloodAsFuel = true;
            const floor = req.inSafeCity ? 1 : 0;
            const actualBlood = Math.min(Math.max(0, next.blood - floor), bloodNeeded);
            next.blood = Math.max(floor, next.blood - bloodNeeded);
            bloodSpent = actualBlood;
          }
        }
      }
    }
  } else if (req.kind === 'mana') {
    if (next.mana >= amount) {
      next.mana -= amount;
      manaSpent = amount;
    } else {
      const overflowMana = amount - Math.max(0, next.mana);
      manaSpent = Math.max(0, next.mana);
      next.mana = 0;

      // Mana -> Blood direct drain (1 Blood = 10 Mana)
      const bloodNeeded = overflowMana / COSMIC_RATIO.MANA_PER_BLOOD;
      if (bloodNeeded > 0) {
        drainedBloodAsFuel = true;
        const floor = req.inSafeCity ? 1 : 0;
        const actualBlood = Math.min(Math.max(0, next.blood - floor), bloodNeeded);
        next.blood = Math.max(floor, next.blood - bloodNeeded);
        bloodSpent = actualBlood;
      }
    }
  } else if (req.kind === 'blood') {
    drainedBloodAsFuel = true;
    const floor = req.inSafeCity ? 1 : 0;
    const actualBlood = Math.min(Math.max(0, next.blood - floor), amount);
    next.blood = Math.max(floor, next.blood - amount);
    bloodSpent = actualBlood;
  } else if (req.kind === 'soul') {
    if (next.soul >= amount) {
      next.soul = Number(Math.max(0, next.soul - amount).toFixed(4));
      soulSpent = amount;
    } else {
      const missingSoul = amount - Math.max(0, next.soul);
      soulSpent = Math.max(0, next.soul);
      next.soul = 0;
      // Non-lethal Soul Exhaustion recoil: moderate Blood strain floored safely at 1 HP (NEVER deletes account or instakills)
      if (missingSoul > 0.05) {
        drainedBloodAsFuel = true;
        const bloodDebt = Math.max(4, Math.round(missingSoul * 28));
        const safeFloor = Math.max(1, Math.min(next.blood, 1));
        const actualBlood = Math.min(Math.max(0, next.blood - safeFloor), bloodDebt);
        next.blood = Math.max(safeFloor, next.blood - bloodDebt);
        bloodSpent = actualBlood;
      }
    }
  }

  return {
    paid,
    staminaSpent,
    manaSpent,
    bloodSpent,
    soulSpent,
    triggeredParalysis,
    paralysisSeconds: triggeredParalysis ? PARALYSIS_DURATION_SEC : 0,
    drainedBloodAsFuel,
    lethalSacrifice: next.blood <= 0.01 && !req.inSafeCity,
    soulExhausted: req.kind === 'soul' && next.soul <= 0.0001,
    nextState: next,
  };
}

export type ForbiddenConversionMode =
  | 'blood_to_mana'
  | 'blood_to_stamina'
  | 'mana_to_stamina'
  | 'soul_to_full_restore';

/**
 * Forbidden Conversion (التحويل المحرم) — Manual high-risk Cosmic Ratio converter.
 */
export function executeForbiddenConversion(
  mode: ForbiddenConversionMode,
  state: { blood: number; maxBlood: number; stamina: number; maxStamina: number; mana: number; maxMana: number; soul: number },
  inSafeCity: boolean
): {
  success: boolean;
  nextState: typeof state;
  summaryAr: string;
  summaryEn: string;
} {
  const next = { ...state };
  const floor = inSafeCity ? 1 : 0;

  if (mode === 'blood_to_mana') {
    const spend = Math.max(5, Math.min(Math.round(next.maxBlood * 0.14), Math.max(0, next.blood - floor)));
    if (spend <= 0) {
      return { success: false, nextState: next, summaryAr: 'دم غير كافٍ للتحويل!', summaryEn: 'Insufficient Blood to convert!' };
    }
    const gainedMana = spend * COSMIC_RATIO.MANA_PER_BLOOD;
    next.blood = Math.max(floor, next.blood - spend);
    next.mana = Math.min(next.maxMana, next.mana + gainedMana);
    return {
      success: true,
      nextState: next,
      summaryAr: `التحويل المحرم: -${Math.round(spend)} دم ⇄ +${Math.round(gainedMana)} مانا`,
      summaryEn: `Forbidden Conversion: -${Math.round(spend)} Blood ⇄ +${Math.round(gainedMana)} Mana`,
    };
  }

  if (mode === 'blood_to_stamina') {
    const spend = Math.max(3, Math.min(Math.round(next.maxBlood * 0.08), Math.max(0, next.blood - floor)));
    if (spend <= 0) {
      return { success: false, nextState: next, summaryAr: 'دم غير كافٍ للتحويل!', summaryEn: 'Insufficient Blood to convert!' };
    }
    const gainedStam = spend * COSMIC_RATIO.STAMINA_PER_BLOOD;
    next.blood = Math.max(floor, next.blood - spend);
    next.stamina = Math.min(next.maxStamina, next.stamina + gainedStam);
    return {
      success: true,
      nextState: next,
      summaryAr: `التحويل المحرم: -${Math.round(spend)} دم ⇄ +${Math.round(gainedStam)} تحمل`,
      summaryEn: `Forbidden Conversion: -${Math.round(spend)} Blood ⇄ +${Math.round(gainedStam)} Stamina`,
    };
  }

  if (mode === 'mana_to_stamina') {
    const spend = Math.min(next.mana, Math.max(8, Math.round(next.maxMana * 0.2)));
    if (spend < 2) {
      return { success: false, nextState: next, summaryAr: 'مانا غير كافية!', summaryEn: 'Insufficient Mana!' };
    }
    const gainedStam = spend * COSMIC_RATIO.STAMINA_PER_MANA;
    next.mana -= spend;
    next.stamina = Math.min(next.maxStamina, next.stamina + gainedStam);
    return {
      success: true,
      nextState: next,
      summaryAr: `تحويل كوني: -${Math.round(spend)} مانا ⇄ +${Math.round(gainedStam)} تحمل`,
      summaryEn: `Cosmic Exchange: -${Math.round(spend)} Mana ⇄ +${Math.round(gainedStam)} Stamina`,
    };
  }

  // soul_to_full_restore
  if (next.soul < 1) {
    return { success: false, nextState: next, summaryAr: 'تحتاج 1 نقطة روح على الأقل!', summaryEn: 'Requires at least 1 Soul point!' };
  }
  next.soul -= 1;
  next.blood = next.maxBlood;
  next.mana = next.maxMana;
  next.stamina = next.maxStamina;
  return {
    success: true,
    nextState: next,
    summaryAr: 'التحويل الأعلى: -1 روح ⇄ استعادة كاملة للدم والمانا والتحمل!',
    summaryEn: 'Supreme Conversion: -1 Soul ⇄ Full Blood, Mana & Stamina Restored!',
  };
}
