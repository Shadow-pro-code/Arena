import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Crown,
  Gamepad2,
  HelpCircle,
  Monitor,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import type { AppLanguage } from '../types/game';

interface QuickGuideModalProps {
  isOpen: boolean;
  language: AppLanguage;
  onClose: () => void;
}

type GuideTab = 'controls' | 'modes' | 'progression' | 'performance';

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
      label: isEn ? 'Controls & Combat' : 'التحكم والقتال',
      icon: <Gamepad2 className="w-4 h-4" />,
    },
    {
      id: 'modes',
      label: isEn ? 'Arenas, Dungeons & World' : 'الحلبات والمغارات والعالم',
      icon: <Compass className="w-4 h-4" />,
    },
    {
      id: 'progression',
      label: isEn ? 'Companion & Giant Grid' : 'المرافق والشبكة والمتجر',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      id: 'performance',
      label: isEn ? 'Display & FPS Tuning' : 'الأداء والجرافيك',
      icon: <Monitor className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/35 bg-[#080E1B]/95 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="landscape-modal-header flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10 bg-[#0B1325]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/35 flex items-center justify-center text-[#38BDF8] shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white truncate">
                {isEn ? 'Arena of Heroes — Field Manual' : 'دليل الميدان السريع — ميدان الأبطال'}
              </h2>
              <p className="landscape-modal-subtitle text-xs text-[#94A3B8] truncate">
                {isEn
                  ? 'Combat mechanics, slow-motion skill swap, dungeons, companion AI & graphics tuning'
                  : 'آليات القتال، التبديل البطيء للمهارات، المغارات، المرافق، وضبط الرسوميات'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close guide' : 'إغلاق الدليل'}
            className="w-9 h-9 rounded-lg border border-white/10 bg-white/5 hover:bg-white/15 text-[#CBD5E1] flex items-center justify-center shrink-0 transition-colors"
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
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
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
                  <span>{isEn ? 'PC Core Controls' : 'أزرار الحاسوب الأساسية'}</span>
                </div>
                <ul className="space-y-1.5 text-xs leading-relaxed">
                  <li>
                    <strong className="text-white font-mono">W A S D</strong> —{' '}
                    {isEn ? 'Camera-relative 360° movement' : 'الحركة الحرة المرتبطة باتجاه الكاميرا'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">Space / Shift / C</strong> —{' '}
                    {isEn
                      ? 'Free Jump (+ air control), Dodge Roll, Sprint'
                      : 'قفز حر (+ تحكم هوائي)، مراوغة، وركض سريع'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">J (LMB) / E (RMB) / F</strong> —{' '}
                    {isEn
                      ? 'Light Combo, Heavy Strike, Guard & Perfect Parry'
                      : 'ضربة متتالية، ضربة ثقيلة، صدّ دفاعي أو صدّ مثالي'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">Q / R / Z / X</strong> —{' '}
                    {isEn ? 'Active Skills 1–4 (Deck 1 or Deck 2)' : 'تفعيل المهارات 1–4 من الطقم النشط'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">B / N / T</strong> —{' '}
                    {isEn
                      ? 'Slow-Mo Skill Swap, Swap Skill Deck (1↔2), Target Lock-On'
                      : 'نافذة التبديل البطيء، تبديل الطقم (1↔2)، تثبيت الهدف'}
                  </li>
                  <li>
                    <strong className="text-white font-mono">G / M / V / H / 1–4</strong> —{' '}
                    {isEn
                      ? 'Interact, Interactive World Map, Camera View, Zen HUD, Potions'
                      : 'التفاعل/الكنوز، الخريطة التفاعلية، الكاميرا، وضع الهدوء، الجرعات'}
                  </li>
                </ul>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#F59E0B]/25 space-y-2.5">
                <div className="flex items-center gap-2 text-[#FBBF24] font-black text-sm">
                  <Shield className="w-4 h-4" />
                  <span>{isEn ? 'Tactical Combat Rules' : 'قواعد القتال التكتيكية'}</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed">
                  <li>
                    {isEn
                      ? 'Dodge-Chain Strike: Press Attack immediately after Dodging for a spinning lunge with +15% damage and higher crit rate.'
                      : 'سلسلة المراوغة: اضغط الهجوم فور المراوغة لتنفيذ ضربة اندفاع دائرية بضرر +15% وفرصة حاسمة أعلى.'}
                  </li>
                  <li>
                    {isEn
                      ? 'Slow-Mo Quick Swap [B]: Slows non-PvP combat to 4% time speed using limited regenerating charges so you can swap skills cleanly mid-fight.'
                      : 'التبديل البطيء [B]: يبطئ الزمن إلى 4% في اللعب الفردي لتبديل المهارات بأمان، ويعتمد على شحنات متجددة لمنع الاستغلال.'}
                  </li>
                  <li>
                    {isEn
                      ? 'Mental Overclock Skill: Unlocked with INT/SPR investment — temporarily slows enemy time for tactical superiority with per-wave caps.'
                      : 'مهارة تسريع الإدراك الذهني: تُفتح بمتطلبات الذكاء والروح وتمنح تفوقاً زمنياً محدود الاستخدام في كل موجة.'}
                  </li>
                  <li>
                    {isEn
                      ? 'Mobile Mode: Dedicated touch joystick & action buttons appear only when Mobile mode is active; Desktop keeps a clean bottom tactical bar.'
                      : 'وضع الهاتف مقابل الحاسوب: أزرار اللمس تظهر فقط في وضع الهاتف، بينما يعرض الحاسوب شريط إشعارات وجرعات نظيفاً أسفل الشاشة.'}
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'modes' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-2">
                <div className="flex items-center gap-2 text-[#E6B85C] font-black text-sm">
                  <Crown className="w-4 h-4" />
                  <span>{isEn ? 'In-World Arena Portals & 1–3★ Mastery' : 'بوابات الحلبات الحية ونجوم الإتقان'}</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Arenas are entered directly through physical Arena Portals located across Etheria Continent. Clearing a 5-wave trial + Sovereign Boss earns 1–3 Mastery Stars and unlocks Endless Mode for that portal.'
                    : 'تُفتح الحلبات عبر بوابات فعلية موزعة في أقاليم قارة إيثيريا. إنهاء التحدي (5 موجات + الزعيم) يمنحك 1 إلى 3 نجوم إتقان ويفتح وضع البقاء اللانهائي لتلك البوابة.'}
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Follow illuminated road torches radiating from Haven Sanctuary to locate Safe Cities, regional Arena Portals, and hidden Temple ruins.'
                    : 'اتبع المشاعل المضيئة الخارجة من مدينة الملاذ الآمنة للوصول إلى المدن الآمنة وبوابات الحلبات والأقاليم البعيدة.'}
                </p>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#A855F7]/30 space-y-2">
                <div className="flex items-center gap-2 text-[#C084FC] font-black text-sm">
                  <Compass className="w-4 h-4" />
                  <span>{isEn ? 'Sealed 4-Chamber Dungeons & Cartography' : 'المغارات المختومة ورسم الخريطة'}</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Approach sealed Dungeon Gates inside Etheria with Level and Dungeon Seal requirements to enter 4-chamber runs across Normal, Heroic, and Mythic difficulties.'
                    : 'اقترب من بوابات المغارات المختومة في إيثيريا ومعك أختام الدخول والمستوى المطلوب لخوض 4 غرف قتالية بصعوبات عادي أو بطولي أو أسطوري.'}
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {isEn
                    ? 'Press [M] to toggle Cartography (reveals unexplored continent sectors at low Mana upkeep), place custom map pins, or fast-travel to discovered Waystones.'
                    : 'اضغط [M] لتفعيل مهارة رسم الخريطة أثناء الاستكشاف، وضع علاماتك الخاصة، أو الانتقال الفوري بين أحجار الانتقال المكتشفة.'}
                </p>
              </div>
            </div>
          )}

          {tab === 'progression' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-2">
                <div className="flex items-center gap-2 text-[#34D399] font-black text-sm">
                  <Users className="w-4 h-4" />
                  <span>{isEn ? 'Mercenary Contracts & Spirit Summons' : 'عقود المرتزقة واستدعاء الأرواح'}</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Companions are never free at start: hire a fixed Guild Mercenary (0 Mana combat upkeep) or form an Ether Spirit Summon pact (requires INT/SPR ≥ 4; costs 28 Mana to summon). Upgrade Bond Tiers (1–5) and switch tactical orders live in battle.'
                    : 'المرافق ليس مجانياً: استأجر مرتزقاً من النقابة بالذهب (0 مانا صيانة) أو أبرم ميثاق استدعاء روح أثيرية (يتطلب ذكاء/روح ≥ 4 ويستهلك 28 مانا عند الاستدعاء). طوّر مستوى الرابط (1–5) ووجّه أوامر القتال مباشرة.'}
                </p>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/30 space-y-2">
                <div className="flex items-center gap-2 text-[#38BDF8] font-black text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>{isEn ? 'Unified Store, 33-Node Constellation & Paid Respec' : 'المتجر الموحد، الشبكة العملاقة، وإعادة التوزيع'}</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'All purchases (Weapons, Armor Sets, Skills, Runes, Slots, Consumables, Crafting) are centralized inside the Unified Store. The Forge focuses on Hero/Companion building, Dual Skill Decks, Fusion, and the 33-node Pan & Zoom Constellation.'
                    : 'تم توحيد كل المشتريات (أسلحة، دروع، مهارات، رنّات، خانات، جرعات، صياغة) داخل المتجر الموحد، بينما يتفرغ مصمم الأفتار للبناء والتخصيص، أطقم المهارات المزدوجة، والدمج، والشبكة العملاقة (33 عقدة قابلة للسحب والتكبير).'}
                </p>
                <p className="text-xs text-[#FBBF24] leading-relaxed">
                  {isEn
                    ? 'Note: Resetting Stats or Skill Network Nodes costs a fair Gold fee scaling with your progress.'
                    : 'ملاحظة: إعادة توزيع نقاط السمات أو نقاط شبكة المهارات تتطلب رسماً موزوناً من الذهب يتناسب مع تقدمك.'}
                </p>
              </div>
            </div>
          )}

          {tab === 'performance' && (
            <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-3">
              <div className="flex items-center gap-2 text-[#38BDF8] font-black text-sm">
                <Monitor className="w-4 h-4" />
                <span>{isEn ? 'Optimization & Engine Options' : 'ضبط الأداء وجودة الرسوم'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="font-bold text-white mb-1">
                    {isEn ? 'Dual Engine (WebGL 2 / Canvas2D)' : 'محرك ثنائي (WebGL 2 و Canvas2D)'}
                  </div>
                  <p className="text-[#94A3B8]">
                    {isEn
                      ? 'Auto selects hardware WebGL when available for dynamic lights, procedural textures & shadows, or falls back to ultra-light Canvas2D on older GPUs.'
                      : 'الوضع التلقائي يختار WebGL مع بطاقة رسومية فعلية للإضاءة والظلال، أو المحرك الخفيف Canvas2D لسلاسة مضمونة على كل الأجهزة.'}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="font-bold text-white mb-1">
                    {isEn ? 'Display & Audio Sliders' : 'منزلقات العرض والإطارات والصوت'}
                  </div>
                  <p className="text-[#94A3B8]">
                    {isEn
                      ? 'Tune Resolution Scale (0.6×–1.5×), FOV, Camera Distance, Bloom, Particles, 30/60/120 FPS Cap, and separate SFX / Ambient volumes from Display & Settings.'
                      : 'اضبط دقة التصيير (0.6× إلى 1.5×)، زاوية الرؤية، مسافة الكاميرا، التوهج، الجسيمات، حد الإطارات 30/60/120، ومستوى المؤثرات والأجواء من نافذة الإعدادات.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="landscape-modal-footer px-5 py-3 border-t border-white/10 bg-[#0B1325] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="system-btn-primary px-5 py-2 rounded-lg text-xs font-black whitespace-nowrap shrink-0"
          >
            {isEn ? 'Got It' : 'فهمت'}
          </button>
        </div>
      </div>
    </div>
  );
};
