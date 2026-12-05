import React, { useEffect, useRef, useState } from 'react';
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
  Users,
} from 'lucide-react';
import type { AppDestination, AppLanguage, SystemTheme } from '../types/game';
import { APP_VERSION } from '../data/appMeta';
import { getRankLabel } from '../data/gameCatalog';
import { sanitizeDimensionCode } from '../lib/authClient';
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
  heroName?: string;
  serverUsername?: string;
  dimensionCode?: string;
  onOpenAccounts?: () => void;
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
  heroName,
  serverUsername,
  dimensionCode,
  onOpenAccounts,
}) => {
  if (active === 'combat') return null;

  const isEn = language === 'en';
  const cleanDim = sanitizeDimensionCode(dimensionCode);
  const [brandOpen, setBrandOpen] = useState(false);
  const brandRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!brandOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (brandRef.current && !brandRef.current.contains(e.target as Node)) {
        setBrandOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBrandOpen(false);
    };
    window.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [brandOpen]);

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
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080C18]/94 backdrop-blur-md">
        <div className="max-w-[var(--ui-shell-max)] mx-auto px-[var(--ui-pad-x)] h-16 flex items-center justify-between lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto] gap-2 sm:gap-3 lg:gap-4 landscape-phone-header-inner">
          {/* Zone 1: Compact Crown Brand Trigger + Popover (prevents RTL header overflow/clipping) */}
          <div ref={brandRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setBrandOpen((v) => !v)}
              title={`${t(language, 'brandName')} (${APP_VERSION})`}
              aria-expanded={brandOpen}
              className="flex items-center gap-2 text-start shrink-0 group whitespace-nowrap cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-gradient-to-br from-[#1D2D4E] to-[#0B1325] border border-[#38BDF8]/40 text-[#38BDF8] group-hover:border-[#38BDF8] transition-colors shrink-0">
                <Crown className="w-4 h-4" />
              </div>
              <span className="hidden 2xl:inline font-black text-sm tracking-tight text-white whitespace-nowrap">
                {t(language, 'brandName')}
              </span>
            </button>

            {brandOpen && (
              <div
                dir={isEn ? 'ltr' : 'rtl'}
                className="absolute top-12 start-0 z-[55] w-72 p-3.5 rounded-xl bg-[#0A1222]/98 border border-[#38BDF8]/45 shadow-2xl space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white">{t(language, 'brandName')}</span>
                  <span className="px-2 py-0.5 rounded bg-[#E6B85C]/15 border border-[#E6B85C]/35 text-[10px] font-mono font-bold text-[#FDE68A]">
                    {APP_VERSION}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] tabular-nums">
                  <div className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[#94A3B8] text-[10px]">{t(language, 'gold')}</div>
                    <div className="font-mono font-bold text-[#FDE047]">{gold.toLocaleString()}</div>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[#94A3B8] text-[10px]">{t(language, 'gems')}</div>
                    <div className="font-mono font-bold text-[#38BDF8]">{gems.toLocaleString()}</div>
                  </div>
                </div>
                <div className="text-[11px] text-[#CBD5E1] flex items-center justify-between">
                  <span>{t(language, 'level')} {level} · {rankLabel}</span>
                  <span className="font-mono text-[#34D399]">{cleanDim}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-[#CBD5E1] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Palette className="w-3.5 h-3.5 text-[#E6B85C] shrink-0" />
                    <span className="truncate">{theme === 'royal_cyan' ? t(language, 'themeRoyal') : t(language, 'themeAbyss')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBrandOpen(false);
                      onOpenGuide();
                    }}
                    className="py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-[#CBD5E1] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                    <span className="truncate">{t(language, 'guideBtn')}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBrandOpen(false);
                    onNavigate('hub');
                  }}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/35 text-xs font-bold text-[#7DD3FC] cursor-pointer"
                >
                  {t(language, 'navHub')}
                </button>
              </div>
            )}
          </div>

          {/* Zone 2: True Dead-Center Single-Line Navigation Links */}
          <nav className="hidden lg:flex min-w-0 overflow-x-auto no-scrollbar items-center [justify-content:safe_center] gap-1 xl:gap-2.5 px-2 landscape-phone-inline-nav">
            {navItems.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => onNavigate(item.id)}
                  className={`relative h-16 px-2.5 xl:px-3 text-xs xl:text-sm font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer landscape-phone-nav-link ${
                    isActive
                      ? 'text-[#38BDF8]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span className="shrink-0 opacity-90">{item.icon}</span>
                  <span>{item.shortLabel}</span>
                  {isActive && (
                    <span className="absolute inset-x-1 top-nav-active-bar h-0.5 rounded-full bg-[#38BDF8]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Streamlined Utility Cluster + Primary World CTA */}
          <div className="flex items-center justify-end gap-1.5 shrink-0">
            <div
              title={`${t(language, 'level')} ${level} · ${rankLabel}`}
              className="hidden 2xl:flex items-center gap-2 text-xs text-[#CBD5E1] tabular-nums pe-2.5 me-0.5 border-e border-white/10 whitespace-nowrap shrink-0 landscape-hide-util"
            >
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
              title={isEn ? 'التحويل إلى العربية' : 'Switch to English'}
              className="px-2.5 h-9 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-black text-[#E2E8F0] whitespace-nowrap shrink-0 transition-colors flex items-center justify-center cursor-pointer"
            >
              {t(language, 'langSwitch')}
            </button>

            {onOpenAccounts && (
              <button
                type="button"
                onClick={onOpenAccounts}
                title={
                  isEn
                    ? `Accounts & Dimension (${cleanDim})`
                    : `الحسابات وكود البُعد (${cleanDim})`
                }
                className="px-2.5 h-9 rounded-lg border border-[#34D399]/35 bg-[#34D399]/10 hover:bg-[#34D399]/20 text-xs font-bold text-[#A7F3D0] flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                <span className="hidden xl:inline max-w-[92px] truncate">
                  {serverUsername ? `@${serverUsername}` : heroName || (isEn ? 'Accounts' : 'الحسابات')}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              title={t(language, 'settingsBtn')}
              className="w-9 h-9 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-[#CBD5E1] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Sliders className="w-4 h-4 text-[#A78BFA]" />
            </button>

            <button
              type="button"
              onClick={onQuickFight}
              className="system-btn-primary px-3 sm:px-3.5 h-9 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{t(language, 'enterWorldNav')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#080C18]/96 border-t border-white/10 backdrop-blur-md px-2 py-1.5 flex items-center justify-around landscape-phone-hide-bottom">
        {navItems.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
