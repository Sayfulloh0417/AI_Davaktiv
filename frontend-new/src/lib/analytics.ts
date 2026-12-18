import { AttendanceLog, DayStatus, Employee, Lang, TodayEmployeeRow } from '../types';

export interface SeriesPoint {
  label: string;
  onTime: number;
  late: number;
  absent: number;
  unknown: number;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function computeTodayRows(
  employees: Employee[],
  todayLogs: AttendanceLog[]
): TodayEmployeeRow[] {
  return employees
    .filter((e) => e.is_active)
    .map((emp) => {
      const empLogs = todayLogs.filter((l) => l.is_known && l.employee_id === emp.id);
      const ins = empLogs
        .filter((l) => l.direction === 'IN')
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      const outs = empLogs
        .filter((l) => l.direction === 'OUT')
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      const first_in = ins[0] ?? null;
      const last_out = outs[outs.length - 1] ?? null;
      const day_status: DayStatus = first_in ? first_in.status : 'absent';
      return { employee: emp, first_in, last_out, day_status };
    });
}

export function computeAverageArrival(todayRows: TodayEmployeeRow[]): string {
  const minutes: number[] = [];
  for (const row of todayRows) {
    if (!row.first_in) continue;
    const d = new Date(row.first_in.timestamp);
    if (Number.isNaN(d.getTime())) continue;
    minutes.push(d.getHours() * 60 + d.getMinutes());
  }
  if (minutes.length === 0) return '—';
  const avg = Math.round(minutes.reduce((a, b) => a + b, 0) / minutes.length);
  const hh = String(Math.floor(avg / 60)).padStart(2, '0');
  const mm = String(avg % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function buildDepartmentStats(todayRows: TodayEmployeeRow[]) {
  const map = new Map<
    string,
    { department: string; total: number; onTime: number; late: number; absent: number }
  >();
  for (const row of todayRows) {
    const dept = row.employee.department || 'Umumiy bo‘lim';
    let entry = map.get(dept);
    if (!entry) {
      entry = { department: dept, total: 0, onTime: 0, late: 0, absent: 0 };
      map.set(dept, entry);
    }
    entry.total += 1;
    if (row.day_status === 'on_time') entry.onTime += 1;
    else if (row.day_status === 'late') entry.late += 1;
    else if (row.day_status === 'absent') entry.absent += 1;
  }
  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

const WEEKDAYS_SHORT: Record<Lang, string[]> = {
  uz: ['Yak', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

export function buildSeries(
  logs: AttendanceLog[],
  employees: Employee[],
  range: 'daily' | 'weekly' | 'monthly',
  lang: Lang,
  referenceDate: Date = new Date()
): SeriesPoint[] {
  const activeCount = Math.max(employees.filter((e) => e.is_active).length, 1);

  if (range === 'daily') {
    const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
    const todayLogs = logs.filter((l) => isSameDay(new Date(l.timestamp), referenceDate));
    return hours.map((h) => {
      const bucket = todayLogs.filter((l) => new Date(l.timestamp).getHours() === h);
      const onTime = bucket.filter((l) => l.is_known && l.direction === 'IN' && l.status === 'on_time').length;
      const late = bucket.filter((l) => l.is_known && l.direction === 'IN' && l.status === 'late').length;
      const unknown = bucket.filter((l) => !l.is_known).length;
      return {
        label: `${String(h).padStart(2, '0')}:00`,
        onTime,
        late,
        absent: 0,
        unknown,
      };
    });
  }

  const daysBack = range === 'weekly' ? 7 : 14;
  const result: SeriesPoint[] = [];
  for (let i = daysBack - 1; i >= 0; i--) {
    const day = new Date(referenceDate);
    day.setDate(referenceDate.getDate() - i);
    const dayLogs = logs.filter((l) => isSameDay(new Date(l.timestamp), day));

    const firstByEmp = new Map<number, AttendanceLog>();
    let unknown = 0;
    for (const l of dayLogs) {
      if (!l.is_known || l.employee_id == null) {
        unknown += 1;
        continue;
      }
      if (l.direction !== 'IN') continue;
      const prev = firstByEmp.get(l.employee_id);
      if (!prev || l.timestamp < prev.timestamp) {
        firstByEmp.set(l.employee_id, l);
      }
    }

    let onTime = 0;
    let late = 0;
    firstByEmp.forEach((l) => {
      if (l.status === 'late') late += 1;
      else onTime += 1;
    });
    const absent = Math.max(activeCount - firstByEmp.size, 0);
    const label =
      range === 'weekly'
        ? `${WEEKDAYS_SHORT[lang][day.getDay()]} ${day.getDate()}`
        : `${day.getDate()}/${day.getMonth() + 1}`;
    result.push({ label, onTime, late, absent, unknown });
  }
  return result;
}

export function buildAttendanceCsv(rows: TodayEmployeeRow[]): string {
  const header = ['ID', 'F.I.Sh.', 'Bo‘lim', 'Lavozim', 'Jadval', 'Kelish', 'Ketish', 'Holat'];
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [header.map(escape).join(',')];
  for (const r of rows) {
    const firstIn = r.first_in ? r.first_in.timestamp.slice(11, 16) : '';
    const lastOut = r.last_out ? r.last_out.timestamp.slice(11, 16) : '';
    lines.push(
      [
        r.employee.employee_id_number || String(r.employee.id),
        r.employee.full_name,
        r.employee.department,
        r.employee.position,
        `${r.employee.expected_arrival_time}-${r.employee.expected_departure_time}`,
        firstIn,
        lastOut,
        r.day_status,
      ]
        .map(escape)
        .join(',')
    );
  }
  return lines.join('\n');
}

export function classifyArrivalStatus(
  timestampIso: string,
  expectedArrival: string
): 'on_time' | 'late' {
  const d = new Date(timestampIso);
  if (Number.isNaN(d.getTime())) return 'on_time';
  const [eh, em] = expectedArrival.split(':').map((n) => Number(n) || 0);
  const actualMin = d.getHours() * 60 + d.getMinutes();
  const expectedMin = eh * 60 + em;
  return actualMin > expectedMin ? 'late' : 'on_time';
}
