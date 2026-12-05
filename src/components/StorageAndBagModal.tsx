import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Backpack, Box, Lock, Sparkles, X, Zap } from 'lucide-react';
import type { AppLanguage, PlayerProfile, StorageContainer } from '../types/game';
import {
  PHYSICAL_BAGS,
  SPATIAL_STORAGE_TIERS,
  STORAGE_ITEM_META,
  WORLD_MANA_STAMINA_LAWS,
  computeContainerUsedM3,
  getPhysicalBagCapacityM3,
  getSpatialCapacityM3,
  getSpatialTier,
} from '../data/worldLaws';

interface StorageAndBagModalProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  language: AppLanguage;
  inCombat?: boolean;
  inSafeCity?: boolean;
  onTransferItem: (
    itemId: string,
    from: StorageContainer,
    to: StorageContainer,
    qty?: number
  ) => { ok: boolean; message: string };
  onUpgradeSpatial?: () => { ok: boolean; message: string };
  onRequestSpatialOpenInCombat?: () => boolean;
  onRequestSpatialTransferInCombat?: () => boolean;
  onGoToStore?: () => void;
}

export const StorageAndBagModal: React.FC<StorageAndBagModalProps> = ({
  open,
  onClose,
  profile,
  language,
  inCombat = false,
  inSafeCity = false,
  onTransferItem,
  onUpgradeSpatial,
  onRequestSpatialOpenInCombat,
  onRequestSpatialTransferInCombat,
  onGoToStore,
}) => {
  const isEn = language === 'en';
  const combatManaApplies = inCombat && !inSafeCity;
  const [spatialUnlockedThisOpen, setSpatialUnlockedThisOpen] = useState(!combatManaApplies);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc, true);
    return () => window.removeEventListener('keydown', handleEsc, true);
  }, [open, onClose]);

  if (!open) return null;

  const equippedBag = profile.equippedPhysicalBag ? PHYSICAL_BAGS[profile.equippedPhysicalBag] : null;
  const bagCap = getPhysicalBagCapacityM3(profile.equippedPhysicalBag);
  const bagUsed = computeContainerUsedM3(profile.physicalBagItems);
  const spatialTier = getSpatialTier(profile.spatialStorageLevel);
  const spatialCap = getSpatialCapacityM3(profile.spatialStorageLevel);
  const spatialUsed = computeContainerUsedM3(profile.spatialStorageItems);
  const nextTier = SPATIAL_STORAGE_TIERS[profile.spatialStorageLevel];

  const isSpatialAccessible = !combatManaApplies || spatialUnlockedThisOpen;

  const handleUnlockSpatialInCombat = () => {
    if (!combatManaApplies || spatialUnlockedThisOpen) return;
    if (onRequestSpatialOpenInCombat && !onRequestSpatialOpenInCombat()) {
      setNotice(
        isEn
          ? `Insufficient Mana (${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} Mana needed to open Spatial Rift in combat).`
          : `المانا لا تكفي (${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} مانا لفتح المخزن الفراغي أثناء القتال).`
      );
      return;
    }
    setSpatialUnlockedThisOpen(true);
    setNotice(
      isEn
        ? `Spatial Rift opened (-${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} Mana). Closes for 0 Mana when exited.`
        : `تم فتح المخزن الفراغي (-${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} مانا). يعود لاستهلاك 0 مانا فور إغلاقه.`
    );
  };

  const handleTransfer = (itemId: string, from: StorageContainer, to: StorageContainer, qty: number) => {
    if (combatManaApplies && !isSpatialAccessible) {
      setNotice(isEn ? 'Open Spatial Rift first!' : 'افتح المخزن الفراغي أولاً!');
      return;
    }
    if (combatManaApplies && onRequestSpatialTransferInCombat && !onRequestSpatialTransferInCombat()) {
      setNotice(
        isEn
          ? `Need ${WORLD_MANA_STAMINA_LAWS.spatialTransferMana} Mana to transfer items with Spatial Storage in combat.`
          : `تحتاج ${WORLD_MANA_STAMINA_LAWS.spatialTransferMana} مانا لنقل الأغراض مع المخزن الفراغي أثناء القتال.`
      );
      return;
    }
    const res = onTransferItem(itemId, from, to, qty);
    setNotice(res.message);
  };

  const bagEntries = Object.entries(profile.physicalBagItems).filter(([, q]) => q > 0);
  const spatialEntries = Object.entries(profile.spatialStorageItems).filter(([, q]) => q > 0);

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[70] bg-[#060A14]/92 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
    >
      <div className="my-auto w-full max-w-4xl max-h-[92%] landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/35 overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="landscape-modal-header px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0A1120] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ArrowLeftRight className="w-5 h-5 text-[#E6B85C] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-extrabold text-[#F8FAFC] truncate">
                {isEn ? 'Physical Bag & Spatial Storage Skill' : 'الحقيبة المادية ومهارة المخزن الفراغي'}
              </h2>
              <p className="text-[11px] text-[#94A3B8] truncate">
                {inCombat && inSafeCity
                  ? isEn
                    ? 'Safe City Sanctuary (0 Mana): Organize your Physical Bag & Spatial Vault freely.'
                    : 'داخل المدينة الآمنة (0 مانا): نظّم حقيبتك المادية ومخزنك الفراغي مجاناً.'
                  : inCombat
                    ? isEn
                      ? `Wilderness Mode: Physical Bag = 0 Mana · Spatial Rift = ${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} Mana open + ${WORLD_MANA_STAMINA_LAWS.spatialTransferMana} Mana transfer`
                      : `خارج المدن: الحقيبة المادية = 0 مانا · المخزن الفراغي = ${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} مانا للفتح + ${WORLD_MANA_STAMINA_LAWS.spatialTransferMana} مانا للنقل`
                    : isEn
                      ? 'Safe Hub Management (0 Mana): Organize items between your Physical Bag and Spatial Dimension.'
                      : 'تنظيم آمن (0 مانا): انقل أغراضك بحرية بين حقيبتك المادية ومخزنك الفراغي.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#16223A] hover:bg-[#223254] text-[#F1F5F9] cursor-pointer shrink-0"
            aria-label={isEn ? 'Close' : 'إغلاق'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {notice && (
          <div className="px-4 sm:px-6 py-2 bg-[#0F1B33] border-b border-[#38BDF8]/25 text-xs font-semibold text-[#7DD3FC]">
            {notice}
          </div>
        )}

        {/* Dual Containers */}
        <div className="landscape-modal-body p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {/* Left: Physical Bag (0 Mana) */}
          <div className="bg-[#0B1222] border border-[#E6B85C]/30 rounded-xl p-3.5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Backpack className="w-5 h-5 text-[#E6B85C] shrink-0" />
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[#F8FAFC] truncate">
                    {equippedBag
                      ? isEn
                        ? equippedBag.nameEn
                        : equippedBag.nameAr
                      : isEn
                        ? 'No Physical Bag Equipped'
                        : 'لا توجد حقيبة مادية مجهزة'}
                  </div>
                  <div className="text-[11px] text-[#34D399] font-semibold">
                    {isEn ? 'Physical Gear · 0 Mana Always' : 'عتاد مادي · يستهلك 0 مانا دائماً'}
                  </div>
                </div>
              </div>
              <div className="text-end shrink-0">
                <div dir="ltr" className="inline-block font-mono-num text-xs font-bold text-[#E6B85C] tabular-nums">
                  {bagUsed} / {bagCap} m³
                </div>
              </div>
            </div>

            <div className="w-full h-1.5 bg-[#070B14] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#E6B85C] transition-all"
                style={{ width: `${bagCap > 0 ? Math.min(100, (bagUsed / bagCap) * 100) : 0}%` }}
              />
            </div>

            {!equippedBag ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-3 bg-[#070B14] rounded-lg border border-white/10 space-y-2.5">
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Buy a Physical Bag in the Store so you can carry potions & resources with ZERO Mana cost in battle.'
                    : 'اشترِ حقيبة مادية من المتجر لحمل الجرعات والموارد أثناء القتال بدون استهلاك أي نقطة مانا.'}
                </p>
                {onGoToStore && !inCombat && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToStore();
                    }}
                    className="system-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    {isEn ? 'Browse Physical Bags' : 'شراء حقيبة من المتجر'}
                  </button>
                )}
              </div>
            ) : bagEntries.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B] bg-[#070B14] rounded-lg border border-white/5">
                {isEn ? 'Physical Bag is empty.' : 'الحقيبة المادية فارغة حالياً.'}
              </div>
            ) : (
              <div className="space-y-1.5">
                {bagEntries.map(([id, qty]) => {
                  const meta = STORAGE_ITEM_META[id];
                  const vol = ((meta?.volumeM3 ?? 0.08) * qty).toFixed(2);
                  return (
                    <div
                      key={id}
                      className="bg-[#070B14] border border-white/10 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#F1F5F9] truncate">
                          {meta ? (isEn ? meta.nameEn : meta.nameAr) : id}
                        </div>
                        <div dir="ltr" className="inline-block text-[10px] text-[#94A3B8] font-mono-num tabular-nums">
                          ×{qty} · {vol} m³
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTransfer(id, 'bag', 'spatial', 1)}
                          className="px-2 py-1 rounded bg-[#162034] hover:bg-[#1E2E4C] text-[10px] font-bold text-[#38BDF8] whitespace-nowrap cursor-pointer"
                        >
                          {isEn ? '→ Spatial ×1' : 'للفراغي ×1'}
                        </button>
                        {qty > 1 && (
                          <button
                            type="button"
                            onClick={() => handleTransfer(id, 'bag', 'spatial', qty)}
                            className="px-2 py-1 rounded bg-[#162034] hover:bg-[#1E2E4C] text-[10px] font-bold text-[#CBD5E1] whitespace-nowrap cursor-pointer"
                          >
                            {isEn ? 'All' : 'الكل'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Spatial Storage Skill */}
          <div className="bg-[#0B1222] border border-[#38BDF8]/35 rounded-xl p-3.5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Box className="w-5 h-5 text-[#38BDF8] shrink-0" />
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[#F8FAFC] truncate">
                    {isEn ? spatialTier.nameEn : spatialTier.nameAr} (Lv.{spatialTier.level})
                  </div>
                  <div className="text-[11px] text-[#7DD3FC] font-semibold">
                    {isEn
                      ? 'Spatial Skill · 0 Mana when closed'
                      : 'مهارة فراغية · 0 مانا عند الإغلاق'}
                  </div>
                </div>
              </div>
              <div dir="ltr" className="inline-block font-mono-num text-xs font-bold text-[#38BDF8] tabular-nums shrink-0">
                {spatialUsed} / {spatialCap} m³
              </div>
            </div>

            <div className="w-full h-1.5 bg-[#070B14] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#38BDF8] to-[#A855F7] transition-all"
                style={{ width: `${Math.min(100, (spatialUsed / Math.max(0.1, spatialCap)) * 100)}%` }}
              />
            </div>

            {!isSpatialAccessible ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-7 px-3 bg-[#070B14] rounded-lg border border-[#A855F7]/30 space-y-3">
                <Lock className="w-7 h-7 text-[#C084FC]" />
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#F8FAFC]">
                    {isEn ? 'Spatial Storage Rift Sealed (0 Mana)' : 'بوابة المخزن الفراغي مغلقة حالياً (0 مانا)'}
                  </div>
                  <p className="text-[11px] text-[#94A3B8]">
                    {isEn
                      ? `Opening the Spatial Dimension during combat casts ${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} Mana (+${WORLD_MANA_STAMINA_LAWS.spatialTransferMana} Mana per transfer).`
                      : `فتح البُعد الفراغي أثناء المعركة يستهلك ${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} مانا (+${WORLD_MANA_STAMINA_LAWS.spatialTransferMana} مانا عند كل نقل).`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleUnlockSpatialInCombat}
                  className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>
                    {isEn
                      ? `Open Spatial Rift (-${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} Mana)`
                      : `فتح المخزن الفراغي (-${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} مانا)`}
                  </span>
                </button>
              </div>
            ) : spatialEntries.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B] bg-[#070B14] rounded-lg border border-white/5">
                {isEn ? 'Spatial Dimension is empty.' : 'المخزن الفراغي فارغ حالياً.'}
              </div>
            ) : (
              <div className="space-y-1.5">
                {spatialEntries.map(([id, qty]) => {
                  const meta = STORAGE_ITEM_META[id];
                  const vol = ((meta?.volumeM3 ?? 0.08) * qty).toFixed(2);
                  return (
                    <div
                      key={id}
                      className="bg-[#070B14] border border-white/10 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#F1F5F9] truncate">
                          {meta ? (isEn ? meta.nameEn : meta.nameAr) : id}
                        </div>
                        <div dir="ltr" className="inline-block text-[10px] text-[#94A3B8] font-mono-num tabular-nums">
                          ×{qty} · {vol} m³
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={!equippedBag}
                          onClick={() => handleTransfer(id, 'spatial', 'bag', 1)}
                          className="px-2 py-1 rounded bg-[#162034] hover:bg-[#1E2E4C] disabled:opacity-40 text-[10px] font-bold text-[#E6B85C] whitespace-nowrap cursor-pointer"
                        >
                          {isEn ? '→ Bag ×1' : 'للحقيبة ×1'}
                        </button>
                        {qty > 1 && (
                          <button
                            type="button"
                            disabled={!equippedBag}
                            onClick={() => handleTransfer(id, 'spatial', 'bag', qty)}
                            className="px-2 py-1 rounded bg-[#162034] hover:bg-[#1E2E4C] disabled:opacity-40 text-[10px] font-bold text-[#CBD5E1] whitespace-nowrap cursor-pointer"
                          >
                            {isEn ? 'All' : 'الكل'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Upgrade bar (outside combat) */}
            {!inCombat && nextTier && onUpgradeSpatial && (
              <div className="mt-auto pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                <div className="text-[11px] text-[#CBD5E1]">
                  {isEn
                    ? `Expand to ${nextTier.capacityM3} m³`
                    : `ترقية إلى ${nextTier.capacityM3} م³`}{' '}
                  <span className="text-[#E6B85C] font-mono-num">
                    ({nextTier.upgradeCostGold}G
                    {nextTier.upgradeCostMarks > 0 ? ` · ${nextTier.upgradeCostMarks}M` : ''}
                    {nextTier.upgradeCostGems > 0 ? ` · ${nextTier.upgradeCostGems}💎` : ''})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setNotice(onUpgradeSpatial().message)}
                  className="px-3 py-1.5 rounded-lg bg-[#0F243F] hover:bg-[#17355C] border border-[#38BDF8]/40 text-xs font-bold text-[#38BDF8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Expand' : 'ترقية'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
