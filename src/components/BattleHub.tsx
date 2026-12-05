import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Brain,
  Calendar,
  Clock,
  Compass,
  Download,
  Eye,
  Flame,
  Gift,
  HelpCircle,
  KeyRound,
  MoreHorizontal,
  Shield,
  Sliders,
  Sparkles,
  UserPlus,
  Users,
  Workflow,
} from 'lucide-react';
import type {
  AppDestination,
  AppLanguage,
  CompanionOrder,
  PlayerProfile,
  PowerId,
  ServerAccountSummary,
} from '../types/game';
import { sanitizeDimensionCode } from '../lib/authClient';
import {
  ACHIEVEMENT_DEFS,
  ACTIVE_GAME_EVENTS,
  OVERWORLD_MAP,
  WEAPONS,
  computeFighterDerivedStats,
  computePowerRating,
  getRankLabel,
} from '../data/gameCatalog';
import { CITY_PARDON_BASE_GOLD, WORLD_CITIES, getCompanionArchetype } from '../data/worldLaws';
import { getAchievementCurrentValue } from '../hooks/usePlayerProgress';
import { MATRIX_ELEMENTS } from '../data/elementsMatrix';
import {
  SOUL_FREEZE_BASE_MS,
  evaluateSoulFreezeStatus,
  formatFreezeCountdown,
  getSoulArchetype,
} from '../data/soulCatalog';
import {
  ETHERIA_CALENDAR_MONTHS,
  ETHERIA_DAYS_PER_YEAR,
  ETHERIA_ERA_NAME_AR,
  ETHERIA_ERA_NAME_EN,
  formatEtheriaHourHHMM,
  getEtheriaClockSnapshot,
  getMedievalWatchName,
} from '../engine/worldClock';
import { AvatarPreview3D } from './AvatarPreview3D';
import {
  t,
  trEntity,
  trEventDuration,
  trTitleLabel,
} from '../i18n/translations';

interface BattleHubProps {
  profile: PlayerProfile;
  language: AppLanguage;
  onlinePlayers: number;
  serverAccount?: ServerAccountSummary | null;
  hubNotice?: string | null;
  onDismissHubNotice?: () => void;
  onEnterOpenWorld: () => void;
  onNavigate: (dest: AppDestination) => void;
  onOpenCompanionForge?: () => void;
  onOpenMentalForge?: () => void;
  onOpenAffinityModal?: () => void;
  onOpenBlueprintEditor?: (powerId?: PowerId) => void;
  onOpenStory: () => void;
  onOpenCustomizer: () => void;
  onOpenGuide: () => void;
  onOpenStorage: () => void;
  onOpenWorldMap: () => void;
  onOpenAccountsModal?: () => void;
  onOpenSoulFreezeModal?: () => void;
  onCustomizeGuestHero?: () => void;
  onExportSaveJson?: () => void;
  onToggleCleanHubMode?: () => void;
  onPardonCityBan?: (cityId: string) => { ok: boolean; message: string };
}

interface HubAlertItem {
  id: string;
  accent: string;
  icon: React.ReactNode;
  title: string;
  detail: string;
  actionLabel?: string;
  onAction?: () => void;
}

function getOrderShortLabel(order: CompanionOrder | undefined, isEn: boolean): string {
  switch (order) {
    case 'guard':
      return isEn ? 'Guard' : 'حراسة';
    case 'support':
      return isEn ? 'Support' : 'دعم';
    case 'follow':
      return isEn ? 'Follow' : 'ملازمة';
    default:
      return isEn ? 'Aggressive' : 'هجومي';
  }
}

export const BattleHub: React.FC<BattleHubProps> = ({
  profile,
  language,
  onlinePlayers,
  serverAccount,
  hubNotice,
  onDismissHubNotice,
  onEnterOpenWorld,
  onNavigate,
  onOpenCompanionForge,
  onOpenMentalForge,
  onOpenAffinityModal,
  onOpenBlueprintEditor,
  onOpenStory,
  onOpenCustomizer,
  onOpenGuide,
  onOpenStorage,
  onOpenWorldMap,
  onOpenAccountsModal,
  onOpenSoulFreezeModal,
  onCustomizeGuestHero,
  onExportSaveJson,
  onToggleCleanHubMode,
  onPardonCityBan,
}) => {
  const isEn = language === 'en';
  const isCleanMode = profile.hudConfig?.cleanHubMode !== false;
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [calendarGuideOpen, setCalendarGuideOpen] = useState(false);
  const [clockSnap, setClockSnap] = useState(() => getEtheriaClockSnapshot());
  useEffect(() => {
    const id = window.setInterval(() => {
      setClockSnap(getEtheriaClockSnapshot());
    }, 5000);
    return () => window.clearInterval(id);
  }, []);
  const heroPower = useMemo(() => computePowerRating(profile), [profile]);
  const weapon = WEAPONS[profile.avatar.weaponId];
  const weaponLevel = profile.weaponLevels[profile.avatar.weaponId] || 1;
  const derivedStats = useMemo(
    () =>
      computeFighterDerivedStats(
        profile.avatar,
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
          weaponInfusion: profile.weaponInfusions?.[profile.avatar.weaponId],
          weaponFusionTier: profile.weaponFusions?.[profile.avatar.weaponId] || 0,
        }
      ),
    [profile, weaponLevel]
  );
  const fourBars = {
    maxBlood: derivedStats.maxBlood,
    maxStamina: derivedStats.maxStamina,
    maxMana: derivedStats.maxMana,
    maxSoul: derivedStats.maxSoul,
  };
  const soulDef = getSoulArchetype(profile.soulArchetypeId);
  const soulFreezeStatus = evaluateSoulFreezeStatus({
    soulFreezeUntil: profile.soulFreezeUntil,
    soulFrozenAt: profile.soulFrozenAt,
    soulFreezeDurationMs: profile.soulFreezeDurationMs || SOUL_FREEZE_BASE_MS,
    soulArchetypeId: profile.soulArchetypeId,
    unlockedMentalSkills: profile.unlockedMentalSkills,
  });
  const innateEl = MATRIX_ELEMENTS[profile.innateElement];
  const companionArch = profile.companionUnlocked
    ? getCompanionArchetype(profile.companion.archetypeId, profile.companionUnlockKind)
    : null;

  const alerts = useMemo<HubAlertItem[]>(() => {
    const list: HubAlertItem[] = [];

    if ((profile.bannedCities?.length || 0) > 0) {
      const bannedId = profile.bannedCities![0];
      const cityDef = WORLD_CITIES.find((c) => c.id === bannedId);
      const cityName = cityDef ? (isEn ? cityDef.nameEn : cityDef.nameAr) : bannedId;
      const bountyFee = profile.cityCrimeBounties?.[bannedId] || CITY_PARDON_BASE_GOLD;
      list.push({
        id: 'alert_city_ban',
        accent: '#F97316',
        icon: <AlertTriangle className="w-4 h-4 text-[#FB923C]" />,
        title: isEn
          ? `CITY GUARD BAN: ${cityName}${profile.bannedCities!.length > 1 ? ` (+${profile.bannedCities!.length - 1} more)` : ''}`
          : `حظر دخول المدينة: ${cityName}${profile.bannedCities!.length > 1 ? ` (+${profile.bannedCities!.length - 1} مدن)` : ''}`,
        detail: isEn
          ? `Guards recognize your crime bounty (${bountyFee}G) and will attack on sight. Pay an Imperial Pardon to clear your name.`
          : `الحراس يتذكرون هجومك في المدينة (كفالة ${bountyFee} ذهب) وسيهاجمونك فوراً عند الاقتراب. يمكنك شراء عفو إمبراطوري لرفع الحظر.`,
        actionLabel: onPardonCityBan ? (isEn ? `Pardon (${bountyFee}G)` : `دفع الكفالة (${bountyFee}G)`) : undefined,
        onAction: onPardonCityBan ? () => { onPardonCityBan(bannedId); } : undefined,
      });
    }

    if (soulFreezeStatus.isFrozen) {
      list.push({
        id: 'alert_soul_freeze',
        accent: '#38BDF8',
        icon: <AlertTriangle className="w-4 h-4 text-[#38BDF8]" />,
        title: isEn
          ? `SOUL EXHAUSTION FREEZE (${formatFreezeCountdown(soulFreezeStatus.remainingMs)} left · ${soulFreezeStatus.recoveryPct}%)`
          : `تجمد الروح للاستعادة (متبقي ${formatFreezeCountdown(soulFreezeStatus.remainingMs)} · ${soulFreezeStatus.recoveryPct}%)`,
        detail: isEn
          ? 'Your hero is locked until Soul recovers to 100%. Use Soul Elixirs, train Soul Recovery skills, or switch to another Character Slot!'
          : 'الشخصية مجمدة عن القتال والاستكشاف حتى تعود الروح إلى 100%. استخدم إكسيرات الروح، مهارات التعافي، أو انتقل لشخصية أخرى!',
        actionLabel: isEn ? 'Inspect Freeze & Recovery' : 'تفاصيل التجمد وفكه',
        onAction: onOpenSoulFreezeModal,
      });
    }

    if (profile.lastSparkWarning) {
      list.push({
        id: 'alert_last_spark',
        accent: '#EF4444',
        icon: <AlertTriangle className="w-4 h-4 text-[#F87171]" />,
        title: isEn
          ? 'LAST SPARK WARNING — All Attributes at Minimum Floor (1)'
          : 'تحذير الشرارة الأخيرة — جميع سماتك عند الحد الأدنى (1)',
        detail: isEn
          ? 'Dying outside Safe Villages or Trial Dungeons will trigger a TRUE RESET (back to zero). Strengthen your stats or train inside Safe Cities!'
          : 'الموت في البرية المفتوحة أو الساحات الخارجية الآن سيُفعّل «العودة من الصفر»! ارفع سماتك أو استعد قوتك داخل القرى الآمنة.',
        actionLabel: isEn ? 'Check Stats' : 'مراجعة السمات',
        onAction: () => onNavigate('forge'),
      });
    }

    if (profile.unspentStatPoints > 0) {
      list.push({
        id: 'alert_stat_points',
        accent: '#38BDF8',
        icon: <Sparkles className="w-4 h-4 text-[#38BDF8]" />,
        title: isEn
          ? `${profile.unspentStatPoints} Unspent Attribute Point(s)`
          : `لديك ${profile.unspentStatPoints} نقطة سمات جاهزة للتوزيع`,
        detail: isEn
          ? 'Invest points in the Forge to strengthen HP, Mana, Stamina, Attack, and skill unlocks.'
          : 'وزّع نقاطك في مصمم الأفتار لرفع الصحة والمانا والستامينا وفتح المهارات المتقدمة.',
        actionLabel: isEn ? 'Allocate Now' : 'توزيع السمات',
        onAction: () => onNavigate('forge'),
      });
    }

    const claimableQuests = profile.quests.filter((q) => !q.claimed && q.current >= q.target).length;
    const claimableDailies = profile.dailyChallenges.filter((d) => !d.claimed && d.current >= d.target).length;
    const claimableAchievements = ACHIEVEMENT_DEFS.filter(
      (a) =>
        !profile.claimedAchievements.includes(a.id) &&
        getAchievementCurrentValue(profile, a.metric) >= a.target
    ).length;
    const readyNpcJobs = Object.entries(profile.activeNpcJobs).filter(
      ([, st]) => !st.completed && st.progress > 0
    ).length;
    const totalClaimable = claimableQuests + claimableDailies + claimableAchievements;

    if (totalClaimable > 0) {
      list.push({
        id: 'alert_rewards',
        accent: '#E6B85C',
        icon: <Award className="w-4 h-4 text-[#E6B85C]" />,
        title: isEn
          ? `${totalClaimable} Completed Reward(s) Ready to Claim`
          : `${totalClaimable} مكافأة منجزة بانتظار الاستلام`,
        detail: isEn
          ? `${claimableQuests} Quests · ${claimableDailies} Daily Challenges · ${claimableAchievements} Achievements`
          : `${claimableQuests} مهام · ${claimableDailies} تحديات يومية · ${claimableAchievements} إنجازات`,
        actionLabel: isEn ? 'Claim Rewards' : 'استلام المكافآت',
        onAction: () => onNavigate('rewards'),
      });
    }

    const totalChests = (profile.warriorChests || 0) + (profile.mythicChests || 0);
    if (totalChests > 0) {
      list.push({
        id: 'alert_chests',
        accent: '#FDE047',
        icon: <Gift className="w-4 h-4 text-[#FDE047]" />,
        title: isEn
          ? `${totalChests} Sealed Treasure Chest(s) in Vault`
          : `${totalChests} صندوق غنائم جاهز للفتح`,
        detail: isEn
          ? `${profile.warriorChests} Warrior · ${profile.mythicChests} Mythic Chests`
          : `${profile.warriorChests} صندوق محارب · ${profile.mythicChests} صندوق أسطوري`,
        actionLabel: isEn ? 'Open Chests' : 'فتح الصناديق',
        onAction: () => onNavigate('rewards'),
      });
    }

    if (profile.companionUnlocked && companionArch) {
      list.push({
        id: 'alert_companion_active',
        accent: '#34D399',
        icon: <Users className="w-4 h-4 text-[#34D399]" />,
        title: isEn
          ? `Companion Ready: ${companionArch.nameEn}`
          : `مرافقك جاهز: ${companionArch.nameAr}`,
        detail: isEn
          ? `${profile.companionUnlockKind === 'summon' ? 'Ether Spirit (28 Mana summon)' : 'Guild Mercenary (0 Mana)'} · Bond Tier ${profile.companion.bondLevel || 1}/5 · Order: ${getOrderShortLabel(profile.companion.order, true)}`
          : `${profile.companionUnlockKind === 'summon' ? 'كائن مستدعى (28 مانا عند الاستدعاء)' : 'مرتزق نقابة (0 مانا)'} · رابط مستوى ${profile.companion.bondLevel || 1}/5 · أمر: ${getOrderShortLabel(profile.companion.order, false)}`,
        actionLabel: isEn ? 'Manage Squad' : 'إدارة المرافق',
        onAction: () => (onOpenCompanionForge ? onOpenCompanionForge() : onNavigate('forge')),
      });
    } else {
      list.push({
        id: 'alert_companion_locked',
        accent: '#F59E0B',
        icon: <Users className="w-4 h-4 text-[#F59E0B]" />,
        title: isEn
          ? 'Traveling Solo — No Active Companion Pact'
          : 'رحلة منفردة — لا يوجد مرافق متعاقد بعد',
        detail: isEn
          ? 'Hire an NPC Mercenary at the Guild Hall (Gold) or bind an Ether Spirit inside the Arcane Tower (INT/SPR ≥ 4).'
          : 'يمكنك تجنيد مرتزق من النقابة بالذهب أو إبرام ميثاق استدعاء روح أثيرية (يتطلب ذكاء/روح ≥ 4).',
        actionLabel: isEn ? 'Companion Contracts' : 'عقود المرافق',
        onAction: () => (onOpenCompanionForge ? onOpenCompanionForge() : onNavigate('forge')),
      });
    }

    list.push({
      id: 'alert_seals_inn',
      accent: '#C084FC',
      icon: <KeyRound className="w-4 h-4 text-[#C084FC]" />,
      title: isEn
        ? `Dungeon Seals: ${profile.dungeonKeys} · ${profile.restedMatchesLeft > 0 ? `Inn Rested (${profile.restedMatchesLeft})` : 'No Inn Buff'}`
        : `أختام المغارات: ${profile.dungeonKeys} · ${profile.restedMatchesLeft > 0 ? `بركة النُزل نشطة (${profile.restedMatchesLeft})` : 'بدون راحة نُزل'}`,
      detail: isEn
        ? `Dungeon Seals unseal ancient portals found across Etheria. ${readyNpcJobs > 0 ? `${readyNpcJobs} active NPC job(s) in progress.` : 'Rest at any city Inn for +20% Gold & XP.'}`
        : `تُستخدم الأختام لفتح بوابات المغارات داخل إيثيريا. ${readyNpcJobs > 0 ? `لديك ${readyNpcJobs} عقد نقابة قيد التقدم.` : 'استرح في أي نُزل للحصول على +20% ذهب وخبرة.'}`,
      actionLabel: isEn ? 'Supplies & Store' : 'المتجر والمؤن',
      onAction: () => onNavigate('armory'),
    });

    return list;
  }, [profile, isEn, companionArch, soulFreezeStatus.isFrozen, soulFreezeStatus.remainingMs, soulFreezeStatus.recoveryPct, onNavigate, onOpenCompanionForge, onOpenSoulFreezeModal]);

  return (
    <main className="ui-shell-container space-y-[var(--ui-section-gap)]">
      {hubNotice && (
        <div className="px-4 py-3 rounded-xl bg-[#2A1419] border border-[#EF4444]/45 text-xs sm:text-sm font-bold text-[#FCA5A5] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#F87171]" />
            <span>{hubNotice}</span>
          </div>
          {onDismissHubNotice && (
            <button
              type="button"
              onClick={onDismissHubNotice}
              className="text-xs text-[#FCA5A5] hover:text-white px-2 py-0.5 rounded bg-white/5 cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      )}

      {profile.isGuest && (
        <div className="px-4 py-3 rounded-xl bg-[#0D1A2B] border border-[#38BDF8]/40 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserPlus className="w-4 h-4 shrink-0 text-[#38BDF8]" />
            <div className="min-w-0">
              <span className="font-black text-[#E0F2FE]">
                {isEn ? 'Guest Mode Active' : 'وضع الضيف نشط'}
              </span>
              {!isCleanMode && (
                <span className="text-[#94A3B8] ms-2 text-xs">
                  {isEn
                    ? 'Customize your hero or bind a Cloud Account anytime.'
                    : 'خصص بطلك أو اربط حساباً سحابياً لحفظ تقدمك.'}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onCustomizeGuestHero && (
              <button
                type="button"
                onClick={onCustomizeGuestHero}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#050C18] text-xs font-black flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isEn ? 'Customize Hero' : 'تخصيص شخصيتي'}</span>
              </button>
            )}
            {onOpenAccountsModal && (
              <button
                type="button"
                onClick={onOpenAccountsModal}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#10B981]/18 hover:bg-[#10B981]/28 border border-[#34D399]/40 text-[#A7F3D0] text-xs font-black flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{isEn ? 'Account & Cloud' : 'الحساب السحابي'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Hero Command Presence & World Entry */}
      <div className="isekai-panel p-5 rounded-2xl border border-[#38BDF8]/30 grid grid-cols-1 lg:grid-cols-12 landscape-split-12 gap-5 items-stretch">
        <div className="lg:col-span-4 landscape-span-4 relative min-h-[230px] landscape-preview-box rounded-xl overflow-hidden border border-white/10">
          <AvatarPreview3D
            avatar={profile.avatar}
            quality={profile.quality}
            renderEngine={profile.renderEngine}
            weaponLevel={weaponLevel}
            className="w-full h-full"
            caption={`${profile.avatar.name} · ${trTitleLabel(language, profile.avatar.title)}`}
          />
        </div>

        <div className="lg:col-span-8 landscape-span-8 min-w-0 flex flex-col justify-between gap-4">
          <div className="space-y-3 min-w-0">
            <div className="space-y-1 min-w-0">
              <div className="text-xs font-bold text-[#38BDF8]">
                {getRankLabel(profile.rating, language)} · {t(language, 'level')} {profile.level}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white break-words leading-tight">
                {profile.avatar.name}
              </h1>
              <div className="text-xs text-[#94A3B8] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{trEntity(language, weapon.id, weapon.name)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Lv.{weaponLevel}</span>
                <span aria-hidden="true">·</span>
                <span style={{ color: soulDef.glowColor }} className="font-bold">
                  {isEn ? soulDef.nameEn : soulDef.nameAr}
                </span>
                <span aria-hidden="true">·</span>
                <span className={profile.companionUnlocked && profile.companion.enabled ? 'text-[#34D399] font-bold' : 'text-[#94A3B8]'}>
                  {!profile.companionUnlocked
                    ? isEn
                      ? 'Solo Wanderer'
                      : 'رحّال منفرد'
                    : profile.companion.enabled
                    ? `${companionArch ? (isEn ? companionArch.nameEn : companionArch.nameAr) : profile.companion.name} · T${profile.companion.bondLevel || 1}`
                    : t(language, 'companionDisabled')}
                </span>
              </div>
            </div>

            {/* Dedicated Full-Width Wrapped Utility Strip (Zero clipping on any viewport width) */}
            <div className="relative flex flex-wrap items-center gap-2 w-full min-w-0">
              <button
                type="button"
                onClick={onOpenStorage}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#E6B85C]/12 hover:bg-[#E6B85C]/22 border border-[#E6B85C]/35 text-xs font-bold text-[#FDE68A] flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-[#E6B85C] shrink-0" />
                <span>{isEn ? 'Bag' : 'الحقيبة'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenWorldMap}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#38BDF8]/12 hover:bg-[#38BDF8]/22 border border-[#38BDF8]/35 text-xs font-bold text-[#7DD3FC] flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                <span>{isEn ? 'Map' : 'الخريطة'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenCustomizer}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#38BDF8]/14 hover:bg-[#38BDF8]/24 border border-[#38BDF8]/40 text-xs font-black text-[#E0F2FE] flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                <span>{isEn ? 'Customize UI' : 'تخصيص الواجهة'}</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen((v) => !v)}
                  aria-expanded={moreMenuOpen}
                  title={isEn ? 'More Actions' : 'خيارات إضافية'}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    moreMenuOpen
                      ? 'bg-[#38BDF8]/20 border-[#38BDF8]/60 text-white'
                      : 'bg-white/5 hover:bg-white/10 border-white/15 text-[#CBD5E1]'
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4 shrink-0" />
                  <span>{isEn ? 'More' : 'المزيد'}</span>
                </button>

                {moreMenuOpen && (
                  <>
                    <div
                      onClick={() => setMoreMenuOpen(false)}
                      className="fixed inset-0 z-[44]"
                    />
                    <div className="absolute top-full mt-1.5 end-0 sm:start-0 sm:end-auto z-[46] w-56 p-2 rounded-xl bg-[#0A1222]/98 border border-[#38BDF8]/40 shadow-2xl space-y-1">
                      {onToggleCleanHubMode && (
                        <button
                          type="button"
                          onClick={() => {
                            onToggleCleanHubMode();
                            setMoreMenuOpen(false);
                          }}
                          className="w-full px-2.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-[#E0F2FE] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5 text-[#38BDF8]" />
                            <span>{isEn ? 'Clean UI Mode' : 'الواجهة المبسطة'}</span>
                          </span>
                          <span className="text-[10px] font-black text-[#34D399]">
                            {isCleanMode ? (isEn ? 'ON' : 'نشط') : isEn ? 'OFF' : 'كامل'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onOpenStory();
                        }}
                        className="w-full px-2.5 py-2 rounded-lg hover:bg-white/8 text-xs font-bold text-[#CBD5E1] flex items-center gap-2 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#E6B85C]" />
                        <span>{t(language, 'storyPrologue')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onOpenGuide();
                        }}
                        className="w-full px-2.5 py-2 rounded-lg hover:bg-white/8 text-xs font-bold text-[#CBD5E1] flex items-center gap-2 cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>{t(language, 'guideBtn')}</span>
                      </button>
                      {onOpenAccountsModal && (
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            onOpenAccountsModal();
                          }}
                          className="w-full px-2.5 py-2 rounded-lg hover:bg-white/8 text-xs font-bold text-[#A7F3D0] flex items-center gap-2 cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5 text-[#34D399]" />
                          <span>{isEn ? 'Accounts & Dim' : 'الحسابات والبُعد'}</span>
                        </button>
                      )}
                      {onExportSaveJson && (
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            onExportSaveJson();
                          }}
                          className="w-full px-2.5 py-2 rounded-lg hover:bg-white/8 text-xs font-bold text-[#CBD5E1] flex items-center gap-2 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#38BDF8]" />
                          <span>{isEn ? 'Export Save JSON' : 'نسخ احتياطي JSON'}</span>
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Key Telemetry Readout + Uncapped 4-Bar Snapshot */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums text-xs">
            <div className="p-2.5 rounded-xl bg-[#1A0E12]/90 border border-rose-500/30">
              <div className="text-[10px] text-rose-300">{isEn ? 'Blood (HP)' : 'الدم (الصحة)'}</div>
              <div className="text-base font-black font-mono text-white">{fourBars.maxBlood}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#1D160B]/90 border border-amber-500/30">
              <div className="text-[10px] text-amber-300">{isEn ? 'Stamina' : 'التحمل'}</div>
              <div className="text-base font-black font-mono text-white">{fourBars.maxStamina}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0D1A2B]/90 border border-cyan-500/30">
              <div className="text-[10px] text-cyan-300">{isEn ? 'Mana' : 'المانا'}</div>
              <div className="text-base font-black font-mono text-white">{fourBars.maxMana}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#171127]/90 border border-purple-500/35">
              <div className="text-[10px] text-purple-300">{isEn ? 'Soul' : 'الروح'}</div>
              <div className="text-base font-black font-mono text-white">
                {Number(profile.soulEnergy.toFixed(1))}/{fourBars.maxSoul}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] text-[#94A3B8]">{t(language, 'powerRating')}</div>
                <div className="text-xl font-black font-mono text-[#E6B85C] mt-0.5">{heroPower}</div>
              </div>
              {onOpenAffinityModal && (() => {
                const traits =
                  profile.innateElements && profile.innateElements.length > 0
                    ? profile.innateElements
                    : [profile.innateElement];
                return (
                  <button
                    type="button"
                    onClick={onOpenAffinityModal}
                    className="px-2.5 py-1.5 rounded-lg border text-[11px] font-black cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                    style={{
                      borderColor: `${innateEl.color}65`,
                      backgroundColor: `${innateEl.color}18`,
                      color: innateEl.glowColor,
                    }}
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
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[11px] text-[#94A3B8]">
                {isEn ? 'Regions Explored' : 'أقاليم القارة المكتشفة'}
              </div>
              <div dir="ltr" className="inline-block text-xl font-black font-mono text-[#38BDF8] mt-0.5">
                {profile.discoveredRegions.length}/{OVERWORLD_MAP.regions?.length || 9}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[11px] text-[#94A3B8]">
                {isEn ? 'Mental & Seals' : 'الذهنية والأختام'}
              </div>
              <div className="text-sm font-black font-mono text-white mt-1 flex items-center gap-2">
                <span className="text-[#38BDF8]">
                  {profile.unlockedMentalSkills.length}/24 {isEn ? 'Mind' : 'ذهنية'}
                </span>
                <span className="text-white/25">·</span>
                <span className="text-[#C084FC]">
                  {profile.dungeonKeys} {isEn ? 'Seals' : 'ختم'}
                </span>
                <span className="text-white/25">·</span>
                <span className="text-[#34D399]">
                  {onlinePlayers}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Open World Entry + Specialized Mental/Node Tools (Avoids TopNav duplication) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
              {onOpenMentalForge && (
                <button
                  type="button"
                  onClick={onOpenMentalForge}
                  className="min-h-[38px] px-3.5 py-2 rounded-xl bg-cyan-500/12 hover:bg-cyan-500/22 border border-cyan-400/35 text-xs font-bold text-cyan-200 flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Brain className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span>{isEn ? 'Mental Tree (24)' : 'المنظومة الذهنية'}</span>
                </button>
              )}
              {onOpenBlueprintEditor && (
                <button
                  type="button"
                  onClick={() => onOpenBlueprintEditor()}
                  className="min-h-[38px] px-3.5 py-2 rounded-xl bg-purple-500/14 hover:bg-purple-500/24 border border-purple-400/40 text-xs font-black text-purple-200 flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Workflow className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                  <span>{isEn ? 'Node Workbench' : 'محرر العقد'}</span>
                </button>
              )}
              {onToggleCleanHubMode && (
                <button
                  type="button"
                  onClick={onToggleCleanHubMode}
                  className={`min-h-[38px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    isCleanMode
                      ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
                      : 'bg-white/5 border-white/10 text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>{isCleanMode ? (isEn ? 'Clean UI: ON' : 'واجهة محسّنة') : isEn ? 'Full UI' : 'واجهة كاملة'}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onEnterOpenWorld}
              className="system-btn-primary w-full sm:w-auto min-h-[44px] px-5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 text-center leading-tight whitespace-nowrap cursor-pointer shadow-lg"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>{t(language, 'enterOverworld')}</span>
            </button>
          </div>

          {!isCleanMode && (
            <p className="text-[11px] text-[#94A3B8] leading-relaxed border-t border-white/10 pt-2.5">
              {isEn
                ? 'All combat arenas, sealed dungeons, Guild Halls, Inns, and secret bosses are entered physically from inside Etheria Continent.'
                : 'الدخول إلى الحلبات والمغارات المختومة والمباني الآمنة يتم حصرياً من خلال استكشاف البوابات الفعلية داخل قارة إيثيريا المفتوحة.'}
            </p>
          )}
        </div>
      </div>

      {/* Central Notifications & Advisories Board ("مركز الإشعارات والتنبيهات") */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm sm:text-base font-black text-white">
            <Bell className="w-4 h-4 text-[#E6B85C]" />
            <h2>
              {isEn ? 'Adventure Notifications & Advisories' : 'مركز الإشعارات والتنبيهات'}
            </h2>
          </div>
          <span className="text-xs font-mono text-[#94A3B8] tabular-nums">
            {alerts.length} {isEn ? 'active notices' : 'تنبيهات نشطة'}
          </span>
        </div>

        <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#0A101D]/90 overflow-hidden">
          {alerts.map((al) => (
            <div
              key={al.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.025] transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-lg bg-white/5 border flex items-center justify-center shrink-0 mt-0.5"
                  style={{ borderColor: `${al.accent}55`, backgroundColor: `${al.accent}14` }}
                >
                  {al.icon}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs sm:text-sm font-black text-white break-words">
                    {al.title}
                  </div>
                  {!isCleanMode && (
                    <p className="text-[11px] sm:text-xs text-[#94A3B8] leading-relaxed">
                      {al.detail}
                    </p>
                  )}
                </div>
              </div>
              {al.actionLabel && al.onAction && (
                <button
                  type="button"
                  onClick={al.onAction}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/15 text-xs font-bold text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                >
                  {al.actionLabel}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Continental Field Bulletins (Pure World Advisories) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm sm:text-base font-black text-white">
            <Calendar className="w-4 h-4 text-[#38BDF8]" />
            <h2>{isEn ? 'Etheria Continental Bulletins' : 'نشرات العالم والطقس الأثيري'}</h2>
          </div>
          <button
            type="button"
            onClick={onEnterOpenWorld}
            className="text-xs font-bold text-[#38BDF8] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>{isEn ? 'Investigate in Etheria' : 'استكشف الظواهر في إيثيريا'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ACTIVE_GAME_EVENTS.map((ev) => (
            <div
              key={ev.id}
              className="isekai-card p-3.5 rounded-xl border border-white/10 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                <span style={{ color: ev.accentColor }}>
                  {trEventDuration(language, ev.id, ev.durationLabel)}
                </span>
                <span className="font-mono text-[#FDE047] tabular-nums">
                  +{ev.bonusGoldPct}%G · +{ev.bonusXpPct}%XP
                </span>
              </div>
              <div className="text-sm font-black text-white">
                {trEntity(language, ev.id, ev.title)}
              </div>
              {!isCleanMode && (
                <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Active anomaly reported across the continent. Venture into Etheria Open World to seek out combat gates and rifts.'
                    : 'ظاهرة طاقة نشطة عبر قارة إيثيريا — انطلق في العالم المفتوح للبحث عن الشقوق والبوابات المتأثرة.'}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* World Progress, Dimension Realm & Real-Time Etheria Clock Footer Strip */}
      <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-3 text-xs text-[#94A3B8] tabular-nums">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setCalendarGuideOpen((v) => !v)}
              aria-expanded={calendarGuideOpen}
              title={isEn ? `${ETHERIA_ERA_NAME_EN} — Click to view 1,461-day calendar` : `${ETHERIA_ERA_NAME_AR} — انقر لتوضيح التقويم ذي الـ 1461 يوماً`}
              className={`inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg border font-mono cursor-pointer transition-colors ${
                calendarGuideOpen
                  ? 'bg-[#211A0C] border-[#E6B85C] text-[#FEF3C7]'
                  : 'bg-[#0C1628] hover:bg-[#13223D] border-[#E6B85C]/30 text-[#FDE68A]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-[#E6B85C] shrink-0" />
              <span>{formatEtheriaHourHHMM(clockSnap.worldTimeHour)}</span>
              <span className="text-[#94A3B8]">·</span>
              <span className="font-sans font-bold">
                {getMedievalWatchName(clockSnap.worldTimeHour, isEn)}
              </span>
              <span className="text-[#64748B]">·</span>
              <span className="font-sans text-[#E2E8F0]">
                {isEn ? clockSnap.calendar.formattedDateEn : clockSnap.calendar.formattedDateAr}
              </span>
              <span className="font-sans text-[10px] text-[#38BDF8] font-bold">
                ({isEn ? `Day ${clockSnap.calendar.dayOfMonth}/${clockSnap.calendar.monthDaysTotal}` : `يوم ${clockSnap.calendar.dayOfMonth}/${clockSnap.calendar.monthDaysTotal}`} · {isEn ? 'Details' : 'توضيح'})
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenAccountsModal}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0C1A2E] hover:bg-[#132642] border border-[#38BDF8]/35 text-[#7DD3FC] font-mono cursor-pointer transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{isEn ? 'Dim:' : 'البُعد:'}</span>
              <strong dir="ltr">{sanitizeDimensionCode(profile.dimensionCode)}</strong>
              {serverAccount && (
                <>
                  <span className="text-[#64748B]">·</span>
                  <span className="text-emerald-300">@{serverAccount.username}</span>
                </>
              )}
            </button>
            <span>
              {isEn ? 'Etheria Open World Progress:' : 'تقدم استكشاف إيثيريا:'}{' '}
              <strong className="text-white font-mono">
                {profile.discoveredRegions.length}/{OVERWORLD_MAP.regions?.length || 9}
              </strong>{' '}
              {isEn ? 'Regions' : 'أقاليم'} ·{' '}
              <strong className="text-[#34D399] font-mono">
                {profile.exploredChunks.length}
              </strong>{' '}
              {isEn ? 'Chunks' : 'قطاع'} ·{' '}
              <strong className="text-[#38BDF8] font-mono">
                {profile.defeatedSecretBossIds.length}/4
              </strong>{' '}
              {isEn ? 'Secret Bosses' : 'زعماء سريون'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('rewards')}
            className="text-[#38BDF8] hover:underline font-bold cursor-pointer"
          >
            {t(language, 'navRewards')} {isEn ? '→' : '←'}
          </button>
        </div>

        {calendarGuideOpen && (
          <div className="pt-3 border-t border-white/10 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-[#FDE68A]">
                {isEn
                  ? `${ETHERIA_ERA_NAME_EN} (Started 1270 AD) · Year ${clockSnap.calendar.year} · ${ETHERIA_DAYS_PER_YEAR} Days/Yr`
                  : `${ETHERIA_ERA_NAME_AR} (بدأ التقويم مطلع 1270م) · السنة ${clockSnap.calendar.year} · ${ETHERIA_DAYS_PER_YEAR} يوماً في السنة`}
              </div>
              <span className="text-[11px] text-[#94A3B8]">
                {isEn
                  ? '4 Etheria days = 1 Real day (6h per full day/night cycle). Months span 65 to 160 days across 12 seasons.'
                  : 'كل يوم حقيقي = 4 أيام في إيثيريا (كل 6 ساعات = يوم وليلة كاملان)، وتتراوح الشهور الـ 12 بين 65 و160 يوماً.'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
              {ETHERIA_CALENDAR_MONTHS.map((m) => {
                const active = m.index === clockSnap.calendar.monthIndex;
                return (
                  <div
                    key={m.index}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] ${
                      active
                        ? 'bg-[#211A0C] border-[#E6B85C]/65 text-[#FDE68A]'
                        : 'bg-white/[0.03] border-white/10 text-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-bold">
                      <span className="truncate">{m.index}. {isEn ? m.nameEn : m.nameAr}</span>
                      <span className="font-mono text-[#38BDF8] shrink-0">{m.days}{isEn ? 'd' : 'ي'}</span>
                    </div>
                    <div className="text-[10px] text-[#94A3B8] truncate">{isEn ? m.seasonEn : m.seasonAr}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
