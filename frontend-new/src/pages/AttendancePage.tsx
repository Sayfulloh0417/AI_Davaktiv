import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { AttendanceLog, Lang } from '../types';
import { formatDateShort, formatTimeShort, useT } from '../i18n';
import { Avatar } from '../components/Avatar';
import { StatusText } from '../components/StatusText';

interface AttendancePageProps {
  lang: Lang;
  logs: AttendanceLog[];
  globalSearch: string;
  onInspectLog: (log: AttendanceLog) => void;
  onClearLogs: () => void;
}

export const AttendancePage: React.FC<AttendancePageProps> = ({
  lang,
  logs,
  globalSearch,
  onInspectLog,
  onClearLogs,
}) => {
  const t = useT(lang);
  const [dirFilter, setDirFilter] = useState<'all' | 'IN' | 'OUT'>('all');
  const [kindFilter, setKindFilter] = useState<'all' | 'known' | 'unknown'>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return logs.filter((log) => {
      if (dirFilter !== 'all' && log.direction !== dirFilter) return false;
      if (kindFilter === 'known' && !log.is_known) return false;
      if (kindFilter === 'unknown' && log.is_known) return false;
      if (dateFilter && !log.timestamp.startsWith(dateFilter)) return false;
      if (!q) return true;
      return (
        (log.employee_name || 'noma’lum shaxs').toLowerCase().includes(q) ||
        (log.employee_position || '').toLowerCase().includes(q) ||
        (log.employee_id_number || '').toLowerCase().includes(q) ||
        log.camera_id.toLowerCase().includes(q)
      );
    });
  }, [logs, dirFilter, kindFilter, dateFilter, globalSearch]);

  const displayed = filtered.slice(0, 80);

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#E3E6EA] bg-white p-0.5 dark:border-[#2A3342] dark:bg-[#141922]">
            {(
              [
                ['all', t('filter_all')],
                ['IN', t('dir_in')],
                ['OUT', t('dir_out')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setDirFilter(val)}
                className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  dirFilter === val
                    ? 'bg-[#111827] text-white dark:bg-slate-100 dark:text-[#111827]'
                    : 'text-[#5A6577] hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-md border border-[#E3E6EA] bg-white p-0.5 dark:border-[#2A3342] dark:bg-[#141922]">
            {(
              [
                ['all', t('filter_all')],
                ['known', 'Xodimlar'],
                ['unknown', t('filter_unknown')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setKindFilter(val)}
                className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  kindFilter === val
                    ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                    : 'text-[#5A6577] hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Sana bo‘yicha filtrlash"
            className="h-8 rounded-md border border-[#E3E6EA] bg-white px-2.5 font-mono text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none dark:border-[#2A3342] dark:bg-[#141922] dark:text-slate-100"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
            >
              Sana tozalash
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs tabular-nums text-[#5A6577] dark:text-slate-400">
            {filtered.length} ta yozuv
          </span>
          {logs.length > 0 &&
            (confirmClear ? (
              <div className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 dark:border-red-900 dark:bg-red-950/40">
                <button
                  type="button"
                  onClick={() => {
                    onClearLogs();
                    setConfirmClear(false);
                  }}
                  className="text-xs font-medium text-red-700 hover:underline dark:text-red-300"
                >
                  Tasdiqlash
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-xs text-[#5A6577] dark:text-slate-400"
                >
                  Bekor
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E3E6EA] bg-white px-3 text-xs font-medium text-[#374151] transition-colors hover:border-red-200 hover:text-red-700 dark:border-[#2A3342] dark:bg-[#141922] dark:text-slate-300 dark:hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('btn_clear_logs')}
              </button>
            ))}
        </div>
      </div>

      {/* Table */}
      <section className="overflow-hidden rounded-xl border border-indigo-200/70 bg-white/80 backdrop-blur-lg dark:border-indigo-400/20 dark:bg-[#10182C]/78">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#E3E6EA] bg-[#F8F9FA] text-xs font-medium text-[#5A6577] dark:border-[#232A36] dark:bg-[#10141C] dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">{t('col_employee')}</th>
                <th className="px-4 py-3">{t('col_camera')}</th>
                <th className="px-4 py-3">Yo‘nalish</th>
                <th className="px-4 py-3">{t('col_time')}</th>
                <th className="px-4 py-3 text-right">{t('col_confidence')}</th>
                <th className="px-5 py-3 text-right">{t('col_status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E6EA] dark:divide-[#232A36]">
              {displayed.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-[#5A6577] dark:text-slate-400">
                    {t('no_results')}
                  </td>
                </tr>
              ) : (
                displayed.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => onInspectLog(log)}
                    className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={log.snapshot_path}
                          name={log.employee_name || '?'}
                          size="sm"
                          isUnknown={!log.is_known}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#111827] dark:text-slate-100">
                            {log.is_known && log.employee_name
                              ? log.employee_name
                              : t('status_unknown')}
                          </p>
                          <p className="truncate text-xs text-[#5A6577] dark:text-slate-400">
                            {log.employee_position || (log.is_known ? 'Xodim' : 'Yuz bazasida yo‘q')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5A6577] dark:text-slate-400">
                      {log.camera_id === 'cam_in' ? 'CAM-01 · Kirish' : 'CAM-02 · Chiqish'}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#374151] dark:text-slate-300">
                      {log.direction === 'IN' ? t('dir_in') : t('dir_out')}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#111827] dark:text-slate-200">
                      {formatDateShort(log.timestamp, lang)} · {formatTimeShort(log.timestamp)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#5A6577] dark:text-slate-400">
                      {Math.round(log.confidence * 100)}%
                    </td>
                    <td className="px-5 py-3 text-right">
                      <StatusText status={log.is_known ? log.status : 'unknown'} lang={lang} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > displayed.length && (
          <p className="border-t border-[#E3E6EA] px-5 py-3 text-xs text-[#5A6577] dark:border-[#232A36] dark:text-slate-400">
            Eng so‘nggi {displayed.length} ta yozuv ko‘rsatilmoqda (jami {filtered.length} ta).
          </p>
        )}
      </section>
    </div>
  );
};
