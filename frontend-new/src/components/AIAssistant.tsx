import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bot,
  Send,
  X,
  Loader2,
  Plus,
  Check,
  Ban,
  Download,
  Camera,
  Mic,
  MicOff,
  FileSpreadsheet,
} from 'lucide-react';
import { AgentAction, AgentServerMessage, AuthUser, BackendConfig, Lang } from '../types';
import { useT } from '../i18n';
import {
  askAgentChat,
  cancelAgentAction,
  confirmAgentAction,
  downloadAgentFile,
  getAgentConversation,
  newAgentConversation,
  uploadEmployeePhoto,
} from '../services/api';

interface AIAssistantProps {
  open: boolean;
  onToggle: () => void;
  lang: Lang;
  config: BackendConfig;
  user: AuthUser;
  /** Agent xodim qo'shgan/o'chirgan bo'lsa, sahifalardagi ro'yxatni yangilash uchun */
  onDataChanged?: () => void;
}

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

const SPEECH_LANG: Record<Lang, string> = { uz: 'uz-UZ', ru: 'ru-RU', en: 'en-US' };

function hm(iso: string | null): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

let tmpId = -1;

export const AIAssistant: React.FC<AIAssistantProps> = ({ open, onToggle, lang, config, user, onDataChanged }) => {
  const t = useT(lang);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [messages, setMessages] = useState<AgentServerMessage[]>([]);
  const [busyAction, setBusyAction] = useState<number | null>(null);
  const [photoState, setPhotoState] = useState<Record<number, 'uploading' | 'ok' | string>>({});
  const [listening, setListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const photoTarget = useRef<number | null>(null);

  const SpeechCtor =
    typeof window !== 'undefined'
      ? ((window as unknown as Record<string, unknown>).SpeechRecognition ||
          (window as unknown as Record<string, unknown>).webkitSpeechRecognition)
      : undefined;

  const scrollDown = useCallback((smooth = true) => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    }, 40);
  }, []);

  const replaceMessage = (id: number, m: AgentServerMessage) =>
    setMessages((prev) => prev.map((x) => (x.id === id ? m : x)));

  const errorMessage = (text: string): AgentServerMessage => ({
    id: tmpId--,
    role: 'assistant',
    text,
    created_at: new Date().toISOString(),
    error: true,
  });

  // Suhbat serverda saqlanadi: oyna yopilib ochilsa ham, sahifa yangilansa ham davom etadi
  const load = useCallback(async () => {
    if (!user.token) return;
    try {
      const conv = await getAgentConversation(config, user.token);
      setMessages(conv.messages);
      setLoaded(true);
      scrollDown(false);
    } catch (err) {
      setMessages([errorMessage(err instanceof Error ? err.message : t('agent_load_error'))]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.apiUrl, user.token]);

  useEffect(() => {
    if (open && !loaded) load();
    if (open) {
      scrollDown(false);
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [open, loaded, load, scrollDown]);

  useEffect(() => {
    setLoaded(false);
    setMessages([]);
  }, [user.token]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onToggle();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onToggle]);

  const sendQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const local: AgentServerMessage = { id: tmpId--, role: 'user', text: trimmed, created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, local]);
    setInput('');
    setLoading(true);
    scrollDown();
    try {
      const res = await askAgentChat(config, user.token, trimmed, lang);
      setMessages((prev) => [...prev, res.message]);
    } catch (err) {
      setMessages((prev) => [...prev, errorMessage(err instanceof Error ? err.message : 'Unable to reach AI assistant.')]);
    } finally {
      setLoading(false);
      scrollDown();
    }
  };

  const startNewChat = async () => {
    if (loading) return;
    if (messages.length > 0 && !window.confirm(t('agent_new_confirm'))) return;
    try {
      const conv = await newAgentConversation(config, user.token);
      setMessages(conv.messages);
      setPhotoState({});
      inputRef.current?.focus();
    } catch (err) {
      setMessages((prev) => [...prev, errorMessage(err instanceof Error ? err.message : 'Error')]);
    }
  };

  const setActionStatus = (msgId: number, actionId: number, patch: Partial<AgentAction>) =>
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, actions: m.actions?.map((a) => (a.id === actionId ? { ...a, ...patch } : a)) }
          : m
      )
    );

  const onConfirm = async (msgId: number, action: AgentAction) => {
    setBusyAction(action.id);
    try {
      const res = await confirmAgentAction(config, user.token, action.id);
      setActionStatus(msgId, action.id, { status: 'done', result: res.result });
      setMessages((prev) => [...prev, res.message]);
      onDataChanged?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error';
      setActionStatus(msgId, action.id, { status: 'failed', result: { error: msg } });
      setMessages((prev) => [...prev, errorMessage(`❌ ${msg}`)]);
    } finally {
      setBusyAction(null);
      scrollDown();
    }
  };

  const onCancel = async (msgId: number, action: AgentAction) => {
    setBusyAction(action.id);
    try {
      const res = await cancelAgentAction(config, user.token, action.id);
      setActionStatus(msgId, action.id, { status: 'cancelled' });
      setMessages((prev) => [...prev, res.message]);
    } catch (err) {
      setMessages((prev) => [...prev, errorMessage(err instanceof Error ? err.message : 'Error')]);
    } finally {
      setBusyAction(null);
      scrollDown();
    }
  };

  const pickPhoto = (employeeId: number) => {
    photoTarget.current = employeeId;
    fileRef.current?.click();
  };

  const onPhotoChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const empId = photoTarget.current;
    e.target.value = '';
    if (!file || empId == null) return;
    setPhotoState((s) => ({ ...s, [empId]: 'uploading' }));
    const url = URL.createObjectURL(file);
    try {
      await uploadEmployeePhoto(config.apiUrl, user.token, empId, url);
      setPhotoState((s) => ({ ...s, [empId]: 'ok' }));
      onDataChanged?.();
    } catch (err) {
      setPhotoState((s) => ({ ...s, [empId]: err instanceof Error ? err.message : 'Error' }));
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const toggleVoice = () => {
    if (!SpeechCtor) return;
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new (SpeechCtor as new () => SpeechRec)();
    rec.lang = SPEECH_LANG[lang];
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const said = Array.from(ev.results).map((r) => r[0].transcript).join(' ');
      setInput((prev) => (prev ? `${prev} ${said}` : said));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const quickPrompts = [t('agent_q1'), t('agent_q2'), t('agent_q3'), t('agent_q5'), t('agent_q6')];

  const statusLabel: Record<AgentAction['status'], string> = {
    pending: '',
    done: t('agent_done'),
    cancelled: t('agent_cancelled'),
    failed: t('agent_failed'),
    expired: t('agent_expired'),
  };

  const renderAction = (m: AgentServerMessage, a: AgentAction) => {
    const danger = a.action === 'delete_employee';
    return (
      <div
        key={a.id}
        className={`mt-2 w-full rounded-xl border p-3 ${
          danger ? 'border-rose-500/40 bg-rose-950/30' : 'border-[#00C995]/35 bg-[#00C995]/5'
        }`}
      >
        <p className="whitespace-pre-wrap text-[11.5px] leading-relaxed text-slate-100">{a.summary}</p>
        {a.status === 'pending' ? (
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => onConfirm(m.id, a)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all disabled:opacity-50 ${
                danger
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : 'bg-gradient-to-r from-[#00C995] to-[#00BFA6] text-[#061522] hover:brightness-110'
              }`}
            >
              {busyAction === a.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
              {t('agent_confirm')}
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => onCancel(m.id, a)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#163A54] px-3 py-1.5 text-[11px] text-slate-300 hover:text-white disabled:opacity-50"
            >
              <Ban className="h-3 w-3" />
              {t('agent_cancel')}
            </button>
          </div>
        ) : (
          <p
            className={`mt-2 text-[11px] font-semibold ${
              a.status === 'done' ? 'text-[#00F0B5]' : a.status === 'failed' ? 'text-rose-300' : 'text-slate-400'
            }`}
          >
            {statusLabel[a.status]}
            {a.status === 'failed' && a.result?.error ? `: ${a.result.error}` : ''}
          </p>
        )}
      </div>
    );
  };

  const renderPhotoButton = (empId: number) => {
    const st = photoState[empId];
    if (st === 'ok') return <p className="mt-2 text-[11px] font-semibold text-[#00F0B5]">✓ {t('agent_photo_ok')}</p>;
    return (
      <div className="mt-2">
        <button
          type="button"
          disabled={st === 'uploading'}
          onClick={() => pickPhoto(empId)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#00C995]/50 px-3 py-1.5 text-[11px] font-semibold text-[#00F0B5] hover:bg-[#00C995]/10 disabled:opacity-50"
        >
          {st === 'uploading' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Camera className="h-3 w-3" />}
          {t('agent_upload_photo')}
        </button>
        {st && st !== 'uploading' && <p className="mt-1 text-[11px] text-rose-300">{st}</p>}
      </div>
    );
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={onPhotoChosen} />
      <AnimatePresence>
        {open && (
          <motion.div
            key="agent-panel"
            initial={{ opacity: 0, scale: 0.4, y: 40, filter: 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.5, y: 30, filter: 'blur(6px)' }}
            transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.8 }}
            style={{ transformOrigin: 'bottom right' }}
            className="mb-3 flex h-[580px] max-h-[calc(100vh-6.5rem)] w-[410px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-[#00C995]/30 bg-[#061522] text-white shadow-[0_24px_60px_rgba(6,21,34,0.55)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#0E2B42] bg-[#081B2A] px-4 py-3">
              <div className="flex items-center gap-3">
                <motion.div
                  initial={{ rotate: -90, scale: 0.4 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.08 }}
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#00C995] to-[#00BFA6] text-[#061522] shadow-[0_0_16px_rgba(0,201,149,0.4)]"
                >
                  <Bot className="h-4.5 w-4.5" />
                  <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#081B2A] bg-[#00F0B5]" />
                </motion.div>
                <div>
                  <p className="font-display text-xs font-semibold text-white">{t('agent_title')}</p>
                  <p className="text-[11px] text-[#00F0B5]">{t('agent_subtitle')}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={startNewChat}
                  title={t('agent_new_chat')}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] text-slate-300 hover:bg-[#0B2231] hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t('agent_new_chat')}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggle}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-[#0B2231] hover:text-white"
                  aria-label="Close assistant"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              {!loaded && messages.length === 0 && (
                <div className="flex h-full items-center justify-center text-[#00F0B5]">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              )}
              {loaded && messages.length === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="space-y-2.5"
                >
                  <p className="text-slate-300">{t('agent_subtitle')}:</p>
                  <div className="flex flex-col gap-1.5">
                    {quickPrompts.map((q, i) => (
                      <motion.button
                        key={q}
                        type="button"
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.18 + i * 0.05 }}
                        onClick={() => sendQuestion(q)}
                        className="rounded-xl border border-[#12334B] bg-[#0B2231] px-3 py-2 text-left text-xs text-slate-200 hover:border-[#00C995]/50 hover:text-[#00F0B5] transition-colors"
                      >
                        {q}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}

              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3 py-2 leading-relaxed whitespace-pre-wrap break-words ${
                      m.role === 'user'
                        ? 'bg-gradient-to-r from-[#00C995] to-[#00BFA6] text-[#061522] font-semibold'
                        : m.error
                          ? 'border border-rose-500/40 bg-rose-950/50 text-rose-200'
                          : 'border border-[#12334B] bg-[#0B2231] text-slate-100'
                    }`}
                  >
                    {m.text}
                    {m.actions?.map((a) => renderAction(m, a))}
                    {m.files?.map((f) => (
                      <button
                        key={f.name}
                        type="button"
                        onClick={() =>
                          downloadAgentFile(config, user.token, f.url, f.name).catch((err) =>
                            setMessages((prev) => [...prev, errorMessage(err instanceof Error ? err.message : 'Error')])
                          )
                        }
                        className="mt-2 flex w-full items-center gap-2 rounded-xl border border-[#00C995]/40 bg-[#00C995]/10 px-3 py-2 text-left hover:bg-[#00C995]/20"
                      >
                        <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#00F0B5]" />
                        <span className="flex-1 text-[11px] text-slate-100">{f.title}</span>
                        <Download className="h-3.5 w-3.5 text-[#00F0B5]" />
                      </button>
                    ))}
                    {m.done_action?.action === 'add_employee' && renderPhotoButton(m.done_action.employee_id)}
                  </div>
                  <span className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">{hm(m.created_at)}</span>
                </motion.div>
              ))}

              {loading && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#12334B] bg-[#0B2231] px-3 py-2.5">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="h-1.5 w-1.5 rounded-full bg-[#00F0B5]"
                      animate={{ y: [0, -4, 0], opacity: [0.5, 1, 0.5] }}
                      transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(input);
              }}
              className="flex items-end gap-2 border-t border-[#0E2B42] bg-[#081B2A] p-3"
            >
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendQuestion(input);
                  }
                }}
                placeholder={listening ? t('agent_listening') : t('agent_placeholder')}
                className="max-h-28 min-h-[34px] flex-1 resize-none rounded-xl border border-[#163A54] bg-[#061522] px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-[#00C995] focus:outline-none"
              />
              {SpeechCtor ? (
                <button
                  type="button"
                  onClick={toggleVoice}
                  title={t('agent_voice')}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-all ${
                    listening
                      ? 'animate-pulse border-rose-400 bg-rose-500/20 text-rose-300'
                      : 'border-[#163A54] text-slate-300 hover:text-[#00F0B5]'
                  }`}
                >
                  {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                </button>
              ) : null}
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#00C995] to-[#00BFA6] text-[#061522] hover:brightness-110 disabled:opacity-50 transition-all"
                aria-label={t('agent_send')}
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher */}
      <motion.button
        type="button"
        onClick={onToggle}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.94 }}
        className="flex h-12 items-center gap-2.5 rounded-full border border-[#00C995]/40 bg-[#061522] px-4 text-xs font-semibold text-white shadow-[0_8px_28px_rgba(0,201,149,0.28)] hover:border-[#00F0B5] transition-colors whitespace-nowrap"
      >
        <motion.span
          animate={{ rotate: open ? 360 : 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="relative flex h-6 w-6 items-center justify-center rounded-full bg-[#00C995]/20 text-[#00F0B5]"
        >
          {open ? <X className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
          {!open && (
            <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00F0B5] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00F0B5]" />
            </span>
          )}
        </motion.span>
        <span>{t('agent_title')}</span>
      </motion.button>
    </div>
  );
};
