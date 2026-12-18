import React from 'react';
import { Menu, Search, Power, X } from 'lucide-react';
import { BackendConfig, Lang, NavTab } from '../types';
import { useT } from '../i18n';

interface TopbarProps {
  activeTab: NavTab;
  lang: Lang;
  config: BackendConfig;
  camerasRunning: boolean;
  onToggleCameras: () => void;
  globalSearch: string;
  onChangeSearch: (value: string) => void;
  onOpenMobileMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  activeTab,
  lang,
  config,
  camerasRunning,
  onToggleCameras,
  globalSearch,
  onChangeSearch,
  onOpenMobileMenu,
}) => {
  const t = useT(lang);

  const pageTitleMap: Record<NavTab, string> = {
    dashboard: t('nav_dashboard'),
    employees: t('nav_employees'),
    attendance: t('nav_attendance'),
    reports: t('nav_reports'),
    cameras: t('nav_cameras'),
    settings: t('nav_settings'),
    help: t('nav_help'),
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-indigo-200/70 bg-white/75 px-4 backdrop-blur-xl sm:px-6 lg:px-8 dark:border-indigo-500/20 dark:bg-[#0D1528]/78">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Menyuni ochish"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-200/80 bg-white/80 text-indigo-700 hover:bg-indigo-50 lg:hidden dark:border-indigo-500/25 dark:bg-[#131D35] dark:text-sky-300"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 items-baseline gap-2.5">
          <h1 className="truncate font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            {pageTitleMap[activeTab]}
          </h1>
          <span className="hidden text-xs font-medium text-indigo-600/80 sm:inline dark:text-sky-300/80">
            {config.mode === 'demo' ? t('demo_badge') : t('live_badge')}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="relative hidden w-72 md:block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-indigo-500/70 dark:text-sky-300/70"
            aria-hidden="true"
          />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder={t('search_placeholder')}
            aria-label={t('search_placeholder')}
            className="h-9 w-full rounded-lg border border-indigo-200/75 bg-white/80 pl-9 pr-8 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 dark:border-indigo-500/25 dark:bg-[#131D35]/80 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-sky-400"
          />
          {globalSearch && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label="Qidiruvni tozalash"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-700 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleCameras}
          className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-[13px] font-semibold transition-all ${
            camerasRunning
              ? 'border border-emerald-300/90 bg-emerald-50/90 text-emerald-800 hover:bg-emerald-100/90 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25'
              : 'bg-gradient-to-r from-indigo-600 to-teal-600 text-white shadow-sm shadow-indigo-500/25 hover:brightness-110'
          }`}
        >
          <Power className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {camerasRunning ? t('cameras_stop') : t('cameras_start')}
          </span>
          <span className="sm:hidden">
            {camerasRunning ? t('cameras_active') : t('cameras_start')}
          </span>
        </button>
      </div>
    </header>
  );
};
