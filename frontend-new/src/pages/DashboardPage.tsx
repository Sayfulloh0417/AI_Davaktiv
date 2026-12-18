import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Play,
  UserPlus,
  UserCheck,
  Clock,
  UserX,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import {
  AttendanceLog,
  BackendConfig,
  CameraId,
  CameraInfo,
  Employee,
  Lang,
  NavTab,
  TodayEmployeeRow,
} from '../types';
import { formatDateLong, formatTimeShort, useT } from '../i18n';
import { buildSeries, computeAverageArrival } from '../lib/analytics';
import { AttendanceChart } from '../components/AttendanceChart';
import { CameraFeed } from '../components/CameraFeed';
import { Avatar } from '../components/Avatar';
import { StatusText } from '../components/StatusText';

interface DashboardPageProps {
  lang: Lang;
  config: BackendConfig;
  employees: Employee[];
  todayLogs: AttendanceLog[];
  allLogs: AttendanceLog[];
  todayRows: TodayEmployeeRow[];
  cameras: CameraInfo[];
  globalSearch: string;
  onInspectLog: (log: AttendanceLog) => void;
  onEditEmployee: (emp: Employee) => void;
  onToggleSingleCamera: (camId: CameraId) => void;
  onSimulatePass: (known: boolean, cameraId?: CameraId) => void;
  onNavigate: (tab: NavTab) => void;
}

const SURFACE =
  'rounded-xl border border-indigo-200/70 bg-white/80 shadow-[0_8px_30px_-18px_rgba(79,70,229,0.22)] backdrop-blur-lg dark:border-indigo-400/20 dark:bg-[#10182C]/78 dark:shadow-[0_10px_30px_-18px_rgba(0,0,0,0.65)]';

export const DashboardPage: React.FC<DashboardPageProps> = ({
  lang,
  config,
  employees,
  todayLogs,
  allLogs,
  todayRows,
  cameras,
  globalSearch,
  onInspectLog,
  onEditEmployee,
  onToggleSingleCamera,
  onSimulatePass,
  onNavigate,
}) => {
  const t = useT(lang);
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'on_time' | 'late' | 'absent' | 'unknown'
  >('all');

  const stats = useMemo(() => {
    const total = employees.filter((e) => e.is_active).length;
    const onTime = todayRows.filter((r) => r.day_status === 'on_time').length;
    const late = todayRows.filter((r) => r.day_status === 'late').length;
    const absent = todayRows.filter((r) => r.day_status === 'absent').length;
    const present = onTime + late;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    const unknown = todayLogs.filter((l) => !l.is_known).length;
    const avgArrival = computeAverageArrival(todayRows);
    return { total, onTime, late, absent, present, rate, unknown, avgArrival };
  }, [employees, todayRows, todayLogs]);

  const series = useMemo(
    () => buildSeries(allLogs, employees, range, lang),
    [allLogs, employees, range, lang]
  );

  const recentEvents = useMemo(() => todayLogs.slice(0, 7), [todayLogs]);

  const latestByCam = useMemo(() => {
    const camIn = todayLogs.find((l) => l.camera_id === 'cam_in') ?? null;
    const camOut = todayLogs.find((l) => l.camera_id === 'cam_out') ?? null;
    return { cam_in: camIn, cam_out: camOut };
  }, [todayLogs]);

  const filteredRoster = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return todayRows.filter((row) => {
      if (statusFilter === 'on_time' && row.day_status !== 'on_time') return false;
      if (statusFilter === 'late' && row.day_status !== 'late') return false;
      if (statusFilter === 'absent' && row.day_status !== 'absent') return false;
      if (!q) return true;
      return (
        row.employee.full_name.toLowerCase().includes(q) ||
        row.employee.position.toLowerCase().includes(q) ||
        row.employee.department.toLowerCase().includes(q) ||
        row.employee.employee_id_number.toLowerCase().includes(q)
      );
    });
  }, [todayRows, statusFilter, globalSearch]);

  const unknownTodayLogs = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return todayLogs.filter((l) => {
      if (l.is_known) return false;
      if (!q) return true;
      return l.camera_id.toLowerCase().includes(q);
    });
  }, [todayLogs, globalSearch]);

  const todayLabel = useMemo(() => formatDateLong(new Date(), lang), [lang]);

  const kpiCards = [
    {
      label: t('kpi_present'),
      value: String(stats.present),
      meta: `/ ${stats.total} · ${stats.rate}%`,
      icon: UserCheck,
      tone: 'text-teal-700 dark:text-teal-300',
      iconBg: 'bg-gradient-to-br from-teal-500/20 to-emerald-500/20 text-teal-700 dark:text-teal-300',
      cardTint: 'from-teal-50/70 to-white/80 dark:from-teal-950/35 dark:to-[#10182C]/80',
    },
    {
      label: t('kpi_late'),
      value: String(stats.late),
      meta: t('status_late').toLowerCase(),
      icon: Clock,
      tone: 'text-amber-700 dark:text-amber-300',
      iconBg: 'bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-amber-700 dark:text-amber-300',
      cardTint: 'from-amber-50/70 to-white/80 dark:from-amber-950/30 dark:to-[#10182C]/80',
    },
    {
      label: t('kpi_absent'),
      value: String(stats.absent),
      meta: `${t('kpi_total').toLowerCase()}: ${stats.total}`,
      icon: UserX,
      tone: 'text-indigo-700 dark:text-indigo-300',
      iconBg: 'bg-gradient-to-br from-indigo-500/20 to-blue-500/20 text-indigo-700 dark:text-indigo-300',
      cardTint: 'from-indigo-50/70 to-white/80 dark:from-indigo-950/35 dark:to-[#10182C]/80',
    },
    {
      label: t('kpi_unknown'),
      value: String(stats.unknown),
      meta: 'bugun',
      icon: ShieldAlert,
      tone: 'text-rose-700 dark:text-rose-300',
      iconBg: 'bg-gradient-to-br from-rose-500/20 to-pink-500/20 text-rose-700 dark:text-rose-300',
      cardTint: 'from-rose-50/70 to-white/80 dark:from-rose-950/30 dark:to-[#10182C]/80',
    },
    {
      label: t('kpi_avg_arrival'),
      value: stats.avgArrival,
      meta: '09:00',
      icon: Timer,
      tone: 'text-sky-700 dark:text-sky-300',
      iconBg: 'bg-gradient-to-br from-sky-500/20 to-violet-500/20 text-sky-700 dark:text-sky-300',
      cardTint: 'from-sky-50/70 to-white/80 dark:from-sky-950/35 dark:to-[#10182C]/80',
      mono: true,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Date line + Demo simulation toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-indigo-900/70 dark:text-sky-200/80">
          {todayLabel}
        </p>

        {config.mode === 'demo' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSimulatePass(true, 'cam_in')}
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-200/80 bg-white/85 px-3 text-xs font-semibold text-indigo-700 backdrop-blur-sm transition-colors hover:bg-indigo-50 dark:border-indigo-400/25 dark:bg-[#131D35]/85 dark:text-sky-200 dark:hover:bg-indigo-500/20"
            >
              <Play className="h-3 w-3" />
              {t('btn_sim_known')}
            </button>
            <button
              type="button"
              onClick={() => onSimulatePass(false, 'cam_in')}
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-200/85 bg-white/85 px-3 text-xs font-semibold text-rose-700 backdrop-blur-sm transition-colors hover:bg-rose-50 dark:border-rose-500/30 dark:bg-[#131D35]/85 dark:text-rose-300 dark:hover:bg-rose-500/20"
            >
              <UserPlus className="h-3 w-3" />
              {t('btn_sim_unknown')}
            </button>
          </div>
        )}
      </div>

      {/* Rich Colorful Tinted KPI Grid */}
      <section aria-label="Asosiy ko‘rsatkichlar" className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-xl border border-indigo-200/65 bg-gradient-to-br p-4 shadow-[0_6px_22px_-16px_rgba(79,70,229,0.28)] backdrop-blur-lg dark:border-indigo-400/20 ${card.cardTint}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {card.label}
                </p>
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.iconBg}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span
                  className={`${
                    card.mono ? 'font-mono text-xl font-semibold' : 'font-display text-2xl font-bold'
                  } tabular-nums ${card.tone}`}
                >
                  {card.value}
                </span>
                <span className="truncate font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {card.meta}
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Analytics + Live Event Feed */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className={`${SURFACE} p-5 xl:col-span-8`}>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[15px] font-bold text-slate-900 dark:text-white">
                {t('chart_title')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t('chart_subtitle')}
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-indigo-200/75 bg-indigo-50/50 p-0.5 dark:border-indigo-500/25 dark:bg-[#131D35]">
              {(['daily', 'weekly', 'monthly'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    range === r
                      ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-indigo-700 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {r === 'daily'
                    ? t('range_daily')
                    : r === 'weekly'
                      ? t('range_weekly')
                      : t('range_monthly')}
                </button>
              ))}
            </div>
          </div>
          <AttendanceChart points={series} lang={lang} height={215} />
        </section>

        <section className={`${SURFACE} flex flex-col xl:col-span-4`}>
          <div className="flex items-center justify-between border-b border-indigo-100/90 px-5 py-3.5 dark:border-indigo-500/15">
            <h2 className="font-display text-[15px] font-bold text-slate-900 dark:text-white">
              {t('recent_activity')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-sky-300"
            >
              {t('view_all')}
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="flex-1 divide-y divide-indigo-100/70 dark:divide-indigo-500/15">
            {recentEvents.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                {t('empty_logs')}
              </p>
            ) : (
              recentEvents.map((log) => (
                <button
                  key={log.id}
                  type="button"
                  onClick={() => onInspectLog(log)}
                  className="flex w-full items-center gap-3 px-5 py-2.5 text-left transition-colors hover:bg-indigo-50/60 dark:hover:bg-indigo-500/10"
                >
                  <Avatar
                    src={log.snapshot_path}
                    name={log.employee_name || '?'}
                    size="sm"
                    isUnknown={!log.is_known}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-slate-900 dark:text-slate-100">
                      {log.is_known && log.employee_name
                        ? log.employee_name
                        : t('status_unknown')}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {log.direction === 'IN' ? t('dir_in') : t('dir_out')} ·{' '}
                      {log.is_known
                        ? log.status === 'late'
                          ? t('status_late')
                          : t('status_on_time')
                        : `${Math.round(log.confidence * 100)}%`}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-indigo-700/80 dark:text-sky-300/80">
                    {formatTimeShort(log.timestamp)}
                  </span>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Camera Monitoring Row */}
      <section aria-label="Kameralar" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {cameras.map((cam) => (
          <CameraFeed
            key={cam.id}
            camera={cam}
            config={config}
            lang={lang}
            latestEvent={latestByCam[cam.id]}
            onToggleCamera={() => onToggleSingleCamera(cam.id)}
            onInspectLog={onInspectLog}
            onExpand={() => onNavigate('cameras')}
          />
        ))}
      </section>

      {/* Today's Roster Ledger */}
      <section className={`${SURFACE} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-100/90 px-5 py-3.5 dark:border-indigo-500/15">
          <h2 className="font-display text-[15px] font-bold text-slate-900 dark:text-white">
            {t('today_roster')}
          </h2>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-indigo-200/75 bg-indigo-50/50 p-0.5 dark:border-indigo-500/25 dark:bg-[#131D35]">
            {(
              [
                ['all', t('filter_all')],
                ['on_time', t('filter_on_time')],
                ['late', t('filter_late')],
                ['absent', t('filter_absent')],
                ['unknown', t('filter_unknown')],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === key
                    ? 'bg-gradient-to-r from-indigo-600 to-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-indigo-700 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          {statusFilter === 'unknown' ? (
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-indigo-100/80 bg-indigo-50/45 text-xs font-semibold text-indigo-900/70 dark:border-indigo-500/15 dark:bg-[#121B33]/80 dark:text-sky-200/70">
                <tr>
                  <th className="px-5 py-3">{t('col_employee')}</th>
                  <th className="px-4 py-3">{t('col_camera')}</th>
                  <th className="px-4 py-3">{t('col_time')}</th>
                  <th className="px-4 py-3 text-right">{t('col_confidence')}</th>
                  <th className="px-5 py-3 text-right">{t('col_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-100/70 dark:divide-indigo-500/15">
                {unknownTodayLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-500 dark:text-slate-400">
                      {t('no_results')}
                    </td>
                  </tr>
                ) : (
                  unknownTodayLogs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => onInspectLog(log)}
                      className="cursor-pointer transition-colors hover:bg-indigo-50/50 dark:hover:bg-indigo-500/10"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name="?" size="sm" isUnknown />
                          <StatusText status="unknown" lang={lang} />
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {log.camera_id === 'cam_in' ? 'CAM-01 · Kirish' : 'CAM-02 · Chiqish'}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {formatTimeShort(log.timestamp)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-rose-700 dark:text-rose-300">
                        {Math.round(log.confidence * 100)}%
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectLog(log);
                          }}
                          className="text-xs font-semibold text-indigo-600 hover:underline dark:text-sky-300"
                        >
                          {t('btn_enroll_unknown')}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-indigo-100/80 bg-indigo-50/45 text-xs font-semibold text-indigo-900/70 dark:border-indigo-500/15 dark:bg-[#121B33]/80 dark:text-sky-200/70">
                <tr>
                  <th className="px-5 py-3">{t('col_employee')}</th>
                  <th className="hidden px-4 py-3 md:table-cell">{t('col_department')}</th>
                  <th className="hidden px-4 py-3 sm:table-cell">{t('col_schedule')}</th>
                  <th className="px-4 py-3 text-right">{t('col_first_in')}</th>
                  <th className="hidden px-4 py-3 text-right sm:table-cell">{t('col_last_out')}</th>
                  <th className="px-5 py-3 text-right">{t('col_status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-100/70 dark:divide-indigo-500/15">
                {filteredRoster.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500 dark:text-slate-400">
                      {t('no_results')}
                    </td>
                  </tr>
                ) : (
                  filteredRoster.map((row) => (
                    <tr
                      key={row.employee.id}
                      onClick={() =>
                        row.first_in ? onInspectLog(row.first_in) : onEditEmployee(row.employee)
                      }
                      className="cursor-pointer transition-colors hover:bg-indigo-50/50 dark:hover:bg-indigo-500/10"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={row.employee.photo_path}
                            name={row.employee.full_name}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                              {row.employee.full_name}
                            </p>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {row.employee.position}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3 text-slate-600 md:table-cell dark:text-slate-300">
                        {row.employee.department}
                      </td>
                      <td className="hidden px-4 py-3 font-mono text-xs tabular-nums text-slate-500 sm:table-cell dark:text-slate-400">
                        {row.employee.expected_arrival_time}–{row.employee.expected_departure_time}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {formatTimeShort(row.first_in?.timestamp)}
                      </td>
                      <td className="hidden px-4 py-3 text-right font-mono tabular-nums text-slate-500 sm:table-cell dark:text-slate-400">
                        {formatTimeShort(row.last_out?.timestamp)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <StatusText status={row.day_status} lang={lang} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};
