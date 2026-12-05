import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Coins,
  FlaskConical,
  Gem,
  Hammer,
  KeyRound,
  Lock,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Unlock,
  Workflow,
  Zap,
} from 'lucide-react';
import type {
  AppLanguage,
  CompanionOrder,
  CompanionUnlockKind,
  ConsumableId,
  GearId,
  GearSlot,
  OverworldNodeKind,
  PhysicalBagId,
  PlayerProfile,
  PowerId,
  SkillRuneId,
  WeaponId,
  WeaponRole,
} from '../types/game';
import {
  COMPANION_BOND_MAX_LEVEL,
  COMPANION_CONTRACTS,
  DUNGEON_SEAL_COST_GOLD,
  DUNGEON_SEAL_COST_MARKS,
  MAX_INFUSION_PER_MATERIAL,
  MAX_WEAPON_FUSION_TIER,
  PHYSICAL_BAG_LIST,
  REPLICATABLE_MATERIALS,
  SPATIAL_STORAGE_TIERS,
  SPIRIT_FORMS,
  WEAPON_INFUSION_GOLD_COST,
  computeContainerUsedM3,
  getCompanionBondUpgradeCost,
  getSpatialCapacityM3,
  getSpatialTier,
} from '../data/worldLaws';
import {
  CONSUMABLE_LIST,
  CORE_POWER_LIST,
  CRAFTING_RECIPES,
  GEAR_LIST,
  GEAR_SETS,
  RANK_META,
  SKILL_RUNE_LIST,
  SKILL_SLOT_UNLOCK_COSTS,
  WEAPONS,
  WEAPON_LIST,
  getGearRank,
  getPowerRank,
  getWeaponRank,
  getWeaponUpgradeCostGold,
} from '../data/gameCatalog';
import { getAllBlueprintCatalogEntries } from '../engine/skillBlueprintEngine';
import {
  t,
  trCategory,
  trDesc,
  trEntity,
  trRankLabel,
  trSlotLabel,
  trTagline,
} from '../i18n/translations';

interface ArmoryViewProps {
  profile: PlayerProfile;
  language: AppLanguage;
  onUnlockOrEquipWeapon: (id: WeaponId, autoEquip?: boolean) => { ok: boolean; message: string };
  onUpgradeWeapon: (id: WeaponId, useStone?: boolean) => { ok: boolean; message: string };
  onInfuseWeaponMaterial?: (weaponId: WeaponId, material: 'ore' | 'crystal' | 'herb') => { ok: boolean; message: string };
  onFuseWeapons?: (targetWeaponId: WeaponId, sacrificeWeaponId: WeaponId) => { ok: boolean; message: string };
  onReplicateRawMaterial?: (materialId: 'herb' | 'ore' | 'crystal' | 'awakening_crystal' | 'void_essence', count?: number) => { ok: boolean; message: string };
  onUnlockOrEquipGear: (id: GearId) => { ok: boolean; message: string };
  onUpgradeGear: (id: GearId, useStone?: boolean) => { ok: boolean; message: string };
  onUnequipGearSlot: (slot: GearSlot) => void;
  onUnlockSkill: (id: PowerId) => { ok: boolean; message: string };
  onUpgradeSkill: (id: PowerId) => { ok: boolean; message: string };
  onUnlockRune: (powerId: PowerId, runeId: SkillRuneId) => { ok: boolean; message: string };
  onUnlockSkillSlot: (payWith: 'gold_marks' | 'gems') => { ok: boolean; message: string };
  onBuyConsumable: (id: ConsumableId, qty?: number) => { ok: boolean; message: string };
  onBuyDungeonSeal?: (method: 'gold' | 'marks') => { ok: boolean; message: string };
  onCraftRecipe: (recipeId: string) => { ok: boolean; message: string };
  onBuyOrEquipPhysicalBag: (bagId: PhysicalBagId) => { ok: boolean; message: string };
  onUpgradeSpatialStorage: () => { ok: boolean; message: string };
  onUnlockCompanion: (kind: CompanionUnlockKind, archetypeId?: string) => { ok: boolean; message: string };
  onSelectCompanionArchetype?: (archetypeId: string) => { ok: boolean; message: string };
  onUpgradeCompanionBond?: () => { ok: boolean; message: string };
  onSetCompanionOrder?: (order: CompanionOrder) => void;
  onOpenStorageModal: () => void;
  onBuyChest: (kind: 'warrior' | 'mythic') => boolean;
  onOpenChest: (
    kind: 'warrior' | 'mythic'
  ) => {
    chestType: 'warrior' | 'mythic';
    gold: number;
    gems: number;
    xp: number;
    statPoints: number;
    headline: string;
  } | null;
  onBuyGuildMarks?: (pack: 'small' | 'large') => { ok: boolean; message: string };
  onBuyBlueprintScroll?: (nodeKey: string) => { ok: boolean; message: string };
  onOpenBlueprintEditor?: (powerId?: PowerId) => void;
}

type StoreTab = 'weapons' | 'gear' | 'skills' | 'consumables' | 'crafting' | 'logistics';

export const ArmoryView: React.FC<ArmoryViewProps> = ({
  profile,
  language,
  onUnlockOrEquipWeapon,
  onUpgradeWeapon,
  onInfuseWeaponMaterial,
  onFuseWeapons,
  onReplicateRawMaterial,
  onUnlockOrEquipGear,
  onUpgradeGear,
  onUnequipGearSlot,
  onUnlockSkill,
  onUpgradeSkill,
  onUnlockRune,
  onUnlockSkillSlot,
  onBuyConsumable,
  onBuyDungeonSeal,
  onCraftRecipe,
  onBuyOrEquipPhysicalBag,
  onUpgradeSpatialStorage,
  onUnlockCompanion,
  onSelectCompanionArchetype,
  onUpgradeCompanionBond,
  onSetCompanionOrder,
  onOpenStorageModal,
  onBuyChest,
  onOpenChest,
  onBuyGuildMarks,
  onBuyBlueprintScroll,
  onOpenBlueprintEditor,
}) => {
  const [tab, setTab] = useState<StoreTab>('weapons');
  const [roleFilter, setRoleFilter] = useState<'all' | WeaponRole>('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const isEn = language === 'en';

  const showToast = (msg: string) => {
    setFeedback(msg);
  };

  const tabs: { id: StoreTab; label: string; icon: React.ReactNode }[] = [
    { id: 'weapons', label: t(language, 'tabWeapons'), icon: <Swords className="w-4 h-4" /> },
    { id: 'gear', label: t(language, 'tabGear'), icon: <Shield className="w-4 h-4" /> },
    { id: 'skills', label: t(language, 'tabSkills'), icon: <Zap className="w-4 h-4" /> },
    {
      id: 'consumables',
      label: t(language, 'tabConsumables'),
      icon: <FlaskConical className="w-4 h-4" />,
    },
    { id: 'crafting', label: t(language, 'tabCrafting'), icon: <Hammer className="w-4 h-4" /> },
    {
      id: 'logistics',
      label: isEn ? 'Bags & Companions' : 'الحقائب والمرافقون',
      icon: <ShoppingBag className="w-4 h-4" />,
    },
  ];

  const roleFilters: { id: 'all' | WeaponRole; label: string }[] = [
    { id: 'all', label: isEn ? 'All' : 'الكل' },
    { id: 'melee', label: isEn ? 'Melee' : 'قتال قريب' },
    { id: 'magic', label: isEn ? 'Magic' : 'سحري' },
    { id: 'support', label: isEn ? 'Support' : 'دعم وشفاء' },
    { id: 'defense', label: isEn ? 'Defense' : 'دفاعي' },
  ];

  const filteredWeapons = WEAPON_LIST.filter(
    (w) => roleFilter === 'all' || w.role === roleFilter
  );

  const filteredSkills = CORE_POWER_LIST.filter(
    (p) => roleFilter === 'all' || p.role === roleFilter
  );

  const nextSlot =
    profile.unlockedSkillSlots < 4
      ? ((profile.unlockedSkillSlots + 1) as 2 | 3 | 4)
      : null;
  const nextSlotCost = nextSlot ? SKILL_SLOT_UNLOCK_COSTS[nextSlot] : null;

  const resourceLabel = (k: OverworldNodeKind) => {
    if (k === 'herb') return isEn ? 'Herbs' : 'أعشاب';
    if (k === 'ore') return isEn ? 'Ore' : 'خام معادن';
    return isEn ? 'Crystals' : 'بلورات';
  };

  return (
    <main className="ui-shell-container space-y-[var(--ui-section-gap)]">
      {/* Header & Economy Bar */}
      <div className="isekai-panel p-5 rounded-2xl border border-[#38BDF8]/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#38BDF8] text-xs font-bold">
            <ShoppingBag className="w-4 h-4" />
            <span>{isEn ? 'CENTRAL GUILD MARKETPLACE' : 'سوق النقابة المركزي'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            {t(language, 'storeTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] max-w-3xl">
            {t(language, 'storeSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs tabular-nums min-w-0 max-w-full">
          <div className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
            <Coins className="w-4 h-4 text-[#FDE047]" />
            <span className="text-[#94A3B8]">{t(language, 'gold')}:</span>
            <strong className="text-[#FDE047] font-mono">{profile.gold.toLocaleString()}</strong>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
            <Gem className="w-4 h-4 text-[#38BDF8]" />
            <span className="text-[#94A3B8]">{t(language, 'gems')}:</span>
            <strong className="text-[#38BDF8] font-mono">{profile.gems.toLocaleString()}</strong>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#E6B85C]" />
            <span className="text-[#94A3B8]">{t(language, 'guildMarks')}:</span>
            <strong className="text-[#E6B85C] font-mono">
              {profile.guildMarks.toLocaleString()}
            </strong>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
            <Hammer className="w-4 h-4 text-emerald-400" />
            <span className="text-[#94A3B8]">{t(language, 'stones')}:</span>
            <strong className="text-emerald-300 font-mono">{profile.sharpeningStones}</strong>
          </div>
          {onBuyGuildMarks && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => showToast(onBuyGuildMarks('small').message)}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#10B981]/15 hover:bg-[#10B981]/25 border border-[#10B981]/40 text-[#6EE7B7] font-black whitespace-nowrap cursor-pointer"
              >
                {isEn ? '+5 Marks (150G)' : '+5 وسام (150G)'}
              </button>
              <button
                type="button"
                onClick={() => showToast(onBuyGuildMarks('large').message)}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#10B981]/20 hover:bg-[#10B981]/30 border border-[#10B981]/50 text-[#A7F3D0] font-black whitespace-nowrap cursor-pointer"
              >
                {isEn ? '+20 Marks (550G)' : '+20 وسام (550G)'}
              </button>
            </div>
          )}
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-[#38BDF8]/12 border border-[#38BDF8]/35 text-xs font-bold text-[#E0F2FE] flex items-center justify-between gap-3">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs text-[#94A3B8] hover:text-white shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Store Tabs & Role Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 pb-1">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[38px] flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#38BDF8] text-[#06101E]'
                    : 'bg-[#0C1426] text-[#CBD5E1] border border-white/10 hover:bg-white/10'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {(tab === 'weapons' || tab === 'skills') && (
          <div className="flex flex-wrap items-center gap-1.5">
            {roleFilters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRoleFilter(f.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  roleFilter === f.id
                    ? 'bg-[#E6B85C] text-[#080C16]'
                    : 'bg-white/5 text-[#94A3B8] hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* WEAPONS TAB */}
      {tab === 'weapons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredWeapons.map((w) => {
            const unlocked = profile.unlockedWeapons.includes(w.id);
            const equipped = profile.avatar.weaponId === w.id;
            const level = profile.weaponLevels[w.id] ?? 1;
            const fusionTier = profile.weaponFusions?.[w.id] ?? 0;
            const rank = getWeaponRank(w.id, level);
            const rankMeta = RANK_META[rank];
            const upgradeCostGold = getWeaponUpgradeCostGold(level);

            return (
              <div
                key={w.id}
                className={`isekai-card h-full min-w-0 p-4 rounded-xl border flex flex-col justify-between gap-4 ${
                  equipped
                    ? 'border-[#38BDF8] bg-[#38BDF8]/8'
                    : 'border-white/10'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[#94A3B8]">
                        {trCategory(language, w.id, w.category)} · Lv.{level}
                        {fusionTier > 0 ? ` · +${fusionTier}F` : ''} ·{' '}
                        <span style={{ color: rankMeta.color }} className="font-bold">
                          {trRankLabel(language, rank, rankMeta.label)}
                        </span>
                      </div>
                      <h3 className="text-base font-black text-white mt-0.5">
                        {trEntity(language, w.id, w.name)}
                      </h3>
                    </div>
                    <span
                      className="w-3 h-8 rounded-full shrink-0"
                      style={{ backgroundColor: w.energyColor }}
                    />
                  </div>

                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    {trDesc(language, w.id, w.description)}
                  </p>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] tabular-nums">
                    <div className="p-2 rounded-lg bg-black/25">
                      <div className="text-[#94A3B8]">{isEn ? 'Base DMG' : 'الضرر'}</div>
                      <div className="font-mono font-bold text-white">
                        {Math.round(w.damage * (1 + (level - 1) * 0.16) * (1 + fusionTier * 0.15))}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-black/25">
                      <div className="text-[#94A3B8]">{isEn ? 'Range' : 'المدى'}</div>
                      <div className="font-mono font-bold text-white">{w.range.toFixed(1)}m</div>
                    </div>
                    <div className="p-2 rounded-lg bg-black/25">
                      <div className="text-[#94A3B8]">{isEn ? 'Crit' : 'حاسمة'}</div>
                      <div className="font-mono font-bold text-[#FBBF24]">+{w.critBonus + fusionTier * 3}%</div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => showToast(onUnlockOrEquipWeapon(w.id, false).message)}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-black whitespace-nowrap transition-colors ${
                      equipped
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                        : unlocked
                        ? 'bg-[#38BDF8] text-[#06101E] hover:brightness-110'
                        : 'bg-[#E6B85C] text-[#06101E] hover:brightness-110'
                    }`}
                  >
                    {equipped
                      ? isEn
                        ? 'Equipped'
                        : 'مُجهّز حالياً'
                      : unlocked
                      ? isEn
                        ? 'Equip Weapon'
                        : 'تجهيز السلاح'
                      : `${isEn ? 'Buy' : 'شراء'}: ${w.costGold} G${
                          w.costGems > 0 ? ` + ${w.costGems} 💎` : ''
                        }`}
                  </button>

                  {!unlocked && (
                    <button
                      type="button"
                      onClick={() => showToast(onUnlockOrEquipWeapon(w.id, true).message)}
                      title={isEn ? 'Buy and immediately equip' : 'شراء وتجهيز فوراً'}
                      className="px-2.5 py-2 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-[#E2E8F0] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isEn ? '& Equip' : '+ تجهيز'}
                    </button>
                  )}

                  {unlocked && level < 5 && (
                    <button
                      type="button"
                      onClick={() => showToast(onUpgradeWeapon(w.id).message)}
                      className="px-3 py-2 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-bold text-white whitespace-nowrap shrink-0 flex items-center gap-1"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5 text-[#FDE047]" />
                      <span className="font-mono tabular-nums">
                        {profile.sharpeningStones > 0
                          ? isEn
                            ? 'Stone'
                            : 'صقل'
                          : `${upgradeCostGold}G`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* GEAR TAB */}
      {tab === 'gear' && (
        <div className="space-y-4">
          <div className="isekai-card p-4 rounded-xl border border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#CBD5E1] font-bold">
              {isEn ? 'Equipped Set Pieces:' : 'أطقم العتاد المجهّزة:'}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['relic', 'armor_core', 'boots'] as GearSlot[]).map((slot) => {
                const eqId = profile.equippedGear[slot];
                const eq = eqId ? GEAR_LIST.find((g) => g.id === eqId) : null;
                return (
                  <div
                    key={slot}
                    className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs flex items-center gap-2"
                  >
                    <span className="text-[#94A3B8]">
                      {slot === 'relic'
                        ? isEn
                          ? 'Relic'
                          : 'تميمة'
                        : slot === 'armor_core'
                        ? isEn
                          ? 'Core'
                          : 'نواة'
                        : isEn
                        ? 'Boots'
                        : 'حذاء'}
                      :
                    </span>
                    <strong className="text-white">
                      {eq ? trEntity(language, eq.id, eq.name) : isEn ? 'Empty' : 'فارغ'}
                    </strong>
                    {eq && (
                      <button
                        type="button"
                        onClick={() => onUnequipGearSlot(slot)}
                        className="text-rose-400 hover:text-rose-300 text-[11px] font-bold"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {GEAR_LIST.map((g) => {
              const unlocked = profile.unlockedGear.includes(g.id);
              const equipped = profile.equippedGear[g.slot] === g.id;
              const level = profile.gearLevels[g.id] ?? 1;
              const rank = getGearRank(g.id, level);
              const rankMeta = RANK_META[rank];
              const setDef = GEAR_SETS[g.setId];
              const upgradeGold = 150 + level * 140;

              return (
                <div
                  key={g.id}
                  className={`isekai-card h-full min-w-0 p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                    equipped ? 'border-[#38BDF8] bg-[#38BDF8]/8' : 'border-white/10'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-[#94A3B8]">
                          {trSlotLabel(language, g.slot, g.slotLabel)} ·{' '}
                          {trEntity(language, g.setId, setDef.name)} · Lv.{level} ·{' '}
                          <span style={{ color: rankMeta.color }} className="font-bold">
                            {trRankLabel(language, rank, rankMeta.label)}
                          </span>
                        </div>
                        <h3 className="text-base font-black text-white mt-0.5">
                          {trEntity(language, g.id, g.name)}
                        </h3>
                      </div>
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      {trDesc(language, g.id, g.description)}
                    </p>
                    <div className="text-[11px] text-[#CBD5E1] tabular-nums">
                      {g.hpBonus > 0 && `+${g.hpBonus} HP `}
                      {g.dmgBonus > 0 && `· +${g.dmgBonus} DMG `}
                      {g.armorBonus > 0 && `· +${Math.round(g.armorBonus * 100)}% ARM `}
                      {g.critBonus > 0 && `· +${g.critBonus}% CRIT`}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => showToast(onUnlockOrEquipGear(g.id).message)}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-black whitespace-nowrap ${
                        equipped
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                          : unlocked
                          ? 'bg-[#38BDF8] text-[#06101E]'
                          : 'bg-[#E6B85C] text-[#06101E]'
                      }`}
                    >
                      {equipped
                        ? isEn
                          ? 'Equipped'
                          : 'مُجهّز'
                        : unlocked
                        ? isEn
                          ? 'Equip'
                          : 'تجهيز'
                        : `${isEn ? 'Buy' : 'شراء'}: ${g.costGold} G${
                            g.costGems > 0 ? ` + ${g.costGems} 💎` : ''
                          }`}
                    </button>

                    {unlocked && level < 5 && (
                      <button
                        type="button"
                        onClick={() => showToast(onUpgradeGear(g.id).message)}
                        className="px-3 py-2 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-bold text-white whitespace-nowrap shrink-0 flex items-center gap-1"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5 text-[#FDE047]" />
                        <span className="font-mono tabular-nums">
                          {profile.sharpeningStones > 0
                            ? isEn
                              ? 'Stone'
                              : 'صقل'
                            : `${upgradeGold}G`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SKILLS & RUNES TAB (Centralized Purchasing + Slot Unlocks) */}
      {tab === 'skills' && (
        <div className="space-y-6">
          {/* Progressive Skill Slots */}
          <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-black text-[#38BDF8]">
                {isEn
                  ? `Skill Slots Unlocked: ${profile.unlockedSkillSlots} / 4`
                  : `خانات المهارات المفتوحة: ${profile.unlockedSkillSlots} من 4`}
              </div>
              <p className="text-xs text-[#94A3B8]">
                {nextSlot && nextSlotCost
                  ? isEn
                    ? `Unlock Slot ${nextSlot} ${nextSlotCost.keyHint} to carry more active skills in Deck 1 & 2.`
                    : `افتح ${nextSlotCost.label} لحمل المزيد من المهارات النشطة في الطقمين 1 و 2.`
                  : isEn
                  ? 'All 4 combat skill slots are unlocked!'
                  : 'تم فتح جميع خانات المهارات الأربع بالكامل!'}
              </p>
            </div>
            {nextSlot && nextSlotCost ? (
              <button
                type="button"
                onClick={() => showToast(onUnlockSkillSlot('gold_marks').message)}
                className="system-btn-primary px-4 py-2.5 rounded-xl text-xs font-black whitespace-normal sm:whitespace-nowrap text-center shrink-0 flex items-center justify-center gap-2"
              >
                <Unlock className="w-4 h-4" />
                <span>
                  {isEn ? `Unlock Slot ${nextSlot}` : `فتح الخانة ${nextSlot}`}:{' '}
                  {nextSlotCost.gold}G + {nextSlotCost.guildMarks} {isEn ? 'Marks' : 'وسام'}
                </span>
              </button>
            ) : (
              <span className="text-xs font-black text-emerald-400 flex items-center gap-1.5 shrink-0">
                <Check className="w-4 h-4" />
                <span>{isEn ? 'Max Slots' : 'مكتمل'}</span>
              </span>
            )}
          </div>

          {/* Ready-Made Blueprint Presets */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-white">
                  {isEn
                    ? 'Ready-Made Blueprint Presets (Editable & Dismantleable)'
                    : 'تركيبات المهارات الجاهزة (قابلة للتعديل والتفكيك في Blueprint)'}
                </h2>
                <p className="text-[11px] text-[#94A3B8]">
                  {isEn
                    ? 'Buy pre-assembled skills for instant combat, or open/dismantle them in the Blueprint Editor to extract their Roots & Traits.'
                    : 'اشترِ تركيبات جاهزة للعب الفوري، أو افتحها وفكّكها داخل محرر Blueprint لاستخراج جذورها ولمساتها.'}
                </p>
              </div>
              {onOpenBlueprintEditor && (
                <button
                  type="button"
                  onClick={() => onOpenBlueprintEditor()}
                  className="px-3 py-2 rounded-xl bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/40 text-xs font-black text-[#7DD3FC] flex items-center gap-1.5 cursor-pointer"
                >
                  <Workflow className="w-4 h-4" />
                  <span>{isEn ? 'Open Blueprint Editor' : 'فتح محرر العقد Blueprint'}</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredSkills.map((p) => {
                const owned = profile.unlockedPowers.includes(p.id);
                const level = profile.powerLevels[p.id] ?? 1;
                const rank = getPowerRank(p.id, level, profile.customSkills);
                const rankMeta = RANK_META[rank];
                const upgCost = 170 + level * 140;

                return (
                  <div
                    key={p.id}
                    className={`isekai-card h-full min-w-0 p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      owned ? 'border-[#38BDF8]/35' : 'border-white/10'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] text-[#94A3B8]">
                            {trTagline(language, p.id, p.tagline)} · Lv.{level} ·{' '}
                            <span style={{ color: rankMeta.color }} className="font-bold">
                              {trRankLabel(language, rank, rankMeta.label)}
                            </span>
                          </div>
                          <h3 className="text-base font-black text-white mt-0.5">
                            {trEntity(language, p.id, p.name)}
                          </h3>
                        </div>
                        <span
                          className="w-3 h-3 rounded-full shrink-0 mt-1"
                          style={{ backgroundColor: p.color }}
                        />
                      </div>

                      <p className="text-xs text-[#94A3B8] leading-relaxed">
                        {trDesc(language, p.id, p.description)}
                      </p>

                      {(p.statRequirements || p.requiredLevel || p.maxUsesPerWave) && (
                        <div className="text-[11px] text-[#FBBF24] leading-snug">
                          {p.requiredLevel
                            ? `${isEn ? 'Req Lv' : 'يتطلب مستوى'} ${p.requiredLevel} · `
                            : ''}
                          {p.statRequirements &&
                            Object.entries(p.statRequirements)
                              .map(([k, v]) => `${k.toUpperCase()} ≥ ${v}`)
                              .join(' · ')}
                          {p.maxUsesPerWave
                            ? ` · ${p.maxUsesPerWave}×/${isEn ? 'Wave' : 'موجة'}`
                            : ''}
                        </div>
                      )}

                      <div className="flex items-center gap-3 text-[11px] text-[#CBD5E1] font-mono tabular-nums pt-1">
                        <span>DMG {Math.round(p.damage * (1 + (level - 1) * 0.14))}</span>
                        <span>·</span>
                        <span>MP {p.energyCost}</span>
                        <span>·</span>
                        <span>CD {p.cooldown}s</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2 border-t border-white/10">
                      {!owned ? (
                        <button
                          type="button"
                          onClick={() => showToast(onUnlockSkill(p.id).message)}
                          className="w-full py-2 px-3 rounded-lg bg-[#E6B85C] text-[#06101E] hover:brightness-110 text-xs font-black whitespace-nowrap flex items-center justify-center gap-1.5"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>
                            {isEn ? 'Buy Skill' : 'شراء المهارة'}: {p.costGold}G
                            {p.costGems > 0 ? ` + ${p.costGems} 💎` : ''}
                          </span>
                        </button>
                      ) : (
                        <>
                          <span className="flex-1 min-w-0 truncate py-2 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold text-center">
                            {isEn ? 'Owned' : 'مملوكة'}
                          </span>
                          {onOpenBlueprintEditor && (
                            <button
                              type="button"
                              onClick={() => onOpenBlueprintEditor(p.id)}
                              className="px-2.5 py-2 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/35 text-xs font-bold text-[#7DD3FC] whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer"
                              title={isEn ? 'Open or Dismantle in Blueprint' : 'فتح أو تفكيك في Blueprint'}
                            >
                              <Workflow className="w-3.5 h-3.5" />
                              <span>Blueprint</span>
                            </button>
                          )}
                          {level < 5 && (
                            <button
                              type="button"
                              onClick={() => showToast(onUpgradeSkill(p.id).message)}
                              className="px-3 py-2 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-bold text-white whitespace-nowrap shrink-0 flex items-center gap-1"
                            >
                              <ArrowUpCircle className="w-3.5 h-3.5 text-[#FDE047]" />
                              <span className="font-mono tabular-nums">{upgCost}G</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Skill Runes Marketplace */}
          <div className="space-y-3">
            <h2 className="text-sm font-black text-white">
              {isEn ? 'Skill Modification Runes' : 'رنّات تعديل المهارات'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SKILL_RUNE_LIST.map((r) => {
                const owned = profile.unlockedRunes.includes(r.id);
                return (
                  <div
                    key={r.id}
                    className="isekai-card h-full min-w-0 p-4 rounded-xl border border-white/10 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-black" style={{ color: r.color }}>
                        {trEntity(language, r.id, r.name)}
                      </div>
                      <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                        {trDesc(language, r.id, r.shortDesc)}
                      </p>
                    </div>
                    {owned ? (
                      <div className="py-1.5 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold text-center">
                        {isEn ? 'Unlocked' : 'مفتوحة'}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            onUnlockRune(
                              profile.unlockedPowers[0] || profile.avatar.powerId || 'inferno_nova',
                              r.id
                            ).message
                          )
                        }
                        className="py-2 px-3 rounded-lg bg-[#38BDF8] text-[#06101E] text-xs font-black whitespace-nowrap"
                      >
                        {isEn ? 'Buy' : 'شراء'}: {r.costGold}G + {r.costMarks}{' '}
                        {isEn ? 'Marks' : 'وسام'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Blueprint Scrolls: Unlearned Roots, Forms, Kinetics, Traits & Stabilizers */}
          {onBuyBlueprintScroll && (
            <div className="space-y-3">
              <div>
                <h2 className="text-sm font-black text-[#E6B85C]">
                  {isEn
                    ? 'Blueprint Scrolls — Unlearned Roots, Forms, Kinetics & Touches'
                    : 'لفائف التعلّم — جذور وأشكال وحركات ولمسات غير متعلمة'}
                </h2>
                <p className="text-[11px] text-[#94A3B8]">
                  {isEn
                    ? 'Learn missing building blocks directly without dismantling existing skills.'
                    : 'تعلّم العقد واللمسات والأسس المفقودة مباشرة لاستخدامها داخل محرر Blueprint.'}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {getAllBlueprintCatalogEntries()
                  .filter((e) => !e.starterUnlocked && (e.scrollCostGold || 0) > 0)
                  .slice(0, 18)
                  .map((entry) => {
                    const owned = profile.unlockedBlueprintNodes.includes(entry.nodeKey);
                    return (
                      <div
                        key={entry.nodeKey}
                        className="isekai-card p-3.5 rounded-xl border border-white/10 flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black" style={{ color: entry.color }}>
                              {isEn ? entry.titleEn : entry.titleAr}
                            </span>
                            {entry.elementTier === 'forbidden' && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 text-[9px] font-bold">
                                {isEn ? 'Forbidden' : 'محرّم'}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#94A3B8] mt-1 line-clamp-2">
                            {isEn ? entry.descEn : entry.descAr}
                          </p>
                        </div>

                        {owned ? (
                          <div className="py-1.5 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold text-center">
                            {isEn ? 'Learned in Blueprint Library' : 'متعلمة في مكتبة Blueprint'}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => showToast(onBuyBlueprintScroll(entry.nodeKey).message)}
                            className="py-1.5 px-3 rounded-lg bg-[#E6B85C] hover:brightness-110 text-[#06101E] text-xs font-black cursor-pointer"
                          >
                            {isEn ? 'Learn Scroll' : 'شراء اللفيفة'}: {entry.scrollCostGold}G
                            {(entry.scrollCostMarks || 0) > 0
                              ? ` + ${entry.scrollCostMarks} ${isEn ? 'Marks' : 'وسام'}`
                              : ''}
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CONSUMABLES TAB */}
      {tab === 'consumables' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {onBuyDungeonSeal && (
            <div className="isekai-card h-full min-w-0 p-4 rounded-xl border border-[#C084FC]/45 bg-[#101426] flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-black text-white flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-[#C084FC]" />
                    <span>{isEn ? 'Dungeon Entry Seal' : 'ختم دخول المغارات'}</span>
                  </h3>
                  <span className="font-mono text-xs font-bold text-[#C084FC] tabular-nums">
                    ×{profile.dungeonKeys}
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Required seal to break dungeon wards and enter Bone Crypt, Crystal Cavern, or Abyss Vault.'
                    : 'الختم المطلوب لفتح بوابات المغارات المغلقة (سرداب العظام، منجم البلورات، وخزنة الهاوية).'}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => showToast(onBuyDungeonSeal('gold').message)}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#E6B85C] text-[#06101E] text-xs font-black whitespace-nowrap cursor-pointer"
                >
                  {DUNGEON_SEAL_COST_GOLD}G
                </button>
                <button
                  type="button"
                  onClick={() => showToast(onBuyDungeonSeal('marks').message)}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/40 text-xs font-black text-[#7DD3FC] whitespace-nowrap cursor-pointer"
                >
                  {DUNGEON_SEAL_COST_MARKS} {isEn ? 'Marks' : 'وسام'}
                </button>
              </div>
            </div>
          )}

          {CONSUMABLE_LIST.map((item) => {
            const count = profile.consumables[item.id] ?? 0;
            return (
              <div
                key={item.id}
                className="isekai-card h-full min-w-0 p-4 rounded-xl border border-white/10 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-black text-white">
                      {trEntity(language, item.id, item.name)}
                    </h3>
                    <span className="font-mono text-xs font-bold text-[#38BDF8] tabular-nums">
                      ×{count}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    {trDesc(language, item.id, item.description)}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => showToast(onBuyConsumable(item.id, 1).message)}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#38BDF8] text-[#06101E] text-xs font-black whitespace-nowrap"
                  >
                    {isEn ? 'Buy ×1' : 'شراء ×1'} ({item.costGold}G)
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast(onBuyConsumable(item.id, 3).message)}
                    className="py-2 px-3 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-black text-white whitespace-nowrap shrink-0"
                  >
                    ×3 ({item.costGold * 3}G)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CRAFTING & CHESTS TAB */}
      {tab === 'crafting' && (
        <div className="space-y-6">
          {/* Resource Bag */}
          <div className="isekai-card p-4 rounded-xl border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-black text-white">
              {isEn ? 'Overworld Gathered Materials:' : 'الموارد المجموعة من إيثيريا:'}
            </span>
            <div className="flex flex-wrap items-center gap-4 tabular-nums">
              {(['herb', 'ore', 'crystal'] as OverworldNodeKind[]).map((k) => (
                <span key={k} className="text-[#CBD5E1]">
                  {resourceLabel(k)}:{' '}
                  <strong className="text-[#38BDF8] font-mono">
                    {profile.gatheredResources[k] ?? 0}
                  </strong>
                </span>
              ))}
            </div>
          </div>

          {/* Expanded Blacksmith: Raw Material Infusion, Weapon Fusion & Material Replication */}
          {(onInfuseWeaponMaterial || onFuseWeapons || onReplicateRawMaterial) && (() => {
            const activeW = WEAPONS[profile.avatar.weaponId];
            const activeInf = profile.weaponInfusions?.[profile.avatar.weaponId] || {};
            const activeFusion = profile.weaponFusions?.[profile.avatar.weaponId] || 0;
            const sacrificeCandidates = profile.unlockedWeapons.filter((w) => w !== profile.avatar.weaponId);
            const fusionCost = 350 * (activeFusion + 1);
            return (
              <div className="isekai-card p-4 rounded-xl border border-[#F97316]/35 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-[#FB923C] flex items-center gap-1.5">
                      <Hammer className="w-4 h-4" />
                      <span>
                        {isEn
                          ? `Master Blacksmith Forge — ${trEntity(language, activeW.id, activeW.name)}`
                          : `ورشة الحدادة الموسعة — ${trEntity(language, activeW.id, activeW.name)}`}
                      </span>
                    </h3>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      {isEn
                        ? 'Infuse raw materials directly into blades, fuse extra weapons for permanent Tier scaling, or replicate scarce samples.'
                        : 'اصهر الخامات في نصلك لرفع الضرر والحاسمة والسرعة، أو ادمج سلاحاً إضافياً للترقية العظمى، أو انسخ خاماتك النادرة.'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-[#F97316]/15 border border-[#F97316]/35 text-xs font-mono font-bold text-[#FDBA74]">
                    {isEn ? `Fusion +${activeFusion}/${MAX_WEAPON_FUSION_TIER}` : `الدمج +${activeFusion}/${MAX_WEAPON_FUSION_TIER}`}
                  </span>
                </div>

                {onInfuseWeaponMaterial && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {([
                      { mat: 'ore' as const, labelAr: 'صهر معدن (+5 هجوم)', labelEn: 'Ore (+5 ATK)', col: '#F59E0B' },
                      { mat: 'crystal' as const, labelAr: 'شحن بلورة (+1% حاسمة +2.5% سحر)', labelEn: 'Crystal (+1% Crit +2.5% Elem)', col: '#38BDF8' },
                      { mat: 'herb' as const, labelAr: 'تقطير عشب (+1.5% سرعة +0.4% حياة)', labelEn: 'Herb (+1.5% SPD +0.4% LS)', col: '#22C55E' },
                    ]).map((row) => {
                      const cnt = activeInf[row.mat] || 0;
                      const owned = (profile.physicalBagItems[row.mat] || 0) + (profile.spatialStorageItems[row.mat] || 0);
                      return (
                        <button
                          key={row.mat}
                          type="button"
                          disabled={cnt >= MAX_INFUSION_PER_MATERIAL || owned < 1 || profile.gold < WEAPON_INFUSION_GOLD_COST}
                          onClick={() => showToast(onInfuseWeaponMaterial(profile.avatar.weaponId, row.mat).message)}
                          className="p-2.5 rounded-lg bg-[#0A101D] border border-white/10 hover:border-[#F97316]/50 disabled:opacity-45 text-start space-y-1 cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-xs font-black" style={{ color: row.col }}>
                            <span>{isEn ? row.labelEn : row.labelAr}</span>
                            <span className="font-mono text-white">{cnt}/{MAX_INFUSION_PER_MATERIAL}</span>
                          </div>
                          <div className="text-[10px] text-[#94A3B8] tabular-nums">
                            {isEn ? `Owned: ${owned} · Cost: 1 + ${WEAPON_INFUSION_GOLD_COST}G` : `المتوفر: ${owned} · التكلفة: 1 + ${WEAPON_INFUSION_GOLD_COST}G`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {onFuseWeapons && (
                  <div className="p-3 rounded-lg bg-[#090E1A] border border-white/10 space-y-2">
                    <div className="text-xs font-black text-[#E6B85C]">
                      {isEn
                        ? `Weapon Fusion (+15% DMG, +3% Crit, +12% Aura per Tier · ${fusionCost}G)`
                        : `دمج الأسلحة (+15% ضرر، +3% حاسمة، +12% مهارة لكل رتبة · ${fusionCost} ذهب)`}
                    </div>
                    {activeFusion >= MAX_WEAPON_FUSION_TIER ? (
                      <div className="text-xs text-emerald-300 font-bold">
                        {isEn ? 'Equipped weapon is at Max Fusion Tier!' : 'سلاحك المجهز في أقصى رتبة دمج!'}
                      </div>
                    ) : sacrificeCandidates.length === 0 ? (
                      <div className="text-[11px] text-[#94A3B8]">
                        {isEn ? 'Buy another weapon in the Weapons tab to fuse it into your main blade.' : 'اشترِ سلاحاً ثانياً من تبويب الأسلحة لدمجه في سلاحك المجهز.'}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {sacrificeCandidates.slice(0, 6).map((sacId) => (
                          <button
                            key={sacId}
                            type="button"
                            onClick={() => showToast(onFuseWeapons(profile.avatar.weaponId, sacId).message)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#E6B85C]/15 hover:bg-[#E6B85C]/25 border border-[#E6B85C]/40 text-[11px] font-bold text-[#FDE68A] cursor-pointer"
                          >
                            {isEn ? `Fuse ${trEntity(language, sacId, WEAPONS[sacId].name)}` : `دمج ${trEntity(language, sacId, WEAPONS[sacId].name)}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {onReplicateRawMaterial && (
                  <div className="p-3 rounded-lg bg-[#090E1A] border border-white/10 space-y-2">
                    <div className="text-xs font-black text-[#38BDF8]">
                      {isEn ? 'Material Replication Altar (requires ≥1 sample owned)' : 'نسخ الخامات بالحدادة (يتطلب امتلاك 1 عينة على الأقل)'}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {REPLICATABLE_MATERIALS.map((m) => {
                        const owned = (profile.physicalBagItems[m.id] || 0) + (profile.spatialStorageItems[m.id] || 0);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={owned < 1 || profile.gold < m.costGold || profile.gems < m.costGems}
                            onClick={() => showToast(onReplicateRawMaterial(m.id, 1).message)}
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
            );
          })()}

          {/* Chests */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="isekai-card h-full min-w-0 p-4 rounded-xl border border-[#38BDF8]/30 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white">
                    {isEn ? 'Warrior Supply Chest' : 'صندوق المحارب الذهبي'}
                  </h3>
                  <span className="font-mono text-xs text-[#38BDF8] tabular-nums">
                    ×{profile.warriorChests}
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {isEn
                    ? 'Grants gold, gems, sharpening stones, or rare potions.'
                    : 'يمنح ذهباً أو جواهر أو أحجار صقل وجرعات.'}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const ok = onBuyChest('warrior');
                    showToast(
                      ok
                        ? isEn
                          ? 'Purchased Warrior Supply Chest (-480G)!'
                          : 'تم شراء صندوق المحارب الذهبي (-480 ذهب)!'
                        : isEn
                        ? 'Need 480 Gold to buy this chest.'
                        : 'تحتاج إلى 480 ذهب لشراء الصندوق.'
                    );
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#E6B85C] text-[#06101E] text-xs font-black"
                >
                  {isEn ? 'Buy (480G)' : 'شراء (480 ذهب)'}
                </button>
                <button
                  type="button"
                  disabled={profile.warriorChests <= 0}
                  onClick={() => {
                    const res = onOpenChest('warrior');
                    if (!res) {
                      showToast(isEn ? 'No Warrior Chests available.' : 'لا تملك صناديق محارب متاحة.');
                      return;
                    }
                    showToast(`${res.headline} (+${res.gold}G, +${res.gems}💎, +${res.xp} XP)`);
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#38BDF8] text-[#06101E] disabled:opacity-40 text-xs font-black"
                >
                  {isEn ? 'Open Chest' : 'فتح الصندوق'}
                </button>
              </div>
            </div>

            <div className="isekai-card h-full min-w-0 p-4 rounded-xl border border-[#A855F7]/35 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white">
                    {isEn ? 'Mythic Sovereign Chest' : 'الصندوق الأسطوري الملكي'}
                  </h3>
                  <span className="font-mono text-xs text-[#C084FC] tabular-nums">
                    ×{profile.mythicChests}
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {isEn
                    ? 'High chance for weapons, skills, gear pieces, or gems.'
                    : 'احتمال كبير لفتح أسلحة أو مهارات أو سامان نادر أو جواهر.'}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const ok = onBuyChest('mythic');
                    showToast(
                      ok
                        ? isEn
                          ? 'Purchased Mythic Sovereign Chest (-45 💎)!'
                          : 'تم شراء الصندوق الأسطوري الملكي (-45 جوهرة)!'
                        : isEn
                        ? 'Need 45 Gems to buy this chest.'
                        : 'تحتاج إلى 45 جوهرة لشراء الصندوق.'
                    );
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#A855F7] text-white text-xs font-black"
                >
                  {isEn ? 'Buy (45 💎)' : 'شراء (45 جوهرة)'}
                </button>
                <button
                  type="button"
                  disabled={profile.mythicChests <= 0}
                  onClick={() => {
                    const res = onOpenChest('mythic');
                    if (!res) {
                      showToast(isEn ? 'No Mythic Chests available.' : 'لا تملك صناديق أسطورية متاحة.');
                      return;
                    }
                    showToast(`${res.headline} (+${res.gold}G, +${res.gems}💎, +${res.xp} XP)`);
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#38BDF8] text-[#06101E] disabled:opacity-40 text-xs font-black"
                >
                  {isEn ? 'Open Chest' : 'فتح الصندوق'}
                </button>
              </div>
            </div>
          </div>

          {/* Recipes */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {CRAFTING_RECIPES.map((rec) => {
              const reqs = Object.entries(rec.costResources)
                .map(([k, amt]) => `${amt} ${resourceLabel(k as OverworldNodeKind)}`)
                .join(' · ');
              return (
                <div
                  key={rec.id}
                  className="isekai-card h-full min-w-0 p-4 rounded-xl border border-white/10 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <h3 className="text-base font-black text-white">
                      {trEntity(language, rec.id, rec.name)}
                    </h3>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      {trDesc(language, rec.id, rec.description)}
                    </p>
                    <div className="text-[11px] text-[#E6B85C] tabular-nums">
                      {rec.costGold}G {reqs ? `· ${reqs}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => showToast(onCraftRecipe(rec.id).message)}
                    className="py-2 px-3 rounded-lg bg-[#38BDF8] text-[#06101E] text-xs font-black whitespace-nowrap"
                  >
                    {isEn ? 'Craft Now' : 'صياغة الآن'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LOGISTICS: PHYSICAL BAGS, SPATIAL STORAGE & COMPANIONS */}
      {tab === 'logistics' && (() => {
        const currentSpatial = getSpatialTier(profile.spatialStorageLevel);
        const nextSpatial = SPATIAL_STORAGE_TIERS[profile.spatialStorageLevel];
        const spatialUsed = computeContainerUsedM3(profile.spatialStorageItems);
        const spatialCap = getSpatialCapacityM3(profile.spatialStorageLevel);

        return (
          <div className="space-y-6">
            {/* Spatial Storage Expansion */}
            <div className="isekai-card p-5 rounded-2xl border border-[#38BDF8]/35 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="text-xs font-bold text-[#38BDF8]">
                  {isEn ? 'Spatial Storage Skill (Innate Pocket)' : 'مهارة المخزن الفراغي (مجانية من البداية)'}
                </div>
                <h3 className="text-lg font-black text-white">
                  {isEn ? currentSpatial.nameEn : currentSpatial.nameAr} ·{' '}
                  <span dir="ltr" className="inline-block font-mono-num text-[#38BDF8]">
                    {spatialUsed} / {spatialCap} m³
                  </span>
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  {isEn
                    ? '0 Mana outside combat or when sealed. Opening & transferring inside battle spends Mana.'
                    : 'تستهلك 0 مانا عند الإغلاق أو في القرية، وتستهلك مانا فقط عند فتحها أو نقل أغراضها أثناء القتال.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenStorageModal}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-black text-white whitespace-nowrap cursor-pointer"
                >
                  {isEn ? 'Manage Bag & Spatial' : 'تنظيم الحقيبة والمخزن'}
                </button>
                {nextSpatial && (
                  <button
                    type="button"
                    onClick={() => showToast(onUpgradeSpatialStorage().message)}
                    className="px-4 py-2 rounded-xl bg-[#38BDF8] text-[#06101E] text-xs font-black whitespace-nowrap cursor-pointer"
                  >
                    {isEn ? `Upgrade → ${nextSpatial.capacityM3} m³` : `ترقية إلى ${nextSpatial.capacityM3} م³`} (
                    {nextSpatial.upgradeCostGold}G
                    {nextSpatial.upgradeCostMarks > 0 ? ` · ${nextSpatial.upgradeCostMarks}M` : ''}
                    {nextSpatial.upgradeCostGems > 0 ? ` · ${nextSpatial.upgradeCostGems}💎` : ''})
                  </button>
                )}
              </div>
            </div>

            {/* Physical Bags */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-white">
                {isEn ? 'Physical Bags (0 Mana Always)' : 'الحقائب المادية (تعمل بـ 0 مانا دائماً)'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {PHYSICAL_BAG_LIST.map((bag) => {
                  const owned = profile.unlockedPhysicalBags.includes(bag.id);
                  const equipped = profile.equippedPhysicalBag === bag.id;
                  return (
                    <div
                      key={bag.id}
                      className={`isekai-card p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                        equipped ? 'border-[#E6B85C] bg-[#E6B85C]/10' : 'border-white/10'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-base font-black text-white">
                            {isEn ? bag.nameEn : bag.nameAr}
                          </h4>
                          <span className="font-mono text-xs font-bold tabular-nums" style={{ color: bag.accentColor }}>
                            {bag.capacityM3} m³
                          </span>
                        </div>
                        <p className="text-xs text-[#94A3B8] leading-relaxed">
                          {isEn ? bag.descEn : bag.descAr}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => showToast(onBuyOrEquipPhysicalBag(bag.id).message)}
                        className={`py-2 px-3 rounded-lg text-xs font-black whitespace-nowrap cursor-pointer ${
                          equipped
                            ? 'bg-emerald-500 text-[#052e16]'
                            : owned
                            ? 'bg-[#38BDF8] text-[#06101E]'
                            : 'bg-[#E6B85C] text-[#06101E]'
                        }`}
                      >
                        {equipped
                          ? isEn
                            ? 'Equipped'
                            : 'مجهّزة حالياً'
                          : owned
                          ? isEn
                            ? 'Equip Bag'
                            : 'تجهيز الحقيبة'
                          : isEn
                          ? `Buy (${bag.costGold}G)`
                          : `شراء (${bag.costGold} ذهب)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Spirit Summoning Pact (Store) & Guild Mercenary Notice */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-white">
                {isEn ? 'Ether Spirit Summon Pacts & Guild Mercenaries' : 'مواثيق استدعاء الأرواح ومرتزقة النقابة'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Ether Spirit Summon Pact — purchasable in Store */}
                {(() => {
                  const c = COMPANION_CONTRACTS.summon;
                  const activeKind = profile.companionUnlocked && profile.companionUnlockKind === 'summon';
                  const bondLv = Math.max(1, Math.min(COMPANION_BOND_MAX_LEVEL, profile.companion.bondLevel || 1));
                  const bondCost = getCompanionBondUpgradeCost(bondLv);
                  return (
                    <div
                      className={`isekai-card p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                        activeKind ? 'border-[#C084FC] bg-[#C084FC]/10' : 'border-white/10'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-base font-black text-white">
                            {isEn ? c.titleEn : c.titleAr}
                          </h4>
                          <span className="font-mono text-xs font-bold tabular-nums" style={{ color: c.accentColor }}>
                            {c.costGold}G · {c.costGems}💎
                          </span>
                        </div>
                        <p className="text-xs text-[#94A3B8] leading-relaxed">
                          {isEn ? c.descEn : c.descAr}
                        </p>

                        <div className="space-y-1.5 pt-1">
                          {SPIRIT_FORMS.map((sp) => {
                            const selected = activeKind && profile.companion.archetypeId === sp.id;
                            const canSwitch = activeKind && Boolean(onSelectCompanionArchetype);
                            return (
                              <button
                                key={sp.id}
                                type="button"
                                disabled={profile.companionUnlocked && (!canSwitch || selected)}
                                onClick={() => {
                                  if (!profile.companionUnlocked) {
                                    showToast(onUnlockCompanion('summon', sp.id).message);
                                  } else if (canSwitch && onSelectCompanionArchetype) {
                                    showToast(onSelectCompanionArchetype(sp.id).message);
                                  }
                                }}
                                className={`w-full px-3 py-2 rounded-lg border text-start text-xs flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60 ${
                                  selected
                                    ? 'border-[#C084FC] bg-[#C084FC]/15 text-white'
                                    : 'border-white/10 bg-[#070B14] text-[#CBD5E1] hover:border-[#C084FC]/45'
                                }`}
                              >
                                <span className="font-bold truncate">{isEn ? sp.nameEn : sp.nameAr}</span>
                                <span className="font-mono text-[11px] text-[#C084FC] shrink-0">
                                  {selected
                                    ? isEn ? 'Bound' : 'مرتبط'
                                    : profile.companionUnlocked
                                    ? canSwitch ? (isEn ? 'Switch' : 'تبديل') : '—'
                                    : isEn ? 'Bind Spirit' : 'شراء الاستدعاء'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {activeKind && (
                        <div className="space-y-2 pt-2 border-t border-white/10">
                          {onSetCompanionOrder && (
                            <div className="grid grid-cols-4 gap-1">
                              {(['aggressive', 'guard', 'support', 'follow'] as CompanionOrder[]).map((ord) => {
                                const cur = (profile.companion.order || 'aggressive') === ord;
                                const lbl =
                                  ord === 'aggressive'
                                    ? isEn ? 'ATK' : 'هجوم'
                                    : ord === 'guard'
                                    ? isEn ? 'GRD' : 'حراسة'
                                    : ord === 'support'
                                    ? isEn ? 'SUP' : 'دعم'
                                    : isEn ? 'FOL' : 'ملازمة';
                                return (
                                  <button
                                    key={ord}
                                    type="button"
                                    onClick={() => onSetCompanionOrder(ord)}
                                    className={`py-1 rounded text-[11px] font-bold cursor-pointer ${
                                      cur
                                        ? 'bg-[#C084FC] text-[#06101E]'
                                        : 'bg-[#0B1222] border border-white/10 text-[#CBD5E1]'
                                    }`}
                                  >
                                    {lbl}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                          {bondLv < COMPANION_BOND_MAX_LEVEL && onUpgradeCompanionBond && (
                            <button
                              type="button"
                              onClick={() => showToast(onUpgradeCompanionBond().message)}
                              className="w-full py-2 px-3 rounded-lg bg-[#C084FC] text-[#06101E] text-xs font-black cursor-pointer"
                            >
                              {isEn
                                ? `Upgrade Spirit Bond T${bondLv + 1} (${bondCost.gold}G + ${bondCost.marks}M)`
                                : `ترقية رابط الروح للطور ${bondLv + 1} (${bondCost.gold} ذهب + ${bondCost.marks} وسام)`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Guild Mercenary — Authentic World Guild Hall Info Card */}
                {(() => {
                  const c = COMPANION_CONTRACTS.mercenary;
                  const activeMerc = profile.companionUnlocked && profile.companionUnlockKind === 'mercenary';
                  return (
                    <div
                      className={`isekai-card p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                        activeMerc ? 'border-[#34D399] bg-[#34D399]/10' : 'border-white/10'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-base font-black text-white">
                            {isEn ? c.titleEn : c.titleAr}
                          </h4>
                          <span className="font-mono text-xs font-bold tabular-nums" style={{ color: c.accentColor }}>
                            {c.costGold}G
                          </span>
                        </div>
                        <p className="text-xs text-[#94A3B8] leading-relaxed">
                          {isEn ? c.descEn : c.descAr}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-[#070B14] border border-white/10 text-xs text-[#E6B85C] font-bold">
                        {activeMerc
                          ? isEn
                            ? `Mercenary "${profile.companion.name}" active — visit the Adventurers Guild Hall in Haven Sanctuary or Frostwatch to switch roster or upgrade Bond.`
                            : `المرتزق «${profile.companion.name}» نشط — زُر قاعة نقابة المغامرين في الملاذ الآمن أو قلعة الصقيع لتبديل التشكيلة أو ترقية الرابط.`
                          : isEn
                          ? 'Human Mercenaries cannot be bought at an item counter — enter the Adventurers Guild Hall inside Haven Sanctuary or Frostwatch Citadel to recruit one.'
                          : 'المرتزقة رفاق أحياء لا يُباعون في المتجر — ادخل قاعة نقابة المغامرين داخل الملاذ الآمن أو قلعة الصقيع للتعاقد مع أحدهم.'}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
};
