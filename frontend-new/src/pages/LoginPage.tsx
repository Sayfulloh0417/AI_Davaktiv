import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ScanFace,
  Sun,
  Moon,
  ArrowRight,
  ShieldCheck,
  Clock,
  BellRing,
  Sparkles,
} from 'lucide-react';
import { AuthUser, BackendConfig, Lang, Theme } from '../types';
import { useT } from '../i18n';
import { loginLiveBackend, setupSuperAdminLive } from '../services/api';
import { LoginVideoCanvas } from '../components/LoginVideoCanvas';

interface LoginPageProps {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  theme: Theme;
  onToggleTheme: () => void;
  config: BackendConfig;
  onSuccess: (user: AuthUser) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  lang,
  onChangeLang,
  theme,
  onToggleTheme,
  config,
  onSuccess,
}) => {
  const t = useT(lang);
  const [mode, setMode] = useState<'signin' | 'setup'>('signin');
  const [email, setEmail] = useState('admin@davaktiv.uz');
  const [password, setPassword] = useState('••••••••••••');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const heroCopy =
    lang === 'ru'
      ? {
          kicker: 'Интеллектуальный контроль рабочего времени',
          title: 'Безупречная дисциплина и безопасность нового поколения',
          desc: 'Сотрудники определяются естественно при входе в офис. Время прихода, аналитика и отчёты для руководства формируются автоматически без задержек.',
          f1: 'Автоматический учёт прихода и ухода без пропусков и журналов',
          f2: 'Мгновенные уведомления о посетителях и отклонениях от графика',
          f3: 'Встроенный интеллектуальный ассистент для анализа данных',
          m1: '0.2с',
          m1Label: 'Скорость отклика',
          m2: '99.4%',
          m2Label: 'Точность сверки',
          m3: '24/7',
          m3Label: 'Непрерывный контроль',
        }
      : lang === 'en'
        ? {
            kicker: 'Intelligent Workforce Attendance & Access Suite',
            title: 'Precision workplace discipline and effortless security',
            desc: 'Team members are recognized naturally as they walk through the entrance. Arrival metrics, attendance patterns, and executive reports update automatically.',
            f1: 'Automatic entry and exit logging without cards or manual checks',
            f2: 'Instant alerts for schedule exceptions and unrecognized visitors',
            f3: 'Built-in AI intelligence assistant for instant reporting',
            m1: '0.2s',
            m1Label: 'Response Time',
            m2: '99.4%',
            m2Label: 'Match Precision',
            m3: '24/7',
            m3Label: 'Continuous Guard',
          }
        : {
            kicker: 'Zamonaviy davomat va xavfsizlik boshqaruvi',
            title: 'Ish intizomi va tashriflar nazoratining mukammal tizimi',
            desc: "Xodimlarning ishga kelishi va ketishi tabiiy harakat davomida avtomatik qayd etiladi. Kechikishlar hisoblanadi, hisobotlar tayyorlanadi va rahbariyatga tezkor yetkaziladi.",
            f1: "Xodimlarning kelish va ketish vaqtini qo'l mehnati va kartalarsiz yuritish",
            f2: "Begona tashriflar va kechikishlar bo'yicha bir zumda xabardor bo'lish",
            f3: 'Davomat natijalarini bir soniyada tahlil qiluvchi aqlli yordamchi',
            m1: '0.2s',
            m1Label: 'Aniqlash tezligi',
            m2: '99.4%',
            m2Label: 'Moslik aniqligi',
            m3: '24/7',
            m3Label: 'Uzluksiz nazorat',
          };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    setLoading(true);
    try {
      if (mode === 'setup') {
        await setupSuperAdminLive(config.apiUrl);
        setInfo('Super Admin created. You can now sign in.');
        setMode('signin');
      } else {
        const user = await loginLiveBackend(config.apiUrl, email.trim(), password);
        onSuccess(user);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden text-[#141518] dark:text-[#F6F5F0]">
      <LoginVideoCanvas theme={theme} />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-r from-stone-950/20 via-transparent to-stone-950/35 dark:from-[#050608]/55 dark:via-transparent dark:to-[#050608]/75"
      />

      <header className="relative z-10 flex h-16 items-center justify-between px-6 sm:px-10">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D4A853] text-[#0B0C0F] shadow-lg shadow-[#D4A853]/25">
            <ScanFace className="h-4.5 w-4.5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight">
            {t('brand')}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-xl border border-stone-300/80 bg-white/75 p-0.5 backdrop-blur-md dark:border-white/10 dark:bg-[#111318]/80">
            {(['uz', 'ru', 'en'] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase transition-colors ${
                  lang === code
                    ? 'bg-[#141518] text-white dark:bg-[#D4A853] dark:text-[#0B0C0F]'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-300/80 bg-white/75 text-stone-700 backdrop-blur-md hover:bg-white dark:border-white/10 dark:bg-[#111318]/80 dark:text-stone-200 dark:hover:bg-[#1A1D24] transition-colors"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 mx-auto w-full max-w-6xl px-6 py-8 grid items-center gap-12 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#D4A853]/35 bg-white/75 px-3 py-1.5 text-xs font-medium text-[#926C2A] backdrop-blur-md dark:border-[#D4A853]/30 dark:bg-[#111318]/80 dark:text-[#E5C178]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{heroCopy.kicker}</span>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-[-0.025em] sm:text-5xl leading-[1.1] [text-wrap:balance]">
            {heroCopy.title}
          </h1>

          <p className="max-w-xl text-sm sm:text-base leading-relaxed text-stone-700 dark:text-stone-300">
            {heroCopy.desc}
          </p>

          {/* Architectural Capability List */}
          <div className="grid gap-3 pt-1 sm:max-w-lg">
            <div className="flex items-center gap-3 rounded-xl border border-stone-300/60 bg-white/70 px-4 py-3 text-xs font-medium text-stone-800 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#111318]/75 dark:text-stone-200">
              <Clock className="h-4 w-4 shrink-0 text-[#B45309] dark:text-[#D4A853]" />
              <span>{heroCopy.f1}</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-stone-300/60 bg-white/70 px-4 py-3 text-xs font-medium text-stone-800 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#111318]/75 dark:text-stone-200">
              <BellRing className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span>{heroCopy.f2}</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-stone-300/60 bg-white/70 px-4 py-3 text-xs font-medium text-stone-800 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#111318]/75 dark:text-stone-200">
              <Sparkles className="h-4 w-4 shrink-0 text-[#B45309] dark:text-[#D4A853]" />
              <span>{heroCopy.f3}</span>
            </div>
          </div>

          {/* Sculptural Proof Strip */}
          <div className="grid grid-cols-3 gap-4 pt-2 sm:max-w-lg border-t border-stone-300/60 dark:border-white/10">
            <div>
              <p className="font-mono text-xl font-bold text-[#141518] dark:text-[#D4A853] tabular-nums">
                {heroCopy.m1}
              </p>
              <p className="text-[11px] text-stone-600 dark:text-stone-400">{heroCopy.m1Label}</p>
            </div>
            <div>
              <p className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {heroCopy.m2}
              </p>
              <p className="text-[11px] text-stone-600 dark:text-stone-400">{heroCopy.m2Label}</p>
            </div>
            <div>
              <p className="font-mono text-xl font-bold text-[#141518] dark:text-[#F6F5F0] tabular-nums">
                {heroCopy.m3}
              </p>
              <p className="text-[11px] text-stone-600 dark:text-stone-400">{heroCopy.m3Label}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5"
        >
          <div className="rounded-2xl border border-stone-300/80 bg-white/85 p-7 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.2)] backdrop-blur-2xl dark:border-white/[0.1] dark:bg-[#101217]/88 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_60px_-15px_rgba(0,0,0,0.75)] sm:p-8">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold tracking-tight">
                {t('login_title')}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                {t('login_subtitle')}
              </p>
            </div>

            {config.mode === 'live' && (
              <div className="mb-5 grid grid-cols-2 rounded-xl bg-stone-100 p-1 dark:bg-black/40">
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                    mode === 'signin'
                      ? 'bg-white text-stone-900 shadow-xs dark:bg-[#1B1E26] dark:text-white'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {t('login_signin_tab')}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('setup')}
                  className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                    mode === 'setup'
                      ? 'bg-white text-stone-900 shadow-xs dark:bg-[#1B1E26] dark:text-white'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {t('login_setup_tab')}
                </button>
              </div>
            )}

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
                {error}
              </div>
            )}

            {info && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                {info}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-stone-300">
                  {t('login_email')}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone-300/80 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#D4A853] focus:outline-none dark:border-white/10 dark:bg-[#07080B]/80 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-stone-300">
                  {t('login_password')}
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone-300/80 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#D4A853] focus:outline-none dark:border-white/10 dark:bg-[#07080B]/80 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#141518] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-stone-800 dark:bg-[#D4A853] dark:text-[#0B0C0F] dark:hover:bg-[#E0B764] disabled:opacity-60 transition-all"
              >
                <span>{mode === 'setup' ? t('login_setup_tab') : t('login_submit')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 border-t border-stone-200 pt-5 dark:border-white/10">
              <button
                type="button"
                onClick={() =>
                  onSuccess({
                    id: 1,
                    email: 'admin@davaktiv.uz',
                    role: 'SUPER_ADMIN',
                    token: 'demo-jwt-token',
                  })
                }
                className="w-full rounded-xl border border-stone-300/80 bg-stone-50 px-4 py-2.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-200 dark:hover:bg-white/[0.08] transition-colors"
              >
                {t('login_demo_btn')}
              </button>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};
