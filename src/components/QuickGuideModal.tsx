import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Flame,
  Gamepad2,
  HelpCircle,
  Monitor,
  Shield,
  Sparkles,
  Swords,
  Workflow,
  X,
} from 'lucide-react';
import type { AppLanguage } from '../types/game';

interface QuickGuideModalProps {
  isOpen: boolean;
  language: AppLanguage;
  onClose: () => void;
}

type GuideTab = 'controls' | 'cascade_lck' | 'elements_ritual' | 'workbench' | 'world_death';

export const QuickGuideModal: React.FC<QuickGuideModalProps> = ({
  isOpen,
  language,
  onClose,
}) => {
  const [tab, setTab] = useState<GuideTab>('controls');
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
      id: 'controls',
      label: isEn ? 'Decks, Stances & Controls' : 'التحكم والأطقم والوضعيات',
      icon: <Gamepad2 className="w-4 h-4" />,
    },
    {
      id: 'cascade_lck',
      label: isEn ? '4-Bar Cascade & LCK' : 'الطاقة الرباعية والحظ',
      icon: <Shield className="w-4 h-4" />,
    },
    {
      id: 'elements_ritual',
      label: isEn ? '12 Elements & 5 Traits' : 'العناصر الـ 12 والسمات الخماسية',
      icon: <Flame className="w-4 h-4" />,
    },
    {
      id: 'workbench',
      label: isEn ? 'Unified Node Workbench' : 'محرر العقد الموحد',
      icon: <Workflow className="w-4 h-4" />,
    },
    {
      id: 'world_death',
      label: isEn ? 'Continent, Death & FPS' : 'القارة والموت والأداء',
      icon: <Compass className="w-4 h-4" />,
    },
  ];

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90%] landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/35 bg-[#080E1B]/95 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="landscape-modal-header flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10 bg-[#0B1325]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/35 flex items-center justify-center text-[#38BDF8] shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white truncate">
                {isEn ? 'Etheria Field Manual — Complete Core Guide' : 'دليل الميدان الشامل — قوانين إيثيريا والنظام القتالي'}
              </h2>
              <p className="landscape-modal-subtitle text-xs text-[#94A3B8] truncate">
                {isEn
                  ? 'Unified Node Engine, 4–6 Combat Decks, Combat Stances, LCK Survival & 1–5 Trait Rituals'
                  : 'محرك العقد الموحد، أطقم القتال (4–6)، الوضعيات، الحظ المصيري، وطقوس السمات الخماسية'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close guide' : 'إغلاق الدليل'}
            className="w-9 h-9 rounded-lg border border-white/10 bg-white/5 hover:bg-white/15 text-[#CBD5E1] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="landscape-modal-tabs flex items-center gap-1.5 px-5 py-3 border-b border-white/10 bg-[#0A1120] overflow-x-auto no-scrollbar">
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

        <div className="landscape-modal-body flex-1 overflow-y-auto p-5 space-y-4 text-sm text-[#CBD5E1]">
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
                      ? 'Attack (fixed button name; motion reshapes by active Stance), Stance Heavy Strike, Guard & Perfect Parry'
                      : 'زر الهجوم (ثابت الاسم ويتغير محتواه بالوضعية)، ضربة الوضعية الثقيلة، والصدّ المثالي'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">Q / R / Z / X</strong> —{' '}
                    {isEn ? 'Cast Active Skills 1–4 from the equipped Combat Deck' : 'تفعيل المهارات 1–4 من الطقم القتالي النشط'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">B / N / T / 5</strong> —{' '}
                    {isEn
                      ? 'Quick Swap (Decks + Stances + Slow-Mo 4%), Cycle Combat Decks (4–6), Lock-On, Switch Stance'
                      : 'التبديل السريع [B] (الأطقم والوضعيات بتباطؤ 4%)، تبديل الطقم [N]، تثبيت الهدف [T]، تغيير الوضعية [5]'}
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
                  <span>{isEn ? '4–6 Combat Decks & Unified Quick Swap' : 'أطقم القتال (4–6) ووضعيات القتال داخل التبديل'}</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed">
                  <li>
                    {isEn
                      ? 'You start with 4 distinct Combat Decks (Vanguard, Arcane Storm, Mobility, Support) and can craft up to 6 Decks in the Arsenal or inside In-Combat Quick Swap [B].'
                      : 'تبدأ بـ 4 أطقم قتالية جاهزة ويمكنك توسيعها حتى 6 أطقم من الترسانة أو مباشرة من شاشة التبديل التكتيكي [B].'}
                  </li>
                  <li>
                    {isEn
                      ? 'Every Deck binds a Combat Stance (1–3). Switching Decks automatically adopts its bound Stance, and changing your Stance inside Quick Swap reshapes both Attack and the Stance Strike button without adding HUD clutter!'
                      : 'كل طقم يرتبط بوضعية قتال خاصة (1–3)، واختيار الوضعية يتم بسلاسة داخل قائمة التبديل دون إزدحام أزرار الواجهة؛ مع بقاء زر «هجوم» باسمه الثابت وتغيّر زر الوضعية باسم الوضعية النشطة.'}
                  </li>
                  <li>
                    {isEn
                      ? 'On Mobile Touch: Hold or swipe the Stance Strike button to cycle Stances, or open Swap to pick any Deck & Stance.'
                      : 'على الهاتف: اضغط مطولاً أو اسحب على زر الوضعية لتبديلها بسرعة، أو افتح «تبديل» لاختيار الطقم والوضعية بحرية.'}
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
                    ? 'Exact Cosmic Ratio: 1 Mana = 10 Stamina · 1 Blood = 10 Mana · 1 Soul = 10,000 Blood.'
                    : 'الميزان الكوني الثابت: 1 مانا = 10 تحمل · 1 دم = 10 مانا · 1 روح = 10,000 دم.'}
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Without Vitality Root, hitting 0 Stamina triggers 3.0s Total Paralysis. With Vitality Root active, energy cascades smoothly from Stamina -> Mana -> Blood -> Soul!'
                    : 'بدون «جذر تعويض الحياة» يؤدي نفاد التحمل لـ 0 إلى شلل تام 3.0 ثوانٍ. عند تفعيل الجذر يتدفق الاستنزاف تلقائياً من التحمل ← المانا ← الدم ← الروح دون توقف.'}
                </p>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#E6B85C]/30 space-y-2">
                <div className="text-[#FDE047] font-black text-sm">
                  {isEn ? 'Impactful Luck (LCK) Laws' : 'قوانين تأثير الحظ الحقيقي (LCK)'}
                </div>
                <ul className="space-y-1.5 text-xs leading-relaxed">
                  <li>
                    {isEn
                      ? '• Lethal Survival (1 HP): High LCK grants up to 2 miracles per battle to survive a fatal hit at 1 HP with a golden shockwave.'
                      : '• صمود الحظ (1 HP): يمنحك فرصة للنجاة بـ 1 نقطة دم عند الضربة القاتلة حتى مرتين في المعركة مع موجة صدمة ذهبية.'}
                  </li>
                  <li>
                    {isEn
                      ? '• Rare Materials & Chests: LCK boosts chest rewards and drops rare Awakening Crystals & Void Essence needed for Trait Rituals.'
                      : '• الصناديق والمواد النادرة: الحظ يضاعف الغنائم ويزيد فرص سقوط «بلورة الإيقاظ» و«جوهر الفراغ» اللازمة للطقوس.'}
                  </li>
                  <li>
                    {isEn
                      ? '• Blueprint & Ritual Discount: LCK >= 25 softly stabilizes multi-branch Blueprints, cuts Forge/Dismantle Gold fees, and boosts Trait Ritual Success up to +24%.'
                      : '• العقد والطقوس: الحظ ≥ 25 يخفّض تكلفة صياغة وتفكيك العقد ويمنح تثبيتاً لطيفاً للمخططات ويرفع نجاح طقوس السمات.'}
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'elements_ritual' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-2">
                <div className="text-[#E6B85C] font-black text-sm">
                  {isEn ? '12 Elements & Law of Death' : 'مصفوفة العناصر الـ 12 وقانون الموت'}
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? '6 Base Elements form 3 opposing pairs (Fire⇄Ice, Wind⇄Earth, Lightning⇄Water). Your Innate Affinity reduces Mana cost by 20% and boosts damage by +25%+, while its opposite costs +30% and deals -25%.'
                    : 'تتكون المصفوفة من 6 عناصر أساسية (3 أزواج متضادة) تمنحك خصم -20% استهلاك وضرر +25%+ لعنصرك الفطري مقابل عقوبة +30% تكلفة و-25% ضرر للعنصر المضاد.'}
                </p>
                <p className="text-xs text-rose-300 leading-relaxed">
                  {isEn
                    ? '6 Forbidden Elements (Shadow, Light, Time, Space, Soul, Gravity) trigger the Law of Death (severe Blood + Soul drain) unless authorized via Rituals or the Mental Tree.'
                    : 'العناصر الستة المحرمة (الظل، النور، الزمن، الفضاء، الروح، الجاذبية) تفعّل «قانون الموت» وتستنزف الدم والروح عند إلقائها بدون تصريح ذهني أو طقس.'}
                </p>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-purple-400/35 space-y-2">
                <div className="text-[#C084FC] font-black text-sm">
                  {isEn ? 'Innate Lock & 1 → 5 Trait Rituals' : 'ثبات الفطرة وطقوس السمات (أحادية ← خماسية)'}
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Your Innate Affinity locks permanently once your hero is born (no free rerolls). To reforge or awaken Dual, Triple, Quad, or Quintuple Traits (up to 5/5), visit the Ritual Altar inside the Affinity Matrix.'
                    : 'السمة الفطرية تثبت بعد إنشاء الشخصية ولا تُغيّر عشوائياً؛ لتغييرها أو إيقاظ سمة ثنائية أو ثلاثية أو رباعية أو خماسية (حتى 5 سمات)، نفّذ طقساً في مذبح الفطرة.'}
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Every tier demands Gold, rare gathered materials (Herbs, Ores, Crystals, Awakening Crystals, Void Essence), Mental Skills, Blueprint Scroll knowledge, Character Stats, and carries real backlash risk.'
                    : 'كل مرتبة تتطلب ذهباً ومواد نادرة (أعشاب، خامات، بلورات، بلورة إيقاظ، جوهر فراغ)، مهارات ذهنية، عقد لفائف، مستوى وسمات عالية، ومخاطرة ارتداد حقيقية.'}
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
                    ? 'Every skill in the game runs through the Single Unified Node Interpreter. Use the 3-Step Quick-Snap Bar (Root → Form → Kinetic/Stabilizer) for instant assembly, or drag & wire Blueprint nodes freely.'
                    : 'كل مهارات اللعبة تمر عبر مفسّر عقد موحّد. استخدم شريط الربط السريع من 3 خطوات (الجذر ← الشكل ← الحركية والمثبّت) أو اسحب واربط العقد يدوياً على اللوحة.'}
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Dismantle owned skills with Gold (+ Eye of Truth discount) to extract their Root/Form/Trait nodes, and Merge two skill Blueprints—remembering to wire a Stabilizer for Forbidden or multi-root graphs.'
                    : 'فكّك المهارات المملوكة بالذهب (مع خصم «عين الحقيقة» والحظ) لاستخراج عقدها، وادمج مخططين مع ربط «مُثبّت» عند مزج العناصر المتقدمة.'}
                </p>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#E6B85C]/30 space-y-2">
                <div className="text-[#E6B85C] font-black text-sm">
                  {isEn ? 'Tab 2: Combat Stances & Movement' : 'التبويب الثاني: عقد القتال والوضعيات'}
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Inside the same Unified Workbench, Tab 2 composes your 3 Combat Stances by pairing Body Parts (1–15) with Kinetic Modifiers (1–13) and optional Mental Skill infusions.'
                    : 'داخل نفس المحرر الموحد، التبويب الثاني يصيغ وضعيات القتال الثلاث بدمج أجزاء الجسد (1–15) مع المحركات الحركية (1–13) ولمسات المهارات الذهنية.'}
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Your active Stance dynamically transforms Normal Attack speed/knockback/360° reach AND Heavy Stance Strike power!'
                    : 'الوضعية النشطة تغيّر فوراً سرعة وهندسة «هجوم» وضربات الوضعية الثقيلة دون الحاجة لأي أزرار إضافية.'}
                </p>
              </div>
            </div>
          )}

          {tab === 'world_death' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-2">
                <div className="text-[#34D399] font-black text-sm">
                  {isEn ? '20,000m Etheria Master Atlas & Zone Death Laws' : 'أطلس إيثيريا (20,000م) وقوانين الموت'}
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Fixed 20,000m diameter world (~314.2 km², 40% land / 60% ocean & inner seas): 2 Continents, Central Subcontinent (9 starter regions), 7 Rivers with bridges, 2 Volcanoes, 5 Forests (Elves & Fairies), 1 Empire + 3 Kingdoms, and 100 fixed cities.'
                    : 'عالم ثابت بقطر 20,000م (~314.2 كم² · 40% يابسة و60% محيط وبحار): قارتان وشبه قارة وسطى (9 أقاليم)، 7 أنهار وجسور، بركانان، 5 غابات (إلف وجنيات)، إمبراطورية و3 ممالك و100 مدينة.'}
                </p>
                <p className="text-xs text-rose-200 leading-relaxed">
                  {isEn
                    ? 'Death Rules: Safe City = 0% loss · Dungeon Oath = 0% loss · Wilds/Bosses = Halves gained attributes above 1. Dying at all-1 Last Spark triggers True Reset!'
                    : 'قانون الموت: المدينة الآمنة والمغارات (0% خسارة)، أما البرية والزعماء فتنصّف النقاط المكتسبة فوق 1، والسقوط عند الشرارة الأخيرة (كل السمات = 1) يعيد البطل من الصفر!'}
                </p>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/30 space-y-2">
                <div className="flex items-center gap-2 text-[#38BDF8] font-black text-sm">
                  <Monitor className="w-4 h-4" />
                  <span>{isEn ? 'Bag vs Spatial Storage & Performance' : 'الحقيبة والمخزن الفراغي وضبط الأداء'}</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Physical Bag slots require 0 Mana; Spatial Storage holds larger m³ volumes at a slight Mana fee. Choose Auto/WebGL/Canvas2D and tune resolution scale (0.6×–1.5×) and FPS cap in Display Settings.'
                    : 'الحقيبة المادية لا تستهلك مانا، بينما المخزن الفراغي يمنح سعة أكبر (م³) مقابل كلفة مانا رمزية. يمكنك اختيار WebGL أو Canvas2D وتعديل دقة التصيير من الإعدادات.'}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="landscape-modal-footer px-5 py-3 border-t border-white/10 bg-[#0B1325] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="system-btn-primary px-5 py-2 rounded-lg text-xs font-black whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isEn ? 'Got It' : 'فهمت'}
          </button>
        </div>
      </div>
    </div>
  );
};
