import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  Crown,
  Gem,
  Gift,
  Medal,
  PackageOpen,
  Search,
  ShieldAlert,
  Skull,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {
  AppLanguage,
  OverworldNodeKind,
  PlayerProfile,
  SpeciesFamilyId,
  SpeciesRankGrade,
} from '../types/game';
import { SPECIES_CODEX_1000, SPECIES_FAMILIES } from '../data/speciesCodex1000';
import { MATRIX_ELEMENTS } from '../data/elementsMatrix';
import type { ChestRewardOutcome } from '../hooks/usePlayerProgress';
import { getAchievementCurrentValue } from '../hooks/usePlayerProgress';
import {
  ACHIEVEMENT_DEFS,
  ARENAS,
  DUNGEONS,
  ELEMENT_META,
  MAP_CHALLENGES,
  MONSTER_LIST,
  NPC_JOB_LIST,
  OVERWORLD_MAP,
  SECRET_WORLD_BOSSES,
  getRankLabel,
  xpForNextLevel,
} from '../data/gameCatalog';
import {
  t,
  trDesc,
  trElement,
  trEntity,
  trMonsterRole,
  trSubtitle,
  trTitleLabel,
} from '../i18n/translations';

interface RewardsViewProps {
  profile: PlayerProfile;
  language?: AppLanguage;
  onClaimQuest: (questId: string) => void;
  onClaimChallenge: (challengeId: string) => boolean;
  onClaimDaily?: (dailyId: string) => boolean;
  onClaimAchievement?: (achId: string) => boolean;
  onClaimCodexRegion?: (regionId: string) => { ok: boolean; message: string };
  onEquipTitle?: (title: string) => boolean;
  onOpenChest: (type: 'warrior' | 'mythic') => ChestRewardOutcome | null;
  onBuyChest: (type: 'warrior' | 'mythic') => boolean;
  onAcceptNpcJob: (jobId: string) => { ok: boolean; message: string };
  onCompleteNpcJob: (jobId: string) => { ok: boolean; message: string };
  onSellSingleResource: (kind: OverworldNodeKind) => { ok: boolean; message: string };
  onSellAllResources: () => { ok: boolean; message: string };
  onExchangeGuildMarks: (option: 'gold' | 'gems' | 'mythic_chest') => { ok: boolean; message: string };
  onBuyGuildMarks?: (pack: 'small' | 'large') => { ok: boolean; message: string };
}

export const RewardsView: React.FC<RewardsViewProps> = ({
  profile,
  language = 'ar',
  onClaimQuest,
  onClaimChallenge,
  onClaimDaily,
  onClaimAchievement,
  onClaimCodexRegion,
  onEquipTitle,
  onOpenChest,
  onBuyChest,
  onAcceptNpcJob,
  onCompleteNpcJob,
  onSellSingleResource,
  onSellAllResources,
  onExchangeGuildMarks,
  onBuyGuildMarks,
}) => {
  const isEn = language === 'en';
  const [openedReward, setOpenedReward] = useState<ChestRewardOutcome | null>(null);
  const [notice, setNotice] = useState('');
  const [speciesFamilyFilter, setSpeciesFamilyFilter] = useState<'all' | SpeciesFamilyId>('all');
  const [speciesRankFilter, setSpeciesRankFilter] = useState<'ALL' | SpeciesRankGrade>('ALL');
  const [speciesSearch, setSpeciesSearch] = useState('');
  const [speciesPage, setSpeciesPage] = useState(0);
  const [claimingRegionIds, setClaimingRegionIds] = useState<Record<string, boolean>>({});
  const noticeTimerRef = useRef<number | null>(null);

  const filteredSpecies = useMemo(() => {
    const q = speciesSearch.trim().toLowerCase();
    return SPECIES_CODEX_1000.filter((sp) => {
      if (speciesFamilyFilter !== 'all' && sp.family !== speciesFamilyFilter) return false;
      if (speciesRankFilter !== 'ALL' && sp.rank !== speciesRankFilter) return false;
      if (q) {
        const hay = `${sp.id} ${sp.nameAr} ${sp.nameEn} ${sp.dropHintAr} ${sp.dropHintEn} ${sp.biomeIds.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [speciesFamilyFilter, speciesRankFilter, speciesSearch]);

  const SPECIES_PAGE_SIZE = 24;
  const totalSpeciesPages = Math.max(1, Math.ceil(filteredSpecies.length / SPECIES_PAGE_SIZE));
  const clampedSpeciesPage = Math.min(speciesPage, totalSpeciesPages - 1);
  const pagedSpecies = useMemo(
    () =>
      filteredSpecies.slice(
        clampedSpeciesPage * SPECIES_PAGE_SIZE,
        (clampedSpeciesPage + 1) * SPECIES_PAGE_SIZE
      ),
    [filteredSpecies, clampedSpeciesPage]
  );
  const speciesKillsMap = profile.speciesKills || {};
  const discoveredSpeciesCount = Object.values(speciesKillsMap).filter((c) => (c || 0) > 0).length;

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const showNotice = (msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice('');
      noticeTimerRef.current = null;
    }, 2600);
  };

  const handleOpen = (type: 'warrior' | 'mythic') => {
    const res = onOpenChest(type);
    if (!res) {
      showNotice(
        isEn ? 'You do not have any chests of this type.' : 'لا تملك صناديق من هذا النوع حالياً.'
      );
      return;
    }
    setOpenedReward(res);
  };

  const handleBuy = (type: 'warrior' | 'mythic') => {
    const ok = onBuyChest(type);
    if (!ok) {
      showNotice(
        type === 'warrior'
          ? isEn
            ? 'Need 480 Gold to buy a Warrior Chest.'
            : 'تحتاج 480 ذهباً لشراء صندوق المحارب.'
          : isEn
          ? 'Need 45 Gems to buy a Mythic Chest.'
          : 'تحتاج 45 جوهرة لشراء الصندوق الأسطوري.'
      );
    } else {
      showNotice(
        type === 'warrior'
          ? isEn
            ? 'Warrior Chest purchased!'
            : 'تم شراء صندوق المحارب!'
          : isEn
          ? 'Mythic Chest purchased!'
          : 'تم شراء الصندوق الأسطوري!'
      );
    }
  };

  const nextXp = xpForNextLevel(profile.level);
  const completedCount = profile.quests.filter((q) => q.claimed).length;
  const totalResources =
    (profile.gatheredResources.herb || 0) +
    (profile.gatheredResources.ore || 0) +
    (profile.gatheredResources.crystal || 0);

  return (
    <main className="ui-shell-container space-y-[var(--ui-section-gap)]">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6B85C]/20 pb-5 landscape-compact-header">
        <div>
          <h1 className="font-display ui-section-title font-extrabold text-[#F2F4F8]">
            {isEn ? 'Guild Contracts, Quests & Monster Bestiary' : 'عقود النقابة والمهام وسلسلة الوحوش'}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            {isEn
              ? 'Take contracts in Etheria, trade gathered resources for Guild Marks, and track all 17 monsters & bosses.'
              : 'تعاقد مع الشخصيات المسالمة في قارة إيثيريا، بِع مواردك مقابل أوسمة النقابة، وأنجز مهام وتحديات الساحات.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-[#9AA6B8]">
          <span>
            {t(language, 'level')}{' '}
            <strong className="font-mono-num text-[#F2F4F8]">{profile.level}</strong> ({profile.xp}/
            {nextXp} XP)
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t(language, 'gold')}:{' '}
            <strong className="font-mono-num text-[#E6B85C]">{profile.gold}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t(language, 'gems')}:{' '}
            <strong className="font-mono-num text-[#38BDF8]">{profile.gems}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t(language, 'guildMarks')}:{' '}
            <strong className="font-mono-num text-[#10B981]">{profile.guildMarks}</strong>
          </span>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 text-sm text-[#FDE68A] bg-[#241E14] border border-[#E6B85C]/45 rounded-lg">
          {notice}
        </div>
      )}

      {/* Loot Reveal Banner */}
      {openedReward && (
        <section className="p-5 rounded-xl bg-[#1A212C] border border-[#E6B85C] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#E6B85C]">
              {openedReward.headline}
            </h2>
            <p className="text-sm text-[#F2F4F8]">
              {isEn ? 'Received' : 'حصلت على'}{' '}
              <span className="font-mono-num font-bold text-[#E6B85C]">
                +{openedReward.gold} {isEn ? 'Gold' : 'ذهب'}
              </span>
              {' · '}
              <span className="font-mono-num font-bold text-[#38BDF8]">
                +{openedReward.gems} {isEn ? 'Gems' : 'جوهرة'}
              </span>
              {' · '}
              <span className="font-mono-num font-bold text-[#10B981]">
                +{openedReward.xp} XP
              </span>
              {' · '}
              <span className="font-mono-num font-bold text-white">
                +{openedReward.statPoints} {isEn ? 'Stat Point(s)' : 'نقطة سمات للأفتار'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpenedReward(null)}
            className="px-4 py-2 text-xs font-bold text-[#0D1015] bg-[#E6B85C] hover:bg-[#F5D076] rounded-lg cursor-pointer"
          >
            {isEn ? 'Close' : 'إغلاق'}
          </button>
        </section>
      )}

      {/* Daily Rotating Challenges */}
      <section className="isekai-panel rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-[#38BDF8]" />
              <span>{isEn ? 'Daily Rotating Challenges' : 'التحديات اليومية المتجددة'}</span>
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              {isEn
                ? '3 daily tasks rotate automatically every calendar day — earn Gold, Gems, Guild Marks, and XP.'
                : 'تتجدد 3 تحديات يومياً تلقائياً بتوقيت جهازك — أكملها لجمع الذهب، الجواهر، أوسمة النقابة، والخبرة.'}
            </p>
          </div>
          <span className="font-mono-num text-xs px-3 py-1.5 rounded-lg bg-[#0B1220] border border-[#38BDF8]/35 text-[#38BDF8]">
            {isEn ? 'Today:' : 'تاريخ اليوم:'} {profile.dailyChallengesDate}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {profile.dailyChallenges.map((dc) => {
            const pct = Math.min(100, Math.round((dc.current / dc.target) * 100));
            const ready = dc.current >= dc.target && !dc.claimed;
            const dTitle = trEntity(language, dc.id, dc.title);
            return (
              <div
                key={dc.id}
                className={`h-full min-w-0 p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                  ready ? 'bg-[#15243D] border-[#38BDF8]' : 'bg-[#0B1220] border-white/10'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#F8FAFC]">{dTitle}</h3>
                    <span className="font-mono-num text-xs text-[#38BDF8] font-bold">
                      {Math.min(dc.current, dc.target)}/{dc.target}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8] leading-snug">
                    {trDesc(language, dc.id, dc.description)}
                  </p>
                  <div className="w-full h-1.5 bg-[#162136] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${dc.claimed ? 'bg-[#10B981]' : 'bg-[#38BDF8]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5 text-[11px]">
                  <span className="font-mono-num text-[#E6B85C]">
                    +{dc.rewardGold}G · +{dc.rewardGems}💎 · +{dc.rewardMarks}{' '}
                    {isEn ? 'Marks' : 'وسام'}
                  </span>
                  {dc.claimed ? (
                    <span className="text-[#10B981] font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {isEn ? 'Claimed' : 'مُسلَّم'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => {
                        if (onClaimDaily?.(dc.id)) {
                          showNotice(
                            isEn
                              ? `Claimed daily challenge reward for "${dTitle}"!`
                              : `أحسنت! استلمت مكافأة التحدي اليومي «${dTitle}»!`
                          );
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                        ready
                          ? 'bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#0A0F1A] cursor-pointer'
                          : 'bg-[#1B253A] text-[#64748B] cursor-not-allowed'
                      }`}
                    >
                      {isEn ? 'Claim' : 'استلام'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Permanent Achievements & Exclusive Hero Titles */}
      <section className="isekai-panel rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
              <Crown className="w-5 h-5 text-[#E6B85C]" />
              <span>
                {isEn
                  ? 'Permanent Achievements & Exclusive Hero Titles'
                  : 'الإنجازات الدائمة والألقاب الحصرية'}
              </span>
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              {isEn
                ? 'Every achievement unlocks a permanent combat title you can equip beside your hero name across all arenas.'
                : 'كل إنجاز يمنح لقباً قتالياً حصرياً يُضاف إلى هويتك ويمكن تجهيزه فوراً بجانب اسم بطلك في الميادين والقوائم.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-lg bg-[#0B1220] border border-[#E6B85C]/35 text-[#CBD5E1]">
              {isEn ? 'Active Title:' : 'اللقب النشط:'}{' '}
              <strong className="text-[#E6B85C]">
                «{trTitleLabel(language, profile.avatar.title)}»
              </strong>
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-[#0B1220] border border-white/10 font-mono-num text-[#38BDF8]">
              {isEn ? 'Unlocked Titles:' : 'الألقاب المفتوحة:'} {profile.unlockedTitles.length}
            </span>
          </div>
        </div>

        {/* Secret Boss Unlocked Titles Quick Bar */}
        {SECRET_WORLD_BOSSES.some((b) => profile.defeatedSecretBossIds.includes(b.id)) && (
          <div className="p-3.5 rounded-xl bg-[#0B1220] border border-[#A855F7]/30 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-[#C084FC]">
              {isEn ? 'Secret Boss Titles Unlocked:' : 'ألقاب الزعماء السريين المفتوحة:'}
            </span>
            <div className="flex flex-wrap gap-2">
              {SECRET_WORLD_BOSSES.filter(
                (b) => b.unlockTitle && profile.unlockedTitles.includes(b.unlockTitle)
              ).map((b) => {
                const equipped = profile.avatar.title === b.unlockTitle;
                const displayTitle = b.unlockTitle ? trTitleLabel(language, b.unlockTitle) : '';
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      if (b.unlockTitle && onEquipTitle?.(b.unlockTitle)) {
                        showNotice(
                          isEn
                            ? `Equipped exclusive title "${displayTitle}"!`
                            : `تم تجهيز اللقب الحصري «${displayTitle}»!`
                        );
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      equipped
                        ? 'bg-[#E6B85C] text-[#0A0F1A] border-[#FDE68A]'
                        : 'bg-[#161F33] hover:bg-[#223150] text-[#E2E8F0] border-white/15'
                    }`}
                  >
                    {displayTitle} {equipped ? (isEn ? '· Equipped' : '· مجهّز') : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ACHIEVEMENT_DEFS.map((ach) => {
            const val = getAchievementCurrentValue(profile, ach.metric);
            const pct = Math.min(100, Math.round((val / ach.target) * 100));
            const claimed = profile.claimedAchievements.includes(ach.id);
            const ready = val >= ach.target && !claimed;
            const titleUnlocked = profile.unlockedTitles.includes(ach.rewardTitle);
            const titleEquipped = profile.avatar.title === ach.rewardTitle;
            const displayRewardTitle = trTitleLabel(language, ach.rewardTitle);
            const achTitle = trEntity(language, ach.id, ach.title);

            return (
              <div
                key={ach.id}
                className={`h-full min-w-0 p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                  ready
                    ? 'bg-[#1A243B] border-[#E6B85C]'
                    : claimed
                      ? 'bg-[#0E1728] border-[#10B981]/30'
                      : 'bg-[#0B1220] border-white/10'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#E6B85C]">
                        <Medal className="w-3.5 h-3.5" />
                        <span>
                          {isEn ? 'Exclusive Title:' : 'لقب حصري:'} «{displayRewardTitle}»
                        </span>
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#F8FAFC] mt-0.5">
                        {achTitle}
                      </h3>
                    </div>
                    <span className="font-mono-num text-xs text-[#CBD5E1] shrink-0">
                      {Math.min(val, ach.target)}/{ach.target}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8] leading-snug">
                    {trDesc(language, ach.id, ach.description)}
                  </p>
                  <div className="w-full h-1.5 bg-[#162136] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${claimed ? 'bg-[#10B981]' : 'bg-[#E6B85C]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5 text-[11px]">
                  <span className="font-mono-num text-[#CBD5E1]">
                    +{ach.rewardGold}G · +{ach.rewardGems}💎 · +{ach.rewardMarks}{' '}
                    {isEn ? 'Marks' : 'وسام'}
                  </span>
                  <div className="flex items-center gap-2">
                    {titleUnlocked && (
                      <button
                        type="button"
                        disabled={titleEquipped}
                        onClick={() => {
                          if (onEquipTitle?.(ach.rewardTitle)) {
                            showNotice(
                              isEn
                                ? `Equipped title "${displayRewardTitle}"!`
                                : `تم تجهيز اللقب «${displayRewardTitle}» على شخصيتك!`
                            );
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                          titleEquipped
                            ? 'bg-[#132A24] text-[#10B981] border border-[#10B981]/40 cursor-default'
                            : 'bg-[#1C2A45] hover:bg-[#293D63] text-[#F8FAFC] cursor-pointer'
                        }`}
                      >
                        {titleEquipped
                          ? isEn
                            ? 'Equipped'
                            : 'اللقب مجهّز'
                          : isEn
                          ? 'Equip Title'
                          : 'تجهيز اللقب'}
                      </button>
                    )}
                    {!claimed && (
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => {
                          if (onClaimAchievement?.(ach.id)) {
                            showNotice(
                              isEn
                                ? `Achievement unlocked with title "${displayRewardTitle}"!`
                                : `مبارك! فتحت الإنجاز واللقب الحصري «${displayRewardTitle}»!`
                            );
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                          ready
                            ? 'bg-[#E6B85C] hover:bg-[#F5D076] text-[#0A0F1A] cursor-pointer'
                            : 'bg-[#1B253A] text-[#64748B] cursor-not-allowed'
                        }`}
                      >
                        {isEn ? 'Claim & Unlock' : 'فتح واستلام'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Guild Work Contracts, Resource Bag & Guild Marks Exchange */}
      <section className="isekai-panel rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#E6B85C]" />
              <span>
                {isEn
                  ? 'Guild Contracts Office & Resource Economy'
                  : 'مكتب عقود النقابة واقتصاد الموارد'}
              </span>
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              {isEn
                ? 'Accept field contracts from Etheria artisans or activate and turn them in directly here.'
                : 'اعمل مع الحرفيين والتجار المسالمين في الخريطة الأساسية أو فعّل العقود من هنا وتابع تقدمك.'}
            </p>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-[#0B1220] border border-[#10B981]/35 flex items-center gap-2 text-xs">
            <Award className="w-4 h-4 text-[#10B981]" />
            <span className="text-[#CBD5E1]">
              {isEn ? 'Guild Marks Balance:' : 'رصيد أوسمة النقابة:'}
            </span>
            <strong className="font-mono-num text-sm text-[#10B981]">{profile.guildMarks}</strong>
          </div>
        </div>

        {/* Resource Bag & Guild Exchange Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 landscape-split-12 gap-5">
          <div className="lg:col-span-6 landscape-span-6 min-w-0 p-4 rounded-xl bg-[#0B1220] border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#F1F5F9]">
                {isEn ? 'Etheria Resource Bag' : 'حقيبة موارد قارة إيثيريا'}
              </h3>
              <button
                type="button"
                disabled={totalResources <= 0}
                onClick={() => showNotice(onSellAllResources().message)}
                className="px-3 py-1.5 text-xs font-bold text-[#0A0F1A] bg-[#E6B85C] hover:bg-[#F5D076] disabled:opacity-40 rounded-lg cursor-pointer"
              >
                {isEn ? 'Sell All for Marks' : 'بيع الكل لأوسمة النقابة'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              {(
                [
                  { id: 'herb', label: isEn ? 'Moon Herbs' : 'أعشاب القمر', value: 8, color: '#22C55E' },
                  { id: 'ore', label: isEn ? 'Orichalcum Ore' : 'خام أوريكالكوم', value: 12, color: '#F59E0B' },
                  { id: 'crystal', label: isEn ? 'Ether Crystals' : 'بلورات الأثير', value: 18, color: '#38BDF8' },
                ] as const
              ).map((res) => {
                const count = profile.gatheredResources[res.id] || 0;
                return (
                  <div key={res.id} className="h-full min-w-0 p-3 rounded-lg bg-[#121B2D] border border-white/10 flex flex-col justify-between gap-2">
                    <div>
                      <div className="font-bold truncate" style={{ color: res.color }}>{res.label}</div>
                      <div className="font-mono-num text-lg font-bold text-[#F8FAFC] mt-0.5">{count}</div>
                      <div className="text-[10px] text-[#94A3B8]">
                        {res.value} {isEn ? 'Marks / unit' : 'وسام / قطعة'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={count <= 0}
                      onClick={() => showNotice(onSellSingleResource(res.id).message)}
                      className="w-full py-1 text-[11px] font-bold rounded bg-[#1B2840] hover:bg-[#253655] disabled:opacity-35 text-[#F1F5F9] cursor-pointer"
                    >
                      {isEn ? `Sell (+${count * res.value})` : `بيع (+${count * res.value})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 landscape-span-6 min-w-0 p-4 rounded-xl bg-[#0B1220] border border-white/10 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#F1F5F9]">
              {isEn ? 'Guild Marks Exchange' : 'استبدال أوسمة النقابة'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <button
                type="button"
                disabled={profile.guildMarks < 20}
                onClick={() => showNotice(onExchangeGuildMarks('gold').message)}
                className="p-3 rounded-lg bg-[#121B2D] hover:bg-[#1A263E] disabled:opacity-45 border border-[#E6B85C]/30 text-start space-y-1 cursor-pointer"
              >
                <div className="flex items-center justify-between text-[#E6B85C] font-bold">
                  <span>{isEn ? '+300 Gold' : '+300 ذهب'}</span>
                  <Coins className="w-4 h-4" />
                </div>
                <div className="font-mono-num text-[11px] text-[#94A3B8]">
                  {isEn ? 'Cost: 20 Marks' : 'التكلفة: 20 وسام'}
                </div>
              </button>
              <button
                type="button"
                disabled={profile.guildMarks < 30}
                onClick={() => showNotice(onExchangeGuildMarks('gems').message)}
                className="p-3 rounded-lg bg-[#121B2D] hover:bg-[#1A263E] disabled:opacity-45 border border-[#38BDF8]/30 text-start space-y-1 cursor-pointer"
              >
                <div className="flex items-center justify-between text-[#38BDF8] font-bold">
                  <span>{isEn ? '+12 Gems' : '+12 جوهرة'}</span>
                  <Gem className="w-4 h-4" />
                </div>
                <div className="font-mono-num text-[11px] text-[#94A3B8]">
                  {isEn ? 'Cost: 30 Marks' : 'التكلفة: 30 وسام'}
                </div>
              </button>
              <button
                type="button"
                disabled={profile.guildMarks < 85}
                onClick={() => showNotice(onExchangeGuildMarks('mythic_chest').message)}
                className="p-3 rounded-lg bg-[#121B2D] hover:bg-[#1A263E] disabled:opacity-45 border border-[#A855F7]/35 text-start space-y-1 cursor-pointer"
              >
                <div className="flex items-center justify-between text-[#C084FC] font-bold">
                  <span>{isEn ? 'Mythic Chest' : 'صندوق أسطوري'}</span>
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="font-mono-num text-[11px] text-[#94A3B8]">
                  {isEn ? 'Cost: 85 Marks' : 'التكلفة: 85 وسام'}
                </div>
              </button>
            </div>

            {onBuyGuildMarks && (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <div className="text-xs font-bold text-[#FDE047]">
                  {isEn ? 'Buy Guild Marks with Gold' : 'شراء أوسمة النقابة بالذهب'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <button
                    type="button"
                    disabled={profile.gold < 150}
                    onClick={() => showNotice(onBuyGuildMarks('small').message)}
                    className="p-2.5 rounded-lg bg-[#121B2D] hover:bg-[#1A263E] disabled:opacity-45 border border-[#10B981]/35 text-start flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="font-black text-[#10B981]">
                      {isEn ? '+5 Guild Marks' : '+5 أوسمة نقابة'}
                    </span>
                    <span className="font-mono font-bold text-[#FDE047]">150 G</span>
                  </button>
                  <button
                    type="button"
                    disabled={profile.gold < 550}
                    onClick={() => showNotice(onBuyGuildMarks('large').message)}
                    className="p-2.5 rounded-lg bg-[#121B2D] hover:bg-[#1A263E] disabled:opacity-45 border border-[#10B981]/45 text-start flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="font-black text-[#10B981]">
                      {isEn ? '+20 Guild Marks' : '+20 وسام نقابة'}
                    </span>
                    <span className="font-mono font-bold text-[#FDE047]">550 G</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 5 Peaceful NPC Contracts */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {NPC_JOB_LIST.map((job) => {
            const npc = OVERWORLD_MAP.worldNpcs?.find((n) => n.id === job.npcId);
            const state = profile.activeNpcJobs[job.id];
            const progress = state?.progress || 0;
            const pct = Math.min(100, Math.round((progress / job.target) * 100));
            const isCompleted = Boolean(state?.completed);
            const canClaim = Boolean(state && !isCompleted && progress >= job.target);

            return (
              <div
                key={job.id}
                className={`h-full min-w-0 p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                  canClaim
                    ? 'bg-[#17243D] border-[#E6B85C]'
                    : 'bg-[#0B1220] border-white/10'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#38BDF8]">
                      {npc ? trEntity(language, npc.id, npc.name) : isEn ? 'Guild Member' : 'عضو النقابة'}
                    </span>
                    <span className="font-mono-num text-[#94A3B8]">
                      {progress}/{job.target}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#F8FAFC]">
                    {trEntity(language, job.id, job.title)}
                  </h3>
                  <p className="text-xs text-[#94A3B8] leading-snug">
                    {trDesc(language, job.id, job.description)}
                  </p>
                  {state && (
                    <div className="w-full h-1.5 bg-[#162136] rounded-full overflow-hidden mt-1">
                      <div
                        className={`h-full ${isCompleted ? 'bg-[#10B981]' : 'bg-[#E6B85C]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5 text-[11px]">
                  <span className="font-mono-num text-[#E6B85C]">
                    +{job.rewardGold}G · +{job.rewardGuildMarks} {isEn ? 'Marks' : 'وسام'} · +
                    {job.rewardGems}💎
                  </span>
                  {isCompleted ? (
                    <span className="text-[#10B981] font-bold">
                      {isEn ? 'Completed' : 'مُسلَّم'}
                    </span>
                  ) : canClaim ? (
                    <button
                      type="button"
                      onClick={() => showNotice(onCompleteNpcJob(job.id).message)}
                      className="px-3 py-1.5 rounded-lg bg-[#E6B85C] hover:bg-[#F5D076] text-[#0A0F1A] font-bold cursor-pointer"
                    >
                      {isEn ? 'Collect Pay' : 'استلام الأجر'}
                    </button>
                  ) : state ? (
                    <span className="text-[#38BDF8] font-semibold">
                      {isEn ? 'In Progress' : 'قيد التنفيذ'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => showNotice(onAcceptNpcJob(job.id).message)}
                      className="px-3 py-1.5 rounded-lg bg-[#1D2B44] hover:bg-[#283B5E] text-[#F1F5F9] font-bold cursor-pointer"
                    >
                      {isEn ? 'Accept Contract' : 'توقيع العقد'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Chests Vault */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-[#141922] border border-white/10 h-full min-w-0 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#E59A24]">
                <Gift className="w-5 h-5" />
                <h2 className="font-display text-xl font-bold text-[#F2F4F8]">
                  {isEn ? 'Warrior Chest' : 'صندوق المحارب'}
                </h2>
              </div>
              <p className="text-xs text-[#9AA6B8] leading-relaxed">
                {isEn
                  ? 'Granted automatically every two victories and on quest completion. Contains 110–185 Gold, 1–3 Gems, 75 XP, and Catalyst chance.'
                  : 'يُمنح تلقائياً كل انتصارين وعند إتمام المهام. يحتوي على 110–185 ذهب، 1–3 جواهر، خبرة، وفرصة بلورة إيقاظ.'}
              </p>
            </div>
            <div className="text-end shrink-0">
              <div className="text-[11px] text-[#8F9BAE]">{isEn ? 'Stock' : 'الرصيد'}</div>
              <div className="font-mono-num text-2xl font-bold text-[#F59E0B]">
                {profile.warriorChests}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
            <button
              type="button"
              disabled={profile.warriorChests <= 0}
              onClick={() => handleOpen('warrior')}
              className="flex-1 py-2.5 px-4 text-sm font-bold text-[#0D1015] bg-[#E59A24] hover:bg-[#F59E0B] disabled:opacity-40 rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <PackageOpen className="w-4 h-4" />
              <span>
                {isEn ? 'Open Chest' : 'فتح صندوق'} ({profile.warriorChests})
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleBuy('warrior')}
              className="py-2.5 px-4 text-xs font-semibold text-[#F2F4F8] bg-[#1C2330] hover:bg-[#263042] border border-white/10 rounded-lg whitespace-nowrap cursor-pointer"
            >
              {isEn ? 'Buy (480 Gold)' : 'شراء (480 ذهب)'}
            </button>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-[#141922] border border-white/10 h-full min-w-0 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#38BDF8]">
                <Trophy className="w-5 h-5" />
                <h2 className="font-display text-xl font-bold text-[#F2F4F8]">
                  {isEn ? 'Mythic Chest' : 'الصندوق الأسطوري'}
                </h2>
              </div>
              <p className="text-xs text-[#9AA6B8] leading-relaxed">
                {isEn
                  ? 'Awarded for boss victories and wide map challenges. Contains 240–380 Gold, 5–10 Gems, +1 Stat Point, and Awakening Crystal.'
                  : 'يُمنح عند هزيمة الزعماء وإتمام تحديات الخرائط. يحتوي على 240–380 ذهب، 5–10 جواهر، +1 نقطة سمة، وبلورة إيقاظ.'}
              </p>
            </div>
            <div className="text-end shrink-0">
              <div className="text-[11px] text-[#8F9BAE]">{isEn ? 'Stock' : 'الرصيد'}</div>
              <div className="font-mono-num text-2xl font-bold text-[#38BDF8]">
                {profile.mythicChests}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
            <button
              type="button"
              disabled={profile.mythicChests <= 0}
              onClick={() => handleOpen('mythic')}
              className="flex-1 py-2.5 px-4 text-sm font-bold text-[#0D1015] bg-[#38BDF8] hover:bg-[#7DD3FC] disabled:opacity-40 rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <PackageOpen className="w-4 h-4" />
              <span>
                {isEn ? 'Open Mythic' : 'فتح أسطوري'} ({profile.mythicChests})
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleBuy('mythic')}
              className="py-2.5 px-4 text-xs font-semibold text-[#F2F4F8] bg-[#1C2330] hover:bg-[#263042] border border-white/10 rounded-lg whitespace-nowrap cursor-pointer"
            >
              {isEn ? 'Buy (45 Gems)' : 'شراء (45 جوهرة)'}
            </button>
          </div>
        </div>
      </section>

      {/* Wide Map Challenges */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F2F4F8] flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#38BDF8]" />
              <span>
                {isEn
                  ? 'Wide Map Challenges & Field Missions'
                  : 'تحديات الخرائط الواسعة والمهام الميدانية'}
              </span>
            </h2>
            <p className="text-xs text-[#8F9BAE] mt-0.5">
              {isEn ? 'Field missions cleared in arenas:' : 'المهام الميدانية المكتملة داخل الساحات:'}{' '}
              <strong className="font-mono-num text-[#38BDF8]">{profile.missionsCompleted}</strong> ·{' '}
              {isEn
                ? 'Each challenge awards a free Mythic Chest.'
                : 'كل تحدٍ يمنح صندوقاً أسطورياً مجانياً.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MAP_CHALLENGES.map((ch) => {
            const currentVal =
              ch.metric === 'kills'
                ? profile.totalKills
                : ch.metric === 'bossKills'
                  ? profile.bossKills
                  : ch.metric === 'missions'
                    ? profile.missionsCompleted
                    : ch.metric === 'rating'
                      ? profile.rating
                      : ch.metric === 'regions'
                        ? profile.discoveredRegions.length
                        : 0;
            const claimed = profile.claimedChallenges.includes(ch.id);
            const ready = currentVal >= ch.target && !claimed;
            const pct = Math.min(100, Math.round((currentVal / ch.target) * 100));
            const arenaName =
              ch.arenaId === 'etheria_overworld'
                ? trEntity(language, 'etheria_overworld', OVERWORLD_MAP.name)
                : trEntity(language, ch.arenaId, ARENAS[ch.arenaId]?.name || (isEn ? 'Arena' : 'الميدان'));
            const chTitle = trEntity(language, ch.id, ch.title);

            return (
              <div
                key={ch.id}
                className={`h-full min-w-0 p-5 rounded-xl border flex flex-col justify-between gap-4 ${
                  ready
                    ? 'bg-[#16223A] border-[#38BDF8]'
                    : 'bg-[#121B2D]/90 border-white/10'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] text-[#38BDF8] font-semibold">{arenaName}</span>
                      <h3 className="font-display text-base font-bold text-[#F2F4F8]">{chTitle}</h3>
                    </div>
                    <span className="font-mono-num text-xs text-[#9AA6B8]">
                      {Math.min(currentVal, ch.target)}/{ch.target}
                    </span>
                  </div>
                  <p className="text-xs text-[#8F9BAE] leading-relaxed">
                    {trDesc(language, ch.id, ch.description)}
                  </p>
                  <div className="w-full h-1.5 bg-[#0D1015] rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full transition-all ${claimed ? 'bg-[#10B981]' : 'bg-[#38BDF8]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-2 border-t border-white/5 text-xs">
                  <div className="text-[#9AA6B8]">
                    <span className="font-mono-num text-[#F59E0B]">
                      {ch.rewardGold} {isEn ? 'Gold' : 'ذهب'}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span className="font-mono-num text-[#38BDF8]">
                      {ch.rewardGems} {isEn ? 'Gems' : 'جوهرة'}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span className="font-mono-num text-[#10B981]">
                      {isEn ? '+ Mythic Chest' : '+ صندوق أسطوري'}
                    </span>
                  </div>

                  {claimed ? (
                    <span className="text-[#10B981] font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isEn ? 'Completed' : 'مكتمل'}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => {
                        if (onClaimChallenge(ch.id)) {
                          showNotice(
                            isEn
                              ? `Claimed "${chTitle}" + Mythic Chest!`
                              : `تم استلام مكافأة تحدي «${chTitle}» + صندوق أسطوري!`
                          );
                        }
                      }}
                      className={`px-3.5 py-1.5 rounded-md font-bold transition-colors whitespace-nowrap ${
                        ready
                          ? 'bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#0D1015] cursor-pointer'
                          : 'bg-[#1C2330] text-[#647185] cursor-not-allowed'
                      }`}
                    >
                      {isEn ? 'Claim Challenge' : 'استلام التحدي'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quests & Milestones */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F2F4F8]">
              {isEn ? 'Arena Quests & Milestones' : 'مهام الساحة والإنجازات'}
            </h2>
            <p className="text-xs text-[#8F9BAE] mt-0.5">
              {isEn ? 'Completed' : 'أُنجز'}{' '}
              <span className="font-mono-num text-[#F2F4F8]">
                {completedCount}/{profile.quests.length}
              </span>{' '}
              {isEn
                ? 'quests · Each quest also grants a free Warrior Chest.'
                : 'مهمة · كل مهمة تمنح أيضاً صندوق محارب مجاني.'}
            </p>
          </div>
          <div className="text-xs text-[#8F9BAE] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#E59A24]" />
            <span>
              {isEn ? 'Current Rank:' : 'رتبتك الحالية:'} {getRankLabel(profile.rating, language)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profile.quests.map((q) => {
            const pct = Math.min(100, Math.round((q.current / q.target) * 100));
            const ready = q.current >= q.target && !q.claimed;
            return (
              <div
                key={q.id}
                className={`h-full min-w-0 p-5 rounded-xl border flex flex-col justify-between gap-4 ${
                  ready
                    ? 'bg-[#16223A] border-[#E6B85C]'
                    : 'bg-[#121B2D]/90 border-white/10'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-base font-bold text-[#F2F4F8]">
                      {trEntity(language, q.id, q.title)}
                    </h3>
                    <span className="font-mono-num text-xs text-[#9AA6B8]">
                      {q.current}/{q.target}
                    </span>
                  </div>
                  <p className="text-xs text-[#8F9BAE] leading-relaxed">
                    {trDesc(language, q.id, q.description)}
                  </p>
                  <div className="w-full h-1.5 bg-[#0D1015] rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full transition-all ${q.claimed ? 'bg-[#10B981]' : 'bg-[#E6B85C]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-2 border-t border-white/5 text-xs">
                  <div className="text-[#9AA6B8]">
                    <span className="font-mono-num text-[#E6B85C]">
                      {q.rewardGold} {isEn ? 'Gold' : 'ذهب'}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span className="font-mono-num text-[#38BDF8]">
                      {q.rewardGems} {isEn ? 'Gems' : 'جوهرة'}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span className="font-mono-num text-[#10B981]">{q.rewardXp} XP</span>
                  </div>

                  {q.claimed ? (
                    <span className="text-[#10B981] font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isEn ? 'Claimed' : 'تم الاستلام'}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => onClaimQuest(q.id)}
                      className={`px-3.5 py-1.5 rounded-md font-bold transition-colors whitespace-nowrap ${
                        ready
                          ? 'bg-[#E6B85C] hover:bg-[#F5D076] text-[#0A0F1A] cursor-pointer'
                          : 'bg-[#1B253A] text-[#647185] cursor-not-allowed'
                      }`}
                    >
                      {isEn ? 'Claim Reward' : 'استلام المكافأة'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 9-Region Continent Codex */}
      <section className="isekai-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F2F4F8] flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#38BDF8]" />
              <span>
                {isEn
                  ? `Etheria Regions Codex (${profile.discoveredRegions.length}/${OVERWORLD_MAP.regions?.length || 9})`
                  : `موسوعة أقاليم قارة إيثيريا (${profile.discoveredRegions.length}/${OVERWORLD_MAP.regions?.length || 9})`}
              </span>
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              {isEn
                ? 'Discover each region across Etheria Open World to claim its exploration bounty (+150G · +12 Marks · Warrior Chest).'
                : 'اكتشف كل إقليم داخل العالم المفتوح لاستلام جائزة الاستكشاف (+150 ذهب · +12 وسام · صندوق محارب).'}
            </p>
          </div>
          <span className="font-mono-num text-xs px-3 py-1 rounded-lg bg-[#0B1220] border border-[#38BDF8]/30 text-[#38BDF8]">
            {isEn ? 'Chests Opened:' : 'الكنوز المفتوحة:'} {profile.openedWorldChests.length}/
            {OVERWORLD_MAP.worldChests?.length || 12}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(OVERWORLD_MAP.regions || []).map((reg) => {
            const discovered = profile.discoveredRegions.includes(reg.id);
            const claimed = profile.claimedCodexRegions?.includes(reg.id) || false;
            return (
              <div
                key={reg.id}
                className={`h-full min-w-0 p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                  claimed
                    ? 'bg-[#0E1928] border-[#10B981]/35'
                    : discovered
                      ? 'bg-[#15223B] border-[#E6B85C]/55'
                      : 'bg-[#0B111E] border-white/10 opacity-75'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[#F8FAFC] flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: discovered ? reg.color : '#475569' }}
                      />
                      <span>
                        {discovered
                          ? trEntity(language, reg.id, reg.name)
                          : isEn
                          ? '??? — Uncharted Region'
                          : '??? — إقليم مجهول'}
                      </span>
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#0A0F1A] text-[#CBD5E1]">
                      {claimed
                        ? isEn
                          ? 'Completed'
                          : 'مكتمل'
                        : discovered
                        ? isEn
                          ? 'Discovered'
                          : 'مكتشف'
                        : isEn
                        ? 'Uncharted'
                        : 'مجهول'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#94A3B8] leading-snug">
                    {discovered
                      ? trSubtitle(language, reg.id, reg.subtitle)
                      : isEn
                      ? 'Explore the open world to uncover this region and learn its name.'
                      : 'استكشف العالم المفتوح لاكتشاف هذا الإقليم ومعرفة اسمه.'}
                  </p>
                </div>

                {claimed ? (
                  <div className="text-[11px] font-bold text-[#10B981] flex items-center gap-1 pt-1 border-t border-white/5">
                    <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                    {isEn ? 'Region reward claimed' : 'تم استلام جائزة الإقليم'}
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!discovered || claimed || !onClaimCodexRegion || Boolean(claimingRegionIds[reg.id])}
                    onClick={() => {
                      if (!onClaimCodexRegion || claimingRegionIds[reg.id] || claimed) return;
                      setClaimingRegionIds((prev) => ({ ...prev, [reg.id]: true }));
                      showNotice(onClaimCodexRegion(reg.id).message);
                    }}
                    className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold transition-colors ${
                      discovered && !claimingRegionIds[reg.id]
                        ? 'bg-[#E6B85C] hover:bg-[#F5D076] text-[#0A0F1A] cursor-pointer'
                        : 'bg-[#172033] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    {discovered
                      ? isEn
                        ? 'Claim Region Reward'
                        : 'استلام جائزة الإقليم'
                      : isEn
                      ? 'Explore Region First'
                      : 'استكشف الإقليم أولاً'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Monster Chain Bestiary (All 17 Monsters & Bosses) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F2F4F8] flex items-center gap-2">
              <Skull className="w-5 h-5 text-[#F97316]" />
              <span>
                {t(language, 'bestiaryTab')} ({MONSTER_LIST.length} {isEn ? 'Classes' : 'فئات'})
              </span>
            </h2>
            <p className="text-xs text-[#8F9BAE] mt-0.5">
              {isEn
                ? 'Track slain counts, habitats across Arenas & Dungeons, and Hunter Mastery tiers.'
                : 'تتبع عدد مرات هزيمتك لكل وحش وموطنه في الحلبات والمغارات ورتبة الصيد الخاصة بك.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MONSTER_LIST.map((m) => {
            const slainCount = profile.monsterKillsByType[m.id] || 0;
            const tierLabel = isEn
              ? slainCount >= 60
                ? 'Beast Lord'
                : slainCount >= 30
                ? 'Slayer'
                : slainCount >= 10
                ? 'Hunter'
                : slainCount >= 1
                ? 'Discovered'
                : 'Undiscovered'
              : slainCount >= 60
              ? 'سيد الوحوش'
              : slainCount >= 30
              ? 'قاهر'
              : slainCount >= 10
              ? 'صائد'
              : slainCount >= 1
              ? 'مكتشف'
              : 'غير مُصطاد';
            const nextMilestone = slainCount < 1 ? 1 : slainCount < 10 ? 10 : slainCount < 30 ? 30 : 60;
            const elemKey =
              m.id === 'magma_boss' || m.id === 'ember_imp' || m.id === 'ash_stalker'
                ? 'fire'
                : m.id === 'frost_specter' ||
                  m.id === 'frost_wolf' ||
                  m.id === 'glacier_wyrm_boss' ||
                  m.id === 'crystal_golem'
                ? 'frost'
                : m.id === 'void_colossus' ||
                  m.id === 'wraith_knight' ||
                  m.id === 'shadow_reaper' ||
                  m.id === 'abyssal_mage' ||
                  m.id === 'dungeon_overlord'
                ? 'void'
                : m.id === 'sun_pharaoh_boss'
                ? 'light'
                : m.id === 'venom_crawler'
                ? 'lightning'
                : 'earth';
            const elMeta = ELEMENT_META[elemKey];

            const habitats: string[] = [];
            for (const ar of Object.values(ARENAS)) {
              if (ar.monsterPool?.includes(m.id) || ar.bossArchetype === m.id) {
                habitats.push(trEntity(language, ar.id, ar.name));
              }
            }
            for (const dg of Object.values(DUNGEONS)) {
              if (dg.monsterPool.includes(m.id) || dg.bossArchetype === m.id) {
                habitats.push(trEntity(language, dg.id, dg.name));
              }
            }

            return (
              <div
                key={m.id}
                className={`h-full min-w-0 p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                  m.isBoss
                    ? 'bg-[#1B1626] border-[#F97316]/45'
                    : 'bg-[#121B2D]/90 border-white/10'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold" style={{ color: m.accentColor }}>
                      {isEn ? `Tier ${m.tier}` : `فئة ${m.tier}`} ·{' '}
                      {trMonsterRole(language, m.id, m.roleLabel)}
                      {m.isBoss ? (isEn ? ' · BOSS' : ' · زعيم') : ''}
                    </span>
                    <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-[#0A0F1A] text-[#E6B85C] tabular-nums">
                      {tierLabel} ({slainCount}/{nextMilestone})
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#F2F4F8]">
                      {trEntity(language, m.id, m.name)}
                    </h3>
                    <span className="text-[10px] font-bold" style={{ color: elMeta.color }}>
                      {trElement(language, elemKey, 'label', elMeta.label)}
                    </span>
                  </div>
                  <p className="text-xs text-[#9AA6B8] leading-relaxed">
                    {trDesc(language, m.id, m.description)}
                  </p>
                  {habitats.length > 0 && (
                    <div className="text-[11px] text-[#38BDF8] truncate">
                      {isEn ? 'Habitat:' : 'الموطن:'} {habitats.slice(0, 2).join(' · ')}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5 text-xs tabular-nums">
                  <div>
                    <span className="text-[11px] text-[#7B889C] block">
                      {isEn ? 'HP' : 'الصحة'}
                    </span>
                    <span className="font-mono-num font-semibold text-[#F2F4F8]">{m.maxHp}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#7B889C] block">
                      {isEn ? 'Damage' : 'الضرر'}
                    </span>
                    <span className="font-mono-num font-semibold text-[#F59E0B]">{m.damage}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#7B889C] block">
                      {isEn ? 'Loot' : 'المكافأة'}
                    </span>
                    <span className="font-mono-num font-semibold text-[#10B981]">
                      +{m.goldReward} G
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 1,000-Species World Taxonomy Codex */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F2F4F8] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#38BDF8]" />
              <span>
                {isEn
                  ? `Etheria 1,000-Species Taxonomy Codex (${SPECIES_CODEX_1000.length})`
                  : `موسوعة الـ ${SPECIES_CODEX_1000.length} كائن في عالم إيثيريا`}
              </span>
            </h2>
            <p className="text-xs text-[#8F9BAE] mt-0.5">
              {isEn
                ? `10 distinct races & monster clades across Ranks F–SSS. Encountered & Slain: ${discoveredSpeciesCount} / ${SPECIES_CODEX_1000.length}`
                : `10 فصائل وعشائر متميزة عبر الرتب F–SSS. الأنواع المصطادة: ${discoveredSpeciesCount} / ${SPECIES_CODEX_1000.length}`}
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#0C1322] border border-[#38BDF8]/30 font-mono-num text-xs text-[#38BDF8] tabular-nums">
            {isEn
              ? `Showing ${filteredSpecies.length} species`
              : `عرض ${filteredSpecies.length} نوع`}
          </div>
        </div>

        {/* Filter Controls */}
        <div className="p-4 rounded-xl bg-[#0D1524] border border-white/10 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7B889C] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={speciesSearch}
                onChange={(e) => {
                  setSpeciesSearch(e.target.value);
                  setSpeciesPage(0);
                }}
                placeholder={
                  isEn
                    ? 'Search species name, ID (sp_0042), biome, or drop...'
                    : 'ابحث باسم الكائن، الرقم (sp_0042)، الإقليم، أو الغنيمة...'
                }
                className="w-full ps-9 pe-3 py-2 rounded-lg bg-[#080E1A] border border-white/10 text-xs text-[#F2F4F8] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]/60"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(['ALL', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'] as const).map((rk) => {
                const active = speciesRankFilter === rk;
                return (
                  <button
                    key={rk}
                    type="button"
                    onClick={() => {
                      setSpeciesRankFilter(rk);
                      setSpeciesPage(0);
                    }}
                    className={`px-2 py-1.5 rounded text-[11px] font-mono-num font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#E6B85C] text-[#0A0F1A]'
                        : 'bg-[#131E33] text-[#9AA6B8] hover:text-white'
                    }`}
                  >
                    {rk === 'ALL' ? (isEn ? 'All Ranks' : 'كل الرتب') : rk}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSpeciesFamilyFilter('all');
                setSpeciesPage(0);
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer border transition-colors ${
                speciesFamilyFilter === 'all'
                  ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#E0F2FE]'
                  : 'bg-[#111A2C] border-white/10 text-[#9AA6B8] hover:text-white'
              }`}
            >
              {isEn ? 'All 10 Families (1000)' : 'جميع الفصائل الـ 10 (1000)'}
            </button>
            {SPECIES_FAMILIES.map((fam) => {
              const active = speciesFamilyFilter === fam.id;
              return (
                <button
                  key={fam.id}
                  type="button"
                  onClick={() => {
                    setSpeciesFamilyFilter(fam.id);
                    setSpeciesPage(0);
                  }}
                  style={
                    active
                      ? { borderColor: fam.color, backgroundColor: `${fam.color}22`, color: '#F8FAFC' }
                      : undefined
                  }
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer border transition-colors ${
                    active
                      ? ''
                      : 'bg-[#111A2C] border-white/10 text-[#9AA6B8] hover:text-white'
                  }`}
                >
                  {isEn ? fam.nameEn : fam.nameAr}
                </button>
              );
            })}
          </div>
        </div>

        {/* Paginated Species Grid */}
        {pagedSpecies.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#0D1524] border border-white/10 text-center text-sm text-[#8F9BAE]">
            {isEn ? 'No species match your current filter.' : 'لا توجد كائنات تطابق خيارات البحث الحالية.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {pagedSpecies.map((sp) => {
              const famMeta = SPECIES_FAMILIES.find((f) => f.id === sp.family);
              const elMeta = MATRIX_ELEMENTS[sp.element];
              const kills = speciesKillsMap[sp.id] || 0;
              return (
                <div
                  key={sp.id}
                  className="p-3.5 rounded-xl bg-[#101829]/95 border border-white/10 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-bold truncate"
                        style={{ color: famMeta?.color || '#38BDF8' }}
                      >
                        {isEn ? famMeta?.nameEn : famMeta?.nameAr}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono-num text-[10px] text-[#7B889C]">
                          #{String(sp.index).padStart(4, '0')}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#0A0F1A] border border-[#E6B85C]/35 font-mono-num text-[11px] font-extrabold text-[#E6B85C]">
                          {sp.rank}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#F2F4F8]">
                          {isEn ? sp.nameEn : sp.nameAr}
                        </h3>
                        <div className="text-[11px] text-[#7B889C]">
                          {isEn ? sp.nameAr : sp.nameEn}
                        </div>
                      </div>
                      <span
                        className="text-[10px] font-bold shrink-0"
                        style={{ color: elMeta?.color || '#38BDF8' }}
                      >
                        {elMeta ? (isEn ? elMeta.nameEn : elMeta.nameAr) : sp.element}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#9AA6B8] leading-relaxed line-clamp-2">
                      {isEn ? sp.loreEn : sp.loreAr}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2 text-[11px] font-mono-num">
                    <span className="text-[#38BDF8] truncate">
                      {isEn ? `Drop: ${sp.dropHintEn}` : `غنيمة: ${sp.dropHintAr}`}
                    </span>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded ${
                        kills > 0 ? 'bg-[#10B981]/20 text-[#34D399]' : 'bg-[#0A0F1A] text-[#64748B]'
                      }`}
                    >
                      {isEn ? `Slain: ${kills}` : `الصيد: ${kills}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {totalSpeciesPages > 1 && (
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              disabled={clampedSpeciesPage <= 0}
              onClick={() => setSpeciesPage((p) => Math.max(0, p - 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111B2E] border border-white/10 text-xs font-bold text-[#E2E8F0] disabled:opacity-40 hover:bg-[#192844] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              <span>{isEn ? 'Previous' : 'السابق'}</span>
            </button>
            <div className="font-mono-num text-xs text-[#CBD5E1] tabular-nums">
              {isEn
                ? `Page ${clampedSpeciesPage + 1} of ${totalSpeciesPages}`
                : `صفحة ${clampedSpeciesPage + 1} من ${totalSpeciesPages}`}
            </div>
            <button
              type="button"
              disabled={clampedSpeciesPage >= totalSpeciesPages - 1}
              onClick={() => setSpeciesPage((p) => Math.min(totalSpeciesPages - 1, p + 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111B2E] border border-white/10 text-xs font-bold text-[#E2E8F0] disabled:opacity-40 hover:bg-[#192844] cursor-pointer"
            >
              <span>{isEn ? 'Next' : 'التالي'}</span>
              <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
          </div>
        )}
      </section>
    </main>
  );
};
