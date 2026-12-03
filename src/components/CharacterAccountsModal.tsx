import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Cloud,
  CloudDownload,
  CloudUpload,
  Compass,
  Copy,
  Download,
  KeyRound,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Shuffle,
  Snowflake,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  CharacterAccountSlotMeta,
  PlayerProfile,
  ServerAccountSummary,
} from '../types/game';
import {
  formatFreezeCountdown,
  getSoulArchetype,
} from '../data/soulCatalog';
import { MATRIX_ELEMENTS } from '../data/elementsMatrix';
import {
  generateRandomDimensionCode,
  sanitizeDimensionCode,
} from '../lib/authClient';
import { copyTextSafe } from '../utils/clipboard';

export interface ServerAuthProps {
  busy: boolean;
  notice: { text: string; ok: boolean } | null;
  account: ServerAccountSummary | null;
  onRegister: (params: {
    username: string;
    email?: string;
    password: string;
    dimensionCode?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onLogin: (params: {
    identifier: string;
    password: string;
    dimensionCode?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSyncCloud: () => Promise<void>;
  onLoadCloud: () => Promise<void>;
  onLogout: () => Promise<void>;
  onChangeDimensionCode: (raw: string) => Promise<{ ok: boolean; code: string; message: string }>;
}

interface CharacterAccountsModalProps {
  open: boolean;
  onClose: () => void;
  language: AppLanguage;
  activeAccountId: string;
  accountSlots: CharacterAccountSlotMeta[];
  maxSlots: number;
  activeProfile: PlayerProfile;
  onSwitchAccount: (slotId: string) => { ok: boolean; message: string };
  onCreateAccount: () => { ok: boolean; message: string };
  onDeleteAccount: (slotId: string) => { ok: boolean; message: string };
  onResetCurrentAccount: () => { ok: boolean; message: string };
  onExportJson?: () => void;
  onImportJson?: (rawText: string) => { ok: boolean; error?: string };
  serverAuth?: ServerAuthProps;
}

export const CharacterAccountsModal: React.FC<CharacterAccountsModalProps> = ({
  open,
  onClose,
  language,
  activeAccountId,
  accountSlots,
  maxSlots,
  activeProfile,
  onSwitchAccount,
  onCreateAccount,
  onDeleteAccount,
  onResetCurrentAccount,
  onExportJson,
  onImportJson,
  serverAuth,
}) => {
  const isEn = language === 'en';
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dimensionDraft, setDimensionDraft] = useState(
    activeProfile.dimensionCode || 'ETHERIA-PRIME'
  );
  const [copiedDim, setCopiedDim] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmDeleteId(null);
      setConfirmReset(false);
      setNotice(null);
      return;
    }
    setNowMs(Date.now());
    setDimensionDraft(
      serverAuth?.account?.dimensionCode || activeProfile.dimensionCode || 'ETHERIA-PRIME'
    );
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, serverAuth?.account?.dimensionCode, activeProfile.dimensionCode]);

  if (!open) return null;

  const canCreateMore = accountSlots.length < maxSlots;

  const handleSwitch = (slotId: string) => {
    const res = onSwitchAccount(slotId);
    setNotice({ text: res.message, ok: res.ok });
    if (res.ok) {
      window.setTimeout(() => onClose(), 220);
    }
  };

  const handleCreate = () => {
    const res = onCreateAccount();
    setNotice({ text: res.message, ok: res.ok });
    if (res.ok) {
      onClose();
    }
  };

  const handleDelete = (slotId: string) => {
    if (confirmDeleteId !== slotId) {
      setConfirmDeleteId(slotId);
      setConfirmReset(false);
      return;
    }
    const res = onDeleteAccount(slotId);
    setConfirmDeleteId(null);
    setNotice({ text: res.message, ok: res.ok });
    if (res.ok && accountSlots.length <= 1) {
      onClose();
    }
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setConfirmDeleteId(null);
      return;
    }
    const res = onResetCurrentAccount();
    setConfirmReset(false);
    setNotice({ text: res.message, ok: res.ok });
    if (res.ok) {
      onClose();
    }
  };

  const handleCopyDimension = async (code: string) => {
    const ok = await copyTextSafe(code);
    if (ok) {
      setCopiedDim(true);
      window.setTimeout(() => setCopiedDim(false), 1600);
    }
  };

  const handleApplyDimension = async () => {
    if (!serverAuth) return;
    const clean = sanitizeDimensionCode(dimensionDraft);
    setDimensionDraft(clean);
    const res = await serverAuth.onChangeDimensionCode(clean);
    setNotice({ text: res.message, ok: res.ok });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serverAuth) return;
    const cleanDim = dimensionDraft.trim() ? sanitizeDimensionCode(dimensionDraft) : undefined;
    if (authTab === 'login') {
      const res = await serverAuth.onLogin({
        identifier: identifier.trim(),
        password,
        dimensionCode: cleanDim,
      });
      if (res.ok) {
        setPassword('');
      }
    } else {
      const res = await serverAuth.onRegister({
        username: regUsername.trim(),
        email: regEmail.trim() || undefined,
        password,
        dimensionCode: cleanDim,
      });
      if (res.ok) {
        setPassword('');
      }
    }
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportJson) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result || ''));
      setNotice({
        ok: res.ok,
        text: res.ok
          ? isEn
            ? 'Save file imported and restored!'
            : 'تم استيراد ملف الحفظ واسترجاع البطل بنجاح!'
          : res.error || (isEn ? 'Invalid JSON file.' : 'ملف حفظ غير صالح.'),
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-[88] bg-[#040812]/88 backdrop-blur-md flex flex-col p-2.5 sm:p-5 overflow-y-auto overscroll-contain"
      onClick={onClose}
    >
      <div
        className="m-auto w-full max-w-4xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/40 bg-[#080E1B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="landscape-modal-header px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/10 bg-[#0B1325] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center text-[#38BDF8] shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-black text-white truncate">
                {isEn
                  ? 'Cloud Account, Dimension Code & Character Slots'
                  : 'الحساب السحابي، كود البُعد، وخانات الشخصيات'}
              </h2>
              <p className="landscape-modal-subtitle text-xs text-[#94A3B8] truncate tabular-nums">
                {isEn
                  ? `${accountSlots.length}/${maxSlots} saved heroes · Sync progress with Username/Email & explore any peaceful Dimension`
                  : `${accountSlots.length}/${maxSlots} شخصيات محفوظة · اربط تقدمك باسم حساب أو إيميل واضبط كود البُعد للعب التعاوني`}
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
          {(notice || serverAuth?.notice) && (
            <div
              className={`px-4 py-2.5 rounded-xl border text-xs font-bold ${
                (notice || serverAuth?.notice)?.ok
                  ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
                  : 'bg-rose-500/12 border-rose-400/40 text-rose-200'
              }`}
            >
              {(notice || serverAuth?.notice)?.text}
            </div>
          )}

          {/* Cloud Account & Open-World Dimension Portal */}
          {serverAuth && (
            <section className="p-4 sm:p-5 rounded-xl bg-[#0B1426] border border-[#38BDF8]/35 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Cloud className="w-5 h-5 text-[#38BDF8] shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-white">
                      {serverAuth.account
                        ? isEn
                          ? `Connected Account: @${serverAuth.account.username}`
                          : `الحساب السحابي المتصل: @${serverAuth.account.username}`
                        : isEn
                        ? 'Player Cloud Account (Username or Email)'
                        : 'حساب اللاعب السحابي (اسم الحساب أو الإيميل)'}
                    </h3>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      {isEn
                        ? 'Dimension Code places you in a peaceful shared open world completely isolated from PvP combat rooms.'
                        : 'كود البُعد يدخلك عالماً مفتوحاً سلمياً مع لاعبين آخرين بنفس الكود، ومعزولاً تماماً عن غرف القتال (PvP).'}
                    </p>
                  </div>
                </div>

                {/* JSON Backup Shortcuts */}
                {(onExportJson || onImportJson) && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {onImportJson && (
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={handleImportJsonFile}
                        className="hidden"
                      />
                    )}
                    {onExportJson && (
                      <button
                        type="button"
                        onClick={onExportJson}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#142038] hover:bg-[#1C2C4A] border border-white/12 text-xs font-bold text-[#E2E8F0] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>{isEn ? 'Export JSON' : 'تصدير JSON'}</span>
                      </button>
                    )}
                    {onImportJson && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#142038] hover:bg-[#1C2C4A] border border-white/12 text-xs font-bold text-[#E2E8F0] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#E6B85C]" />
                        <span>{isEn ? 'Import JSON' : 'استيراد JSON'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Active Dimension Bar */}
              <div className="p-3.5 rounded-xl bg-[#070D19] border border-[#38BDF8]/25 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-center">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#7DD3FC]">
                    <Compass className="w-4 h-4 shrink-0" />
                    <span>{isEn ? 'Open-World Dimension Code' : 'كود البُعد المفتوح (عالم اللاعبين)'}</span>
                    <span dir="ltr" className="font-mono text-[#E6B85C] bg-[#E6B85C]/10 border border-[#E6B85C]/30 px-2 py-0.5 rounded">
                      {sanitizeDimensionCode(activeProfile.dimensionCode)}
                    </span>
                  </div>
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={20}
                      value={dimensionDraft}
                      onChange={(e) =>
                        setDimensionDraft(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                      }
                      placeholder="ETHERIA-PRIME"
                      className="min-h-[40px] flex-1 min-w-[160px] px-3 rounded-lg bg-[#0A1120] border border-white/15 font-mono text-xs sm:text-sm text-white uppercase focus:outline-none focus:border-[#38BDF8]"
                    />
                    <button
                      type="button"
                      onClick={() => setDimensionDraft(generateRandomDimensionCode())}
                      title={isEn ? 'Generate random Dimension Code' : 'توليد كود بُعد عشوائي'}
                      className="min-h-[40px] px-3 rounded-lg bg-white/5 hover:bg-white/12 border border-white/12 text-xs font-bold text-[#CBD5E1] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>{isEn ? 'Random' : 'عشوائي'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyDimension(sanitizeDimensionCode(dimensionDraft))}
                      className="min-h-[40px] px-3 rounded-lg bg-white/5 hover:bg-white/12 border border-white/12 text-xs font-bold text-[#CBD5E1] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      {copiedDim ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#E6B85C]" />}
                      <span>{copiedDim ? (isEn ? 'Copied' : 'نُسخ') : (isEn ? 'Copy' : 'نسخ')}</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={serverAuth.busy}
                  onClick={() => void handleApplyDimension()}
                  className="min-h-[40px] px-4 rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] disabled:opacity-45 text-[#06101E] text-xs font-black whitespace-nowrap cursor-pointer self-end md:self-center"
                >
                  {isEn ? 'Tune Dimension' : 'تفعيل كود البُعد'}
                </button>
              </div>

              {serverAuth.account ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD5E1]">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/12 border border-emerald-400/35 text-emerald-200 font-bold">
                      @{serverAuth.account.username}
                    </span>
                    {serverAuth.account.email && (
                      <span dir="ltr" className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 font-mono text-[11px] text-[#94A3B8]">
                        {serverAuth.account.email}
                      </span>
                    )}
                    <span className="text-[11px] text-[#94A3B8] tabular-nums">
                      {isEn ? 'Last sync:' : 'آخر مزامنة:'}{' '}
                      {new Date(serverAuth.account.updatedAt).toLocaleTimeString(isEn ? 'en-US' : 'ar-EG', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={serverAuth.busy}
                      onClick={() => void serverAuth.onSyncCloud()}
                      className="min-h-[40px] px-3.5 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] disabled:opacity-45 text-[#06101E] text-xs font-black flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <CloudUpload className="w-4 h-4" />
                      <span>{isEn ? 'Save to Cloud' : 'حفظ بالسحابة'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={serverAuth.busy}
                      onClick={() => void serverAuth.onLoadCloud()}
                      className="min-h-[40px] px-3.5 rounded-lg bg-[#16233B] hover:bg-[#203252] disabled:opacity-45 border border-white/15 text-xs font-bold text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <CloudDownload className="w-4 h-4 text-[#38BDF8]" />
                      <span>{isEn ? 'Restore Cloud' : 'استرجاع من السحابة'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={serverAuth.busy}
                      onClick={() => void serverAuth.onLogout()}
                      className="min-h-[40px] px-3 rounded-lg bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/35 text-xs font-bold text-rose-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Sign Out' : 'خروج'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAuthSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#070D19] border border-white/10 max-w-sm">
                    <button
                      type="button"
                      onClick={() => setAuthTab('login')}
                      className={`min-h-[38px] rounded-lg text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        authTab === 'login'
                          ? 'bg-[#38BDF8] text-[#06101E]'
                          : 'text-[#CBD5E1] hover:bg-white/5'
                      }`}
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Sign In' : 'تسجيل الدخول'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthTab('register')}
                      className={`min-h-[38px] rounded-lg text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        authTab === 'register'
                          ? 'bg-[#E6B85C] text-[#06101E]'
                          : 'text-[#CBD5E1] hover:bg-white/5'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Create Account' : 'إنشاء حساب'}</span>
                    </button>
                  </div>

                  {authTab === 'login' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <input
                        type="text"
                        dir="ltr"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={isEn ? 'Username or Email' : 'اسم الحساب أو البريد الإلكتروني'}
                        className="sm:col-span-5 min-h-[40px] px-3 rounded-lg bg-[#070D19] border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-[#38BDF8]"
                      />
                      <input
                        type="password"
                        dir="ltr"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={isEn ? 'Password (6+ chars)' : 'كلمة المرور (6+ أحرف)'}
                        className="sm:col-span-4 min-h-[40px] px-3 rounded-lg bg-[#070D19] border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-[#38BDF8]"
                      />
                      <button
                        type="submit"
                        disabled={serverAuth.busy || !identifier.trim() || password.length < 6}
                        className="sm:col-span-3 min-h-[40px] px-4 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] disabled:opacity-45 text-[#06101E] text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>{serverAuth.busy ? (isEn ? 'Please wait...' : 'جارٍ الربط...') : isEn ? 'Sign In & Sync' : 'دخول ومزامنة'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <input
                        type="text"
                        dir="ltr"
                        required
                        minLength={3}
                        maxLength={24}
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value.replace(/[^A-Za-z0-9_.-]/g, ''))}
                        placeholder={isEn ? 'Username (3-24 chars)' : 'اسم الحساب (حروف/أرقام إنجليزية)'}
                        className="sm:col-span-3 min-h-[40px] px-3 rounded-lg bg-[#070D19] border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E6B85C]"
                      />
                      <input
                        type="email"
                        dir="ltr"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder={isEn ? 'Email (optional)' : 'البريد الإلكتروني (اختياري)'}
                        className="sm:col-span-3 min-h-[40px] px-3 rounded-lg bg-[#070D19] border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E6B85C]"
                      />
                      <input
                        type="password"
                        dir="ltr"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={isEn ? 'Password (6+ chars)' : 'كلمة المرور (6+ أحرف)'}
                        className="sm:col-span-3 min-h-[40px] px-3 rounded-lg bg-[#070D19] border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E6B85C]"
                      />
                      <button
                        type="submit"
                        disabled={serverAuth.busy || regUsername.trim().length < 3 || password.length < 6}
                        className="sm:col-span-3 min-h-[40px] px-4 rounded-lg bg-[#E6B85C] hover:bg-[#F5D076] disabled:opacity-45 text-[#06101E] text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{serverAuth.busy ? (isEn ? 'Creating...' : 'جارٍ الإنشاء...') : isEn ? 'Register & Link' : 'إنشاء وربط'}</span>
                      </button>
                    </div>
                  )}
                </form>
              )}
            </section>
          )}

          {/* Create New Hero Action Bar */}
          <div className="p-4 rounded-xl bg-[#0C1528] border border-[#E6B85C]/30 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#E6B85C] shrink-0" />
                <span>
                  {isEn ? 'Awaken a New Hero Lineage' : 'إنشاء حساب شخصية جديدة من البداية'}
                </span>
              </div>
              <p className="text-[11px] text-[#94A3B8]">
                {isEn
                  ? 'Each new character rolls a fresh Birth Soul Archetype and Elemental Affinity.'
                  : 'كل شخصية جديدة تحصل على قرعة عشوائية مستقلة لنوع الروح الفطرية والعنصر الأساسي.'}
              </p>
            </div>
            <button
              type="button"
              disabled={!canCreateMore}
              onClick={handleCreate}
              className="system-btn-primary min-h-[40px] px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              <span>
                {canCreateMore
                  ? isEn ? 'New Character Slot' : 'إنشاء شخصية جديدة'
                  : isEn ? 'Slots Full (5/5)' : 'الخانات ممتلئة (5/5)'}
              </span>
            </button>
          </div>

          {/* Slots List */}
          <div className="space-y-2.5">
            {accountSlots.map((slot) => {
              const isActive = slot.id === activeAccountId;
              const soul = getSoulArchetype(slot.soulArchetypeId);
              const el = MATRIX_ELEMENTS[slot.innateElement];
              const freezeMs =
                isActive && activeProfile.soulFreezeUntil
                  ? Math.max(0, activeProfile.soulFreezeUntil - nowMs)
                  : slot.soulFreezeUntil
                    ? Math.max(0, slot.soulFreezeUntil - nowMs)
                    : 0;
              const isFrozen = freezeMs > 0;
              const isConfirmDel = confirmDeleteId === slot.id;

              return (
                <div
                  key={slot.id}
                  className={`p-4 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isActive
                      ? 'bg-[#101C34] border-[#38BDF8]/70 ring-1 ring-[#38BDF8]/30'
                      : 'bg-[#0A1120] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm sm:text-base font-black text-white truncate">
                        {slot.heroName}
                      </span>
                      <span className="text-xs font-mono font-bold text-[#E6B85C] tabular-nums">
                        Lv.{isActive ? activeProfile.level : slot.level}
                      </span>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-[10px] font-black text-[#7DD3FC] flex items-center gap-1">
                          <UserCheck className="w-3 h-3" />
                          <span>{isEn ? 'Active' : 'النشط حالياً'}</span>
                        </span>
                      )}
                      {isFrozen && (
                        <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/50 text-[10px] font-black text-cyan-200 flex items-center gap-1 font-mono tabular-nums">
                          <Snowflake className="w-3 h-3" />
                          <span>{formatFreezeCountdown(freezeMs)}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#94A3B8]">
                      <span className="flex items-center gap-1.5" style={{ color: soul.glowColor }}>
                        <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: soul.color }} />
                        <span>{isEn ? soul.nameEn : soul.nameAr}</span>
                      </span>
                      <span aria-hidden="true" className="text-white/20">·</span>
                      {el && (
                        <span className="flex items-center gap-1.5 text-[#CBD5E1]">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: el.color }} />
                          <span>{isEn ? el.nameEn : el.nameAr}</span>
                        </span>
                      )}
                      <span aria-hidden="true" className="text-white/20">·</span>
                      <span className="text-[11px] font-mono tabular-nums flex items-center gap-1">
                        <Clock className="w-3 h-3 opacity-75" />
                        <span>{new Date(slot.lastPlayedAt).toLocaleDateString(isEn ? 'en-US' : 'ar-EG')}</span>
                      </span>
                    </div>
                  </div>

                  {/* Slot Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => handleSwitch(slot.id)}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#06101E] text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Switch Here' : 'تشغيل الشخصية'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(slot.id)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isConfirmDel
                          ? 'bg-rose-500 text-white border-rose-400'
                          : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-300'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {isConfirmDel
                          ? accountSlots.length <= 1
                            ? isEn ? 'Confirm Wipe & Restart?' : 'تأكيد الحذف والبدء من الصفر؟'
                            : isEn ? 'Confirm Delete?' : 'تأكيد الحذف؟'
                          : accountSlots.length <= 1
                            ? isEn ? 'Delete & Restart' : 'حذف والبدء من الصفر'
                            : isEn ? 'Delete' : 'حذف'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Current Character Hard Reset Box */}
          <div className="p-4 rounded-xl bg-[#1A0D14] border border-rose-500/30 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-xs font-black text-rose-200 flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>
                  {isEn
                    ? `Reset "${activeProfile.avatar.name}" to Beginning (Lv.1)`
                    : `إعادة حساب «${activeProfile.avatar.name}» من البداية (المستوى 1)`}
                </span>
              </div>
              <p className="text-[11px] text-[#E2E8F0]/75">
                {isEn
                  ? 'Wipes this character slot completely so you can re-roll a fresh random Soul & Affinity.'
                  : 'يُصفّر هذه الشخصية الحالية لتبدأ تأسيسها من جديد بسحب روح وعنصر جديدين.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-black whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                confirmReset
                  ? 'bg-rose-500 text-white border-rose-300'
                  : 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/45 text-rose-200'
              }`}
            >
              {confirmReset
                ? isEn ? 'Click Again to Confirm Reset' : 'اضغط مجدداً لتأكيد البدء من البداية'
                : isEn ? 'Restart From Beginning' : 'البدء من البداية'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
