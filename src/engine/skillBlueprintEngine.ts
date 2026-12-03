import type {
  AvatarStats,
  BlueprintEffectTag,
  BlueprintNodeCategory,
  BlueprintSkillMeta,
  BodyPartId,
  CustomSkillDef,
  KineticModifierId,
  MatrixElementId,
  MentalSkillId,
  PlayerProfile,
  PowerDef,
  PowerId,
  SkillBlueprintGraph,
  SkillBlueprintNode,
  SkillElement,
  SkillMotionKind,
  WeaponRole,
} from '../types/game';
import { BODY_PARTS_LIST, BODY_PARTS_MAP, KINETIC_MODIFIERS_LIST, KINETIC_MODIFIERS_MAP } from './martialNodeEngine';
import { MENTAL_SKILLS_LIST, MENTAL_SKILLS_MAP } from '../data/mentalSkillsTree';
import { FORBIDDEN_ELEMENT_IDS, MATRIX_ELEMENTS, matrixToSkillElement } from '../data/elementsMatrix';
import { POWERS, resolvePowerDef } from '../data/gameCatalog';

export interface BlueprintCatalogEntry {
  nodeKey: string; // unique catalog key e.g. 'root:mana_manipulation', 'form:beam', 'kin:spin_360', 'stab:damage_mitigation'
  category: BlueprintNodeCategory;
  refId: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  color: string;
  starterUnlocked?: boolean;
  scrollCostGold?: number;
  scrollCostMarks?: number;
  elementTier?: 'base' | 'forbidden';
}

export const EXECUTION_FORMS: {
  id: SkillMotionKind;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  role: WeaponRole;
  baseRadius: number;
  baseDamageMult: number;
  baseManaCost: number;
  baseCooldown: number;
  starterUnlocked?: boolean;
  scrollGold: number;
  scrollMarks: number;
}[] = [
  {
    id: 'aoe_burst',
    titleAr: 'انفجار موجي حولي',
    titleEn: 'Radial AOE Burst',
    descAr: 'يطلق موجة طاقة دائرية تصيب جميع الأعداء في المحيط.',
    descEn: 'Emits a 360° shockwave damaging all nearby enemies.',
    role: 'magic',
    baseRadius: 5.5,
    baseDamageMult: 1.15,
    baseManaCost: 18,
    baseCooldown: 0.9,
    starterUnlocked: true,
    scrollGold: 0,
    scrollMarks: 0,
  },
  {
    id: 'dash_strike',
    titleAr: 'اندفاع قاطع خاطف',
    titleEn: 'Kinetic Dash Strike',
    descAr: 'ينطلق للأمام عبر الخطوط ويوجه ضربة مركّزة سريعة.',
    descEn: 'Surges forward across the arena delivering a piercing strike.',
    role: 'melee',
    baseRadius: 4.5,
    baseDamageMult: 1.22,
    baseManaCost: 15,
    baseCooldown: 0.78,
    starterUnlocked: true,
    scrollGold: 0,
    scrollMarks: 0,
  },
  {
    id: 'sanctuary_ward',
    titleAr: 'هالة ودرع توازن',
    titleEn: 'Sanctuary & Ward',
    descAr: 'يشكّل مجال حماية يدفع الأعداء ويستعيد جزءاً من الصمود.',
    descEn: 'Forms a protective sanctuary that repels foes and restores vitality.',
    role: 'support',
    baseRadius: 5.2,
    baseDamageMult: 0.85,
    baseManaCost: 22,
    baseCooldown: 1.0,
    scrollGold: 220,
    scrollMarks: 3,
  },
  {
    id: 'beam',
    titleAr: 'شعاع طاقة موجّه',
    titleEn: 'Focused Energy Beam',
    descAr: 'يقذف مقذوفات/أشعة مركّزة طويلة المدى نحو الهدف.',
    descEn: 'Projects concentrated long-range bolts toward locked targets.',
    role: 'magic',
    baseRadius: 10.5,
    baseDamageMult: 1.3,
    baseManaCost: 24,
    baseCooldown: 0.92,
    scrollGold: 280,
    scrollMarks: 4,
  },
  {
    id: 'sky_rain',
    titleAr: 'قصف السماء الهابط',
    titleEn: 'Celestial Sky Rain',
    descAr: 'يستدعي نيازك وصواعق من السماء تضرب منطقة واسعة.',
    descEn: 'Summons meteor/sky strikes raining across a wide zone.',
    role: 'magic',
    baseRadius: 8.2,
    baseDamageMult: 1.45,
    baseManaCost: 30,
    baseCooldown: 1.15,
    scrollGold: 360,
    scrollMarks: 6,
  },
];

export const BLUEPRINT_STABILIZERS: {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  mentalSkillReq?: MentalSkillId;
  damageReductionBonus: number;
  cooldownMult: number;
  starterUnlocked?: boolean;
  scrollGold: number;
  scrollMarks: number;
}[] = [
  {
    id: 'damage_mitigation',
    titleAr: 'مُخمد الارتداد وتقليل الضرر',
    titleEn: 'Impact Damper & Mitigation',
    descAr: 'يقيّد طاقة العناصر المتقدمة ويمنح درعاً يقلل الضرر العكسي ويمنع انهيار العقدة.',
    descEn: 'Dampens volatile reactions, stabilizing advanced elements & softening backlash.',
    damageReductionBonus: 0.16,
    cooldownMult: 0.94,
    starterUnlocked: true,
    scrollGold: 0,
    scrollMarks: 0,
  },
  {
    id: 'banish_seal',
    titleAr: 'ختم الحظر والتقييد',
    titleEn: 'Containment & Banish Seal',
    descAr: 'يحظر تسرب الطاقة غير المستقرة من العناصر المحرمة ويثبت شكل المهارة.',
    descEn: 'Seals volatile forbidden leaks and locks the blueprint geometry.',
    damageReductionBonus: 0.12,
    cooldownMult: 0.92,
    scrollGold: 240,
    scrollMarks: 4,
  },
  {
    id: 'order_law',
    titleAr: 'مُثبّت النظام الأعلى',
    titleEn: 'Supreme Order Stabilizer',
    descAr: 'يفرض قانون النظام التام، يرفع الضرر المستقر +22% ويطهر الحالات السلبية.',
    descEn: 'Enforces Supreme Order: +22% stabilized power & purges negative debuffs.',
    mentalSkillReq: 'order_law',
    damageReductionBonus: 0.22,
    cooldownMult: 0.88,
    scrollGold: 420,
    scrollMarks: 7,
  },
  {
    id: 'thought_acceleration',
    titleAr: 'مزامنة تسريع التفكير',
    titleEn: 'Chrono Thought Sync',
    descAr: 'يثبّت التفريعات الحركية السريعة ويخفض زمن التبريد 15%.',
    descEn: 'Synchronizes fast multi-branch kinetics and cuts cooldown by 15%.',
    mentalSkillReq: 'thought_acceleration',
    damageReductionBonus: 0.14,
    cooldownMult: 0.85,
    scrollGold: 300,
    scrollMarks: 5,
  },
];

export const BLUEPRINT_TRAITS: {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  siphonPct?: number;
  radiusMult?: number;
  cooldownMult?: number;
  damageMult?: number;
  starterUnlocked?: boolean;
  scrollGold: number;
  scrollMarks: number;
}[] = [
  {
    id: 'rune_expand',
    titleAr: 'لمسة التمدد الواسع',
    titleEn: 'Touch of Expansion',
    descAr: 'تزيد مدى المهارة +25% وتوسع دائرة التأثير.',
    descEn: 'Expands skill radius and reach by +25%.',
    radiusMult: 1.25,
    damageMult: 1.05,
    starterUnlocked: true,
    scrollGold: 0,
    scrollMarks: 0,
  },
  {
    id: 'rune_siphon',
    titleAr: 'لمسة امتصاص الحياة',
    titleEn: 'Touch of Life Siphon',
    descAr: 'تمتص 8% من الضرر كـ دم وتحمل عند إصابة الخصم.',
    descEn: 'Siphons 8% Blood & Stamina back on impact.',
    siphonPct: 0.08,
    damageMult: 1.04,
    scrollGold: 260,
    scrollMarks: 4,
  },
  {
    id: 'rune_haste',
    titleAr: 'لمسة التدفق السريع',
    titleEn: 'Touch of Chrono Haste',
    descAr: 'تقلل التبريد 20% وتكلفة المانا 12%.',
    descEn: 'Cuts cooldown by 20% and Mana cost by 12%.',
    cooldownMult: 0.8,
    damageMult: 1.0,
    scrollGold: 250,
    scrollMarks: 4,
  },
  {
    id: 'eye_of_truth',
    titleAr: 'لمسة عين الحقيقة',
    titleEn: 'Touch of Eye of Truth',
    descAr: 'تستهدف نقاط الضعف العنصرية وترفع الضرر الحرج +18%.',
    descEn: 'Targets elemental weakpoints for +18% precision damage.',
    damageMult: 1.18,
    scrollGold: 320,
    scrollMarks: 5,
  },
  {
    id: 'blood_control',
    titleAr: 'لمسة سيادة الدم',
    titleEn: 'Touch of Blood Dominion',
    descAr: 'تحقن المهارة بطاقة الدم لرفع الضرر +15% وسحب 6% حياة.',
    descEn: 'Infuses Blood Dominion for +15% power & 6% siphon.',
    siphonPct: 0.06,
    damageMult: 1.15,
    scrollGold: 380,
    scrollMarks: 6,
  },
  {
    id: 'gravity_bend',
    titleAr: 'لمسة ثني الجاذبية',
    titleEn: 'Touch of Gravity Crush',
    descAr: 'تسحب الأعداء لمركز الضربة وتزيد نصف القطر +15%.',
    descEn: 'Pulls nearby foes inward and expands radius +15%.',
    radiusMult: 1.15,
    damageMult: 1.12,
    scrollGold: 390,
    scrollMarks: 6,
  },
];

export const STARTER_UNLOCKED_BLUEPRINT_NODES: string[] = [
  // Core Mental & Elemental Roots
  'root:vitality_root',
  'root:mana_manipulation',
  'root:fire',
  'root:ice',
  'root:earth',
  'root:wind',
  // Core Body Roots
  'root:right_hand',
  'root:left_hand',
  'root:right_foot',
  // Starter Execution Forms
  'form:aoe_burst',
  'form:dash_strike',
  // Starter Kinetics
  'kinetic:forward_pierce',
  'kinetic:backward_retreat',
  'kinetic:flash_speed',
  'kinetic:spin_360',
  // Starter Trait & Stabilizer
  'trait:rune_expand',
  'stabilizer:damage_mitigation',
];

/**
 * Full unified node catalog (Roots, Forms, Kinetics, Traits, Stabilizers) used by both
 * the Blueprint Editor and the Store Node Scrolls tab.
 */
export function getAllBlueprintCatalogEntries(): BlueprintCatalogEntry[] {
  const list: BlueprintCatalogEntry[] = [];

  // Mental Roots (foundation + arcane laws)
  for (const ms of MENTAL_SKILLS_LIST) {
    if (ms.category === 'elemental_control') continue;
    list.push({
      nodeKey: `root:${ms.id}`,
      category: 'root',
      refId: ms.id,
      titleAr: `جذر: ${ms.nameAr}`,
      titleEn: `Root: ${ms.nameEn}`,
      descAr: ms.descAr,
      descEn: ms.descEn,
      color: ms.color,
      starterUnlocked: STARTER_UNLOCKED_BLUEPRINT_NODES.includes(`root:${ms.id}`),
      scrollCostGold: ms.costGold,
      scrollCostMarks: ms.costMarks,
    });
  }

  // Elemental Roots (12 Matrix Elements)
  for (const el of Object.values(MATRIX_ELEMENTS)) {
    const key = `root:${el.id}`;
    list.push({
      nodeKey: key,
      category: 'root',
      refId: el.id,
      titleAr: `عنصر: ${el.nameAr}`,
      titleEn: `Element: ${el.nameEn}`,
      descAr: el.shortLoreAr,
      descEn: el.shortLoreEn,
      color: el.color,
      starterUnlocked: STARTER_UNLOCKED_BLUEPRINT_NODES.includes(key),
      scrollCostGold: el.tier === 'forbidden' ? 480 : 180,
      scrollCostMarks: el.tier === 'forbidden' ? 8 : 2,
      elementTier: el.tier,
    });
  }

  // Body / Martial Roots (15 Parts)
  for (const part of BODY_PARTS_LIST) {
    const key = `root:${part.id}`;
    list.push({
      nodeKey: key,
      category: 'root',
      refId: part.id,
      titleAr: `جسد: ${part.nameAr}`,
      titleEn: `Body: ${part.nameEn}`,
      descAr: part.perkAr,
      descEn: part.perkEn,
      color: '#F59E0B',
      starterUnlocked: STARTER_UNLOCKED_BLUEPRINT_NODES.includes(key),
      scrollCostGold: 160 + part.index * 15,
      scrollCostMarks: part.index > 7 ? 3 : 1,
    });
  }

  // Execution Forms (5 Shapes)
  for (const form of EXECUTION_FORMS) {
    const key = `form:${form.id}`;
    list.push({
      nodeKey: key,
      category: 'form',
      refId: form.id,
      titleAr: `شكل: ${form.titleAr}`,
      titleEn: `Form: ${form.titleEn}`,
      descAr: form.descAr,
      descEn: form.descEn,
      color: '#38BDF8',
      starterUnlocked: form.starterUnlocked,
      scrollCostGold: form.scrollGold,
      scrollCostMarks: form.scrollMarks,
    });
  }

  // 13 Kinetic Modifiers
  for (const kin of KINETIC_MODIFIERS_LIST) {
    const key = `kinetic:${kin.id}`;
    list.push({
      nodeKey: key,
      category: 'kinetic',
      refId: kin.id,
      titleAr: `حركة: ${kin.nameAr}`,
      titleEn: `Kinetic: ${kin.nameEn}`,
      descAr: kin.descAr,
      descEn: kin.descEn,
      color: '#FBBF24',
      starterUnlocked: STARTER_UNLOCKED_BLUEPRINT_NODES.includes(key),
      scrollCostGold: 180 + kin.index * 20,
      scrollCostMarks: kin.index >= 9 ? 4 : 2,
    });
  }

  // Traits / Touches
  for (const tr of BLUEPRINT_TRAITS) {
    const key = `trait:${tr.id}`;
    list.push({
      nodeKey: key,
      category: 'trait',
      refId: tr.id,
      titleAr: tr.titleAr,
      titleEn: tr.titleEn,
      descAr: tr.descAr,
      descEn: tr.descEn,
      color: '#C084FC',
      starterUnlocked: tr.starterUnlocked,
      scrollCostGold: tr.scrollGold,
      scrollCostMarks: tr.scrollMarks,
    });
  }

  // Stabilizers / Mitigation
  for (const stab of BLUEPRINT_STABILIZERS) {
    const key = `stabilizer:${stab.id}`;
    list.push({
      nodeKey: key,
      category: 'stabilizer',
      refId: stab.id,
      titleAr: stab.titleAr,
      titleEn: stab.titleEn,
      descAr: stab.descAr,
      descEn: stab.descEn,
      color: '#10B981',
      starterUnlocked: stab.starterUnlocked,
      scrollCostGold: stab.scrollGold,
      scrollCostMarks: stab.scrollMarks,
    });
  }

  return list;
}

export interface CompiledSkillBlueprintResult {
  ok: boolean;
  errorAr?: string;
  errorEn?: string;
  warningAr?: string;
  warningEn?: string;
  nameAr: string;
  nameEn: string;
  damage: number;
  damageMult: number;
  radius: number;
  staminaCost: number;
  manaCost: number;
  cooldownSec: number;
  isUnstable: boolean;
  requiresStabilizer: boolean;
  hasStabilizer: boolean;
  role: WeaponRole;
  element: MatrixElementId;
  executionForm: SkillMotionKind;
  kineticModifiers: KineticModifierId[];
  mentalTraits: MentalSkillId[];
  bodyPart?: BodyPartId;
  stabilizerRef?: string;
  guardBreak: boolean;
  spin360: boolean;
  siphonPct: number;
  effectTag?: BlueprintEffectTag;
  secondaryElement?: MatrixElementId;
  connectedChainCount: number;
  descriptionAr: string;
  descriptionEn: string;
}

const PRESET_EFFECT_OVERRIDES: Partial<Record<PowerId, { effectTag: BlueprintEffectTag; secondaryElement?: MatrixElementId }>> = {
  thunder_strike: { effectTag: 'lightning_chain' },
  crystal_aegis: { effectTag: 'crystal_ward' },
  frost_vortex: { effectTag: 'vortex_freeze' },
  titan_overdrive: { effectTag: 'overdrive' },
  holy_sanctuary: { effectTag: 'holy_heal' },
  iron_fortress: { effectTag: 'fortress_shield' },
  mind_overclock: { effectTag: 'time_overclock' },
  chrono_stasis_field: { effectTag: 'vortex_freeze', secondaryElement: 'time' },
  phoenix_rebirth_flare: { effectTag: 'holy_heal', secondaryElement: 'fire' },
  astral_soul_resonance: { effectTag: 'crystal_ward', secondaryElement: 'light' },
  golden_seraph_judgment: { effectTag: 'multi_fusion', secondaryElement: 'light' },
  crimson_blood_ritual: { effectTag: 'multi_fusion', secondaryElement: 'darkness' },
  fusion_plasma_tempest: { effectTag: 'multi_fusion', secondaryElement: 'lightning' },
  fusion_eternal_glacier: { effectTag: 'multi_fusion', secondaryElement: 'light' },
  fusion_void_eclipse: { effectTag: 'multi_fusion', secondaryElement: 'fire' },
  fusion_dragon_bastion: { effectTag: 'multi_fusion', secondaryElement: 'earth' },
};

/**
 * Evaluates reachability from the Root node via Blueprint wires (`connectedTo`),
 * validates Advanced/Forbidden Element instability against Stabilizer nodes,
 * and compiles concrete runtime combat telemetry & stats.
 */
export function compileSkillBlueprint(
  graph: SkillBlueprintGraph,
  stats?: AvatarStats,
  maxAllowedNodes = 8
): CompiledSkillBlueprintResult {
  const rootNodes = graph.nodes.filter((n) => n.type === 'root');
  const rootNode = rootNodes[0];

  if (!rootNode) {
    return {
      ok: false,
      errorAr: 'المخطط يجب أن يبدأ بعقدة جذر (Root Node) واحدة على الأقل.',
      errorEn: 'Blueprint graph must contain at least one Root Node.',
      nameAr: graph.nameAr,
      nameEn: graph.nameEn,
      damage: 42,
      damageMult: 1,
      radius: 5.0,
      staminaCost: 12,
      manaCost: 18,
      cooldownSec: 0.9,
      isUnstable: false,
      requiresStabilizer: false,
      hasStabilizer: false,
      role: 'magic',
      element: graph.rootElement || 'fire',
      executionForm: graph.executionForm || 'aoe_burst',
      kineticModifiers: [],
      mentalTraits: [],
      guardBreak: false,
      spin360: false,
      siphonPct: 0,
      connectedChainCount: 0,
      descriptionAr: 'مخطط بدون جذر.',
      descriptionEn: 'Blueprint missing root.',
    };
  }

  if (graph.nodes.length > maxAllowedNodes) {
    return {
      ok: false,
      errorAr: `تجاوز المخطط سعة العقد الحالية (${graph.nodes.length}/${maxAllowedNodes}). افتح عقداً إضافية في الشبكة النجمية لرفع السعة!`,
      errorEn: `Graph exceeds current node capacity (${graph.nodes.length}/${maxAllowedNodes}). Unlock Constellation nodes to raise capacity!`,
      nameAr: graph.nameAr,
      nameEn: graph.nameEn,
      damage: 42,
      damageMult: 1,
      radius: 5.0,
      staminaCost: 12,
      manaCost: 18,
      cooldownSec: 0.9,
      isUnstable: false,
      requiresStabilizer: false,
      hasStabilizer: false,
      role: 'magic',
      element: graph.rootElement || 'fire',
      executionForm: graph.executionForm || 'aoe_burst',
      kineticModifiers: [],
      mentalTraits: [],
      guardBreak: false,
      spin360: false,
      siphonPct: 0,
      connectedChainCount: 0,
      descriptionAr: 'تجاوز حد العقد.',
      descriptionEn: 'Node cap exceeded.',
    };
  }

  // BFS from all Root nodes along `connectedTo` edges so real Unreal-Blueprint wiring matters!
  const visitedIds = new Set<string>(rootNodes.map((r) => r.id));
  const queue = [...rootNodes];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const targetId of cur.connectedTo || []) {
      if (!visitedIds.has(targetId)) {
        const targetNode = graph.nodes.find((n) => n.id === targetId);
        if (targetNode) {
          visitedIds.add(targetId);
          queue.push(targetNode);
        }
      }
    }
  }

  const activeNodes = graph.nodes.filter((n) => visitedIds.has(n.id));
  const formNode = activeNodes.find((n) => n.type === 'form');
  const kineticNodes = activeNodes.filter((n) => n.type === 'kinetic');
  const traitNodes = activeNodes.filter((n) => n.type === 'trait');
  const stabilizerNodes = activeNodes.filter((n) => n.type === 'stabilizer');

  const resolvedElement: MatrixElementId = (() => {
    const elemRoot = rootNodes.find((r) => r.refId in MATRIX_ELEMENTS);
    if (elemRoot) return elemRoot.refId as MatrixElementId;
    return graph.rootElement || 'fire';
  })();

  const resolvedForm: SkillMotionKind =
    (formNode?.refId as SkillMotionKind) || graph.executionForm || 'aoe_burst';
  const formDef = EXECUTION_FORMS.find((f) => f.id === resolvedForm) || EXECUTION_FORMS[0];

  const lckStat = Math.max(1, stats?.lck || 1);
  const isForbiddenElement = (FORBIDDEN_ELEMENT_IDS as string[]).includes(resolvedElement);
  const multipleRoots = rootNodes.length >= 2;
  const heavyMultiBranch = kineticNodes.length >= 2 || traitNodes.length >= 2;
  const lckSoftStabilize = lckStat >= 25 && !isForbiddenElement && !multipleRoots;
  const isUnstable = Boolean(isForbiddenElement || (multipleRoots && heavyMultiBranch) || (kineticNodes.length >= 3 && !lckSoftStabilize));
  const stabilizerNode = stabilizerNodes[0];
  const hasStabilizer =
    Boolean(stabilizerNode) ||
    traitNodes.some((t) => t.refId === 'order_law' || t.refId === 'thought_acceleration') ||
    lckSoftStabilize;

  if (isUnstable && !hasStabilizer) {
    return {
      ok: false,
      errorAr:
        'تفاعل غير مستقر! العناصر المتقدمة/المحرمة أو الدمج المتشعب يتطلب ربط عقدة تثبيت أو توازن أو تقليل ضرر (مثل: مُخمد الارتداد، ختم الحظر، أو النظام) بسلك نشط.',
      errorEn:
        'Unstable Reaction! Advanced/Forbidden elements or heavy multi-branch graphs require wiring a Stabilizer / Mitigation / Banish Seal node.',
      nameAr: graph.nameAr,
      nameEn: graph.nameEn,
      damage: 0,
      damageMult: 1,
      radius: formDef.baseRadius,
      staminaCost: 24,
      manaCost: 36,
      cooldownSec: 1.4,
      isUnstable: true,
      requiresStabilizer: true,
      hasStabilizer: false,
      role: formDef.role,
      element: resolvedElement,
      executionForm: resolvedForm,
      kineticModifiers: kineticNodes
        .map((k) => k.refId as KineticModifierId)
        .filter((id) => id in KINETIC_MODIFIERS_MAP),
      mentalTraits: traitNodes
        .map((t) => t.refId as MentalSkillId)
        .filter((id) => id in MENTAL_SKILLS_MAP),
      guardBreak: false,
      spin360: false,
      siphonPct: 0,
      connectedChainCount: activeNodes.length,
      descriptionAr: 'مخطط غير مستقر — اربط عقدة تثبيت.',
      descriptionEn: 'Unstable graph — wire a Stabilizer node.',
    };
  }

  let damageMult = formDef.baseDamageMult;
  let radius = formDef.baseRadius;
  let staminaCost = 10;
  let manaCost = formDef.baseManaCost;
  let cooldownSec = formDef.baseCooldown;
  let guardBreak = false;
  let spin360 = resolvedForm === 'aoe_burst';
  let siphonPct = 0;
  let bodyPart: BodyPartId | undefined;
  let role: WeaponRole = formDef.role;
  const secondElemRoot = rootNodes.find((r, idx) => idx > 0 && r.refId in MATRIX_ELEMENTS);
  const presetEffect = graph.sourcePowerId ? PRESET_EFFECT_OVERRIDES[graph.sourcePowerId] : undefined;
  const secondaryElement: MatrixElementId | undefined =
    presetEffect?.secondaryElement || (secondElemRoot ? (secondElemRoot.refId as MatrixElementId) : undefined);
  let effectTag: BlueprintEffectTag | undefined = presetEffect?.effectTag;
  if (!effectTag && secondaryElement) {
    effectTag = 'multi_fusion';
  }

  for (const r of rootNodes) {
    if (r.refId in BODY_PARTS_MAP) {
      const part = BODY_PARTS_MAP[r.refId as BodyPartId];
      bodyPart = part.id;
      damageMult *= part.baseDamageMult;
      staminaCost += part.baseStaminaCost;
      if (role === 'magic') role = 'melee';
    } else if (r.refId in MENTAL_SKILLS_MAP) {
      damageMult *= 1.18;
      manaCost += 8;
    } else if (r.refId in MATRIX_ELEMENTS) {
      const el = MATRIX_ELEMENTS[r.refId as MatrixElementId];
      damageMult *= el.tier === 'forbidden' ? 1.32 : 1.12;
      manaCost += el.tier === 'forbidden' ? 14 : 6;
    }
  }

  const kineticModifiers: KineticModifierId[] = [];
  for (const kin of kineticNodes) {
    const mod = KINETIC_MODIFIERS_MAP[kin.refId as KineticModifierId];
    if (!mod) continue;
    kineticModifiers.push(mod.id);
    damageMult *= mod.damageMult;
    staminaCost = Math.round(staminaCost * mod.staminaMult);
    radius = Number((radius * Math.max(1, mod.reachMult * 0.92)).toFixed(2));
    if (mod.guardBreak) guardBreak = true;
    if (mod.spin360) spin360 = true;
    if (mod.frameCancel) cooldownSec *= 0.88;
  }

  const mentalTraits: MentalSkillId[] = [];
  for (const tr of traitNodes) {
    const traitDef = BLUEPRINT_TRAITS.find((b) => b.id === tr.refId);
    if (traitDef) {
      if (traitDef.damageMult) damageMult *= traitDef.damageMult;
      if (traitDef.radiusMult) radius = Number((radius * traitDef.radiusMult).toFixed(2));
      if (traitDef.cooldownMult) cooldownSec *= traitDef.cooldownMult;
      if (traitDef.siphonPct) siphonPct += traitDef.siphonPct;
      manaCost += 5;
    }
    if (tr.refId in MENTAL_SKILLS_MAP) {
      mentalTraits.push(tr.refId as MentalSkillId);
    }
  }

  let stabilizerRef: string | undefined;
  if (stabilizerNode) {
    const stabDef = BLUEPRINT_STABILIZERS.find((s) => s.id === stabilizerNode.refId);
    stabilizerRef = stabilizerNode.refId;
    if (stabDef) {
      damageMult *= 1 + stabDef.damageReductionBonus * 0.8;
      cooldownSec *= stabDef.cooldownMult;
    }
  }

  const intStat = Math.max(1, stats?.int || 1);
  const strStat = Math.max(1, stats?.str || 1);
  const statFactor = 1 + (role === 'melee' ? strStat * 0.03 : intStat * 0.03);
  const finalDamage = Math.max(24, Math.round(46 * damageMult * statFactor));
  const finalCooldown = Number(Math.max(0.45, Math.min(4.5, cooldownSec)).toFixed(2));
  const finalManaCost = Math.max(10, Math.round(manaCost));

  const disconnectedCount = graph.nodes.length - activeNodes.length;

  return {
    ok: true,
    warningAr:
      disconnectedCount > 0
        ? `ملاحظة: توجد ${disconnectedCount} عقدة غير موصولة بسلك من الجذر ولن تدخل بالتصريف.`
        : undefined,
    warningEn:
      disconnectedCount > 0
        ? `Note: ${disconnectedCount} unconnected node(s) are excluded from compilation.`
        : undefined,
    nameAr: graph.nameAr.trim() || 'مهارة مخطط مخصصة',
    nameEn: graph.nameEn.trim() || 'Custom Blueprint Skill',
    damage: finalDamage,
    damageMult: Number(damageMult.toFixed(2)),
    radius: Number(Math.min(14.5, radius).toFixed(2)),
    staminaCost,
    manaCost: finalManaCost,
    cooldownSec: finalCooldown,
    isUnstable,
    requiresStabilizer: isUnstable,
    hasStabilizer,
    role,
    element: resolvedElement,
    executionForm: resolvedForm,
    kineticModifiers,
    mentalTraits,
    bodyPart,
    stabilizerRef,
    guardBreak,
    spin360,
    siphonPct: Number(siphonPct.toFixed(2)),
    effectTag,
    secondaryElement,
    connectedChainCount: activeNodes.length,
    descriptionAr: `تشكيل ${formDef.titleAr} بعنصر ${MATRIX_ELEMENTS[resolvedElement].nameAr}: ضرر ${finalDamage} · مدى ${radius}م · ${finalManaCost} مانا${staminaCost > 10 ? ` + ${staminaCost} تحمل` : ''}.`,
    descriptionEn: `${formDef.titleEn} (${MATRIX_ELEMENTS[resolvedElement].nameEn}): ${finalDamage} DMG · ${radius}m · ${finalManaCost} Mana${staminaCost > 10 ? ` + ${staminaCost} ST` : ''}.`,
  };
}

/**
 * Converts a compiled SkillBlueprintGraph into a playable CustomSkillDef stored in `profile.customSkills`.
 */
export function buildCustomSkillFromBlueprint(
  graph: SkillBlueprintGraph,
  compiled: CompiledSkillBlueprintResult,
  overrideId?: string
): CustomSkillDef {
  const safeSkillEl: SkillElement = matrixToSkillElement(compiled.element);
  const secMatrix = compiled.secondaryElement || compiled.element;
  const safeSecEl: SkillElement = matrixToSkillElement(secMatrix);
  const elColor = MATRIX_ELEMENTS[compiled.element]?.color || '#38BDF8';
  const secColor = MATRIX_ELEMENTS[secMatrix]?.glowColor || '#E6B85C';
  const id = overrideId || `bp_skill_${Date.now()}`;

  const blueprintMeta: BlueprintSkillMeta = {
    graphId: graph.id,
    matrixElement: compiled.element,
    secondaryElement: compiled.secondaryElement,
    bodyPart: compiled.bodyPart,
    kineticModifiers: compiled.kineticModifiers,
    mentalTraits: compiled.mentalTraits,
    stabilizerRef: compiled.stabilizerRef,
    effectTag: compiled.effectTag,
    isUnstable: compiled.isUnstable,
    staminaCost: compiled.staminaCost,
    manaCost: compiled.manaCost,
    guardBreak: compiled.guardBreak,
    spin360: compiled.spin360,
    siphonPct: compiled.siphonPct,
  };

  return {
    id,
    name: compiled.nameAr,
    role: compiled.role,
    tagline: `Blueprint · ${MATRIX_ELEMENTS[compiled.element].nameAr}`,
    description: compiled.descriptionAr,
    cooldown: compiled.cooldownSec,
    energyCost: compiled.manaCost,
    damage: compiled.damage,
    radius: compiled.radius,
    color: elColor,
    secondaryColor: secColor,
    element: safeSkillEl,
    secondaryElement: safeSecEl,
    motionKind: compiled.executionForm,
    costGold: 0,
    costGems: 0,
    isCustom: true,
    basePair: ['inferno_nova', 'thunder_strike'],
    blueprintMeta,
    blueprintGraph: graph,
    createdAt: Date.now(),
  };
}

function mapSkillElToMatrix(el?: SkillElement): MatrixElementId {
  switch (el) {
    case 'frost':
      return 'ice';
    case 'lightning':
      return 'lightning';
    case 'earth':
      return 'earth';
    case 'light':
      return 'light';
    case 'void':
      return 'space';
    case 'fire':
    default:
      return 'fire';
  }
}

const PRESET_MATRIX_ROOT_OVERRIDES: Partial<Record<PowerId, MatrixElementId>> = {
  soul_tempest: 'darkness',
  dark_eclipse_slash: 'darkness',
  chrono_stasis_field: 'time',
  void_singularity: 'space',
  golden_seraph_judgment: 'light',
  living_thorn_dominion: 'wood',
  heavenly_blade_barrage: 'metal',
  crimson_blood_ritual: 'darkness',
  phoenix_rebirth_flare: 'fire',
  astral_soul_resonance: 'light',
};

/**
 * Generates or recovers a complete editable Blueprint Graph for ANY PowerId
 * (built-in Store presets, Fusion arts, or existing Custom Blueprint skills).
 */
export function getBlueprintForPower(
  powerId: PowerId,
  customSkills: CustomSkillDef[] = []
): SkillBlueprintGraph {
  const custom = customSkills.find((s) => s.id === powerId);
  if (custom?.blueprintGraph) {
    return custom.blueprintGraph;
  }

  const def: PowerDef = resolvePowerDef(powerId, customSkills);
  const matrixEl = PRESET_MATRIX_ROOT_OVERRIDES[def.id] || mapSkillElToMatrix(def.element);
  const form: SkillMotionKind = def.motionKind || 'aoe_burst';
  const formInfo = EXECUTION_FORMS.find((f) => f.id === form) || EXECUTION_FORMS[0];
  const elDef = MATRIX_ELEMENTS[matrixEl];
  const needsStabilizer = (FORBIDDEN_ELEMENT_IDS as string[]).includes(matrixEl) || Boolean(def.isFusion);

  const kineticId: KineticModifierId =
    form === 'dash_strike'
      ? 'forward_pierce'
      : form === 'aoe_burst'
      ? 'spin_360'
      : form === 'sky_rain'
      ? 'down_slasher'
      : form === 'beam'
      ? 'max_extension'
      : 'sense_identify';
  const kinDef = KINETIC_MODIFIERS_MAP[kineticId];

  const nodes: SkillBlueprintNode[] = [
    {
      id: 'n_root',
      type: 'root',
      refId: matrixEl,
      titleAr: `عنصر: ${elDef.nameAr}`,
      titleEn: `Element: ${elDef.nameEn}`,
      x: 40,
      y: 130,
      connectedTo: ['n_form'],
    },
    {
      id: 'n_form',
      type: 'form',
      refId: form,
      titleAr: `شكل: ${formInfo.titleAr}`,
      titleEn: `Form: ${formInfo.titleEn}`,
      x: 260,
      y: 70,
      connectedTo: ['n_kin'],
    },
    {
      id: 'n_kin',
      type: 'kinetic',
      refId: kineticId,
      titleAr: `حركة: ${kinDef.nameAr}`,
      titleEn: `Kinetic: ${kinDef.nameEn}`,
      x: 260,
      y: 200,
      connectedTo: needsStabilizer ? ['n_stab'] : ['n_trait'],
    },
    needsStabilizer
      ? {
          id: 'n_stab',
          type: 'stabilizer',
          refId: 'damage_mitigation',
          titleAr: 'مُخمد الارتداد وتقليل الضرر',
          titleEn: 'Impact Damper & Mitigation',
          x: 490,
          y: 130,
          connectedTo: [],
        }
      : {
          id: 'n_trait',
          type: 'trait',
          refId: def.role === 'support' ? 'rune_siphon' : 'rune_expand',
          titleAr: def.role === 'support' ? 'لمسة امتصاص الحياة' : 'لمسة التمدد الواسع',
          titleEn: def.role === 'support' ? 'Touch of Life Siphon' : 'Touch of Expansion',
          x: 490,
          y: 130,
          connectedTo: [],
        },
  ];

  return {
    id: `bp_${def.id}`,
    nameAr: def.name,
    nameEn: def.name,
    rootElement: matrixEl,
    executionForm: form,
    sourcePowerId: def.id,
    nodes,
  };
}

/**
 * Extracts all unlockable Blueprint node keys (`category:refId`) contained inside a skill
 * when dismantled inside the Blueprint Editor.
 */
export function extractNodesFromPower(
  powerId: PowerId,
  customSkills: CustomSkillDef[] = []
): { nodeKeys: string[]; graph: SkillBlueprintGraph } {
  const graph = getBlueprintForPower(powerId, customSkills);
  const keys = Array.from(new Set(graph.nodes.map((n) => `${n.type}:${n.refId}`)));
  return { nodeKeys: keys, graph };
}

const PRESET_BLUEPRINT_META_CACHE = new Map<string, BlueprintSkillMeta>();

/**
 * Resolves a BlueprintSkillMeta for ANY skill (custom Blueprint OR preset/starter/store skill),
 * unifying every combat skill execution under the Node Engine.
 */
export function resolveSkillBlueprintMeta(
  power: PowerDef,
  customSkills: CustomSkillDef[] = [],
  stats?: AvatarStats
): BlueprintSkillMeta | undefined {
  if (power.blueprintMeta) return power.blueprintMeta;
  const customMatch = customSkills.find((s) => s.id === power.id);
  if (customMatch?.blueprintMeta) return customMatch.blueprintMeta;

  if (!stats && PRESET_BLUEPRINT_META_CACHE.has(power.id)) {
    return PRESET_BLUEPRINT_META_CACHE.get(power.id);
  }

  const graph = getBlueprintForPower(power.id, customSkills);
  const compiled = compileSkillBlueprint(graph, stats, 12);
  if (!compiled.ok) return undefined;

  const presetEffect = PRESET_EFFECT_OVERRIDES[power.id];
  const meta: BlueprintSkillMeta = {
    graphId: graph.id,
    matrixElement: compiled.element,
    secondaryElement: compiled.secondaryElement || presetEffect?.secondaryElement,
    bodyPart: compiled.bodyPart,
    kineticModifiers: compiled.kineticModifiers,
    mentalTraits: compiled.mentalTraits,
    stabilizerRef: compiled.stabilizerRef,
    effectTag: compiled.effectTag || presetEffect?.effectTag,
    isUnstable: compiled.isUnstable,
    staminaCost: compiled.staminaCost,
    manaCost: compiled.manaCost,
    guardBreak: compiled.guardBreak,
    spin360: compiled.spin360,
    siphonPct: compiled.siphonPct,
  };
  if (!stats) PRESET_BLUEPRINT_META_CACHE.set(power.id, meta);
  return meta;
}

/**
 * Computes dismantle gold fee: 180G normally, 65G with Eye of Truth, plus LCK discount (up to -45%).
 */
export function getDismantleCostGold(
  profile: Pick<PlayerProfile, 'unlockedMentalSkills'> & { avatar?: { stats?: AvatarStats } }
): number {
  const base = profile.unlockedMentalSkills.includes('eye_of_truth') ? 65 : 180;
  const lck = Math.max(1, profile.avatar?.stats?.lck || 1);
  const discount = Math.min(0.45, lck * 0.014);
  return Math.max(25, Math.round(base * (1 - discount)));
}

/**
 * Computes gold cost to forge/compile a Blueprint into a playable custom skill (discounted by LCK).
 */
export function getBlueprintForgeCostGold(
  profile: { avatar?: { stats?: AvatarStats } },
  nodeCount = 4
): number {
  const base = 90 + Math.max(0, nodeCount - 3) * 25;
  const lck = Math.max(1, profile.avatar?.stats?.lck || 1);
  const discount = Math.min(0.4, lck * 0.012);
  return Math.max(40, Math.round(base * (1 - discount)));
}

/**
 * Merges two Blueprint graphs into a dual-root Sub-Graph ready for wiring & stabilization.
 */
export function mergeTwoBlueprints(
  graphA: SkillBlueprintGraph,
  graphB: SkillBlueprintGraph
): SkillBlueprintGraph {
  const nodesA = graphA.nodes.map((n, i) => ({
    ...n,
    id: `a_${n.id}`,
    x: 40 + (i % 2) * 210,
    y: 40 + Math.floor(i / 2) * 95,
    connectedTo: (n.connectedTo || []).map((t) => `a_${t}`),
  }));
  const nodesB = graphB.nodes.map((n, i) => ({
    ...n,
    id: `b_${n.id}`,
    x: 40 + (i % 2) * 210,
    y: 230 + Math.floor(i / 2) * 95,
    connectedTo: (n.connectedTo || []).map((t) => `b_${t}`),
  }));

  return {
    id: `bp_merge_${Date.now()}`,
    nameAr: `${graphA.nameAr} × ${graphB.nameAr}`.slice(0, 32),
    nameEn: `${graphA.nameEn} × ${graphB.nameEn}`.slice(0, 32),
    rootElement: graphA.rootElement,
    executionForm: graphA.executionForm,
    nodes: [...nodesA, ...nodesB],
  };
}

export const DEFAULT_SAMPLE_BLUEPRINTS: SkillBlueprintGraph[] = [
  getBlueprintForPower('inferno_nova'),
  getBlueprintForPower('arcane_beam'),
  getBlueprintForPower('fusion_void_eclipse'),
];

// Unused type anchor kept exported for convenience
export type { PowerId };
export { POWERS };
