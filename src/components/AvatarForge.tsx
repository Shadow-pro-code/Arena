import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Brain,
  Check,
  Coins,
  Flame,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Swords,
  User,
  Users,
  Workflow,
} from 'lucide-react';
import type {
  AppLanguage,
  ArmorStyle,
  AuraStyle,
  AvatarConfig,
  BackGearStyle,
  BodyBuild,
  BodyPartId,
  CompanionConfig,
  CompanionOrder,
  CompanionRole,
  CompanionUnlockKind,
  CustomSkillDef,
  HeadStyle,
  IdleStance,
  MaterialFinish,
  MatrixElementId,
  MentalSkillId,
  PlayerProfile,
  PowerId,
  SkillRuneId,
  StatKey,
} from '../types/game';
import {
  ARMOR_SWATCHES,
  GLOW_SWATCHES,
  MATERIAL_FINISH_OPTIONS,
  SKIN_TONES,
  SLASH_COLOR_OPTIONS,
  STAT_BREAKPOINTS_INFO,
  STAT_DEFINITIONS,
  WEAPONS,
  computeFighterDerivedStats,
  computePowerRating,
  getRankLabel,
  getStatRespecCost,
} from '../data/gameCatalog';
import {
  COMPANION_BOND_MAX_LEVEL,
  COMPANION_CONTRACTS,
  MERCENARY_ARCHETYPES,
  SPIRIT_FORMS,
  getCompanionArchetype,
  getCompanionBondUpgradeCost,
  getCompanionCombatScaling,
} from '../data/worldLaws';
import { AvatarPreview3D } from './AvatarPreview3D';
import { SkillNetworkAndFusionPanel } from './SkillNetworkAndFusionPanel';
import { MentalSkillsPanel } from './MentalSkillsPanel';
import { MATRIX_ELEMENTS } from '../data/elementsMatrix';
import {
  t,
  trEntity,
  trFinish,
  trSlashColor,
  trStatBreakpoint,
  trStatDef,
  trTitleLabel,
} from '../i18n/translations';

export type ForgeTab = 'body' | 'head' | 'armor' | 'companion' | 'stats' | 'skills' | 'mental';

interface AvatarForgeProps {
  profile: PlayerProfile;
  language: AppLanguage;
  initialTab?: ForgeTab;
  onSaveAvatar: (avatar: AvatarConfig) => void;
  onEquipTitle: (title: string) => boolean;
  onAllocateStat: (stat: StatKey) => void;
  onRespecStats: () => { ok: boolean; message: string };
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
  onUnlockNetworkNode: (nodeId: string) => { ok: boolean; message: string };
  onRespecNetworkNodes: () => { ok: boolean; message: string };
  onUnlockOrEquipRune: (powerId: PowerId, runeId: SkillRuneId) => { ok: boolean; message: string };
  onFusePowers: (fusionId: PowerId) => { ok: boolean; message: string };
  onRenameCustomSkill: (powerId: PowerId, newName: string) => { ok: boolean; message: string };
  onSaveLoadoutSlot: (slotIdx: 0 | 1 | 2, label?: string) => { ok: boolean; message: string };
  onApplyLoadoutSlot: (slotIdx: 0 | 1 | 2) => { ok: boolean; message: string };
  onUpdateCompanion?: (next: CompanionConfig) => void;
  onUnlockCompanion?: (kind: CompanionUnlockKind, archetypeId?: string) => { ok: boolean; message: string };
  onSelectCompanionArchetype?: (archetypeId: string) => { ok: boolean; message: string };
  onUpgradeCompanionBond?: () => { ok: boolean; message: string };
  onSetCompanionOrder?: (order: CompanionOrder) => void;
  onUnlockOrUpgradeMentalSkill?: (id: MentalSkillId) => { ok: boolean; message: string };
  onToggleManaBreathing?: () => void;
  onToggleEyeOfTruth?: () => void;
  onSetAuraMasteryElement?: (el: MatrixElementId | null) => void;
  onUpgradeMartialBodyPart?: (partId: BodyPartId) => { ok: boolean; message: string };
  onEquipMartialComboSlot?: (slotIdx: 0 | 1 | 2, comboId: string) => void;
  onOpenNodeComposer?: (editComboId?: string, targetSlot?: 0 | 1 | 2) => void;
  onOpenBlueprintEditor?: (powerId?: PowerId) => void;
  onDismantleSkill?: (powerId: PowerId) => { ok: boolean; message: string };
  onOpenAffinityModal?: () => void;
  onNavigateStore?: () => void;
  onStartCombat: () => void;
}

const HEAD_STYLES: { id: HeadStyle; label: string; labelEn: string }[] = [
  { id: 'spiky_hair', label: 'شعر قتالي حاد', labelEn: 'Spiky Fighter Hair' },
  { id: 'knight_helm', label: 'خوذة فارس', labelEn: 'Knight Helm' },
  { id: 'shadow_hood', label: 'قلنسوة ظل', labelEn: 'Shadow Hood' },
  { id: 'war_crown', label: 'تاج حرب', labelEn: 'War Crown' },
  { id: 'tech_visor', label: 'قناع طاقة', labelEn: 'Energy Visor' },
  { id: 'horned_helm', label: 'خوذة قرون', labelEn: 'Horned Helm' },
  { id: 'phoenix_crest', label: 'عرف العنقاء', labelEn: 'Phoenix Crest' },
  { id: 'void_mask', label: 'قناع الهاوية', labelEn: 'Void Mask' },
  { id: 'royal_crown_helm', label: 'تاج الملوك', labelEn: 'Royal Crown Helm' },
];

const ARMOR_STYLES: { id: ArmorStyle; label: string; labelEn: string }[] = [
  { id: 'tunic', label: 'رداء خفيف', labelEn: 'Agile Tunic' },
  { id: 'plate', label: 'درع فولاذي', labelEn: 'Steel Plate' },
  { id: 'mystic', label: 'درع سحري', labelEn: 'Mystic Coat' },
  { id: 'titan_mail', label: 'درع العمالقة', labelEn: 'Titan Mail' },
  { id: 'nomad_cloak', label: 'عباءة الرحّال', labelEn: 'Nomad Cloak' },
  { id: 'dragon_scale', label: 'حراشف التنين', labelEn: 'Dragon Scale' },
  { id: 'arcane_robe', label: 'رداء الأثير', labelEn: 'Arcane Robe' },
  { id: 'paladin_aegis', label: 'درع الحامي', labelEn: 'Paladin Aegis' },
];

const BACK_GEARS: { id: BackGearStyle; label: string; labelEn: string }[] = [
  { id: 'none', label: 'بدون زينة ظهر', labelEn: 'None' },
  { id: 'battle_cape', label: 'عباءة معركة', labelEn: 'Battle Cape' },
  { id: 'energy_wings', label: 'أجنحة طاقة', labelEn: 'Energy Wings' },
  { id: 'back_scabbard', label: 'غمد خلفي', labelEn: 'Back Scabbard' },
  { id: 'flame_halo', label: 'هالة نار', labelEn: 'Flame Halo' },
  { id: 'frost_wings', label: 'أجنحة صقيع', labelEn: 'Frost Wings' },
  { id: 'war_banner', label: 'راية حرب', labelEn: 'War Banner' },
  { id: 'arcane_orbit', label: 'حلقات أثير', labelEn: 'Arcane Orbits' },
];

const AURA_STYLES: { id: AuraStyle; label: string; labelEn: string }[] = [
  { id: 'none', label: 'بدون هالة', labelEn: 'None' },
  { id: 'ember_sparks', label: 'شرارات نار', labelEn: 'Ember Sparks' },
  { id: 'frost_mist', label: 'ضباب جليد', labelEn: 'Frost Mist' },
  { id: 'royal_gold', label: 'بريق ملكي', labelEn: 'Royal Gold' },
  { id: 'void_pulse', label: 'نبض الهاوية', labelEn: 'Void Pulse' },
];

const IDLE_STANCES: { id: IdleStance; label: string; labelEn: string }[] = [
  { id: 'warrior', label: 'وقفة محارب متزن', labelEn: 'Balanced Warrior' },
  { id: 'mage', label: 'وقفة ساحر عائم', labelEn: 'Arcane Caster' },
  { id: 'assassin', label: 'وقفة قاتل منحني', labelEn: 'Agile Assassin' },
];

export const AvatarForge: React.FC<AvatarForgeProps> = ({
  profile,
  language,
  initialTab,
  onSaveAvatar,
  onEquipTitle,
  onAllocateStat,
  onRespecStats,
  onUnlockOrEquipPower,
  onSetActiveSkillDeck,
  onSelectCombatDeck,
  onCreateCombatDeck,
  onRenameCombatDeck,
  onDeleteCombatDeck,
  onSetCombatDeckStance,
  onUpgradePower,
  onUnlockNetworkNode,
  onRespecNetworkNodes,
  onUnlockOrEquipRune,
  onFusePowers,
  onRenameCustomSkill,
  onSaveLoadoutSlot,
  onApplyLoadoutSlot,
  onUpdateCompanion,
  onUnlockCompanion,
  onSelectCompanionArchetype,
  onUpgradeCompanionBond,
  onSetCompanionOrder,
  onUnlockOrUpgradeMentalSkill,
  onToggleManaBreathing,
  onToggleEyeOfTruth,
  onSetAuraMasteryElement,
  onUpgradeMartialBodyPart,
  onEquipMartialComboSlot,
  onOpenNodeComposer,
  onOpenBlueprintEditor,
  onDismantleSkill,
  onOpenAffinityModal,
  onNavigateStore,
  onStartCombat,
}) => {
  const isEn = language === 'en';
  const [tab, setTab] = useState<ForgeTab>(initialTab || 'body');
  const [previewTarget, setPreviewTarget] = useState<'hero' | 'companion'>(
    initialTab === 'companion' ? 'companion' : 'hero'
  );
  const [draft, setDraft] = useState<AvatarConfig>(profile.avatar);
  const [previewAction, setPreviewAction] = useState<'idle' | 'attack' | 'power'>('idle');
  const [toast, setToast] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialTab) {
      setTab(initialTab);
      if (initialTab === 'companion') {
        setPreviewTarget('companion');
      }
    }
  }, [initialTab]);

  const mergedAvatar = useMemo<AvatarConfig>(
    () => ({
      ...draft,
      stats: profile.avatar.stats,
      weaponId: profile.avatar.weaponId,
      powerSlots: profile.avatar.powerSlots,
      secondaryPowerSlots: profile.avatar.secondaryPowerSlots,
      activeDeckIndex: profile.avatar.activeDeckIndex,
      combatDecks: profile.avatar.combatDecks,
      activeCombatDeckId: profile.avatar.activeCombatDeckId,
      title: profile.avatar.title,
    }),
    [draft, profile.avatar]
  );

  const weaponLevel = profile.weaponLevels[profile.avatar.weaponId] || 1;
  const derived = useMemo(
    () =>
      computeFighterDerivedStats(
        mergedAvatar,
        weaponLevel,
        profile.equippedGear,
        profile.gearLevels,
        profile.unlockedNetworkNodes,
        {
          bodyLevels: profile.martialBodyLevels,
          unlockedMentalSkills: profile.unlockedMentalSkills,
          mentalSkillLevels: profile.mentalSkillLevels,
          manaBreathingActive: profile.manaBreathingEnabled,
          soulArchetypeId: profile.soulArchetypeId,
        }
      ),
    [
      mergedAvatar,
      weaponLevel,
      profile.equippedGear,
      profile.gearLevels,
      profile.unlockedNetworkNodes,
      profile.martialBodyLevels,
      profile.unlockedMentalSkills,
      profile.mentalSkillLevels,
      profile.manaBreathingEnabled,
      profile.soulArchetypeId,
    ]
  );

  const companionArchetype = useMemo(
    () => getCompanionArchetype(profile.companion.archetypeId, profile.companionUnlockKind),
    [profile.companion.archetypeId, profile.companionUnlockKind]
  );
  const companionScaling = useMemo(
    () =>
      getCompanionCombatScaling(
        profile.avatar.stats,
        profile.companionUnlockKind,
        profile.companion.bondLevel || 1,
        companionArchetype
      ),
    [profile.avatar.stats, profile.companionUnlockKind, profile.companion.bondLevel, companionArchetype]
  );
  const companionPreviewAvatar = useMemo<AvatarConfig>(
    () => ({
      ...mergedAvatar,
      name: profile.companion.name || (isEn ? companionArchetype.nameEn : companionArchetype.nameAr),
      title: isEn ? companionArchetype.titleEn : companionArchetype.titleAr,
      build: profile.companion.scale >= 1.04 ? 'heavy' : profile.companion.scale <= 0.9 ? 'agile' : 'balanced',
      heightScale: Math.max(0.84, Math.min(1.2, profile.companion.scale || 0.94)),
      shoulderScale: profile.companion.role === 'guardian' ? 1.12 : 0.98,
      headStyle: profile.companion.headStyle,
      helmetColor: profile.companion.primaryColor,
      eyeGlow: profile.companion.accentColor,
      armorStyle: profile.companion.armorStyle,
      primaryColor: profile.companion.primaryColor,
      secondaryColor: profile.companion.secondaryColor,
      accentColor: profile.companion.accentColor,
      capeColor: profile.companion.secondaryColor,
      backGear: profile.companion.backGear,
      auraStyle: profile.companion.auraStyle,
      weaponId: profile.companion.weaponId,
    }),
    [mergedAvatar, profile.companion, companionArchetype, isEn]
  );

  const showCompanionPreview = previewTarget === 'companion' || tab === 'companion';

  const powerRating = useMemo(() => computePowerRating(profile), [profile]);
  const statRespecCost = getStatRespecCost(profile.level, profile.avatar.stats);

  const commitDraft = (patch: Partial<AvatarConfig>) => {
    const next = { ...mergedAvatar, ...patch };
    setDraft(next);
    onSaveAvatar(next);
  };

  const commitCompanion = (patch: Partial<CompanionConfig>) => {
    onUpdateCompanion?.({ ...profile.companion, ...patch });
  };

  const tabs: { id: ForgeTab; label: string; icon: React.ReactNode }[] = [
    { id: 'body', label: t(language, 'forgeBody'), icon: <User className="w-4 h-4" /> },
    { id: 'head', label: t(language, 'forgeHead'), icon: <Sparkles className="w-4 h-4" /> },
    { id: 'armor', label: t(language, 'forgeArmor'), icon: <Shield className="w-4 h-4" /> },
    { id: 'companion', label: isEn ? 'Companion & Pact' : 'المرافق والميثاق', icon: <Users className="w-4 h-4" /> },
    { id: 'stats', label: t(language, 'forgeStats'), icon: <Swords className="w-4 h-4" /> },
    { id: 'skills', label: t(language, 'forgeSkills'), icon: <Flame className="w-4 h-4" /> },
    { id: 'mental', label: isEn ? 'Mental & Stances' : 'الذهنية والوضعيات', icon: <Brain className="w-4 h-4" /> },
  ];

  const innateEl = MATRIX_ELEMENTS[profile.innateElement];

  return (
    <main className="ui-shell-container space-y-[var(--ui-section-gap)]">
      {/* Header */}
      <div className="isekai-panel p-5 rounded-2xl border border-[#38BDF8]/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#38BDF8]">
            {isEn ? 'HERO, COMPANION & CONSTELLATION FORGE' : 'مصنع البطل والمرافق والمنظومة الذهنية'}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            {t(language, 'forgeTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] max-w-3xl">
            {t(language, 'forgeSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 min-w-0 max-w-full">
          {onOpenBlueprintEditor && (
            <button
              type="button"
              onClick={() => onOpenBlueprintEditor()}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/40 text-xs font-black text-purple-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Workflow className="w-3.5 h-3.5 text-purple-300" />
              <span>{isEn ? 'Node Workbench' : 'محرر العقد الموحد'}</span>
            </button>
          )}
          {onOpenAffinityModal && (() => {
            const traits =
              profile.innateElements && profile.innateElements.length > 0
                ? profile.innateElements
                : [profile.innateElement];
            return (
              <button
                type="button"
                onClick={onOpenAffinityModal}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                style={{ borderColor: `${innateEl.color}65`, color: innateEl.glowColor }}
              >
                <span className="inline-flex items-center gap-0.5">
                  {traits.map((tId, idx) => (
                    <span
                      key={`${tId}_${idx}`}
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: MATRIX_ELEMENTS[tId]?.color || innateEl.color }}
                    />
                  ))}
                </span>
                <span>
                  {traits.length > 1
                    ? `${isEn ? innateEl.nameEn : innateEl.nameAr} (${traits.length}/5)`
                    : isEn
                      ? innateEl.nameEn
                      : innateEl.nameAr}
                </span>
              </button>
            );
          })()}
          <div className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs tabular-nums flex items-center gap-1.5">
            <span className="text-[#94A3B8]">{t(language, 'powerRating')}: </span>
            <strong className="text-[#E6B85C] font-mono text-sm">{powerRating}</strong>
          </div>
          <button
            type="button"
            onClick={onStartCombat}
            className="system-btn-primary min-h-[40px] px-4 py-2 rounded-xl text-xs font-black max-w-full sm:whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
          >
            <Swords className="w-4 h-4 shrink-0" />
            <span>{t(language, 'startSelectedCombat')}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-[#38BDF8]/12 border border-[#38BDF8]/35 text-xs font-bold text-[#E0F2FE] flex items-center justify-between gap-3">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-[#94A3B8] hover:text-white">
            ✕
          </button>
        </div>
      )}

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 landscape-split-12 gap-5 items-start">
        {/* Left: Live 3D Showcase & Loadouts */}
        <div className="lg:col-span-4 landscape-span-5 min-w-0 space-y-4 lg:sticky lg:top-20">
          <div className="isekai-panel rounded-2xl border border-white/10 overflow-hidden">
            <div className="px-3 py-2 border-b border-white/10 bg-[#0A1120] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewTarget('hero')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                    !showCompanionPreview
                      ? 'bg-[#38BDF8] text-[#06101E]'
                      : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                  }`}
                >
                  {isEn ? 'Hero 3D' : 'معاينة البطل'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewTarget('companion');
                    if (tab !== 'companion') setTab('companion');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                    showCompanionPreview
                      ? 'bg-[#34D399] text-[#052e16]'
                      : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                  }`}
                >
                  {isEn ? 'Companion 3D' : 'معاينة المرافق'}
                </button>
              </div>
              <span className="text-[10px] font-mono text-[#94A3B8]">
                {showCompanionPreview
                  ? profile.companionUnlocked
                    ? `Bond T${companionScaling.bondLevel}`
                    : isEn
                    ? 'Preview'
                    : 'معاينة'
                  : `Lv.${profile.level}`}
              </span>
            </div>

            <div className="relative h-72 sm:h-80 landscape-preview-box">
              <AvatarPreview3D
                avatar={showCompanionPreview ? companionPreviewAvatar : mergedAvatar}
                quality={profile.quality}
                renderEngine={profile.renderEngine}
                weaponLevel={showCompanionPreview ? companionScaling.bondLevel : weaponLevel}
                previewAction={previewAction}
                className="w-full h-full"
                caption={
                  showCompanionPreview
                    ? `${companionPreviewAvatar.name} · ${
                        profile.companionUnlocked
                          ? isEn
                            ? `Bond T${companionScaling.bondLevel}/5`
                            : `رابط مستوى ${companionScaling.bondLevel}/5`
                          : isEn
                          ? 'Uncontracted Preview'
                          : 'معاينة قبل التعاقد'
                      }`
                    : `${mergedAvatar.name} · ${trTitleLabel(language, mergedAvatar.title)} · ${getRankLabel(
                        profile.rating,
                        language
                      )}`
                }
              />
            </div>

            <div className="p-3 border-t border-white/10 bg-[#0A1120] flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(['idle', 'attack', 'power'] as const).map((act) => (
                  <button
                    key={act}
                    type="button"
                    onClick={() => setPreviewAction(act)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                      previewAction === act
                        ? 'bg-[#38BDF8] text-[#06101E]'
                        : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                    }`}
                  >
                    {act === 'idle'
                      ? isEn
                        ? 'Idle'
                        : 'وقوف'
                      : act === 'attack'
                      ? isEn
                        ? 'Strike'
                        : 'ضربة'
                      : isEn
                      ? 'Skill'
                      : 'مهارة'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  onSaveAvatar(mergedAvatar);
                  setToast(isEn ? 'Hero appearance saved.' : 'تم حفظ مظهر البطل بنجاح.');
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 text-[#052e16] text-xs font-black whitespace-nowrap flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isEn ? 'Save' : 'حفظ'}</span>
              </button>
            </div>
          </div>

          {/* Derived Combat Stats Snapshot */}
          <div className="isekai-card p-4 rounded-2xl border border-white/10 grid grid-cols-2 gap-2.5 text-xs tabular-nums">
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-[#94A3B8]">{isEn ? 'Max HP' : 'أقصى صحة'}</div>
              <div className="font-mono font-black text-emerald-300 text-sm">{derived.maxHp}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-[#94A3B8]">{isEn ? 'Attack DMG' : 'ضرر الهجوم'}</div>
              <div className="font-mono font-black text-amber-300 text-sm">{derived.attackDamage}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-[#94A3B8]">{isEn ? 'Crit Chance' : 'فرصة حاسمة'}</div>
              <div className="font-mono font-black text-[#38BDF8] text-sm">
                {derived.critChance}%
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-[#94A3B8]">{isEn ? 'Skill Power' : 'قوة المهارات'}</div>
              <div className="font-mono font-black text-[#C084FC] text-sm">
                ×{derived.powerScale.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Quick Loadouts */}
          <div className="isekai-card p-4 rounded-2xl border border-white/10 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-black text-[#E6B85C]">
              <Bookmark className="w-4 h-4" />
              <span>{t(language, 'loadoutQuick')}</span>
            </div>
            <div className="space-y-2">
              {([0, 1, 2] as const).map((idx) => {
                const slot = profile.loadouts[idx];
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-white/5 border border-white/10 text-xs"
                  >
                    <span className="truncate font-bold text-white">
                      {slot ? slot.name : `${isEn ? 'Empty Slot' : 'خانة فارغة'} #${idx + 1}`}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setToast(onSaveLoadoutSlot(idx).message)}
                        className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-bold"
                      >
                        {isEn ? 'Save' : 'حفظ'}
                      </button>
                      {slot && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = onApplyLoadoutSlot(idx);
                            setToast(res.message);
                            if (res.ok) setDraft(slot.avatar);
                          }}
                          className="px-2.5 py-1 rounded bg-[#38BDF8] text-[#06101E] font-black"
                        >
                          {isEn ? 'Load' : 'تطبيق'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Tabbed Editor */}
        <div className="lg:col-span-8 landscape-span-7 min-w-0 space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id === 'companion') {
                    setPreviewTarget('companion');
                  } else if (item.id === 'body' || item.id === 'head' || item.id === 'armor') {
                    setPreviewTarget('hero');
                  }
                }}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-black whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab === item.id
                    ? item.id === 'companion'
                      ? 'bg-[#34D399] text-[#052e16]'
                      : 'bg-[#38BDF8] text-[#06101E]'
                    : 'bg-[#0C1426] text-[#CBD5E1] border border-white/10 hover:bg-white/10'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* BODY & PROPORTIONS */}
          {tab === 'body' && (
            <div className="isekai-card p-5 rounded-2xl border border-white/10 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Hero Name' : 'اسم المحارب'}
                  </span>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => commitDraft({ name: e.target.value })}
                    maxLength={24}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#0A1120] border border-white/15 text-sm text-white font-bold"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Unlocked Title' : 'اللقب المفتوح'}
                  </span>
                  <select
                    value={profile.avatar.title}
                    onChange={(e) => onEquipTitle(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#0A1120] border border-white/15 text-sm text-white font-bold"
                  >
                    {profile.unlockedTitles.map((tl) => (
                      <option key={tl} value={tl}>
                        {trTitleLabel(language, tl)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Body Build & Idle Stance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Body Build' : 'بنية الجسم'}
                  </span>
                  <div className="flex gap-2">
                    {(['agile', 'balanced', 'heavy'] as BodyBuild[]).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => commitDraft({ build: b })}
                        className={`flex-1 py-2 rounded-lg text-xs font-black ${
                          draft.build === b
                            ? 'bg-[#38BDF8] text-[#06101E]'
                            : 'bg-white/5 text-[#CBD5E1] border border-white/10'
                        }`}
                      >
                        {b === 'agile'
                          ? isEn
                            ? 'Agile'
                            : 'رشيق'
                          : b === 'balanced'
                          ? isEn
                            ? 'Balanced'
                            : 'متزن'
                          : isEn
                          ? 'Heavy'
                          : 'ضخم'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Combat Stance' : 'وقفة القتال'}
                  </span>
                  <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
                    {IDLE_STANCES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => commitDraft({ idleStance: st.id })}
                        className={`py-2 px-2 rounded-lg text-xs font-bold truncate ${
                          (draft.idleStance || 'warrior') === st.id
                            ? 'bg-[#E6B85C] text-[#06101E]'
                            : 'bg-white/5 text-[#CBD5E1] border border-white/10'
                        }`}
                      >
                        {isEn ? st.labelEn : st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Flexible Proportions Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#CBD5E1]">{isEn ? 'Height Scale' : 'طول القامة'}</span>
                    <span className="font-mono text-[#38BDF8] tabular-nums">
                      {draft.heightScale.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.25}
                    step={0.02}
                    value={draft.heightScale}
                    onChange={(e) => commitDraft({ heightScale: Number(e.target.value) })}
                    className="w-full accent-[#38BDF8]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#CBD5E1]">
                      {isEn ? 'Shoulder Width' : 'عرض الأكتاف'}
                    </span>
                    <span className="font-mono text-[#38BDF8] tabular-nums">
                      {draft.shoulderScale.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.3}
                    step={0.02}
                    value={draft.shoulderScale}
                    onChange={(e) => commitDraft({ shoulderScale: Number(e.target.value) })}
                    className="w-full accent-[#38BDF8]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#CBD5E1]">{isEn ? 'Torso Bulk' : 'حجم الجذع'}</span>
                    <span className="font-mono text-[#38BDF8] tabular-nums">
                      {(draft.torsoScale ?? 1).toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.82}
                    max={1.28}
                    step={0.02}
                    value={draft.torsoScale ?? 1}
                    onChange={(e) => commitDraft({ torsoScale: Number(e.target.value) })}
                    className="w-full accent-[#38BDF8]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#CBD5E1]">
                      {isEn ? 'Weapon Scale' : 'حجم السلاح المجهز'}
                    </span>
                    <span className="font-mono text-[#E6B85C] tabular-nums">
                      {(draft.weaponScale ?? 1).toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.35}
                    step={0.02}
                    value={draft.weaponScale ?? 1}
                    onChange={(e) => commitDraft({ weaponScale: Number(e.target.value) })}
                    className="w-full accent-[#E6B85C]"
                  />
                </label>
              </div>

              {/* Skin Tones */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#CBD5E1]">
                  {isEn ? 'Skin Tone' : 'لون البشرة'}
                </span>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TONES.map((s) => (
                    <button
                      key={s.color}
                      type="button"
                      onClick={() => commitDraft({ skinTone: s.color })}
                      title={s.label}
                      style={{ backgroundColor: s.color }}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${
                        draft.skinTone === s.color
                          ? 'border-[#38BDF8] scale-110'
                          : 'border-white/20'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* HEAD & HAIR & VISOR */}
          {tab === 'head' && (
            <div className="isekai-card p-5 rounded-2xl border border-white/10 space-y-5">
              <div className="space-y-2">
                <span className="text-xs font-black text-white">
                  {isEn ? 'Helm / Head Style' : 'نمط الرأس والخوذة'}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {HEAD_STYLES.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => commitDraft({ headStyle: h.id })}
                      className={`p-2.5 rounded-xl border text-xs font-bold text-start ${
                        draft.headStyle === h.id
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                          : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                      }`}
                    >
                      {isEn ? h.labelEn : h.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-white/10">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Helm / Crest Color' : 'لون الخوذة'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ARMOR_SWATCHES.map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => commitDraft({ helmetColor: c.color })}
                        style={{ backgroundColor: c.color }}
                        className={`w-7 h-7 rounded-lg border-2 ${
                          draft.helmetColor === c.color ? 'border-white scale-110' : 'border-white/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Hair Color' : 'لون الشعر'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ARMOR_SWATCHES.map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => commitDraft({ hairColor: c.color })}
                        style={{ backgroundColor: c.color }}
                        className={`w-7 h-7 rounded-lg border-2 ${
                          (draft.hairColor || draft.helmetColor) === c.color
                            ? 'border-white scale-110'
                            : 'border-white/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Eye / Visor Glow' : 'وهج العينين'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {GLOW_SWATCHES.map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => commitDraft({ eyeGlow: c.color })}
                        style={{ backgroundColor: c.color }}
                        className={`w-7 h-7 rounded-full border-2 ${
                          draft.eyeGlow === c.color ? 'border-white scale-110' : 'border-white/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ARMOR, CAPE, FINISH & AURA */}
          {tab === 'armor' && (
            <div className="isekai-card p-5 rounded-2xl border border-white/10 space-y-5">
              <div className="space-y-2">
                <span className="text-xs font-black text-white">
                  {isEn ? 'Armor Style' : 'نمط الدرع'}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ARMOR_STYLES.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => commitDraft({ armorStyle: a.id })}
                      className={`p-2.5 rounded-xl border text-xs font-bold text-start ${
                        draft.armorStyle === a.id
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                          : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                      }`}
                    >
                      {isEn ? a.labelEn : a.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Primary Color' : 'اللون الأساسي'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ARMOR_SWATCHES.map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => commitDraft({ primaryColor: c.color })}
                        style={{ backgroundColor: c.color }}
                        className={`w-7 h-7 rounded-lg border-2 ${
                          draft.primaryColor === c.color ? 'border-white scale-110' : 'border-white/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Secondary Trim' : 'اللون الثانوي'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ARMOR_SWATCHES.map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => commitDraft({ secondaryColor: c.color })}
                        style={{ backgroundColor: c.color }}
                        className={`w-7 h-7 rounded-lg border-2 ${
                          draft.secondaryColor === c.color ? 'border-white scale-110' : 'border-white/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Accent Glow' : 'لون الإبراز والطاقة'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {GLOW_SWATCHES.map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => commitDraft({ accentColor: c.color })}
                        style={{ backgroundColor: c.color }}
                        className={`w-7 h-7 rounded-full border-2 ${
                          draft.accentColor === c.color ? 'border-white scale-110' : 'border-white/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Cape & Back Color' : 'لون العباءة والوشاح'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ARMOR_SWATCHES.map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => commitDraft({ capeColor: c.color })}
                        style={{ backgroundColor: c.color }}
                        className={`w-7 h-7 rounded-lg border-2 ${
                          (draft.capeColor || draft.secondaryColor) === c.color
                            ? 'border-white scale-110'
                            : 'border-white/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#CBD5E1]">
                    {isEn ? 'Back Gear & Wings' : 'زينة الظهر والأجنحة'}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BACK_GEARS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => commitDraft({ backGear: bg.id })}
                        className={`p-2 rounded-lg text-xs font-bold border text-start ${
                          draft.backGear === bg.id
                            ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                            : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                        }`}
                      >
                        {isEn ? bg.labelEn : bg.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#CBD5E1]">
                      {isEn ? 'Aura Style' : 'هالة البطل'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {AURA_STYLES.map((au) => (
                        <button
                          key={au.id}
                          type="button"
                          onClick={() => commitDraft({ auraStyle: au.id })}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                            draft.auraStyle === au.id
                              ? 'border-[#E6B85C] bg-[#E6B85C]/15 text-white'
                              : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                          }`}
                        >
                          {isEn ? au.labelEn : au.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#CBD5E1]">
                      {isEn ? 'Material Finish' : 'تشطيب خامة الدرع'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {MATERIAL_FINISH_OPTIONS.map((mf) => (
                        <button
                          key={mf.id}
                          type="button"
                          onClick={() => commitDraft({ materialFinish: mf.id })}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                            (draft.materialFinish || 'metallic') === mf.id
                              ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                              : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                          }`}
                        >
                          {trFinish(language, mf.id, 'label', mf.label)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#CBD5E1]">
                      {isEn ? 'Slash Trail Color' : 'لون خط الضربة'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {SLASH_COLOR_OPTIONS.map((sc) => (
                        <button
                          key={sc.label}
                          type="button"
                          onClick={() => commitDraft({ slashColor: sc.color })}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
                            (draft.slashColor || '') === sc.color
                              ? 'border-white bg-white/15 text-white'
                              : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                          }`}
                        >
                          {sc.color && (
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: sc.color }}
                            />
                          )}
                          <span>{trSlashColor(language, sc.color, sc.label)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* COMPANION & PACT TAB */}
          {tab === 'companion' && (
            <div className="isekai-card p-5 rounded-2xl border border-[#34D399]/25 space-y-5">
              {!profile.companionUnlocked ? (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="text-sm font-black text-white">
                      {isEn ? 'Choose Your Companion Pact' : 'اختر ميثاق المرافق القتالي'}
                    </div>
                    <p className="text-xs text-[#94A3B8]">
                      {isEn
                        ? 'Recruit a Guild Mercenary (Gold only, 0 Mana upkeep) or bind an Arcane Ether Spirit (INT/SPR ≥ 4, scales with magic stats).'
                        : 'جنّد مرتزقاً من النقابة بالذهب (0 مانا في المعارك) أو ابرم ميثاق استدعاء روح أثيرية (يتطلب ذكاء/روح ≥ 4 وتنمو قوتها مع سحرك).'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {(['mercenary', 'summon'] as CompanionUnlockKind[]).map((kind) => {
                      const contract = COMPANION_CONTRACTS[kind];
                      const intOrSprOk =
                        !contract.requiresIntOrSpr ||
                        profile.avatar.stats.int >= contract.requiresIntOrSpr ||
                        profile.avatar.stats.spr >= contract.requiresIntOrSpr;
                      const affordable =
                        profile.gold >= contract.costGold &&
                        profile.gems >= contract.costGems &&
                        intOrSprOk;
                      return (
                        <div
                          key={kind}
                          className="p-4 rounded-xl bg-[#0A1120] border flex flex-col justify-between gap-3"
                          style={{ borderColor: `${contract.accentColor}55` }}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="text-sm font-black"
                                style={{ color: contract.accentColor }}
                              >
                                {isEn ? contract.titleEn : contract.titleAr}
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#CBD5E1] tabular-nums">
                                {contract.combatManaCost > 0
                                  ? `${contract.combatManaCost} ${isEn ? 'Mana' : 'مانا'}`
                                  : isEn
                                  ? '0 Mana'
                                  : '0 مانا'}
                              </span>
                            </div>
                            <p className="text-xs text-[#94A3B8] leading-relaxed">
                              {isEn ? contract.descEn : contract.descAr}
                            </p>
                            {contract.requiresIntOrSpr && (
                              <div
                                className={`text-[11px] font-bold ${
                                  intOrSprOk ? 'text-emerald-300' : 'text-rose-300'
                                }`}
                              >
                                {isEn
                                  ? `Requirement: INT ≥ ${contract.requiresIntOrSpr} or SPR ≥ ${contract.requiresIntOrSpr} (Yours: INT ${profile.avatar.stats.int}, SPR ${profile.avatar.stats.spr})`
                                  : `الشرط: ذكاء ≥ ${contract.requiresIntOrSpr} أو روح ≥ ${contract.requiresIntOrSpr} (الحالي: ذكاء ${profile.avatar.stats.int} · روح ${profile.avatar.stats.spr})`}
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={!onUnlockCompanion || !affordable}
                            onClick={() => {
                              if (!onUnlockCompanion) return;
                              const res = onUnlockCompanion(kind);
                              setToast(res.message);
                            }}
                            className={`w-full py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                              affordable
                                ? 'bg-[#34D399] hover:bg-[#6EE7B7] text-[#052e16]'
                                : 'bg-white/5 text-[#64748B] border border-white/10 cursor-not-allowed'
                            }`}
                          >
                            <Check className="w-4 h-4" />
                            <span>
                              {isEn ? 'Sign Pact' : 'إبرام الميثاق'} ({contract.costGold}G
                              {contract.costGems > 0 ? ` + ${contract.costGems}💎` : ''})
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Status + Deploy Toggle + Bond Upgrade */}
                  <div className="p-4 rounded-xl bg-[#0A1120] border border-[#34D399]/35 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white">
                          {profile.companion.name}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#34D399]/15 border border-[#34D399]/40 text-[#34D399] text-[10px] font-mono font-bold tabular-nums">
                          {isEn ? 'Bond Tier' : 'مستوى الرابط'} {companionScaling.bondLevel}/{COMPANION_BOND_MAX_LEVEL}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#94A3B8] tabular-nums">
                        {isEn
                          ? `HP Scale ×${companionScaling.hpScale} · DMG Scale ×${companionScaling.dmgScale} · Heal ${Math.round(companionScaling.healPowerPct * 100)}%`
                          : `معامل الصحة ×${companionScaling.hpScale} · الضرر ×${companionScaling.dmgScale} · الشفاء ${Math.round(companionScaling.healPowerPct * 100)}%`}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => commitCompanion({ enabled: !profile.companion.enabled })}
                        className={`px-3 py-2 rounded-xl text-xs font-black cursor-pointer ${
                          profile.companion.enabled
                            ? 'bg-[#34D399] text-[#052e16]'
                            : 'bg-white/10 text-[#CBD5E1]'
                        }`}
                      >
                        {profile.companion.enabled
                          ? isEn
                            ? 'Deployed in Combat'
                            : 'مفعّل في القتال'
                          : isEn
                          ? 'Standby (Off)'
                          : 'في الاستراحة (معطل)'}
                      </button>

                      {companionScaling.bondLevel < COMPANION_BOND_MAX_LEVEL && onUpgradeCompanionBond && (() => {
                        const cost = getCompanionBondUpgradeCost(companionScaling.bondLevel);
                        return (
                          <button
                            type="button"
                            onClick={() => setToast(onUpgradeCompanionBond().message)}
                            className="px-3 py-2 rounded-xl bg-[#E6B85C]/20 hover:bg-[#E6B85C]/30 border border-[#E6B85C]/45 text-[#FDE68A] text-xs font-black cursor-pointer tabular-nums"
                          >
                            {isEn ? 'Upgrade Bond' : 'ترقية الرابط'} ({cost.gold}G · {cost.marks}M)
                          </button>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Name, Role, Order */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-bold text-[#CBD5E1]">
                        {isEn ? 'Companion Name' : 'اسم المرافق'}
                      </span>
                      <input
                        type="text"
                        value={profile.companion.name}
                        maxLength={28}
                        onChange={(e) => commitCompanion({ name: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[#0A1120] border border-white/15 text-xs text-white font-bold"
                      />
                    </label>

                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-[#CBD5E1]">
                        {isEn ? 'Combat Role' : 'الدور القتالي'}
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(['striker', 'guardian', 'healer'] as CompanionRole[]).map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => commitCompanion({ role })}
                            className={`py-2 rounded-lg text-[11px] font-black cursor-pointer ${
                              profile.companion.role === role
                                ? 'bg-[#38BDF8] text-[#06101E]'
                                : 'bg-white/5 text-[#CBD5E1] border border-white/10'
                            }`}
                          >
                            {role === 'striker'
                              ? isEn
                                ? 'Striker'
                                : 'مهاجم'
                              : role === 'guardian'
                              ? isEn
                                ? 'Guard'
                                : 'حارس'
                              : isEn
                              ? 'Healer'
                              : 'معالج'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-[#CBD5E1]">
                        {isEn ? 'Tactical Order' : 'الأمر التكتيكي'}
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        {(
                          [
                            { id: 'aggressive', ar: 'هجومي', en: 'Attack' },
                            { id: 'guard', ar: 'حراسة', en: 'Guard' },
                            { id: 'support', ar: 'دعم', en: 'Support' },
                            { id: 'follow', ar: 'ملازمة', en: 'Follow' },
                          ] as { id: CompanionOrder; ar: string; en: string }[]
                        ).map((ord) => (
                          <button
                            key={ord.id}
                            type="button"
                            onClick={() => {
                              if (onSetCompanionOrder) onSetCompanionOrder(ord.id);
                              else commitCompanion({ order: ord.id });
                            }}
                            className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                              (profile.companion.order || 'aggressive') === ord.id
                                ? 'bg-[#34D399] text-[#052e16]'
                                : 'bg-white/5 text-[#CBD5E1] border border-white/10'
                            }`}
                          >
                            {isEn ? ord.en : ord.ar}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Switch Archetype within Contract */}
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <span className="text-xs font-black text-white">
                      {profile.companionUnlockKind === 'summon'
                        ? isEn
                          ? 'Summoned Spirit Forms'
                          : 'أشكال الأرواح المستدعاة'
                        : isEn
                        ? 'Guild Mercenary Roster'
                        : 'مقاتلو النقابة المتاحون'}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {(profile.companionUnlockKind === 'summon'
                        ? SPIRIT_FORMS
                        : MERCENARY_ARCHETYPES
                      ).map((arch) => {
                        const selected = companionArchetype.id === arch.id;
                        const wDef = WEAPONS[arch.weaponId];
                        return (
                          <button
                            key={arch.id}
                            type="button"
                            onClick={() => {
                              if (onSelectCompanionArchetype) {
                                setToast(onSelectCompanionArchetype(arch.id).message);
                              }
                            }}
                            className={`p-3 rounded-xl border text-start space-y-1 cursor-pointer transition-colors ${
                              selected
                                ? 'border-[#34D399] bg-[#34D399]/12 text-white'
                                : 'border-white/10 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                            }`}
                          >
                            <div className="text-xs font-black">
                              {isEn ? arch.nameEn : arch.nameAr}
                            </div>
                            <div className="text-[10px] text-[#94A3B8]">
                              {trEntity(language, wDef.id, wDef.name)} ·{' '}
                              {isEn ? arch.skillNameEn : arch.skillNameAr}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Companion Appearance Customization */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-[#CBD5E1]">
                        {isEn ? 'Companion Primary Color' : 'اللون الأساسي للمرافق'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {ARMOR_SWATCHES.map((c) => (
                          <button
                            key={`cmp_p_${c.color}`}
                            type="button"
                            onClick={() => commitCompanion({ primaryColor: c.color })}
                            style={{ backgroundColor: c.color }}
                            className={`w-7 h-7 rounded-lg border-2 ${
                              profile.companion.primaryColor === c.color
                                ? 'border-white scale-110'
                                : 'border-white/20'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-bold text-[#CBD5E1]">
                        {isEn ? 'Companion Accent Glow' : 'لون وهج المرافق'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {GLOW_SWATCHES.map((c) => (
                          <button
                            key={`cmp_a_${c.color}`}
                            type="button"
                            onClick={() => commitCompanion({ accentColor: c.color })}
                            style={{ backgroundColor: c.color }}
                            className={`w-7 h-7 rounded-full border-2 ${
                              profile.companion.accentColor === c.color
                                ? 'border-white scale-110'
                                : 'border-white/20'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-bold text-[#CBD5E1]">
                        {isEn ? 'Companion Back Gear' : 'زينة ظهر المرافق'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {BACK_GEARS.slice(0, 6).map((bg) => (
                          <button
                            key={`cmp_bg_${bg.id}`}
                            type="button"
                            onClick={() => commitCompanion({ backGear: bg.id })}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                              profile.companion.backGear === bg.id
                                ? 'border-[#34D399] bg-[#34D399]/15 text-white'
                                : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                            }`}
                          >
                            {isEn ? bg.labelEn : bg.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="block space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#CBD5E1]">
                          {isEn ? 'Companion Size Scale' : 'حجم جسم المرافق'}
                        </span>
                        <span className="font-mono text-[#34D399] tabular-nums">
                          {(profile.companion.scale || 0.94).toFixed(2)}×
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.8}
                        max={1.18}
                        step={0.02}
                        value={profile.companion.scale || 0.94}
                        onChange={(e) => commitCompanion({ scale: Number(e.target.value) })}
                        className="w-full accent-[#34D399]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STATS & PAID RESPEC */}
          {tab === 'stats' && (
            <div className="space-y-4">
              <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/30 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  <span className="text-[#94A3B8]">
                    {isEn ? 'Available Stat Points:' : 'نقاط السمات المتاحة للتوزيع:'}{' '}
                  </span>
                  <strong className="font-mono text-base text-[#38BDF8] tabular-nums">
                    {profile.unspentStatPoints}
                  </strong>
                </div>

                <button
                  type="button"
                  onClick={() => setToast(onRespecStats().message)}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <Coins className="w-3.5 h-3.5 text-[#FDE047]" />
                  <span>
                    {t(language, 'respecStats')} ({statRespecCost} {t(language, 'gold')})
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {STAT_DEFINITIONS.map((st) => {
                  const val = profile.avatar.stats[st.key];
                  return (
                    <div
                      key={st.key}
                      className="isekai-card h-full min-w-0 p-3.5 rounded-xl border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="text-xs font-black font-mono"
                            style={{ color: st.color }}
                          >
                            {trStatDef(language, st.key, 'short', st.short)}
                          </span>
                          <span className="text-sm font-black text-white">
                            {trStatDef(language, st.key, 'label', st.label)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#94A3B8] mt-0.5">
                          {trStatDef(language, st.key, 'desc', st.desc)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-black text-base text-white tabular-nums w-8 text-center">
                          {val}
                        </span>
                        <button
                          type="button"
                          disabled={profile.unspentStatPoints <= 0}
                          onClick={() => onAllocateStat(st.key)}
                          className="w-8 h-8 rounded-lg bg-[#38BDF8] text-[#06101E] disabled:opacity-35 font-black text-sm flex items-center justify-center"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Stat Breakpoints */}
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-2">
                <div className="text-xs font-black text-[#E6B85C]">
                  {isEn ? 'Attribute Mastery Breakpoints' : 'عتبات السمات الخاصة'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {STAT_BREAKPOINTS_INFO.map((bp) => {
                    const currentVal = profile.avatar.stats[bp.key];
                    const unlocked = currentVal >= 12;
                    return (
                      <div
                        key={bp.key}
                        className={`h-full min-w-0 p-2.5 rounded-lg border ${
                          unlocked
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                            : 'border-white/10 bg-white/5 text-[#94A3B8]'
                        }`}
                      >
                        <div className="font-bold">
                          {trStatBreakpoint(language, bp.key, 'label', bp.label)} ·{' '}
                          {trStatBreakpoint(language, bp.key, 'formulaDesc', bp.formulaDesc)}
                        </div>
                        <div className="text-[11px] opacity-85 mt-0.5">
                          {trStatBreakpoint(language, bp.key, 'exampleBonus', bp.exampleBonus)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SKILLS DECKS & GIANT 33-NODE CONSTELLATION */}
          {tab === 'skills' && (
            <SkillNetworkAndFusionPanel
              profile={profile}
              language={language}
              onUnlockOrEquipPower={onUnlockOrEquipPower}
              onSetActiveSkillDeck={onSetActiveSkillDeck}
              onSelectCombatDeck={onSelectCombatDeck}
              onCreateCombatDeck={onCreateCombatDeck}
              onRenameCombatDeck={onRenameCombatDeck}
              onDeleteCombatDeck={onDeleteCombatDeck}
              onSetCombatDeckStance={onSetCombatDeckStance}
              onUpgradePower={onUpgradePower}
              onUnlockOrEquipRune={onUnlockOrEquipRune}
              onUnlockNetworkNode={onUnlockNetworkNode}
              onRespecNetworkNodes={onRespecNetworkNodes}
              onFusePowers={onFusePowers}
              onRenameCustomSkill={onRenameCustomSkill}
              onOpenBlueprintEditor={onOpenBlueprintEditor}
              onDismantleSkill={onDismantleSkill}
              onNavigateStore={onNavigateStore}
              onShowToast={setToast}
            />
          )}

          {/* V0.008 24 MENTAL SKILLS TREE & 28 MARTIAL MECHANICS */}
          {tab === 'mental' && (
            <MentalSkillsPanel
              profile={profile}
              language={language}
              onUnlockOrUpgradeMentalSkill={(id) =>
                onUnlockOrUpgradeMentalSkill ? onUnlockOrUpgradeMentalSkill(id) : { ok: false, message: '' }
              }
              onToggleManaBreathing={() => onToggleManaBreathing?.()}
              onToggleEyeOfTruth={() => onToggleEyeOfTruth?.()}
              onSetAuraMasteryElement={(el) => onSetAuraMasteryElement?.(el)}
              onUpgradeMartialBodyPart={(pId) =>
                onUpgradeMartialBodyPart ? onUpgradeMartialBodyPart(pId) : { ok: false, message: '' }
              }
              onEquipMartialComboSlot={(sIdx, cId) => onEquipMartialComboSlot?.(sIdx, cId)}
              onOpenNodeComposer={(cId, tSlot) => onOpenNodeComposer?.(cId, tSlot)}
              onOpenAffinityModal={onOpenAffinityModal}
              onShowToast={setToast}
            />
          )}
        </div>
      </div>
    </main>
  );
};
