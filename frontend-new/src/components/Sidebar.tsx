import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  BarChart3,
  Video,
  Settings,
  HelpCircle,
  LogOut,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { AuthUser, Lang, NavTab, Theme } from '../types';
import { useT } from '../i18n';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  theme: Theme;
  onToggleTheme: () => void;
  user: AuthUser;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  lang,
  onChangeLang,
  theme,
  onToggleTheme,
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onSignOut,
}) => {
  const t = useT(lang);
  // Avtomatik yashirish: sichqoncha ekranning chap chetiga borganda panel chiqadi,
  // paneldan o'ngga chiqib ketganda yana yashirinadi
  const [peek, setPeek] = useState(false);
  const hideTimer = useRef<number | undefined>(undefined);
  const show = () => {
    window.clearTimeout(hideTimer.current);
    setPeek(true);
  };
  const hide = (ms = 250) => {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setPeek(false), ms);
  };
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);
  useEffect(() => {
    if (!collapsed) setPeek(false);
  }, [collapsed]);

  const primaryNav: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: t('nav_dashboard'), icon: LayoutDashboard },
    { id: 'employees', label: t('nav_employees'), icon: Users },
    { id: 'attendance', label: t('nav_attendance'), icon: ClipboardList },
    { id: 'reports', label: t('nav_reports'), icon: BarChart3 },
    { id: 'cameras', label: t('nav_cameras'), icon: Video },
  ];

  const secondaryNav: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'settings', label: t('nav_settings'), icon: Settings },
    { id: 'help', label: t('nav_help'), icon: HelpCircle },
  ];

  const handleSelect = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
    setPeek(false);
  };

  const renderRail = (isMobile: boolean) => {
    // collapsed = avtomatik yashirish rejimi: panel to'liq ko'rinishda chapdan suzib chiqadi
    const isCollapsed = false;

    return (
      <div className="flex h-full flex-col justify-between border-r border-indigo-200/70 bg-white/80 backdrop-blur-xl dark:border-indigo-500/20 dark:bg-[#0D1528]/82">
        <div>
          {/* Brand Header */}
          <div className="flex h-16 items-center justify-between border-b border-indigo-100/90 px-4 dark:border-indigo-500/15">
            <button
              type="button"
              onClick={() => handleSelect('dashboard')}
              className="flex min-w-0 items-center gap-2.5 text-left"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 via-blue-600 to-teal-500 shadow-sm shadow-indigo-500/30">
                <svg width="18" height="18" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                  <path
                    d="M7.5 11V8.5C7.5 7.95 7.95 7.5 8.5 7.5H11M17 7.5H19.5C20.05 7.5 20.5 7.95 20.5 8.5V11M20.5 17V19.5C20.5 20.05 20.05 20.5 19.5 20.5H17M11 20.5H8.5C7.95 20.5 7.5 20.05 7.5 19.5V17"
                    stroke="#FFFFFF"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  <circle cx="14" cy="14" r="2.7" fill="#FFFFFF" />
                </svg>
              </div>
              {!isCollapsed && (
                <span className="truncate bg-gradient-to-r from-indigo-700 via-blue-700 to-teal-600 bg-clip-text font-display text-[18px] font-extrabold tracking-tight text-transparent dark:from-indigo-300 dark:via-sky-300 dark:to-teal-300">
                  {t('brand')}
                </span>
              )}
            </button>

            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label={t('btn_close')}
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-indigo-50 dark:text-slate-400 dark:hover:bg-indigo-500/15"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? 'Panelni qadab qo‘yish' : 'Panelni avtomatik yashirish'}
                title={collapsed ? 'Panelni qadab qo‘yish' : 'Avtomatik yashirish (sichqoncha chapga borganda chiqadi)'}
                className="hidden h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-700 lg:flex dark:text-slate-400 dark:hover:bg-indigo-500/15 dark:hover:text-sky-300"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Primary Navigation */}
          <nav className="space-y-1 px-2.5 pt-4" aria-label="Asosiy menyu">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium whitespace-nowrap transition-all ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600/14 via-blue-500/12 to-teal-500/10 text-indigo-700 shadow-[inset_0_0_0_1px_rgba(79,70,229,0.22)] dark:from-indigo-500/25 dark:via-blue-500/20 dark:to-teal-500/15 dark:text-sky-200 dark:shadow-[inset_0_0_0_1px_rgba(99,102,241,0.35)]'
                      : 'text-slate-600 hover:bg-indigo-50/75 hover:text-indigo-700 dark:text-slate-400 dark:hover:bg-indigo-500/12 dark:hover:text-slate-100'
                  } ${isCollapsed ? 'justify-center px-2' : ''}`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-indigo-600 dark:text-sky-300' : ''
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {/* Secondary Navigation */}
          <div className="my-4 border-t border-indigo-100/90 dark:border-indigo-500/15" />
          <nav className="space-y-1 px-2.5" aria-label="Tizim bo‘limlari">
            {secondaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium whitespace-nowrap transition-all ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600/14 to-teal-500/10 text-indigo-700 dark:from-indigo-500/25 dark:to-teal-500/15 dark:text-sky-200'
                      : 'text-slate-600 hover:bg-indigo-50/75 hover:text-indigo-700 dark:text-slate-400 dark:hover:bg-indigo-500/12 dark:hover:text-slate-100'
                  } ${isCollapsed ? 'justify-center px-2' : ''}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}

          </nav>
        </div>

        {/* Footer Controls */}
        <div className="border-t border-indigo-100/90 p-3 dark:border-indigo-500/15">
          {!isCollapsed && (
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-indigo-200/80 bg-indigo-50/50 p-0.5 dark:border-indigo-500/20 dark:bg-[#131D35]">
                {(['uz', 'ru', 'en'] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLang(code)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold uppercase transition-colors ${
                      lang === code
                        ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-indigo-700 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Yorug‘ rejim' : 'Qorong‘i rejim'}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200/80 bg-white/80 text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-500/25 dark:bg-[#131D35] dark:text-amber-300 dark:hover:bg-indigo-500/20"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          )}

          <div className={`flex items-center gap-2.5 ${isCollapsed ? 'flex-col' : 'justify-between'}`}>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                  {user.full_name || 'Administrator'}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {user.email}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={onSignOut}
              title={t('nav_signout')}
              aria-label={t('nav_signout')}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {collapsed ? (
        <>
          <div
            className="sidebar-edge fixed inset-y-0 left-0 z-40 hidden w-3.5 cursor-pointer lg:block"
            onMouseEnter={show}
            onMouseLeave={() => hide(400)}
            onClick={show}
            aria-hidden="true"
          />
          <aside
            className={`fixed inset-y-3 left-3 z-50 hidden w-[256px] overflow-hidden rounded-2xl shadow-2xl shadow-indigo-900/20 transition-[transform,opacity] duration-300 ease-[cubic-bezier(.22,1,.36,1)] lg:block ${
              peek ? 'translate-x-0 opacity-100' : 'pointer-events-none -translate-x-[calc(100%+24px)] opacity-0'
            }`}
            onMouseEnter={show}
            onMouseLeave={() => hide()}
          >
            {renderRail(false)}
          </aside>
        </>
      ) : (
        <aside className="hidden w-[244px] shrink-0 lg:block">
          <div className="sticky top-0 h-screen">{renderRail(false)}</div>
        </aside>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm" onClick={onCloseMobile} aria-hidden="true" />
          <div className="relative z-10 h-full w-[264px] max-w-[85vw]">{renderRail(true)}</div>
        </div>
      )}
    </>
  );
};
