import React, { useState } from 'react';
import { BookOpen, Compass, Shield, Sparkles, X } from 'lucide-react';
import type { AppLanguage, StarterBlessing } from '../types/game';
import { BUNDLED_IMAGES } from '../data/bundledAssets';
import { WORLD_MANA_STAMINA_LAWS } from '../data/worldLaws';

interface StoryPrologueModalProps {
  open: boolean;
  language?: AppLanguage;
  playerName: string;
  hasSeenIntro: boolean;
  onCompleteIntro: (blessing?: StarterBlessing) => void;
  onEnterOpenWorld?: () => void;
  onClose: () => void;
}

const CHAPTERS_AR = [
  {
    id: 1,
    badge: 'الفصل الأول · نداء البوابة السماوية',
    title: 'استدعاء بطل جديد إلى قارة إيثيريا',
    body: 'انشقّت سماء العالم القديم ببوابة ذهبية عابرة للأبعاد، واستُدعي روحُك إلى قارة «إيثيريا» الممزقة بين إشعاع الأثير وظلال الهاوية. تدخل هذا العالم كرحّال حقيقي يبدأ بسمات أساسية (1): بلا مرافق مجاني وبلا هبات جاهزة.',
    highlight:
      'ابدأ باستكشاف قارة إيثيريا المفتوحة سيراً: كل المدن والمباني والبوابات والأسرار تُكتشف من داخل القارة نفسها.',
  },
  {
    id: 2,
    badge: 'الفصل الثاني · القوانين الفيزيائية والطاقة',
    title: 'قوانين إيثيريا: المانا، الستامينا، المخزن، والخريطة',
    body: 'المراوغة والقفز والصدّ تستهلك الستامينا؛ بينما التعاويذ، وفتح المخزن الفراغي في القتال، ومهارة رسم الخريطة، واستدعاء الأرواح تستهلك المانا. يمكنك شراء حقائب مادية من المتجر لتفادي استهلاك المانا، كما تتفاعل العناصر (النار والصقيع والبرق والأرض) مع الماء والحمم.',
    highlight: `المخزن الفراغي (${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} مانا) · رسم الخريطة (${WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec} مانا/ث) · 0 مانا عند الإغلاق.`,
  },
];

const CHAPTERS_EN = [
  {
    id: 1,
    badge: 'Chapter I · Call of the Celestial Gate',
    title: 'Awakened Traveler of Etheria Continent',
    body: 'A golden dimensional rift tore open the skies of the old world, drawing your soul into Etheria. You begin as a true novice starting from base attributes of 1 — with no free handout blessing and no free companion.',
    highlight:
      'Step straight into the open continent of Etheria: safe cities, arenas, sealed dungeons, and secrets are all entered inside the world.',
  },
  {
    id: 2,
    badge: 'Chapter II · Energy, Elements & Dual Storage',
    title: 'The Laws of Etheria: Mana, Stamina & Logistics',
    body: 'Dodges and parries spend Stamina; spells, Field Spatial Storage, active Fog-of-War Cartography, and Spirit Summoning spend Mana. Buy Physical Bags for 0-Mana carry and exploit Elemental terrain reactions across Water and Magma.',
    highlight: `Field Spatial Rift (${WORLD_MANA_STAMINA_LAWS.spatialOpenMana} Mana) · Cartography (${WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec} Mana/s) · 0 Mana when sealed.`,
  },
];

export const StoryPrologueModal: React.FC<StoryPrologueModalProps> = ({
  open,
  language = 'ar',
  playerName,
  hasSeenIntro,
  onCompleteIntro,
  onEnterOpenWorld,
  onClose,
}) => {
  const isEn = language === 'en';
  const [step, setStep] = useState<number>(0);

  if (!open) return null;

  const chapters = isEn ? CHAPTERS_EN : CHAPTERS_AR;
  const isLastStep = step >= chapters.length - 1;
  const chapter = chapters[step] || chapters[0];

  const handleConfirm = (enterWorld: boolean) => {
    onCompleteIntro();
    onClose();
    if (enterWorld) {
      onEnterOpenWorld?.();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811]/90 backdrop-blur-md flex flex-col p-2 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Etheria World Codex & Prologue' : 'مقدمة وقوانين قارة إيثيريا'}
    >
      <div className="m-auto w-full max-w-4xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl shadow-2xl overflow-hidden">
        {/* Banner */}
        <div className="relative h-32 sm:h-48 landscape-phone-story-banner bg-[#0B1120] overflow-hidden shrink-0">
          <img
            src={BUNDLED_IMAGES.storyAwakening}
            alt={isEn ? 'Etheria Summoning Gate' : 'بوابة استدعاء إيثيريا'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1422] via-[#0D1422]/45 to-transparent" />
          <div className="absolute top-2.5 sm:top-3 inset-x-3 sm:inset-x-4 flex items-center justify-between">
            <span className="px-2.5 sm:px-3 py-1 rounded-lg bg-[#0A0F1A]/80 border border-[#E6B85C]/40 text-[11px] sm:text-xs font-bold text-[#E6B85C] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {isEn ? `Chronicles of Etheria · ${playerName}` : `سِفر قوانين إيثيريا · ${playerName}`}
              </span>
            </span>
            {hasSeenIntro && (
              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? 'Close story' : 'إغلاق القصة'}
                className="p-2 rounded-lg bg-[#0A0F1A]/80 hover:bg-[#16223A] border border-white/15 text-[#CBD5E1] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="absolute bottom-2.5 sm:bottom-3 inset-x-4 sm:inset-x-5 flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold text-[#7DD3FC]">
              {chapter.badge}
            </span>
            <div className="flex items-center gap-1.5">
              {chapters.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setStep(idx)}
                  aria-label={isEn ? `Chapter ${idx + 1}` : `الفصل ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    step === idx ? 'w-7 bg-[#E6B85C]' : 'w-2 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 sm:space-y-5">
          <div className="space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
              {chapter.title}
            </h2>
            <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
              {chapter.body}
            </p>
            <div className="p-3.5 rounded-xl bg-[#0B1220] border border-[#38BDF8]/30 text-xs sm:text-sm font-semibold text-[#7DD3FC] flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#E6B85C] shrink-0" />
              <span>{chapter.highlight}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="landscape-modal-footer flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 border-t border-white/10 bg-[#0B1220]/95 shrink-0">
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="px-4 py-2 text-xs font-semibold text-[#CBD5E1] bg-[#141F35] hover:bg-[#1D2D4C] border border-white/10 rounded-xl cursor-pointer"
              >
                {isEn ? 'Back' : 'السابق'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isLastStep ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(chapters.length - 1, s + 1))}
                className="px-5 py-2 text-xs sm:text-sm font-bold text-[#0A0F1A] bg-[#E6B85C] hover:bg-[#F5D076] rounded-xl flex items-center gap-2 cursor-pointer shadow-md"
              >
                <span>{isEn ? 'Continue' : 'متابعة'}</span>
                <Shield className="w-4 h-4" />
              </button>
            ) : (
              <>
                {!hasSeenIntro && (
                  <button
                    type="button"
                    onClick={() => handleConfirm(false)}
                    className="px-4 py-2 text-xs font-bold text-[#CBD5E1] bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl cursor-pointer"
                  >
                    {isEn ? 'Command Hub' : 'لوحة القيادة'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleConfirm(Boolean(onEnterOpenWorld))}
                  className="px-5 py-2 text-xs sm:text-sm font-bold text-[#0A0F1A] bg-gradient-to-r from-[#E6B85C] to-[#F5D076] hover:brightness-105 rounded-xl flex items-center gap-2 cursor-pointer shadow-lg"
                >
                  <Compass className="w-4 h-4" />
                  <span>
                    {hasSeenIntro
                      ? isEn
                        ? 'Enter Etheria World'
                        : 'دخول قارة إيثيريا'
                      : isEn
                      ? 'Step Into Etheria Continent'
                      : 'دخول قارة إيثيريا الآن'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
