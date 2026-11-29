import React from 'react';
import {
  Compass,
  Crown,
  HelpCircle,
  Palette,
  ShoppingBag,
  Sliders,
  Swords,
  Trophy,
  UserCog,
} from 'lucide-react';
import type { AppDestination, AppLanguage, SystemTheme } from '../types/game';
import { getRankLabel } from '../data/gameCatalog';
import { t } from '../i18n/translations';

interface TopNavProps {
  active: AppDestination;
  onNavigate: (dest: AppDestination) => void;
  gold: number;
  gems: number;
  level: number;
  rating: number;
  theme: SystemTheme;
  language: AppLanguage;
  onToggleTheme: () => void;
  onToggleLanguage: () => void;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  onQuickFight: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  active,
  onNavigate,
  gold,
  gems,
  level,
  rating,
  theme,
  language,
  onToggleTheme,
  onToggleLanguage,
  onOpenSettings,
  onOpenGuide,
  onQuickFight,
}) => {
  if (active === 'combat') return null;

  const navItems: {
    id: AppDestination;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'hub',
      label: t(language, 'navHub'),
      shortLabel: t(language, 'navHubShort'),
      icon: <Compass className="w-4 h-4" />,
    },
    {
      id: 'forge',
      label: t(language, 'navForge'),
      shortLabel: t(language, 'navForgeShort'),
      icon: <UserCog className="w-4 h-4" />,
    },
    {
      id: 'armory',
      label: t(language, 'navStore'),
      shortLabel: t(language, 'navStoreShort'),
      icon: <ShoppingBag className="w-4 h-4" />,
    },
    {
      id: 'rewards',
      label: t(language, 'navRewards'),
      shortLabel: t(language, 'navRewardsShort'),
      icon: <Trophy className="w-4 h-4" />,
    },
    {
      id: 'pvp',
      label: t(language, 'navPvp'),
      shortLabel: t(language, 'navPvpShort'),
      icon: <Swords className="w-4 h-4" />,
    },
  ];

  const rankLabel = getRankLabel(rating, language);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080C18]/92 backdrop-blur-md">
        <div className="max-w-[var(--ui-shell-max)] mx-auto px-[var(--ui-pad-x)] h-16 flex items-center justify-between gap-2 sm:gap-3 xl:gap-5 landscape-phone-header-inner">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('hub')}
            className="flex items-center gap-2 text-start min-w-0 flex-1 lg:flex-initial lg:shrink-0 group whitespace-nowrap"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center bg-gradient-to-br from-[#1D2D4E] to-[#0B1325] border border-[#38BDF8]/40 text-[#38BDF8] group-hover:border-[#38BDF8] transition-colors shrink-0">
              <Crown className="w-4 h-4" />
            </div>
            <span className="font-black text-xs sm:text-base xl:text-lg tracking-tight text-white whitespace-nowrap truncate max-w-[125px] sm:max-w-none landscape-hide-brand-text">
              {t(language, 'brandName')}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden lg:flex flex-1 min-w-0 items-center justify-center gap-3 xl:gap-5 landscape-phone-inline-nav">
            {navItems.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative h-16 px-1 text-xs xl:text-sm font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 landscape-phone-nav-link ${
                    isActive
                      ? 'text-[#38BDF8]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span className="shrink-0 opacity-85">{item.icon}</span>
                  <span className="landscape-label-full hidden xl:inline">{item.label}</span>
                  <span className="landscape-label-short lg:inline xl:hidden">{item.shortLabel}</span>
                  {isActive && (
                    <span className="absolute inset-x-0 top-nav-active-bar h-0.5 bg-[#38BDF8]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Currencies + Compact Utilities + Primary Action */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <div className="hidden md:flex lg:hidden xl:flex items-center gap-2.5 text-xs text-[#CBD5E1] tabular-nums pe-2 border-e border-white/10 whitespace-nowrap shrink-0 landscape-hide-util">
              <span>
                <span className="text-[#94A3B8]">{t(language, 'level')}</span>{' '}
                <strong className="text-white font-mono">{level}</strong>
              </span>
              <span aria-hidden="true" className="hidden 2xl:inline text-white/20">·</span>
              <span className="hidden 2xl:inline text-[#38BDF8] font-bold">{rankLabel}</span>
              <span aria-hidden="true" className="text-white/20">·</span>
              <span>
                <strong className="text-[#FDE047] font-mono">{gold.toLocaleString()}</strong>{' '}
                <span className="text-[#94A3B8]">{t(language, 'gold')}</span>
              </span>
              <span aria-hidden="true" className="text-white/20">·</span>
              <span>
                <strong className="text-[#38BDF8] font-mono">{gems.toLocaleString()}</strong>{' '}
                <span className="text-[#94A3B8]">{t(language, 'gems')}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleLanguage}
              title={language === 'ar' ? 'Switch to English' : 'التحويل إلى العربية'}
              className="px-2 sm:px-2.5 h-8 sm:h-9 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-black text-[#E2E8F0] whitespace-nowrap shrink-0 transition-colors flex items-center justify-center"
            >
              {t(language, 'langSwitch')}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'royal_cyan' ? t(language, 'themeRoyal') : t(language, 'themeAbyss')}
              className="hidden sm:flex landscape-hide-util w-9 h-9 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-[#CBD5E1] items-center justify-center shrink-0 transition-colors"
            >
              <Palette className="w-4 h-4 text-[#E6B85C]" />
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              title={t(language, 'guideBtn')}
              className="hidden sm:flex landscape-hide-util w-9 h-9 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-[#CBD5E1] items-center justify-center shrink-0 transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-[#38BDF8]" />
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title={t(language, 'settingsBtn')}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-[#CBD5E1] flex items-center justify-center shrink-0 transition-colors"
            >
              <Sliders className="w-4 h-4 text-[#A78BFA]" />
            </button>

            <button
              type="button"
              onClick={onQuickFight}
              className="system-btn-primary px-2.5 sm:px-4 h-8 sm:h-9 rounded-lg text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{t(language, 'enterWorldNav')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#080C18]/96 border-t border-white/10 backdrop-blur-md px-2 py-1.5 flex items-center justify-around landscape-phone-hide-bottom">
        {navItems.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-[#38BDF8] bg-[#38BDF8]/10' : 'text-[#94A3B8]'
              }`}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
