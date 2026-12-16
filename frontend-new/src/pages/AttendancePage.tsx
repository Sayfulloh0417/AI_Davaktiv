import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  Download,
} from 'lucide-react';
import { AttendanceLog, Lang } from '../types';
import { useT } from '../i18n';
import { BiometricAvatar } from '../components/BiometricAvatar';
import { StatusLabel } from '../components/StatusLabel';

interface AttendancePageProps {
  lang: Lang;
  logs: AttendanceLog[];
  globalSearch?: string;
  onInspectLog: (log: AttendanceLog) => void;
  onClearLogs: () => void;
}

export const AttendancePage: React.FC<AttendancePageProps> = ({
  lang,
  logs,
  globalSearch = '',
  onInspectLog,
  onClearLogs,
}) => {
  const t = useT(lang);
  const [filter, setFilter] = useState<
    'all' | 'on_time' | 'late' | 'early_leave' | 'unknown'
  >('all');
  const [dirFilter, setDirFilter] = useState<'all' | 'IN' | 'OUT'>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const effectiveQuery = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return logs.filter((log) => {
      if (filter === 'unknown') {
        if (log.is_known) return false;
      } else if (filter !== 'all') {
        if (!log.is_known || log.status !== filter) return false;
      }
      if (dirFilter !== 'all' && log.direction !== dirFilter) return false;
      if (dateFilter && !log.timestamp.startsWith(dateFilter)) return false;
      if (effectiveQuery) {
        return (
          (log.employee_name || '').toLowerCase().includes(effectiveQuery) ||
          (log.employee_id_number || '').toLowerCase().includes(effectiveQuery) ||
          (log.employee_position || '').toLowerCase().includes(effectiveQuery)
        );
      }
      return true;
    });
  }, [logs, filter, dirFilter, dateFilter, effectiveQuery]);

  const handleExportCsv = () => {
    const headers = ['ID', 'Employee', 'ID Number', 'Camera', 'Direction', 'Status', 'Confidence', 'Timestamp'];
    const rows = filtered.map((l) => [
      l.id,
      l.is_known ? l.employee_name || '' : 'Unknown',
      l.employee_id_number || '',
      l.camera_id,
      l.direction,
      l.is_known ? l.status : 'unknown',
      `${Math.round(l.confidence * 100)}%`,
      l.timestamp,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `davaktiv-attendance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#101D2D] dark:text-white">
            {t('att_title')}
          </h1>
          <p className="mt-0.5 font-mono text-xs text-[#718096] dark:text-slate-400 tabular-nums">
            {filtered.length} / {logs.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#101D2D] hover:border-[#00C995]/50 dark:border-[#16334A] dark:bg-[#0B1D2E] dark:text-white transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[#00C995]" />
            {t('rep_export_csv')}
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 dark:border-rose-900/60 dark:bg-rose-950/50">
              <span className="text-xs text-[#F43F5E]">
                {t('att_confirm_clear')}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearLogs();
                  setConfirmClear(false);
                }}
                className="rounded-lg bg-[#F43F5E] px-2.5 py-1 text-xs font-medium text-white whitespace-nowrap"
              >
                {t('att_clear')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg px-2 py-1 text-xs text-[#718096] whitespace-nowrap"
              >
                {t('emp_cancel')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={logs.length === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#101D2D] hover:border-rose-300 disabled:opacity-50 dark:border-[#16334A] dark:bg-[#0B1D2E] dark:text-slate-200 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5 text-[#F43F5E]" />
              {t('att_clear')}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl shadow-[0_4px_24px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200/80 p-4 dark:border-[#16334A] xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F3F7FC] p-0.5 dark:border-[#16334A] dark:bg-[#061522] overflow-x-auto">
              {(['all', 'on_time', 'late', 'early_leave', 'unknown'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === f
                      ? 'bg-[#081B2A] text-white dark:bg-[#00C995] dark:text-[#061522]'
                      : 'text-[#718096] hover:text-[#101D2D] dark:hover:text-white'
                  }`}
                >
                  {t(`filter_${f}`)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F3F7FC] p-0.5 dark:border-[#16334A] dark:bg-[#061522]">
              {(['all', 'IN', 'OUT'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDirFilter(d)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap ${
                    dirFilter === d
                      ? 'bg-[#081B2A] text-white dark:bg-[#00C995] dark:text-[#061522]'
                      : 'text-[#718096] hover:text-[#101D2D] dark:hover:text-white'
                  }`}
                >
                  {d === 'all' ? t('filter_all') : d}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-[#F3F7FC] px-2.5 py-1.5 font-mono text-xs text-[#101D2D] focus:border-[#00C995] focus:outline-none dark:border-[#16334A] dark:bg-[#061522] dark:text-white"
            />
            <div className="relative min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('search_placeholder')}
                className="w-full rounded-xl border border-slate-200 bg-[#F3F7FC] py-1.5 pl-8 pr-3 text-xs text-[#101D2D] focus:border-[#00C995] focus:bg-white focus:outline-none dark:border-[#16334A] dark:bg-[#061522] dark:text-white"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-[#F3F7FC]/70 text-xs font-medium text-[#718096] dark:border-[#16334A] dark:bg-[#081B2A]/60 dark:text-slate-400">
                <th className="py-3.5 pl-5 pr-3">{t('col_employee')}</th>
                <th className="px-3 py-3.5">{t('col_direction')}</th>
                <th className="px-3 py-3.5">{t('col_time')}</th>
                <th className="px-3 py-3.5 text-right">{t('col_confidence')}</th>
                <th className="px-3 py-3.5 text-right">{t('col_status')}</th>
                <th className="py-3.5 pl-3 pr-5 text-right">{t('col_actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#16334A]/60 text-xs">
              {filtered.map((log) => (
                <tr
                  key={log.id}
                  onClick={() => onInspectLog(log)}
                  className="cursor-pointer hover:bg-[#F3F7FC]/80 dark:hover:bg-[#081B2A]/50 transition-colors"
                >
                  <td className="py-3 pl-5 pr-3">
                    <div className="flex items-center gap-3">
                      <BiometricAvatar
                        name={log.employee_name}
                        photoUrl={log.snapshot_path}
                        seed={log.avatar_seed}
                        isKnown={log.is_known}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#101D2D] dark:text-white">
                          {log.is_known
                            ? log.employee_name
                            : `${t('status_unknown')} #${log.id}`}
                        </p>
                        <p className="font-mono text-[11px] text-[#718096] dark:text-slate-400">
                          {log.is_known ? log.employee_id_number : log.camera_id}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 font-mono text-[#101D2D] dark:text-slate-200">
                      {log.direction === 'IN' ? (
                        <ArrowDownLeft className="h-3.5 w-3.5 text-[#00C995]" />
                      ) : (
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#3B82F6]" />
                      )}
                      {log.direction} · {log.camera_id}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-[#718096] dark:text-slate-300 tabular-nums">
                    {new Date(log.timestamp).toLocaleString('en-GB')}
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-semibold text-[#00C995] tabular-nums">
                    {Math.round(log.confidence * 100)}%
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="inline-flex justify-end">
                      <StatusLabel
                        status={log.is_known ? log.status : 'unknown'}
                        label={
                          log.is_known
                            ? t(`status_${log.status}`)
                            : t('status_unknown')
                        }
                      />
                    </div>
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectLog(log);
                      }}
                      className="rounded-lg p-1.5 text-[#718096] hover:bg-[#00C995]/10 hover:text-[#00C995]"
                      aria-label={t('unknown_inspect')}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#718096]">
                    {t('att_empty')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};
