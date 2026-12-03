import React, { useEffect, useState } from 'react';
import {
  Brain,
  Clock,
  Flame,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { AppLanguage, PlayerProfile } from '../types/game';
import {
  SOUL_FREEZE_BASE_MS,
  evaluateSoulFreezeStatus,
  formatFreezeCountdown,
  getSoulArchetype,
} from '../data/soulCatalog';

interface SoulFreezeModalProps {
  open: boolean;
  onClose: () => void;
  language: AppLanguage;
  profile: PlayerProfile;
  onUseConsumable: (itemId: 'soul_elixir' | 'phoenix_soul_crystal') => { ok: boolean; message: string };
  onOpenAccountsModal: () => void;
  onOpenMentalTree: () => void;
}

export const SoulFreezeModal: React.FC<SoulFreezeModalProps> = ({
  open,
  onClose,
  language,
  profile,
  onUseConsumable,
  onOpenAccountsModal,
  onOpenMentalTree,
}) => {
  const isEn = language === 'en';
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    if (!open) {
      setNotice(null);
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const status = evaluateSoulFreezeStatus({
    soulFreezeUntil: profile.soulFreezeUntil,
    soulFrozenAt: profile.soulFrozenAt,
    soulFreezeDurationMs: profile.soulFreezeDurationMs || SOUL_FREEZE_BASE_MS,
    soulArchetypeId: profile.soulArchetypeId,
    unlockedMentalSkills: profile.unlockedMentalSkills,
    now: nowMs,
  });
  const soulDef = getSoulArchetype(profile.soulArchetypeId);
  const elixirQty = profile.consumables.soul_elixir || 0;
  const crystalQty = profile.consumables.phoenix_soul_crystal || 0;

  const handleUseItem = (itemId: 'soul_elixir' | 'phoenix_soul_crystal') => {
    const res = onUseConsumable(itemId);
    setNotice({ text: res.message, ok: res.ok });
    if (res.ok && itemId === 'phoenix_soul_crystal') {
      window.setTimeout(() => onClose(), 320);
    }
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-[86] bg-[#040812]/90 backdrop-blur-md flex flex-col p-2.5 sm:p-5 overflow-y-auto overscroll-contain"
      onClick={onClose}
    >
      <div
        className="m-auto w-full max-w-2xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-cyan-400/50 bg-[#081020] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="landscape-modal-header px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/10 bg-[#0B162C] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/45 flex items-center justify-center text-cyan-300 shrink-0">
              <Snowflake className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-black text-white truncate">
                {isEn
                  ? 'Soul Exhaustion — Total Character Freeze'
                  : 'إرهاق الروح التام — تجمد الشخصية للاستعادة'}
              </h2>
              <p className="landscape-modal-subtitle text-xs text-cyan-200/80 truncate">
                {isEn
                  ? `${profile.avatar.name} · Vessel sealed safely until Soul restores to 100%`
                  : `${profile.avatar.name} · الشخصية مجمدة مؤقتاً لحماية روحها حتى تبلغ 100%`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'إغلاق'}
            className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-[#CBD5E1] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {notice && (
            <div
              className={`px-4 py-2.5 rounded-xl border text-xs font-bold ${
                notice.ok
                  ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
                  : 'bg-rose-500/12 border-rose-400/40 text-rose-200'
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* Countdown & Recovery Progress */}
          <div className="p-5 rounded-2xl bg-[#0B172F] border border-cyan-400/35 text-center space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-cyan-200">
              <Clock className="w-4 h-4 text-cyan-300" />
              <span>
                {status.isFrozen
                  ? isEn ? 'Remaining Recovery Time (Base 27h)' : 'الوقت المتبقي لفك التجمد الكامل (الأساس 27 ساعة)'
                  : isEn ? 'Soul Recovery Complete!' : 'اكتملت استعادة الروح 100%!'}
              </span>
            </div>

            <div dir="ltr" className="text-3xl sm:text-4xl font-mono font-black text-white tracking-wider tabular-nums">
              {status.isFrozen ? formatFreezeCountdown(status.remainingMs) : '00:00:00'}
            </div>

            <div className="w-full h-3 rounded-full bg-[#060B16] border border-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(2, status.recoveryPct))}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-[#CBD5E1]">
              <span>
                {isEn ? 'Restored:' : 'نسبة الاستعادة:'}{' '}
                <strong className="text-emerald-300 font-mono">{status.recoveryPct}% / 100%</strong>
              </span>
              <span>
                {isEn ? 'Recovery Speed:' : 'سرعة التعافي الحالية:'}{' '}
                <strong className="text-[#E6B85C] font-mono">×{status.speedMultiplier.toFixed(2)}</strong>
              </span>
            </div>
          </div>

          {/* Why & Accelerators Breakdown */}
          <div className="p-4 rounded-xl bg-[#0A1120] border border-white/10 space-y-2 text-xs">
            <div className="font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {isEn ? 'Your Account Is Safe — No Permanent Deletion' : 'حسابك محفوظ بالكامل — لا حذف للشخصية'}
              </span>
            </div>
            <p className="text-[#94A3B8] leading-relaxed">
              {isEn
                ? `Your Birth Soul (${soulDef.nameEn}) shields you from erasure. Combat and exploration lock during total Soul exhaustion until recovery reaches 100%, unless accelerated by Spiritual Recovery skills or Soul Elixirs.`
                : `روحك الفطرية (${soulDef.nameAr}) تمنع تلف الحساب نهائياً. تتجمد الشخصية عن القتال والاستكشاف عند وصول الروح للصفر حتى تكتمل الاستعادة إلى 100% — ويمكن تسريعها أو استخدام المهارات والترياقات الروحية أو اللعب بحساب شخصية أخرى.`}
            </p>
          </div>

          {/* Recovery Consumables */}
          <div className="grid grid-cols-1 sm:grid-cols-2 landscape-grid-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#0E182D] border border-purple-400/35 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-black text-purple-200">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-purple-300" />
                    <span>{isEn ? 'Pure Soul Elixir' : 'إكسير الروح النقي'}</span>
                  </span>
                  <span className="font-mono text-white tabular-nums">×{elixirQty}</span>
                </div>
                <p className="text-[11px] text-[#94A3B8] mt-1">
                  {isEn ? 'Cuts 6 hours off remaining Freeze instantly.' : 'يقلّص 6 ساعات فوراً من مدة تجمد الروح.'}
                </p>
              </div>
              <button
                type="button"
                disabled={elixirQty <= 0 || !status.isFrozen}
                onClick={() => handleUseItem('soul_elixir')}
                className="min-h-[38px] w-full rounded-lg bg-purple-500/25 hover:bg-purple-500/35 disabled:opacity-40 border border-purple-400/45 text-xs font-black text-white cursor-pointer"
              >
                {isEn ? 'Drink Elixir (-6h)' : 'شرب الإكسير (-6 ساعات)'}
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#1A1222] border border-amber-400/40 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-black text-amber-200">
                  <span className="flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span>{isEn ? 'Phoenix Soul Crystal' : 'بلورة بعث الروح'}</span>
                  </span>
                  <span className="font-mono text-white tabular-nums">×{crystalQty}</span>
                </div>
                <p className="text-[11px] text-[#94A3B8] mt-1">
                  {isEn ? 'Shatters the 27h Freeze immediately & restores 100% Soul.' : 'تحطم التجمد فوراً وتعيد الروح إلى 100% بالكامل.'}
                </p>
              </div>
              <button
                type="button"
                disabled={crystalQty <= 0 || !status.isFrozen}
                onClick={() => handleUseItem('phoenix_soul_crystal')}
                className="min-h-[38px] w-full rounded-lg bg-amber-500/25 hover:bg-amber-500/35 disabled:opacity-40 border border-amber-400/50 text-xs font-black text-[#FDE68A] cursor-pointer"
              >
                {isEn ? 'Shatter Freeze (100%)' : 'فك التجمد الآن (100%)'}
              </button>
            </div>
          </div>

          {/* Alternative Actions: Switch Account or Study Spiritual Skills */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMentalTree();
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/12 border border-white/15 text-xs font-bold text-[#E2E8F0] flex items-center gap-2 cursor-pointer"
            >
              <Brain className="w-4 h-4 text-[#38BDF8]" />
              <span>{isEn ? 'Soul Recovery Skills Tree' : 'شجرة مهارات تسريع الروح'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAccountsModal();
              }}
              className="system-btn-primary min-h-[42px] px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>{isEn ? 'Switch / Create Another Hero' : 'الانتقال أو إنشاء شخصية أخرى'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
