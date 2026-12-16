import React from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  BarChart3,
  Video,
  Settings,
  HelpCircle,
  ScanFace,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';
import { AuthUser, Lang, NavTab } from '../types';
import { useT } from '../i18n';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  lang: Lang;
  user: AuthUser;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenAssistant: () => void;
  onSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  lang,
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenAssistant,
  onSignOut,
}) => {
  const t = useT(lang);

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: t('nav_dashboard'), icon: LayoutDashboard },
    { id: 'employees', label: t('nav_employees'), icon: Users },
    { id: 'attendance', label: t('nav_attendance'), icon: ClipboardCheck },
    { id: 'reports', label: t('nav_reports'), icon: BarChart3 },
    { id: 'cameras', label: t('nav_cameras'), icon: Video },
    { id: 'settings', label: t('nav_settings'), icon: Settings },
    { id: 'help', label: t('nav_help'), icon: HelpCircle },
  ];

  const handleSelect = (id: NavTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const sidebarContent = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;

    return (
      <div className="flex h-full flex-col justify-between bg-[#061522] text-white border-r border-[#0F2A3E] select-none">
        <div>
          {/* Brand Header */}
          <div className="flex h-[70px] items-center justify-between px-4 border-b border-[#0E283C]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#00C995] to-[#00BFA6] text-[#061522] shadow-[0_0_20px_rgba(0,201,149,0.35)]">
                <ScanFace className="h-5 w-5" />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#061522] bg-[#00F0B5]" />
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="truncate font-display text-[15px] font-bold tracking-tight text-white">
                    {t('brand')}
                  </p>
                  <p className="truncate text-[11px] font-medium text-[#00C995]">
                    {t('brand_subtitle')}
                  </p>
                </div>
              )}
            </div>

            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-[#0B2231] hover:text-white"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="hidden lg:flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#123047] bg-[#0B2231] text-slate-300 hover:border-[#00C995]/50 hover:text-[#00F0B5] transition-colors"
                aria-label="Toggle sidebar"
              >
                {isCollapsed ? (
                  <ChevronRight className="h-3.5 w-3.5" />
                ) : (
                  <ChevronLeft className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>

          {/* Navigation Items */}
          <nav className="mt-4 space-y-1 px-3" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-200 whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0B2231] text-white border border-[#00C995]/30 shadow-[0_0_20px_rgba(0,201,149,0.12)]'
                      : 'text-slate-300/80 border border-transparent hover:bg-[#0B2231]/70 hover:text-white'
                  } ${isCollapsed ? 'justify-center px-0' : ''}`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-[#00F0B5] to-[#00C995] shadow-[0_0_10px_#00F0B5]" />
                  )}
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                      isActive ? 'text-[#00F0B5]' : 'text-slate-400 group-hover:text-[#00C995]'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Area: AI Promo Card + User Profile + Logout */}
        <div className="space-y-3 p-3">
          {!isCollapsed && (
            <div className="relative overflow-hidden rounded-2xl border border-[#00C995]/25 bg-gradient-to-br from-[#0B2231] via-[#081B2A] to-[#061522] p-4 shadow-[inset_0_1px_0_rgba(0,240,181,0.12)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[#00C995]/15 blur-2xl"
              />
              {/* Futuristic AI Brain SVG illustration */}
              <div className="mb-3 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00C995]/12 border border-[#00C995]/30">
                  <svg viewBox="0 0 36 36" className="h-6 w-6">
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#00C995"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />
                    <path
                      d="M12 16 C12 11, 17 10, 18 13 C19 10, 24 11, 24 16 C25 18, 24 23, 18 24 C12 23, 11 18, 12 16 Z"
                      fill="rgba(0, 240, 181, 0.14)"
                      stroke="#00F0B5"
                      strokeWidth="1.4"
                    />
                    <circle cx="15" cy="16" r="1.4" fill="#00F0B5" />
                    <circle cx="21" cy="16" r="1.4" fill="#00F0B5" />
                    <circle cx="18" cy="20" r="1.4" fill="#00C995" />
                    <line x1="15" y1="16" x2="21" y2="16" stroke="#00C995" strokeWidth="0.9" />
                    <line x1="15" y1="16" x2="18" y2="20" stroke="#00C995" strokeWidth="0.9" />
                    <line x1="21" y1="16" x2="18" y2="20" stroke="#00C995" strokeWidth="0.9" />
                  </svg>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#00F0B5]">
                  <Sparkles className="h-3 w-3" />
                  LIVE AI
                </span>
              </div>

              <p className="font-display text-xs font-semibold text-white">
                {t('sidebar_ai_title')}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300/80">
                {t('sidebar_ai_desc')}
              </p>
              <button
                type="button"
                onClick={() => {
                  onOpenAssistant();
                  onCloseMobile();
                }}
                className="mt-3 w-full rounded-xl bg-gradient-to-r from-[#00C995] to-[#00BFA6] px-3 py-2 text-xs font-semibold text-[#061522] shadow-[0_4px_16px_rgba(0,201,149,0.28)] hover:brightness-110 transition-all whitespace-nowrap"
              >
                {t('sidebar_ai_cta')}
              </button>
            </div>
          )}

          {/* User Profile & Logout */}
          <div
            className={`flex items-center justify-between gap-2 rounded-xl border border-[#123047] bg-[#0B2231]/90 p-2.5 ${
              isCollapsed ? 'flex-col' : ''
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#00C995]/15 border border-[#00C995]/30 font-display text-xs font-bold text-[#00F0B5]">
                {user.email.slice(0, 2).toUpperCase()}
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {user.email}
                  </p>
                  <p className="truncate font-mono text-[10px] text-[#00C995]">
                    {user.role}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onSignOut}
              title={t('btn_sign_out')}
              aria-label={t('btn_sign_out')}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 transition-colors"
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
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-300 ${
          collapsed ? 'w-[82px]' : 'w-[260px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          onClick={onCloseMobile}
        >
          <div className="fixed inset-0 bg-[#061522]/65 backdrop-blur-xs" />
          <div
            className="relative z-10 h-full w-[270px] max-w-[85vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
