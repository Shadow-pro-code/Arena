import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Coins,
  Flame,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Swords,
  User,
} from 'lucide-react';
import type {
  AppLanguage,
  ArmorStyle,
  AuraStyle,
  AvatarConfig,
  BackGearStyle,
  BodyBuild,
  CustomSkillDef,
  HeadStyle,
  IdleStance,
  MaterialFinish,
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
  computeFighterDerivedStats,
  computePowerRating,
  getRankLabel,
  getStatRespecCost,
} from '../data/gameCatalog';
import { AvatarPreview3D } from './AvatarPreview3D';
import { SkillNetworkAndFusionPanel } from './SkillNetworkAndFusionPanel';
import {
  t,
  trFinish,
  trSlashColor,
  trStatBreakpoint,
  trStatDef,
  trTitleLabel,
} from '../i18n/translations';

interface AvatarForgeProps {
  profile: PlayerProfile;
  language: AppLanguage;
  onSaveAvatar: (avatar: AvatarConfig) => void;
  onEquipTitle: (title: string) => boolean;
  onAllocateStat: (stat: StatKey) => void;
  onRespecStats: () => { ok: boolean; message: string };
  onUnlockOrEquipPower: (
    powerId: PowerId,
    slotIndex?: 0 | 1 | 2 | 3,
    deckIndex?: 0 | 1
  ) => { ok: boolean; message: string };
  onSetActiveSkillDeck: (deckIndex: 0 | 1) => void;
  onUpgradePower: (powerId: PowerId) => { ok: boolean; message: string };
  onUnlockNetworkNode: (nodeId: string) => { ok: boolean; message: string };
  onRespecNetworkNodes: () => { ok: boolean; message: string };
  onUnlockOrEquipRune: (powerId: PowerId, runeId: SkillRuneId) => { ok: boolean; message: string };
  onFusePowers: (fusionId: PowerId) => { ok: boolean; message: string };
  onRenameCustomSkill: (powerId: PowerId, newName: string) => { ok: boolean; message: string };
  onSaveLoadoutSlot: (slotIdx: 0 | 1 | 2, label?: string) => { ok: boolean; message: string };
  onApplyLoadoutSlot: (slotIdx: 0 | 1 | 2) => { ok: boolean; message: string };
  onNavigateStore?: () => void;
  onStartCombat: () => void;
}

type ForgeTab = 'body' | 'head' | 'armor' | 'stats' | 'skills';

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
  onSaveAvatar,
  onEquipTitle,
  onAllocateStat,
  onRespecStats,
  onUnlockOrEquipPower,
  onSetActiveSkillDeck,
  onUpgradePower,
  onUnlockNetworkNode,
  onRespecNetworkNodes,
  onUnlockOrEquipRune,
  onFusePowers,
  onRenameCustomSkill,
  onSaveLoadoutSlot,
  onApplyLoadoutSlot,
  onNavigateStore,
  onStartCombat,
}) => {
  const isEn = language === 'en';
  const [tab, setTab] = useState<ForgeTab>('body');
  const [draft, setDraft] = useState<AvatarConfig>(profile.avatar);
  const [previewAction, setPreviewAction] = useState<'idle' | 'attack' | 'power'>('idle');
  const [toast, setToast] = useState<string | null>(null);

  const mergedAvatar = useMemo<AvatarConfig>(
    () => ({
      ...draft,
      stats: profile.avatar.stats,
      weaponId: profile.avatar.weaponId,
      powerSlots: profile.avatar.powerSlots,
      secondaryPowerSlots: profile.avatar.secondaryPowerSlots,
      activeDeckIndex: profile.avatar.activeDeckIndex,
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
        profile.unlockedNetworkNodes
      ),
    [mergedAvatar, weaponLevel, profile.equippedGear, profile.gearLevels, profile.unlockedNetworkNodes]
  );

  const powerRating = useMemo(() => computePowerRating(profile), [profile]);
  const statRespecCost = getStatRespecCost(profile.level, profile.avatar.stats);

  const commitDraft = (patch: Partial<AvatarConfig>) => {
    const next = { ...mergedAvatar, ...patch };
    setDraft(next);
    onSaveAvatar(next);
  };

  const tabs: { id: ForgeTab; label: string; icon: React.ReactNode }[] = [
    { id: 'body', label: t(language, 'forgeBody'), icon: <User className="w-4 h-4" /> },
    { id: 'head', label: t(language, 'forgeHead'), icon: <Sparkles className="w-4 h-4" /> },
    { id: 'armor', label: t(language, 'forgeArmor'), icon: <Shield className="w-4 h-4" /> },
    { id: 'stats', label: t(language, 'forgeStats'), icon: <Swords className="w-4 h-4" /> },
    { id: 'skills', label: t(language, 'forgeSkills'), icon: <Flame className="w-4 h-4" /> },
  ];

  return (
    <main className="ui-shell-container space-y-[var(--ui-section-gap)]">
      {/* Header */}
      <div className="isekai-panel p-5 rounded-2xl border border-[#38BDF8]/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#38BDF8]">
            {isEn ? 'HERO & CONSTELLATION FORGE' : 'مصنع البطل وشبكة المهارات'}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            {t(language, 'forgeTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] max-w-3xl">
            {t(language, 'forgeSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
          <div className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs tabular-nums">
            <span className="text-[#94A3B8]">{t(language, 'powerRating')}: </span>
            <strong className="text-[#E6B85C] font-mono text-sm">{powerRating}</strong>
          </div>
          <button
            type="button"
            onClick={onStartCombat}
            className="system-btn-primary px-4 py-2.5 rounded-xl text-xs font-black max-w-full sm:whitespace-nowrap flex items-center gap-1.5"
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
            <div className="relative h-72 sm:h-80 landscape-preview-box">
              <AvatarPreview3D
                avatar={mergedAvatar}
                quality={profile.quality}
                renderEngine={profile.renderEngine}
                weaponLevel={weaponLevel}
                previewAction={previewAction}
                className="w-full h-full"
                caption={`${mergedAvatar.name} · ${trTitleLabel(language, mergedAvatar.title)} · ${getRankLabel(
                  profile.rating,
                  language
                )}`}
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
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-black whitespace-nowrap shrink-0 transition-colors ${
                  tab === item.id
                    ? 'bg-[#38BDF8] text-[#06101E]'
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

          {/* Stats Tab */}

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
              onUpgradePower={onUpgradePower}
              onUnlockOrEquipRune={onUnlockOrEquipRune}
              onUnlockNetworkNode={onUnlockNetworkNode}
              onRespecNetworkNodes={onRespecNetworkNodes}
              onFusePowers={onFusePowers}
              onRenameCustomSkill={onRenameCustomSkill}
              onNavigateStore={onNavigateStore}
              onShowToast={setToast}
            />
          )}
        </div>
      </div>
    </main>
  );
};
