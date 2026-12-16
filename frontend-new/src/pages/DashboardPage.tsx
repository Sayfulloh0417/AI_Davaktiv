import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Users,
  UserCheck,
  Clock,
  UserX,
  ShieldAlert,
  ArrowUpRight,
  Calendar,
  Activity,
} from 'lucide-react';
import {
  AttendanceLog,
  AuthUser,
  BackendConfig,
  CameraId,
  CameraInfo,
  Employee,
  Lang,
  NavTab,
  TodayEmployeeRow,
} from '../types';
import { useT } from '../i18n';
import { buildAnalytics, buildDashboardSeries } from '../lib/analytics';
import { StatCard } from '../components/StatCard';
import { ChartCard, TimeRangeFilter, AnalyticsPoint } from '../components/ChartCard';
import { CameraCard } from '../components/CameraCard';
import { EmployeeTable } from '../components/EmployeeTable';
import { ActivityFeed } from '../components/ActivityFeed';

interface DashboardPageProps {
  lang: Lang;
  user: AuthUser;
  config: BackendConfig;
  employees: Employee[];
  logs: AttendanceLog[];
  allLogs: AttendanceLog[];
  todayRows: TodayEmployeeRow[];
  cameras: CameraInfo[];
  globalSearch: string;
  onInspectLog: (log: AttendanceLog) => void;
  onEditEmployee: (emp: Employee) => void;
  onToggleSingleCamera: (camId: CameraId) => void;
  onSimulatePass: (known: boolean, cameraId?: CameraId) => void;
  onEnrollUnknown: (log: AttendanceLog) => void;
  onNavigate: (tab: NavTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  lang,
  user,
  config,
  employees,
  logs,
  allLogs,
  todayRows,
  cameras,
  globalSearch,
  onInspectLog,
  onEditEmployee,
  onToggleSingleCamera,
  onSimulatePass,
  onEnrollUnknown,
  onNavigate,
}) => {
  const t = useT(lang);
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'on_time' | 'late' | 'absent' | 'unknown'
  >('all');

  const displayName = useMemo(() => {
    const raw = user.email.split('@')[0] || 'Admin';
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [user.email]);

  const dateInfo = useMemo(() => {
    const now = new Date();
    const locale = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : 'uz-UZ';
    const formattedDate = now.toLocaleDateString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const weekday = now.toLocaleDateString(locale, { weekday: 'long' });
    return { formattedDate, weekday };
  }, [lang]);

  const metrics = useMemo(() => {
    const activeCount = employees.filter((e) => e.is_active).length;
    const onTimeCount = todayRows.filter((r) => r.day_status === 'on_time').length;
    const lateCount = todayRows.filter((r) => r.day_status === 'late').length;
    const absentCount = todayRows.filter((r) => r.day_status === 'absent').length;
    const presentCount = onTimeCount + lateCount;
    const attendanceRate = activeCount
      ? Math.round((presentCount / activeCount) * 100)
      : 0;
    const unknownCount = logs.filter((l) => !l.is_known).length;

    // Average arrival time calculation
    const arrivalMinutes: number[] = [];
    todayRows.forEach((row) => {
      if (row.first_in) {
        const d = new Date(row.first_in.timestamp);
        arrivalMinutes.push(d.getHours() * 60 + d.getMinutes());
      }
    });
    const avgMin = arrivalMinutes.length
      ? Math.round(arrivalMinutes.reduce((a, b) => a + b, 0) / arrivalMinutes.length)
      : 9 * 60 + 4;
    const avgTime = `${String(Math.floor(avgMin / 60)).padStart(2, '0')}:${String(
      avgMin % 60
    ).padStart(2, '0')}`;

    return {
      activeCount,
      onTimeCount,
      lateCount,
      absentCount,
      presentCount,
      attendanceRate,
      unknownCount,
      avgTime,
    };
  }, [employees, todayRows, logs]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const { analyticsByRange } = useMemo(
    () => buildAnalytics({ logs: allLogs, employees, todayRows, lang, fromDate: todayKey, toDate: todayKey }),
    [allLogs, employees, todayRows, lang, todayKey]
  );
  const series = useMemo(() => buildDashboardSeries(allLogs, employees), [allLogs, employees]);

  const monthlyBars = series.weeks.map((w) => w.value);
  const monthLabels = series.weeks.map((w) => w.label);

  const latestByCamera = useMemo(() => {
    return {
      cam_in: logs.find((l) => l.camera_id === 'cam_in') ?? null,
      cam_out: logs.find((l) => l.camera_id === 'cam_out') ?? null,
    };
  }, [logs]);

  const pctOnTime = metrics.activeCount
    ? Math.round((metrics.onTimeCount / metrics.activeCount) * 100)
    : 0;
  const pctLate = metrics.activeCount
    ? Math.round((metrics.lateCount / metrics.activeCount) * 100)
    : 0;
  const pctAbsent = metrics.activeCount
    ? Math.round((metrics.absentCount / metrics.activeCount) * 100)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* 1. Welcome Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#123047] bg-gradient-to-r from-[#061522] via-[#081B2A] to-[#0B2231] p-6 sm:p-7 text-white shadow-[0_12px_36px_rgba(6,21,34,0.18)]">
        {/* Subtle AI Security Camera / Optical Grid Artwork */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -right-12 -top-16 h-64 w-64 rounded-full blur-[70px]"
            style={{ background: 'rgba(0, 201, 149, 0.22)' }}
          />
          <svg
            viewBox="0 0 420 200"
            className="absolute right-4 top-0 h-full w-auto opacity-20"
          >
            <circle cx="310" cy="100" r="82" fill="none" stroke="#00F0B5" strokeWidth="1" strokeDasharray="4 4" />
            <circle cx="310" cy="100" r="56" fill="none" stroke="#00C995" strokeWidth="1.2" />
            <circle cx="310" cy="100" r="26" fill="rgba(0,201,149,0.15)" stroke="#00F0B5" strokeWidth="1.4" />
            <path d="M235 100 L385 100 M310 25 L310 175" stroke="#00C995" strokeWidth="0.8" />
            <rect x="260" y="54" width="100" height="92" rx="10" fill="none" stroke="#00F0B5" strokeWidth="1" />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#00F0B5]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00F0B5] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00C995]" />
              </span>
              <span>{config.mode === 'demo' ? t('status_demo_ws') : t('status_live_ws')}</span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {t('welcome_greeting')}, {displayName}!
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-slate-300">
              {t('welcome_subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-[#163A54] bg-[#0B2231]/80 px-4 py-2.5 backdrop-blur-md">
              <Calendar className="h-4 w-4 text-[#00F0B5]" />
              <div>
                <p className="text-xs font-semibold text-white capitalize">
                  {dateInfo.weekday}
                </p>
                <p className="font-mono text-[11px] text-slate-300 tabular-nums">
                  {dateInfo.formattedDate}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('cameras')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00C995] to-[#00BFA6] px-4 py-2.5 text-xs font-semibold text-[#061522] shadow-[0_4px_20px_rgba(0,201,149,0.3)] hover:brightness-110 transition-all whitespace-nowrap"
            >
              <Activity className="h-4 w-4" />
              <span>{t('nav_cameras')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Five KPI Statistics Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label={t('kpi_total_employees')}
          value={metrics.activeCount}
          sub={`${metrics.activeCount} ${t('kpi_active_suffix')}`}
          trendPct="+100%"
          sparkPoints={series.spark.active}
          accent="emerald"
          active={statusFilter === 'all'}
          icon={Users}
          onClick={() => setStatusFilter('all')}
        />
        <StatCard
          label={t('kpi_on_time')}
          value={metrics.onTimeCount}
          sub={`${pctOnTime}% ${t('kpi_today_pct')}`}
          trendPct={`+${pctOnTime}%`}
          sparkPoints={series.spark.onTime}
          accent="success"
          active={statusFilter === 'on_time'}
          icon={UserCheck}
          onClick={() => setStatusFilter('on_time')}
        />
        <StatCard
          label={t('kpi_late')}
          value={metrics.lateCount}
          sub={`${pctLate}% ${t('kpi_today_pct')}`}
          trendPct={`${pctLate}%`}
          sparkPoints={series.spark.late}
          accent="warning"
          active={statusFilter === 'late'}
          icon={Clock}
          onClick={() => setStatusFilter('late')}
        />
        <StatCard
          label={t('kpi_absent')}
          value={metrics.absentCount}
          sub={t('kpi_no_entry')}
          trendPct={`${pctAbsent}%`}
          sparkPoints={series.spark.absent}
          accent="neutral"
          active={statusFilter === 'absent'}
          icon={UserX}
          onClick={() => setStatusFilter('absent')}
        />
        <StatCard
          label={t('kpi_unknown')}
          value={metrics.unknownCount}
          sub={t('kpi_unverified')}
          trendPct={metrics.unknownCount > 0 ? `! ${metrics.unknownCount}` : '0'}
          sparkPoints={series.spark.unknown}
          accent="danger"
          active={statusFilter === 'unknown'}
          icon={ShieldAlert}
          onClick={() => setStatusFilter('unknown')}
        />
      </section>

      {/* 3. Attendance Analytics + Reports Summary Widget */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <ChartCard
            title={t('analytics_title')}
            subtitle={t('rep_weekly_chart')}
            lang={lang}
            dataByRange={analyticsByRange}
          />
        </div>

        {/* Reports Widget */}
        <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl p-5 shadow-[0_4px_24px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-[#16334A]">
              <h3 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
                {t('reports_widget_title')}
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00C995] hover:text-[#00BFA6] whitespace-nowrap"
              >
                <span>{t('nav_reports')}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200/80 bg-[#F3F7FC] p-3.5 dark:border-[#16334A] dark:bg-[#061522]">
                <p className="text-[11px] font-medium text-[#718096] dark:text-slate-400">
                  {t('reports_total_att')}
                </p>
                <p className="mt-1 font-display text-xl font-bold text-[#101D2D] dark:text-white tabular-nums">
                  {metrics.presentCount}/{metrics.activeCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-[#F3F7FC] p-3.5 dark:border-[#16334A] dark:bg-[#061522]">
                <p className="text-[11px] font-medium text-[#718096] dark:text-slate-400">
                  {t('reports_avg_arrival')}
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-[#00C995] tabular-nums">
                  {metrics.avgTime}
                </p>
              </div>
            </div>

            {/* Attendance Percentage Progress */}
            <div className="mt-4 rounded-xl border border-slate-200/80 bg-[#F3F7FC] p-3.5 dark:border-[#16334A] dark:bg-[#061522]">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-[#718096] dark:text-slate-400">
                  {t('reports_att_rate')}
                </span>
                <span className="font-mono font-bold text-[#101D2D] dark:text-[#00F0B5] tabular-nums">
                  {metrics.attendanceRate}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#0B2231]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#00C995] to-[#00F0B5] transition-all duration-500"
                  style={{ width: `${metrics.attendanceRate}%` }}
                />
              </div>
            </div>
          </div>

          {/* Monthly Attendance Mini Bar Chart */}
          <div className="mt-5">
            <p className="mb-3 text-xs font-medium text-[#718096] dark:text-slate-400">
              {t('reports_monthly_chart')}
            </p>
            <div className="grid grid-cols-6 items-end gap-2 h-24 pt-2 border-b border-slate-200/80 dark:border-[#16334A]">
              {monthlyBars.map((val, idx) => (
                <div key={monthLabels[idx]} className="flex flex-col items-center gap-1.5">
                  <div className="w-full max-w-[26px] rounded-t-md bg-slate-100 dark:bg-[#061522] h-16 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t-md transition-all duration-500 ${
                        idx === monthlyBars.length - 1
                          ? 'bg-gradient-to-t from-[#00C995] to-[#00F0B5]'
                          : 'bg-[#081B2A]/80 dark:bg-[#00C995]/40'
                      }`}
                      style={{ height: `${Math.max(15, val * 0.64)}px` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[#718096]">
                    {monthLabels[idx]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Live Camera Monitoring (2 Large Cards) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
            {t('section_cameras')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('cameras')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#00C995] hover:text-[#00BFA6] whitespace-nowrap"
          >
            <span>{t('nav_cameras')}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {cameras.map((cam) => (
            <CameraCard
              key={cam.id}
              camera={cam}
              config={config}
              lang={lang}
              latestEvent={latestByCamera[cam.id]}
              onToggleCamera={onToggleSingleCamera}
              onSimulatePass={onSimulatePass}
            />
          ))}
        </div>
      </section>

      {/* 5. Employee Table + Recent Events */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <EmployeeTable
            lang={lang}
            rows={todayRows}
            externalSearch={globalSearch}
            statusFilter={statusFilter}
            onChangeStatusFilter={setStatusFilter}
            onInspectRow={(row) => {
              if (row.first_in) onInspectLog(row.first_in);
            }}
            onEditEmployee={onEditEmployee}
          />
        </div>

        <div className="lg:col-span-4">
          <ActivityFeed
            lang={lang}
            logs={logs}
            onInspectLog={onInspectLog}
            onEnrollUnknown={onEnrollUnknown}
          />
        </div>
      </section>
    </motion.div>
  );
};
