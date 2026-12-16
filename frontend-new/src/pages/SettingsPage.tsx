import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Server, ShieldCheck, BellRing, UserCircle2, Sun, Moon } from 'lucide-react';
import { AuthUser, BackendConfig, Lang, Theme, UserRole } from '../types';
import { useT } from '../i18n';
import { createAdminLive } from '../services/api';

interface SettingsPageProps {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  theme: Theme;
  onToggleTheme: () => void;
  config: BackendConfig;
  user: AuthUser;
  onSaveConfig: (next: BackendConfig) => void;
}

const CARD_CLASS =
  'rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl shadow-[0_4px_24px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78';

const INPUT_CLASS =
  'w-full rounded-xl border border-slate-200 bg-[#F3F7FC] px-3 py-2 font-mono text-xs text-[#101D2D] focus:border-[#00C995] focus:bg-white focus:outline-none dark:border-[#16334A] dark:bg-[#061522] dark:text-white';

export const SettingsPage: React.FC<SettingsPageProps> = ({
  lang,
  onChangeLang,
  theme,
  onToggleTheme,
  config,
  user,
  onSaveConfig,
}) => {
  const t = useT(lang);
  const [draft, setDraft] = useState<BackendConfig>(config);
  const [savedBanner, setSavedBanner] = useState(false);
  const [activeSection, setActiveSection] = useState<
    'system' | 'profile' | 'notifications' | 'security'
  >('system');

  const [adminEmail, setAdminEmail] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminRole, setAdminRole] = useState<UserRole>('admin');
  const [adminStatus, setAdminStatus] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(draft);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminStatus(null);
    if (!adminEmail.trim() || !adminPass.trim()) return;

    try {
      await createAdminLive(draft, user.token, adminEmail.trim(), adminPass, adminRole);
      setAdminStatus(`Foydalanuvchi ${adminEmail} yaratildi.`);
      setAdminEmail('');
      setAdminPass('');
    } catch (err: unknown) {
      setAdminStatus(err instanceof Error ? err.message : 'Failed to create admin');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#101D2D] dark:text-white">
            {t('set_title')}
          </h1>
          <p className="mt-0.5 text-xs text-[#718096] dark:text-slate-400">
            {user.email} · {user.role}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-[#16334A] dark:bg-[#0B1D2E]">
          {(
            [
              ['system', t('set_tab_system'), Server],
              ['profile', t('set_tab_profile'), UserCircle2],
              ['notifications', t('set_tab_notifications'), BellRing],
              ['security', t('set_tab_security'), ShieldCheck],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeSection === id
                  ? 'bg-[#081B2A] text-white dark:bg-[#00C995] dark:text-[#061522]'
                  : 'text-[#718096] hover:text-[#101D2D] dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Main Configuration Form */}
        <form
          onSubmit={handleSave}
          className={`lg:col-span-7 p-6 space-y-5 ${CARD_CLASS}`}
        >
          {(activeSection === 'system' || activeSection === 'security') && (
            <>
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-[#16334A]">
                <Server className="h-4 w-4 text-[#00C995]" />
                <h2 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
                  {t('set_tab_system')}
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                    {t('set_api_url')}
                  </label>
                  <input
                    type="url"
                    value={draft.apiUrl}
                    readOnly
                    className={INPUT_CLASS + ' opacity-70'}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                    {t('set_ws_url')}
                  </label>
                  <input
                    type="text"
                    value={draft.wsUrl}
                    readOnly
                    className={INPUT_CLASS + ' opacity-70'}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label className="font-medium text-[#101D2D] dark:text-slate-300">
                      {t('set_threshold')}
                    </label>
                    <span className="font-mono font-semibold text-[#00C995] tabular-nums">
                      {draft.matchThreshold.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.30"
                    max="0.65"
                    step="0.01"
                    value={draft.matchThreshold}
                    onChange={(e) =>
                      setDraft({ ...draft, matchThreshold: Number(e.target.value) })
                    }
                    className="w-full accent-[#00C995]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                    {t('set_cooldown')}
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={draft.cooldownSec}
                    onChange={(e) =>
                      setDraft({ ...draft, cooldownSec: Number(e.target.value) || 30 })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </>
          )}

          {activeSection === 'profile' && (
            <>
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-[#16334A]">
                <UserCircle2 className="h-4 w-4 text-[#00C995]" />
                <h2 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
                  {t('set_tab_profile')}
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-[#F3F7FC] p-4 dark:border-[#16334A] dark:bg-[#061522]">
                  <p className="text-[11px] text-[#718096]">{t('login_email')}</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-[#101D2D] dark:text-white">
                    {user.email}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F3F7FC] p-4 dark:border-[#16334A] dark:bg-[#061522]">
                  <p className="text-[11px] text-[#718096]">{t('set_admin_role')}</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-[#00C995]">
                    {user.role}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                    {t('set_lang_label')}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['uz', 'ru', 'en'] as Lang[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onChangeLang(code)}
                        className={`rounded-xl border py-2 text-xs font-semibold uppercase transition-colors ${
                          lang === code
                            ? 'border-[#00C995] bg-[#00C995]/10 text-[#059669] dark:text-[#00F0B5]'
                            : 'border-slate-200 text-[#718096] dark:border-[#16334A]'
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
                    {t('set_theme_label')}
                  </label>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F3F7FC] py-2 text-xs font-semibold text-[#101D2D] dark:border-[#16334A] dark:bg-[#061522] dark:text-white"
                  >
                    {theme === 'dark' ? (
                      <>
                        <Sun className="h-4 w-4 text-[#00F0B5]" />
                        <span>Light Mode</span>
                      </>
                    ) : (
                      <>
                        <Moon className="h-4 w-4 text-[#081B2A]" />
                        <span>Dark Mode</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          {activeSection === 'notifications' && (
            <>
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-[#16334A]">
                <BellRing className="h-4 w-4 text-[#00C995]" />
                <h2 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
                  {t('set_tab_notifications')}
                </h2>
              </div>

              <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F3F7FC] p-4 text-xs font-medium text-[#101D2D] dark:border-[#16334A] dark:bg-[#061522] dark:text-white cursor-pointer">
                <span>{t('set_telegram_toggle')}</span>
                <input
                  type="checkbox"
                  checked={draft.telegramEnabled}
                  onChange={(e) =>
                    setDraft({ ...draft, telegramEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#00C995]"
                />
              </label>
            </>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
              {t('set_bot_lang')}
            </label>
            <select
              value={draft.botLang}
              onChange={(e) => setDraft({ ...draft, botLang: e.target.value as Lang })}
              className="w-full rounded-xl border border-slate-200 bg-[#F3F7FC] px-3 py-2 text-xs text-[#101D2D] focus:border-[#00C995] focus:outline-none dark:border-[#16334A] dark:bg-[#061522] dark:text-white sm:max-w-xs"
            >
              <option value="uz">O&apos;zbek (uz)</option>
              <option value="ru">Русский (ru)</option>
              <option value="en">English (en)</option>
            </select>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-[#16334A]">
            {savedBanner ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10B981]">
                <Check className="h-3.5 w-3.5" />
                {t('set_saved')}
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#00C995] to-[#00BFA6] px-4 py-2 text-xs font-semibold text-[#061522] shadow-[0_6px_20px_rgba(0,201,149,0.28)] hover:brightness-110 transition-all whitespace-nowrap"
            >
              {t('set_save')}
            </button>
          </div>
        </form>

        {/* Admin Provisioning (SUPER_ADMIN) */}
        <form
          onSubmit={handleCreateAdmin}
          className={`lg:col-span-5 p-6 space-y-4 h-fit ${CARD_CLASS}`}
        >
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-[#16334A]">
            <ShieldCheck className="h-4 w-4 text-[#00C995]" />
            <h2 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
              {t('set_create_admin')}
            </h2>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
              {t('set_admin_email')}
            </label>
            <input
              type="email"
              required
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="hr@davaktiv.uz"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
              {t('set_admin_pass')}
            </label>
            <input
              type="password"
              required
              value={adminPass}
              onChange={(e) => setAdminPass(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#101D2D] dark:text-slate-300">
              {t('set_admin_role')}
            </label>
            <select
              value={adminRole}
              onChange={(e) => setAdminRole(e.target.value as UserRole)}
              className="w-full rounded-xl border border-slate-200 bg-[#F3F7FC] px-3 py-2 font-mono text-xs text-[#101D2D] focus:border-[#00C995] focus:outline-none dark:border-[#16334A] dark:bg-[#061522] dark:text-white"
            >
              <option value="admin">admin</option>
              <option value="operator">operator</option>
            </select>
          </div>

          {adminStatus && (
            <p className="text-xs font-medium text-[#00C995]">{adminStatus}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-[#081B2A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B2231] dark:bg-[#00C995] dark:text-[#061522] transition-colors whitespace-nowrap"
          >
            {t('set_admin_btn')}
          </button>
        </form>
      </div>
    </motion.div>
  );
};
