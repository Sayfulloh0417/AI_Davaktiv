import React, { useState } from 'react';
import {
  AttendanceLog,
  AuthUser,
  BackendConfig,
  Employee,
  Lang,
  NavTab,
  Theme,
  TodayEmployeeRow,
} from '../types';
import { AppBackground } from './AppBackground';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { AIAssistant } from './AIAssistant';

interface DashboardLayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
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
  onChangeSearch: (val: string) => void;
  employees: Employee[];
  logs: AttendanceLog[];
  todayRows: TodayEmployeeRow[];
  onInspectLog: (log: AttendanceLog) => void;
  onSignOut: () => void;
  assistantOpen: boolean;
  onToggleAssistant: () => void;
  onOpenAssistant: () => void;
  onDataChanged?: () => void;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  activeTab,
  onSelectTab,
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
  employees,
  logs,
  todayRows,
  onInspectLog,
  onSignOut,
  assistantOpen,
  onToggleAssistant,
  onOpenAssistant,
  onDataChanged,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="relative min-h-screen flex text-[#101D2D] dark:text-[#EEF4FA]">
      <AppBackground theme={theme} />

      <Sidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        lang={lang}
        user={user}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenAssistant={onOpenAssistant}
        onSignOut={onSignOut}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <Topbar
          lang={lang}
          onChangeLang={onChangeLang}
          theme={theme}
          onToggleTheme={onToggleTheme}
          camerasRunning={camerasRunning}
          onToggleCameras={onToggleCameras}
          user={user}
          config={config}
          wsConnected={wsConnected}
          globalSearch={globalSearch}
          onChangeSearch={onChangeSearch}
          logs={logs}
          onInspectLog={onInspectLog}
          onSelectTab={onSelectTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1520px] mx-auto p-4 sm:p-6 pb-24">
          {children}
        </main>
      </div>

      <AIAssistant
        open={assistantOpen}
        onToggle={onToggleAssistant}
        lang={lang}
        config={config}
        user={user}
        onDataChanged={onDataChanged}
      />
    </div>
  );
};
