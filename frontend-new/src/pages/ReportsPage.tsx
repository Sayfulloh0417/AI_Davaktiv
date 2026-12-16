import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Download, Printer } from 'lucide-react';
import { AttendanceLog, Employee, Lang, TodayEmployeeRow } from '../types';
import { useT } from '../i18n';
import { AttendanceChart } from '../components/AttendanceChart';
import { ChartCard } from '../components/ChartCard';
import { buildAnalytics } from '../lib/analytics';
import { BiometricAvatar } from '../components/BiometricAvatar';
import { StatusLabel } from '../components/StatusLabel';

interface ReportsPageProps {
  lang: Lang;
  employees: Employee[];
  logs: AttendanceLog[];
  todayRows: TodayEmployeeRow[];
}

const CARD_CLASS =
  'rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl shadow-[0_4px_24px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78';

export const ReportsPage: React.FC<ReportsPageProps> = ({
  lang,
  employees,
  logs,
  todayRows,
}) => {
  const t = useT(lang);
  const todayStr = new Date().toISOString().slice(0, 10);
  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(todayStr);
  const [periodTab, setPeriodTab] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const deptRows = useMemo(() => {
    const map = new Map<
      string,
      { dept: string; total: number; onTime: number; late: number; absent: number }
    >();

    todayRows.forEach((row) => {
      const dept = row.employee.department || 'Operations';
      if (!map.has(dept)) {
        map.set(dept, { dept, total: 0, onTime: 0, late: 0, absent: 0 });
      }
      const entry = map.get(dept)!;
      entry.total += 1;
      if (row.day_status === 'on_time') entry.onTime += 1;
      else if (row.day_status === 'late') entry.late += 1;
      else if (row.day_status === 'absent') entry.absent += 1;
    });

    return Array.from(map.values());
  }, [todayRows]);

  const { analyticsByRange, weekTrend } = useMemo(
    () => buildAnalytics({ logs, employees, todayRows, lang, fromDate, toDate }),
    [logs, employees, todayRows, lang, fromDate, toDate]
  );

  const handleExportCsv = () => {
    const headers = [
      'Employee ID',
      'Full Name',
      'Department',
      'Position',
      'First Entry',
      'Last Exit',
      'Status',
    ];
    const rows = todayRows.map((r) => [
      r.employee.employee_id_number,
      r.employee.full_name,
      r.employee.department,
      r.employee.position,
      r.first_in ? r.first_in.timestamp : '',
      r.last_out ? r.last_out.timestamp : '',
      r.day_status,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `davaktiv-report-${fromDate}-to-${toDate}.csv`;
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
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#101D2D] dark:text-white">
            {t('rep_title')}
          </h1>
          <p className="mt-0.5 font-mono text-xs text-[#718096] dark:text-slate-400 tabular-nums">
            {employees.length} {t('kpi_active_suffix')} · {logs.length} {t('rep_total_passes')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5 dark:border-[#16334A] dark:bg-[#0B1D2E]">
            {(
              [
                ['daily', t('rep_daily')],
                ['weekly', t('rep_weekly')],
                ['monthly', t('rep_monthly')],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setPeriodTab(k)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  periodTab === k
                    ? 'bg-[#081B2A] text-white dark:bg-[#00C995] dark:text-[#061522]'
                    : 'text-[#718096] hover:text-[#101D2D] dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label={t('rep_from')}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-[#101D2D] focus:border-[#00C995] focus:outline-none dark:border-[#16334A] dark:bg-[#0B1D2E] dark:text-white"
            />
            <span className="text-[#718096]">–</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label={t('rep_to')}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-[#101D2D] focus:border-[#00C995] focus:outline-none dark:border-[#16334A] dark:bg-[#0B1D2E] dark:text-white"
            />
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#101D2D] hover:border-[#00C995]/50 dark:border-[#16334A] dark:bg-[#0B1D2E] dark:text-white transition-colors whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5 text-[#00C995]" />
            {t('rep_print_pdf')}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00C995] to-[#00BFA6] px-3.5 py-2 text-xs font-semibold text-[#061522] shadow-[0_6px_20px_rgba(0,201,149,0.28)] hover:brightness-110 transition-all whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            {t('rep_export_csv')}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ChartCard
            title={t('analytics_title')}
            subtitle={
              periodTab === 'daily'
                ? t('rep_daily')
                : periodTab === 'monthly'
                  ? t('rep_monthly')
                  : t('rep_weekly')
            }
            lang={lang}
            dataByRange={analyticsByRange}
          />
        </div>

        <div className={`lg:col-span-5 p-5 ${CARD_CLASS}`}>
          <h3 className="mb-4 font-display text-base font-semibold text-[#101D2D] dark:text-white">
            {t('rep_weekly_chart')}
          </h3>
          <AttendanceChart
            data={weekTrend}
            lang={lang}
            labels={{
              onTime: t('status_on_time'),
              late: t('status_late'),
              absent: t('status_absent'),
            }}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Department Breakdown */}
        <div className={`lg:col-span-6 overflow-hidden ${CARD_CLASS}`}>
          <div className="border-b border-slate-200/80 px-5 py-4 dark:border-[#16334A]">
            <h3 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
              {t('rep_dept_breakdown')}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-[#F3F7FC]/70 text-xs font-medium text-[#718096] dark:border-[#16334A] dark:bg-[#081B2A]/60 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3">{t('emp_department')}</th>
                  <th className="px-3 py-3 text-right">{t('status_on_time')}</th>
                  <th className="px-3 py-3 text-right">{t('status_late')}</th>
                  <th className="px-3 py-3 text-right">{t('status_absent')}</th>
                  <th className="py-3 pl-3 pr-5 text-right">{t('rep_punctuality_rate')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs dark:divide-[#16334A]/60">
                {deptRows.map((row) => {
                  const pct = row.total
                    ? Math.round((row.onTime / row.total) * 100)
                    : 0;
                  return (
                    <tr
                      key={row.dept}
                      className="h-11 hover:bg-[#F3F7FC]/80 dark:hover:bg-[#081B2A]/50 transition-colors"
                    >
                      <td className="pl-5 pr-3 font-semibold text-[#101D2D] dark:text-white">
                        {row.dept}
                      </td>
                      <td className="px-3 text-right font-mono font-semibold text-[#10B981] tabular-nums">
                        {row.onTime}
                      </td>
                      <td className="px-3 text-right font-mono font-semibold text-[#F59E0B] tabular-nums">
                        {row.late}
                      </td>
                      <td className="px-3 text-right font-mono text-[#718096] dark:text-slate-400 tabular-nums">
                        {row.absent}
                      </td>
                      <td className="pl-3 pr-5 text-right font-mono font-bold text-[#00C995] tabular-nums">
                        {pct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Employee Punctuality Performance */}
        <div className={`lg:col-span-6 overflow-hidden ${CARD_CLASS}`}>
          <div className="border-b border-slate-200/80 px-5 py-4 dark:border-[#16334A]">
            <h3 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
              {t('rep_emp_perf')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#16334A]/60 max-h-[340px] overflow-y-auto">
            {todayRows.map((row) => (
              <div
                key={row.employee.id}
                className="flex items-center justify-between gap-3 px-5 py-3 text-xs hover:bg-[#F3F7FC]/70 dark:hover:bg-[#081B2A]/50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BiometricAvatar
                    name={row.employee.full_name}
                    photoUrl={row.employee.photo_path}
                    seed={row.employee.avatar_seed}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#101D2D] dark:text-white">
                      {row.employee.full_name}
                    </p>
                    <p className="truncate text-[11px] text-[#718096]">
                      {row.employee.department} · {row.employee.expected_arrival_time}
                    </p>
                  </div>
                </div>
                <StatusLabel
                  status={row.day_status}
                  label={t(`status_${row.day_status}`)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
