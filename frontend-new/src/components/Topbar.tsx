import React, { useMemo, useState } from 'react';
import {
  Menu,
  Search,
  Bell,
  Sun,
  Moon,
  Power,
  X,
  AlertTriangle,
  Clock,
  Settings,
} from 'lucide-react';
import {
  AttendanceLog,
  AuthUser,
  BackendConfig,
  Lang,
  NavTab,
  Theme,
} from '../types';
import { useT } from '../i18n';

interface TopbarProps {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  theme: Theme;
  onToggleTheme: () => void;
  camerasRunning: boolean;
  onToggleCameras: () => void;
  user: AuthUser;
  config: BackendConfig;
  wsConnected: boolean;
  globalSearch: string;
  onChangeSearch: (value: string) => void;
  logs: AttendanceLog[];
  onInspectLog: (log: AttendanceLog) => void;
  onSelectTab: (tab: NavTab) => void;
  onOpenMobileMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  lang,
  onChangeLang,
  theme,
  onToggleTheme,
  camerasRunning,
  onToggleCameras,
  user,
  config,
  wsConnected,
  globalSearch,
  onChangeSearch,
  logs,
  onInspectLog,
  onSelectTab,
  onOpenMobileMenu,
}) => {
  const t = useT(lang);
  const [notifOpen, setNotifOpen] = useState(false);

  const alerts = useMemo(() => {
    return logs
      .filter((l) => !l.is_known || l.status === 'late')
      .slice(0, 6);
  }, [logs]);

  const statusText =
    config.mode === 'demo'
      ? t('status_demo_ws')
      : wsConnected
        ? t('status_live_ws')
        : t('status_offline_ws');

  const isOnline = config.mode === 'demo' || wsConnected;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-[#122B3F] dark:bg-[#081B2A]/85">
      <div className="mx-auto flex h-[70px] max-w-[1520px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Mobile Drawer Button + Search */}
        <div className="flex flex-1 items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#101D2D] hover:bg-slate-50 dark:border-[#16334A] dark:bg-[#0B2231] dark:text-white"
            aria-label="Open menu"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>

          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder={t('search_placeholder')}
              className="w-full rounded-xl border border-slate-200/90 bg-[#F3F7FC]/80 py-2 pl-10 pr-8 text-xs text-[#101D2D] placeholder:text-[#718096] focus:border-[#00C995] focus:bg-white focus:outline-none dark:border-[#16334A] dark:bg-[#061522]/90 dark:text-white dark:focus:border-[#00C995] transition-colors"
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => onChangeSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#718096] hover:text-[#101D2D] dark:hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Online Status */}
          <div className="hidden xl:flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#F3F7FC] px-3 py-1.5 text-xs font-medium text-[#101D2D] dark:border-[#16334A] dark:bg-[#0B2231] dark:text-slate-200 whitespace-nowrap">
            <span className="relative flex h-2 w-2">
              {isOnline && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00C995] opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  isOnline ? 'bg-[#00C995]' : 'bg-rose-500'
                }`}
              />
            </span>
            <span>{statusText}</span>
          </div>

          {/* Camera Master Switch */}
          <button
            type="button"
            onClick={onToggleCameras}
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
              camerasRunning
                ? 'border border-[#00C995]/30 bg-[#00C995]/10 text-[#059669] hover:bg-[#00C995]/15 dark:text-[#00F0B5]'
                : 'bg-[#081B2A] text-white hover:bg-[#0B2231] dark:bg-[#00C995] dark:text-[#061522]'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            <span>
              {camerasRunning ? t('btn_stop_cameras') : t('btn_start_cameras')}
            </span>
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-[#101D2D] hover:border-[#00C995]/50 hover:text-[#00C995] dark:border-[#16334A] dark:bg-[#0B2231] dark:text-slate-200 transition-colors"
              aria-label={t('notifications_title')}
            >
              <Bell className="h-4 w-4" />
              {alerts.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F43F5E] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                  {alerts.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setNotifOpen(false)}
                />
                <div className="absolute right-0 mt-2 z-40 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-[#16334A] dark:bg-[#081B2A]">
                  <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-[#122B3F]">
                    <span className="font-display text-xs font-semibold text-[#101D2D] dark:text-white">
                      {t('notifications_title')}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#00C995] tabular-nums">
                      {alerts.length}
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-[#122B3F]">
                    {alerts.length === 0 ? (
                      <p className="p-4 text-center text-xs text-[#718096]">
                        {t('notifications_empty')}
                      </p>
                    ) : (
                      alerts.map((alert) => (
                        <button
                          key={alert.id}
                          type="button"
                          onClick={() => {
                            onInspectLog(alert);
                            setNotifOpen(false);
                          }}
                          className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-[#F3F7FC] dark:hover:bg-[#0B2231] transition-colors"
                        >
                          <div
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                              !alert.is_known
                                ? 'bg-rose-500/10 text-[#F43F5E]'
                                : 'bg-amber-500/10 text-[#F59E0B]'
                            }`}
                          >
                            {!alert.is_known ? (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[#101D2D] dark:text-white">
                              {alert.is_known
                                ? alert.employee_name
                                : `${t('status_unknown')} #${alert.id}`}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#718096] tabular-nums">
                              {alert.camera_id} ·{' '}
                              {new Date(alert.timestamp).toLocaleTimeString('en-GB')}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Language Switcher */}
          <div className="flex items-center rounded-xl border border-slate-200/90 bg-[#F3F7FC] p-0.5 dark:border-[#16334A] dark:bg-[#061522]">
            {(['uz', 'ru', 'en'] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`rounded-lg px-2 py-1 text-[11px] font-semibold uppercase transition-colors ${
                  lang === code
                    ? 'bg-[#081B2A] text-white shadow-xs dark:bg-[#00C995] dark:text-[#061522]'
                    : 'text-[#718096] hover:text-[#101D2D] dark:hover:text-white'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-[#101D2D] hover:border-[#00C995]/50 hover:text-[#00C995] dark:border-[#16334A] dark:bg-[#0B2231] dark:text-slate-200 transition-colors"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#00F0B5]" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Profile Quick Button */}
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            className="hidden md:flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white pl-2 pr-3 py-1.5 text-left hover:border-[#00C995]/50 dark:border-[#16334A] dark:bg-[#0B2231] transition-colors"
            title={user.email}
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#081B2A] font-display text-[10px] font-bold text-[#00F0B5] dark:bg-[#00C995] dark:text-[#061522]">
              {user.email.slice(0, 2).toUpperCase()}
            </div>
            <Settings className="h-3.5 w-3.5 text-[#718096]" />
          </button>
        </div>
      </div>
    </header>
  );
};
