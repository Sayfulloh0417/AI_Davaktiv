import React, { useState } from 'react';
import { AuthUser, BackendConfig, Lang, Theme, UserRole } from '../types';
import { useT } from '../i18n';
import { createAdminLive } from '../services/api';

interface SettingsPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  theme: Theme;
  onToggleTheme: () => void;
  config: BackendConfig;
  user: AuthUser;
  onSaveConfig: (next: BackendConfig) => void;
}

const INPUT_CLASS =
  'h-9 w-full rounded-md border border-[#E3E6EA] bg-white px-3 text-[13px] text-[#111827] focus:border-[#1D4ED8] focus:outline-none dark:border-[#2A3342] dark:bg-[#0C0F14] dark:text-slate-100 dark:focus:border-[#3B82F6]';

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
  const [section, setSection] = useState<'general' | 'connection' | 'telegram' | 'users'>('general');
  const [draft, setDraft] = useState<BackendConfig>(config);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminRole, setAdminRole] = useState<UserRole>('admin');
  const [adminMsg, setAdminMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(draft);
    setSavedMsg('Sozlamalar saqlandi.');
    setTimeout(() => setSavedMsg(null), 2500);
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    if (!adminEmail.trim() || !adminPass.trim()) {
      setAdminMsg({ text: 'Email va parolni kiriting.', ok: false });
      return;
    }
    if (config.mode === 'demo') {
      setAdminMsg({
        text: `Namuna rejimida "${adminEmail.trim()}" (${adminRole}) qo‘shildi.`,
        ok: true,
      });
      setAdminName('');
      setAdminEmail('');
      setAdminPass('');
      return;
    }
    try {
      await createAdminLive(config.apiUrl, user.token, {
        full_name: adminName.trim() || adminEmail.split('@')[0],
        email: adminEmail.trim(),
        password: adminPass,
        role: adminRole,
      });
      setAdminMsg({ text: 'Administrator yaratildi.', ok: true });
      setAdminName('');
      setAdminEmail('');
      setAdminPass('');
    } catch (err) {
      setAdminMsg({
        text: err instanceof Error ? err.message : 'Xatolik yuz berdi',
        ok: false,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[#E3E6EA] dark:border-[#232A36]">
        {(
          [
            ['general', t('settings_general')],
            ['connection', t('settings_connection')],
            ['telegram', t('settings_telegram')],
            ['users', t('settings_users')],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
              section === id
                ? 'border-[#1D4ED8] text-[#1D4ED8] dark:border-[#3B82F6] dark:text-[#60A5FA]'
                : 'border-transparent text-[#5A6577] hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {section === 'general' && (
        <div className="max-w-xl space-y-6 rounded-lg border border-[#E3E6EA] bg-white p-6 dark:border-[#232A36] dark:bg-[#141922]">
          <div>
            <p className="text-xs font-medium text-[#374151] dark:text-slate-300">
              Interfeys tili
            </p>
            <div className="mt-2 inline-flex rounded-md border border-[#E3E6EA] p-0.5 dark:border-[#2A3342]">
              {(
                [
                  ['uz', 'O‘zbekcha'],
                  ['ru', 'Русский'],
                  ['en', 'English'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                    lang === code
                      ? 'bg-[#111827] text-white dark:bg-slate-100 dark:text-[#111827]'
                      : 'text-[#5A6577] hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#E3E6EA] pt-5 dark:border-[#232A36]">
            <p className="text-xs font-medium text-[#374151] dark:text-slate-300">
              Ko‘rinish mavzusi
            </p>
            <div className="mt-2 inline-flex rounded-md border border-[#E3E6EA] p-0.5 dark:border-[#2A3342]">
              <button
                type="button"
                onClick={() => {
                  if (theme === 'dark') onToggleTheme();
                }}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  theme === 'light'
                    ? 'bg-[#111827] text-white'
                    : 'text-[#5A6577] hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Yorug‘
              </button>
              <button
                type="button"
                onClick={() => {
                  if (theme === 'light') onToggleTheme();
                }}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-slate-100 text-[#111827]'
                    : 'text-[#5A6577] hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Qorong‘i
              </button>
            </div>
          </div>
        </div>
      )}

      {(section === 'connection' || section === 'telegram') && (
        <form
          onSubmit={handleSave}
          className="max-w-xl space-y-5 rounded-lg border border-[#E3E6EA] bg-white p-6 dark:border-[#232A36] dark:bg-[#141922]"
        >
          {section === 'connection' ? (
            <>
              <div>
                <p className="text-xs font-medium text-[#374151] dark:text-slate-300">
                  Ish rejimi
                </p>
                <div className="mt-2 inline-flex rounded-md border border-[#E3E6EA] p-0.5 dark:border-[#2A3342]">
                  {(['demo', 'live'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDraft((d) => ({ ...d, mode: m }))}
                      className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                        draft.mode === m
                          ? 'bg-[#1D4ED8] text-white'
                          : 'text-[#5A6577] hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {m === 'demo' ? t('demo_badge') : t('live_badge')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="cfg-api" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                  FastAPI Backend URL
                </label>
                <input
                  id="cfg-api"
                  type="text"
                  value={draft.apiUrl}
                  onChange={(e) => setDraft((d) => ({ ...d, apiUrl: e.target.value }))}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="cfg-ws" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                  WebSocket URL
                </label>
                <input
                  id="cfg-ws"
                  type="text"
                  value={draft.wsUrl}
                  onChange={(e) => setDraft((d) => ({ ...d, wsUrl: e.target.value }))}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cfg-thresh" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                    Moslik chegarasi (MATCH_THRESHOLD)
                  </label>
                  <input
                    id="cfg-thresh"
                    type="number"
                    step="0.01"
                    min="0.2"
                    max="0.9"
                    value={draft.matchThreshold}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, matchThreshold: Number(e.target.value) || 0.45 }))
                    }
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>

                <div>
                  <label htmlFor="cfg-cool" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                    Takroriy qayd tanaffusi (soniya)
                  </label>
                  <input
                    id="cfg-cool"
                    type="number"
                    min="10"
                    max="1800"
                    value={draft.cooldownSec}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, cooldownSec: Number(e.target.value) || 180 }))
                    }
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#111827] dark:text-slate-100">
                    Telegram kanalga bildirishnoma yuborish
                  </p>
                  <p className="text-xs text-[#5A6577] dark:text-slate-400">
                    Kelish, ketish va noma’lum shaxs rasmlari darhol kanalga yuboriladi.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draft.telegramEnabled}
                  onChange={(e) => setDraft((d) => ({ ...d, telegramEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-[#1D4ED8]"
                />
              </label>

              <div>
                <label htmlFor="cfg-botlang" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                  Bot xabarlari tili
                </label>
                <select
                  id="cfg-botlang"
                  value={draft.botLang}
                  onChange={(e) => setDraft((d) => ({ ...d, botLang: e.target.value as Lang }))}
                  className={INPUT_CLASS}
                >
                  <option value="uz">O‘zbekcha</option>
                  <option value="ru">Русский</option>
                  <option value="en">English</option>
                </select>
              </div>
            </>
          )}

          <div className="flex items-center gap-3 border-t border-[#E3E6EA] pt-4 dark:border-[#232A36]">
            <button
              type="submit"
              className="h-9 rounded-md bg-[#1D4ED8] px-4 text-[13px] font-medium text-white hover:bg-[#1E40AF]"
            >
              {t('btn_save')}
            </button>
            {savedMsg && (
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {savedMsg}
              </span>
            )}
          </div>
        </form>
      )}

      {section === 'users' && (
        <form
          onSubmit={handleCreateAdmin}
          className="max-w-xl space-y-4 rounded-lg border border-[#E3E6EA] bg-white p-6 dark:border-[#232A36] dark:bg-[#141922]"
        >
          <p className="text-xs text-[#5A6577] dark:text-slate-400">
            Panelga kirish uchun yangi administrator yoki operator qo‘shish.
          </p>

          <div>
            <label htmlFor="adm-name" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
              To‘liq ism
            </label>
            <input
              id="adm-name"
              type="text"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              className={INPUT_CLASS}
              placeholder="Masalan: Akmal Rustamov"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="adm-email" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                {t('login_email')}
              </label>
              <input
                id="adm-email"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className={INPUT_CLASS}
                placeholder="operator@davaktiv.uz"
              />
            </div>

            <div>
              <label htmlFor="adm-role" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
                Rol
              </label>
              <select
                id="adm-role"
                value={adminRole}
                onChange={(e) => setAdminRole(e.target.value as UserRole)}
                className={INPUT_CLASS}
              >
                <option value="admin">Admin</option>
                <option value="operator">Operator</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="adm-pass" className="mb-1 block text-xs font-medium text-[#374151] dark:text-slate-300">
              {t('login_password')}
            </label>
            <input
              id="adm-pass"
              type="password"
              value={adminPass}
              onChange={(e) => setAdminPass(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex items-center gap-3 border-t border-[#E3E6EA] pt-4 dark:border-[#232A36]">
            <button
              type="submit"
              className="h-9 rounded-md bg-[#1D4ED8] px-4 text-[13px] font-medium text-white hover:bg-[#1E40AF]"
            >
              Qo‘shish
            </button>
            {adminMsg && (
              <span
                className={`text-xs font-medium ${
                  adminMsg.ok
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {adminMsg.text}
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
};
