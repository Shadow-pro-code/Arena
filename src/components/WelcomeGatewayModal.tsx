import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Dices,
  Globe,
  HelpCircle,
  KeyRound,
  LogIn,
  Play,
  Sparkles,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AppLanguage, ServerAccountSummary } from '../types/game';
import { APP_VERSION } from '../data/appMeta';
import { generateRandomDimensionCode, sanitizeDimensionCode } from '../lib/authClient';

interface WelcomeGatewayModalProps {
  open: boolean;
  language: AppLanguage;
  defaultDimensionCode?: string;
  onEnterAsGuest: () => void;
  onStartCustomHero: () => void;
  onOpenGuide: () => void;
  onOpenAccounts?: () => void;
  hasExistingSlots?: boolean;
  serverAuth?: {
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
    onImportJson?: (rawText: string) => { ok: boolean; error?: string };
  };
}

export const WelcomeGatewayModal: React.FC<WelcomeGatewayModalProps> = ({
  open,
  language,
  defaultDimensionCode = 'ETHERIA-PRIME',
  onEnterAsGuest,
  onStartCustomHero,
  onOpenGuide,
  onOpenAccounts,
  hasExistingSlots = false,
  serverAuth,
}) => {
  const isEn = language === 'en';
  const [authTab, setAuthTab] = useState<'login' | 'register'>('register');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [dimensionCode, setDimensionCode] = useState(() => sanitizeDimensionCode(defaultDimensionCode));
  const [localMsg, setLocalMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const displayMsg = localMsg || serverAuth?.notice || null;

  const handleSubmitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serverAuth) return;
    setLocalMsg(null);
    if (authTab === 'register') {
      const cleanUser = username.trim();
      if (cleanUser.length < 2) {
        setLocalMsg({
          ok: false,
          text: isEn ? 'Username must be at least 2 characters.' : 'اسم الحساب يجب أن يكون حرفين على الأقل.',
        });
        return;
      }
      if (password.length < 6) {
        setLocalMsg({
          ok: false,
          text: isEn ? 'Password must be at least 6 characters.' : 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.',
        });
        return;
      }
      const res = await serverAuth.onRegister({
        username: cleanUser,
        email: email.trim() || undefined,
        password,
        dimensionCode: sanitizeDimensionCode(dimensionCode),
      });
      if (res.ok) {
        setPassword('');
      }
    } else {
      if (!identifier.trim() || password.length < 6) {
        setLocalMsg({
          ok: false,
          text: isEn
            ? 'Enter your username or email and password (6+ chars).'
            : 'أدخل اسم الحساب أو البريد وكلمة المرور (6+ أحرف).',
        });
        return;
      }
      const res = await serverAuth.onLogin({
        identifier: identifier.trim(),
        password,
        dimensionCode: dimensionCode.trim() ? sanitizeDimensionCode(dimensionCode) : undefined,
      });
      if (res.ok) {
        setPassword('');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !serverAuth?.onImportJson) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = serverAuth.onImportJson?.(String(reader.result || ''));
      if (res) {
        setLocalMsg({
          ok: res.ok,
          text: res.ok
            ? isEn ? 'Backup restored! Ready to enter.' : 'تم استيراد النسخة الاحتياطية بنجاح!'
            : res.error || (isEn ? 'Invalid JSON file.' : 'ملف غير صالح.'),
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-[58] bg-[#040812]/94 backdrop-blur-md flex flex-col p-3 sm:p-6 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Welcome to Etheria' : 'مرحباً بك في قارة إيثيريا'}
    >
      <div className="m-auto w-full max-w-4xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#E6B85C]/45 bg-[#080E1B] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="landscape-modal-header px-5 py-4 border-b border-white/10 bg-[#0A1120] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E6B85C]/15 border border-[#E6B85C]/45 flex items-center justify-center text-[#E6B85C] shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg sm:text-xl font-black text-white truncate">
                  {isEn ? 'Arena of Heroes — Etheria' : 'ميدان الأبطال — قارة إيثيريا'}
                </h1>
                <span
                  dir="ltr"
                  className="px-2 py-0.5 rounded bg-[#38BDF8]/15 border border-[#38BDF8]/40 font-mono text-[11px] font-black text-[#7DD3FC] shrink-0 tabular-nums"
                >
                  {APP_VERSION}
                </span>
              </div>
              <p className="landscape-modal-subtitle text-xs text-[#94A3B8] truncate">
                {isEn
                  ? '3D Open-World Action RPG · Accounts & Dimension Realms'
                  : 'أكشن RPG ثلاثي الأبعاد · محرك مزدوج · حسابات وأبعاد مفتوحة'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenGuide}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#38BDF8]/14 hover:bg-[#38BDF8]/24 border border-[#38BDF8]/45 text-xs font-black text-[#E0F2FE] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#38BDF8]" />
            <span>{isEn ? 'Game Guide' : 'دليل اللعب'}</span>
          </button>
        </div>

        {/* Body */}
        <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {/* Brief Story Banner */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#0B1325] border border-[#E6B85C]/25 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-black text-[#E6B85C]">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Brief Story Synopsis' : 'نبذة القصة'}</span>
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              {isEn
                ? 'A celestial rift drew your soul into Etheria—20,000m across 100 Sanctuaries, 7 Rivers, and living monsters. Master the 4-Bar Cascade (Blood, Stamina, Mana, Soul), enter a shared peaceful Dimension via Dimension Code, and forge your martial legend.'
                : 'انشقّت بوابة سماوية وسحبت روحك إلى «إيثيريا»؛ قارة بقطر 20,000م تضم 100 مدينة آمنة ومعسكرات مبتدئين ومغارات محرّمة. أتْقِن الأشرطة الـ 4، وشارك أصدقاءك نفس بُعد الاستكشاف عبر «كود البُعد» بعيداً عن غرف القتال.'}
            </p>
          </div>

          {displayMsg && (
            <div
              className={`px-4 py-2.5 rounded-xl border text-xs font-bold ${
                displayMsg.ok
                  ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
                  : 'bg-rose-500/12 border-rose-400/40 text-rose-200'
              }`}
            >
              {displayMsg.text}
            </div>
          )}

          {/* Symmetric 2-Column Entry Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            {/* Left Column: Guest Entry & Custom Hero Creation */}
            <div className="flex flex-col gap-3">
              {/* Instant Guest Card */}
              <div className="flex-1 p-4 rounded-xl bg-[#0D1A2B]/90 border border-[#38BDF8]/45 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-black text-[#7DD3FC]">
                    <Play className="w-4 h-4 text-[#38BDF8] shrink-0" />
                    <span>{isEn ? 'Instant Guest Entry' : 'الدخول السريع (وضع الضيف)'}</span>
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    {isEn
                      ? 'Start immediately with a balanced Wanderer profile and matched elemental skill—customize or bind a cloud account anytime later.'
                      : 'ادخل اللعب فوراً بحساب ضيف متوازن ومهارة متناغمة دون خطوات معقدة، مع إمكانية ربط حساب سحابي أو تخصيص بطلك في أي لحظة.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onEnterAsGuest}
                  className="system-btn-primary min-h-[42px] w-full px-4 py-2 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{isEn ? 'Play Now as Guest' : 'الدخول الآن كضيف'}</span>
                </button>
              </div>

              {/* Custom Hero Card */}
              <div className="flex-1 p-4 rounded-xl bg-[#141122]/90 border border-[#E6B85C]/35 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-black text-[#FDE68A]">
                    <UserPlus className="w-4 h-4 text-[#E6B85C] shrink-0" />
                    <span>{isEn ? 'Create Custom Hero' : 'تخصيص وبناء شخصية جديدة'}</span>
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    {isEn
                      ? 'Customize appearance, weapon, Birth Soul & 12-Element lottery, and allocate all 8 starter points manually.'
                      : 'صمّم شكل بطلك، واختر سلاحك، واسحب قرعة الروح والعنصر الفطري بنفسك مع توزيع النقاط الثماني ومهاراتك المقترحة.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onStartCustomHero}
                    className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#E6B85C]/18 hover:bg-[#E6B85C]/30 border border-[#E6B85C]/60 text-[#FDE68A] text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span>{isEn ? 'Customize Hero' : 'إنشاء وتخصيص بطل'}</span>
                  </button>
                  {serverAuth?.onImportJson && (
                    <>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        title={isEn ? 'Restore JSON Backup' : 'استعادة نسخة حفظ JSON'}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-white/5 hover:bg-white/12 border border-white/15 text-xs font-bold text-[#CBD5E1] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#E6B85C]" />
                        <span>JSON</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Account (Username OR Email + Password) & Dimension Code */}
            <div className="p-4 rounded-xl bg-[#0A1324] border border-[#34D399]/35 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-black text-[#A7F3D0]">
                    <KeyRound className="w-4 h-4 text-[#34D399] shrink-0" />
                    <span>{isEn ? 'Hero Account & Dimension Code' : 'حساب سحابي + كود البُعد'}</span>
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#060B16] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setAuthTab('register')}
                      className={`min-h-[30px] px-2.5 py-1 rounded text-[11px] font-black cursor-pointer transition-colors ${
                        authTab === 'register'
                          ? 'bg-[#34D399] text-[#05120D]'
                          : 'text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {isEn ? 'New Account' : 'حساب جديد'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthTab('login')}
                      className={`min-h-[30px] px-2.5 py-1 rounded text-[11px] font-black cursor-pointer transition-colors ${
                        authTab === 'login'
                          ? 'bg-[#38BDF8] text-[#06101E]'
                          : 'text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {isEn ? 'Sign In' : 'تسجيل دخول'}
                    </button>
                  </div>
                </div>

                {serverAuth?.account ? (
                  <div className="p-3.5 rounded-xl bg-[#0F241D] border border-emerald-400/40 space-y-2.5">
                    <div className="text-xs font-black text-emerald-200">
                      {isEn
                        ? `Signed in as @${serverAuth.account.username}`
                        : `متصل بالحساب: @${serverAuth.account.username}`}
                    </div>
                    <div className="text-[11px] text-emerald-100/80 flex items-center gap-2 font-mono">
                      <Globe className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                      <span>
                        {isEn ? 'Active Dimension:' : 'البُعد النشط:'} {serverAuth.account.dimensionCode}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={onEnterAsGuest}
                        className="flex-1 min-h-[40px] px-3 rounded-lg bg-[#34D399] text-[#05120D] text-xs font-black cursor-pointer"
                      >
                        {isEn ? 'Enter World Now' : 'دخول العالم فوراً'}
                      </button>
                      <button
                        type="button"
                        onClick={onStartCustomHero}
                        className="flex-1 min-h-[40px] px-3 rounded-lg bg-[#E6B85C]/20 border border-[#E6B85C]/50 text-[#FDE68A] text-xs font-black cursor-pointer"
                      >
                        {isEn ? 'Customize Hero' : 'تخصيص البطل'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleSubmitAuth(e)} className="space-y-2.5">
                    {authTab === 'register' ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            dir="ltr"
                            maxLength={24}
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder={isEn ? 'Username (e.g. hero99)' : 'اسم الحساب (إنجليزي أو رقم)'}
                            className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#060B16] border border-white/15 text-xs text-white focus:outline-none focus:border-[#34D399]"
                          />
                          <input
                            type="email"
                            dir="ltr"
                            maxLength={80}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder={isEn ? 'Email (optional)' : 'البريد الإلكتروني (اختياري)'}
                            className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#060B16] border border-white/15 text-xs text-white focus:outline-none focus:border-[#34D399]"
                          />
                        </div>
                      </>
                    ) : (
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={80}
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={isEn ? 'Username OR Email' : 'اسم الحساب أو البريد الإلكتروني'}
                        className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#060B16] border border-white/15 text-xs text-white focus:outline-none focus:border-[#38BDF8]"
                      />
                    )}

                    <input
                      type="password"
                      dir="ltr"
                      maxLength={72}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isEn ? 'Password (6+ chars)' : 'كلمة المرور (6 أحرف فأكثر)'}
                      className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#060B16] border border-white/15 text-xs text-white focus:outline-none focus:border-[#38BDF8]"
                    />

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#94A3B8] flex items-center justify-between">
                        <span>
                          {isEn
                            ? 'Open-World Dimension Code (optional):'
                            : 'كود البُعد المشترك (اختياري — لعالم استكشاف سلمي):'}
                        </span>
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          maxLength={20}
                          value={dimensionCode}
                          onChange={(e) => setDimensionCode(e.target.value.toUpperCase())}
                          placeholder="ETHERIA-PRIME"
                          className="flex-1 min-w-0 min-h-[40px] px-3 py-2 rounded-lg bg-[#060B16] border border-white/15 font-mono text-xs text-[#7DD3FC] focus:outline-none focus:border-[#38BDF8]"
                        />
                        <button
                          type="button"
                          onClick={() => setDimensionCode(generateRandomDimensionCode())}
                          title={isEn ? 'Generate Random Dimension Code' : 'توليد كود بُعد عشوائي'}
                          className="min-h-[40px] px-3 rounded-lg bg-white/6 hover:bg-white/14 border border-white/15 text-xs font-bold text-[#CBD5E1] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Dices className="w-3.5 h-3.5 text-[#E6B85C]" />
                          <span>{isEn ? 'Random' : 'توليد'}</span>
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={Boolean(serverAuth?.busy)}
                      className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#38BDF8] hover:brightness-110 disabled:opacity-50 text-[#05101A] text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4 shrink-0" />
                      <span>
                        {serverAuth?.busy
                          ? isEn ? 'Connecting...' : 'جارٍ الاتصال...'
                          : authTab === 'register'
                          ? isEn ? 'Create Account & Link Dimension' : 'إنشاء الحساب وربط البُعد'
                          : isEn ? 'Sign In & Load Save' : 'دخول واسترجاع التقدم'}
                      </span>
                    </button>
                  </form>
                )}
              </div>

              <p className="text-[11px] text-[#94A3B8] leading-snug pt-2 border-t border-white/10">
                {isEn
                  ? 'Dimension Code lets friends explore the same Open World peacefully—completely isolated from PvP Combat Rooms.'
                  : 'كود البُعد يضعك مع من تشاركهم الكود داخل نفس العالم المفتوح بأمان تام، ومنفصل كلياً عن غرف القتال PvP.'}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="landscape-modal-footer px-5 py-3 border-t border-white/10 bg-[#0A1120] flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs text-[#94A3B8]">
          <span>
            {isEn
              ? 'Tip: Haven Sanctuary is 100% safe with 0% death loss.'
              : 'تلميح: مدينة الملاذ الآمنة محمية بنسبة 100% (0% خسارة عند السقوط).'}
          </span>
          <div className="flex items-center gap-2">
            {hasExistingSlots && onOpenAccounts && (
              <button
                type="button"
                onClick={onOpenAccounts}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-[#CBD5E1] flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[#34D399]" />
                <span>{isEn ? 'Saved Slots' : 'الحسابات المحفوظة'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenGuide}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-[#7DD3FC] flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{isEn ? 'Read Full Guide' : 'قراءة دليل اللعب'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
