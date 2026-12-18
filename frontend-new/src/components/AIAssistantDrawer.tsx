import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  Send,
  Plus,
  Check,
  Ban,
  Download,
  Square,
  ImagePlus,
  PanelLeft,
  Pencil,
  Trash2,
  MessageSquare,
  Loader2,
} from 'lucide-react';
import {
  AgentAction,
  AgentConversation,
  AgentConversationSummary,
  AgentFile,
  AgentServerMessage,
  AttendanceLog,
  AuthUser,
  BackendConfig,
  Employee,
  EmployeeInput,
  Lang,
  TodayEmployeeRow,
} from '../types';
import { formatTimeShort, useT } from '../i18n';
import { buildAttendanceCsv, buildDepartmentStats } from '../lib/analytics';
import {
  askAgentChat,
  cancelAgentAction,
  confirmAgentAction,
  deleteAgentConversation,
  downloadAgentFile,
  getAgentConversation,
  listAgentConversations,
  newAgentConversation,
  openAgentConversation,
  renameAgentConversation,
  stopAgent,
} from '../services/api';
import { Robot } from './RobotLauncher';

interface AIAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  config: BackendConfig;
  user: AuthUser;
  employees: Employee[];
  todayRows: TodayEmployeeRow[];
  todayLogs: AttendanceLog[];
  onQuickAddEmployee: (input: EmployeeInput) => void;
  onDataChanged: () => void;
}

const QUICK_PROMPTS = [
  'Bugun kim kechikdi?',
  'Bugun kim kelmadi?',
  'Bo‘limlar bo‘yicha statistika',
  'Shu oy uchun Excel hisobot tayyorla',
];

const STATUS_TEXT: Record<AgentAction['status'], string> = {
  pending: 'Tasdiq kutilmoqda',
  done: 'Bajarildi.',
  cancelled: 'Bekor qilindi.',
  failed: 'Bajarilmadi.',
  expired: 'Muddati o‘tdi (30 daqiqa). Agentdan qayta so‘rang.',
};

// **qalin** matn va "* " ro'yxatlarini oddiy ko'rinishga keltiradi
function renderText(text: string): React.ReactNode {
  const lines = text.replace(/^\s*[*-] /gm, '• ').split('\n');
  return lines.map((line, i) => (
    <React.Fragment key={i}>
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
        part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
          <strong key={j}>{part.slice(2, -2)}</strong>
        ) : (
          <React.Fragment key={j}>{part}</React.Fragment>
        )
      )}
      {i < lines.length - 1 && <br />}
    </React.Fragment>
  ));
}

function fmtWhen(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit' });
}

export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({
  open,
  onClose,
  lang,
  config,
  user,
  employees,
  todayRows,
  todayLogs,
  onQuickAddEmployee,
  onDataChanged,
}) => {
  const t = useT(lang);
  const live = config.mode === 'live' && Boolean(user.token) && user.token !== 'demo-token';
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [messages, setMessages] = useState<AgentServerMessage[]>([]);
  const [canWrite, setCanWrite] = useState(true);
  const [conversations, setConversations] = useState<AgentConversationSummary[]>([]);
  const [historyOpen, setHistoryOpen] = useState(() => localStorage.getItem('davaktiv_agent_history') !== '0');
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameText, setRenameText] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [photos, setPhotos] = useState<Record<number, { file: File; preview: string }>>({});
  const [actionBusy, setActionBusy] = useState<number | null>(null);
  const [actionErrors, setActionErrors] = useState<Record<number, string>>({});
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const idRef = useRef(10);

  const applyConversation = useCallback((conv: AgentConversation) => {
    setMessages(conv.messages);
    setCanWrite(conv.can_write !== false);
    setActionErrors({});
  }, []);

  const refreshList = useCallback(async () => {
    if (!live) return;
    try {
      setConversations(await listAgentConversations(config, user.token));
    } catch {
      // ro'yxat yuklanmasa ham suhbat ishlayveradi
    }
  }, [live, config, user.token]);

  useEffect(() => {
    if (!open) return;
    if (live) {
      getAgentConversation(config, user.token)
        .then(applyConversation)
        .catch(() => {
          // backend o'chiq bo'lsa bo'sh qoladi
        });
      void refreshList();
    } else if (messages.length === 0) {
      setMessages([
        {
          id: 1,
          role: 'assistant',
          text: 'Salom! Men DavAktiv AI yordamchisiman. Bugungi davomat, kechikishlar, noma’lum shaxslar yoki bo‘limlar statistikasi bo‘yicha savol bering.',
          created_at: new Date().toISOString(),
        },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, live, config.apiUrl, user.token]);

  useEffect(() => {
    localStorage.setItem('davaktiv_agent_history', historyOpen ? '1' : '0');
  }, [historyOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 250);
  }, [open]);

  if (!open) return null;

  const generateDemoReply = (prompt: string): AgentServerMessage => {
    const q = prompt.toLowerCase();
    const id = idRef.current++;
    const lateRows = todayRows.filter((r) => r.day_status === 'late');
    const absentRows = todayRows.filter((r) => r.day_status === 'absent');
    const unknownLogs = todayLogs.filter((l) => !l.is_known);

    if (q.includes('kechik') || q.includes('late') || q.includes('опозд')) {
      if (lateRows.length === 0) {
        return {
          id,
          role: 'assistant',
          text: 'Bugun kechikkan xodimlar yo‘q.',
          created_at: new Date().toISOString(),
        };
      }
      const list = lateRows
        .map((r) => `• ${r.employee.full_name} — ${formatTimeShort(r.first_in?.timestamp)}`)
        .join('\n');
      return {
        id,
        role: 'assistant',
        text: `Bugun ${lateRows.length} nafar xodim kechikib keldi:\n${list}`,
        created_at: new Date().toISOString(),
      };
    }

    if (q.includes('kelmad') || q.includes('yo‘q') || q.includes('absent') || q.includes('отсут')) {
      if (absentRows.length === 0) {
        return {
          id,
          role: 'assistant',
          text: 'Bugun barcha faol xodimlar ishga kelgan.',
          created_at: new Date().toISOString(),
        };
      }
      const list = absentRows
        .map((r) => `• ${r.employee.full_name} (${r.employee.department})`)
        .join('\n');
      return {
        id,
        role: 'assistant',
        text: `Hozircha ${absentRows.length} nafar xodim kelmagan:\n${list}`,
        created_at: new Date().toISOString(),
      };
    }

    if (q.includes('csv') || q.includes('excel') || q.includes('hisobot') || q.includes('report')) {
      const csv = buildAttendanceCsv(todayRows);
      const file: AgentFile = {
        name: `davaktiv-hisobot-${new Date().toISOString().slice(0, 10)}.csv`,
        url: '',
        title: 'Bugungi davomat hisoboti (CSV)',
        csvContent: csv,
      };
      return {
        id,
        role: 'assistant',
        text: 'Bugungi davomat bo‘yicha tayyor CSV hisobot yaratildi. Quyidan yuklab olishingiz mumkin.',
        created_at: new Date().toISOString(),
        files: [file],
      };
    }

    if (q.includes('bo‘lim') || q.includes('bolim') || q.includes('stat') || q.includes('отдел')) {
      const depts = buildDepartmentStats(todayRows);
      const lines = depts
        .map(
          (d) =>
            `• ${d.department}: ${d.onTime + d.late}/${d.total} keldi (${d.late} kechikdi, ${d.absent} kelmagan)`
        )
        .join('\n');
      return {
        id,
        role: 'assistant',
        text: `Bo‘limlar bo‘yicha bugungi holat:\n${lines}`,
        created_at: new Date().toISOString(),
      };
    }

    if (q.includes('noma') || q.includes('begona') || q.includes('unknown')) {
      if (unknownLogs.length === 0) {
        return {
          id,
          role: 'assistant',
          text: 'Bugun noma’lum shaxs qayd etilmagan.',
          created_at: new Date().toISOString(),
        };
      }
      const lines = unknownLogs
        .slice(0, 5)
        .map(
          (l) =>
            `• ${formatTimeShort(l.timestamp)} — ${
              l.camera_id === 'cam_in' ? 'Kirish kamerasi' : 'Chiqish kamerasi'
            } (${Math.round(l.confidence * 100)}%)`
        )
        .join('\n');
      return {
        id,
        role: 'assistant',
        text: `Bugun ${unknownLogs.length} ta noma’lum tashrif qayd etildi:\n${lines}`,
        created_at: new Date().toISOString(),
      };
    }

    if (q.includes('qo‘sh') || q.includes('qosh') || q.includes('yangi xodim')) {
      const action: AgentAction = {
        id: Date.now(),
        action: 'add_employee',
        summary: 'Yangi xodim qo‘shish: "Temurbek Alimov" (Raqamli rivojlanish, 09:00–18:00)',
        status: 'pending',
        payload: {
          full_name: 'Temurbek Alimov',
          employee_id_number: `DA-${String(employees.length + 1).padStart(3, '0')}`,
          position: 'Mutaxassis',
          department: 'Raqamli rivojlanish',
          phone: '+998 90 500 10 20',
          expected_arrival_time: '09:00',
          expected_departure_time: '18:00',
        },
      };
      return {
        id,
        role: 'assistant',
        text: 'Amalni bajarishdan oldin tasdiqlang:',
        created_at: new Date().toISOString(),
        actions: [action],
      };
    }

    const present = todayRows.filter((r) => r.day_status !== 'absent').length;
    return {
      id,
      role: 'assistant',
      text: `Bugungi qisqa xulosa: jami ${employees.length} xodimdan ${present} nafari keldi, ${lateRows.length} nafari kechikdi, ${absentRows.length} nafari kelmagan, ${unknownLogs.length} ta noma’lum shaxs qayd etildi.`,
      created_at: new Date().toISOString(),
    };
  };

  const pushLocal = (text: string, error = false) => {
    setMessages((prev) => [
      ...prev,
      { id: -idRef.current++, role: 'assistant', text, created_at: new Date().toISOString(), error },
    ]);
  };

  const handleSend = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;
    setInput('');
    const userMsg: AgentServerMessage = {
      id: -idRef.current++,
      role: 'user',
      text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      if (live) {
        const res = await askAgentChat(config, user.token, text, lang);
        setMessages((prev) => [...prev, res.message]);
        if (res.message.actions?.length || res.message.files?.length) onDataChanged();
        void refreshList();
      } else {
        await new Promise((r) => setTimeout(r, 250));
        setMessages((prev) => [...prev, generateDemoReply(text)]);
      }
    } catch (err) {
      pushLocal(err instanceof Error ? err.message : 'Xatolik yuz berdi', true);
    } finally {
      setLoading(false);
      setStopping(false);
    }
  };

  const handleStop = async () => {
    if (!loading || stopping) return;
    setStopping(true);
    if (live) {
      try {
        await stopAgent(config, user.token);
      } catch {
        setStopping(false);
      }
    }
  };

  const markAction = (msgId: number, actionId: number, status: AgentAction['status']) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id !== msgId
          ? m
          : { ...m, actions: m.actions?.map((a) => (a.id === actionId ? { ...a, status } : a)) }
      )
    );
  };

  const pickPhoto = (actionId: number, file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setActionErrors((e) => ({ ...e, [actionId]: 'Faqat rasm fayli tanlang (JPG yoki PNG).' }));
      return;
    }
    setPhotos((prev) => {
      if (prev[actionId]) URL.revokeObjectURL(prev[actionId].preview);
      return { ...prev, [actionId]: { file, preview: URL.createObjectURL(file) } };
    });
    setActionErrors((e) => {
      const next = { ...e };
      delete next[actionId];
      return next;
    });
  };

  const handleAction = async (msgId: number, action: AgentAction, confirm: boolean) => {
    if (live) {
      const photo = photos[action.id]?.file;
      if (confirm && action.action === 'add_employee' && !photo) {
        setActionErrors((e) => ({ ...e, [action.id]: 'Avval xodimning yuz rasmini tanlang: rasmsiz kamera uni taniy olmaydi.' }));
        return;
      }
      setActionBusy(action.id);
      try {
        const res = confirm
          ? await confirmAgentAction(config, user.token, action.id, photo)
          : await cancelAgentAction(config, user.token, action.id);
        markAction(msgId, action.id, confirm ? 'done' : 'cancelled');
        setMessages((prev) => [...prev, res.message]);
        if (confirm) onDataChanged();
      } catch (err) {
        const text = err instanceof Error ? err.message : 'Amal bajarilmadi';
        setActionErrors((e) => ({ ...e, [action.id]: text }));
        // Rasm yaroqsiz bo'lsa amal ochiq qoladi; boshqa xatoda server holatini qayta o'qiymiz
        if (!text.startsWith('Rasm qabul') && !text.startsWith('Xodimning yuz rasmini')) {
          try {
            applyConversation(await getAgentConversation(config, user.token));
          } catch {
            // ignore
          }
        }
      } finally {
        setActionBusy(null);
      }
      return;
    }

    if (confirm && action.action === 'add_employee' && action.payload?.full_name) {
      onQuickAddEmployee({
        full_name: action.payload.full_name,
        employee_id_number: action.payload.employee_id_number || '',
        position: action.payload.position || 'Mutaxassis',
        department: action.payload.department || 'Umumiy bo‘lim',
        phone: action.payload.phone || '',
        expected_arrival_time: action.payload.expected_arrival_time || '09:00',
        expected_departure_time: action.payload.expected_departure_time || '18:00',
      });
    }
    markAction(msgId, action.id, confirm ? 'done' : 'cancelled');
  };

  const handleDownloadFile = async (file: AgentFile) => {
    if (file.csvContent) {
      const blob = new Blob(['\uFEFF' + file.csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    if (live && file.url) {
      try {
        await downloadAgentFile(config, user.token, file.url, file.name);
      } catch (err) {
        pushLocal(err instanceof Error ? err.message : 'Faylni yuklab bo‘lmadi', true);
      }
    }
  };

  const handleNewChat = async () => {
    if (loading) return;
    if (live) {
      try {
        applyConversation(await newAgentConversation(config, user.token));
        void refreshList();
        inputRef.current?.focus();
        return;
      } catch (err) {
        pushLocal(err instanceof Error ? err.message : 'Yangi suhbat ochilmadi', true);
        return;
      }
    }
    setMessages([
      {
        id: idRef.current++,
        role: 'assistant',
        text: 'Yangi suhbat boshlandi. Davomat yoki xodimlar haqida istalgan savolni yozing.',
        created_at: new Date().toISOString(),
      },
    ]);
  };

  const handleOpenConversation = async (id: number) => {
    if (loading) return;
    try {
      applyConversation(await openAgentConversation(config, user.token, id));
      void refreshList();
      if (window.innerWidth < 768) setHistoryOpen(false);
    } catch (err) {
      pushLocal(err instanceof Error ? err.message : 'Suhbat ochilmadi', true);
    }
  };

  const handleRename = async (id: number) => {
    const title = renameText.trim();
    setRenamingId(null);
    if (!title) return;
    try {
      await renameAgentConversation(config, user.token, id, title);
      setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)));
    } catch (err) {
      pushLocal(err instanceof Error ? err.message : 'Nomini o‘zgartirib bo‘lmadi', true);
    }
  };

  const handleDelete = async (id: number) => {
    setDeletingId(null);
    try {
      const res = await deleteAgentConversation(config, user.token, id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (res.was_current) {
        applyConversation(await getAgentConversation(config, user.token));
        void refreshList();
      }
    } catch (err) {
      pushLocal(err instanceof Error ? err.message : 'Suhbatni o‘chirib bo‘lmadi', true);
    }
  };

  const iconBtn =
    'flex h-8 w-8 items-center justify-center rounded-md text-[#5A6577] hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800';

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={t('assistant_title')}>
      <div className="agent-backdrop fixed inset-0 bg-black/35" onClick={onClose} aria-hidden="true" />
      <aside
        className={`agent-drawer relative z-10 flex h-full w-full border-l border-[#E3E6EA] bg-white shadow-xl dark:border-[#232A36] dark:bg-[#11151D] ${
          live && historyOpen ? 'max-w-[760px]' : 'max-w-md'
        }`}
      >
        {/* Suhbatlar ro'yxati */}
        {live && historyOpen && (
          <div className="absolute inset-y-0 left-0 z-20 flex w-64 flex-col border-r border-[#E3E6EA] bg-[#F8F9FA] md:static md:z-auto dark:border-[#232A36] dark:bg-[#0E1219]">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E3E6EA] px-3 dark:border-[#232A36]">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#5A6577] dark:text-slate-400">
                Suhbatlar
              </span>
              <button type="button" onClick={() => setHistoryOpen(false)} className={iconBtn} aria-label="Yopish">
                <PanelLeft className="h-4 w-4" />
              </button>
            </div>
            <div className="p-2">
              <button
                type="button"
                onClick={handleNewChat}
                disabled={loading}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[#E3E6EA] bg-white text-xs font-medium text-[#1D4ED8] hover:bg-slate-50 disabled:opacity-50 dark:border-[#2A3342] dark:bg-[#141922] dark:text-[#60A5FA] dark:hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('btn_new_chat')}
              </button>
            </div>
            <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
              {conversations.length === 0 && (
                <p className="px-2 py-4 text-center text-[11px] text-[#6B7280] dark:text-slate-500">Hali suhbat yo‘q</p>
              )}
              {conversations.map((c) => (
                <div
                  key={c.id}
                  className={`group rounded-md px-2 py-1.5 ${
                    c.current ? 'bg-[#E8EEFC] dark:bg-[#1A2340]' : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {renamingId === c.id ? (
                    <input
                      autoFocus
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      onBlur={() => void handleRename(c.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleRename(c.id);
                        if (e.key === 'Escape') {
                          e.stopPropagation();
                          setRenamingId(null);
                        }
                      }}
                      className="h-7 w-full rounded border border-[#1D4ED8] bg-white px-1.5 text-xs text-[#111827] focus:outline-none dark:bg-[#0C0F14] dark:text-slate-100"
                    />
                  ) : deletingId === c.id ? (
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="text-red-700 dark:text-red-300">O‘chirilsinmi?</span>
                      <span className="flex gap-1">
                        <button type="button" onClick={() => void handleDelete(c.id)} className="rounded bg-red-600 px-2 py-0.5 font-medium text-white">
                          Ha
                        </button>
                        <button type="button" onClick={() => setDeletingId(null)} className="rounded border border-[#E3E6EA] px-2 py-0.5 dark:border-[#2A3342] dark:text-slate-300">
                          Yo‘q
                        </button>
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleOpenConversation(c.id)}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                        title={c.title}
                      >
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-medium text-[#111827] dark:text-slate-200">{c.title}</span>
                          <span className="block text-[10px] text-[#6B7280] dark:text-slate-500">
                            {fmtWhen(c.updated_at)} · {c.messages} xabar
                          </span>
                        </span>
                      </button>
                      <span className="flex shrink-0 opacity-100 md:opacity-0 md:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(c.id);
                            setRenameText(c.title);
                          }}
                          className="rounded p-1 text-[#6B7280] hover:text-[#1D4ED8]"
                          aria-label="Nomini o‘zgartirish"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(c.id)}
                          className="rounded p-1 text-[#6B7280] hover:text-red-600"
                          aria-label="O‘chirish"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E3E6EA] px-4 dark:border-[#232A36]">
            <div className="flex min-w-0 items-center gap-2">
              {live && !historyOpen && (
                <button type="button" onClick={() => setHistoryOpen(true)} className={iconBtn} title="Suhbatlar" aria-label="Suhbatlar">
                  <PanelLeft className="h-4 w-4" />
                </button>
              )}
              <div className="min-w-0">
                <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-slate-100">
                  {t('assistant_title')}
                </h2>
                <p className="truncate text-[11px] text-[#5A6577] dark:text-slate-400">{t('assistant_subtitle')}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={handleNewChat} title={t('btn_new_chat')} aria-label={t('btn_new_chat')} className={iconBtn}>
                <Plus className="h-4 w-4" />
              </button>
              <button type="button" onClick={onClose} aria-label={t('btn_close')} className={iconBtn}>
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 && !loading && (
              <div className="pt-6 text-center text-xs text-[#5A6577] dark:text-slate-400">
                <div className="mx-auto mb-3 w-24">
                  <Robot />
                </div>
                Davomat, kechikishlar, xodimlar yoki hisobot haqida so‘rang.
                {live && canWrite && (
                  <span className="mt-1 block">Xodim qo‘shish, o‘zgartirish va o‘chirishni ham so‘rashingiz mumkin.</span>
                )}
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`agent-msg flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] break-words rounded-lg px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#1D4ED8] text-white'
                      : m.error
                        ? 'border border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200'
                        : 'border border-[#E3E6EA] bg-[#F8F9FA] text-[#111827] dark:border-[#232A36] dark:bg-[#141922] dark:text-slate-200'
                  }`}
                >
                  {renderText(m.text)}
                </div>

                {m.actions?.map((a) => {
                  const photo = photos[a.id];
                  const needsPhoto = live && a.action === 'add_employee';
                  const busy = actionBusy === a.id;
                  return (
                    <div
                      key={a.id}
                      className={`mt-2 w-full rounded-lg border bg-white p-3 text-xs dark:bg-[#141922] ${
                        a.action === 'delete_employee'
                          ? 'border-red-200 dark:border-red-900/60'
                          : 'border-[#E3E6EA] dark:border-[#232A36]'
                      }`}
                    >
                      <p className="whitespace-pre-line font-medium text-[#111827] dark:text-slate-100">{a.summary}</p>
                      {a.status === 'pending' && (live ? canWrite : true) ? (
                        <>
                          {needsPhoto && (
                            <div className="mt-2.5 flex items-center gap-2.5">
                              {photo ? (
                                <img src={photo.preview} alt="Yuz rasmi" className="h-12 w-12 rounded-md object-cover" />
                              ) : (
                                <div className="flex h-12 w-12 items-center justify-center rounded-md border border-dashed border-[#C7CDD6] text-[#9AA3AF] dark:border-[#2A3342]">
                                  <ImagePlus className="h-4 w-4" />
                                </div>
                              )}
                              <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-[#E3E6EA] px-2.5 font-medium text-[#374151] hover:bg-slate-50 dark:border-[#2A3342] dark:text-slate-300 dark:hover:bg-slate-800">
                                <ImagePlus className="h-3 w-3" />
                                {photo ? 'Boshqa rasm' : 'Rasm tanlash'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    pickPhoto(a.id, e.target.files?.[0]);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              {!photo && <span className="text-[11px] text-[#6B7280]">Yuz rasmi majburiy</span>}
                            </div>
                          )}
                          <div className="mt-2.5 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busy || (needsPhoto && !photo)}
                              onClick={() => void handleAction(m.id, a, true)}
                              className={`inline-flex h-7 items-center gap-1 rounded px-2.5 font-medium text-white disabled:opacity-50 ${
                                a.action === 'delete_employee' ? 'bg-red-600 hover:bg-red-700' : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                              }`}
                            >
                              {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                              {t('btn_confirm')}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleAction(m.id, a, false)}
                              className="inline-flex h-7 items-center gap-1 rounded border border-[#E3E6EA] px-2.5 font-medium text-[#374151] hover:bg-slate-50 disabled:opacity-50 dark:border-[#2A3342] dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              <Ban className="h-3 w-3" />
                              {t('btn_cancel')}
                            </button>
                          </div>
                        </>
                      ) : (
                        <p
                          className={`mt-2 font-medium ${
                            a.status === 'done'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : a.status === 'failed'
                                ? 'text-red-700 dark:text-red-300'
                                : 'text-[#5A6577] dark:text-slate-400'
                          }`}
                        >
                          {a.status === 'pending' ? 'Bu amalni faqat admin tasdiqlay oladi.' : STATUS_TEXT[a.status] || a.status}
                          {a.status === 'failed' && a.result?.error ? ` ${a.result.error}` : ''}
                        </p>
                      )}
                      {actionErrors[a.id] && (
                        <p className="mt-2 text-[11px] font-medium text-red-700 dark:text-red-300">{actionErrors[a.id]}</p>
                      )}
                    </div>
                  );
                })}

                {m.files?.map((f) => (
                  <button
                    key={f.name}
                    type="button"
                    onClick={() => void handleDownloadFile(f)}
                    className="mt-2 inline-flex items-center gap-2 rounded-md border border-[#E3E6EA] bg-white px-3 py-2 text-xs font-medium text-[#1D4ED8] hover:bg-slate-50 dark:border-[#232A36] dark:bg-[#141922] dark:text-[#60A5FA] dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {f.title || f.name}
                  </button>
                ))}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#5A6577] dark:text-slate-400">
                <span className="inline-block w-7" aria-hidden="true">
                  <Robot thinking />
                </span>
                <span className="agent-typing" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                {stopping ? 'To‘xtatilmoqda...' : 'Tahlil qilinmoqda...'}
              </div>
            )}
          </div>

          {/* Quick prompts + Composer */}
          <div className="border-t border-[#E3E6EA] p-4 dark:border-[#232A36]">
            {messages.filter((m) => m.role === 'user').length === 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    disabled={loading}
                    onClick={() => void handleSend(qp)}
                    className="rounded-md border border-[#E3E6EA] bg-[#F8F9FA] px-2.5 py-1 text-[11px] font-medium text-[#374151] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-50 dark:border-[#2A3342] dark:bg-[#141922] dark:text-slate-300 dark:hover:border-[#3B82F6] dark:hover:text-[#60A5FA]"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="flex items-end gap-2"
            >
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={t('assistant_placeholder')}
                aria-label={t('assistant_placeholder')}
                className="max-h-32 min-h-10 flex-1 resize-none rounded-md border border-[#E3E6EA] bg-[#F6F7F8] px-3 py-2.5 text-[13px] text-[#111827] placeholder:text-[#6B7280] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-[#2A3342] dark:bg-[#0C0F14] dark:text-slate-100 dark:focus:border-[#3B82F6]"
              />
              {loading ? (
                <button
                  type="button"
                  onClick={() => void handleStop()}
                  disabled={stopping}
                  aria-label="To‘xtatish"
                  title="To‘xtatish"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#111827] text-white transition-colors hover:bg-black disabled:opacity-60 dark:bg-slate-200 dark:text-[#111827]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Yuborish"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#1D4ED8] text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </button>
              )}
            </form>
          </div>
        </div>
      </aside>
    </div>
  );
};
