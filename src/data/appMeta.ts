import type { AppLanguage } from '../types/game';

/**
 * Release Version Convention:
 * - Increment by +0.001 on every subsequent public build/release (e.g., V0.007 -> V0.008 -> V0.009).
 */
export const APP_VERSION = 'V0.008';
export const APP_VERSION_STEP = 0.001;

export interface AppAboutInfo {
  version: string;
  title: string;
  tagline: string;
  summary: string;
  highlights: string[];
  controlsTip: string;
}

export function getAppAboutInfo(lang: AppLanguage): AppAboutInfo {
  if (lang === 'en') {
    return {
      version: APP_VERSION,
      title: 'Arena of Heroes — Etheria Chronicles',
      tagline: 'Browser 3D Action RPG & Streamed Open-World Continent',
      summary:
        'Step into the fixed 20,000m Etheria Master World (2 Continents, Central Subcontinent, 7 Rivers, 5 Forests, 100 Cities). Master the uncapped 4-Bar Energy Cascade (Blood, Stamina, Mana, Soul), awaken your 12-Element Affinity, train 24 Mental Skills, and compose custom 28-Node Martial Combos.',
      highlights: [
        '4 Dynamic Uncapped Bars & Cosmic Cascade: Blood, Stamina, Mana, and Soul with Vitality Root bridging & Paralysis risk.',
        '12-Element Matrix & Law of Death: Luck-driven Innate Affinity roll, opposing element weakness, and lethal Forbidden backlash.',
        '24 Mental Skills & 28 Martial Node Composer: Combine 15 Body Parts × 13 Kinetic Modifiers with Frame Cancel & Aura Mastery.',
        'Zone-Aware Death Rules & Dual 3D Engine: Safe cities (0% loss), Trial Dungeons (awaken), Wilds (half-core), WebGL + Canvas2D.',
      ],
      controlsTip:
        'Desktop: WASD/Arrows move · LMB/J Attack · RMB/E Heavy · Space Jump · Shift Dodge · Q/R/Z/X Skills · [5] Switch Stance · O Eye of Truth · P Mana Breathing · M Map.',
    };
  }

  return {
    version: APP_VERSION,
    title: 'ميدان الأبطال — أسفار إيثيريا',
    tagline: 'لعبة أكشن RPG ثلاثية الأبعاد على المتصفح بعالم مفتوح متدفق',
    summary:
      'ادخل أطلس إيثيريا المفتوح (20,000 متر · قارتان وشبه قارة و7 أنهار و100 مدينة) كرحّال يشق طريقه من الصفر. أتقن نظام الـ 4 أشرطة غير المحدود (الدم، التحمل، المانا، الروح)، أيقظ عنصرك الفطري من مصفوفة الـ 12 عنصراً، طوّر 24 مهارة ذهنية، وركّب حركاتك القتالية بمحرك العقد.',
    highlights: [
      'الأشرطة الـ 4 والاستنزاف التعاقبي: الدم والتحمل والمانا والروح بالميزان الكوني مع جذر تعويض الحياة وخطر الشلل التام.',
      'مصفوفة الـ 12 عنصراً وقانون الموت: محرك الحظ الفطري للسمة الأساسية، ضدها الضعيف، وعقوبة استنزاف الدم والروح للمحرمات.',
      '24 مهارة ذهنية ومحرك العقد القتالية (28 آلية): ادمج 15 جزءاً جسدياً × 13 معدّلاً حركياً مع إلغاء الإطارات ومهارة الهالة.',
      'قانون الموت المرن ومحرك ثنائي: القرى الآمنة (0% خسارة)، دنجونز عهد البعث، البراري (تنصيف النقاط)، وWebGL + Canvas2D.',
    ],
    controlsTip:
      'الحاسوب: WASD/الأسهم للحركة · الأيسر/J هجوم · الأيمن/E ثقيلة · Space قفز · Shift مراوغة · [5] مغير وضعية الحركة · O عين الحقيقة · P تنفس المانا · M الخريطة.',
  };
}
