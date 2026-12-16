import React, { useMemo, useRef, useState } from 'react';
import { Bot, Send, X, Loader2 } from 'lucide-react';
import {
  AgentMessage,
  AttendanceLog,
  BackendConfig,
  Employee,
  Lang,
  TodayEmployeeRow,
} from '../types';
import { useT } from '../i18n';
import { askAgentChat } from '../services/api';

interface AIAssistantProps {
  open: boolean;
  onToggle: () => void;
  lang: Lang;
  config: BackendConfig;
  employees: Employee[];
  logs: AttendanceLog[];
  todayRows: TodayEmployeeRow[];
}

export const AIAssistant: React.FC<AIAssistantProps> = ({
  open,
  onToggle,
  lang,
  config,
  employees,
  logs,
  todayRows,
}) => {
  const t = useT(lang);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const attendanceContext = useMemo(() => {
    const present = todayRows.filter((r) => r.day_status !== 'absent');
    const late = todayRows.filter((r) => r.day_status === 'late');
    const absent = todayRows.filter((r) => r.day_status === 'absent');
    const unknown = logs.filter((l) => !l.is_known);
    const exits = logs.filter((l) => l.direction === 'OUT');

    return {
      total_employees: employees.filter((e) => e.is_active).length,
      present_count: present.length,
      attendance_rate_pct: employees.length
        ? Math.round((present.length / employees.length) * 100)
        : 0,
      exits_count: exits.length,
      unknown_persons_count: unknown.length,
      late_employees: late.map((r) => ({
        name: r.employee.full_name,
        position: r.employee.position,
        arrival: r.first_in?.timestamp,
        expected: r.employee.expected_arrival_time,
      })),
      absent_employees: absent.map((r) => ({
        name: r.employee.full_name,
        position: r.employee.position,
      })),
      recent_events: logs.slice(0, 8).map((l) => ({
        name: l.is_known ? l.employee_name : 'Unknown Person',
        direction: l.direction,
        status: l.status,
        confidence: l.confidence,
        timestamp: l.timestamp,
      })),
    };
  }, [employees, logs, todayRows]);

  const sendQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: AgentMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    setTimeout(() => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }, 30);

    try {
      const reply = await askAgentChat(config, trimmed, attendanceContext, lang);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply,
          timestamp: new Date().toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text:
            err instanceof Error
              ? err.message
              : 'Unable to reach AI assistant.',
          timestamp: new Date().toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }, 40);
    }
  };

  const quickPrompts = [
    t('agent_q1'),
    t('agent_q2'),
    t('agent_q3'),
    t('agent_q4'),
  ];

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open && (
        <div className="mb-3 flex h-[480px] w-[370px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-[#00C995]/30 bg-[#061522] text-white shadow-[0_24px_60px_rgba(6,21,34,0.55)]">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#0E2B42] bg-[#081B2A] px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#00C995] to-[#00BFA6] text-[#061522] shadow-[0_0_16px_rgba(0,201,149,0.4)]">
                <Bot className="h-4.5 w-4.5" />
                <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#081B2A] bg-[#00F0B5]" />
              </div>
              <div>
                <p className="font-display text-xs font-semibold text-white">
                  {t('agent_title')}
                </p>
                <p className="text-[11px] text-[#00F0B5]">
                  {t('agent_subtitle')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggle}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-[#0B2231] hover:text-white"
              aria-label="Close assistant"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto p-4 text-xs"
          >
            {messages.length === 0 && (
              <div className="space-y-2.5">
                <p className="text-slate-300">{t('agent_subtitle')}:</p>
                <div className="flex flex-col gap-1.5">
                  {quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendQuestion(q)}
                      className="rounded-xl border border-[#12334B] bg-[#0B2231] px-3 py-2 text-left text-xs text-slate-200 hover:border-[#00C995]/50 hover:text-[#00F0B5] transition-all"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-[#00C995] to-[#00BFA6] text-[#061522] font-semibold'
                      : m.error
                        ? 'border border-rose-500/40 bg-rose-950/50 text-rose-200'
                        : 'border border-[#12334B] bg-[#0B2231] text-slate-100'
                  }`}
                >
                  {m.text}
                </div>
                <span className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">
                  {m.timestamp}
                </span>
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#12334B] bg-[#0B2231] px-3 py-2 text-xs text-[#00F0B5]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>...</span>
              </div>
            )}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="flex items-center gap-2 border-t border-[#0E2B42] bg-[#081B2A] p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('agent_placeholder')}
              className="flex-1 rounded-xl border border-[#163A54] bg-[#061522] px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-[#00C995] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#00C995] to-[#00BFA6] text-[#061522] hover:brightness-110 disabled:opacity-50 transition-all"
              aria-label={t('agent_send')}
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher */}
      <button
        type="button"
        onClick={onToggle}
        className="flex h-12 items-center gap-2.5 rounded-full border border-[#00C995]/40 bg-[#061522] px-4 text-xs font-semibold text-white shadow-[0_8px_28px_rgba(0,201,149,0.28)] hover:border-[#00F0B5] transition-all whitespace-nowrap"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-[#00C995]/20 text-[#00F0B5]">
          <Bot className="h-3.5 w-3.5" />
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#00F0B5]" />
        </span>
        <span>{t('agent_title')}</span>
      </button>
    </div>
  );
};
