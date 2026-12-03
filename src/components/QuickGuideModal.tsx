import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Compass,
  Flame,
  Gamepad2,
  HelpCircle,
  Monitor,
  Shield,
  Snowflake,
  Sparkles,
  Swords,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import type { AppLanguage } from '../types/game';
import { APP_VERSION } from '../data/appMeta';

interface QuickGuideModalProps {
  isOpen: boolean;
  language: AppLanguage;
  onClose: () => void;
}

type GuideTab =
  | 'starter'
  | 'controls'
  | 'cascade_lck'
  | 'elements_ritual'
  | 'workbench'
  | 'world_death';

export const QuickGuideModal: React.FC<QuickGuideModalProps> = ({
  isOpen,
  language,
  onClose,
}) => {
  const [tab, setTab] = useState<GuideTab>('starter');
  const isEn = language === 'en';
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  if (!isOpen) return null;

  const tabs: { id: GuideTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'starter',
      label: isEn ? 'Start, Guest & Accounts' : 'البداية والضيف والحسابات',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'controls',
      label: isEn ? 'Decks, Stances & Controls' : 'التحكم والأطقم والوضعيات',
      icon: <Gamepad2 className="w-4 h-4" />,
    },
    {
      id: 'cascade_lck',
      label: isEn ? '4 Bars, Soul Freeze & LCK' : 'الأشرطة الـ 4 والتجمد والحظ',
      icon: <Shield className="w-4 h-4" />,
    },
    {
      id: 'elements_ritual',
      label: isEn ? '12 Elements & Forbidden Law' : 'العناصر الـ 12 والمحرّمات',
      icon: <Flame className="w-4 h-4" />,
    },
    {
      id: 'workbench',
      label: isEn ? 'Unified Node Workbench' : 'محرر العقد الموحد',
      icon: <Workflow className="w-4 h-4" />,
    },
    {
      id: 'world_death',
      label: isEn ? 'World, Clock, Scrolls & Death' : 'العالم والساعة والانتقال والموت',
      icon: <Compass className="w-4 h-4" />,
    },
  ];

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-4xl max-h-[90dvh] landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/35 bg-[#080E1B]/95 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="landscape-modal-header flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10 bg-[#0B1325] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/35 flex items-center justify-center text-[#38BDF8] shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white truncate">
                  {isEn ? 'Etheria Field Manual — Complete Player Guide' : 'دليل اللعب الشامل — قوانين إيثيريا والنجاة'}
                </h2>
                <span
                  dir="ltr"
                  className="px-2 py-0.5 rounded bg-[#E6B85C]/15 border border-[#E6B85C]/35 text-[10px] font-mono font-black text-[#FDE68A] shrink-0"
                >
                  {APP_VERSION}
                </span>
              </div>
              <p className="landscape-modal-subtitle text-xs text-[#94A3B8] truncate">
                {isEn
                  ? 'Guest Entry, 5 Character Slots, 4-Cycle Clock, Dual Engine, Soul Freeze & Combat Laws'
                  : 'وضع الضيف، تعدد الحسابات (5 خانات)، ساعة الدورات الأربع، المحرك المزدوج، وتجمد الروح'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close guide' : 'إغلاق الدليل'}
            className="min-w-[40px] min-h-[40px] rounded-lg border border-white/10 bg-white/5 hover:bg-white/15 text-[#CBD5E1] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="landscape-modal-tabs flex items-center gap-1.5 px-5 py-3 border-b border-white/10 bg-[#0A1120] overflow-x-auto no-scrollbar shrink-0">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#38BDF8] text-[#06101E]'
                    : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4 text-sm text-[#CBD5E1]">
          {tab === 'starter' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/30 space-y-2.5">
                <div className="flex items-center gap-2 text-[#38BDF8] font-black text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>{isEn ? 'Guest Mode & Multi-Character Accounts' : 'وضع الضيف وحسابات الأبطال المتعددة'}</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed">
                  <li>
                    <strong className="text-white">
                      {isEn ? '• Instant Guest Entry:' : '• الدخول الفوري (وضع الضيف):'}
                    </strong>{' '}
                    {isEn
                      ? 'Start exploring immediately with a balanced ready-made Wanderer account. You can customize your hero name, look, and element-matched skills anytime from the Hub without losing your gold or XP.'
                      : 'ابدأ اللعب مباشرة بحساب افتراضي جاهز ومتوازن دون تعقيد، ويمكنك تخصيص اسم البطل ومظهره وتثبيت حسابك في أي وقت من لوحة القيادة دون خسارة أي تقدم.'}
                  </li>
                  <li>
                    <strong className="text-white">
                      {isEn ? '• Cloud Accounts & Dimension Code:' : '• الحساب السحابي وكود البُعد:'}
                    </strong>{' '}
                    {isEn
                      ? 'Open "Accounts" anytime to register or sign in with Username/Email + Password, sync your progress across sessions, and tune your peaceful Open-World Dimension Code (isolated from PvP combat rooms).'
                      : 'افتح «الحسابات والبُعد» للتسجيل باسم حساب أو إيميل وكلمة مرور ومزامنة حفظك، وضبط «كود البُعد» للانضمام مع لاعبين آخرين في عالم مفتوح سلمي معزول تماماً عن غرف القتال (PvP).'}
                  </li>
                  <li>
                    <strong className="text-white">
                      {isEn ? '• Up to 5 Independent Hero Slots:' : '• حتى 5 شخصيات مستقلة + نسخ JSON:'}
                    </strong>{' '}
                    {isEn
                      ? 'Switch heroes while one is Soul-Frozen, export/import JSON backups, reset to Level 1, or create fresh characters.'
                      : 'بدّل بين 5 شخصيات، أو صدّر/استورد نسخة JSON احتياطية، أو أنشئ شخصية جديدة بنوع روح وعنصر جديدين.'}
                  </li>
                  <li>
                    <strong className="text-white">
                      {isEn ? '• Novice Camps Outside Haven Sanctuary:' : '• معسكرات المبتدئين (Lv.1–4) قرب المدينة:'}
                    </strong>{' '}
                    {isEn
                      ? 'Check enemy [Lv.X] tags overhead! Start right outside Haven Sanctuary walls on Lv.1–4 camps and talk to City NPCs [G] for Guild Contracts before venturing deep.'
                      : 'راقب شارة المستوى [Lv.X] فوق كل وحش! ابدأ التدريب في المعسكرات القريبة خارج أسوار مدينة الملاذ (Lv.1–4) واستلم عقود النقابة [G] قبل اقتحام الأقاليم البعيدة.'}
                  </li>
                </ul>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#E6B85C]/30 space-y-2.5">
                <div className="flex items-center gap-2 text-[#FBBF24] font-black text-sm">
                  <Monitor className="w-4 h-4" />
                  <span>{isEn ? 'Dual Hybrid Engine & Real-Time Clock' : 'المحرك المزدوج وساعة إيثيريا الواقعية'}</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed">
                  <li>
                    <strong className="text-white">
                      {isEn ? '• Hybrid Dual Engine (Default):' : '• المحرك المزدوج التلقائي (الافتراضي):'}
                    </strong>{' '}
                    {isEn
                      ? 'Combines WebGL 3D world lighting with our custom 2D/3D rasterizer so unsupported effects or low-end devices seamlessly render smoothly without losing visuals.'
                      : 'يدمج قوة WebGL ثلاثية الأبعاد مع محركنا الخاص تلقائياً؛ أي مؤثرات أو أجهزة أضعف تُعالج عبر محركنا بسلاسة مع الحفاظ على الإضاءة والأجواء.'}
                  </li>
                  <li>
                    <strong className="text-white">
                      {isEn ? '• 4 Game Days = 1 Real Day:' : '• الساعة الحقيقية (4 أيام لعب = يوم حقيقي):'}
                    </strong>{' '}
                    {isEn
                      ? 'Every 6 real hours completes a full 24h Dawn/Day/Dusk/Night cycle synchronized directly to your real clock (15 real min = 1 game hour). Check the Sundial under the minimap!'
                      : 'كل 6 ساعات حقيقية تمثل يوماً كاملاً في إيثيريا (فجر · نهار · غسق · ليل) مرتبطاً بدقة بساعة الواقع. راقب عداد المزولة أسفل الخريطة المصغرة.'}
                  </li>
                  <li>
                    <strong className="text-white">
                      {isEn ? '• Gatekeepers & Two Teleport Scrolls:' : '• حراس البوابات ولفائف الانتقال:'}
                    </strong>{' '}
                    {isEn
                      ? 'Waystone Gatekeepers charge Gold tolls scaled by destination distance. Random Teleport Scrolls warp cheaply (costs Mana + brief stagger); Imperial Targeted Scrolls warp accurately to any chosen waypoint.'
                      : 'بوابات المدن يحرسها «حارس البوابة» مقابل رسوم ذهب. لفافة الانتقال العشوائي رخيصة وتنقلك لإحداثيات عشوائية بدوار مؤقت، بينما اللفافة الإمبراطورية تنقلك بدقة لوجهتك.'}
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-2.5">
                <div className="flex items-center gap-2 text-[#38BDF8] font-black text-sm">
                  <Swords className="w-4 h-4" />
                  <span>{isEn ? 'Core Combat & World Controls' : 'أزرار القتال والاستكشاف الأساسية'}</span>
                </div>
                <ul className="space-y-1.5 text-xs leading-relaxed">
                  <li>
                    <strong className="text-white font-mono">W A S D</strong> —{' '}
                    {isEn ? '360° camera-relative movement' : 'الحركة الحرة 360° المرتبطة بالكاميرا'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">Space / Shift / C</strong> —{' '}
                    {isEn ? 'Free Jump, Dodge Roll, Sprint' : 'قفز حر، مراوغة، وركض سريع'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">J (LMB) / E (RMB) / F</strong> —{' '}
                    {isEn
                      ? 'Attack (reshapes by active Stance), Stance Heavy Strike, Guard & Perfect Parry'
                      : 'زر الهجوم (يتغير أداؤه بالوضعية)، ضربة الوضعية الثقيلة، والصدّ المثالي'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">Q / R / Z / X</strong> —{' '}
                    {isEn ? 'Cast Active Skills 1–4 from the equipped Combat Deck' : 'تفعيل المهارات 1–4 من الطقم القتالي النشط'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">B / N / T / 5</strong> —{' '}
                    {isEn
                      ? 'Quick Swap (Decks + Stances + Slow-Mo), Cycle Combat Decks (4–6), Lock-On, Switch Stance'
                      : 'التبديل السريع [B] (الأطقم والوضعيات بتباطؤ زمني)، تبديل الطقم [N]، تثبيت الهدف [T]، تغيير الوضعية [5]'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">G / M / V / H / 1–4</strong> —{' '}
                    {isEn
                      ? 'Interact, Continent Map, Camera, Zen HUD, Quick Potions'
                      : 'التفاعل [G]، الخريطة التفاعلية [M]، الكاميرا [V]، إخفاء الواجهة [H]، الجرعات [1–4]'}
                  </li>
                </ul>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#E6B85C]/25 space-y-2.5">
                <div className="flex items-center gap-2 text-[#FBBF24] font-black text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>{isEn ? '4–6 Combat Decks, Stances & Mobile Teleport' : 'أطقم القتال (4–6) والهاتف'}</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed">
                  <li>
                    {isEn
                      ? 'You start with 4 Combat Decks and can craft up to 6 Decks in the Arsenal or inside In-Combat Quick Swap [B].'
                      : 'تبدأ بـ 4 أطقم قتالية جاهزة ويمكنك توسيعها حتى 6 أطقم من الترسانة أو مباشرة من التبديل التكتيكي [B].'}
                  </li>
                  <li>
                    {isEn
                      ? 'Every Deck binds a Combat Stance (1–3). Changing your Stance inside Quick Swap dynamically reshapes Attack and Stance Strike!'
                      : 'كل طقم يرتبط بوضعية قتال خاصة (1–3) تغيّر سرعة ومدى ضرباتك فوراً دون ازدحام أزرار الشاشة.'}
                  </li>
                  <li>
                    {isEn
                      ? 'Mobile Mode includes a dedicated Teleport button on screen alongside the 360° virtual joystick and customizable action deck.'
                      : 'في وضع الهاتف يظهر زر «انتقال» مباشر على الشاشة بجانب عصا التحكم 360° ولوحة المهارات القابلة للتخصيص.'}
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'cascade_lck' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/30 space-y-2">
                <div className="text-[#38BDF8] font-black text-sm">
                  {isEn ? 'Cosmic Energy Cascade (4 Uncapped Bars)' : 'سلسلة الطاقة الكونية الرباعية (بلا سقف أقصى)'}
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Exact Cosmic Ratio: 1 Mana = 10 Stamina · 1 Blood = 10 Mana · 1 Soul = 10,000 Blood. Max Soul scales from SPR + INT + Soul Archetype + Mental Skills.'
                    : 'الميزان الكوني الثابت: 1 مانا = 10 تحمل · 1 دم = 10 مانا · 1 روح = 10,000 دم. ترتفع سعة الروح مع الروحانية والذكاء والمهارات ونوع روحك الفطرية.'}
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Without Vitality Root, hitting 0 Stamina triggers 3.0s Paralysis. With Vitality Root active, energy cascades smoothly from Stamina -> Mana -> Blood -> Soul.'
                    : 'بدون «جذر تعويض الحياة» يؤدي نفاد التحمل لـ 0 إلى شلل 3.0 ثوانٍ. عند تفعيل الجذر يتدفق الاستنزاف تلقائياً من التحمل ← المانا ← الدم ← الروح.'}
                </p>
                <div className="p-2.5 rounded-lg bg-cyan-950/40 border border-cyan-400/30 text-xs text-cyan-200 flex items-start gap-2">
                  <Snowflake className="w-4 h-4 shrink-0 mt-0.5 text-cyan-300" />
                  <span>
                    {isEn
                      ? '27-Hour Soul Freeze: If your Soul Bar hits 0, your account does NOT get deleted! Instead, that hero enters a 27-hour Soul Recovery Freeze (shortened by Soul Skills, Phoenix Crystal, or Soul Elixirs—or switch to another character slot!).'
                      : 'قانون تجمد الروح (27 ساعة): نفاد الروح لـ 0 لا يحذف حسابك أبداً! تدخل الشخصية حالة تجمد تام للاستعادة حتى تعود 100% خلال 27 ساعة (يُختصر بمهارات التعافي أو إكسير الروح وبلورة العنقاء، أو التبديل لشخصية أخرى).'}
                  </span>
                </div>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#E6B85C]/30 space-y-2">
                <div className="text-[#FDE047] font-black text-sm">
                  {isEn ? 'Birth Souls & Impactful Luck (LCK)' : 'أنواع الأرواح وقوانين الحظ (LCK)'}
                </div>
                <ul className="space-y-1.5 text-xs leading-relaxed">
                  <li>
                    {isEn
                      ? '• Birth Soul Archetypes: Pure random roll on birth—from Fragile & Mortal Souls up to Abyssal Dark Soul (boosts Forbidden Shadow/Void odds), Eternal Flow Soul (endless Forbidden sustain), and Sovereign Zenith!'
                      : '• أنواع الأرواح العشوائية: قد تولد بروح هشة أو بشرية أو روح مظلمة (تعزز احتمالات سمات الظلام والمحرّمات بالقرعة) أو روح التدفق الأبدي (تجدد خارق) حتى السيادة المطلقة!'}
                  </li>
                  <li>
                    {isEn
                      ? '• Lethal Survival (1 HP): High LCK grants up to 2 miracles per battle to survive a fatal hit at 1 HP with a golden shockwave.'
                      : '• صمود الحظ (1 HP): يمنحك فرصة للنجاة بـ 1 نقطة دم عند الضربة القاتلة حتى مرتين في المعركة مع موجة صدمة ذهبية.'}
                  </li>
                  <li>
                    {isEn
                      ? '• Blueprint & Ritual Bonus: LCK boosts material drops, lowers Forge/Dismantle costs, and raises Trait Ritual Success up to +24%.'
                      : '• العقد والطقوس: الحظ يرفع سقوط «بلورة الإيقاظ» و«جوهر الفراغ»، ويخفّض تكلفة الصياغة والتفكيك، ويرفع نجاح طقوس السمات حتى +24%.'}
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'elements_ritual' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-2">
                <div className="text-[#E6B85C] font-black text-sm">
                  {isEn ? '12 Elements & Law of Death' : 'مصفوفة العناصر الـ 12 وقانون المحرّمات'}
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? '6 Base Elements form 3 opposing pairs (Fire⇄Ice, Wind⇄Earth, Lightning⇄Water). Your Innate Affinity reduces Mana cost by 20% and boosts damage by +25%+, while its opposite costs +30% and deals -25%.'
                    : 'تتكون المصفوفة من 6 عناصر أساسية (3 أزواج متضادة) تمنحك خصم -20% استهلاك وضرر +25%+ لعنصرك الفطري مقابل +30% تكلفة و-25% ضرر للعنصر المضاد.'}
                </p>
                <p className="text-xs text-rose-200 leading-relaxed">
                  {isEn
                    ? '6 Forbidden Elements (Darkness, Light, Space, Time, Wood, Metal) can drop rarely in your Pure Random Birth/Ritual Lottery! Casting unauthorized Forbidden skills applies a heavy backlash penalty—balanced so it punishes reckless spam without instantly erasing your Soul Bar.'
                    : 'العناصر الستة النادرة/المحرمة (الظلام، النور، الفضاء، الزمن، الخشب، المعدن) قد تظهر بنسبة نادرة في القرعة العشوائية! استخدامها بدون تصريح يفرض استنزاف ارتداد واضحاً على الدم والروح لكنه متوازن ولا يدمّر حسابك فوراً.'}
                </p>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-purple-400/35 space-y-2">
                <div className="text-[#C084FC] font-black text-sm">
                  {isEn ? '100% Pure Random Lottery & 1 → 5 Traits' : 'قرعة 100% عشوائية وطقوس السمات الخماسية'}
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'All Innate Affinities are drawn 100% randomly across all 12 elements (never hand-picked!). Your LCK and Birth Soul shift Forbidden odds organically.'
                    : 'كل إيقاظ أو إعادة صياغة للسمة الفطرية يتم عبر قرعة عشوائية 100% عبر الـ 12 عنصراً دون اختيار يدوي، وتتأثر النسب بسمة الحظ ونوع روحك الفطرية.'}
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'To unlock Traits #2–#5 (up to Quintuple Zenith 5/5), visit the Ritual Altar inside the Affinity Matrix with Gold, rare materials, Mental Skills, and Blueprint Nodes.'
                    : 'لفتح السمات الإضافية (ثنائية ← خماسية 5/5)، نفّذ طقساً في مذبح الفطرة بعد جمع الذهب والمواد النادرة والمهارات الذهنية ولفائف العقد.'}
                </p>
              </div>
            </div>
          )}

          {tab === 'workbench' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/30 space-y-2">
                <div className="text-[#38BDF8] font-black text-sm">
                  {isEn ? 'Tab 1: Skill Blueprint Graph' : 'التبويب الأول: عقد المهارات الموحدة'}
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Every skill runs through the Single Unified Node Interpreter. Use the 3-Step Quick-Snap Bar (Root → Form → Kinetic/Stabilizer) or wire nodes freely on the Blueprint Canvas.'
                    : 'كل مهارات اللعبة تمر عبر مفسّر عقد موحّد. استخدم شريط الربط السريع من 3 خطوات (الجذر ← الشكل ← الحركية والمثبّت) أو اسحب واربط العقد يدوياً.'}
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Dismantle owned skills (cheaper with Eye of Truth & high LCK) to harvest their nodes, then fuse Blueprints with Stabilizers.'
                    : 'فكّك المهارات المملوكة (مع خصم «عين الحقيقة» والحظ) لاستخراج عقدها ودمجها بتركيبات جديدة.'}
                </p>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#E6B85C]/30 space-y-2">
                <div className="text-[#E6B85C] font-black text-sm">
                  {isEn ? 'Tab 2: Combat Stances & 15 Body Parts' : 'التبويب الثاني: عقد القتال و15 جزءاً جسدياً'}
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Compose your 3 Combat Stances by pairing 15 Body Parts with 13 Kinetic Modifiers and Mental Skill infusions.'
                    : 'ركّب وضعيات القتال الثلاث بدمج 15 جزءاً جسدياً مع 13 معدّلاً حركياً ولمسات المهارات الذهنية.'}
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Active Stances dynamically reshape Normal Attack reach, speed, guard break, and Heavy Stance Strike power.'
                    : 'الوضعية النشطة تغيّر فوراً مدى وسرعة «هجوم» وقدرة كسر الدفاع وضربات الوضعية الثقيلة.'}
                </p>
              </div>
            </div>
          )}

          {tab === 'world_death' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-2">
                <div className="flex items-center gap-2 text-[#34D399] font-black text-sm">
                  <Clock className="w-4 h-4" />
                  <span>{isEn ? '20,000m Etheria Atlas & Zone Death Laws' : 'أطلس إيثيريا (20,000م) وقانون الموت'}</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Fixed 20,000m world (~40% land / 60% ocean): 2 Continents, Central Subcontinent, 7 Rivers with bridges, 2 Volcanoes, 5 Forests, 100 fixed cities filled with living guards, merchants, families, and children.'
                    : 'عالم ثابت بقطر 20,000م (40% يابسة و60% محيط وبحار): قارتان وشبه قارة وسطى، 7 أنهار وجسور، بركانان، 5 غابات، و100 مدينة نابضة بالحياة والتجار والحراس والأطفال.'}
                </p>
                <p className="text-xs text-rose-200 leading-relaxed">
                  {isEn
                    ? 'Death Rules: Safe City = 0% loss · Trial Dungeons = 0% loss · Wilds/Bosses = Halves gained attributes above 1. Falling at Last Spark (all 8 stats = 1) triggers True Reset!'
                    : 'قانون الموت: المدن الآمنة والمغارات (0% خسارة)، البرية والزعماء تنصّف النقاط المكتسبة فوق 1، والسقوط عند الشرارة الأخيرة (كل السمات = 1) يعيد البطل من الصفر.'}
                </p>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/30 space-y-2">
                <div className="flex items-center gap-2 text-[#38BDF8] font-black text-sm">
                  <Monitor className="w-4 h-4" />
                  <span>{isEn ? 'Regional Drops, Chests, Bag & Performance' : 'غنائم الأقاليم الحصرية والصناديق والأداء'}</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Clearing Dungeons & defeating Regional or Secret Bosses now unlocks Region-Exclusive Gear and rare Blueprint Nodes alongside Gold, Gems, and Chests. Use Physical Bags (0 Mana) or upgrade Spatial Storage.'
                    : 'تطهير المغارات وهزيمة الزعماء الإقليميين والسريين يمنحك عتاداً حصرياً للإقليم وعُقد مهارات نادرة تلقائياً مع الذهب والصناديق. استعمل الحقائب المادية (0 مانا) أو وسّع المخزن الفراغي.'}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="landscape-modal-footer px-5 py-3 border-t border-white/10 bg-[#0B1325] flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-[#94A3B8] hidden sm:inline">
            {isEn ? 'Press Esc or click outside to close anytime' : 'اضغط Esc أو خارج النافذة للإغلاق في أي وقت'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="system-btn-primary min-h-[40px] px-5 py-2 rounded-lg text-xs font-black whitespace-nowrap shrink-0 cursor-pointer ms-auto"
          >
            {isEn ? 'Got It' : 'فهمت'}
          </button>
        </div>
      </div>
    </div>
  );
};
