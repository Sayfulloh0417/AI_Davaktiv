import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppNotice,
  AttendanceLog,
  AuthUser,
  BackendConfig,
  CameraId,
  CameraInfo,
  Employee,
  EmployeeInput,
  Lang,
  NavTab,
  Theme,
} from './types';
import {
  ASSET_CAM_IN,
  ASSET_CAM_OUT,
  buildInitialLogs,
  DEFAULT_CONFIG,
  INITIAL_CAMERAS,
  INITIAL_EMPLOYEES,
} from './data/demoData';
import { classifyArrivalStatus, computeTodayRows, isSameDay } from './lib/analytics';
import {
  clearLogsLive,
  createEmployeeLive,
  deleteEmployeeLive,
  fetchCameraRunning,
  fetchLiveAttendance,
  fetchLiveEmployees,
  setCamerasLive,
  setUnauthorizedHandler,
  updateEmployeeLive,
  uploadEmployeePhoto,
} from './services/api';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { DashboardPage } from './pages/DashboardPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { AttendancePage } from './pages/AttendancePage';
import { ReportsPage } from './pages/ReportsPage';
import { CamerasPage } from './pages/CamerasPage';
import { SettingsPage } from './pages/SettingsPage';
import { HelpPage } from './pages/HelpPage';
import { LoginPage } from './pages/LoginPage';
import { EmployeeModal } from './components/EmployeeModal';
import { LogDetailModal } from './components/LogDetailModal';
import { AIAssistantDrawer } from './components/AIAssistantDrawer';
import { RobotLauncher } from './components/RobotLauncher';
import { WorkspaceAmbientBackdrop } from './components/WorkspaceAmbientBackdrop';

const PREVIEW_USER: AuthUser = {
  id: 1,
  email: 'admin@davaktiv.uz',
  role: 'SUPER_ADMIN',
  token: 'demo-token',
  full_name: 'Administrator',
};

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('davaktiv_lang');
    return saved === 'ru' || saved === 'en' ? saved : 'uz';
  });

  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('davaktiv_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [config, setConfig] = useState<BackendConfig>(() => {
    try {
      const saved = localStorage.getItem('davaktiv_config');
      if (saved) return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
    } catch {
      // ignore invalid JSON
    }
    return DEFAULT_CONFIG;
  });

  // In 'live' mode (AI_Davaktiv server), restore saved session or require real login.
  // In standalone 'demo' preview, start inside the populated dashboard immediately.
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('davaktiv_user');
      if (saved) return JSON.parse(saved) as AuthUser;
    } catch {
      // ignore invalid JSON
    }
    return DEFAULT_CONFIG.mode === 'live' ? null : PREVIEW_USER;
  });
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  // Standart: yon panel yashirin, sichqoncha chap chetga borganda chiqadi
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem('davaktiv_sidebar_pinned') !== '1'
  );
  useEffect(() => {
    localStorage.setItem('davaktiv_sidebar_pinned', sidebarCollapsed ? '0' : '1');
  }, [sidebarCollapsed]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Jonli rejimda namuna ma'lumot ko'rsatilmaydi: ro'yxatlar serverdan yuklanadi
  const isLiveStart = config.mode === 'live';
  const [employees, setEmployees] = useState<Employee[]>(() => (isLiveStart ? [] : INITIAL_EMPLOYEES));
  const [logs, setLogs] = useState<AttendanceLog[]>(() => (isLiveStart ? [] : buildInitialLogs()));
  const [cameras, setCameras] = useState<CameraInfo[]>(INITIAL_CAMERAS);

  const [inspectedLog, setInspectedLog] = useState<AttendanceLog | null>(null);
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [enrollPrefillPhoto, setEnrollPrefillPhoto] = useState<string | null>(null);
  const [notice, setNotice] = useState<AppNotice | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('davaktiv_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('davaktiv_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    // Avtomatik aniqlangan manzil saqlanmaydi: panel boshqa manzildan (IP / domen)
    // ochilganda ham backend to'g'ri topiladi
    const toSave: Partial<BackendConfig> = { ...config };
    if (config.apiUrl === DEFAULT_CONFIG.apiUrl) delete toSave.apiUrl;
    if (config.wsUrl === DEFAULT_CONFIG.wsUrl) delete toSave.wsUrl;
    localStorage.setItem('davaktiv_config', JSON.stringify(toSave));
  }, [config]);

  // Token muddati tugasa (401) login sahifasiga qaytariladi
  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    if (user && user.token !== 'demo-token') {
      localStorage.setItem('davaktiv_user', JSON.stringify(user));
    } else if (!user) {
      localStorage.removeItem('davaktiv_user');
    }
  }, [user]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedLog(null);
        setEmployeeModalOpen(false);
        setAssistantOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showNotice = useCallback((text: string, ok = true) => {
    setNotice({ text, ok });
  }, []);

  const reloadLive = useCallback(async () => {
    if (config.mode !== 'live' || !user?.token || user.token === 'demo-token') return;
    try {
      const emps = await fetchLiveEmployees(config.apiUrl, user.token);
      setEmployees(emps);
      const liveLogs = await fetchLiveAttendance(config.apiUrl, user.token, emps);
      setLogs(liveLogs);
      const camRunning = await fetchCameraRunning(config.apiUrl);
      if (camRunning !== null) {
        setCameras((prev) =>
          prev.map((c) => ({ ...c, running: camRunning, connected: camRunning }))
        );
      }
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Server bilan aloqa yo‘q', false);
    }
  }, [config.mode, config.apiUrl, user, showNotice]);

  useEffect(() => {
    if (config.mode === 'live' && user?.token && user.token !== 'demo-token') {
      void reloadLive();
    }
  }, [config.mode, user, reloadLive]);

  // Real-time turnstile events from AI_Davaktiv FastAPI /ws/notifications
  useEffect(() => {
    if (config.mode !== 'live' || !user?.token || user.token === 'demo-token') return;
    let ws: WebSocket | null = null;
    let retryTimer = 0;
    let stopped = false;

    const connect = () => {
      if (stopped) return;
      try {
        ws = new WebSocket(config.wsUrl);
        ws.onmessage = (ev) => {
          try {
            const payload = JSON.parse(ev.data) as Record<string, unknown>;
            const name = payload.full_name ? String(payload.full_name) : null;
            const known = Boolean(payload.is_known ?? name);
            showNotice(
              known && name ? `${name} qayd etildi.` : 'Noma’lum shaxs aniqlandi!',
              known
            );
          } catch {
            // non-JSON ping ignored
          }
          void reloadLive();
        };
        ws.onclose = () => {
          if (!stopped) retryTimer = window.setTimeout(connect, 4000);
        };
        ws.onerror = () => {
          ws?.close();
        };
      } catch {
        if (!stopped) retryTimer = window.setTimeout(connect, 4000);
      }
    };

    connect();
    return () => {
      stopped = true;
      window.clearTimeout(retryTimer);
      ws?.close();
    };
  }, [config.mode, config.wsUrl, user, reloadLive, showNotice]);

  const todayLogs = useMemo(() => {
    const now = new Date();
    return logs.filter((l) => isSameDay(new Date(l.timestamp), now));
  }, [logs]);

  const todayRows = useMemo(
    () => computeTodayRows(employees, todayLogs),
    [employees, todayLogs]
  );

  const camerasRunning = cameras.some((c) => c.running);

  const handleToggleAllCameras = async () => {
    const next = !camerasRunning;
    if (config.mode === 'live' && user?.token && user.token !== 'demo-token') {
      try {
        await setCamerasLive(config.apiUrl, user.token, next);
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Kamerani boshqarib bo‘lmadi', false);
        return;
      }
    }
    setCameras((prev) => prev.map((c) => ({ ...c, running: next, connected: next })));
    showNotice(next ? 'Kameralar ishga tushirildi.' : 'Kameralar to‘xtatildi.');
  };

  const handleToggleSingleCamera = (camId: CameraId) => {
    setCameras((prev) =>
      prev.map((c) =>
        c.id === camId ? { ...c, running: !c.running, connected: !c.running } : c
      )
    );
  };

  const handleSimulatePass = (known: boolean, cameraId: CameraId = 'cam_in') => {
    const nowIso = new Date().toISOString();
    const dir = cameraId === 'cam_out' ? 'OUT' : 'IN';
    const frame = cameraId === 'cam_out' ? ASSET_CAM_OUT : ASSET_CAM_IN;

    if (!known) {
      const unknownLog: AttendanceLog = {
        id: Date.now(),
        employee_id: null,
        employee_name: null,
        employee_position: null,
        employee_id_number: null,
        is_known: false,
        camera_id: cameraId,
        direction: dir,
        status: 'on_time',
        confidence: 0.27,
        snapshot_path: null,
        frame_path: frame,
        bbox: [340, 195, 480, 380],
        timestamp: nowIso,
        avatar_seed: 99,
      };
      setLogs((prev) => [unknownLog, ...prev]);
      showNotice('Noma’lum shaxs qayd etildi.', false);
      return;
    }

    const absentCandidates = todayRows.filter((r) => r.day_status === 'absent').map((r) => r.employee);
    const pool = absentCandidates.length > 0 ? absentCandidates : employees;
    const emp = pool[Math.floor(Math.random() * pool.length)];
    if (!emp) return;

    const status = dir === 'IN' ? classifyArrivalStatus(nowIso, emp.expected_arrival_time) : 'on_time';
    const newLog: AttendanceLog = {
      id: Date.now(),
      employee_id: emp.id,
      employee_name: emp.full_name,
      employee_position: emp.position,
      employee_id_number: emp.employee_id_number,
      is_known: true,
      camera_id: cameraId,
      direction: dir,
      status,
      confidence: 0.92 + Math.round(Math.random() * 6) * 0.01,
      snapshot_path: emp.photo_path,
      frame_path: frame,
      bbox: [425, 178, 575, 385],
      timestamp: nowIso,
      avatar_seed: emp.avatar_seed,
    };
    setLogs((prev) => [newLog, ...prev]);
    showNotice(`${emp.full_name} — ${dir === 'IN' ? 'kirish' : 'chiqish'} qayd etildi.`);
  };

  const handleSaveEmployee = async (data: EmployeeInput, photoDataUrl?: string | null) => {
    const editing = editingEmployee;
    const prefill = enrollPrefillPhoto;
    setEditingEmployee(null);
    setEnrollPrefillPhoto(null);

    if (config.mode === 'live' && user?.token && user.token !== 'demo-token') {
      try {
        const id = editing
          ? (await updateEmployeeLive(config.apiUrl, user.token, editing.id, data), editing.id)
          : await createEmployeeLive(config.apiUrl, user.token, data);
        const photoSrc = photoDataUrl && photoDataUrl !== editing?.photo_path ? photoDataUrl : !editing ? prefill : null;
        if (photoSrc) await uploadEmployeePhoto(config.apiUrl, user.token, id, photoSrc);
        showNotice('Xodim saqlandi.');
        await reloadLive();
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Xodimni saqlab bo‘lmadi', false);
      }
      return;
    }

    if (editing) {
      setEmployees((prev) =>
        prev.map((e) =>
          e.id === editing.id
            ? {
                ...e,
                ...data,
                photo_path: photoDataUrl !== undefined ? photoDataUrl : e.photo_path,
                face_update_required: !(photoDataUrl || e.photo_path),
              }
            : e
        )
      );
      showNotice(`${data.full_name} ma’lumotlari yangilandi.`);
    } else {
      const nextId = employees.reduce((m, e) => Math.max(m, e.id), 0) + 1;
      const newEmp: Employee = {
        id: nextId,
        full_name: data.full_name,
        employee_id_number: data.employee_id_number || `DA-${String(nextId).padStart(3, '0')}`,
        position: data.position,
        department: data.department,
        phone: data.phone,
        expected_arrival_time: data.expected_arrival_time,
        expected_departure_time: data.expected_departure_time,
        photo_path: photoDataUrl ?? prefill ?? null,
        face_updated_at: photoDataUrl || prefill ? new Date().toISOString() : null,
        face_update_required: !(photoDataUrl || prefill),
        is_active: true,
        created_at: new Date().toISOString(),
        embeddings_count: photoDataUrl || prefill ? 3 : 0,
        quality_score: photoDataUrl || prefill ? 0.94 : 0,
        avatar_seed: nextId,
      };
      setEmployees((prev) => [...prev, newEmp]);
      showNotice(`${newEmp.full_name} ro‘yxatga qo‘shildi.`);
    }
  };

  const handleDeleteEmployee = async (id: number) => {
    if (config.mode === 'live' && user?.token && user.token !== 'demo-token') {
      try {
        await deleteEmployeeLive(config.apiUrl, user.token, id);
        await reloadLive();
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'O‘chirib bo‘lmadi', false);
      }
      return;
    }
    setEmployees((prev) => prev.filter((e) => e.id !== id));
    showNotice('Xodim ro‘yxatdan o‘chirildi.');
  };

  const handleClearLogs = async () => {
    if (config.mode === 'live' && user?.token && user.token !== 'demo-token') {
      try {
        await clearLogsLive(config.apiUrl, user.token);
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Jurnalni tozalab bo‘lmadi', false);
        return;
      }
    }
    setLogs([]);
    showNotice('Davomat jurnali tozalandi.');
  };

  const handleEnrollUnknown = (log: AttendanceLog) => {
    setInspectedLog(null);
    setEditingEmployee(null);
    setEnrollPrefillPhoto(log.snapshot_path);
    setEmployeeModalOpen(true);
  };

  if (!user) {
    return (
      <LoginPage
        lang={lang}
        onChangeLang={setLang}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        config={config}
        onSuccess={(u) => setUser(u)}
      />
    );
  }

  return (
    <div className="relative flex min-h-screen text-[#0F172A] dark:text-[#F1F5F9]">
      <WorkspaceAmbientBackdrop />
      <div className="relative z-10 flex min-h-screen w-full min-w-0">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        lang={lang}
        onChangeLang={setLang}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        user={user}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSignOut={() => setUser(null)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          activeTab={activeTab}
          lang={lang}
          config={config}
          camerasRunning={camerasRunning}
          onToggleCameras={handleToggleAllCameras}
          globalSearch={globalSearch}
          onChangeSearch={setGlobalSearch}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeTab === 'dashboard' && (
            <DashboardPage
              lang={lang}
              config={config}
              employees={employees}
              todayLogs={todayLogs}
              allLogs={logs}
              todayRows={todayRows}
              cameras={cameras}
              globalSearch={globalSearch}
              onInspectLog={setInspectedLog}
              onEditEmployee={(emp) => {
                setEditingEmployee(emp);
                setEnrollPrefillPhoto(null);
                setEmployeeModalOpen(true);
              }}
              onToggleSingleCamera={handleToggleSingleCamera}
              onSimulatePass={handleSimulatePass}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'employees' && (
            <EmployeesPage
              lang={lang}
              employees={employees}
              globalSearch={globalSearch}
              onAdd={() => {
                setEditingEmployee(null);
                setEnrollPrefillPhoto(null);
                setEmployeeModalOpen(true);
              }}
              onEdit={(emp) => {
                setEditingEmployee(emp);
                setEnrollPrefillPhoto(null);
                setEmployeeModalOpen(true);
              }}
              onDelete={handleDeleteEmployee}
            />
          )}

          {activeTab === 'attendance' && (
            <AttendancePage
              lang={lang}
              logs={logs}
              globalSearch={globalSearch}
              onInspectLog={setInspectedLog}
              onClearLogs={handleClearLogs}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsPage
              lang={lang}
              employees={employees}
              logs={logs}
              todayRows={todayRows}
            />
          )}

          {activeTab === 'cameras' && (
            <CamerasPage
              lang={lang}
              config={config}
              cameras={cameras}
              todayLogs={todayLogs}
              onToggleSingleCamera={handleToggleSingleCamera}
              onSimulatePass={handleSimulatePass}
              onInspectLog={setInspectedLog}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              lang={lang}
              onChangeLang={setLang}
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              config={config}
              user={user}
              onSaveConfig={(next) => {
                setConfig(next);
                showNotice(
                  next.mode === 'live'
                    ? 'Jonli backend sozlamalari saqlandi.'
                    : 'Namuna rejimi faollashtirildi.'
                );
              }}
            />
          )}

          {activeTab === 'help' && (
            <HelpPage lang={lang} onOpenAssistant={() => setAssistantOpen(true)} />
          )}
        </main>
      </div>

      <EmployeeModal
        open={employeeModalOpen}
        employee={editingEmployee}
        prefillPhoto={enrollPrefillPhoto}
        lang={lang}
        onClose={() => {
          setEmployeeModalOpen(false);
          setEditingEmployee(null);
        }}
        onSave={handleSaveEmployee}
      />

      <LogDetailModal
        log={inspectedLog}
        matchThreshold={config.matchThreshold}
        lang={lang}
        onClose={() => setInspectedLog(null)}
        onEnrollUnknown={handleEnrollUnknown}
      />

      <RobotLauncher onOpen={() => setAssistantOpen(true)} hidden={assistantOpen} />

      <AIAssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        lang={lang}
        config={config}
        user={user}
        employees={employees}
        todayRows={todayRows}
        todayLogs={todayLogs}
        onQuickAddEmployee={(inp) => void handleSaveEmployee(inp, null)}
        onDataChanged={() => void reloadLive()}
      />

      {notice && (
        <div
          role="status"
          onClick={() => setNotice(null)}
          className={`fixed left-1/2 top-20 z-[60] max-w-[92vw] -translate-x-1/2 cursor-pointer rounded-lg border px-4 py-2.5 text-[13px] font-medium shadow-lg backdrop-blur-md ${
            notice.ok
              ? 'border-indigo-500/40 bg-gradient-to-r from-indigo-600 to-teal-600 text-white'
              : 'border-rose-500/50 bg-rose-600 text-white'
          }`}
        >
          {notice.text}
        </div>
      )}
      </div>
    </div>
  );
}
