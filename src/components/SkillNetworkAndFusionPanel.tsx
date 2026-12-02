import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Crown,
  Edit3,
  GitBranch,
  Lock,
  Maximize2,
  Plus,
  RotateCcw,
  Scissors,
  ShoppingBag,
  Sparkles,
  Trash2,
  Workflow,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AppLanguage,
  CombatDeckSlot,
  PlayerProfile,
  PowerId,
  PowerSlots,
  SkillRuneId,
} from '../types/game';
import {
  CORE_POWER_LIST,
  ELEMENT_META,
  FUSION_POWER_LIST,
  RANK_META,
  SKILL_NETWORK_NODES,
  SKILL_RUNE_LIST,
  WEAPONS,
  checkPowerRequirements,
  computeSkillNetworkBonuses,
  getNetworkRespecCost,
  getPowerRank,
  resolvePowerDef,
} from '../data/gameCatalog';
import { DEFAULT_MARTIAL_COMBOS } from '../engine/martialNodeEngine';
import { FEATURED_COMBAT_FORGE_RECIPES } from '../data/worldLaws';
import {
  t,
  trDesc,
  trElement,
  trEntity,
  trNode,
  trRankLabel,
  trTagline,
} from '../i18n/translations';

interface SkillNetworkAndFusionPanelProps {
  profile: PlayerProfile;
  language: AppLanguage;
  onUnlockOrEquipPower: (
    powerId: PowerId,
    slotIndex?: 0 | 1 | 2 | 3,
    deckIndex?: 0 | 1 | number | string
  ) => { ok: boolean; message: string };
  onSetActiveSkillDeck: (deckIndex: 0 | 1) => void;
  onSelectCombatDeck?: (deckIdOrIdx: string | number) => void;
  onCreateCombatDeck?: (customName?: string) => { ok: boolean; deckId?: string; message: string };
  onRenameCombatDeck?: (deckId: string, name: string) => void;
  onDeleteCombatDeck?: (deckId: string) => boolean;
  onSetCombatDeckStance?: (deckId: string, stanceId: string) => void;
  onUpgradePower: (powerId: PowerId) => { ok: boolean; message: string };
  onUnlockOrEquipRune: (powerId: PowerId, runeId: SkillRuneId) => { ok: boolean; message: string };
  onUnlockNetworkNode: (nodeId: string) => { ok: boolean; message: string };
  onRespecNetworkNodes: () => { ok: boolean; message: string };
  onFusePowers: (fusionId: PowerId) => { ok: boolean; message: string };
  onRenameCustomSkill: (powerId: PowerId, newName: string) => { ok: boolean; message: string };
  onOpenBlueprintEditor?: (powerId?: PowerId) => void;
  onDismantleSkill?: (powerId: PowerId) => { ok: boolean; message: string };
  onNavigateStore?: () => void;
  onShowToast: (msg: string) => void;
}

type PanelSubTab = 'slots' | 'network' | 'fusion';
type BranchFilter = 'all' | 'core' | 'fury' | 'haste' | 'ether' | 'fusion';

const BRANCH_COLORS: Record<string, string> = {
  core: '#E6B85C',
  fury: '#F97316',
  haste: '#38BDF8',
  ether: '#818CF8',
  fusion: '#C084FC',
};

export const SkillNetworkAndFusionPanel: React.FC<SkillNetworkAndFusionPanelProps> = ({
  profile,
  language,
  onUnlockOrEquipPower,
  onSetActiveSkillDeck,
  onSelectCombatDeck,
  onCreateCombatDeck,
  onRenameCombatDeck,
  onDeleteCombatDeck,
  onSetCombatDeckStance,
  onUpgradePower,
  onUnlockOrEquipRune,
  onUnlockNetworkNode,
  onRespecNetworkNodes,
  onFusePowers,
  onRenameCustomSkill,
  onOpenBlueprintEditor,
  onDismantleSkill,
  onNavigateStore,
  onShowToast,
}) => {
  const isEn = language === 'en';
  const [subTab, setSubTab] = useState<PanelSubTab>('slots');

  const combatDecks: CombatDeckSlot[] = useMemo(() => {
    if (profile.avatar.combatDecks && profile.avatar.combatDecks.length > 0) {
      return profile.avatar.combatDecks;
    }
    return [
      {
        id: 'deck_1',
        name: isEn ? 'Deck 1' : 'طقم 1',
        powerSlots: profile.avatar.powerSlots,
      },
      {
        id: 'deck_2',
        name: isEn ? 'Deck 2' : 'طقم 2',
        powerSlots: profile.avatar.secondaryPowerSlots || profile.avatar.powerSlots,
      },
    ];
  }, [profile.avatar.combatDecks, profile.avatar.powerSlots, profile.avatar.secondaryPowerSlots, isEn]);

  const [editingDeckId, setEditingDeckId] = useState<string>(
    profile.avatar.activeCombatDeckId || combatDecks[0]?.id || 'deck_1'
  );
  const [deckRenameDraft, setDeckRenameDraft] = useState<string | null>(null);
  const [activeSlotIndex, setActiveSlotIndex] = useState<0 | 1 | 2 | 3>(0);

  // Constellation pan/zoom/filter state
  const [branchFilter, setBranchFilter] = useState<BranchFilter>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    SKILL_NETWORK_NODES[0]?.id || 'node_core_awakening'
  );
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragPanRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Combat-Forged rename state
  const [renameTargetId, setRenameTargetId] = useState<PowerId | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const activeEditingDeck =
    combatDecks.find((d) => d.id === editingDeckId) || combatDecks[0];
  const currentDeckSlots: PowerSlots = activeEditingDeck.powerSlots;
  const currentSlotPowerId = currentDeckSlots[activeSlotIndex];

  const availableStances = useMemo(() => {
    const map = new Map(DEFAULT_MARTIAL_COMBOS.map((m) => [m.id, m]));
    for (const c of profile.customMartialCombos || []) {
      map.set(c.id, c);
    }
    return Array.from(map.values());
  }, [profile.customMartialCombos]);

  const networkBonuses = useMemo(
    () => computeSkillNetworkBonuses(profile.unlockedNetworkNodes),
    [profile.unlockedNetworkNodes]
  );

  const networkRespecCost = getNetworkRespecCost(profile.unlockedNetworkNodes);
  const selectedNode =
    SKILL_NETWORK_NODES.find((n) => n.id === selectedNodeId) || SKILL_NETWORK_NODES[0];

  const ownedSkills = useMemo(() => {
    const defs = profile.unlockedPowers.map((id) => resolvePowerDef(id, profile.customSkills));
    const unique = new Map<string, ReturnType<typeof resolvePowerDef>>();
    for (const d of defs) unique.set(d.id, d);
    return Array.from(unique.values());
  }, [profile.unlockedPowers, profile.customSkills]);

  const unownedCoreCount = useMemo(
    () => CORE_POWER_LIST.filter((p) => !profile.unlockedPowers.includes(p.id)).length,
    [profile.unlockedPowers]
  );

  const slotKeys = ['[Q]', '[R]', '[Z]', '[X]'];

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[data-node-btn="true"]')) return;
    dragPanRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragPanRef.current.active) return;
    const dx = e.clientX - dragPanRef.current.startX;
    const dy = e.clientY - dragPanRef.current.startY;
    setPan({
      x: Math.max(-240, Math.min(240, dragPanRef.current.origX + dx)),
      y: Math.max(-200, Math.min(200, dragPanRef.current.origY + dy)),
    });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragPanRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    setZoom((z) => Math.max(0.65, Math.min(2.2, Number((z + delta).toFixed(2)))));
  };

  const branchItems: { id: BranchFilter; label: string }[] = [
    { id: 'all', label: isEn ? 'All (33)' : 'الكل (33)' },
    { id: 'core', label: isEn ? 'Core' : 'المركز' },
    { id: 'fury', label: isEn ? 'Fury' : 'الضراوة' },
    { id: 'haste', label: isEn ? 'Chrono' : 'الزمن' },
    { id: 'ether', label: isEn ? 'Ether' : 'الأثير' },
    { id: 'fusion', label: isEn ? 'Fusion' : 'الدمج' },
  ];

  return (
    <div className="space-y-4">
      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 max-w-full">
          <button
            type="button"
            onClick={() => setSubTab('slots')}
            className={`px-3.5 py-2 rounded-lg text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              subTab === 'slots'
                ? 'bg-[#38BDF8] text-[#06101E]'
                : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{isEn ? 'Skill Decks & Runes' : 'أطقم المهارات والرنّات'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('network')}
            className={`px-3.5 py-2 rounded-lg text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              subTab === 'network'
                ? 'bg-[#E6B85C] text-[#06101E]'
                : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'Giant Constellation (33 Nodes)' : 'الشبكة النجمية العملاقة (33 عقدة)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('fusion')}
            className={`px-3.5 py-2 rounded-lg text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              subTab === 'fusion'
                ? 'bg-[#C084FC] text-[#06101E]'
                : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isEn ? 'Fusion & Synthesis' : 'مختبر الدمج والابتكار'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenBlueprintEditor && (
            <button
              type="button"
              onClick={() => onOpenBlueprintEditor()}
              className="px-3 py-1.5 rounded-lg border border-purple-400/45 bg-purple-500/15 hover:bg-purple-500/25 text-xs font-black text-purple-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Workflow className="w-3.5 h-3.5 text-purple-300" />
              <span>{isEn ? 'Node Workbench' : 'محرر العقد الموحد'}</span>
            </button>
          )}
          {onNavigateStore && (
            <button
              type="button"
              onClick={onNavigateStore}
              className="px-3 py-1.5 rounded-lg border border-[#E6B85C]/40 bg-[#E6B85C]/10 hover:bg-[#E6B85C]/20 text-xs font-bold text-[#FDE047] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>
                {isEn
                  ? `Buy Skills & Slots in Store (${unownedCoreCount})`
                  : `شراء المهارات والخانات بالمتجر (${unownedCoreCount})`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* SUBTAB 1: DECK SLOTS & OWNED SKILLS */}
      {subTab === 'slots' && (
        <div className="space-y-4">
          {/* 4-6 Combat Decks + Bound Combat Stance Switcher */}
          <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {combatDecks.map((deck, dIdx) => {
                  const selected = activeEditingDeck.id === deck.id;
                  const liveActive =
                    (profile.avatar.activeCombatDeckId || combatDecks[0]?.id) === deck.id;
                  return (
                    <button
                      key={deck.id}
                      type="button"
                      onClick={() => {
                        setEditingDeckId(deck.id);
                        setDeckRenameDraft(null);
                        if (onSelectCombatDeck) {
                          onSelectCombatDeck(deck.id);
                        } else {
                          onSetActiveSkillDeck(dIdx === 1 ? 1 : 0);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                        selected
                          ? 'bg-[#38BDF8] text-[#06101E]'
                          : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                      }`}
                    >
                      <span>{deck.name}</span>
                      {liveActive && (
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded ${
                            selected
                              ? 'bg-[#06101E]/20 text-[#06101E]'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {isEn ? 'Active' : 'نشط'}
                        </span>
                      )}
                    </button>
                  );
                })}
                {onCreateCombatDeck && combatDecks.length < 6 && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = onCreateCombatDeck();
                      onShowToast(res.message);
                      if (res.ok && res.deckId) {
                        setEditingDeckId(res.deckId);
                        onSelectCombatDeck?.(res.deckId);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-dashed border-[#E6B85C]/50 bg-[#E6B85C]/10 hover:bg-[#E6B85C]/20 text-[#FDE047] text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isEn ? 'New Deck' : 'طقم جديد'} ({combatDecks.length}/6)</span>
                  </button>
                )}
              </div>
              <span className="text-xs text-[#94A3B8] tabular-nums">
                {isEn
                  ? `Active Slots: ${profile.unlockedSkillSlots} / 4`
                  : `الخانات المفتوحة: ${profile.unlockedSkillSlots} / 4`}
              </span>
            </div>

            {/* Selected Deck Metadata: Rename + Delete + Bound Combat Stance */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {deckRenameDraft !== null ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={deckRenameDraft}
                      onChange={(e) => setDeckRenameDraft(e.target.value)}
                      maxLength={24}
                      className="px-2.5 py-1 rounded-lg bg-[#080D18] border border-[#38BDF8]/50 text-white text-xs w-40"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (deckRenameDraft.trim()) {
                          onRenameCombatDeck?.(activeEditingDeck.id, deckRenameDraft.trim());
                          onShowToast(isEn ? 'Deck renamed!' : 'تم تحديث اسم الطقم!');
                        }
                        setDeckRenameDraft(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#38BDF8] text-[#06101E] font-black cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDeckRenameDraft(activeEditingDeck.name)}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#CBD5E1] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{isEn ? 'Rename Deck' : 'تسمية الطقم'}</span>
                  </button>
                )}

                {onDeleteCombatDeck && combatDecks.length > 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      const fallback = combatDecks.find((d) => d.id !== activeEditingDeck.id);
                      const ok = onDeleteCombatDeck(activeEditingDeck.id);
                      if (ok) {
                        if (fallback) setEditingDeckId(fallback.id);
                        onShowToast(isEn ? 'Deck deleted.' : 'تم حذف الطقم.');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{isEn ? 'Delete' : 'حذف'}</span>
                  </button>
                )}
              </div>

              {onSetCombatDeckStance && (
                <label className="flex items-center gap-2 text-[#CBD5E1]">
                  <span className="text-[11px] font-bold text-[#E6B85C]">
                    {isEn ? 'Bound Stance:' : 'وضعية القتال المرتبطة:'}
                  </span>
                  <select
                    value={activeEditingDeck.stanceId || ''}
                    onChange={(e) => {
                      onSetCombatDeckStance(activeEditingDeck.id, e.target.value);
                      onShowToast(
                        isEn
                          ? 'Bound Combat Stance updated for this deck!'
                          : 'تم ربط وضعية القتال بهذا الطقم!'
                      );
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#080D18] border border-white/15 text-xs font-bold text-white"
                  >
                    <option value="">{isEn ? 'Keep Current Stance' : 'الإبقاء على الوضعية الحالية'}</option>
                    {availableStances.map((st) => (
                      <option key={st.id} value={st.id}>
                        {isEn ? st.nameEn : st.nameAr}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {([0, 1, 2, 3] as const).map((idx) => {
                const locked = idx >= profile.unlockedSkillSlots;
                const pId = currentDeckSlots[idx];
                const def = resolvePowerDef(pId, profile.customSkills);
                const selected = activeSlotIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={locked}
                    onClick={() => setActiveSlotIndex(idx)}
                    className={`p-3 rounded-xl border text-start transition-colors ${
                      locked
                        ? 'border-white/10 bg-black/30 opacity-55 cursor-not-allowed'
                        : selected
                        ? 'border-[#38BDF8] bg-[#38BDF8]/15'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
                      <span>{slotKeys[idx]}</span>
                      {locked ? <Lock className="w-3 h-3" /> : <span>#{idx + 1}</span>}
                    </div>
                    <div className="text-xs font-black text-white mt-1 truncate">
                      {locked
                        ? isEn
                          ? 'Unlock in Store'
                          : 'تُفتح بالمتجر'
                        : trEntity(language, def.id, def.name)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Owned Rune Selector for Currently Highlighted Skill */}
          <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-black text-white">
                {isEn ? 'Socket Rune on Selected Slot Skill:' : 'تركيب رونة على مهارة الخانة المحددة:'}{' '}
                <span className="text-[#38BDF8]">
                  {trEntity(
                    language,
                    currentSlotPowerId,
                    resolvePowerDef(currentSlotPowerId, profile.customSkills).name
                  )}
                </span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SKILL_RUNE_LIST.filter((r) => profile.unlockedRunes.includes(r.id)).map((r) => {
                const equipped = (profile.equippedRunes[currentSlotPowerId] || 'standard') === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onShowToast(onUnlockOrEquipRune(currentSlotPowerId, r.id).message)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                      equipped
                        ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                    }`}
                  >
                    {trEntity(language, r.id, r.name)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Owned Skills Grid (Equip / Upgrade Lv 1-5) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ownedSkills.map((p) => {
              const level = profile.powerLevels[p.id] ?? 1;
              const rank = getPowerRank(p.id, level, profile.customSkills);
              const rankMeta = RANK_META[rank];
              const req = checkPowerRequirements(p, profile.avatar.stats, profile.level, language);
              const isEquippedInSlot = currentSlotPowerId === p.id;
              const upgGold = level * (p.isFusion ? 320 : 220);

              return (
                <div
                  key={p.id}
                  className={`isekai-card h-full min-w-0 p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                    isEquippedInSlot ? 'border-[#38BDF8] bg-[#38BDF8]/8' : 'border-white/10'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-[#94A3B8]">
                          {trTagline(language, p.id, p.tagline)} · Lv.{level} ·{' '}
                          <span style={{ color: rankMeta.color }} className="font-bold">
                            {trRankLabel(language, rank, rankMeta.label)}
                          </span>
                        </div>
                        <div className="text-sm font-black text-white">
                          {trEntity(language, p.id, p.name)}
                        </div>
                      </div>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 mt-1"
                        style={{ backgroundColor: p.color }}
                      />
                    </div>
                    <p className="text-xs text-[#94A3B8] line-clamp-2">
                      {trDesc(language, p.id, p.description)}
                    </p>
                    {!req.met && (
                      <div className="text-[11px] text-amber-300">
                        {isEn ? 'Requirements unmet:' : 'شروط غير مكتملة:'}{' '}
                        {req.missingLabels.join(' · ')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!req.met}
                      onClick={() =>
                        onShowToast(
                          onUnlockOrEquipPower(p.id, activeSlotIndex, activeEditingDeck.id).message
                        )
                      }
                      className={`flex-1 min-w-0 truncate py-1.5 px-3 rounded-lg text-xs font-black disabled:opacity-45 ${
                        isEquippedInSlot
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                          : 'bg-[#38BDF8] text-[#06101E]'
                      }`}
                    >
                      {isEquippedInSlot
                        ? isEn
                          ? `Equipped in ${slotKeys[activeSlotIndex]}`
                          : `مجهّزة في ${slotKeys[activeSlotIndex]}`
                        : isEn
                        ? `Assign to ${slotKeys[activeSlotIndex]}`
                        : `تعيين في ${slotKeys[activeSlotIndex]}`}
                    </button>

                    {level < 5 && (
                      <button
                        type="button"
                        onClick={() => onShowToast(onUpgradePower(p.id).message)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-bold text-white whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5 text-[#FDE047]" />
                        <span className="font-mono tabular-nums">{upgGold}G</span>
                      </button>
                    )}

                    {onOpenBlueprintEditor && (
                      <button
                        type="button"
                        onClick={() => onOpenBlueprintEditor(p.id)}
                        title={isEn ? 'Open in Blueprint Editor' : 'فتح وتعديل في محرر العقد Blueprint'}
                        className="px-2.5 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/35 text-xs font-bold text-purple-200 whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer"
                      >
                        <Workflow className="w-3.5 h-3.5 text-purple-300" />
                      </button>
                    )}

                    {onDismantleSkill && profile.unlockedPowers.length > 1 && (p.id as string) !== 'vitality_root' && (
                      <button
                        type="button"
                        onClick={() => onShowToast(onDismantleSkill(p.id).message)}
                        title={isEn ? 'Dismantle into Blueprint Nodes (Gold)' : 'تفكيك المهارة إلى عقد Blueprint (ذهب)'}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-bold text-rose-200 whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer"
                      >
                        <Scissors className="w-3.5 h-3.5 text-rose-300" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 2: PAN & ZOOM 33-NODE CONSTELLATION */}
      {subTab === 'network' && (
        <div className="space-y-4">
          {/* Summary + Paid Gold Respec */}
          <div className="isekai-card p-3.5 rounded-xl border border-[#E6B85C]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 tabular-nums">
              <span className="text-[#CBD5E1]">
                {isEn ? 'Nodes:' : 'العقد المفتوحة:'}{' '}
                <strong className="text-[#E6B85C] font-mono">
                  {profile.unlockedNetworkNodes.length}/{SKILL_NETWORK_NODES.length}
                </strong>
              </span>
              <span className="text-white/20">·</span>
              <span className="text-[#CBD5E1]">
                DMG <strong className="text-[#38BDF8]">+{Math.round((networkBonuses.dmgMult - 1) * 100)}%</strong>
              </span>
              <span className="text-[#CBD5E1]">
                CDR <strong className="text-[#38BDF8]">-{Math.round(networkBonuses.cdrMult * 100)}%</strong>
              </span>
              <span className="text-[#CBD5E1]">
                Radius <strong className="text-[#38BDF8]">+{Math.round((networkBonuses.radiusMult - 1) * 100)}%</strong>
              </span>
              <span className="text-[#CBD5E1]">
                Fusion <strong className="text-[#C084FC]">+{Math.round((networkBonuses.fusionMult - 1) * 100)}%</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={() => onShowToast(onRespecNetworkNodes().message)}
              className="px-3.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {t(language, 'respecNetwork')} ({networkRespecCost} {t(language, 'gold')})
              </span>
            </button>
          </div>

          {/* Filter & Zoom Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {branchItems.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBranchFilter(b.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 ${
                    branchFilter === b.id
                      ? 'bg-[#38BDF8] text-[#06101E]'
                      : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white border border-white/10"
                title={isEn ? 'Zoom Out' : 'تصغير'}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-mono text-[#CBD5E1] w-12 text-center tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white border border-white/10"
                title={isEn ? 'Zoom In' : 'تكبير'}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1.0);
                  setPan({ x: 0, y: 0 });
                }}
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#CBD5E1] border border-white/10 flex items-center gap-1"
              >
                <Maximize2 className="w-3 h-3" />
                <span>{isEn ? 'Center' : 'توسيط'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Pan & Zoom Star Constellation */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch min-w-0">
            <div
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              onWheel={handleWheelZoom}
              className="lg:col-span-2 min-w-0 relative h-[380px] sm:h-[430px] rounded-2xl border border-[#38BDF8]/25 bg-[#060B16] overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none"
            >
              {/* Transform Layer */}
              <div
                className="absolute inset-0 origin-center"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                }}
              >
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {SKILL_NETWORK_NODES.map((node) => {
                    if (!node.requires) return null;
                    const parent = SKILL_NETWORK_NODES.find((p) => p.id === node.requires);
                    if (!parent) return null;
                    const bothUnlocked =
                      profile.unlockedNetworkNodes.includes(node.id) &&
                      profile.unlockedNetworkNodes.includes(parent.id);
                    const dimmed =
                      branchFilter !== 'all' &&
                      node.branch !== branchFilter &&
                      parent.branch !== branchFilter;
                    return (
                      <line
                        key={`${parent.id}->${node.id}`}
                        x1={parent.x}
                        y1={parent.y}
                        x2={node.x}
                        y2={node.y}
                        stroke={bothUnlocked ? BRANCH_COLORS[node.branch] || '#38BDF8' : '#334155'}
                        strokeWidth={bothUnlocked ? 0.65 : 0.35}
                        strokeOpacity={dimmed ? 0.15 : bothUnlocked ? 0.9 : 0.45}
                      />
                    );
                  })}
                </svg>

                {SKILL_NETWORK_NODES.map((node) => {
                  const unlocked = profile.unlockedNetworkNodes.includes(node.id);
                  const canUnlock =
                    !unlocked &&
                    (!node.requires || profile.unlockedNetworkNodes.includes(node.requires));
                  const isKeystone = node.id.endsWith('_keystone');
                  const isSelected = selectedNode?.id === node.id;
                  const dimmed = branchFilter !== 'all' && node.branch !== branchFilter;
                  const color = BRANCH_COLORS[node.branch] || '#38BDF8';

                  return (
                    <button
                      key={node.id}
                      data-node-btn="true"
                      type="button"
                      onClick={() => setSelectedNodeId(node.id)}
                      title={trNode(language, node.id, 'title', node.title)}
                      style={{
                        left: `${node.x}%`,
                        top: `${node.y}%`,
                        borderColor: unlocked || isSelected ? color : canUnlock ? '#94A3B8' : '#334155',
                        backgroundColor: unlocked ? `${color}30` : '#0B1325',
                        opacity: dimmed ? 0.25 : 1,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center border-2 transition-transform ${
                        isKeystone ? 'w-8 h-8 rotate-45 rounded-lg' : 'w-6 h-6 rounded-full'
                      } ${isSelected ? 'scale-125 ring-2 ring-white z-20' : 'hover:scale-110 z-10'}`}
                    >
                      <span className={isKeystone ? '-rotate-45' : ''}>
                        {unlocked ? (
                          isKeystone ? (
                            <Crown className="w-3.5 h-3.5 text-[#FDE047]" />
                          ) : (
                            <Check className="w-3 h-3 text-white" />
                          )
                        ) : isKeystone ? (
                          <Crown className="w-3 h-3 text-[#64748B]" />
                        ) : (
                          <span
                            className="block w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: canUnlock ? color : '#475569' }}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pointer-events-none absolute bottom-2.5 inset-x-3 flex flex-wrap justify-between gap-2 text-[11px] text-[#64748B]">
                <span>{isEn ? 'Drag to pan · Wheel to zoom' : 'اسحب للتحريك · العجلة للتكبير'}</span>
                <span>{isEn ? 'Crowns = Branch Keystones' : 'التيجان = عقد السيادة الكبرى'}</span>
              </div>
            </div>

            {/* Selected Node Details */}
            {selectedNode && (() => {
              const unlocked = profile.unlockedNetworkNodes.includes(selectedNode.id);
              const parent = selectedNode.requires
                ? SKILL_NETWORK_NODES.find((p) => p.id === selectedNode.requires)
                : null;
              const parentMet = !parent || profile.unlockedNetworkNodes.includes(parent.id);
              return (
                <div className="isekai-card h-full min-w-0 p-4 rounded-2xl border border-white/10 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-black"
                        style={{ color: BRANCH_COLORS[selectedNode.branch] }}
                      >
                        {selectedNode.branch.toUpperCase()}
                      </span>
                      <span className="text-xs font-mono text-[#94A3B8]">
                        {unlocked ? (isEn ? 'ACTIVE' : 'مفعّلة') : isEn ? 'LOCKED' : 'مقفلة'}
                      </span>
                    </div>

                    <h3 className="text-base font-black text-white">
                      {trNode(language, selectedNode.id, 'title', selectedNode.title)}
                    </h3>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">
                      {trNode(language, selectedNode.id, 'description', selectedNode.description)}
                    </p>

                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-[#38BDF8]">
                      {trNode(language, selectedNode.id, 'bonusLabel', selectedNode.bonusLabel)}
                    </div>

                    {parent && (
                      <div className="text-xs text-[#94A3B8]">
                        {isEn ? 'Requires:' : 'يتطلب فتح:'}{' '}
                        <strong className={parentMet ? 'text-emerald-300' : 'text-amber-300'}>
                          {trNode(language, parent.id, 'title', parent.title)}
                        </strong>
                      </div>
                    )}
                  </div>

                  {unlocked ? (
                    <div className="py-2.5 px-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black text-center">
                      {isEn ? 'Node Activated' : 'العقدة مفعّلة في بنائك'}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onShowToast(onUnlockNetworkNode(selectedNode.id).message)}
                      className="system-btn-primary py-2.5 px-4 rounded-xl text-xs font-black w-full"
                    >
                      {isEn ? 'Activate Node' : 'تفعيل العقدة'}: {selectedNode.costGold}G +{' '}
                      {selectedNode.costMarks} {isEn ? 'Marks' : 'وسام'}
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* SUBTAB 3: WORLD COMBAT-FORGED ARTS CODEX & CLASSIC FUSIONS */}
      {subTab === 'fusion' && (
        <div className="space-y-5">
          {/* Live Combat Skill Forging Codex */}
          <div className="isekai-card p-4 sm:p-5 rounded-xl border border-[#F59E0B]/35 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold text-[#F59E0B]">
                  {isEn ? 'LIVE WORLD PHENOMENON' : 'ظاهرة قتالية حية في العالم'}
                </div>
                <h3 className="text-base font-black text-white mt-0.5">
                  {isEn ? 'Combat-Forged Arts Codex (Weapon × Element)' : 'مخطوطة ابتكار المهارات أثناء القتال (سلاح × عنصر)'}
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed max-w-2xl">
                  {isEn
                    ? 'True arts are born in battle, not menus! Chain a Weapon Strike and an Elemental Skill within 1.5s against an enemy (or cast an Elemental Skill while Mana Blade Infusion [Y] is active) to awaken a unique Weapon × Element skill permanently.'
                    : 'الفنون الأسطورية لا تُشترى من قوائم ساكنة بل تولد وسط المعركة! قم بوصل ضربة سلاح ومهارة عنصرية خلال 1.5 ثانية ضد عدو (أو أطلق مهارة عنصرية أثناء تفعيل شحن النصل بالمانا [Y]) لتبتكر مهارة سلاح وعنصر فريدة تُسجّل هنا للأبد.'}
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-[#0A1120] border border-[#E6B85C]/30 text-xs font-mono font-bold text-[#E6B85C] tabular-nums shrink-0">
                {profile.customSkills.length} {isEn ? 'Awakened' : 'مبتكرة'}
              </div>
            </div>

            {/* Discovered Combat-Forged Custom Skills */}
            {profile.customSkills.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="text-xs font-black text-[#34D399]">
                  {isEn ? 'Your Awakened Combat Arts' : 'مهاراتك المبتكرة في ساحات القتال'}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {profile.customSkills.map((cs) => {
                    const elMeta = ELEMENT_META[cs.element];
                    const isRenaming = renameTargetId === cs.id;
                    const equippedInSlot = currentDeckSlots.includes(cs.id);
                    return (
                      <div
                        key={cs.id}
                        className="p-3 rounded-xl bg-[#0A1120] border border-white/15 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">{cs.name}</div>
                          <div className="text-[11px] text-[#94A3B8] truncate">
                            {trElement(language, cs.element, 'label', elMeta.label)} ·{' '}
                            {trTagline(language, cs.id, cs.tagline)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onShowToast(
                                onUnlockOrEquipPower(cs.id, activeSlotIndex, activeEditingDeck.id).message
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                              equippedInSlot
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                                : 'bg-[#38BDF8] text-[#06101E]'
                            }`}
                          >
                            {equippedInSlot
                              ? isEn ? 'Equipped' : 'مجهزة'
                              : `${isEn ? 'Equip' : 'تجهيز'} ${slotKeys[activeSlotIndex]}`}
                          </button>
                          {isRenaming ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                className="w-24 px-2 py-1 rounded bg-black/40 border border-white/20 text-xs text-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  onShowToast(onRenameCustomSkill(cs.id, renameDraft).message);
                                  setRenameTargetId(null);
                                }}
                                className="px-2 py-1 rounded bg-[#38BDF8] text-[#06101E] text-xs font-bold cursor-pointer"
                              >
                                ✓
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setRenameTargetId(cs.id);
                                setRenameDraft(cs.name);
                              }}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#CBD5E1] cursor-pointer"
                              title={isEn ? 'Rename' : 'إعادة تسمية'}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onOpenBlueprintEditor && (
                            <button
                              type="button"
                              onClick={() => onOpenBlueprintEditor(cs.id)}
                              className="p-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 border border-purple-400/35 cursor-pointer"
                              title={isEn ? 'Edit Blueprint' : 'تعديل في محرر Blueprint'}
                            >
                              <Workflow className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onDismantleSkill && profile.unlockedPowers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onShowToast(onDismantleSkill(cs.id).message)}
                              className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/35 cursor-pointer"
                              title={isEn ? 'Dismantle' : 'تفكيك'}
                            >
                              <Scissors className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Featured World Combat-Forged Recipes Discovery Grid */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs font-black text-[#CBD5E1]">
                {isEn ? 'Notable World Weapon × Element Awakenings' : 'وصفات ابتكار مشهورة في العالم (سلاح + عنصر)'}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {FEATURED_COMBAT_FORGE_RECIPES.map((rec) => {
                  const forgeId = `custom_forge_${rec.weaponId}_${rec.element}`;
                  const discovered = profile.customSkills.some((cs) => cs.id === forgeId);
                  const wDef = WEAPONS[rec.weaponId];
                  const wName = wDef ? trEntity(language, wDef.id, wDef.name) : rec.weaponId;
                  const elMeta = ELEMENT_META[rec.element];
                  return (
                    <div
                      key={rec.key}
                      className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                        discovered
                          ? 'bg-[#0C1F1A] border-emerald-500/40'
                          : 'bg-[#090E1B] border-white/10 opacity-85'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-[#E6B85C] truncate">
                          {wName} + {trElement(language, rec.element, 'label', elMeta.label)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-bold shrink-0 ${
                            discovered
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-white/5 text-[#94A3B8]'
                          }`}
                        >
                          {discovered
                            ? isEn ? 'Discovered' : 'مكتشفة'
                            : isEn ? 'Forge in Battle' : 'تُبتكر في القتال'}
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-black text-white">
                          {isEn ? rec.nameEn : rec.nameAr}
                        </div>
                        <p className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">
                          {isEn ? rec.descEn : rec.descAr}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Classic Fusions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {FUSION_POWER_LIST.map((fp) => {
              const unlocked = profile.unlockedPowers.includes(fp.id);
              const pairNames = (fp.fusionPair || [])
                .map((id) => trEntity(language, id, resolvePowerDef(id).name))
                .join(' + ');
              return (
                <div
                  key={fp.id}
                  className="isekai-card h-full min-w-0 p-4 rounded-xl border border-white/10 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="text-[11px] text-[#C084FC] font-bold">{pairNames}</div>
                    <h4 className="text-sm font-black text-white mt-0.5">
                      {trEntity(language, fp.id, fp.name)}
                    </h4>
                    <p className="text-xs text-[#94A3B8] mt-1">
                      {trDesc(language, fp.id, fp.description)}
                    </p>
                  </div>
                  {unlocked ? (
                    <div className="py-1.5 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold text-center">
                      {isEn ? 'Unlocked in Decks' : 'مفتوحة وجاهزة في الأطقم'}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onShowToast(onFusePowers(fp.id).message)}
                      className="py-2 px-3 rounded-lg bg-[#C084FC] text-[#06101E] text-xs font-black"
                    >
                      {isEn ? 'Fuse' : 'دمج'}: {fp.fusionCostGold || 700}G +{' '}
                      {fp.fusionCostMarks || 15} {isEn ? 'Marks' : 'وسام'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
