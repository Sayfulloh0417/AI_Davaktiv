import React, { useState } from 'react';
import { ArrowRight, Sun, Moon } from 'lucide-react';
import { AuthUser, BackendConfig, Lang, Theme } from '../types';
import { useT } from '../i18n';
import { loginLiveBackend, setupSuperAdminLive } from '../services/api';
import { LoginDetectionScene } from '../components/LoginDetectionScene';

interface LoginPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  theme: Theme;
  onToggleTheme: () => void;
  config: BackendConfig;
  onSuccess: (user: AuthUser) => void;
}

const INPUT_CLASS =
  'h-10 w-full rounded-lg border border-indigo-200/80 bg-white/90 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 dark:border-indigo-500/25 dark:bg-[#131C33]/90 dark:text-slate-100 dark:focus:border-sky-400';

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
  const [password, setPassword] = useState('••••••••');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (config.mode === 'demo' && mode === 'signin') {
      onSuccess({
        id: 1,
        email: email.trim() || 'admin@davaktiv.uz',
        role: 'SUPER_ADMIN',
        token: 'demo-token',
        full_name: 'Administrator',
      });
      return;
    }

    setLoading(true);
    try {
      if (mode === 'setup') {
        await setupSuperAdminLive(config.apiUrl);
        setInfo('Super Admin yaratildi. Endi tizimga kirishingiz mumkin.');
        setMode('signin');
      } else {
        const user = await loginLiveBackend(config.apiUrl, email.trim(), password);
        onSuccess(user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kirish amalga oshmadi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      {/* Left animated face detection & arrival/departure scene */}
      <div className="relative hidden overflow-hidden lg:col-span-6 lg:block xl:col-span-7">
        <LoginDetectionScene />
      </div>

      {/* Right colorful frosted form panel */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#EEF2FF] via-[#F5F9FF] to-[#ECFDF5] px-6 py-8 sm:px-12 lg:col-span-6 xl:col-span-5 dark:from-[#0B1224] dark:via-[#0F1932] dark:to-[#0A1F2B]">
        {/* Soft corner glow accents */}
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-45 blur-3xl dark:opacity-30"
          style={{ background: 'radial-gradient(circle, rgba(79,70,229,0.38), transparent 70%)' }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full opacity-40 blur-3xl dark:opacity-25"
          style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.35), transparent 70%)' }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2 lg:invisible">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-teal-500 text-xs font-bold text-white">
              DA
            </div>
            <span className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              DavAktiv
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-indigo-200/70 bg-white/75 p-0.5 backdrop-blur-sm dark:border-indigo-500/25 dark:bg-[#131C33]/80">
              {(['uz', 'ru', 'en'] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase transition-colors ${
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
              aria-label="Mavzuni almashtirish"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200/70 bg-white/75 text-indigo-700 backdrop-blur-sm hover:bg-white dark:border-indigo-500/25 dark:bg-[#131C33]/80 dark:text-sky-300 dark:hover:bg-[#1B2746]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="relative z-10 mx-auto my-auto w-full max-w-sm py-10">
          <div className="rounded-2xl border border-indigo-200/70 bg-white/78 p-7 shadow-[0_18px_50px_-20px_rgba(79,70,229,0.28)] backdrop-blur-xl dark:border-indigo-400/20 dark:bg-[#10182C]/82 dark:shadow-[0_18px_50px_-20px_rgba(0,0,0,0.65)]">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('login_title')}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              {t('login_subtitle')}
            </p>

            <div className="mt-6 flex border-b border-indigo-100 dark:border-indigo-500/20">
              <button
                type="button"
                onClick={() => setMode('signin')}
                className={`-mb-px border-b-2 pb-2.5 pr-4 text-xs font-semibold transition-colors ${
                  mode === 'signin'
                    ? 'border-indigo-600 text-indigo-700 dark:border-sky-400 dark:text-sky-300'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                {t('login_signin_tab')}
              </button>
              <button
                type="button"
                onClick={() => setMode('setup')}
                className={`-mb-px border-b-2 px-4 pb-2.5 text-xs font-semibold transition-colors ${
                  mode === 'setup'
                    ? 'border-indigo-600 text-indigo-700 dark:border-sky-400 dark:text-sky-300'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                {t('login_setup_tab')}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'signin' && (
                <>
                  <div>
                    <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      {t('login_email')}
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      {t('login_password')}
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className={INPUT_CLASS}
                    />
                  </div>
                </>
              )}

              {error && (
                <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
                  {error}
                </p>
              )}
              {info && (
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{info}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 via-blue-600 to-teal-600 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all hover:brightness-110 disabled:opacity-50"
              >
                {mode === 'setup' ? t('login_setup_btn') : t('login_submit')}
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onSuccess({
                    id: 1,
                    email: 'admin@davaktiv.uz',
                    role: 'SUPER_ADMIN',
                    token: 'demo-token',
                    full_name: 'Administrator',
                  })
                }
                className="h-10 w-full rounded-lg border border-indigo-200/80 bg-white/80 text-sm font-medium text-indigo-800 transition-colors hover:bg-indigo-50 dark:border-indigo-400/25 dark:bg-[#131C33]/75 dark:text-sky-200 dark:hover:bg-[#1A2644]"
              >
                {t('login_demo_btn')}
              </button>
            </form>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} DavAktiv
        </p>
      </div>
    </div>
  );
};
