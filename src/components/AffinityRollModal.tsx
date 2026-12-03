import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Coins,
  Flame,
  Lock,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  BaseElementId,
  ForbiddenElementId,
  MatrixElementId,
  MentalSkillId,
  PlayerProfile,
  StatKey,
} from '../types/game';
import {
  BASE_ELEMENT_PAIRS,
  FORBIDDEN_ELEMENT_IDS,
  INNATE_MAX_TRAITS,
  MATRIX_ELEMENTS,
  computeForbiddenLotteryChancePct,
  getInnateRitualRequirement,
  type AffinityRollOutcome,
} from '../data/elementsMatrix';
import { getSoulArchetype } from '../data/soulCatalog';
import { STORAGE_ITEM_META } from '../data/worldLaws';
import { MENTAL_SKILLS_MAP } from '../data/mentalSkillsTree';

interface AffinityRollModalProps {
  open: boolean;
  profile: PlayerProfile;
  language: AppLanguage;
  onRollAffinity: (isReroll?: boolean) => {
    ok: boolean;
    message: string;
    outcome?: AffinityRollOutcome;
  };
  onPerformRitual?: (
    mode: 'reforge' | 'expand'
  ) => { ok: boolean; succeeded?: boolean; rolledElement?: MatrixElementId; message: string };
  onClose: () => void;
}

const TRAIT_TIER_LABELS: { ar: string; en: string }[] = [
  { ar: 'أحادية الفطرة (1/5)', en: 'Mono Affinity (1/5)' },
  { ar: 'ثنائية الفطرة (2/5)', en: 'Dual Affinity (2/5)' },
  { ar: 'ثلاثية الفطرة (3/5)', en: 'Triple Affinity (3/5)' },
  { ar: 'رباعية الفطرة (4/5)', en: 'Quad Affinity (4/5)' },
  { ar: 'خماسية الفطرة المطلقة (5/5)', en: 'Quintuple Zenith (5/5)' },
];

export const AffinityRollModal: React.FC<AffinityRollModalProps> = ({
  open,
  profile,
  language,
  onRollAffinity,
  onPerformRitual,
  onClose,
}) => {
  const isEn = language === 'en';
  const [rolling, setRolling] = useState(false);
  const [ritualMode, setRitualMode] = useState<'expand' | 'reforge'>('expand');
  const [lastOutcome, setLastOutcome] = useState<AffinityRollOutcome | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  const currentInnates: MatrixElementId[] = useMemo(
    () =>
      profile.innateElements && profile.innateElements.length > 0
        ? profile.innateElements
        : [profile.innateElement],
    [profile.innateElements, profile.innateElement]
  );

  const hasRolled = Boolean(profile.hasRolledAffinity);
  const isPostCreationLocked = Boolean(profile.hasCreatedHero && hasRolled);
  const isMaxTraits = currentInnates.length >= INNATE_MAX_TRAITS;
  const effectiveMode: 'expand' | 'reforge' =
    ritualMode === 'expand' && isMaxTraits ? 'reforge' : ritualMode;

  const ritualReq = useMemo(
    () =>
      getInnateRitualRequirement(effectiveMode, {
        innateElements: currentInnates,
        level: profile.level,
        ritualAttempts: profile.ritualAttempts,
        unlockedMentalSkills: profile.unlockedMentalSkills,
        unlockedBlueprintNodes: profile.unlockedBlueprintNodes,
        stats: profile.avatar.stats,
      }),
    [
      effectiveMode,
      currentInnates,
      profile.level,
      profile.ritualAttempts,
      profile.unlockedMentalSkills,
      profile.unlockedBlueprintNodes,
      profile.avatar.stats,
    ]
  );

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open) return null;

  const innateDef = MATRIX_ELEMENTS[currentInnates[0] || profile.innateElement];
  const weakDef = MATRIX_ELEMENTS[profile.weakElement];
  const lck = Math.max(1, profile.avatar.stats.lck || 1);
  const tierInfo = TRAIT_TIER_LABELS[Math.min(4, Math.max(0, currentInnates.length - 1))];

  const matEntries = Object.entries(ritualReq.materials).filter(([, qty]) => qty > 0);
  const hasGold = profile.gold >= ritualReq.goldCost;
  const hasAllMats = matEntries.every(([matId, qty]) => {
    const have = (profile.physicalBagItems[matId] || 0) + (profile.spatialStorageItems[matId] || 0);
    return have >= qty;
  });
  const hasAllMental = ritualReq.requiredMentalSkills.every((id) =>
    profile.unlockedMentalSkills.includes(id as MentalSkillId)
  );
  const hasEnoughNodes = profile.unlockedBlueprintNodes.length >= ritualReq.minBlueprintNodes;
  const hasLevel = profile.level >= ritualReq.minLevel;
  const statEntries = Object.entries(ritualReq.minStats);
  const hasAllStats = statEntries.every(
    ([sk, minVal]) => (profile.avatar.stats[sk as StatKey] || 1) >= (minVal || 1)
  );
  const canInvokeRitual =
    Boolean(onPerformRitual) &&
    hasGold &&
    hasAllMats &&
    hasAllMental &&
    hasEnoughNodes &&
    hasLevel &&
    hasAllStats;

  const soulDef = getSoulArchetype(profile.soulArchetypeId);
  const forbiddenOddsPct = computeForbiddenLotteryChancePct(lck, profile.soulArchetypeId);

  const handleInitialAwaken = () => {
    setRolling(true);
    window.setTimeout(() => {
      const res = onRollAffinity(false);
      setRolling(false);
      setNotice({ text: res.message, ok: res.ok });
      if (res.outcome) {
        setLastOutcome(res.outcome);
      }
    }, 220);
  };

  const handleInvokeRitual = () => {
    if (!onPerformRitual) return;
    setRolling(true);
    window.setTimeout(() => {
      const res = onPerformRitual(effectiveMode);
      setRolling(false);
      setNotice({
        text: res.message,
        ok: Boolean(res.ok && res.succeeded !== false),
      });
    }, 260);
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[70] bg-[#040812]/90 flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-4xl max-h-[92dvh] landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#E6B85C]/45 overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="landscape-modal-header px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0A1120] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E6B85C]/15 border border-[#E6B85C]/45 flex items-center justify-center text-[#E6B85C] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-black text-white truncate">
                {isEn
                  ? '12-Element Matrix & Innate Affinity Core'
                  : 'مصفوفة العناصر الـ 12 · قلب الفطرة والطقوس الخماسية'}
              </h2>
              <p className="landscape-modal-subtitle text-[11px] sm:text-xs text-[#94A3B8] truncate tabular-nums">
                {isEn
                  ? `${tierInfo.en} · LCK ${lck} · Innate Affinity locks after hero birth and expands only through high-risk Rituals`
                  : `${tierInfo.ar} · الحظ ${lck} · الفطرة ثابتة بعد التأسيس ولا تتغير أو تتعدد إلا بالطقوس`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] p-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[#CBD5E1] flex items-center justify-center cursor-pointer shrink-0"
            aria-label={isEn ? 'Close (Esc)' : 'إغلاق (Esc)'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5">
          {/* Active 1-5 Innate Affinity Slots */}
          <div className="p-4 rounded-xl bg-[#0C1426] border border-[#E6B85C]/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-black text-[#E6B85C]">
                {isEn
                  ? `Awakened Innate Slots (${currentInnates.length}/${INNATE_MAX_TRAITS})`
                  : `السمات الفطرية الموقظة (${currentInnates.length}/${INNATE_MAX_TRAITS})`}
              </span>
              <span className="text-[#94A3B8] tabular-nums">
                {isEn ? 'Resonance: -20% Cost · +25%+ DMG' : 'الرنين الفطري: -20% استهلاك · +25% ضرر'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {Array.from({ length: INNATE_MAX_TRAITS }).map((_, idx) => {
                const elId = currentInnates[idx];
                const elDef = elId ? MATRIX_ELEMENTS[elId] : null;
                return (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-xl border text-center space-y-1 ${
                      elDef
                        ? 'bg-[#081223] border-white/15'
                        : 'bg-[#070B15] border-white/5 opacity-60'
                    }`}
                    style={elDef ? { borderColor: `${elDef.color}65` } : undefined}
                  >
                    <div className="text-[10px] font-mono text-[#94A3B8] tabular-nums">
                      #{idx + 1} {idx === 0 ? (isEn ? 'Core' : 'أصل') : isEn ? 'Trait' : 'سمة'}
                    </div>
                    {elDef ? (
                      <>
                        <div
                          className="w-3.5 h-3.5 rounded-full mx-auto"
                          style={{
                            backgroundColor: elDef.color,
                            boxShadow: `0 0 10px ${elDef.glowColor}`,
                          }}
                        />
                        <div className="text-xs font-black text-white truncate">
                          {isEn ? elDef.nameEn : elDef.nameAr}
                        </div>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 text-[#64748B] mx-auto" />
                        <div className="text-[11px] font-bold text-[#64748B]">
                          {isEn ? 'Sealed' : 'مقفلة'}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Primary vs Opposing Weakness */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div
              className="p-4 rounded-xl border bg-[#0C1426]"
              style={{ borderColor: `${innateDef.color}60` }}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#94A3B8]">
                <span>{isEn ? 'Primary Innate Core' : 'السمة الفطرية الأساسية'}</span>
                <span className="text-[#34D399] font-mono tabular-nums">
                  -20% {isEn ? 'Cost' : 'استهلاك'} · +25%{lastOutcome?.resonanceBonusPct ? `+${lastOutcome.resonanceBonusPct}%` : ''} {isEn ? 'DMG' : 'ضرر'}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <span
                  className="w-4 h-4 rounded-full shrink-0"
                  style={{ backgroundColor: innateDef.color, boxShadow: `0 0 12px ${innateDef.glowColor}` }}
                />
                <span className="text-lg font-black text-white">
                  {isEn ? innateDef.nameEn : innateDef.nameAr}
                </span>
                {isPostCreationLocked && (
                  <span className="text-[11px] text-[#E6B85C] font-bold flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    {isEn ? 'Locked' : 'مقفلة'}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#CBD5E1] mt-1.5 leading-relaxed">
                {isEn ? innateDef.shortLoreEn : innateDef.shortLoreAr}
              </p>
            </div>

            <div
              className="p-4 rounded-xl border bg-[#191017]"
              style={{ borderColor: 'rgba(239, 68, 68, 0.4)' }}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#FCA5A5]">
                <span>{isEn ? 'Opposing Weak Element' : 'العنصر المضاد (نقطة الضعف)'}</span>
                <span className="text-[#FCA5A5] font-mono tabular-nums">
                  +30% {isEn ? 'Cost' : 'استهلاك'} · -25% {isEn ? 'DMG' : 'ضرر'}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <span
                  className="w-4 h-4 rounded-full shrink-0 opacity-85"
                  style={{ backgroundColor: weakDef.color }}
                />
                <span className="text-lg font-black text-[#FEE2E2]">
                  {isEn ? weakDef.nameEn : weakDef.nameAr}
                </span>
              </div>
              <p className="text-xs text-[#E2E8F0]/80 mt-1.5 leading-relaxed">
                {isEn
                  ? 'Unless awakened as a secondary Innate Trait via Rituals, your opposing element costs +30% resources and deals -25% damage.'
                  : 'استخدام العنصر المضاد دون فتحه كسمة إضافية عبر الطقوس يرفع تكلفة الموارد +30% ويخفض الضرر -25%.'}
              </p>
            </div>
          </div>

          {notice && (
            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
                notice.ok
                  ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
                  : 'bg-rose-500/12 border-rose-400/40 text-rose-200'
              }`}
            >
              <span>{notice.text}</span>
              {lastOutcome?.bonusForbiddenSpark && (
                <span className="font-mono text-[#FDE047]">
                  +{isEn ? MATRIX_ELEMENTS[lastOutcome.bonusForbiddenSpark].nameEn : MATRIX_ELEMENTS[lastOutcome.bonusForbiddenSpark].nameAr}
                </span>
              )}
            </div>
          )}

          {/* Birth Soul Archetype Resonance Card */}
          <div
            className="p-4 rounded-xl bg-[#0B1222] border space-y-1.5"
            style={{ borderColor: `${soulDef.color}65` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-black" style={{ color: soulDef.glowColor }}>
                {isEn ? `Birth Soul: ${soulDef.nameEn}` : `الروح الفطرية: ${soulDef.nameAr}`}
              </span>
              <span className="font-mono text-[#FDE047] tabular-nums">
                {isEn
                  ? `Forbidden Lottery Odds: ${forbiddenOddsPct}% (×${soulDef.forbiddenLotteryBoost})`
                  : `احتمال سمة محرّمة بالقرعة: ${forbiddenOddsPct}% (×${soulDef.forbiddenLotteryBoost})`}
              </span>
            </div>
            <p className="text-[11px] text-[#CBD5E1]">{isEn ? soulDef.shortDescEn : soulDef.shortDescAr}</p>
          </div>

          {/* Post-Creation Ritual Altar (Reforge Core OR Expand 1 -> 5 Traits) */}
          {isPostCreationLocked && onPerformRitual && (
            <div className="p-4 rounded-xl bg-[#090F1E] border border-[#38BDF8]/35 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-white">
                    {isEn
                      ? 'Ritual Altar — Pure Random 12-Element Lottery (1 → 5 Traits)'
                      : 'مذبح الطقوس — قرعة الـ 12 عنصراً العشوائية (أحادية ← خماسية)'}
                  </h3>
                  <p className="text-[11px] text-[#94A3B8]">
                    {isEn
                      ? 'All element awakenings are 100% pure random draws across Base and Forbidden traits—impossible to hand-pick. LCK and your Birth Soul shift Forbidden drop rates.'
                      : 'إيقاظ أو إعادة صياغة السمات يتم دائماً عبر قرعة عشوائية 100% تشمل العناصر الأساسية والمحرّمة النادرة (بلا اختيار يدوي)، وتؤثر الروح والحظ في نسبتها.'}
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#050914] border border-white/10">
                  <button
                    type="button"
                    disabled={isMaxTraits}
                    onClick={() => setRitualMode('expand')}
                    className={`px-3 py-1.5 rounded-md text-xs font-black whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                      effectiveMode === 'expand'
                        ? 'bg-[#E6B85C] text-[#06101E]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {isMaxTraits
                      ? isEn ? 'Max 5/5' : 'مكتملة 5/5'
                      : isEn ? `Awaken Trait #${currentInnates.length + 1}` : `إيقاظ سمة #${currentInnates.length + 1}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRitualMode('reforge')}
                    className={`px-3 py-1.5 rounded-md text-xs font-black whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveMode === 'reforge'
                        ? 'bg-[#38BDF8] text-[#06101E]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {isEn ? 'Reforge Core' : 'إعادة صياغة الأصل'}
                  </button>
                </div>
              </div>

              {/* Pure Random Lottery Odds Banner */}
              <div className="p-3 rounded-xl bg-[#0A1326] border border-[#E6B85C]/30 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                <span className="font-bold text-[#E6B85C]">
                  {isEn ? '100% Random Fate Draw Pool:' : 'قرعة القدر العشوائية (12 عنصراً):'}
                </span>
                <span className="text-[#CBD5E1] font-mono">
                  {isEn
                    ? `Base Elements ${(100 - forbiddenOddsPct).toFixed(1)}% · Forbidden Elements ${forbiddenOddsPct}%`
                    : `عناصر أساسية ${(100 - forbiddenOddsPct).toFixed(1)}% · عناصر محرّمة ${forbiddenOddsPct}%`}
                </span>
              </div>

              {/* Ritual Requirements Checklist */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs tabular-nums">
                <div
                  className={`p-2.5 rounded-lg border ${
                    hasGold
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                      : 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                  }`}
                >
                  <div className="text-[10px] opacity-80">{isEn ? 'Gold Tribute' : 'الذهب المطلوب'}</div>
                  <div className="font-mono font-black">
                    {profile.gold.toLocaleString()} / {ritualReq.goldCost.toLocaleString()}G
                  </div>
                </div>

                <div
                  className={`p-2.5 rounded-lg border ${
                    hasLevel && hasAllStats
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                      : 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                  }`}
                >
                  <div className="text-[10px] opacity-80">{isEn ? 'Hero Potential' : 'إمكانات البطل'}</div>
                  <div className="font-mono font-bold text-[11px]">
                    Lv.{profile.level}/{ritualReq.minLevel}
                    {statEntries.map(([sk, minVal]) => (
                      <span key={sk}>
                        {' '}· {sk.toUpperCase()} {profile.avatar.stats[sk as StatKey] || 1}/{minVal}
                      </span>
                    ))}
                  </div>
                </div>

                <div
                  className={`p-2.5 rounded-lg border ${
                    hasEnoughNodes
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                      : 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                  }`}
                >
                  <div className="text-[10px] opacity-80">{isEn ? 'Scrolls & Blueprint Nodes' : 'العقد واللفائف المكتسبة'}</div>
                  <div className="font-mono font-black">
                    {profile.unlockedBlueprintNodes.length} / {ritualReq.minBlueprintNodes}
                  </div>
                </div>

                {matEntries.map(([matId, qty]) => {
                  const have =
                    (profile.physicalBagItems[matId] || 0) + (profile.spatialStorageItems[matId] || 0);
                  const meta = STORAGE_ITEM_META[matId];
                  const matLabel = meta ? (isEn ? meta.nameEn : meta.nameAr) : matId;
                  return (
                    <div
                      key={matId}
                      className={`p-2.5 rounded-lg border ${
                        have >= qty
                          ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                          : 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                      }`}
                    >
                      <div className="text-[10px] opacity-80 truncate">{matLabel}</div>
                      <div className="font-mono font-black">
                        {have} / {qty}
                      </div>
                    </div>
                  );
                })}

                {ritualReq.requiredMentalSkills.map((mId) => {
                  const unlocked = profile.unlockedMentalSkills.includes(mId as MentalSkillId);
                  const def = MENTAL_SKILLS_MAP[mId as MentalSkillId];
                  return (
                    <div
                      key={mId}
                      className={`p-2.5 rounded-lg border ${
                        unlocked
                          ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                          : 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                      }`}
                    >
                      <div className="text-[10px] opacity-80">{isEn ? 'Mental Skill' : 'مهارة ذهنية مطلوبة'}</div>
                      <div className="font-bold truncate text-[11px]">
                        {def ? (isEn ? def.nameEn : def.nameAr) : mId}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Success vs Backlash Risk Bar */}
              <div className="p-3 rounded-xl bg-[#070B15] border border-white/10 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="font-bold text-emerald-300">
                    {isEn ? 'Ritual Success Rate' : 'نسبة نجاح الطقس'}: {ritualReq.successChancePct}%
                  </span>
                  <span className="font-bold text-rose-300">
                    {isEn ? 'Backlash Risk (Consumes Materials)' : 'خطر الارتداد (يستهلك المواد)'}: {ritualReq.backlashRiskPct}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-rose-950/70 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#10B981] to-[#38BDF8] transition-all duration-200"
                    style={{ width: `${ritualReq.successChancePct}%` }}
                  />
                </div>
                <div className="text-[10px] text-[#94A3B8]">
                  {isEn
                    ? `Your LCK (${lck}) and Mental Mastery directly raise Ritual Success up to +24%.`
                    : `سمة الحظ (${lck}) والمهارات الذهنية ترفع نسبة النجاح مباشرة حتى +24%.`}
                </div>
              </div>
            </div>
          )}

          {/* 6 Base Opposing Pairs */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-black text-[#38BDF8]">
              <Flame className="w-4 h-4" />
              <span>
                {isEn
                  ? '6 Base Elements (3 Opposing Pairs)'
                  : 'العناصر الأساسية الستة (3 أزواج متضادة)'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {BASE_ELEMENT_PAIRS.map(([aId, bId]: [BaseElementId, BaseElementId]) => {
                const aDef = MATRIX_ELEMENTS[aId];
                const bDef = MATRIX_ELEMENTS[bId];
                const aInnate = hasRolled && currentInnates.includes(aId);
                const bInnate = hasRolled && currentInnates.includes(bId);
                const aWeak = hasRolled && profile.weakElement === aId && !aInnate;
                const bWeak = hasRolled && profile.weakElement === bId && !bInnate;
                return (
                  <div
                    key={`${aId}_${bId}`}
                    className="p-3 rounded-xl bg-[#090F1E] border border-white/10 flex items-center justify-between gap-2 text-xs"
                  >
                    <div
                      className={`flex-1 p-2 rounded-lg border text-center ${
                        aInnate
                          ? 'bg-emerald-500/15 border-emerald-400 text-white font-black'
                          : aWeak
                          ? 'bg-rose-500/10 border-rose-400/50 text-rose-200'
                          : 'bg-white/5 border-white/10 text-[#CBD5E1]'
                      }`}
                    >
                      <div className="w-2.5 h-2.5 rounded-full mx-auto mb-1" style={{ backgroundColor: aDef.color }} />
                      <div>{isEn ? aDef.nameEn : aDef.nameAr}</div>
                    </div>
                    <span className="text-[#64748B] font-mono text-[11px] font-bold">⇄</span>
                    <div
                      className={`flex-1 p-2 rounded-lg border text-center ${
                        bInnate
                          ? 'bg-emerald-500/15 border-emerald-400 text-white font-black'
                          : bWeak
                          ? 'bg-rose-500/10 border-rose-400/50 text-rose-200'
                          : 'bg-white/5 border-white/10 text-[#CBD5E1]'
                      }`}
                    >
                      <div className="w-2.5 h-2.5 rounded-full mx-auto mb-1" style={{ backgroundColor: bDef.color }} />
                      <div>{isEn ? bDef.nameEn : bDef.nameAr}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 6 Rare / Forbidden Elements + Law of Death */}
          <div className="p-4 rounded-xl bg-[#160D1A] border border-rose-500/35 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#FDA4AF]">
                <ShieldAlert className="w-4 h-4 text-[#F43F5E]" />
                <span>
                  {isEn
                    ? '6 Forbidden Elements & Law of Death'
                    : 'العناصر المتقدمة والمحرمة الستة · قانون الموت للمحرمات'}
                </span>
              </div>
              <span className="text-[11px] font-mono text-[#FDE047] tabular-nums">
                {profile.unlockedForbiddenElements.length}/6 {isEn ? 'Authorized' : 'مصرح بها'}
              </span>
            </div>
            <p className="text-[11px] text-[#E2E8F0]/80 leading-relaxed">
              {isEn
                ? 'Forbidden elements cannot be used safely without awakening them via LCK, Rituals, or the 24-Skill Mental Tree. Casting them unauthorized triggers lethal Blood + Soul drain.'
                : 'العناصر المحرمة لا تُكتسب بشكل طبيعي؛ إلقاء أي مهارة محرمة دون تصريحها أو إيقاظها يطبّق «قانون الموت للمحرمات» ويستنزف الدم والروح فوراً!'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {FORBIDDEN_ELEMENT_IDS.map((fId: ForbiddenElementId) => {
                const def = MATRIX_ELEMENTS[fId];
                const unlocked =
                  currentInnates.includes(fId) ||
                  profile.unlockedForbiddenElements.includes(fId) ||
                  profile.unlockedMentalSkills.includes(`elem_${fId}`);
                return (
                  <div
                    key={fId}
                    className={`p-2 rounded-lg border text-center text-[11px] ${
                      unlocked
                        ? 'bg-emerald-500/12 border-emerald-400/50 text-emerald-200 font-bold'
                        : 'bg-[#090C14] border-white/10 text-[#94A3B8]'
                    }`}
                  >
                    <div
                      className="w-3 h-3 rounded-full mx-auto mb-1"
                      style={{ backgroundColor: def.color }}
                    />
                    <div className="truncate">{isEn ? def.nameEn : def.nameAr}</div>
                    <div className="text-[9px] mt-0.5 opacity-80">
                      {unlocked
                        ? isEn ? 'Authorized' : 'مُصرّح'
                        : isEn ? 'Law of Death' : 'محرّم'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="landscape-modal-footer px-4 sm:px-6 py-3.5 border-t border-white/10 bg-[#0A1120] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
            <AlertTriangle className="w-4 h-4 text-[#E6B85C] shrink-0" />
            <span>
              {isPostCreationLocked
                ? isEn
                  ? `Locked after hero birth — use the Ritual Altar above (Your Gold: ${profile.gold.toLocaleString()}G)`
                  : `الفطرة مقفلة بعد التأسيس — استخدم مذبح الطقوس أعلاه (رصيدك: ${profile.gold.toLocaleString()} ذهب)`
                : isEn
                  ? 'First Affinity Awakening is FREE — awaken your Innate Element!'
                  : 'أول إيقاظ للسمة الفطرية مجاني بالكامل — اسحب الآن لتحديد عنصرك!'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!isPostCreationLocked ? (
              <button
                type="button"
                disabled={rolling}
                onClick={handleInitialAwaken}
                className="system-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {rolling
                    ? isEn ? 'Resonating...' : 'جارٍ التناغم...'
                    : isEn ? 'Awaken Innate Affinity' : 'إيقاظ السمة الفطرية'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={rolling || !canInvokeRitual}
                onClick={handleInvokeRitual}
                className="system-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
              >
                <Coins className="w-4 h-4" />
                <span>
                  {rolling
                    ? isEn ? 'Channeling Ritual...' : 'جارٍ تنفيذ الطقس...'
                    : effectiveMode === 'expand'
                      ? isEn
                        ? `Invoke Expansion Ritual (${ritualReq.goldCost}G)`
                        : `طقس إيقاظ السمة #${currentInnates.length + 1} (${ritualReq.goldCost} ذهب)`
                      : isEn
                        ? `Invoke Reforge Ritual (${ritualReq.goldCost}G)`
                        : `طقس إعادة الصياغة (${ritualReq.goldCost} ذهب)`}
                </span>
              </button>
            )}
            {hasRolled ? (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500 text-[#052e16] text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{isEn ? 'Confirm & Continue' : 'تأكيد والمتابعة'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-bold text-[#CBD5E1] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isEn ? 'Later' : 'لاحقاً'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
