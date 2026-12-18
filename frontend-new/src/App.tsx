import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AttendanceLog,
  AuthUser,
  BackendConfig,
  CameraId,
  CameraInfo,
  DayStatus,
  Employee,
  Lang,
  NavTab,
  Theme,
  TodayEmployeeRow,
} from './types';
import { DEFAULT_CONFIG, INITIAL_CAMERAS } from './data/defaults';
import { API_URL, WS_URL } from './config';
import { localDateKey } from './lib/trend';
import {
  ApiError,
  clearLogsLive,
  createEmployeeLive,
  deleteEmployeeLive,
  EmployeeInput,
  fetchCameraRunning,
  fetchLiveAttendance,
  fetchLiveEmployees,
  setCamerasLive,
  updateEmployeeLive,
  uploadEmployeePhoto,
} from './services/api';
import { DashboardLayout } from './components/DashboardLayout';
import { LogDetailModal } from './components/LogDetailModal';
import { EmployeeModal } from './components/EmployeeModal';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CamerasPage } from './pages/CamerasPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { AttendancePage } from './pages/AttendancePage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { HelpPage } from './pages/HelpPage';

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('davaktiv_lang');
    return saved === 'ru' || saved === 'en' || saved === 'uz' ? saved : 'uz';
  });

  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('davaktiv_theme_v2');
    return saved === 'light' || saved === 'dark' ? saved : 'light';
  });

  const [config, setConfig] = useState<BackendConfig>(() => {
    try {
      const saved = localStorage.getItem('davaktiv_config');
      const base = saved ? { ...DEFAULT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CONFIG;
      return { ...base, mode: 'live' as const, apiUrl: API_URL, wsUrl: WS_URL };
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem('davaktiv_user');
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [assistantOpen, setAssistantOpen] = useState(false);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [cameras, setCameras] = useState<CameraInfo[]>(INITIAL_CAMERAS);
  const [wsConnected, setWsConnected] = useState(false);

  const [inspectedLog, setInspectedLog] = useState<AttendanceLog | null>(null);
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [enrollPrefillPhoto, setEnrollPrefillPhoto] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('davaktiv_lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('davaktiv_theme_v2', theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('davaktiv_config', JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    try {
      if (user) localStorage.setItem('davaktiv_user', JSON.stringify(user));
      else localStorage.removeItem('davaktiv_user');
    } catch {
      /* brauzer xotirasi yopiq bo'lishi mumkin */
    }
  }, [user]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(id);
  }, [notice]);

  const token = user?.token;

  const reloadLive = useCallback(async () => {
    if (!token) return;
    try {
      const empData = await fetchLiveEmployees(config.apiUrl, token);
      const logData = await fetchLiveAttendance(config.apiUrl, token, empData);
      setEmployees(empData);
      setLogs(logData);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        setNotice({ text: 'Seans tugadi, qayta kiring.', ok: false });
      } else {
        console.error('Live sync error:', err);
      }
    }
  }, [config.apiUrl, token]);

  // Jonli ma'lumot + WebSocket bildirishnomalari (uzilsa o'zi qayta ulanadi)
  useEffect(() => {
    if (!token) {
      setWsConnected(false);
      return;
    }
    let cancelled = false;
    let ws: WebSocket | null = null;
    let retryTimer: number | undefined;
    let debounceTimer: number | undefined;

    const connect = () => {
      ws = new WebSocket(config.wsUrl);
      ws.onopen = () => setWsConnected(true);
      ws.onclose = () => {
        setWsConnected(false);
        if (!cancelled) retryTimer = window.setTimeout(connect, 3000);
      };
      ws.onerror = () => ws?.close();
      ws.onmessage = () => {
        window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(reloadLive, 700);
      };
    };

    reloadLive();
    connect();
    const poll = window.setInterval(reloadLive, 60000); // zaxira yangilash

    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
      window.clearTimeout(debounceTimer);
      window.clearInterval(poll);
      ws?.close();
    };
  }, [token, config.wsUrl, reloadLive]);

  // Kameralarning haqiqiy holati
  useEffect(() => {
    if (!token) return;
    fetchCameraRunning(config.apiUrl).then((running) => {
      if (running === null) return;
      setCameras((prev) => prev.map((c) => ({ ...c, running, connected: running })));
    });
  }, [token, config.apiUrl]);

  const todayKey = localDateKey(new Date());
  const todayLogs = useMemo(
    () => logs.filter((l) => l.timestamp.slice(0, 10) === todayKey),
    [logs, todayKey]
  );

  const camerasView = useMemo(
    () =>
      cameras.map((c) => {
        const mine = todayLogs.filter((l) => l.camera_id === c.id);
        return { ...c, detections_today: mine.length, last_event_at: mine[0]?.timestamp ?? null };
      }),
    [cameras, todayLogs]
  );

  // Compute Today's First-In / Last-Out summary per active employee (matching GET /api/attendance/today)
  const todayRows: TodayEmployeeRow[] = useMemo(() => {
    return employees
      .filter((e) => e.is_active)
      .map((emp) => {
        const empLogs = todayLogs.filter((l) => l.is_known && l.employee_id === emp.id);
        const ins = empLogs
          .filter((l) => l.direction === 'IN')
          .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
        const outs = empLogs
          .filter((l) => l.direction === 'OUT')
          .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

        const first_in = ins[0] ?? null;
        const last_out = outs[outs.length - 1] ?? null;

        let day_status: DayStatus = 'absent';
        if (first_in) {
          day_status = first_in.status;
        }

        return { employee: emp, first_in, last_out, day_status };
      });
  }, [employees, todayLogs]);

  const camerasRunning = cameras.some((c) => c.running);

  const fail = (err: unknown, fallback: string) =>
    setNotice({ text: err instanceof Error ? err.message : fallback, ok: false });

  const handleToggleAllCameras = async () => {
    if (!user) return;
    const nextRunning = !camerasRunning;
    try {
      await setCamerasLive(config.apiUrl, user.token, nextRunning);
      setCameras((prev) => prev.map((c) => ({ ...c, running: nextRunning, connected: nextRunning })));
    } catch (err) {
      fail(err, 'Kamerani boshqarib bo\'lmadi');
    }
  };

  const handleToggleSingleCamera = (camId: CameraId) => {
    setCameras((prev) =>
      prev.map((c) => (c.id === camId ? { ...c, running: !c.running } : c))
    );
  };

  const handleSimulatePass = () => {
    /* jonli rejimda simulyatsiya yo'q */
  };

  const handleSaveEmployee = async (
    data: Omit<
      Employee,
      'id' | 'created_at' | 'embeddings_count' | 'quality_score' | 'avatar_seed'
    >,
    photoDataUrl?: string | null
  ) => {
    if (!user) return;
    const input: EmployeeInput = {
      full_name: data.full_name,
      employee_id_number: data.employee_id_number,
      position: data.position,
      phone: data.phone,
      expected_arrival_time: data.expected_arrival_time,
      expected_departure_time: data.expected_departure_time,
    };
    const editing = editingEmployee;
    const prefill = enrollPrefillPhoto;
    setEditingEmployee(null);
    setEnrollPrefillPhoto(null);

    let id = 0;
    try {
      if (editing) {
        id = editing.id;
        await updateEmployeeLive(config.apiUrl, user.token, id, input);
      } else {
        id = await createEmployeeLive(config.apiUrl, user.token, input);
      }
    } catch (err) {
      fail(err, 'Xodimni saqlab bo\'lmadi');
      return;
    }

    // Yangi rasm: tahrirlashda faqat o'zgargan bo'lsa; yangi xodimda begona rasmidan ham olinadi
    const photoSource =
      photoDataUrl && photoDataUrl !== editing?.photo_path ? photoDataUrl : !editing ? prefill : null;
    try {
      if (photoSource) await uploadEmployeePhoto(config.apiUrl, user.token, id, photoSource);
      setNotice({ text: 'Xodim saqlandi.', ok: true });
    } catch (err) {
      fail(err, 'Rasmni saqlab bo\'lmadi');
    }
    await reloadLive();
  };

  const handleDeleteEmployee = async (id: number) => {
    if (!user) return;
    try {
      await deleteEmployeeLive(config.apiUrl, user.token, id);
      await reloadLive();
    } catch (err) {
      fail(err, 'Xodimni o\'chirib bo\'lmadi');
    }
  };

  const handleClearLogs = async () => {
    if (!user) return;
    try {
      await clearLogsLive(config.apiUrl, user.token);
      setLogs([]);
    } catch (err) {
      fail(err, 'Jurnalni tozalab bo\'lmadi');
    }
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
    <>
      <DashboardLayout
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        lang={lang}
        onChangeLang={setLang}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        camerasRunning={camerasRunning}
        onToggleCameras={handleToggleAllCameras}
        user={user}
        config={config}
        wsConnected={wsConnected}
        globalSearch={globalSearch}
        onChangeSearch={setGlobalSearch}
        employees={employees}
        logs={todayLogs}
        todayRows={todayRows}
        onInspectLog={setInspectedLog}
        onSignOut={() => setUser(null)}
        assistantOpen={assistantOpen}
        onToggleAssistant={() => setAssistantOpen((o) => !o)}
        onOpenAssistant={() => setAssistantOpen(true)}
        onDataChanged={() => { void reloadLive(); }}
      >
        {activeTab === 'dashboard' && (
          <DashboardPage
            lang={lang}
            user={user}
            config={config}
            employees={employees}
            logs={todayLogs}
            allLogs={logs}
            todayRows={todayRows}
            cameras={camerasView}
            globalSearch={globalSearch}
            onInspectLog={setInspectedLog}
            onEditEmployee={(emp) => {
              setEditingEmployee(emp);
              setEnrollPrefillPhoto(null);
              setEmployeeModalOpen(true);
            }}
            onToggleSingleCamera={handleToggleSingleCamera}
            onSimulatePass={handleSimulatePass}
            onEnrollUnknown={handleEnrollUnknown}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'cameras' && (
          <CamerasPage
            lang={lang}
            config={config}
            cameras={camerasView}
            logs={todayLogs}
            onToggleSingleCamera={handleToggleSingleCamera}
            onSimulatePass={handleSimulatePass}
            onInspectLog={setInspectedLog}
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

        {activeTab === 'settings' && (
          <SettingsPage
            lang={lang}
            onChangeLang={setLang}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            config={config}
            user={user}
            onSaveConfig={(next) => setConfig(next)}
          />
        )}

        {activeTab === 'help' && (
          <HelpPage
            lang={lang}
            onOpenAssistant={() => setAssistantOpen(true)}
          />
        )}
      </DashboardLayout>

      <LogDetailModal
        log={inspectedLog}
        matchThreshold={config.matchThreshold}
        lang={lang}
        onClose={() => setInspectedLog(null)}
        onEnrollUnknown={handleEnrollUnknown}
      />

      {notice && (
        <div
          role="status"
          className={`fixed left-1/2 top-4 z-[60] max-w-[92vw] -translate-x-1/2 rounded-xl px-4 py-2.5 text-sm font-medium shadow-xl ${
            notice.ok ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}
          onClick={() => setNotice(null)}
        >
          {notice.text}
        </div>
      )}

      <EmployeeModal
        open={employeeModalOpen}
        employee={editingEmployee}
        lang={lang}
        onClose={() => {
          setEmployeeModalOpen(false);
          setEditingEmployee(null);
        }}
        onSave={handleSaveEmployee}
      />
    </>
  );
}
