import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  Coins,
  Eye,
  Flame,
  GitMerge,
  LayoutGrid,
  Link2,
  Lock,
  Plus,
  RotateCw,
  Scissors,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Unlink,
  Workflow,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  BlueprintNodeCategory,
  BodyPartId,
  KineticModifierId,
  MartialComboSlot,
  MentalSkillId,
  PlayerProfile,
  PowerId,
  SkillBlueprintGraph,
  SkillBlueprintNode,
  SkillMotionKind,
} from '../types/game';
import {
  DEFAULT_SAMPLE_BLUEPRINTS,
  compileSkillBlueprint,
  getAllBlueprintCatalogEntries,
  getBlueprintForgeCostGold,
  getBlueprintForPower,
  getDismantleCostGold,
  mergeTwoBlueprints,
  type BlueprintCatalogEntry,
} from '../engine/skillBlueprintEngine';
import {
  BODY_PARTS_LIST,
  DEFAULT_MARTIAL_COMBOS,
  KINETIC_MODIFIERS_LIST,
  compileMartialCombo,
} from '../engine/martialNodeEngine';
import { MENTAL_SKILLS_MAP } from '../data/mentalSkillsTree';
import { resolvePowerDef } from '../data/gameCatalog';
import { trEntity } from '../i18n/translations';

interface SkillBlueprintEditorModalProps {
  open: boolean;
  profile: PlayerProfile;
  language: AppLanguage;
  initialPowerId?: PowerId;
  initialTab?: 'skills' | 'stances';
  initialStanceComboId?: string;
  initialStanceSlot?: 0 | 1 | 2;
  onCompileAndSaveBlueprint: (
    graph: SkillBlueprintGraph,
    equipSlotIndex?: 0 | 1 | 2 | 3
  ) => { ok: boolean; message: string; skillId?: PowerId };
  onDismantleSkill: (powerId: PowerId) => { ok: boolean; message: string };
  onSaveMartialCombo?: (combo: MartialComboSlot, equipAtSlot?: 0 | 1 | 2) => void;
  onNavigateStore?: () => void;
  onClose: () => void;
}

const NODE_WIDTH = 178;
const NODE_HEIGHT = 76;

const CATEGORY_STYLE: Record<
  BlueprintNodeCategory,
  { headerBg: string; border: string; pinColor: string; labelAr: string; labelEn: string }
> = {
  root: {
    headerBg: 'bg-emerald-600/30',
    border: 'border-emerald-400/60',
    pinColor: '#10B981',
    labelAr: 'جذر',
    labelEn: 'ROOT',
  },
  form: {
    headerBg: 'bg-sky-600/30',
    border: 'border-sky-400/60',
    pinColor: '#38BDF8',
    labelAr: 'تشكيل',
    labelEn: 'FORM',
  },
  kinetic: {
    headerBg: 'bg-amber-600/30',
    border: 'border-amber-400/60',
    pinColor: '#FBBF24',
    labelAr: 'حركة',
    labelEn: 'KINETIC',
  },
  trait: {
    headerBg: 'bg-purple-600/30',
    border: 'border-purple-400/60',
    pinColor: '#C084FC',
    labelAr: 'لمسة',
    labelEn: 'TRAIT',
  },
  stabilizer: {
    headerBg: 'bg-teal-600/35',
    border: 'border-teal-300/70',
    pinColor: '#2DD4BF',
    labelAr: 'مُثبّت',
    labelEn: 'STABILIZER',
  },
};

export const SkillBlueprintEditorModal: React.FC<SkillBlueprintEditorModalProps> = ({
  open,
  profile,
  language,
  initialPowerId,
  initialTab = 'skills',
  initialStanceComboId,
  initialStanceSlot = 0,
  onCompileAndSaveBlueprint,
  onDismantleSkill,
  onSaveMartialCombo,
  onNavigateStore,
  onClose,
}) => {
  const isEn = language === 'en';
  const [workbenchTab, setWorkbenchTab] = useState<'skills' | 'stances'>(initialTab);
  const catalogEntries = useMemo(() => getAllBlueprintCatalogEntries(), []);

  const initialGraph = useMemo(() => {
    if (initialPowerId) {
      return getBlueprintForPower(initialPowerId, profile.customSkills);
    }
    if (profile.savedBlueprints.length > 0) {
      return profile.savedBlueprints[0];
    }
    return DEFAULT_SAMPLE_BLUEPRINTS[0];
  }, [initialPowerId, profile.customSkills, profile.savedBlueprints]);

  const [graph, setGraph] = useState<SkillBlueprintGraph>(() => ({
    ...initialGraph,
    nodes: initialGraph.nodes.map((n) => ({ ...n, connectedTo: [...n.connectedTo] })),
  }));
  const [libraryTab, setLibraryTab] = useState<BlueprintNodeCategory>('root');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialGraph.nodes[0]?.id || null
  );
  const [wiringFromId, setWiringFromId] = useState<string | null>(null);
  const [targetSlot, setTargetSlot] = useState<0 | 1 | 2 | 3>(0);
  const [mergeA, setMergeA] = useState<PowerId>(profile.unlockedPowers[0] || 'inferno_nova');
  const [mergeB, setMergeB] = useState<PowerId>(
    profile.unlockedPowers[1] || profile.unlockedPowers[0] || 'inferno_nova'
  );
  const [rightTab, setRightTab] = useState<'compile' | 'merge_dismantle'>('compile');
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  // Quick-Snap 3-Step Bar State
  const isEntryUnlocked = (entry: BlueprintCatalogEntry) =>
    Boolean(entry.starterUnlocked) || profile.unlockedBlueprintNodes.includes(entry.nodeKey);

  const unlockedRoots = useMemo(
    () => catalogEntries.filter((e) => e.category === 'root' && isEntryUnlocked(e)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalogEntries, profile.unlockedBlueprintNodes]
  );
  const unlockedForms = useMemo(
    () => catalogEntries.filter((e) => e.category === 'form' && isEntryUnlocked(e)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalogEntries, profile.unlockedBlueprintNodes]
  );
  const unlockedKinetics = useMemo(
    () => catalogEntries.filter((e) => e.category === 'kinetic' && isEntryUnlocked(e)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalogEntries, profile.unlockedBlueprintNodes]
  );
  const unlockedStabilizers = useMemo(
    () => catalogEntries.filter((e) => e.category === 'stabilizer' && isEntryUnlocked(e)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalogEntries, profile.unlockedBlueprintNodes]
  );

  const [snapRootKey, setSnapRootKey] = useState<string>(
    () => unlockedRoots[0]?.nodeKey || 'root:fire'
  );
  const [snapFormKey, setSnapFormKey] = useState<string>(
    () => unlockedForms[0]?.nodeKey || 'form:aoe_burst'
  );
  const [snapKineticKey, setSnapKineticKey] = useState<string>(
    () => unlockedKinetics[0]?.nodeKey || ''
  );
  const [snapStabKey, setSnapStabKey] = useState<string>('');

  // Tab 2: Combat Stances & Movement Composer State
  const existingCombos =
    profile.customMartialCombos.length > 0 ? profile.customMartialCombos : DEFAULT_MARTIAL_COMBOS;
  const seedCombo =
    existingCombos.find((c) => c.id === initialStanceComboId) ||
    existingCombos[0] ||
    DEFAULT_MARTIAL_COMBOS[0];

  const [stanceId, setStanceId] = useState<string>(seedCombo.id);
  const [stanceNameAr, setStanceNameAr] = useState<string>(seedCombo.nameAr);
  const [stanceNameEn, setStanceNameEn] = useState<string>(seedCombo.nameEn);
  const [stanceBodyPart, setStanceBodyPart] = useState<BodyPartId>(seedCombo.bodyPart);
  const [stanceModifiers, setStanceModifiers] = useState<KineticModifierId[]>(
    seedCombo.modifiers.slice(0, 3)
  );
  const [stanceMentalId, setStanceMentalId] = useState<MentalSkillId | undefined>(
    seedCombo.mentalSkillId
  );
  const [stanceTargetSlot, setStanceTargetSlot] = useState<0 | 1 | 2>(initialStanceSlot);
  const [stanceNotice, setStanceNotice] = useState<string | null>(null);

  const dragRef = useRef<{
    nodeId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const maxAllowedNodes = 6 + Math.floor(profile.unlockedNetworkNodes.length / 4);
  const dismantleGoldCost = getDismantleCostGold(profile);
  const forgeGoldCost = getBlueprintForgeCostGold(profile, graph.nodes.length);
  const hasEyeOfTruth = profile.unlockedMentalSkills.includes('eye_of_truth');
  const lckStat = Math.max(1, profile.avatar.stats.lck || 1);

  const compilation = useMemo(
    () => compileSkillBlueprint(graph, profile.avatar.stats, maxAllowedNodes),
    [graph, profile.avatar.stats, maxAllowedNodes]
  );

  const filteredCatalog = useMemo(
    () => catalogEntries.filter((e) => e.category === libraryTab),
    [catalogEntries, libraryTab]
  );

  const activeConnectedIds = useMemo(() => {
    const roots = graph.nodes.filter((n) => n.type === 'root');
    const visited = new Set<string>(roots.map((r) => r.id));
    const q = [...roots];
    while (q.length > 0) {
      const cur = q.shift()!;
      for (const tid of cur.connectedTo || []) {
        if (!visited.has(tid)) {
          visited.add(tid);
          const tn = graph.nodes.find((n) => n.id === tid);
          if (tn) q.push(tn);
        }
      }
    }
    return visited;
  }, [graph.nodes]);

  const draftStance: MartialComboSlot = useMemo(
    () => ({
      id: stanceId || `martial_${Date.now()}`,
      nameAr: stanceNameAr.trim() || 'وضعية قتالية مخصصة',
      nameEn: stanceNameEn.trim() || 'Custom Combat Stance',
      bodyPart: stanceBodyPart,
      modifiers: stanceModifiers.length > 0 ? stanceModifiers : ['forward_pierce'],
      mentalSkillId: stanceMentalId,
    }),
    [stanceId, stanceNameAr, stanceNameEn, stanceBodyPart, stanceModifiers, stanceMentalId]
  );

  const compiledStance = useMemo(
    () =>
      compileMartialCombo(
        draftStance,
        profile.avatar.stats,
        profile.martialBodyLevels[stanceBodyPart] || 1,
        profile.mentalSkillLevels.thought_acceleration || 0
      ),
    [draftStance, profile.avatar.stats, profile.martialBodyLevels, stanceBodyPart, profile.mentalSkillLevels]
  );

  if (!open) return null;

  const isNodeUnlocked = (entry: BlueprintCatalogEntry) => isEntryUnlocked(entry);

  const applyQuickSnapBuild = (
    nextRootKey: string,
    nextFormKey: string,
    nextKineticKey: string,
    nextStabKey: string
  ) => {
    const rootEntry = catalogEntries.find((e) => e.nodeKey === nextRootKey) || unlockedRoots[0];
    const formEntry = catalogEntries.find((e) => e.nodeKey === nextFormKey) || unlockedForms[0];
    if (!rootEntry || !formEntry) return;

    const kinEntry = nextKineticKey
      ? catalogEntries.find((e) => e.nodeKey === nextKineticKey && isEntryUnlocked(e))
      : undefined;
    const stabEntry = nextStabKey
      ? catalogEntries.find((e) => e.nodeKey === nextStabKey && isEntryUnlocked(e))
      : undefined;

    const rId = 'qs_root';
    const fId = 'qs_form';
    const kId = 'qs_kin';
    const sId = 'qs_stab';

    const tailTarget = kinEntry ? [kId] : stabEntry ? [sId] : [];
    const nodes: SkillBlueprintNode[] = [
      {
        id: rId,
        type: 'root',
        refId: rootEntry.refId,
        titleAr: rootEntry.titleAr,
        titleEn: rootEntry.titleEn,
        x: 34,
        y: 120,
        connectedTo: [fId],
      },
      {
        id: fId,
        type: 'form',
        refId: formEntry.refId,
        titleAr: formEntry.titleAr,
        titleEn: formEntry.titleEn,
        x: 245,
        y: 120,
        connectedTo: tailTarget,
      },
    ];
    if (kinEntry) {
      nodes.push({
        id: kId,
        type: 'kinetic',
        refId: kinEntry.refId,
        titleAr: kinEntry.titleAr,
        titleEn: kinEntry.titleEn,
        x: 455,
        y: 120,
        connectedTo: stabEntry ? [sId] : [],
      });
    }
    if (stabEntry) {
      nodes.push({
        id: sId,
        type: 'stabilizer',
        refId: stabEntry.refId,
        titleAr: stabEntry.titleAr,
        titleEn: stabEntry.titleEn,
        x: 665,
        y: 120,
        connectedTo: [],
      });
    }

    setGraph((prev) => ({
      ...prev,
      id: `bp_snap_${Date.now()}`,
      nameAr: `${rootEntry.titleAr} · ${formEntry.titleAr}`.slice(0, 28),
      nameEn: `${rootEntry.titleEn} ${formEntry.titleEn}`.slice(0, 28),
      rootElement: (rootEntry.elementTier ? rootEntry.refId : prev.rootElement) as SkillBlueprintGraph['rootElement'],
      executionForm: formEntry.refId as SkillMotionKind,
      nodes,
    }));
    setSelectedNodeId(rId);
    setWiringFromId(null);
    setNotice({
      text: isEn
        ? 'Quick-Snap chain assembled & auto-wired! Customize further or forge directly.'
        : 'تم تركيب وتوصيل السلسلة السريعة تلقائياً! يمكنك التعديل أو التجسيد مباشرة.',
      ok: true,
    });
  };

  const handleLoadPowerIntoEditor = (powerId: PowerId) => {
    const bp = getBlueprintForPower(powerId, profile.customSkills);
    setGraph({
      ...bp,
      id: `bp_edit_${Date.now()}`,
      nodes: bp.nodes.map((n) => ({ ...n, connectedTo: [...n.connectedTo] })),
    });
    setSelectedNodeId(bp.nodes[0]?.id || null);
    setWiringFromId(null);
    setNotice({
      text: isEn
        ? `Loaded Blueprint structure of "${bp.nameEn}" for editing.`
        : `تم تحميل مخطط «${bp.nameAr}» في المحرر للتعديل.`,
      ok: true,
    });
  };

  const handleAddCatalogNode = (entry: BlueprintCatalogEntry) => {
    if (!isNodeUnlocked(entry)) {
      setNotice({
        text: isEn
          ? `Node locked! Buy its Scroll in the Store or Dismantle a skill containing "${entry.titleEn}".`
          : `هذه العقدة مقفلة! اشترِ لفيفتها من المتجر أو فكّك مهارة تحتوي على «${entry.titleAr}».`,
        ok: false,
      });
      return;
    }
    if (graph.nodes.length >= maxAllowedNodes) {
      setNotice({
        text: isEn
          ? `Node limit reached (${maxAllowedNodes}). Unlock more Constellation nodes to expand.`
          : `وصلت لسعة العقد الحالية (${maxAllowedNodes}). فعّل عقداً في الشبكة النجمية للتوسيع.`,
        ok: false,
      });
      return;
    }

    const colMap: Record<BlueprintNodeCategory, number> = {
      root: 36,
      form: 245,
      kinetic: 455,
      trait: 455,
      stabilizer: 665,
    };
    const sameColCount = graph.nodes.filter((n) => n.type === entry.category).length;
    const newId = `n_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const newNode: SkillBlueprintNode = {
      id: newId,
      type: entry.category,
      refId: entry.refId,
      titleAr: entry.titleAr,
      titleEn: entry.titleEn,
      x: colMap[entry.category],
      y: 34 + sameColCount * 96,
      connectedTo: [],
    };

    setGraph((prev) => {
      const attachFromId =
        entry.category !== 'root'
          ? selectedNodeId || prev.nodes.find((n) => n.type === 'root')?.id
          : null;
      const updatedNodes = prev.nodes.map((n) =>
        attachFromId && n.id === attachFromId && !n.connectedTo.includes(newId)
          ? { ...n, connectedTo: [...n.connectedTo, newId] }
          : n
      );
      return {
        ...prev,
        rootElement:
          entry.category === 'root' && entry.elementTier
            ? (entry.refId as SkillBlueprintGraph['rootElement'])
            : prev.rootElement,
        executionForm:
          entry.category === 'form'
            ? (entry.refId as SkillBlueprintGraph['executionForm'])
            : prev.executionForm,
        nodes: [...updatedNodes, newNode],
      };
    });
    setSelectedNodeId(newId);
    setNotice(null);
  };

  const handleRemoveNode = (nodeId: string) => {
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes
        .filter((n) => n.id !== nodeId)
        .map((n) => ({ ...n, connectedTo: n.connectedTo.filter((id) => id !== nodeId) })),
    }));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
    if (wiringFromId === nodeId) setWiringFromId(null);
  };

  const handleAutoLayout = () => {
    const colOrder: BlueprintNodeCategory[] = ['root', 'form', 'kinetic', 'trait', 'stabilizer'];
    const rowCounters: Record<string, number> = {};
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => {
        const colIdx = Math.max(0, colOrder.indexOf(n.type));
        const row = rowCounters[n.type] || 0;
        rowCounters[n.type] = row + 1;
        return {
          ...n,
          x: 28 + colIdx * 204,
          y: 28 + row * 96,
        };
      }),
    }));
  };

  const handlePinClick = (nodeId: string, pinKind: 'out' | 'in') => {
    if (pinKind === 'out') {
      setWiringFromId((cur) => (cur === nodeId ? null : nodeId));
      return;
    }
    if (!wiringFromId || wiringFromId === nodeId) return;
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => {
        if (n.id !== wiringFromId) return n;
        if (n.connectedTo.includes(nodeId)) return n;
        return { ...n, connectedTo: [...n.connectedTo, nodeId] };
      }),
    }));
    setWiringFromId(null);
  };

  const handleDisconnectWire = (fromId: string, toId: string) => {
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === fromId
          ? { ...n, connectedTo: n.connectedTo.filter((id) => id !== toId) }
          : n
      ),
    }));
  };

  const handleMergeGraphs = () => {
    if (mergeA === mergeB) {
      setNotice({
        text: isEn ? 'Choose two different skills to merge.' : 'اختر مهارتين مختلفتين لدمجهما في مخطط واحد.',
        ok: false,
      });
      return;
    }
    const bpA = getBlueprintForPower(mergeA, profile.customSkills);
    const bpB = getBlueprintForPower(mergeB, profile.customSkills);
    const merged = mergeTwoBlueprints(bpA, bpB);
    setGraph(merged);
    setSelectedNodeId(merged.nodes[0]?.id || null);
    setNotice({
      text: isEn
        ? 'Merged both graphs! Check Stabilizer warning if mixing advanced elements.'
        : 'تم دمج المخططين! تحقّق من الحاجة لعقدة تثبيت إذا اجتمعت عناصر متقدمة أو فروع متعددة.',
      ok: true,
    });
  };

  const handleCompile = () => {
    const res = onCompileAndSaveBlueprint(graph, targetSlot);
    setNotice({ text: res.message, ok: res.ok });
  };

  const handleDismantle = (powerId: PowerId) => {
    const res = onDismantleSkill(powerId);
    setNotice({ text: res.message, ok: res.ok });
  };

  const handleNodePointerDown = (e: React.PointerEvent<HTMLDivElement>, node: SkillBlueprintNode) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setSelectedNodeId(node.id);
    dragRef.current = {
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleNodePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === d.nodeId
          ? {
              ...n,
              x: Math.max(12, Math.min(820, d.origX + dx)),
              y: Math.max(12, Math.min(340, d.origY + dy)),
            }
          : n
      ),
    }));
  };

  const handleNodePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const loadStancePreset = (preset: MartialComboSlot, asNewCopy = false) => {
    setStanceId(asNewCopy ? `martial_${Date.now()}` : preset.id);
    setStanceNameAr(asNewCopy ? `${preset.nameAr} (مخصص)` : preset.nameAr);
    setStanceNameEn(asNewCopy ? `${preset.nameEn} Custom` : preset.nameEn);
    setStanceBodyPart(preset.bodyPart);
    setStanceModifiers(preset.modifiers.slice(0, 3));
    setStanceMentalId(preset.mentalSkillId);
    setStanceNotice(null);
  };

  const toggleStanceModifier = (id: KineticModifierId) => {
    setStanceModifiers((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((m) => m !== id) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleSaveStance = () => {
    onSaveMartialCombo?.(draftStance, stanceTargetSlot);
    setStanceNotice(
      isEn
        ? `Saved & equipped "${draftStance.nameEn}" into Stance ${stanceTargetSlot + 1}/3!`
        : `تم حفظ وتجهيز «${draftStance.nameAr}» في وضعية القتال ${stanceTargetSlot + 1}/3!`
    );
  };

  const wires: { from: SkillBlueprintNode; to: SkillBlueprintNode; key: string }[] = [];
  for (const n of graph.nodes) {
    for (const tid of n.connectedTo || []) {
      const target = graph.nodes.find((x) => x.id === tid);
      if (target) wires.push({ from: n, to: target, key: `${n.id}->${target.id}` });
    }
  }

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-[75] bg-[#030711]/92 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div className="my-auto w-full max-w-[1320px] max-h-[95dvh] landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/45 overflow-hidden shadow-2xl">
        {/* Header with Two Clean Workbench Tabs */}
        <div className="landscape-modal-header px-4 sm:px-6 py-3 border-b border-white/10 bg-[#0A1120] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/45 flex items-center justify-center text-[#38BDF8] shrink-0">
              {workbenchTab === 'skills' ? <Workflow className="w-5 h-5" /> : <Activity className="w-5 h-5 text-[#E6B85C]" />}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-black text-white truncate">
                {isEn
                  ? 'Unified Node Workbench (Skills & Combat Stances)'
                  : 'محرر العقد الموحد السلس (المهارات ووضعيات القتال)'}
              </h2>
              <p className="landscape-modal-subtitle text-[11px] text-[#94A3B8] truncate">
                {isEn
                  ? 'Tab 1: Skill Blueprints with Quick-Snap & Merge/Dismantle · Tab 2: Combat Stances & Movement'
                  : 'التبويب 1: عقد المهارات والربط السريع والدمج والتفكيك · التبويب 2: عقد وضعيات القتال والحركة'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#050914] border border-white/10">
            <button
              type="button"
              onClick={() => setWorkbenchTab('skills')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                workbenchTab === 'skills'
                  ? 'bg-[#38BDF8] text-[#06101E]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              <Workflow className="w-3.5 h-3.5" />
              <span>{isEn ? 'Skill Nodes' : 'عقد المهارات'}</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkbenchTab('stances')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                workbenchTab === 'stances'
                  ? 'bg-[#E6B85C] text-[#06101E]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>{isEn ? 'Combat Stances' : 'عقد القتال والوضعيات'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs tabular-nums">
            <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[#FDE047] font-mono font-bold flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" />
              {profile.gold.toLocaleString()}G
            </span>
            {workbenchTab === 'skills' && (
              <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[#38BDF8] font-mono font-bold">
                {graph.nodes.length}/{maxAllowedNodes} {isEn ? 'Nodes' : 'عقدة'}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-[#CBD5E1] cursor-pointer"
              aria-label={isEn ? 'Close' : 'إغلاق'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* TAB 1: SKILLS BLUEPRINT WORKBENCH */}
        {workbenchTab === 'skills' && (
          <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-3">
            {/* 3-Step Quick-Snap Chain Builder (Lightweight & Fast) */}
            <div className="p-2.5 rounded-xl bg-[#070E1D] border border-[#38BDF8]/30 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-black text-[#38BDF8] whitespace-nowrap">
                {isEn ? 'Quick-Snap 3 Steps:' : 'تركيب سريع بـ 3 خطوات:'}
              </span>
              <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[240px]">
                <select
                  value={snapRootKey}
                  onChange={(e) => {
                    setSnapRootKey(e.target.value);
                    applyQuickSnapBuild(e.target.value, snapFormKey, snapKineticKey, snapStabKey);
                  }}
                  className="px-2 py-1 rounded-lg bg-[#0B1428] border border-emerald-500/35 text-[11px] text-emerald-200 font-bold"
                >
                  {unlockedRoots.map((r) => (
                    <option key={r.nodeKey} value={r.nodeKey}>
                      1. {isEn ? r.titleEn : r.titleAr}
                    </option>
                  ))}
                </select>
                <span className="text-[#64748B] text-xs">→</span>
                <select
                  value={snapFormKey}
                  onChange={(e) => {
                    setSnapFormKey(e.target.value);
                    applyQuickSnapBuild(snapRootKey, e.target.value, snapKineticKey, snapStabKey);
                  }}
                  className="px-2 py-1 rounded-lg bg-[#0B1428] border border-sky-500/35 text-[11px] text-sky-200 font-bold"
                >
                  {unlockedForms.map((f) => (
                    <option key={f.nodeKey} value={f.nodeKey}>
                      2. {isEn ? f.titleEn : f.titleAr}
                    </option>
                  ))}
                </select>
                <span className="text-[#64748B] text-xs">→</span>
                <select
                  value={snapKineticKey}
                  onChange={(e) => {
                    setSnapKineticKey(e.target.value);
                    applyQuickSnapBuild(snapRootKey, snapFormKey, e.target.value, snapStabKey);
                  }}
                  className="px-2 py-1 rounded-lg bg-[#0B1428] border border-amber-500/35 text-[11px] text-amber-200 font-bold"
                >
                  <option value="">{isEn ? '3. Standard Motion' : '3. حركة قياسية'}</option>
                  {unlockedKinetics.map((k) => (
                    <option key={k.nodeKey} value={k.nodeKey}>
                      3. {isEn ? k.titleEn : k.titleAr}
                    </option>
                  ))}
                </select>
                <select
                  value={snapStabKey}
                  onChange={(e) => {
                    setSnapStabKey(e.target.value);
                    applyQuickSnapBuild(snapRootKey, snapFormKey, snapKineticKey, e.target.value);
                  }}
                  className="px-2 py-1 rounded-lg bg-[#0B1428] border border-teal-500/35 text-[11px] text-teal-200 font-bold"
                >
                  <option value="">{isEn ? '+ No Stabilizer' : '+ بدون مُثبّت'}</option>
                  {unlockedStabilizers.map((s) => (
                    <option key={s.nodeKey} value={s.nodeKey}>
                      + {isEn ? s.titleEn : s.titleAr}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => applyQuickSnapBuild(snapRootKey, snapFormKey, snapKineticKey, snapStabKey)}
                className="px-3 py-1 rounded-lg bg-[#38BDF8] text-[#06101E] text-[11px] font-black whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isEn ? 'Snap Chain' : 'تطبيق السلسلة'}
              </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5">
              {/* LEFT: Node Library Drawer (3 cols) */}
              <div className="xl:col-span-3 rounded-xl bg-[#070D1A] border border-white/10 p-3 flex flex-col gap-2.5 max-h-[500px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white">
                    {isEn ? 'Node Library' : 'مكتبة العقد واللفائف'}
                  </span>
                  {onNavigateStore && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigateStore();
                      }}
                      className="text-[11px] font-bold text-[#E6B85C] hover:underline cursor-pointer"
                    >
                      {isEn ? '+ Buy Scrolls' : '+ شراء لفائف'}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'root', label: isEn ? 'Roots' : 'جذور' },
                      { id: 'form', label: isEn ? 'Forms' : 'أشكال' },
                      { id: 'kinetic', label: isEn ? 'Kinetics' : 'حركيات' },
                      { id: 'trait', label: isEn ? 'Traits' : 'لمسات' },
                      { id: 'stabilizer', label: isEn ? 'Stabilize' : 'تثبيت' },
                    ] as { id: BlueprintNodeCategory; label: string }[]
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setLibraryTab(t.id)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        libraryTab === t.id
                          ? 'bg-[#38BDF8] text-[#06101E]'
                          : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pe-1">
                  {filteredCatalog.map((entry) => {
                    const unlocked = isNodeUnlocked(entry);
                    return (
                      <button
                        key={entry.nodeKey}
                        type="button"
                        onClick={() => handleAddCatalogNode(entry)}
                        className={`w-full text-start p-2 rounded-lg border transition-colors cursor-pointer ${
                          unlocked
                            ? 'bg-[#0C1426] hover:bg-[#13203A] border-white/12'
                            : 'bg-[#080C17]/70 border-white/5 opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="text-xs font-bold truncate"
                            style={{ color: unlocked ? entry.color : '#94A3B8' }}
                          >
                            {isEn ? entry.titleEn : entry.titleAr}
                          </span>
                          {unlocked ? (
                            <Plus className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                          )}
                        </div>
                        <div className="text-[10px] text-[#94A3B8] line-clamp-2 mt-0.5">
                          {isEn ? entry.descEn : entry.descAr}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CENTER: Interactive Blueprint Graph Canvas (6 cols) */}
              <div className="xl:col-span-6 flex flex-col gap-2.5">
                {/* Canvas Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#080E1C] border border-white/10">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <input
                      type="text"
                      maxLength={30}
                      value={graph.nameAr}
                      onChange={(e) => setGraph((prev) => ({ ...prev, nameAr: e.target.value }))}
                      className="px-2.5 py-1.5 rounded-lg bg-[#050914] border border-white/15 text-xs text-white font-bold w-44 sm:w-52"
                      placeholder={isEn ? 'Blueprint Name' : 'اسم المهارة'}
                    />
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) handleLoadPowerIntoEditor(e.target.value as PowerId);
                      }}
                      className="px-2 py-1.5 rounded-lg bg-[#0C1426] border border-white/15 text-[11px] text-[#CBD5E1] font-bold max-w-[180px]"
                    >
                      <option value="">
                        {isEn ? 'Load Owned Skill...' : 'تحميل مهارة مملوكة للتعديل...'}
                      </option>
                      {profile.unlockedPowers.map((pid) => {
                        const def = resolvePowerDef(pid, profile.customSkills);
                        return (
                          <option key={pid} value={pid}>
                            {trEntity(language, def.id, def.name)}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleAutoLayout}
                      className="px-2.5 py-1.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-[11px] font-bold text-[#CBD5E1] flex items-center gap-1 cursor-pointer"
                    >
                      <LayoutGrid className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>{isEn ? 'Auto-Align' : 'ترتيب تلقائي'}</span>
                    </button>
                    {wiringFromId && (
                      <button
                        type="button"
                        onClick={() => setWiringFromId(null)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-[11px] font-bold text-amber-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Cancel Wire' : 'إلغاء الربط'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Interactive Blueprint Graph Surface */}
                <div
                  dir="ltr"
                  className="relative rounded-xl bg-[#040812] border border-[#38BDF8]/30 overflow-auto min-h-[360px] h-[400px] select-none"
                >
                  <div
                    className="relative min-w-[880px] h-[380px]"
                    style={{
                      backgroundImage:
                        'linear-gradient(rgba(56,189,248,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.06) 1px, transparent 1px)',
                      backgroundSize: '28px 28px',
                    }}
                  >
                    <svg className="absolute inset-0 w-full h-full pointer-events-auto">
                      {wires.map(({ from, to, key }) => {
                        const x1 = from.x + NODE_WIDTH;
                        const y1 = from.y + NODE_HEIGHT * 0.55;
                        const x2 = to.x;
                        const y2 = to.y + NODE_HEIGHT * 0.55;
                        const cx = Math.max(45, Math.abs(x2 - x1) * 0.45);
                        const d = `M ${x1} ${y1} C ${x1 + cx} ${y1}, ${x2 - cx} ${y2}, ${x2} ${y2}`;
                        const color = CATEGORY_STYLE[from.type].pinColor;
                        return (
                          <g
                            key={key}
                            className="cursor-pointer group"
                            onClick={() => handleDisconnectWire(from.id, to.id)}
                          >
                            <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                            <path
                              d={d}
                              fill="none"
                              stroke={color}
                              strokeWidth={2.5}
                              strokeOpacity={0.85}
                              className="group-hover:stroke-rose-400"
                            />
                          </g>
                        );
                      })}
                    </svg>

                    {graph.nodes.map((node) => {
                      const st = CATEGORY_STYLE[node.type];
                      const isActiveChain = activeConnectedIds.has(node.id);
                      const isSelected = selectedNodeId === node.id;
                      const isWireSrc = wiringFromId === node.id;
                      return (
                        <div
                          key={node.id}
                          onPointerDown={(e) => handleNodePointerDown(e, node)}
                          onPointerMove={handleNodePointerMove}
                          onPointerUp={handleNodePointerUp}
                          style={{
                            left: `${node.x}px`,
                            top: `${node.y}px`,
                            width: `${NODE_WIDTH}px`,
                            minHeight: `${NODE_HEIGHT}px`,
                          }}
                          className={`absolute rounded-xl bg-[#0B1325]/95 border shadow-lg cursor-grab active:cursor-grabbing transition-shadow ${
                            st.border
                          } ${isSelected ? 'ring-2 ring-[#E6B85C]' : ''} ${
                            !isActiveChain ? 'opacity-55' : ''
                          }`}
                        >
                          <div
                            className={`px-2.5 py-1 rounded-t-[11px] flex items-center justify-between gap-1 text-[10px] font-black ${st.headerBg}`}
                          >
                            <span className="text-white tracking-wide">
                              {isEn ? st.labelEn : st.labelAr}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveNode(node.id)}
                              className="text-white/70 hover:text-rose-300 cursor-pointer"
                              title={isEn ? 'Remove node' : 'حذف العقدة'}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="px-2.5 py-2 flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => handlePinClick(node.id, 'in')}
                              title={isEn ? 'Input Pin (click to complete wire)' : 'قطب إدخال'}
                              className={`w-4 h-4 -ms-4 rounded-full border-2 border-[#050914] flex items-center justify-center shrink-0 cursor-pointer transition-transform ${
                                wiringFromId && wiringFromId !== node.id
                                  ? 'scale-125 ring-2 ring-white animate-pulse'
                                  : ''
                              }`}
                              style={{ backgroundColor: st.pinColor }}
                            />

                            <div className="min-w-0 text-center flex-1">
                              <div className="text-[11px] font-bold text-white truncate">
                                {isEn ? node.titleEn : node.titleAr}
                              </div>
                              <div className="text-[9px] font-mono text-[#94A3B8] truncate">
                                {isActiveChain
                                  ? isEn ? 'Active' : 'متصل'
                                  : isEn ? 'Unwired' : 'غير موصول'}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handlePinClick(node.id, 'out')}
                              title={isEn ? 'Output Pin (click to start wire)' : 'قطب إخراج'}
                              className={`w-4 h-4 -me-4 rounded-full border-2 border-[#050914] flex items-center justify-center shrink-0 cursor-pointer transition-transform ${
                                isWireSrc ? 'scale-125 ring-2 ring-[#FDE047]' : ''
                              }`}
                              style={{ backgroundColor: st.pinColor }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="px-3 py-2 rounded-lg bg-[#080E1C] border border-white/10 text-[11px] text-[#94A3B8] flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                    {wiringFromId
                      ? isEn
                        ? 'Now click the LEFT input pin on any target node to connect!'
                        : 'الآن اضغط القطب الدائري الأيسر في العقدة الهدف لإتمام التوصيل!'
                      : isEn
                      ? 'Drag nodes · Output Pin -> Input Pin to wire · Click wire to cut'
                      : 'اسحب العقد · قطب الإخراج ← الإدخال للربط · اضغط السلك لفصله'}
                  </span>
                  <span className="font-mono text-[#38BDF8] tabular-nums">
                    {compilation.connectedChainCount}/{graph.nodes.length}{' '}
                    {isEn ? 'Linked' : 'مربوطة'}
                  </span>
                </div>
              </div>

              {/* RIGHT: Compiler Telemetry + Fusion/Dismantle (3 cols) */}
              <div className="xl:col-span-3 rounded-xl bg-[#080F1E] border border-white/15 p-3.5 flex flex-col justify-between gap-3">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#050914] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setRightTab('compile')}
                      className={`py-1.5 rounded-md text-[11px] font-black cursor-pointer ${
                        rightTab === 'compile'
                          ? 'bg-[#38BDF8] text-[#06101E]'
                          : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {isEn ? 'Compiler' : 'التصريف والبناء'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightTab('merge_dismantle')}
                      className={`py-1.5 rounded-md text-[11px] font-black cursor-pointer ${
                        rightTab === 'merge_dismantle'
                          ? 'bg-[#E6B85C] text-[#06101E]'
                          : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {isEn ? 'Merge & Dismantle' : 'دمج وتفكيك'}
                    </button>
                  </div>

                  {notice && (
                    <div
                      className={`p-2.5 rounded-lg text-[11px] font-bold ${
                        notice.ok
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-200 border border-rose-500/40'
                      }`}
                    >
                      {notice.text}
                    </div>
                  )}

                  {rightTab === 'compile' ? (
                    <div className="space-y-2.5">
                      {!compilation.ok ? (
                        <div className="p-3 rounded-xl bg-rose-950/45 border border-rose-500/55 text-rose-200 text-xs space-y-1.5">
                          <div className="font-black flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                            <span>
                              {compilation.isUnstable
                                ? isEn
                                  ? 'Unstable Element Mix!'
                                  : 'تفاعل عنصري غير مستقر!'
                                : isEn
                                ? 'Compiler Error'
                                : 'خطأ في المخطط'}
                            </span>
                          </div>
                          <p className="leading-relaxed text-[11px]">
                            {isEn ? compilation.errorEn : compilation.errorAr}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2 text-xs tabular-nums">
                          <div className="p-2.5 rounded-lg bg-[#0D1A2B] border border-emerald-500/40 flex items-center justify-between">
                            <span className="text-[#94A3B8]">{isEn ? 'Stability' : 'الاستقرار'}</span>
                            <span className="font-black text-emerald-300 flex items-center gap-1">
                              <Shield className="w-3.5 h-3.5" />
                              {compilation.hasStabilizer
                                ? lckStat >= 25 && !compilation.stabilizerRef
                                  ? isEn ? `LCK ${lckStat} Stabilized` : `ثبات بالحظ (${lckStat})`
                                  : isEn ? 'Stabilized' : 'مستقر بمُثبّت'
                                : isEn ? 'Stable' : 'مستقر'}
                            </span>
                          </div>

                          {compilation.warningAr && (
                            <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-400/35 text-[11px] text-amber-200">
                              {isEn ? compilation.warningEn : compilation.warningAr}
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="p-2 rounded-lg bg-white/5">
                              <div className="text-[10px] text-[#94A3B8]">{isEn ? 'Damage' : 'الضرر'}</div>
                              <div className="font-mono font-black text-[#E6B85C]">{compilation.damage}</div>
                            </div>
                            <div className="p-2 rounded-lg bg-white/5">
                              <div className="text-[10px] text-[#94A3B8]">{isEn ? 'Radius' : 'المدى'}</div>
                              <div className="font-mono font-black text-[#38BDF8]">{compilation.radius}m</div>
                            </div>
                            <div className="p-2 rounded-lg bg-white/5">
                              <div className="text-[10px] text-[#94A3B8]">{isEn ? 'Cooldown' : 'التبريد'}</div>
                              <div className="font-mono font-black text-white">{compilation.cooldownSec}s</div>
                            </div>
                            <div className="p-2 rounded-lg bg-white/5">
                              <div className="text-[10px] text-[#94A3B8]">{isEn ? 'Cost' : 'التكلفة'}</div>
                              <div className="font-mono font-black text-[#A78BFA]">
                                {compilation.manaCost}M{compilation.staminaCost > 10 ? `+${compilation.staminaCost}S` : ''}
                              </div>
                            </div>
                          </div>

                          <p className="text-[11px] text-[#CBD5E1] leading-relaxed">
                            {isEn ? compilation.descriptionEn : compilation.descriptionAr}
                          </p>
                        </div>
                      )}

                      <div className="space-y-1.5 pt-2 border-t border-white/10">
                        <div className="text-[11px] font-bold text-[#94A3B8]">
                          {isEn ? 'Equip Compiled Skill To Active Deck Slot:' : 'تجهيز المهارة الناتجة في خانة الطقم النشط:'}
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {(['Q', 'R', 'Z', 'X'] as const).map((k, idx) => {
                            const locked = idx + 1 > profile.unlockedSkillSlots;
                            return (
                              <button
                                key={k}
                                type="button"
                                disabled={locked}
                                onClick={() => setTargetSlot(idx as 0 | 1 | 2 | 3)}
                                className={`py-1.5 rounded-lg text-xs font-black border cursor-pointer disabled:opacity-35 ${
                                  targetSlot === idx
                                    ? 'bg-[#E6B85C] text-[#06101E] border-[#FDE68A]'
                                    : 'bg-white/5 text-[#CBD5E1] border-white/10'
                                }`}
                              >
                                [{k}]
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="p-2.5 rounded-xl bg-[#0A1120] border border-[#C084FC]/35 space-y-2">
                        <div className="text-xs font-black text-[#C084FC] flex items-center gap-1.5">
                          <GitMerge className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Merge 2 Skill Graphs' : 'دمج مخططَي مهارتين'}</span>
                        </div>
                        <select
                          value={mergeA}
                          onChange={(e) => setMergeA(e.target.value as PowerId)}
                          className="w-full px-2 py-1.5 rounded-lg bg-[#050914] border border-white/15 text-[11px] text-white"
                        >
                          {profile.unlockedPowers.map((id) => {
                            const d = resolvePowerDef(id, profile.customSkills);
                            return (
                              <option key={id} value={id}>
                                {trEntity(language, d.id, d.name)}
                              </option>
                            );
                          })}
                        </select>
                        <select
                          value={mergeB}
                          onChange={(e) => setMergeB(e.target.value as PowerId)}
                          className="w-full px-2 py-1.5 rounded-lg bg-[#050914] border border-white/15 text-[11px] text-white"
                        >
                          {profile.unlockedPowers.map((id) => {
                            const d = resolvePowerDef(id, profile.customSkills);
                            return (
                              <option key={id} value={id}>
                                {trEntity(language, d.id, d.name)}
                              </option>
                            );
                          })}
                        </select>
                        <button
                          type="button"
                          onClick={handleMergeGraphs}
                          className="w-full py-1.5 rounded-lg bg-[#C084FC] text-[#06101E] text-xs font-black cursor-pointer"
                        >
                          {isEn ? 'Merge Into Canvas' : 'دمج داخل المحرر'}
                        </button>
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#0A1120] border border-[#F59E0B]/35 space-y-2">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black text-[#F59E0B] flex items-center gap-1.5">
                            <Scissors className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Dismantle Skills' : 'تفكيك لاستخراج العقد'}</span>
                          </span>
                          <span className="text-[10px] font-mono text-[#FDE047] tabular-nums">
                            {dismantleGoldCost}G
                          </span>
                        </div>

                        <div className="text-[10px] text-[#94A3B8] flex items-center gap-1">
                          <Eye className="w-3 h-3 text-[#2DD4BF] shrink-0" />
                          <span>
                            {hasEyeOfTruth
                              ? isEn
                                ? `Eye of Truth + LCK (${lckStat}) discount active (${dismantleGoldCost}G)!`
                                : `تخفيض «عين الحقيقة» والحظ (${lckStat}) مفعّل (${dismantleGoldCost} ذهب)!`
                              : isEn
                              ? `Unlock Eye of Truth + raise LCK to cut fee (${dismantleGoldCost}G).`
                              : `امتلاك «عين الحقيقة» ورفع الحظ يخفضان التكلفة (${dismantleGoldCost} ذهب).`}
                          </span>
                        </div>

                        <div className="max-h-36 overflow-y-auto space-y-1.5 pe-1">
                          {profile.unlockedPowers.map((pid) => {
                            const d = resolvePowerDef(pid, profile.customSkills);
                            const cannot = profile.unlockedPowers.length <= 1;
                            return (
                              <div
                                key={pid}
                                className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-[#050914] border border-white/10"
                              >
                                <span className="text-[11px] font-bold text-white truncate">
                                  {trEntity(language, d.id, d.name)}
                                </span>
                                <button
                                  type="button"
                                  disabled={cannot}
                                  onClick={() => handleDismantle(pid)}
                                  className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/35 disabled:opacity-35 text-rose-200 text-[10px] font-black shrink-0 cursor-pointer"
                                >
                                  {isEn ? 'Dismantle' : 'تفكيك'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    disabled={!compilation.ok}
                    onClick={handleCompile}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 tabular-nums ${
                      compilation.ok
                        ? 'bg-[#38BDF8] hover:brightness-110 text-[#06101E] cursor-pointer shadow-lg'
                        : 'bg-white/10 text-white/40 cursor-not-allowed'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {isEn
                        ? `Compile & Forge (${forgeGoldCost}G)`
                        : `تصريف وتجسيد (${forgeGoldCost} ذهب)`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COMBAT STANCES & MOVEMENT NODE COMPOSER */}
        {workbenchTab === 'stances' && (
          <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
            {/* Presets & Target Stance Slot */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#090F1E] border border-white/10">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#94A3B8] me-1">
                  {isEn ? 'Stance Templates:' : 'قوالب سريعة:'}
                </span>
                {DEFAULT_MARTIAL_COMBOS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => loadStancePreset(p, true)}
                    className="px-2.5 py-1 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-[11px] font-bold text-[#F8FAFC] cursor-pointer"
                  >
                    {isEn ? p.nameEn : p.nameAr}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                {([0, 1, 2] as const).map((sIdx) => (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={() => setStanceTargetSlot(sIdx)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer ${
                      stanceTargetSlot === sIdx
                        ? 'bg-[#E6B85C] text-[#06101E] border-[#FDE68A]'
                        : 'bg-[#0C1426] text-[#CBD5E1] border-white/10'
                    }`}
                  >
                    [{sIdx + 1}] {isEn ? `Stance ${sIdx + 1}` : `وضعية ${sIdx + 1}`}
                  </button>
                ))}
              </div>
            </div>

            {stanceNotice && (
              <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-bold text-emerald-200">
                {stanceNotice}
              </div>
            )}

            {/* Live Compiled Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-3.5 rounded-xl bg-[#0D1A2B] border border-[#38BDF8]/35 text-xs tabular-nums">
              <div>
                <div className="text-[10px] text-[#94A3B8]">{isEn ? 'Damage Mult' : 'مضاعف الضرر'}</div>
                <div className="font-mono font-black text-base text-[#E6B85C]">×{compiledStance.damageMult}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#94A3B8]">{isEn ? 'Stamina / Mana' : 'التكلفة'}</div>
                <div className="font-mono font-black text-base text-[#FBBF24]">
                  {compiledStance.staminaCost} {isEn ? 'ST' : 'تحمل'}
                  {compiledStance.manaCost > 0 ? ` + ${compiledStance.manaCost}M` : ''}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#94A3B8]">
                  {isEn ? 'Startup / Active / Rec' : 'بداية / نشاط / تعافٍ'}
                </div>
                <div className="font-mono font-black text-sm text-[#38BDF8]">
                  {Math.round(compiledStance.startupSec * 1000)} / {Math.round(compiledStance.activeSec * 1000)} /{' '}
                  {Math.round(compiledStance.recoverySec * 1000)}ms
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#94A3B8]">{isEn ? 'Reach & Speed' : 'المدى والسرعة'}</div>
                <div className="font-mono font-black text-sm text-[#34D399]">
                  ×{compiledStance.reachMult} · ×{compiledStance.speedMult}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                {compiledStance.spin360 && (
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-bold flex items-center gap-0.5">
                    <RotateCw className="w-3 h-3" /> 360°
                  </span>
                )}
                {compiledStance.canFrameCancel && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 font-bold">
                    Cancel +35%
                  </span>
                )}
                {compiledStance.guardBreak && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 font-bold">
                    {isEn ? 'Guard Break' : 'كسر دفاع'}
                  </span>
                )}
              </div>
            </div>

            {/* Names + Optional Mental Skill */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#CBD5E1]">{isEn ? 'Arabic Name' : 'اسم الوضعية (عربي)'}</span>
                <input
                  type="text"
                  maxLength={28}
                  value={stanceNameAr}
                  onChange={(e) => setStanceNameAr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#070B14] border border-white/15 text-xs text-white font-bold"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#CBD5E1]">{isEn ? 'English Name' : 'اسم الوضعية (إنجليزي)'}</span>
                <input
                  type="text"
                  maxLength={28}
                  value={stanceNameEn}
                  onChange={(e) => setStanceNameEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#070B14] border border-white/15 text-xs text-white font-bold"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#CBD5E1]">
                  {isEn ? 'Mental Skill Infusion' : 'دمج مهارة ذهنية (اختياري)'}
                </span>
                <select
                  value={stanceMentalId || ''}
                  onChange={(e) => setStanceMentalId((e.target.value || undefined) as MentalSkillId | undefined)}
                  className="w-full px-3 py-2 rounded-xl bg-[#070B14] border border-white/15 text-xs text-white font-bold cursor-pointer"
                >
                  <option value="">{isEn ? 'Pure Physical (0 Mana)' : 'جسدية خالصة (0 مانا)'}</option>
                  {profile.unlockedMentalSkills.map((mId) => {
                    const def = MENTAL_SKILLS_MAP[mId];
                    if (!def) return null;
                    return (
                      <option key={mId} value={mId}>
                        {isEn ? def.nameEn : def.nameAr} (+14 MP)
                      </option>
                    );
                  })}
                </select>
              </label>
            </div>

            {/* Body Parts + Kinetics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#38BDF8]">
                  <Swords className="w-4 h-4" />
                  <span>{isEn ? '1. Body Part Node (1–15)' : '1. عقدة الجسد أو الحاسة (1–15)'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pe-1">
                  {BODY_PARTS_LIST.map((part) => {
                    const active = stanceBodyPart === part.id;
                    const lv = profile.martialBodyLevels[part.id] || 1;
                    return (
                      <button
                        key={part.id}
                        type="button"
                        onClick={() => setStanceBodyPart(part.id)}
                        className={`p-2.5 rounded-xl border text-start cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#38BDF8]/18 border-[#38BDF8] text-white'
                            : 'bg-[#090F1E] border-white/10 text-[#CBD5E1] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-xs font-bold">
                          <span className="truncate">
                            {part.index}. {isEn ? part.nameEn : part.nameAr}
                          </span>
                          <span className="text-[10px] font-mono text-[#34D399]">Lv.{lv}</span>
                        </div>
                        <div className="text-[10px] text-[#94A3B8] truncate mt-0.5">
                          {isEn ? part.perkEn : part.perkAr}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-black text-[#E6B85C]">
                  <span className="flex items-center gap-1.5">
                    <Flame className="w-4 h-4" />
                    <span>
                      {isEn ? '2. Kinetic Modifiers (1–3 of 13)' : '2. المحركات الحركية (1–3 من 13)'}
                    </span>
                  </span>
                  <span className="font-mono text-[#FDE68A]">{stanceModifiers.length}/3</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pe-1">
                  {KINETIC_MODIFIERS_LIST.map((mod) => {
                    const active = stanceModifiers.includes(mod.id);
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => toggleStanceModifier(mod.id)}
                        className={`p-2.5 rounded-xl border text-start cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#E6B85C]/18 border-[#E6B85C] text-white'
                            : 'bg-[#090F1E] border-white/10 text-[#CBD5E1] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-xs font-bold">
                          <span className="truncate">
                            {mod.index}. {isEn ? mod.nameEn : mod.nameAr}
                          </span>
                          <span className="text-[10px] font-mono text-[#FBBF24]">×{mod.damageMult}</span>
                        </div>
                        <div className="text-[10px] text-[#94A3B8] truncate mt-0.5">
                          {isEn ? mod.descEn : mod.descAr}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
              <span className="text-xs text-[#94A3B8]">
                {isEn
                  ? `Saves into Stance ${stanceTargetSlot + 1}/3 — shapes Normal Attack, Stance Strike & Movement.`
                  : `يُحفظ في الوضعية ${stanceTargetSlot + 1}/3 — يشكّل الهجوم العادي، ضربة الوضعية، وسرعة الحركة.`}
              </span>
              <button
                type="button"
                onClick={handleSaveStance}
                className="system-btn-primary px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isEn ? 'Compile & Equip Stance' : 'تركيب وتجهيز الوضعية'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
