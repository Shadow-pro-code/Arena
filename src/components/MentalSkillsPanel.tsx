import React, { useMemo, useState } from 'react';
import {
  Activity,
  Brain,
  Check,
  Eye,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import type {
  AppLanguage,
  BodyPartId,
  MatrixElementId,
  MentalSkillId,
  PlayerProfile,
} from '../types/game';
import { MENTAL_SKILLS_LIST, canUnlockMentalSkill, type MentalSkillDef } from '../data/mentalSkillsTree';
import { BODY_PARTS_LIST, compileMartialCombo, DEFAULT_MARTIAL_COMBOS } from '../engine/martialNodeEngine';
import { MATRIX_ELEMENTS } from '../data/elementsMatrix';
import { computeSoulRecoverySpeedMultiplier, getSoulArchetype } from '../data/soulCatalog';
import { computeFourBarCapacity } from '../engine/energyCascadeEngine';

interface MentalSkillsPanelProps {
  profile: PlayerProfile;
  language: AppLanguage;
  onUnlockOrUpgradeMentalSkill: (id: MentalSkillId) => { ok: boolean; message: string };
  onToggleManaBreathing: () => void;
  onToggleEyeOfTruth: () => void;
  onSetAuraMasteryElement: (el: MatrixElementId | null) => void;
  onUpgradeMartialBodyPart: (partId: BodyPartId) => { ok: boolean; message: string };
  onEquipMartialComboSlot: (slotIndex: 0 | 1 | 2, comboId: string) => void;
  onOpenNodeComposer: (editComboId?: string, targetSlot?: 0 | 1 | 2) => void;
  onOpenAffinityModal?: () => void;
  onShowToast?: (msg: string) => void;
}

type TreeFilter = 'all' | 'foundation' | 'tactical' | 'arcane_law' | 'soul_mastery' | 'elemental_control' | 'body_martial';

const MATRIX_LIST = Object.values(MATRIX_ELEMENTS);

export const MentalSkillsPanel: React.FC<MentalSkillsPanelProps> = ({
  profile,
  language,
  onUnlockOrUpgradeMentalSkill,
  onToggleManaBreathing,
  onToggleEyeOfTruth,
  onSetAuraMasteryElement,
  onUpgradeMartialBodyPart,
  onEquipMartialComboSlot,
  onOpenNodeComposer,
  onOpenAffinityModal,
  onShowToast,
}) => {
  const isEn = language === 'en';
  const [filter, setFilter] = useState<TreeFilter>('all');

  const fourBars = useMemo(
    () =>
      computeFourBarCapacity({
        stats: profile.avatar.stats,
        bodyLevels: profile.martialBodyLevels,
        unlockedMentalSkills: profile.unlockedMentalSkills,
        mentalSkillLevels: profile.mentalSkillLevels,
        soulArchetypeId: profile.soulArchetypeId,
        manaBreathingActive: profile.manaBreathingEnabled,
      }),
    [profile]
  );

  const soulDef = getSoulArchetype(profile.soulArchetypeId);
  const recoveryProfile = useMemo(
    () => computeSoulRecoverySpeedMultiplier(profile.soulArchetypeId, profile.unlockedMentalSkills),
    [profile.soulArchetypeId, profile.unlockedMentalSkills]
  );

  const visibleSkills = useMemo(() => {
    if (filter === 'body_martial') return [];
    if (filter === 'all') return MENTAL_SKILLS_LIST;
    return MENTAL_SKILLS_LIST.filter((s) => s.category === filter);
  }, [filter]);

  const allCombos = useMemo(() => {
    return profile.customMartialCombos.length > 0 ? profile.customMartialCombos : DEFAULT_MARTIAL_COMBOS;
  }, [profile.customMartialCombos]);

  const hasVitalityRoot = profile.unlockedMentalSkills.includes('vitality_root');
  const hasManaSensing = profile.unlockedMentalSkills.includes('mana_sensing');
  const hasEyeOfTruth = profile.unlockedMentalSkills.includes('eye_of_truth');
  const hasAuraMastery = profile.unlockedMentalSkills.includes('aura_mastery');

  const notify = (msg: string) => {
    onShowToast?.(msg);
  };

  return (
    <div className="space-y-4">
      {/* Live 4-Bar Uncapped Energy & Cosmic Ratio Summary */}
      <div className="isekai-card p-4 rounded-2xl border border-[#38BDF8]/30 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-[#38BDF8]" />
            <span className="text-xs sm:text-sm font-black text-white">
              {isEn
                ? '4 Dynamic Uncapped Bars & Cosmic Cascade Engine'
                : 'منظومة الطاقة الرباعية الحرة · والميزان الكوني للاستنزاف'}
            </span>
          </div>
          {onOpenAffinityModal && (
            <button
              type="button"
              onClick={onOpenAffinityModal}
              className="px-3 py-1.5 rounded-lg bg-[#E6B85C]/15 hover:bg-[#E6B85C]/25 border border-[#E6B85C]/45 text-xs font-bold text-[#FDE68A] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {(() => {
                  const list =
                    profile.innateElements && profile.innateElements.length > 0
                      ? profile.innateElements
                      : [profile.innateElement];
                  const names = list
                    .map((id) => (isEn ? MATRIX_ELEMENTS[id]?.nameEn : MATRIX_ELEMENTS[id]?.nameAr))
                    .filter(Boolean)
                    .join(' · ');
                  return isEn
                    ? `Innate (${list.length}/5): ${names}`
                    : `الفطرة (${list.length}/5): ${names}`;
                })()}
              </span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
          <div className="p-2.5 rounded-xl bg-[#1A0E12] border border-rose-500/30">
            <div className="text-[11px] text-rose-300">{isEn ? 'Blood (HP)' : 'الدم (الصحة)'}</div>
            <div className="font-mono font-black text-base text-white">{fourBars.maxBlood}</div>
            <div className="text-[10px] text-[#94A3B8]">+{fourBars.bloodRegenPerSec}/s</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#1D160B] border border-amber-500/30">
            <div className="text-[11px] text-amber-300">{isEn ? 'Stamina' : 'التحمل'}</div>
            <div className="font-mono font-black text-base text-white">{fourBars.maxStamina}</div>
            <div className="text-[10px] text-[#94A3B8]">+{fourBars.staminaRegenPerSec}/s</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0D1A2B] border border-cyan-500/30">
            <div className="text-[11px] text-cyan-300">{isEn ? 'Mana' : 'المانا'}</div>
            <div className="font-mono font-black text-base text-white">{fourBars.maxMana}</div>
            <div className="text-[10px] text-[#94A3B8]">
              +{fourBars.manaRegenPerSec}/s {profile.manaBreathingEnabled && hasManaSensing ? '(10x)' : ''}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#171127] border border-purple-500/35">
            <div className="text-[11px] text-purple-300">{isEn ? 'Soul' : 'الروح'}</div>
            <div className="font-mono font-black text-base text-white">
              {Number(profile.soulEnergy.toFixed(2))} / {fourBars.maxSoul}
            </div>
            <div className="text-[10px] text-[#94A3B8]">
              +{fourBars.soulRegenPerSec}/s {isEn ? 'Idle' : 'سكون'}
            </div>
          </div>
        </div>

        {/* Birth Soul Archetype & 27h Freeze Immunity Strip */}
        <div
          className="p-3 rounded-xl bg-[#090F1E] border flex flex-wrap items-center justify-between gap-2 text-xs"
          style={{ borderColor: `${soulDef.color}50` }}
        >
          <div className="space-y-0.5 min-w-0">
            <div className="font-black" style={{ color: soulDef.glowColor }}>
              {isEn ? soulDef.nameEn : soulDef.nameAr}
            </div>
            <div className="text-[11px] text-[#94A3B8]">
              {isEn ? soulDef.shortDescEn : soulDef.shortDescAr}
            </div>
          </div>
          <div className="text-[11px] font-mono tabular-nums text-[#CBD5E1] shrink-0">
            {recoveryProfile.canBypassLockout
              ? isEn
                ? 'Active Recovery: Freeze Bypass ON'
                : 'تعافٍ فائق: معفى من توقف التجمد'
              : isEn
                ? `Freeze Speed: ×${recoveryProfile.speedMultiplier.toFixed(2)}`
                : `سرعة فك التجمد: ×${recoveryProfile.speedMultiplier.toFixed(2)}`}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8] pt-1 border-t border-white/10">
          <span>
            {isEn
              ? 'Cosmic Ratio: 1 Mana = 10 Stamina · 1 Blood = 10 Mana · 1 Soul = 10,000 Blood'
              : 'الميزان الكوني: 1 مانا = 10 تحمل · 1 دم = 10 مانا · 1 روح = 10,000 دم'}
          </span>
          <span className={hasVitalityRoot ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
            {hasVitalityRoot
              ? isEn ? 'Cascade Bridge Active (No 3s Paralysis)' : 'جسر الاستنزاف التعاقبي نشط (لا شلل تام)'
              : isEn ? 'No Vitality Root -> 0 Stamina triggers 3.0s Paralysis' : 'بدون جذر تعويض الحياة: 0 تحمل يسبب شللاً تاماً 3ث'}
          </span>
        </div>

        {/* Active Mental Toggles & Aura Infusion */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            disabled={!hasManaSensing}
            onClick={onToggleManaBreathing}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
              profile.manaBreathingEnabled && hasManaSensing
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-white/5 border-white/10 text-[#CBD5E1]'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'Mana Breathing (10x)' : 'تنفس المانا (10x)'}:{' '}
              {profile.manaBreathingEnabled && hasManaSensing ? (isEn ? 'ON' : 'نشط') : isEn ? 'OFF' : 'مغلق'}
            </span>
          </button>

          <button
            type="button"
            disabled={!hasEyeOfTruth}
            onClick={onToggleEyeOfTruth}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
              profile.eyeOfTruthEnabled && hasEyeOfTruth
                ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                : 'bg-white/5 border-white/10 text-[#CBD5E1]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'Eye of Truth' : 'عين الحقيقة'}:{' '}
              {profile.eyeOfTruthEnabled && hasEyeOfTruth ? (isEn ? 'ON' : 'نشط') : isEn ? 'OFF' : 'مغلق'}
            </span>
          </button>

          {hasAuraMastery && (
            <div className="flex items-center gap-1.5 bg-[#0A1120] border border-amber-400/35 rounded-lg px-2.5 py-1 text-xs">
              <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="text-[#CBD5E1]">{isEn ? 'Aura Blade:' : 'هالة النصل:'}</span>
              <select
                value={profile.auraMasteryElement || ''}
                onChange={(e) =>
                  onSetAuraMasteryElement((e.target.value || null) as MatrixElementId | null)
                }
                className="bg-transparent text-[#FDE68A] font-bold focus:outline-none cursor-pointer"
              >
                <option value="" className="bg-[#0A1120]">
                  {isEn ? 'None' : 'بدون'}
                </option>
                {MATRIX_LIST.map((el) => (
                  <option key={el.id} value={el.id} className="bg-[#0A1120]">
                    {isEn ? el.nameEn : el.nameAr}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(
          [
            { id: 'all', ar: `كل الذهنية (${MENTAL_SKILLS_LIST.length})`, en: `All ${MENTAL_SKILLS_LIST.length} Mental` },
            { id: 'foundation', ar: 'الأساسيات', en: 'Foundation' },
            { id: 'tactical', ar: 'التكتيكية', en: 'Tactical' },
            { id: 'arcane_law', ar: 'القوانين العليا', en: 'Arcane Laws' },
            { id: 'soul_mastery', ar: 'مهارات الروح والتجمد', en: 'Soul Mastery' },
            { id: 'elemental_control', ar: 'التحكم بالعناصر الـ 12', en: '12 Elements' },
            { id: 'body_martial', ar: 'الجسد والعقد القتالية (28)', en: '28 Martial & Body' },
          ] as { id: TreeFilter; ar: string; en: string }[]
        ).map((tItem) => (
          <button
            key={tItem.id}
            type="button"
            onClick={() => setFilter(tItem.id)}
            className={`px-3 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              filter === tItem.id
                ? tItem.id === 'body_martial'
                  ? 'bg-[#E6B85C] text-[#06101E] border-[#FDE68A]'
                  : 'bg-[#38BDF8] text-[#06101E] border-[#BAE6FD]'
                : 'bg-[#0C1426] text-[#CBD5E1] border-white/10 hover:bg-white/10'
            }`}
          >
            {isEn ? tItem.en : tItem.ar}
          </button>
        ))}
      </div>

      {/* 24 Mental Skills Grid */}
      {filter !== 'body_martial' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleSkills.map((skill: MentalSkillDef) => {
            const unlocked = profile.unlockedMentalSkills.includes(skill.id);
            const curLv = profile.mentalSkillLevels[skill.id] || 0;
            const unlockCheck = canUnlockMentalSkill(
              skill.id,
              profile.unlockedMentalSkills,
              profile.avatar.stats,
              profile.gold,
              profile.guildMarks
            );
            const upGold = Math.round(skill.costGold * (0.7 + curLv * 0.45));
            const upMarks = skill.costMarks > 0 ? Math.max(1, Math.round(skill.costMarks * 0.6)) : 0;
            const isMax = unlocked && curLv >= skill.maxLevel;

            return (
              <div
                key={skill.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                  unlocked
                    ? 'bg-[#0D1A2B]/90 border-emerald-400/40'
                    : unlockCheck.ok
                    ? 'bg-[#0C1426] border-[#38BDF8]/35'
                    : 'bg-[#090E1B]/85 border-white/10 opacity-90'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: skill.color }}
                      />
                      <span className="text-xs sm:text-sm font-black text-white truncate">
                        #{skill.index} · {isEn ? skill.nameEn : skill.nameAr}
                      </span>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-bold font-mono tabular-nums shrink-0"
                      style={{
                        backgroundColor: `${skill.color}20`,
                        color: skill.color,
                      }}
                    >
                      {unlocked ? `Lv.${curLv}/${skill.maxLevel}` : isEn ? 'Locked' : 'مقفل'}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                    {isEn ? skill.descEn : skill.descAr}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[#E2E8F0]">
                      {isEn ? skill.effectBadgeEn : skill.effectBadgeAr}
                    </span>
                    {skill.cannotDismantle && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-bold">
                        {isEn ? 'Root Node · Locked' : 'عقدة أصلية · لا تُفكّك'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px]">
                  <span className="text-[#94A3B8] truncate">
                    {!unlocked
                      ? unlockCheck.ok
                        ? `${skill.costGold}G${skill.costMarks ? ` · ${skill.costMarks}M` : ''}`
                        : isEn ? unlockCheck.reasonEn : unlockCheck.reasonAr
                      : isMax
                      ? isEn ? 'Max Mastery' : 'أقصى إتقان'
                      : `${upGold}G${upMarks ? ` · ${upMarks}M` : ''}`}
                  </span>

                  <button
                    type="button"
                    disabled={isMax || (!unlocked && !unlockCheck.ok)}
                    onClick={() => notify(onUnlockOrUpgradeMentalSkill(skill.id).message)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                      isMax
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : unlocked
                        ? 'bg-[#E6B85C] text-[#06101E] hover:bg-[#FDE047]'
                        : unlockCheck.ok
                        ? 'bg-[#38BDF8] text-[#06101E] hover:bg-[#7DD3FC]'
                        : 'bg-white/5 text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    {isMax ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Mastered' : 'متقن'}</span>
                      </>
                    ) : !unlocked && !unlockCheck.ok ? (
                      <>
                        <Lock className="w-3 h-3" />
                        <span>{isEn ? 'Locked' : 'مقفل'}</span>
                      </>
                    ) : unlocked ? (
                      <>
                        <Zap className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Upgrade' : 'ترقية'}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Unlock' : 'تفعيل'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 28 Martial Mechanics: Equipped 3 Node Slots + 15 Body Parts Training */}
      {(filter === 'body_martial' || filter === 'all') && (
        <div className="space-y-4 pt-2 border-t border-white/10">
          <div className="isekai-card p-4 rounded-2xl border border-[#E6B85C]/35 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Swords className="w-4 h-4 text-[#E6B85C]" />
                <div>
                  <h3 className="text-sm font-black text-white">
                    {isEn
                      ? 'Movement & Strike Stances (Node Engine — 28 Mechanics)'
                      : 'عقد وضعيات الحركة والقتال (28 آلية · 15 جزءاً × 13 محركاً)'}
                  </h3>
                  <p className="text-[11px] text-[#94A3B8]">
                    {isEn
                      ? 'Configure 3 Stances cycled by ONE HUD Stance Switcher. Your active Stance directly shapes Movement, Normal Attack, and Heavy Attack!'
                      : 'جهّز 3 وضعيات حركة وقتال تبدّل بينها بزر واحد في الواجهة، وتتحكم مباشرة في حركتك وهجومك العادي والثقيل!'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenNodeComposer()}
                className="system-btn-primary px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <Activity className="w-4 h-4" />
                <span>{isEn ? 'Open Stance Composer' : 'فتح محرر الوضعيات'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {([0, 1, 2] as const).map((slotIdx) => {
                const comboId = profile.equippedMartialSlotIds[slotIdx];
                const combo = allCombos.find((c) => c.id === comboId) || DEFAULT_MARTIAL_COMBOS[slotIdx];
                const compiled = compileMartialCombo(
                  combo,
                  profile.avatar.stats,
                  profile.martialBodyLevels[combo.bodyPart] || 1,
                  profile.mentalSkillLevels.thought_acceleration || 0
                );
                return (
                  <div
                    key={slotIdx}
                    className="p-3 rounded-xl bg-[#0A1120] border border-white/10 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-bold text-[#E6B85C]">
                        {isEn ? `Stance ${slotIdx + 1}/3` : `وضعية ${slotIdx + 1}/3`}
                      </span>
                      <span className="font-mono text-[#FBBF24] tabular-nums">
                        {compiled.staminaCost} {isEn ? 'ST' : 'تحمل'} · ×{compiled.damageMult}
                      </span>
                    </div>
                    <select
                      value={combo.id}
                      onChange={(e) => onEquipMartialComboSlot(slotIdx, e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#070B14] border border-white/15 text-xs font-bold text-white cursor-pointer"
                    >
                      {allCombos.map((c) => (
                        <option key={c.id} value={c.id}>
                          {isEn ? c.nameEn : c.nameAr}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center justify-between text-[10px] text-[#94A3B8]">
                      <span>
                        {Math.round(compiled.startupSec * 1000)}/{Math.round(compiled.activeSec * 1000)}/{Math.round(compiled.recoverySec * 1000)}ms
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenNodeComposer(combo.id, slotIdx)}
                        className="text-[#38BDF8] hover:underline font-bold cursor-pointer"
                      >
                        {isEn ? 'Customize' : 'تخصيص'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 15 Body Parts Training Grid */}
          <div className="isekai-card p-4 rounded-2xl border border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-white">
              <Shield className="w-4 h-4 text-[#34D399]" />
              <span>
                {isEn
                  ? '15 Body Parts & Sensory Organs Conditioning'
                  : 'تدريب أجزاء الجسد والحواس الـ 15 (تأثير مباشر على الدم والتحمل والضربات)'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {BODY_PARTS_LIST.map((part) => {
                const lv = profile.martialBodyLevels[part.id] || 1;
                const cost = Math.round(90 + lv * 85);
                return (
                  <div
                    key={part.id}
                    className="p-2.5 rounded-xl bg-[#090F1E] border border-white/10 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 text-xs">
                        <span className="font-bold text-white truncate">
                          {part.index}. {isEn ? part.nameEn : part.nameAr}
                        </span>
                        <span className="font-mono text-[#34D399] font-bold shrink-0">Lv.{lv}</span>
                      </div>
                      <p className="text-[10px] text-[#94A3B8] mt-0.5 leading-snug">
                        {isEn ? part.perkEn : part.perkAr}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={profile.gold < cost}
                      onClick={() => notify(onUpgradeMartialBodyPart(part.id).message)}
                      className="w-full py-1.5 rounded-lg bg-white/8 hover:bg-white/15 disabled:opacity-40 border border-white/10 text-[11px] font-bold text-[#FDE68A] cursor-pointer tabular-nums"
                    >
                      {isEn ? `Train (${cost}G)` : `تدريب (${cost} ذهب)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
