import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { AttendanceLog, Employee, Lang, TodayEmployeeRow } from '../types';
import { useT } from '../i18n';
import { buildAttendanceCsv, buildDepartmentStats, buildSeries } from '../lib/analytics';
import { AttendanceChart } from '../components/AttendanceChart';
import { Avatar } from '../components/Avatar';
import { StatusText } from '../components/StatusText';

interface ReportsPageProps {
  lang: Lang;
  employees: Employee[];
  logs: AttendanceLog[];
  todayRows: TodayEmployeeRow[];
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  lang,
  employees,
  logs,
  todayRows,
}) => {
  const t = useT(lang);
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

  const series = useMemo(
    () => buildSeries(logs, employees, period, lang),
    [logs, employees, period, lang]
  );

  const deptStats = useMemo(() => buildDepartmentStats(todayRows), [todayRows]);

  const employeeSummary = useMemo(() => {
    const daysWindow = period === 'daily' ? 1 : period === 'weekly' ? 7 : 14;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - (daysWindow - 1));
    cutoff.setHours(0, 0, 0, 0);

    return employees
      .filter((e) => e.is_active)
      .map((emp) => {
        const empLogs = logs.filter(
          (l) =>
            l.is_known &&
            l.employee_id === emp.id &&
            l.direction === 'IN' &&
            new Date(l.timestamp) >= cutoff
        );
        const daysPresent = new Set(empLogs.map((l) => l.timestamp.slice(0, 10))).size;
        const daysLate = new Set(
          empLogs.filter((l) => l.status === 'late').map((l) => l.timestamp.slice(0, 10))
        ).size;
        const rate = Math.min(100, Math.round((daysPresent / daysWindow) * 100));
        const todayRow = todayRows.find((r) => r.employee.id === emp.id);
        return { emp, daysPresent, daysLate, daysWindow, rate, todayStatus: todayRow?.day_status ?? 'absent' };
      })
      .sort((a, b) => b.rate - a.rate);
  }, [employees, logs, period, todayRows]);

  const handleExportCsv = () => {
    const csv = buildAttendanceCsv(todayRows);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `davaktiv-hisobot-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-[#E3E6EA] bg-white p-0.5 dark:border-[#2A3342] dark:bg-[#141922]">
          {(['daily', 'weekly', 'monthly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                period === p
                  ? 'bg-[#111827] text-white dark:bg-slate-100 dark:text-[#111827]'
                  : 'text-[#5A6577] hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {p === 'daily'
                ? t('range_daily')
                : p === 'weekly'
                  ? t('range_weekly')
                  : t('range_monthly')}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E3E6EA] bg-white px-3.5 text-[13px] font-medium text-[#111827] hover:bg-slate-50 dark:border-[#2A3342] dark:bg-[#141922] dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            {t('btn_print')}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 text-[13px] font-medium text-white hover:bg-[#1E40AF]"
          >
            <Download className="h-3.5 w-3.5" />
            {t('btn_export_csv')}
          </button>
        </div>
      </div>

      {/* Chart */}
      <section className="rounded-lg border border-[#E3E6EA] bg-white p-5 dark:border-[#232A36] dark:bg-[#141922]">
        <h2 className="font-display text-[15px] font-semibold text-[#111827] dark:text-slate-100">
          {t('chart_title')}
        </h2>
        <p className="mb-4 mt-0.5 text-xs text-[#5A6577] dark:text-slate-400">
          {t('chart_subtitle')}
        </p>
        <AttendanceChart points={series} lang={lang} height={240} />
      </section>

      {/* Department breakdown */}
      <section className="overflow-hidden rounded-xl border border-indigo-200/70 bg-white/80 backdrop-blur-lg dark:border-indigo-400/20 dark:bg-[#10182C]/78">
        <div className="border-b border-[#E3E6EA] px-5 py-4 dark:border-[#232A36]">
          <h2 className="font-display text-[15px] font-semibold text-[#111827] dark:text-slate-100">
            Bo‘limlar bo‘yicha bugungi ko‘rsatkich
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#E3E6EA] bg-[#F8F9FA] text-xs font-medium text-[#5A6577] dark:border-[#232A36] dark:bg-[#10141C] dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">{t('col_department')}</th>
                <th className="px-4 py-3 text-right">Jami</th>
                <th className="px-4 py-3 text-right">{t('status_on_time')}</th>
                <th className="px-4 py-3 text-right">{t('status_late')}</th>
                <th className="px-5 py-3 text-right">{t('status_absent')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E6EA] dark:divide-[#232A36]">
              {deptStats.map((d) => (
                <tr key={d.department}>
                  <td className="px-5 py-3 font-medium text-[#111827] dark:text-slate-100">
                    {d.department}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#374151] dark:text-slate-300">
                    {d.total}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {d.onTime}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                    {d.late}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-[#5A6577] dark:text-slate-400">
                    {d.absent}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Per-employee attendance summary */}
      <section className="overflow-hidden rounded-xl border border-indigo-200/70 bg-white/80 backdrop-blur-lg dark:border-indigo-400/20 dark:bg-[#10182C]/78">
        <div className="border-b border-[#E3E6EA] px-5 py-4 dark:border-[#232A36]">
          <h2 className="font-display text-[15px] font-semibold text-[#111827] dark:text-slate-100">
            Xodimlar kesimida davomat
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#E3E6EA] bg-[#F8F9FA] text-xs font-medium text-[#5A6577] dark:border-[#232A36] dark:bg-[#10141C] dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">{t('col_employee')}</th>
                <th className="hidden px-4 py-3 md:table-cell">{t('col_department')}</th>
                <th className="px-4 py-3 text-right">Kelgan kunlar</th>
                <th className="px-4 py-3 text-right">Kechikish</th>
                <th className="px-4 py-3 text-right">Davomat</th>
                <th className="px-5 py-3 text-right">Bugun</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E6EA] dark:divide-[#232A36]">
              {employeeSummary.map(({ emp, daysPresent, daysLate, daysWindow, rate, todayStatus }) => (
                <tr key={emp.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar src={emp.photo_path} name={emp.full_name} size="sm" />
                      <span className="font-medium text-[#111827] dark:text-slate-100">
                        {emp.full_name}
                      </span>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 text-[#5A6577] md:table-cell dark:text-slate-400">
                    {emp.department}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#111827] dark:text-slate-200">
                    {daysPresent} / {daysWindow}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                    {daysLate}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-medium tabular-nums text-[#111827] dark:text-slate-100">
                    {rate}%
                  </td>
                  <td className="px-5 py-3 text-right">
                    <StatusText status={todayStatus} lang={lang} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
