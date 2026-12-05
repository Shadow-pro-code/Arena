import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppDestination,
  ArenaId,
  ArenaModifierId,
  AvatarConfig,
  ChatMessage,
  DungeonId,
  GameMode,
  MatchResult,
  PowerId,
  RivalChampion,
  ServerAccountSummary,
  StarterBlessing,
} from './types/game';
import { RIVAL_CHAMPIONS, computeFighterDerivedStats, computePowerRating } from './data/gameCatalog';
import { usePlayerProgress } from './hooks/usePlayerProgress';
import { useMultiplayerSocket } from './hooks/useMultiplayerSocket';
import { useAdaptiveUI } from './hooks/useAdaptiveUI';
import {
  fetchServerClock,
  getAuthToken,
  loadCloudProfileFromServer,
  loginServerAccount,
  logoutServerAccount,
  registerServerAccount,
  sanitizeDimensionCode,
  syncCloudProfileToServer,
  updateServerDimensionCode,
} from './lib/authClient';
import {
  getCurrentCloudUser,
  isSupabaseConfigured,
  loadCloudGameSave,
  onCloudAuthChange,
  saveCloudGameSave,
  signInCloudAnonymously,
  signInCloudWithPassword,
  signOutCloud,
  signUpCloudWithPassword,
} from './lib/supabaseClient';
import { TopNav } from './components/TopNav';
import { BattleHub } from './components/BattleHub';
import { AvatarForge, type ForgeTab } from './components/AvatarForge';
import { ArmoryView } from './components/ArmoryView';
import { RewardsView } from './components/RewardsView';
import { PvpCompetitionView } from './components/PvpCompetitionView';
import { ArenaCombatView } from './components/ArenaCombatView';
import { StoryPrologueModal } from './components/StoryPrologueModal';
import { HeroCreationModal } from './components/HeroCreationModal';
import { StorageAndBagModal } from './components/StorageAndBagModal';
import { WorldMapModal } from './components/WorldMapModal';
import { HudCustomizerModal } from './components/HudCustomizerModal';
import { QuickGuideModal } from './components/QuickGuideModal';
import { AffinityRollModal } from './components/AffinityRollModal';
import { SkillBlueprintEditorModal } from './components/SkillBlueprintEditorModal';
import { CharacterAccountsModal } from './components/CharacterAccountsModal';
import { SoulFreezeModal } from './components/SoulFreezeModal';
import { WelcomeGatewayModal } from './components/WelcomeGatewayModal';
import { SOUL_FREEZE_BASE_MS, evaluateSoulFreezeStatus } from './data/soulCatalog';
import { DEFAULT_DISPLAY_SETTINGS, DEFAULT_HUD_CONFIG, DEFAULT_KEY_BINDINGS, formatKeyCodeLabel } from './data/controlDefaults';
import { APP_VERSION } from './data/appMeta';

export function App() {
  const {
    profile,
    replaceProfileFromCloud,
    importProfileJson,
    enterAsGuest,
    completeHeroCreation,
    completeIntro,
    updateAvatar,
    allocateStat,
    respecStats,
    unlockOrEquipWeapon,
    upgradeWeapon,
    unlockOrEquipPower,
    swapCombatSkillSlot,
    setActiveSkillDeck,
    toggleActiveSkillDeck,
    selectCombatDeck,
    createCombatDeck,
    renameCombatDeck,
    deleteCombatDeck,
    setCombatDeckStance,
    unlockOrEquipRune,
    unlockNextSkillSlot,
    upgradePower,
    unlockNetworkNode,
    respecNetworkNodes,
    fusePowers,
    renameCustomSkill,
    registerCombatForgedSkill,
    unlockOrEquipGear,
    upgradeGear,
    unequipGearSlot,
    craftRecipe,
    saveLoadoutSlot,
    applyLoadoutSlot,
    claimCodexRegion,
    buyConsumable,
    consumeBattleItem,
    acceptNpcJob,
    recordResourceGathered,
    completeNpcJob,
    sellSingleResource,
    sellAllResourcesForMarks,
    exchangeGuildMarks,
    recordMatchResult,
    claimQuest,
    claimMapChallenge,
    recordRegionDiscovery,
    recordWorldChestOpened,
    recordChunkExplored,
    recordCritLanded,
    recordFusionCast,
    recordSecretBossDefeated,
    recordWorldEventCompleted,
    claimDailyChallenge,
    claimAchievement,
    equipTitle,
    openChest,
    buyChest,
    setSystemTheme,
    setLanguage,
    setQuality,
    setRenderEngine,
    setDisplaySettings,
    resetDisplaySettings,
    updateCompanion,
    unlockCompanion,
    selectCompanionArchetype,
    upgradeCompanionBond,
    setCompanionOrder,
    buyOrEquipPhysicalBag,
    upgradeSpatialStorage,
    transferStorageItem,
    toggleCartographySkill,
    addMapPin,
    updateMapPin,
    deleteMapPin,
    claimTempleBlessing,
    buyDungeonSeal,
    restAtInn,
    canEnterDungeon,
    consumeDungeonKeyForEntry,
    setSelectedDungeon,
    setDungeonDifficulty,
    setCameraView,
    setSoundEnabled,
    setDeviceMode,
    setLandscapeLocked,
    setFavoriteArena,
    setKeyBindings,
    resetKeyBindings,
    setHudConfig,
    resetHudConfig,
    rollAffinity,
    performInnateAffinityRitual,
    unlockOrUpgradeMentalSkill,
    toggleManaBreathing,
    toggleEyeOfTruth,
    setAuraMasteryElement,
    upgradeMartialBodyPart,
    saveCustomMartialCombo,
    equipMartialComboSlot,
    syncSoulEnergy,
    triggerSoulFreezeNow,
    useSoulRecoveryConsumable,
    applyDeathPenalty,
    accountSlots,
    activeAccountId,
    maxCharacterSlots,
    switchCharacterAccount,
    createNewCharacterAccount,
    deleteCharacterAccount,
    resetCurrentAccountToScratch,
    buyGuildMarks,
    buyBlueprintScroll,
    compileAndSaveBlueprint,
    dismantleSkill,
    payGatekeeperToll,
    setDimensionCode,
    infuseWeaponMaterial,
    fuseWeapons,
    replicateRawMaterial,
    toggleWeaponSheathe,
    banCityForCrime,
    pardonCityBan,
    syncServerDateKey,
    recordMetNpc,
  } = usePlayerProgress();

  const mp = useMultiplayerSocket();

  const [destination, setDestination] = useState<AppDestination>('hub');
  const [forgeInitialTab, setForgeInitialTab] = useState<ForgeTab | undefined>(undefined);
  const [selectedArena, setSelectedArena] = useState<ArenaId>(profile.favoriteArena);
  const [selectedMode, setSelectedMode] = useState<GameMode>('world_explore');
  const [endlessMode, setEndlessMode] = useState(false);
  const [activeArenaModifiers, setActiveArenaModifiers] = useState<ArenaModifierId[]>([]);
  const [savedWorldPos, setSavedWorldPos] = useState<{ x: number; z: number } | null>(null);
  const [combatFromWorld, setCombatFromWorld] = useState(false);
  const [activeRival, setActiveRival] = useState<RivalChampion>(RIVAL_CHAMPIONS[0]);
  const [localP2Avatar, setLocalP2Avatar] = useState<AvatarConfig>(RIVAL_CHAMPIONS[1].avatar);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [showHubCustomizer, setShowHubCustomizer] = useState(false);
  const [showQuickGuide, setShowQuickGuide] = useState(false);
  const [showStorageModal, setShowStorageModal] = useState(false);
  const [showWorldMapModal, setShowWorldMapModal] = useState(false);
  const [showAffinityModal, setShowAffinityModal] = useState(false);
  const [showAccountsModal, setShowAccountsModal] = useState(false);
  const [showSoulFreezeModal, setShowSoulFreezeModal] = useState(false);
  const [showHeroCreator, setShowHeroCreator] = useState(false);
  const [blueprintEditorState, setBlueprintEditorState] = useState<{
    open: boolean;
    powerId?: PowerId;
    initialTab?: 'skills' | 'stances';
    stanceComboId?: string;
    stanceSlot?: 0 | 1 | 2;
  }>({ open: false });
  const [hubNotice, setHubNotice] = useState<string | null>(null);

  const language = profile.language || 'ar';
  const isEn = language === 'en';
  const powerRating = computePowerRating(profile);
  const appAdaptive = useAdaptiveUI({
    deviceMode: profile.deviceMode,
    landscapeLocked: profile.landscapeLocked,
    hudConfig: profile.hudConfig,
  });
  const isAppCompactLandscape = appAdaptive.isShortLandscape || appAdaptive.useCssLandscapeRotation;

  // Supabase Cloud Save state
  const cloudConfigured = isSupabaseConfigured();
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [cloudIsAnon, setCloudIsAnon] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudLastSavedAt, setCloudLastSavedAt] = useState<string | null>(null);
  const [cloudStatusMsg, setCloudStatusMsg] = useState<string | null>(null);
  const [cloudStatusKind, setCloudStatusKind] = useState<'ok' | 'error' | 'info'>('info');
  const [serverAccount, setServerAccount] = useState<ServerAccountSummary | null>(null);
  const [serverAuthBusy, setServerAuthBusy] = useState(false);
  const [serverAuthNotice, setServerAuthNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const initialCloudLoadRef = useRef(false);
  const profileLatestRef = useRef(profile);
  profileLatestRef.current = profile;
  const mainShellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (destination === 'combat') return;
    mainShellRef.current?.scrollTo({ top: 0 });
  }, [destination]);

  useEffect(() => {
    if (destination === 'combat') return;
    const anyModalOpen =
      !profile.hasCreatedHero ||
      showHeroCreator ||
      (profile.hasCreatedHero && (!profile.hasSeenIntro || showStoryModal)) ||
      showHubCustomizer ||
      showQuickGuide ||
      showStorageModal ||
      showWorldMapModal ||
      showAffinityModal ||
      showAccountsModal ||
      showSoulFreezeModal ||
      blueprintEditorState.open;
    if (anyModalOpen) return;

    const handleMenuKeyScroll = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const el = mainShellRef.current;
      if (!el) return;
      const step = Math.max(96, Math.round(el.clientHeight * 0.16));
      const pageStep = Math.max(240, Math.round(el.clientHeight * 0.8));
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        el.scrollBy({ top: step, behavior: 'smooth' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        el.scrollBy({ top: -step, behavior: 'smooth' });
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        el.scrollBy({ top: pageStep, behavior: 'smooth' });
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        el.scrollBy({ top: -pageStep, behavior: 'smooth' });
      } else if (e.key === 'Home') {
        e.preventDefault();
        el.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (e.key === 'End') {
        e.preventDefault();
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      }
    };

    window.addEventListener('keydown', handleMenuKeyScroll);
    return () => window.removeEventListener('keydown', handleMenuKeyScroll);
  }, [
    destination,
    profile.hasCreatedHero,
    profile.hasSeenIntro,
    showStoryModal,
    showHubCustomizer,
    showQuickGuide,
    showStorageModal,
    showWorldMapModal,
    showAffinityModal,
    showAccountsModal,
    showSoulFreezeModal,
    blueprintEditorState.open,
    profile.hasRolledAffinity,
  ]);

  useEffect(() => {
    let active = true;
    fetchServerClock(mp.customServerUrl).then((res) => {
      if (active && res.serverDateKey) {
        syncServerDateKey(res.serverDateKey);
      }
    });
    return () => {
      active = false;
    };
  }, [mp.customServerUrl, syncServerDateKey]);

  const {
    importCloudChatHistory,
    getAllChatHistory,
    fetchLeaderboard: fetchMpLeaderboard,
  } = mp;

  const handleCloudLoad = useCallback(async () => {
    setCloudBusy(true);
    const res = await loadCloudGameSave();
    setCloudBusy(false);
    if (res.error) {
      setCloudStatusKind('error');
      setCloudStatusMsg(res.error);
      return;
    }
    if (!res.save) {
      setCloudStatusKind('info');
      setCloudStatusMsg(
        isEn
          ? 'No previous cloud save found yet — your next save will initialize this account.'
          : 'لا يوجد حفظ سحابي سابق لهذا الحساب بعد — سيتم إنشاؤه عند أول حفظ.'
      );
      return;
    }
    if (res.save.profileData && Object.keys(res.save.profileData).length > 0) {
      replaceProfileFromCloud(res.save.profileData);
    }
    if (res.save.chatHistory.length > 0) {
      importCloudChatHistory(res.save.chatHistory);
    }
    setCloudLastSavedAt(res.save.updatedAt);
    setCloudStatusKind('ok');
    setCloudStatusMsg(
      isEn
        ? 'Loaded cloud hero progress & chat history!'
        : 'تم تحميل تقدم البطل وسجل المحادثات من السحابة بنجاح!'
    );
  }, [isEn, importCloudChatHistory, replaceProfileFromCloud]);

  const handleCloudSave = useCallback(async () => {
    setCloudBusy(true);
    const res = await saveCloudGameSave(profileLatestRef.current, getAllChatHistory());
    setCloudBusy(false);
    if (!res.ok) {
      setCloudStatusKind('error');
      setCloudStatusMsg(res.error || (isEn ? 'Cloud save failed.' : 'تعذر الحفظ السحابي.'));
      return;
    }
    if (res.updatedAt) setCloudLastSavedAt(res.updatedAt);
    setCloudStatusKind('ok');
    setCloudStatusMsg(
      isEn
        ? 'Progress & full chat log saved to cloud!'
        : 'تم حفظ التقدم وسجل المحادثات الكامل في السحابة!'
    );
  }, [isEn, getAllChatHistory]);

  useEffect(() => {
    if (!cloudConfigured) return;
    let active = true;
    getCurrentCloudUser().then((user) => {
      if (!active || !user) return;
      setCloudUserEmail(user.email ?? null);
      setCloudIsAnon(Boolean(user.is_anonymous));
      if (!initialCloudLoadRef.current) {
        initialCloudLoadRef.current = true;
        void handleCloudLoad();
      }
    });
    const unsub = onCloudAuthChange((user) => {
      setCloudUserEmail(user?.email ?? null);
      setCloudIsAnon(Boolean(user?.is_anonymous));
      if (user) {
        void fetchMpLeaderboard();
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, [cloudConfigured, handleCloudLoad, fetchMpLeaderboard]);

  const handleCloudSignIn = async (email: string, password: string) => {
    setCloudBusy(true);
    const res = await signInCloudWithPassword(email, password);
    setCloudBusy(false);
    if (res.error) {
      setCloudStatusKind('error');
      setCloudStatusMsg(res.error);
      return;
    }
    setCloudUserEmail(res.user?.email ?? email);
    setCloudIsAnon(false);
    await handleCloudLoad();
  };

  const handleCloudSignUp = async (email: string, password: string) => {
    setCloudBusy(true);
    const res = await signUpCloudWithPassword(email, password);
    setCloudBusy(false);
    if (res.error) {
      setCloudStatusKind('error');
      setCloudStatusMsg(res.error);
      return;
    }
    if (res.needsConfirm) {
      setCloudStatusKind('info');
      setCloudStatusMsg(
        isEn
          ? 'Account created! Confirm your email link, then sign in.'
          : 'تم إنشاء الحساب! فعّل رابط التأكيد في بريدك ثم سجّل الدخول.'
      );
      return;
    }
    setCloudUserEmail(res.user?.email ?? email);
    setCloudIsAnon(false);
    await handleCloudSave();
  };

  const handleCloudAnon = async () => {
    setCloudBusy(true);
    const res = await signInCloudAnonymously();
    setCloudBusy(false);
    if (res.error) {
      setCloudStatusKind('error');
      setCloudStatusMsg(res.error);
      return;
    }
    setCloudIsAnon(true);
    setCloudStatusKind('ok');
    setCloudStatusMsg(
      isEn ? 'Guest cloud session linked!' : 'تم ربط جلسة ضيف سحابية بنجاح!'
    );
  };

  const handleCloudSignOut = async () => {
    setCloudBusy(true);
    await signOutCloud();
    setCloudBusy(false);
    setCloudUserEmail(null);
    setCloudIsAnon(false);
    setCloudLastSavedAt(null);
    setCloudStatusKind('info');
    setCloudStatusMsg(isEn ? 'Signed out from cloud.' : 'تم تسجيل الخروج من السحابة.');
  };

  const handleExportSaveJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: profileLatestRef.current,
      chatHistory: mp.getAllChatHistory(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `maydan-save-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportSaveJson = (rawText: string) => {
    const res = importProfileJson(rawText);
    if (res.ok) {
      try {
        const parsed = JSON.parse(rawText) as { chatHistory?: ChatMessage[] };
        if (Array.isArray(parsed.chatHistory)) {
          mp.importCloudChatHistory(parsed.chatHistory);
        }
      } catch {
        // ignore chat import error if profile succeeded
      }
    }
    return res;
  };

  const handleServerRegister = async (params: {
    username: string;
    email?: string;
    password: string;
    dimensionCode?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    setServerAuthBusy(true);
    setServerAuthNotice(null);
    const dim = sanitizeDimensionCode(params.dimensionCode || profileLatestRef.current.dimensionCode);
    const res = await registerServerAccount({
      username: params.username,
      email: params.email,
      password: params.password,
      dimensionCode: dim,
      profile: { ...profileLatestRef.current, isGuest: false, dimensionCode: dim },
      customServerUrl: mp.customServerUrl,
    });
    setServerAuthBusy(false);
    if (!res.ok || !res.account) {
      const errMsg = res.error || (isEn ? 'Registration failed.' : 'تعذر إنشاء الحساب.');
      setServerAuthNotice({ ok: false, text: errMsg });
      return { ok: false, error: errMsg };
    }
    setServerAccount(res.account);
    setDimensionCode(res.account.dimensionCode);
    if (res.profile && Object.keys(res.profile).length > 0) {
      replaceProfileFromCloud({ ...res.profile, isGuest: false, dimensionCode: res.account.dimensionCode });
    } else if (!profileLatestRef.current.hasCreatedHero) {
      enterAsGuest();
    }
    const okMsg = isEn
      ? `Account @${res.account.username} linked · Dimension ${res.account.dimensionCode}`
      : `تم إنشاء وربط حساب @${res.account.username} · البُعد: ${res.account.dimensionCode}`;
    setServerAuthNotice({ ok: true, text: okMsg });
    void mp.fetchLeaderboard();
    return { ok: true };
  };

  const handleServerLogin = async (params: {
    identifier: string;
    password: string;
    dimensionCode?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    setServerAuthBusy(true);
    setServerAuthNotice(null);
    const dimOverride = params.dimensionCode?.trim() ? sanitizeDimensionCode(params.dimensionCode) : undefined;
    const res = await loginServerAccount({
      identifier: params.identifier,
      password: params.password,
      dimensionCode: dimOverride,
      customServerUrl: mp.customServerUrl,
    });
    setServerAuthBusy(false);
    if (!res.ok || !res.account) {
      const errMsg = res.error || (isEn ? 'Invalid credentials.' : 'بيانات الدخول غير صحيحة.');
      setServerAuthNotice({ ok: false, text: errMsg });
      return { ok: false, error: errMsg };
    }
    setServerAccount(res.account);
    setDimensionCode(res.account.dimensionCode);
    if (res.profile && Object.keys(res.profile).length > 0) {
      replaceProfileFromCloud({ ...res.profile, isGuest: false, dimensionCode: res.account.dimensionCode });
    } else if (!profileLatestRef.current.hasCreatedHero) {
      enterAsGuest();
    }
    const okMsg = isEn
      ? `Welcome back @${res.account.username} · Dimension ${res.account.dimensionCode}`
      : `مرحباً بعودتك @${res.account.username} · البُعد: ${res.account.dimensionCode}`;
    setServerAuthNotice({ ok: true, text: okMsg });
    void mp.fetchLeaderboard();
    return { ok: true };
  };

  const handleServerCloudSync = useCallback(async () => {
    setServerAuthBusy(true);
    const res = await syncCloudProfileToServer(
      profileLatestRef.current,
      profileLatestRef.current.dimensionCode,
      mp.customServerUrl
    );
    setServerAuthBusy(false);
    if (!res.ok) {
      setServerAuthNotice({ ok: false, text: res.error || (isEn ? 'Sync failed.' : 'فشلت المزامنة.') });
      return;
    }
    if (res.account) setServerAccount(res.account);
    setServerAuthNotice({
      ok: true,
      text: isEn ? 'Cloud hero profile saved securely!' : 'تم حفظ ملف البطل سحابياً بنجاح!',
    });
  }, [isEn, mp.customServerUrl]);

  const handleServerCloudLoad = useCallback(async () => {
    setServerAuthBusy(true);
    const res = await loadCloudProfileFromServer(mp.customServerUrl);
    setServerAuthBusy(false);
    if (!res.ok) {
      setServerAuthNotice({ ok: false, text: res.error || (isEn ? 'Load failed.' : 'فشل التحميل.') });
      return;
    }
    if (res.account) setServerAccount(res.account);
    if (res.profile && Object.keys(res.profile).length > 0) {
      replaceProfileFromCloud({
        ...res.profile,
        dimensionCode: res.account?.dimensionCode || profileLatestRef.current.dimensionCode,
      });
    }
    setServerAuthNotice({
      ok: true,
      text: isEn ? 'Cloud save restored!' : 'تم استرجاع النسخة السحابية بنجاح!',
    });
  }, [isEn, mp.customServerUrl, replaceProfileFromCloud]);

  const handleServerLogout = async () => {
    setServerAuthBusy(true);
    await logoutServerAccount(mp.customServerUrl);
    setServerAuthBusy(false);
    setServerAccount(null);
    setServerAuthNotice({
      ok: true,
      text: isEn ? 'Signed out of server account.' : 'تم تسجيل الخروج من الحساب.',
    });
  };

  const handleChangeDimensionCode = async (rawCode: string): Promise<{ ok: boolean; code: string; message: string }> => {
    const clean = sanitizeDimensionCode(rawCode);
    setDimensionCode(clean);
    if (getAuthToken()) {
      const res = await updateServerDimensionCode(clean, mp.customServerUrl);
      if (res.account) setServerAccount(res.account);
    }
    if (destination === 'combat' && selectedMode === 'world_explore') {
      mp.joinDimension({
        code: clean,
        avatar: profileLatestRef.current.avatar,
        weaponLevel: profileLatestRef.current.weaponLevels[profileLatestRef.current.avatar.weaponId] || 1,
        x: savedWorldPos?.x ?? 0,
        y: 0,
        z: savedWorldPos?.z ?? 0,
        yaw: 0,
      });
    }
    return {
      ok: true,
      code: clean,
      message: isEn ? `Dimension tuned to ${clean}` : `تم ضبط بُعد الاستكشاف إلى: ${clean}`,
    };
  };

  const toggleArenaModifier = (id: ArenaModifierId) => {
    setActiveArenaModifiers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Enter combat automatically once an online room is created/joined
  useEffect(() => {
    if (mp.activeRoom && destination !== 'combat') {
      setSelectedArena(mp.activeRoom.arenaId);
      setSelectedMode('pvp_online');
      setDestination('combat');
    }
  }, [mp.activeRoom, destination]);

  const isCurrentlySoulFrozen = useCallback((): boolean => {
    const p = profileLatestRef.current;
    const status = evaluateSoulFreezeStatus({
      soulFreezeUntil: p.soulFreezeUntil,
      soulFrozenAt: p.soulFrozenAt,
      soulFreezeDurationMs: p.soulFreezeDurationMs || SOUL_FREEZE_BASE_MS,
      soulArchetypeId: p.soulArchetypeId,
      unlockedMentalSkills: p.unlockedMentalSkills,
    });
    if (status.isFrozen) {
      setShowSoulFreezeModal(true);
      return true;
    }
    return false;
  }, []);

  const handleEnterOpenWorld = () => {
    if (isCurrentlySoulFrozen()) return;
    setHubNotice(null);
    setCombatFromWorld(false);
    setSavedWorldPos(null);
    setSelectedMode('world_explore');
    setDestination('combat');
  };

  const handleChallengeChampion = (champion: RivalChampion, arenaId: ArenaId) => {
    if (isCurrentlySoulFrozen()) return;
    setActiveRival(champion);
    setSelectedMode('pvp_ranked');
    setSelectedArena(arenaId);
    setDestination('combat');
  };

  const handleStartLocalPvp = (p2Champion: RivalChampion, arenaId: ArenaId) => {
    if (isCurrentlySoulFrozen()) return;
    setLocalP2Avatar(p2Champion.avatar);
    setSelectedMode('pvp_local');
    setSelectedArena(arenaId);
    setDestination('combat');
  };

  const handleCreateOnlineRoom = (roomName: string, arenaId: ArenaId) => {
    if (isCurrentlySoulFrozen()) return;
    const lv = profile.weaponLevels[profile.avatar.weaponId] || 1;
    const derived = computeFighterDerivedStats(
      profile.avatar,
      lv,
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
    );
    mp.createRoom({
      roomName,
      arenaId,
      avatar: profile.avatar,
      maxHp: derived.maxHp,
      weaponLevel: lv,
    });
  };

  const handleJoinOnlineRoom = (codeOrId: string) => {
    if (isCurrentlySoulFrozen()) return;
    const lv = profile.weaponLevels[profile.avatar.weaponId] || 1;
    const derived = computeFighterDerivedStats(
      profile.avatar,
      lv,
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
    );
    mp.joinRoom({
      codeOrId,
      avatar: profile.avatar,
      maxHp: derived.maxHp,
      weaponLevel: lv,
    });
  };

  const handleMatchComplete = (result: MatchResult) => {
    recordMatchResult(result);
    const nextRating = Math.max(800, profile.rating + result.ratingDelta);
    const nextWins = profile.wins + (result.victory ? 1 : 0);
    mp.reportLeaderboard({
      id: mp.playerId || `local_${profile.avatar.name}`,
      name: profile.avatar.name,
      rating: nextRating,
      wins: nextWins,
      weaponId: profile.avatar.weaponId,
      rankTitle: profile.avatar.title,
    });
    if (cloudConfigured && (cloudUserEmail || cloudIsAnon)) {
      window.setTimeout(() => {
        void saveCloudGameSave(profileLatestRef.current, mp.getAllChatHistory()).then((r) => {
          if (r.ok && r.updatedAt) setCloudLastSavedAt(r.updatedAt);
        });
      }, 250);
    }
    if (getAuthToken()) {
      window.setTimeout(() => {
        void syncCloudProfileToServer(
          profileLatestRef.current,
          profileLatestRef.current.dimensionCode,
          mp.customServerUrl
        );
      }, 300);
    }
  };

  const handleExitCombat = () => {
    if (selectedMode === 'pvp_online') {
      if (cloudConfigured && (cloudUserEmail || cloudIsAnon)) {
        void saveCloudGameSave(profileLatestRef.current, mp.getAllChatHistory()).then((r) => {
          if (r.ok && r.updatedAt) setCloudLastSavedAt(r.updatedAt);
        });
      }
      mp.leaveRoom();
    }
    if (selectedMode === 'world_explore') {
      mp.leaveDimension();
    }
    if (getAuthToken()) {
      void syncCloudProfileToServer(
        profileLatestRef.current,
        profileLatestRef.current.dimensionCode,
        mp.customServerUrl
      );
    }
    setCombatFromWorld(false);
    setSavedWorldPos(null);
    setDestination('hub');
  };

  const handleWarpFromWorld = (nextArenaId: ArenaId) => {
    setSelectedArena(nextArenaId);
    setFavoriteArena(nextArenaId);
    setSelectedMode('unified_clash');
  };

  const handleEnterArenaFromGate = (
    targetArenaId: ArenaId,
    targetMode: 'unified_clash' | 'monster_raid',
    worldPos: { x: number; z: number }
  ) => {
    setHubNotice(null);
    setSavedWorldPos({ x: worldPos.x, z: worldPos.z });
    setCombatFromWorld(true);
    setSelectedArena(targetArenaId);
    setFavoriteArena(targetArenaId);
    if (!profile.arenaEndlessUnlocked[targetArenaId]) {
      setEndlessMode(false);
    }
    setSelectedMode(targetMode);
    setDestination('combat');
  };

  const handleEnterDungeonFromGate = (
    dgId: DungeonId,
    worldPos: { x: number; z: number }
  ): { ok: boolean; reason?: string } => {
    const gate = canEnterDungeon(dgId);
    if (!gate.ok) {
      return { ok: false, reason: gate.reason };
    }
    consumeDungeonKeyForEntry(dgId);
    setSavedWorldPos({ x: worldPos.x, z: worldPos.z });
    setCombatFromWorld(true);
    setSelectedDungeon(dgId);
    setSelectedMode('dungeon_raid');
    setDestination('combat');
    return { ok: true };
  };

  const handleReturnToWorld = () => {
    setCombatFromWorld(false);
    setSelectedMode('world_explore');
    setDestination('combat');
  };

  const handleEnterDungeonGate = (dgId: DungeonId): { ok: boolean; reason?: string } => {
    if (isCurrentlySoulFrozen()) {
      return {
        ok: false,
        reason: isEn ? 'Character is in Soul Exhaustion Freeze.' : 'الشخصية مجمدة حالياً لاستعادة الروح.',
      };
    }
    const gate = canEnterDungeon(dgId);
    if (!gate.ok) {
      return { ok: false, reason: gate.reason };
    }
    consumeDungeonKeyForEntry(dgId);
    setSelectedDungeon(dgId);
    setSelectedMode('dungeon_raid');
    setDestination('combat');
    return { ok: true };
  };

  const closeStoryModal = useCallback(() => setShowStoryModal(false), []);
  const closeHubCustomizer = useCallback(() => setShowHubCustomizer(false), []);
  const closeQuickGuide = useCallback(() => setShowQuickGuide(false), []);
  const closeStorageModal = useCallback(() => setShowStorageModal(false), []);
  const closeWorldMapModal = useCallback(() => setShowWorldMapModal(false), []);

  const handleCompleteIntro = (blessing?: StarterBlessing) => {
    completeIntro(blessing);
    setShowStoryModal(false);
  };

  const handleToggleSystemTheme = () => {
    setSystemTheme(profile.systemTheme === 'royal_cyan' ? 'crimson_abyss' : 'royal_cyan');
  };

  const handleToggleLanguage = () => {
    setLanguage(language === 'ar' ? 'en' : 'ar');
  };

  const handleBuySkillInStore = (powerId: PowerId) => {
    const targetSlot = Math.min(
      Math.max(0, profile.unlockedSkillSlots - 1),
      profile.unlockedPowers.length
    ) as 0 | 1 | 2 | 3;
    return unlockOrEquipPower(powerId, targetSlot, 0);
  };

  const handleToggleLandscapeApp = useCallback(
    async (explicitNext?: boolean) => {
      const next = typeof explicitNext === 'boolean' ? explicitNext : !profile.landscapeLocked;
      setLandscapeLocked(next);
      try {
        const shouldUseFullscreen = profile.deviceMode === 'mobile' || window.innerHeight > window.innerWidth;
        if (next && shouldUseFullscreen) {
          if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen().catch(() => undefined);
          }
          const orient = screen.orientation as { lock?: (mode: string) => Promise<void> } | undefined;
          if (orient?.lock) {
            await orient.lock('landscape').catch(() => undefined);
          }
        } else if (!next) {
          const orient = screen.orientation as { unlock?: () => void } | undefined;
          orient?.unlock?.();
          if (document.fullscreenElement && document.exitFullscreen) {
            await document.exitFullscreen().catch(() => undefined);
          }
        }
      } catch {
        // Fallback CSS landscape rotation handles browsers/iframes without screen orientation lock
      }
    },
    [profile.landscapeLocked, profile.deviceMode, setLandscapeLocked]
  );

  return (
    <div
      data-system-theme={profile.systemTheme}
      data-landscape-compact={
        destination !== 'combat' && isAppCompactLandscape ? 'true' : undefined
      }
      dir={isEn ? 'ltr' : 'rtl'}
      style={{
        ...(profile.hudConfig?.uiTextScale && profile.hudConfig.uiTextScale !== 1
          ? ({ fontSize: `${Math.round(profile.hudConfig.uiTextScale * 100)}%` } as React.CSSProperties)
          : {}),
        ...(destination !== 'combat' && appAdaptive.useCssLandscapeRotation
          ? {
              width: `${appAdaptive.effectiveWidth}px`,
              height: `${appAdaptive.effectiveHeight}px`,
              transform: 'rotate(90deg)',
              transformOrigin: 'top left',
              position: 'fixed' as const,
              top: 0,
              left: `${appAdaptive.rawWidth}px`,
            }
          : {}),
      }}
      className={`isekai-rune-bg text-[#F1F5F9] flex flex-col focus:outline-none overflow-hidden ${
        destination !== 'combat'
          ? appAdaptive.useCssLandscapeRotation
            ? 'landscape-phone-root'
            : 'h-[100dvh] landscape-phone-root'
          : 'min-h-[100dvh]'
      }`}
    >
      <div
        ref={mainShellRef}
        tabIndex={destination !== 'combat' ? -1 : undefined}
        className={
          destination !== 'combat'
            ? `flex-1 min-h-0 flex flex-col overflow-y-auto overflow-x-hidden overscroll-y-contain scroll-smooth focus:outline-none ${
                appAdaptive.useCssLandscapeRotation ? '' : 'pb-24 lg:pb-0 safe-pad-bottom'
              }`
            : 'flex-1 min-h-0 flex flex-col overflow-hidden'
        }
      >
      {destination !== 'combat' && (
        <TopNav
          active={destination}
          onNavigate={(dest) => {
            setForgeInitialTab(undefined);
            setDestination(dest);
          }}
          gold={profile.gold}
          gems={profile.gems}
          level={profile.level}
          rating={powerRating}
          theme={profile.systemTheme}
          language={language}
          onToggleTheme={handleToggleSystemTheme}
          onToggleLanguage={handleToggleLanguage}
          onOpenSettings={() => setShowHubCustomizer(true)}
          onOpenGuide={() => setShowQuickGuide(true)}
          onQuickFight={handleEnterOpenWorld}
          heroName={profile.avatar.name}
          serverUsername={serverAccount?.username}
          dimensionCode={profile.dimensionCode}
          onOpenAccounts={() => setShowAccountsModal(true)}
        />
      )}

      {destination === 'hub' && (
        <BattleHub
          profile={profile}
          language={language}
          onlinePlayers={mp.onlinePlayers}
          serverAccount={serverAccount}
          hubNotice={hubNotice}
          onDismissHubNotice={() => setHubNotice(null)}
          onEnterOpenWorld={handleEnterOpenWorld}
          onNavigate={(dest) => {
            setForgeInitialTab(undefined);
            setDestination(dest);
          }}
          onOpenCompanionForge={() => {
            setForgeInitialTab('companion');
            setDestination('forge');
          }}
          onOpenMentalForge={() => {
            setForgeInitialTab('mental');
            setDestination('forge');
          }}
          onOpenAffinityModal={() => setShowAffinityModal(true)}
          onOpenBlueprintEditor={(powerId) =>
            setBlueprintEditorState({ open: true, powerId, initialTab: 'skills' })
          }
          onOpenStory={() => setShowStoryModal(true)}
          onOpenCustomizer={() => setShowHubCustomizer(true)}
          onOpenGuide={() => setShowQuickGuide(true)}
          onOpenStorage={() => setShowStorageModal(true)}
          onOpenWorldMap={() => setShowWorldMapModal(true)}
          onOpenAccountsModal={() => setShowAccountsModal(true)}
          onOpenSoulFreezeModal={() => setShowSoulFreezeModal(true)}
          onCustomizeGuestHero={() => setShowHeroCreator(true)}
          onExportSaveJson={handleExportSaveJson}
          onToggleCleanHubMode={() =>
            setHudConfig((prev) => ({
              ...prev,
              cleanHubMode: !(prev.cleanHubMode !== false),
            }))
          }
          onPardonCityBan={pardonCityBan}
        />
      )}

      {destination === 'forge' && (
        <AvatarForge
          profile={profile}
          language={language}
          initialTab={forgeInitialTab}
          onSaveAvatar={(next) => updateAvatar(next, true)}
          onEquipTitle={equipTitle}
          onAllocateStat={(stat) => allocateStat(stat, 1)}
          onRespecStats={respecStats}
          onUnlockOrEquipPower={unlockOrEquipPower}
          onSetActiveSkillDeck={setActiveSkillDeck}
          onSelectCombatDeck={selectCombatDeck}
          onCreateCombatDeck={createCombatDeck}
          onRenameCombatDeck={renameCombatDeck}
          onDeleteCombatDeck={deleteCombatDeck}
          onSetCombatDeckStance={setCombatDeckStance}
          onUpgradePower={upgradePower}
          onUnlockNetworkNode={unlockNetworkNode}
          onRespecNetworkNodes={respecNetworkNodes}
          onUnlockOrEquipRune={unlockOrEquipRune}
          onFusePowers={fusePowers}
          onRenameCustomSkill={(powerId, newName) => {
            const ok = renameCustomSkill(powerId, newName);
            return {
              ok,
              message: ok
                ? isEn
                  ? 'Skill renamed!'
                  : 'تمت إعادة تسمية المهارة!'
                : isEn
                ? 'Invalid skill name.'
                : 'اسم غير صالح.',
            };
          }}
          onSaveLoadoutSlot={saveLoadoutSlot}
          onApplyLoadoutSlot={applyLoadoutSlot}
          onUpdateCompanion={updateCompanion}
          onUnlockCompanion={unlockCompanion}
          onSelectCompanionArchetype={selectCompanionArchetype}
          onUpgradeCompanionBond={upgradeCompanionBond}
          onSetCompanionOrder={setCompanionOrder}
          onUnlockOrUpgradeMentalSkill={unlockOrUpgradeMentalSkill}
          onToggleManaBreathing={() => toggleManaBreathing()}
          onToggleEyeOfTruth={() => toggleEyeOfTruth()}
          onSetAuraMasteryElement={setAuraMasteryElement}
          onUpgradeMartialBodyPart={upgradeMartialBodyPart}
          onEquipMartialComboSlot={equipMartialComboSlot}
          onOpenNodeComposer={(comboId, targetSlot) =>
            setBlueprintEditorState({
              open: true,
              initialTab: 'stances',
              stanceComboId: comboId,
              stanceSlot: targetSlot,
            })
          }
          onOpenBlueprintEditor={(powerId) =>
            setBlueprintEditorState({ open: true, powerId, initialTab: 'skills' })
          }
          onDismantleSkill={dismantleSkill}
          onOpenAffinityModal={() => setShowAffinityModal(true)}
          onNavigateStore={() => setDestination('armory')}
          onStartCombat={handleEnterOpenWorld}
        />
      )}

      {destination === 'armory' && (
        <ArmoryView
          profile={profile}
          language={language}
          onUnlockOrEquipWeapon={unlockOrEquipWeapon}
          onUpgradeWeapon={upgradeWeapon}
          onInfuseWeaponMaterial={infuseWeaponMaterial}
          onFuseWeapons={fuseWeapons}
          onReplicateRawMaterial={replicateRawMaterial}
          onUnlockOrEquipGear={unlockOrEquipGear}
          onUpgradeGear={upgradeGear}
          onUnequipGearSlot={unequipGearSlot}
          onUnlockSkill={handleBuySkillInStore}
          onUpgradeSkill={upgradePower}
          onUnlockRune={unlockOrEquipRune}
          onUnlockSkillSlot={unlockNextSkillSlot}
          onBuyConsumable={buyConsumable}
          onBuyDungeonSeal={buyDungeonSeal}
          onCraftRecipe={craftRecipe}
          onBuyOrEquipPhysicalBag={buyOrEquipPhysicalBag}
          onUpgradeSpatialStorage={upgradeSpatialStorage}
          onUnlockCompanion={unlockCompanion}
          onSelectCompanionArchetype={selectCompanionArchetype}
          onUpgradeCompanionBond={upgradeCompanionBond}
          onSetCompanionOrder={setCompanionOrder}
          onOpenStorageModal={() => setShowStorageModal(true)}
          onBuyChest={buyChest}
          onOpenChest={openChest}
          onBuyGuildMarks={buyGuildMarks}
          onBuyBlueprintScroll={buyBlueprintScroll}
          onOpenBlueprintEditor={(powerId) => setBlueprintEditorState({ open: true, powerId })}
        />
      )}

      {destination === 'rewards' && (
        <RewardsView
          profile={profile}
          language={language}
          onClaimQuest={claimQuest}
          onClaimChallenge={claimMapChallenge}
          onClaimDaily={claimDailyChallenge}
          onClaimAchievement={claimAchievement}
          onClaimCodexRegion={claimCodexRegion}
          onEquipTitle={equipTitle}
          onOpenChest={openChest}
          onBuyChest={buyChest}
          onAcceptNpcJob={acceptNpcJob}
          onCompleteNpcJob={completeNpcJob}
          onSellSingleResource={sellSingleResource}
          onSellAllResources={sellAllResourcesForMarks}
          onExchangeGuildMarks={exchangeGuildMarks}
          onBuyGuildMarks={buyGuildMarks}
        />
      )}

      {destination === 'pvp' && (
        <PvpCompetitionView
          profile={profile}
          language={language}
          connected={mp.connected}
          connectionMode={mp.connectionMode}
          customServerUrl={mp.customServerUrl}
          onSaveServerUrl={mp.setCustomServerUrl}
          onlinePlayers={mp.onlinePlayers}
          rooms={mp.rooms}
          activeRoom={mp.activeRoom}
          roomError={mp.roomError}
          leaderboard={mp.leaderboard}
          worldMessages={mp.worldMessages}
          roomMessages={mp.roomMessages}
          dimensionMessages={mp.dimensionMessages}
          activeDimension={mp.activeDimension || profile.dimensionCode}
          serverAccount={serverAccount}
          onOpenAccountsModal={() => setShowAccountsModal(true)}
          onChangeDimensionCode={handleChangeDimensionCode}
          onRefreshRooms={mp.refreshRooms}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
          onChallengeChampion={handleChallengeChampion}
          onStartLocalPvp={handleStartLocalPvp}
          onSendChat={mp.sendChatMessage}
          cloudSync={{
            configured: cloudConfigured,
            userEmail: cloudUserEmail,
            isAnonymous: cloudIsAnon,
            busy: cloudBusy,
            lastSavedAt: cloudLastSavedAt,
            statusMessage: cloudStatusMsg,
            statusKind: cloudStatusKind,
            onSignIn: handleCloudSignIn,
            onSignUp: handleCloudSignUp,
            onSignInAnonymous: handleCloudAnon,
            onSignOut: handleCloudSignOut,
            onCloudLoad: handleCloudLoad,
            onCloudSave: handleCloudSave,
            onExportJson: handleExportSaveJson,
            onImportJson: handleImportSaveJson,
          }}
        />
      )}

      {destination === 'combat' && (
        <ArenaCombatView
          profile={profile}
          language={language}
          mode={selectedMode}
          arenaId={selectedArena}
          endlessMode={endlessMode}
          dungeonId={profile.selectedDungeon}
          dungeonDifficulty={profile.dungeonDifficulty}
          activeModifiers={activeArenaModifiers}
          rivalChampion={activeRival}
          localP2Avatar={localP2Avatar}
          onlineRoom={mp.activeRoom}
          onlineSelfId={mp.playerId}
          onlineFighters={mp.roomFighters}
          koAnnouncement={mp.koAnnouncement}
          dimensionCode={profile.dimensionCode || 'ETHERIA-PRIME'}
          activeDimension={mp.activeDimension}
          dimensionExplorers={mp.dimensionExplorers}
          dimensionMessages={mp.dimensionMessages}
          dimensionError={mp.dimensionError}
          onJoinDimension={mp.joinDimension}
          onLeaveDimension={mp.leaveDimension}
          onDimensionStateSend={mp.sendDimensionState}
          onChangeDimensionCode={handleChangeDimensionCode}
          systemTheme={profile.systemTheme}
          onToggleSystemTheme={handleToggleSystemTheme}
          onChangeLanguage={setLanguage}
          chatConnected={mp.connected}
          chatMode={mp.connectionMode}
          worldMessages={mp.worldMessages}
          roomMessages={mp.roomMessages}
          onSendChat={mp.sendChatMessage}
          onOnlineStateSend={mp.sendPlayerState}
          onOnlineHitSend={mp.sendPlayerHit}
          onOnlineVfxSend={mp.sendPlayerVfx}
          onBindOnlineListeners={mp.setCombatListeners}
          onChangeQuality={setQuality}
          onChangeRenderEngine={setRenderEngine}
          onChangeDisplaySettings={setDisplaySettings}
          onResetDisplaySettings={resetDisplaySettings}
          onChangeKeyBindings={setKeyBindings}
          onResetKeyBindings={resetKeyBindings}
          onChangeHudConfig={setHudConfig}
          onResetHudConfig={resetHudConfig}
          onChangeCamera={setCameraView}
          onChangeDeviceMode={setDeviceMode}
          onToggleLandscape={setLandscapeLocked}
          onSwapCombatSkillSlot={swapCombatSkillSlot}
          onSetActiveSkillDeck={setActiveSkillDeck}
          onSelectCombatDeck={selectCombatDeck}
          onCreateCombatDeck={createCombatDeck}
          onSetCombatDeckStance={setCombatDeckStance}
          onToggleCombatDeck={toggleActiveSkillDeck}
          onConsumeItem={consumeBattleItem}
          onPayGatekeeperToll={payGatekeeperToll}
          onDiscoverRegion={(regionId, _name, gold, xp) =>
            recordRegionDiscovery(regionId, gold, xp)
          }
          onOpenWorldChest={(chest) =>
            recordWorldChestOpened(chest.id, chest.gold, chest.gems, chest.xp)
          }
          onGatherNode={(kind) => recordResourceGathered(kind)}
          onExploreChunk={(chunkKey) => recordChunkExplored(chunkKey)}
          onDefeatSecretBoss={recordSecretBossDefeated}
          onCompleteWorldEvent={recordWorldEventCompleted}
          onCritLanded={recordCritLanded}
          onFusionCast={recordFusionCast}
          onAcceptNpcJob={acceptNpcJob}
          onCompleteNpcJob={completeNpcJob}
          onSellSingleResource={sellSingleResource}
          onSellAllResources={sellAllResourcesForMarks}
          onExchangeGuildMarks={exchangeGuildMarks}
          onWarpFromWorld={handleWarpFromWorld}
          onEnterDungeonGate={handleEnterDungeonGate}
          initialWorldPos={selectedMode === 'world_explore' ? savedWorldPos ?? undefined : undefined}
          launchedFromWorld={combatFromWorld}
          onEnterArenaFromGate={handleEnterArenaFromGate}
          onEnterDungeonFromGate={handleEnterDungeonFromGate}
          onToggleEndlessMode={setEndlessMode}
          onToggleModifier={toggleArenaModifier}
          onChangeDungeonDifficulty={setDungeonDifficulty}
          canEnterDungeon={canEnterDungeon}
          onReturnToWorld={handleReturnToWorld}
          onToggleCartography={toggleCartographySkill}
          onAddMapPin={addMapPin}
          onUpdateMapPin={updateMapPin}
          onDeleteMapPin={deleteMapPin}
          onTransferStorageItem={transferStorageItem}
          onRestAtInn={restAtInn}
          onBuyDungeonSeal={buyDungeonSeal}
          onUnlockCompanion={unlockCompanion}
          onSelectCompanionArchetype={selectCompanionArchetype}
          onUpgradeCompanionBond={upgradeCompanionBond}
          onSetCompanionOrder={setCompanionOrder}
          onForgeCombatSkill={registerCombatForgedSkill}
          onUpgradeWeapon={upgradeWeapon}
          onInfuseWeaponMaterial={infuseWeaponMaterial}
          onFuseWeapons={fuseWeapons}
          onReplicateRawMaterial={replicateRawMaterial}
          onPardonCityBan={pardonCityBan}
          onToggleWeaponSheathe={(sheathed) => {
            toggleWeaponSheathe(sheathed);
          }}
          onBanCity={(cityId, _cityNameAr, bountyGold) => {
            banCityForCrime(cityId, bountyGold);
          }}
          onCraftRecipe={craftRecipe}
          onBuyOrEquipPhysicalBag={buyOrEquipPhysicalBag}
          onBuyConsumable={buyConsumable}
          onUpgradeSpatialStorage={upgradeSpatialStorage}
          onClaimTempleBlessing={claimTempleBlessing}
          onSyncSoul={syncSoulEnergy}
          onSoulFreezeTriggered={() => {
            triggerSoulFreezeNow();
            handleExitCombat();
            setShowSoulFreezeModal(true);
          }}
          onDeathPenalty={applyDeathPenalty}
          onToggleManaBreathing={(active) => toggleManaBreathing(active)}
          onToggleEyeOfTruth={(active) => toggleEyeOfTruth(active)}
          onMeetNpc={recordMetNpc}
          onToggleSound={() => setSoundEnabled(!profile.soundEnabled)}
          onMatchComplete={handleMatchComplete}
          onExit={handleExitCombat}
        />
      )}
      </div>

      <WelcomeGatewayModal
        open={!profile.hasCreatedHero && !showHeroCreator && destination !== 'combat'}
        language={language}
        defaultDimensionCode={profile.dimensionCode}
        onEnterAsGuest={() => {
          enterAsGuest();
          setShowHeroCreator(false);
        }}
        onStartCustomHero={() => setShowHeroCreator(true)}
        onOpenGuide={() => setShowQuickGuide(true)}
        onOpenAccounts={() => setShowAccountsModal(true)}
        hasExistingSlots={accountSlots.length > 0}
        serverAuth={{
          busy: serverAuthBusy,
          notice: serverAuthNotice,
          account: serverAccount,
          onRegister: handleServerRegister,
          onLogin: handleServerLogin,
          onImportJson: handleImportSaveJson,
        }}
      />

      <HeroCreationModal
        open={showHeroCreator && destination !== 'combat'}
        profile={profile}
        language={language}
        onRollAffinity={rollAffinity}
        onComplete={(avatar, stats, remaining, starterPower) => {
          completeHeroCreation(avatar, stats, remaining, starterPower);
          setShowHeroCreator(false);
          if (getAuthToken()) {
            window.setTimeout(() => {
              void syncCloudProfileToServer(
                profileLatestRef.current,
                profileLatestRef.current.dimensionCode,
                mp.customServerUrl
              );
            }, 150);
          }
        }}
        onClose={() => setShowHeroCreator(false)}
      />

      <StoryPrologueModal
        open={profile.hasCreatedHero && (!profile.hasSeenIntro || showStoryModal) && destination !== 'combat'}
        language={language}
        playerName={profile.avatar.name}
        hasSeenIntro={profile.hasSeenIntro}
        onCompleteIntro={handleCompleteIntro}
        onEnterOpenWorld={() => {
          completeIntro();
          setShowStoryModal(false);
          handleEnterOpenWorld();
        }}
        onClose={closeStoryModal}
      />

      <StorageAndBagModal
        open={showStorageModal && destination !== 'combat'}
        onClose={closeStorageModal}
        profile={profile}
        language={language}
        inCombat={false}
        onTransferItem={transferStorageItem}
        onUpgradeSpatial={upgradeSpatialStorage}
        onGoToStore={() => {
          setShowStorageModal(false);
          setDestination('armory');
        }}
      />

      <WorldMapModal
        open={showWorldMapModal && destination !== 'combat'}
        onClose={closeWorldMapModal}
        profile={profile}
        language={language}
        cartographyActive={profile.cartographySkillActive}
        inCombat={false}
        onToggleCartography={toggleCartographySkill}
        onAddMapPin={addMapPin}
        onUpdateMapPin={updateMapPin}
        onDeleteMapPin={deleteMapPin}
      />

      <HudCustomizerModal
        open={showHubCustomizer && destination !== 'combat'}
        onClose={closeHubCustomizer}
        language={language}
        onChangeLanguage={setLanguage}
        systemTheme={profile.systemTheme}
        onToggleSystemTheme={handleToggleSystemTheme}
        renderEngine={profile.renderEngine || 'auto'}
        onChangeRenderEngine={setRenderEngine}
        quality={profile.quality}
        onChangeQuality={setQuality}
        displaySettings={profile.displaySettings || DEFAULT_DISPLAY_SETTINGS}
        onChangeDisplaySettings={setDisplaySettings}
        onResetDisplaySettings={resetDisplaySettings}
        soundEnabled={profile.soundEnabled}
        onToggleSound={() => setSoundEnabled(!profile.soundEnabled)}
        deviceMode={profile.deviceMode}
        onChangeDeviceMode={setDeviceMode}
        landscapeLocked={profile.landscapeLocked}
        onToggleLandscape={() => {
          void handleToggleLandscapeApp();
        }}
        cameraView={profile.cameraView}
        onChangeCamera={setCameraView}
        hudConfig={profile.hudConfig || DEFAULT_HUD_CONFIG}
        onChangeHudConfig={setHudConfig}
        onResetHudConfig={resetHudConfig}
        keyBindings={profile.keyBindings || DEFAULT_KEY_BINDINGS}
          onChangeKeyBindings={setKeyBindings}
          onResetKeyBindings={resetKeyBindings}
          onOpenAccountsModal={() => setShowAccountsModal(true)}
        />

      <QuickGuideModal
        isOpen={showQuickGuide && destination !== 'combat'}
        language={language}
        onClose={closeQuickGuide}
      />

      <AffinityRollModal
        open={showAffinityModal && destination !== 'combat'}
        profile={profile}
        language={language}
        onRollAffinity={rollAffinity}
        onPerformRitual={performInnateAffinityRitual}
        onClose={() => setShowAffinityModal(false)}
      />

      <CharacterAccountsModal
        open={showAccountsModal && destination !== 'combat'}
        onClose={() => setShowAccountsModal(false)}
        language={language}
        activeAccountId={activeAccountId}
        accountSlots={accountSlots}
        maxSlots={maxCharacterSlots}
        activeProfile={profile}
        onSwitchAccount={switchCharacterAccount}
        onCreateAccount={createNewCharacterAccount}
        onDeleteAccount={deleteCharacterAccount}
        onResetCurrentAccount={resetCurrentAccountToScratch}
        onExportJson={handleExportSaveJson}
        onImportJson={handleImportSaveJson}
        serverAuth={{
          busy: serverAuthBusy,
          notice: serverAuthNotice,
          account: serverAccount,
          onRegister: handleServerRegister,
          onLogin: handleServerLogin,
          onSyncCloud: handleServerCloudSync,
          onLoadCloud: handleServerCloudLoad,
          onLogout: handleServerLogout,
          onChangeDimensionCode: handleChangeDimensionCode,
        }}
      />

      <SoulFreezeModal
        open={showSoulFreezeModal && destination !== 'combat'}
        onClose={() => setShowSoulFreezeModal(false)}
        language={language}
        profile={profile}
        onUseConsumable={useSoulRecoveryConsumable}
        onOpenAccountsModal={() => setShowAccountsModal(true)}
        onOpenMentalTree={() => {
          setForgeInitialTab('mental');
          setDestination('forge');
        }}
      />

      <SkillBlueprintEditorModal
        key={`bp_${blueprintEditorState.open}_${blueprintEditorState.initialTab || 'skills'}_${blueprintEditorState.powerId || 'default'}_${blueprintEditorState.stanceComboId || 'none'}`}
        open={blueprintEditorState.open && destination !== 'combat'}
        profile={profile}
        language={language}
        initialPowerId={blueprintEditorState.powerId}
        initialTab={blueprintEditorState.initialTab}
        initialStanceComboId={blueprintEditorState.stanceComboId}
        initialStanceSlot={blueprintEditorState.stanceSlot}
        onCompileAndSaveBlueprint={compileAndSaveBlueprint}
        onDismantleSkill={dismantleSkill}
        onSaveMartialCombo={saveCustomMartialCombo}
        onNavigateStore={() => setDestination('armory')}
        onClose={() => setBlueprintEditorState({ open: false })}
      />

      {destination !== 'combat' && (() => {
        const kb = profile.keyBindings || DEFAULT_KEY_BINDINGS;
        return (
          <footer className="border-t border-[#E6B85C]/15 bg-[#0B101D]/65 py-5 px-[var(--ui-pad-x)] text-xs text-[#94A3B8]">
            <div className="max-w-[var(--ui-shell-max)] mx-auto flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <strong dir="ltr" className="font-mono text-[#E6B85C] tabular-nums">{APP_VERSION}</strong>
                <span aria-hidden="true">·</span>
                <span>
                  {isEn
                    ? 'Arena of Heroes — Etheria Open World, 3D Dungeons & Combat Arenas'
                    : 'ميدان الأبطال — عالم إيثيريا المفتوح، المغارات، وساحات 3D'}
                </span>
              </span>
              <span>
                {profile.deviceMode === 'mobile'
                  ? isEn
                    ? 'Mobile Mode Active: 360° Touch Joystick + Jump & Dodge + Customizable HUD'
                    : 'وضع الهاتف نشط: عصا تحكم 360° + قفز ومراوغة + خانات قابلة للتخصيص'
                  : isEn
                  ? `PC: ${formatKeyCodeLabel(kb.moveForward, language)}/${formatKeyCodeLabel(kb.moveLeft, language)}/${formatKeyCodeLabel(kb.moveBackward, language)}/${formatKeyCodeLabel(kb.moveRight, language)} Move · ${formatKeyCodeLabel(kb.jump, language)} Jump · ${formatKeyCodeLabel(kb.attack, language)} Attack · ${formatKeyCodeLabel(kb.dodge, language)} Dodge · ${formatKeyCodeLabel(kb.toggleHud, language)} Hide HUD`
                  : `الحاسوب: ${formatKeyCodeLabel(kb.moveForward, language)}/${formatKeyCodeLabel(kb.moveLeft, language)}/${formatKeyCodeLabel(kb.moveBackward, language)}/${formatKeyCodeLabel(kb.moveRight, language)} حركة · ${formatKeyCodeLabel(kb.jump, language)} قفز · ${formatKeyCodeLabel(kb.attack, language)} هجوم · ${formatKeyCodeLabel(kb.dodge, language)} مراوغة · ${formatKeyCodeLabel(kb.toggleHud, language)} إخفاء الواجهة`}
              </span>
            </div>
          </footer>
        );
      })()}
    </div>
  );
}

export default App;
