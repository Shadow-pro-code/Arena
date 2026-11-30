import type { AppLanguage } from '../types/game';

/**
 * Release Version Convention:
 * - Current release starts at V0.007.
 * - Increment by +0.001 on every subsequent public build/release (e.g., V0.007 -> V0.008 -> V0.009).
 */
export const APP_VERSION = 'V0.007';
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
        'Step into the seamless 14,000m Etheria Continent as a wandering hero. Explore safe cities, gather resources, clear cursed dungeons, craft fused elemental skills, bond with a tactical companion, and customize your controls for both desktop and mobile play.',
      highlights: [
        'Dual 3D Engine: Hardware WebGL 1/2 with dynamic resolution scaling + lightweight Canvas2D fallback.',
        '9 Seamless Regions, 4 Sacred Trial Temples, Guild Contracts, Blacksmithing, and PvP Arenas.',
        'Skill Constellation & Element Fusion: Combine active powers, runes, and two rapid combat decks.',
        'Full Mobile & Landscape Touch Customizer with drag-to-arrange controls, floating stick, and hand swap.',
      ],
      controlsTip:
        'Desktop: WASD/Arrows move · LMB/J Attack · RMB/E Heavy · Space Jump · Shift Dodge · Q/R/Z/X Skills · M Map · Esc Pause.',
    };
  }

  return {
    version: APP_VERSION,
    title: 'ميدان الأبطال — أسفار إيثيريا',
    tagline: 'لعبة أكشن RPG ثلاثية الأبعاد على المتصفح بعالم مفتوح متدفق',
    summary:
      'ادخل قارة إيثيريا المفتوحة (14,000 متر ببث القطاعات) كرحّال يشق طريقه من الصفر. استكشف المدن الآمنة، اجمع الموارد، اقتحم المغارات الملعونة، ادمج المهارات العنصرية، تعاقد مع مرافق قتالي، وخصّص أزرار اللعب للحاسوب أو الهاتف بالوضع الذي يريحك.',
    highlights: [
      'محرك ثنائي مرن: WebGL 1/2 ثلاثي الأبعاد بدقة ديناميكية ذكية + محرك Canvas2D الخفيف للأجهزة الضعيفة.',
      '9 أقاليم مفتوحة، 4 معابد اختبار مقدسة، عقود نقابة، حدادة، حقائب مادية ومخزن فراغي، وحلبات PvP.',
      'شبكة المهارات العملاقة ودمج العناصر: طوّر الرنّات، ادمج المهارات، وبدّل بين طقمي مهارات فوراً.',
      'مخصّص هاتف ووضع أفقي متقدم: تحريك حر بالسحب، عكس اليدين، عصا عائمة أو ثابتة، وضبط شفافية وحجم كل جزء.',
    ],
    controlsTip:
      'الحاسوب: WASD أو الأسهم للحركة · زر الفأرة الأيسر/J هجوم · الأيمن/E ضربة ثقيلة · Space قفز · Shift مراوغة · M الخريطة · Esc إيقاف.',
  };
}
