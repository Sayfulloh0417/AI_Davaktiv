import { AttendanceLog, Employee, Lang, TodayEmployeeRow } from '../types';
import { AnalyticsPoint, TimeRangeFilter } from '../components/ChartCard';
import { computeDailyTrend, localDateKey, TrendPoint } from './trend';

interface Args {
  logs: AttendanceLog[];
  employees: Employee[];
  todayRows: TodayEmployeeRow[];
  lang: Lang;
  fromDate: string;
  toDate: string;
}

export function buildAnalytics({ logs, employees, todayRows, lang, fromDate, toDate }: Args) {
  const dayLabel = (p: TrendPoint) =>
    lang === 'ru' ? p.day_ru : lang === 'en' ? p.day_en : p.day_uz;
  const toPoint = (p: TrendPoint, label: string): AnalyticsPoint => ({
    label,
    onTime: p.on_time,
    late: p.late,
    absent: p.absent,
  });

  const weekTrend = (() => {
    const from = new Date();
    from.setDate(from.getDate() - 6);
    return computeDailyTrend(logs, employees, from, new Date());
  })();

  const analyticsByRange: Record<TimeRangeFilter, AnalyticsPoint[]> = (() => {
    const total = todayRows.length;

    // Bugun: soat bo'yicha to'plangan kelganlar soni
    const today: AnalyticsPoint[] = [8, 9, 10, 11, 12, 14, 18].map((h) => {
      const limit = `${String(h).padStart(2, '0')}:59`;
      let onTime = 0;
      let late = 0;
      todayRows.forEach((r) => {
        if (!r.first_in) return;
        if (r.first_in.timestamp.slice(11, 16) > limit) return;
        if (r.first_in.status === 'late') late += 1;
        else onTime += 1;
      });
      return { label: `${h}:00`, onTime, late, absent: Math.max(0, total - onTime - late) };
    });

    // 30 kun: 4 ta haftalik yig'indi
    const start = new Date();
    start.setDate(start.getDate() - 27);
    const last28 = computeDailyTrend(logs, employees, start, new Date());
    const weeks: AnalyticsPoint[] = [0, 1, 2, 3].map((w) => {
      const wFrom = new Date(start);
      wFrom.setDate(wFrom.getDate() + w * 7);
      const wTo = new Date(wFrom);
      wTo.setDate(wTo.getDate() + 6);
      const chunk = last28.filter((p) => p.date >= localDateKey(wFrom) && p.date <= localDateKey(wTo));
      const label = lang === 'ru' ? `Нед ${w + 1}` : lang === 'en' ? `Week ${w + 1}` : `${w + 1}-hafta`;
      return {
        label,
        onTime: chunk.reduce((a, p) => a + p.on_time, 0),
        late: chunk.reduce((a, p) => a + p.late, 0),
        absent: chunk.reduce((a, p) => a + p.absent, 0),
      };
    });

    // Tanlangan oraliq (ko'pi bilan 31 kun)
    const cFrom = new Date(`${fromDate}T00:00:00`);
    let cTo = new Date(`${toDate}T00:00:00`);
    const maxTo = new Date(cFrom);
    maxTo.setDate(maxTo.getDate() + 30);
    if (cTo > maxTo) cTo = maxTo;
    const custom =
      cFrom <= cTo
        ? computeDailyTrend(logs, employees, cFrom, cTo).map((p) => toPoint(p, p.date.slice(5)))
        : [];

    return {
      today,
      '7d': weekTrend.map((p) => toPoint(p, dayLabel(p))),
      '30d': weeks,
      custom,
    };
  })();
  return { analyticsByRange, weekTrend };
}

/** Bosh sahifa uchun: kichik grafiklar (oxirgi 6 ish kuni) va haftalik davomat foizi (6 hafta). */
export function buildDashboardSeries(logs: AttendanceLog[], employees: Employee[]) {
  const pad = (a: number[]) => (a.length >= 2 ? a : [0, ...a, 0].slice(0, Math.max(2, a.length + 1)));
  const from = new Date();
  from.setDate(from.getDate() - 10);
  const days = computeDailyTrend(logs, employees, from, new Date()).slice(-6);
  const active = employees.filter((e) => e.is_active).length;
  const unknownByDay = new Map<string, number>();
  logs.forEach((l) => {
    if (l.is_known) return;
    const k = l.timestamp.slice(0, 10);
    unknownByDay.set(k, (unknownByDay.get(k) ?? 0) + 1);
  });
  const spark = {
    active: pad(days.map(() => active)),
    onTime: pad(days.map((d) => d.on_time)),
    late: pad(days.map((d) => d.late)),
    absent: pad(days.map((d) => d.absent)),
    unknown: pad(days.map((d) => unknownByDay.get(d.date) ?? 0)),
  };

  const start = new Date();
  start.setDate(start.getDate() - 41);
  const all = computeDailyTrend(logs, employees, start, new Date());
  const weeks = [0, 1, 2, 3, 4, 5].map((w) => {
    const wFrom = new Date(start);
    wFrom.setDate(wFrom.getDate() + w * 7);
    const wTo = new Date(wFrom);
    wTo.setDate(wTo.getDate() + 6);
    const chunk = all.filter((p) => p.date >= localDateKey(wFrom) && p.date <= localDateKey(wTo));
    const present = chunk.reduce((a, p) => a + p.on_time + p.late, 0);
    const total = chunk.reduce((a, p) => a + p.on_time + p.late + p.absent, 0);
    return { label: localDateKey(wFrom).slice(5), value: total ? Math.round((present / total) * 100) : 0 };
  });
  return { spark, weeks };
}
