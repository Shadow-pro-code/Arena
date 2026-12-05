import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Backpack,
  BedDouble,
  Box,
  CheckCircle2,
  Coins,
  FlaskConical,
  Hammer,
  KeyRound,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  CompanionOrder,
  CompanionUnlockKind,
  ConsumableId,
  PhysicalBagId,
  PlayerProfile,
  WeaponId,
  WorldBuildingDef,
} from '../types/game';
import {
  CITY_PARDON_BASE_GOLD,
  COMPANION_BOND_MAX_LEVEL,
  COMPANION_CONTRACTS,
  DUNGEON_SEAL_COST_GOLD,
  DUNGEON_SEAL_COST_MARKS,
  INN_REST_COST_GOLD,
  MAX_INFUSION_PER_MATERIAL,
  MAX_WEAPON_FUSION_TIER,
  MERCENARY_ARCHETYPES,
  PHYSICAL_BAG_LIST,
  REPLICATABLE_MATERIALS,
  SPATIAL_STORAGE_TIERS,
  SPIRIT_FORMS,
  WEAPON_INFUSION_GOLD_COST,
  WORLD_CITIES,
  WORLD_TEMPLES,
  checkTempleQualification,
  getCompanionBondUpgradeCost,
  getSpatialCapacityM3,
  getSpatialTier,
} from '../data/worldLaws';
import {
  CONSUMABLE_LIST,
  CRAFTING_RECIPES,
  NPC_JOB_LIST,
  WEAPONS,
  getWeaponUpgradeCostGold,
} from '../data/gameCatalog';
import { trDesc, trEntity } from '../i18n/translations';

interface BuildingInteriorModalProps {
  building: WorldBuildingDef | null;
  profile: PlayerProfile;
  language: AppLanguage;
  onClose: () => void;
  onRestAtInn?: () => { ok: boolean; message: string };
  onPlayerFullRestore?: () => void;
  onBuyDungeonSeal?: (method: 'gold' | 'marks') => { ok: boolean; message: string };
  onUnlockCompanion?: (kind: CompanionUnlockKind, archetypeId?: string) => { ok: boolean; message: string };
  onSelectCompanionArchetype?: (archetypeId: string) => { ok: boolean; message: string };
  onUpgradeCompanionBond?: () => { ok: boolean; message: string };
  onSetCompanionOrder?: (order: CompanionOrder) => void;
  onAcceptNpcJob?: (jobId: string) => { ok: boolean; message: string };
  onCompleteNpcJob?: (jobId: string) => { ok: boolean; message: string };
  onSellAllResources?: () => { ok: boolean; message: string };
  onUpgradeWeapon?: (id: WeaponId, useStone?: boolean) => { ok: boolean; message: string };
  onInfuseWeaponMaterial?: (weaponId: WeaponId, material: 'ore' | 'crystal' | 'herb') => { ok: boolean; message: string };
  onFuseWeapons?: (targetWeaponId: WeaponId, sacrificeWeaponId: WeaponId) => { ok: boolean; message: string };
  onReplicateRawMaterial?: (materialId: 'herb' | 'ore' | 'crystal' | 'awakening_crystal' | 'void_essence', count?: number) => { ok: boolean; message: string };
  onPardonCityBan?: (cityId: string) => { ok: boolean; message: string };
  onCraftRecipe?: (recipeId: string) => { ok: boolean; message: string };
  onBuyOrEquipPhysicalBag?: (bagId: PhysicalBagId) => { ok: boolean; message: string };
  onBuyConsumable?: (id: ConsumableId, qty?: number) => { ok: boolean; message: string };
  onOpenStorage?: () => void;
  onUpgradeSpatialStorage?: () => { ok: boolean; message: string };
}

export const BuildingInteriorModal: React.FC<BuildingInteriorModalProps> = ({
  building,
  profile,
  language,
  onClose,
  onRestAtInn,
  onPlayerFullRestore,
  onBuyDungeonSeal,
  onUnlockCompanion,
  onSelectCompanionArchetype,
  onUpgradeCompanionBond,
  onSetCompanionOrder,
  onAcceptNpcJob,
  onCompleteNpcJob,
  onSellAllResources,
  onUpgradeWeapon,
  onInfuseWeaponMaterial,
  onFuseWeapons,
  onReplicateRawMaterial,
  onPardonCityBan,
  onCraftRecipe,
  onBuyOrEquipPhysicalBag,
  onBuyConsumable,
  onOpenStorage,
  onUpgradeSpatialStorage,
}) => {
  const [notice, setNotice] = useState<string>('');
  const isEn = language === 'en';

  if (!building) return null;

  const equippedWeapon = WEAPONS[profile.avatar.weaponId];
  const equippedWeaponLv = profile.weaponLevels[profile.avatar.weaponId] || 1;
  const upgradeGoldCost = getWeaponUpgradeCostGold(equippedWeaponLv);
  const spatialTier = getSpatialTier(profile.spatialStorageLevel);
  const nextSpatialTier = SPATIAL_STORAGE_TIERS[profile.spatialStorageLevel];
  const stoneRecipe = CRAFTING_RECIPES.find((r) => r.resultKind === 'sharpening_stone');

  const showMsg = (msg: string) => {
    setNotice(msg);
  };

  const renderInteriorHeaderIcon = () => {
    switch (building.interiorKind) {
      case 'inn':
        return <BedDouble className="w-5 h-5" style={{ color: building.accentColor }} />;
      case 'guild_hall':
        return <KeyRound className="w-5 h-5" style={{ color: building.accentColor }} />;
      case 'blacksmith':
        return <Hammer className="w-5 h-5" style={{ color: building.accentColor }} />;
      case 'bag_shop':
        return <Backpack className="w-5 h-5" style={{ color: building.accentColor }} />;
      case 'arcane_tower':
        return <Sparkles className="w-5 h-5" style={{ color: building.accentColor }} />;
    }
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute inset-0 z-[55] bg-[#060A14]/95 flex flex-col p-2.5 sm:p-6 overflow-y-auto overscroll-contain"
    >
      <div className="m-auto w-full max-w-3xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#E6B85C]/40 overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="landscape-modal-header flex items-start justify-between gap-3 border-b border-white/10 p-4 sm:px-6 sm:py-4 bg-[#0A1120] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold" style={{ color: building.accentColor }}>
              {renderInteriorHeaderIcon()}
              <span>{isEn ? building.keeperNameEn : building.keeperNameAr}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#F8FAFC] mt-0.5 truncate">
              {isEn ? building.nameEn : building.nameAr}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#94A3B8] mt-0.5">
              {isEn ? building.subtitleEn : building.subtitleAr}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F172A] border border-white/10 text-xs font-mono-num">
              <Coins className="w-3.5 h-3.5 text-[#FDE047]" />
              <span className="text-[#FDE047] font-bold">{profile.gold.toLocaleString()}</span>
              <span className="text-[#475569]">·</span>
              <span className="text-[#E6B85C] font-bold">{profile.guildMarks}M</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#16223A] hover:bg-[#223254] text-[#F1F5F9] cursor-pointer"
              aria-label={isEn ? 'Exit Building' : 'مغادرة المبنى'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {notice && (
          <div className="px-4 sm:px-6 py-2 bg-[#0F1D33] border-b border-[#38BDF8]/30 text-xs font-bold text-[#7DD3FC] shrink-0">
            {notice}
          </div>
        )}

        {/* Interior Body */}
        <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
          {/* 1. INN INTERIOR */}
          {building.interiorKind === 'inn' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#0B1222] border border-[#F59E0B]/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                      {isEn ? 'Traveler Hearth & Vitality Rest' : 'غرفة الراحة واستعادة العافية'}
                    </h3>
                    <p className="text-xs text-[#94A3B8] mt-1">
                      {isEn
                        ? 'Rest completely inside the city inn to restore 100% HP, Mana & Stamina and gain +20% Gold & XP for your next 3 battles.'
                        : 'ارتَح داخل النُزل الآمن لاستعادة 100% من الصحة والمانا والستامينا فوراً مع بركة +20% ذهب وخبرة لـ 3 جولات قتالية.'}
                    </p>
                  </div>
                  <div className="px-3 py-1.5 rounded-lg bg-[#142034] border border-[#F59E0B]/30 text-xs font-bold text-[#FDE68A] tabular-nums">
                    {isEn ? 'Rested Buff:' : 'بركة الراحة المتبقية:'}{' '}
                    <span className="font-mono">{profile.restedMatchesLeft}/3</span>
                  </div>
                </div>

                {onRestAtInn && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = onRestAtInn();
                      if (res.ok) {
                        onPlayerFullRestore?.();
                      }
                      showMsg(res.message);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl system-btn-primary text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BedDouble className="w-4 h-4" />
                    <span>
                      {isEn
                        ? `Rest & Restore All (${INN_REST_COST_GOLD} Gold)`
                        : `الراحة والاستشفاء الكامل (${INN_REST_COST_GOLD} ذهب)`}
                    </span>
                  </button>
                )}
              </div>
              {onPardonCityBan && (profile.bannedCities?.length || 0) > 0 && (
                <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-2">
                  <div className="text-xs font-black text-[#FDE68A]">
                    {isEn ? 'Imperial Pardon Broker (Clear City Ban)' : 'سمسار العفو الإمبراطوري (إلغاء حظر المدن)'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {profile.bannedCities!.map((cid) => {
                      const c = WORLD_CITIES.find((wc) => wc.id === cid);
                      const fee = profile.cityCrimeBounties?.[cid] || CITY_PARDON_BASE_GOLD;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => showMsg(onPardonCityBan(cid).message)}
                          className="px-3 py-1.5 rounded-lg bg-[#E6B85C] text-[#0A0F1A] text-xs font-black cursor-pointer"
                        >
                          {c ? (isEn ? c.nameEn : c.nameAr) : cid} · {fee}G
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. GUILD HALL INTERIOR */}
          {building.interiorKind === 'guild_hall' && (
            <div className="space-y-4">
              {/* Dungeon Seals + Mercenary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-[#0B1222] border border-[#C084FC]/35 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-black text-[#F8FAFC] flex items-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-[#C084FC]" />
                        <span>{isEn ? 'Dungeon Entry Seal' : 'ختم دخول المغارات'}</span>
                      </h3>
                      <span className="font-mono-num text-xs font-bold text-[#C084FC]">
                        ×{profile.dungeonKeys}
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8]">
                      {isEn
                        ? 'Required to break the ancient ward of any Dungeon Gate (also drops from Dungeon bosses).'
                        : 'مطلوب لفتح البوابات المختومة للمغارات الثلاث (ويسقط أيضاً من زعماء المغارات).'}
                    </p>
                  </div>
                  {onBuyDungeonSeal && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => showMsg(onBuyDungeonSeal('gold').message)}
                        className="flex-1 py-2 px-2.5 rounded-lg bg-[#E6B85C] text-[#0A0F1A] text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        {DUNGEON_SEAL_COST_GOLD}G
                      </button>
                      <button
                        type="button"
                        onClick={() => showMsg(onBuyDungeonSeal('marks').message)}
                        className="flex-1 py-2 px-2.5 rounded-lg bg-[#16223A] hover:bg-[#223456] border border-[#38BDF8]/35 text-[#7DD3FC] text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        {DUNGEON_SEAL_COST_MARKS} {isEn ? 'Marks' : 'أوسمة'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-[#0B1222] border border-[#E6B85C]/35 flex flex-col justify-between gap-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-black text-[#F8FAFC] flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#E6B85C]" />
                        <span>
                          {isEn
                            ? COMPANION_CONTRACTS.mercenary.titleEn
                            : COMPANION_CONTRACTS.mercenary.titleAr}
                        </span>
                      </h3>
                      {profile.companionUnlocked && (
                        <span className="text-[11px] font-bold text-[#34D399]">
                          T{profile.companion.bondLevel || 1}/{COMPANION_BOND_MAX_LEVEL}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#94A3B8]">
                      {isEn
                        ? COMPANION_CONTRACTS.mercenary.descEn
                        : COMPANION_CONTRACTS.mercenary.descAr}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {MERCENARY_ARCHETYPES.map((merc) => {
                      const active = profile.companionUnlocked && profile.companion.archetypeId === merc.id;
                      const canSwitch = profile.companionUnlocked && profile.companionUnlockKind === 'mercenary' && Boolean(onSelectCompanionArchetype);
                      return (
                        <button
                          key={merc.id}
                          type="button"
                          disabled={profile.companionUnlocked && (!canSwitch || active)}
                          onClick={() => {
                            if (!profile.companionUnlocked && onUnlockCompanion) {
                              showMsg(onUnlockCompanion('mercenary', merc.id).message);
                            } else if (canSwitch && onSelectCompanionArchetype) {
                              showMsg(onSelectCompanionArchetype(merc.id).message);
                            }
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-lg border text-start text-[11px] flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60 ${
                            active
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                              : 'bg-[#070B14] border-white/10 hover:border-[#E6B85C]/50 text-[#E2E8F0]'
                          }`}
                        >
                          <span className="font-bold truncate">{isEn ? merc.nameEn : merc.nameAr}</span>
                          <span className="font-mono text-[#E6B85C] shrink-0">
                            {active
                              ? isEn ? 'Active' : 'نشط'
                              : profile.companionUnlocked
                              ? canSwitch ? (isEn ? 'Switch' : 'تبديل') : '—'
                              : `${COMPANION_CONTRACTS.mercenary.costGold}G`}
                          </span>
                        </button>
                      );
                    })}
                    {profile.companionUnlocked &&
                      profile.companionUnlockKind === 'mercenary' &&
                      (profile.companion.bondLevel || 1) < COMPANION_BOND_MAX_LEVEL &&
                      onUpgradeCompanionBond && (() => {
                        const bc = getCompanionBondUpgradeCost(profile.companion.bondLevel || 1);
                        return (
                          <button
                            type="button"
                            onClick={() => showMsg(onUpgradeCompanionBond().message)}
                            className="w-full py-1.5 px-2.5 rounded-lg bg-[#E6B85C] text-[#0A0F1A] text-[11px] font-black cursor-pointer"
                          >
                            {isEn ? `Upgrade Bond (${bc.gold}G + ${bc.marks}M)` : `ترقية الرابط (${bc.gold} ذهب + ${bc.marks} وسام)`}
                          </button>
                        );
                      })()}
                    {profile.companionUnlocked &&
                      profile.companionUnlockKind === 'mercenary' &&
                      onSetCompanionOrder && (
                        <div className="grid grid-cols-4 gap-1 pt-1">
                          {(['aggressive', 'guard', 'support', 'follow'] as CompanionOrder[]).map((ord) => {
                            const active = (profile.companion.order || 'aggressive') === ord;
                            const lbl =
                              ord === 'aggressive'
                                ? isEn ? 'ATK' : 'هجوم'
                                : ord === 'guard'
                                ? isEn ? 'GRD' : 'حراسة'
                                : ord === 'support'
                                ? isEn ? 'SUP' : 'دعم'
                                : isEn ? 'FOL' : 'تبعية';
                            return (
                              <button
                                key={ord}
                                type="button"
                                onClick={() => onSetCompanionOrder(ord)}
                                className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                                  active
                                    ? 'bg-emerald-500 text-[#052e16]'
                                    : 'bg-[#070B14] border border-white/10 text-[#CBD5E1]'
                                }`}
                              >
                                {lbl}
                              </button>
                            );
                          })}
                        </div>
                      )}
                  </div>
                </div>
              </div>

              {/* Quick Resource Turn-in & Guild Contracts */}
              {onSellAllResources && (
                <div className="p-3.5 rounded-xl bg-[#0D1628] border border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#CBD5E1] tabular-nums">
                    {isEn ? 'Gathered Materials:' : 'مواردك المجموعة:'}{' '}
                    <strong className="text-[#34D399] font-mono">
                      {profile.gatheredResources.herb} {isEn ? 'Herbs' : 'أعشاب'}
                    </strong>{' '}
                    ·{' '}
                    <strong className="text-[#F59E0B] font-mono">
                      {profile.gatheredResources.ore} {isEn ? 'Ore' : 'خام'}
                    </strong>{' '}
                    ·{' '}
                    <strong className="text-[#38BDF8] font-mono">
                      {profile.gatheredResources.crystal} {isEn ? 'Crystals' : 'بلورات'}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => showMsg(onSellAllResources().message)}
                    className="px-3.5 py-2 rounded-lg bg-[#10B981] text-[#06101E] text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    {isEn ? 'Trade All for Marks' : 'بيع كل الموارد مقابل أوسمة'}
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-black text-[#E6B85C]">
                  {isEn ? 'Guild Contracts Board' : 'لوحة عقود النقابة'}
                </h3>
                <div className="grid grid-cols-1 gap-2">
                  {NPC_JOB_LIST.slice(0, 4).map((job) => {
                    const state = profile.activeNpcJobs[job.id];
                    const accepted = Boolean(state);
                    const completed = Boolean(state?.completed);
                    const progress = state?.progress || 0;
                    const canComplete = accepted && !completed && progress >= job.target;
                    return (
                      <div
                        key={job.id}
                        className="p-3 rounded-xl bg-[#0B1222] border border-white/10 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F8FAFC]">
                            {trEntity(language, job.id, job.title)}
                          </div>
                          <div className="text-[11px] text-[#94A3B8] tabular-nums">
                            {progress}/{job.target} · +{job.rewardGold}G · +{job.rewardGuildMarks}M
                          </div>
                        </div>
                        {completed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {isEn ? 'Done' : 'مكتمل'}
                          </span>
                        ) : canComplete && onCompleteNpcJob ? (
                          <button
                            type="button"
                            onClick={() => showMsg(onCompleteNpcJob(job.id).message)}
                            className="px-3 py-1.5 rounded-lg bg-[#E6B85C] text-[#0A0F1A] text-xs font-black cursor-pointer"
                          >
                            {isEn ? 'Claim' : 'تسليم'}
                          </button>
                        ) : accepted ? (
                          <span className="text-xs font-bold text-[#38BDF8]">
                            {isEn ? 'Active' : 'قيد التنفيذ'}
                          </span>
                        ) : (
                          onAcceptNpcJob && (
                            <button
                              type="button"
                              onClick={() => showMsg(onAcceptNpcJob(job.id).message)}
                              className="px-3 py-1.5 rounded-lg bg-[#16223A] border border-[#E6B85C]/35 text-xs font-bold text-[#F1F5F9] cursor-pointer"
                            >
                              {isEn ? 'Accept' : 'قبول'}
                            </button>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. BLACKSMITH INTERIOR */}
          {building.interiorKind === 'blacksmith' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#0B1222] border border-[#F97316]/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#FB923C] flex items-center gap-1.5">
                      <Swords className="w-4 h-4" />
                      <span>{isEn ? 'Equipped Weapon Enhancement' : 'صقل وتطوير السلاح المجهز'}</span>
                    </div>
                    <h3 className="text-base font-black text-white mt-0.5">
                      {trEntity(language, equippedWeapon.id, equippedWeapon.name)} (Lv.{equippedWeaponLv}/5)
                    </h3>
                  </div>
                  <div className="text-xs font-mono-num text-emerald-300 font-bold">
                    {isEn ? 'Reforge Stones:' : 'أحجار الصقل:'} {profile.sharpeningStones}
                  </div>
                </div>

                {equippedWeaponLv >= 5 ? (
                  <div className="py-2 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold text-center">
                    {isEn ? 'Weapon at Maximum Level (Lv.5)!' : 'وصل سلاحك لأقصى مستوى صقل (Lv.5)!'}
                  </div>
                ) : (
                  onUpgradeWeapon && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => showMsg(onUpgradeWeapon(equippedWeapon.id, false).message)}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#E6B85C] text-[#0A0F1A] text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ArrowUpCircle className="w-4 h-4" />
                        <span>
                          {isEn ? `Forge Upgrade (${upgradeGoldCost}G)` : `تطوير بالذهب (${upgradeGoldCost} ذهب)`}
                        </span>
                      </button>
                      {profile.sharpeningStones > 0 && (
                        <button
                          type="button"
                          onClick={() => showMsg(onUpgradeWeapon(equippedWeapon.id, true).message)}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-black cursor-pointer"
                        >
                          {isEn ? 'Use 1 Reforge Stone (Free)' : 'صقل مجاني بـ 1 حجر صقل'}
                        </button>
                      )}
                    </div>
                  )
                )}
              </div>

              {stoneRecipe && onCraftRecipe && (
                <div className="p-4 rounded-xl bg-[#0B1222] border border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-black text-white">
                      {trEntity(language, stoneRecipe.id, stoneRecipe.name)}
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      {trDesc(language, stoneRecipe.id, stoneRecipe.description)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => showMsg(onCraftRecipe(stoneRecipe.id).message)}
                    className="px-4 py-2 rounded-xl bg-[#38BDF8] text-[#06101E] text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    {isEn ? `Craft (${stoneRecipe.costGold}G)` : `تصنيع (${stoneRecipe.costGold} ذهب)`}
                  </button>
                </div>
              )}

              {/* Expanded Blacksmith: Infusion + Fusion + Material Replication */}
              {onInfuseWeaponMaterial && (
                <div className="p-4 rounded-xl bg-[#0B1222] border border-white/10 space-y-2.5">
                  <div className="text-xs font-black text-[#FB923C]">
                    {isEn ? 'Material Infusion (Forge into Equipped Blade)' : 'صهر الخامات داخل السلاح المجهز'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {([
                      { mat: 'ore' as const, ar: 'معدن (+5 هجوم)', en: 'Ore (+5 ATK)' },
                      { mat: 'crystal' as const, ar: 'بلورة (+1% حاسمة +2.5% سحر)', en: 'Crystal (+1% Crit +2.5%)' },
                      { mat: 'herb' as const, ar: 'عشب (+1.5% سرعة +0.4% حياة)', en: 'Herb (+1.5% SPD)' },
                    ]).map((r) => {
                      const inf = profile.weaponInfusions?.[equippedWeapon.id]?.[r.mat] || 0;
                      const owned = (profile.physicalBagItems[r.mat] || 0) + (profile.spatialStorageItems[r.mat] || 0);
                      return (
                        <button
                          key={r.mat}
                          type="button"
                          disabled={inf >= MAX_INFUSION_PER_MATERIAL || owned < 1 || profile.gold < WEAPON_INFUSION_GOLD_COST}
                          onClick={() => showMsg(onInfuseWeaponMaterial(equippedWeapon.id, r.mat).message)}
                          className="p-2.5 rounded-lg bg-[#070B14] border border-white/10 hover:border-[#F97316]/50 disabled:opacity-45 text-start cursor-pointer"
                        >
                          <div className="text-[11px] font-bold text-white flex justify-between">
                            <span>{isEn ? r.en : r.ar}</span>
                            <span className="font-mono text-[#FDBA74]">{inf}/{MAX_INFUSION_PER_MATERIAL}</span>
                          </div>
                          <div className="text-[10px] text-[#94A3B8]">
                            {isEn ? `Owned ${owned} · ${WEAPON_INFUSION_GOLD_COST}G` : `تملك ${owned} · ${WEAPON_INFUSION_GOLD_COST}G`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {onFuseWeapons && (() => {
                const fusionTier = profile.weaponFusions?.[equippedWeapon.id] || 0;
                const sacrificeCandidates = profile.unlockedWeapons.filter((w) => w !== equippedWeapon.id);
                const cost = 350 * (fusionTier + 1);
                return (
                  <div className="p-4 rounded-xl bg-[#0B1222] border border-[#E6B85C]/25 space-y-2">
                    <div className="text-xs font-black text-[#E6B85C]">
                      {isEn
                        ? `Weapon Fusion (+${fusionTier}/${MAX_WEAPON_FUSION_TIER} · ${cost}G)`
                        : `دمج الأسلحة (+${fusionTier}/${MAX_WEAPON_FUSION_TIER} · ${cost} ذهب)`}
                    </div>
                    {fusionTier >= MAX_WEAPON_FUSION_TIER ? (
                      <div className="text-xs text-emerald-300 font-bold">
                        {isEn ? 'Max Fusion Tier reached!' : 'وصل السلاح لأقصى رتبة دمج!'}
                      </div>
                    ) : sacrificeCandidates.length === 0 ? (
                      <div className="text-[11px] text-[#94A3B8]">
                        {isEn ? 'Own at least 2 weapons to fuse another blade into this one.' : 'تحتاج سلاحاً ثانياً مملوكاً لدمجه في هذا السلاح.'}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {sacrificeCandidates.slice(0, 5).map((sacId) => (
                          <button
                            key={sacId}
                            type="button"
                            onClick={() => showMsg(onFuseWeapons(equippedWeapon.id, sacId).message)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#E6B85C]/15 hover:bg-[#E6B85C]/25 border border-[#E6B85C]/35 text-[11px] font-bold text-[#FDE68A] cursor-pointer"
                          >
                            {isEn ? `Fuse ${trEntity(language, sacId, WEAPONS[sacId].name)}` : `دمج ${trEntity(language, sacId, WEAPONS[sacId].name)}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {onReplicateRawMaterial && (
                <div className="p-4 rounded-xl bg-[#0B1222] border border-[#38BDF8]/25 space-y-2">
                  <div className="text-xs font-black text-[#38BDF8]">
                    {isEn ? 'Material Replication (needs ≥1 sample)' : 'استنساخ الخامات (يتطلب ≥1 عينة)'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {REPLICATABLE_MATERIALS.map((m) => {
                      const owned = (profile.physicalBagItems[m.id] || 0) + (profile.spatialStorageItems[m.id] || 0);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={owned < 1 || profile.gold < m.costGold || profile.gems < m.costGems}
                          onClick={() => showMsg(onReplicateRawMaterial(m.id, 1).message)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#141E32] hover:bg-[#1E2C47] disabled:opacity-40 border border-white/10 text-[11px] font-bold text-white cursor-pointer"
                        >
                          <span style={{ color: m.color }}>+1 {isEn ? m.nameEn : m.nameAr}</span>{' '}
                          <span className="font-mono text-[#94A3B8]">({m.costGold}G{m.costGems > 0 ? `+${m.costGems}💎` : ''})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. BAG & POTION SHOP INTERIOR */}
          {building.interiorKind === 'bag_shop' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-black text-[#E6B85C] flex items-center gap-1.5">
                  <Backpack className="w-4 h-4" />
                  <span>{isEn ? 'Physical Bags (0 Mana in Battle)' : 'الحقائب المادية (0 مانا في المعركة)'}</span>
                </h3>
                {onOpenStorage && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStorage();
                    }}
                    className="px-3 py-1 rounded-lg bg-[#16223A] hover:bg-[#223456] border border-[#38BDF8]/40 text-xs font-bold text-[#7DD3FC] cursor-pointer"
                  >
                    {isEn ? 'Organize Bag & Spatial' : 'تنظيم الحقيبة والمخزن (0 مانا)'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PHYSICAL_BAG_LIST.map((bag) => {
                  const unlocked = profile.unlockedPhysicalBags.includes(bag.id);
                  const equipped = profile.equippedPhysicalBag === bag.id;
                  return (
                    <div
                      key={bag.id}
                      className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 ${
                        equipped ? 'bg-[#0F1B2E] border-[#E6B85C]' : 'bg-[#0B1222] border-white/10'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-black text-white">
                          {isEn ? bag.nameEn : bag.nameAr}
                        </div>
                        <div className="text-[11px] font-mono-num text-[#34D399] font-bold">
                          {bag.capacityM3} m³
                        </div>
                        <p className="text-[11px] text-[#94A3B8] mt-1">
                          {isEn ? bag.descEn : bag.descAr}
                        </p>
                      </div>
                      {onBuyOrEquipPhysicalBag && (
                        <button
                          type="button"
                          onClick={() => showMsg(onBuyOrEquipPhysicalBag(bag.id).message)}
                          className={`py-1.5 px-2.5 rounded-lg text-xs font-black cursor-pointer ${
                            equipped
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                              : unlocked
                              ? 'bg-[#38BDF8] text-[#06101E]'
                              : 'bg-[#E6B85C] text-[#06101E]'
                          }`}
                        >
                          {equipped
                            ? isEn ? 'Equipped' : 'مجهزة'
                            : unlocked
                            ? isEn ? 'Equip' : 'تجهيز'
                            : `${bag.costGold}G`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-black text-[#38BDF8] flex items-center gap-1.5">
                  <FlaskConical className="w-4 h-4" />
                  <span>{isEn ? 'Combat Potions & Gadgets' : 'جرعات وأدوات القتال'}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CONSUMABLE_LIST.slice(0, 6).map((item) => {
                    const count = profile.consumables[item.id] ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-[#0B1222] border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {trEntity(language, item.id, item.name)}
                          </div>
                          <div className="text-[10px] text-[#94A3B8] tabular-nums">
                            {isEn ? 'Owned' : 'تملك'}: <strong className="text-[#38BDF8]">×{count}</strong>
                          </div>
                        </div>
                        {onBuyConsumable && (
                          <button
                            type="button"
                            onClick={() => showMsg(onBuyConsumable(item.id, 1).message)}
                            className="px-3 py-1.5 rounded-lg bg-[#38BDF8] text-[#06101E] text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
                          >
                            +1 ({item.costGold}G)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5. ARCANE TOWER INTERIOR */}
          {building.interiorKind === 'arcane_tower' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Spatial Storage Expansion */}
                <div className="p-4 rounded-xl bg-[#0B1222] border border-[#38BDF8]/35 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                        <Box className="w-4 h-4 text-[#38BDF8]" />
                        <span>{isEn ? spatialTier.nameEn : spatialTier.nameAr}</span>
                      </h3>
                      <span dir="ltr" className="inline-block font-mono-num text-xs font-bold text-[#38BDF8]">
                        {getSpatialCapacityM3(profile.spatialStorageLevel)} m³
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8]">
                      {nextSpatialTier
                        ? isEn
                          ? `Next Tier (${nextSpatialTier.capacityM3} m³): ${nextSpatialTier.upgradeCostGold}G`
                          : `الترقية التالية (${nextSpatialTier.capacityM3} م³): ${nextSpatialTier.upgradeCostGold} ذهب`
                        : isEn
                          ? 'Maximum Spatial Dimension Tier reached.'
                          : 'بلغت أقصى سعة للمخزن الفراغي.'}
                    </p>
                  </div>
                  {nextSpatialTier && onUpgradeSpatialStorage && (
                    <button
                      type="button"
                      onClick={() => showMsg(onUpgradeSpatialStorage().message)}
                      className="w-full py-2 px-3 rounded-lg bg-[#38BDF8] text-[#06101E] text-xs font-black cursor-pointer"
                    >
                      {isEn
                        ? `Expand Vault (${nextSpatialTier.upgradeCostGold}G)`
                        : `توسيع البُعد الفراغي (${nextSpatialTier.upgradeCostGold} ذهب)`}
                    </button>
                  )}
                </div>

                {/* Ether Spirit Summon Pact */}
                <div className="p-4 rounded-xl bg-[#0B1222] border border-[#A855F7]/35 flex flex-col justify-between gap-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-[#C084FC]" />
                        <span>
                          {isEn ? COMPANION_CONTRACTS.summon.titleEn : COMPANION_CONTRACTS.summon.titleAr}
                        </span>
                      </h3>
                      {profile.companionUnlocked && (
                        <span className="text-[11px] font-bold text-[#C084FC]">
                          T{profile.companion.bondLevel || 1}/{COMPANION_BOND_MAX_LEVEL}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#94A3B8]">
                      {isEn ? COMPANION_CONTRACTS.summon.descEn : COMPANION_CONTRACTS.summon.descAr}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {SPIRIT_FORMS.map((sp) => {
                      const active = profile.companionUnlocked && profile.companion.archetypeId === sp.id;
                      const canSwitch = profile.companionUnlocked && profile.companionUnlockKind === 'summon' && Boolean(onSelectCompanionArchetype);
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          disabled={profile.companionUnlocked && (!canSwitch || active)}
                          onClick={() => {
                            if (!profile.companionUnlocked && onUnlockCompanion) {
                              showMsg(onUnlockCompanion('summon', sp.id).message);
                            } else if (canSwitch && onSelectCompanionArchetype) {
                              showMsg(onSelectCompanionArchetype(sp.id).message);
                            }
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-lg border text-start text-[11px] flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60 ${
                            active
                              ? 'bg-[#7C3AED]/20 border-[#C084FC]/50 text-[#F3E8FF]'
                              : 'bg-[#070B14] border-white/10 hover:border-[#A855F7]/50 text-[#E2E8F0]'
                          }`}
                        >
                          <span className="font-bold truncate">{isEn ? sp.nameEn : sp.nameAr}</span>
                          <span className="font-mono text-[#C084FC] shrink-0">
                            {active
                              ? isEn ? 'Bound' : 'مرتبط'
                              : profile.companionUnlocked
                              ? canSwitch ? (isEn ? 'Switch' : 'تبديل') : '—'
                              : `${COMPANION_CONTRACTS.summon.costGold}G+${COMPANION_CONTRACTS.summon.costGems}💎`}
                          </span>
                        </button>
                      );
                    })}
                    {profile.companionUnlocked &&
                      profile.companionUnlockKind === 'summon' &&
                      (profile.companion.bondLevel || 1) < COMPANION_BOND_MAX_LEVEL &&
                      onUpgradeCompanionBond && (() => {
                        const bc = getCompanionBondUpgradeCost(profile.companion.bondLevel || 1);
                        return (
                          <button
                            type="button"
                            onClick={() => showMsg(onUpgradeCompanionBond().message)}
                            className="w-full py-1.5 px-2.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[11px] font-black cursor-pointer"
                          >
                            {isEn ? `Upgrade Bond (${bc.gold}G + ${bc.marks}M)` : `ترقية الرابط (${bc.gold} ذهب + ${bc.marks} وسام)`}
                          </button>
                        );
                      })()}
                    {profile.companionUnlocked &&
                      profile.companionUnlockKind === 'summon' &&
                      onSetCompanionOrder && (
                        <div className="grid grid-cols-4 gap-1 pt-1">
                          {(['aggressive', 'guard', 'support', 'follow'] as CompanionOrder[]).map((ord) => {
                            const active = (profile.companion.order || 'aggressive') === ord;
                            const lbl =
                              ord === 'aggressive'
                                ? isEn ? 'ATK' : 'هجوم'
                                : ord === 'guard'
                                ? isEn ? 'GRD' : 'حراسة'
                                : ord === 'support'
                                ? isEn ? 'SUP' : 'دعم'
                                : isEn ? 'FOL' : 'تبعية';
                            return (
                              <button
                                key={ord}
                                type="button"
                                onClick={() => onSetCompanionOrder(ord)}
                                className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                                  active
                                    ? 'bg-[#C084FC] text-[#06101E]'
                                    : 'bg-[#070B14] border border-white/10 text-[#CBD5E1]'
                                }`}
                              >
                                {lbl}
                              </button>
                            );
                          })}
                        </div>
                      )}
                  </div>
                </div>
              </div>

              {/* Temple Qualification Radar */}
              <div className="p-3.5 rounded-xl bg-[#0B1222] border border-white/10 space-y-2">
                <h3 className="text-xs font-black text-[#E6B85C] flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  <span>{isEn ? 'Continent Temple Resonance Check' : 'كشف أهلية معابد القارة الأربع'}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {WORLD_TEMPLES.map((tDef) => {
                    const st = checkTempleQualification(
                      tDef,
                      profile.level,
                      profile.avatar.stats,
                      profile.claimedTemples,
                      language
                    );
                    return (
                      <div
                        key={tDef.id}
                        className="p-2.5 rounded-lg bg-[#070B14] border border-white/10 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#F8FAFC] truncate">
                            {isEn ? tDef.nameEn : tDef.nameAr}
                          </div>
                          <div className="text-[#94A3B8] truncate tabular-nums">
                            ({tDef.x}, {tDef.z}){' '}
                            {st.alreadyClaimed
                              ? isEn ? '· Claimed' : '· نلتها'
                              : st.qualified
                              ? isEn ? '· Ready! Visit Temple' : '· مؤهل! زُر المعبد'
                              : `· ${st.missing.join(', ')}`}
                          </div>
                        </div>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: st.alreadyClaimed
                              ? '#10B981'
                              : st.qualified
                              ? '#E6B85C'
                              : tDef.accentColor,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
