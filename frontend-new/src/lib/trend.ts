import { AttendanceLog, Employee } from '../types';

export interface TrendPoint {
  day_uz: string;
  day_ru: string;
  day_en: string;
  on_time: number;
  late: number;
  absent: number;
  date: string; // YYYY-MM-DD
}

const WD_UZ = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];
const WD_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Berilgan kunlar oralig'ida har kun uchun: vaqtida / kechikkan / kelmagan xodimlar soni. */
export function computeDailyTrend(
  logs: AttendanceLog[],
  employees: Employee[],
  from: Date,
  to: Date
): TrendPoint[] {
  const active = employees.filter((e) => e.is_active);
  // kun -> xodim -> birinchi kirish
  const firstIn = new Map<string, Map<number, AttendanceLog>>();
  for (const l of logs) {
    if (!l.is_known || l.employee_id == null || l.direction !== 'IN') continue;
    const key = localDateKey(new Date(l.timestamp));
    let m = firstIn.get(key);
    if (!m) {
      m = new Map();
      firstIn.set(key, m);
    }
    const prev = m.get(l.employee_id);
    if (!prev || l.timestamp < prev.timestamp) m.set(l.employee_id, l);
  }

  const out: TrendPoint[] = [];
  const cur = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  while (cur <= end) {
    const key = localDateKey(cur);
    const dow = cur.getDay();
    const dayMap = firstIn.get(key);
    const weekend = dow === 0 || dow === 6;
    // Dam olish kunida hech kim kelmagan bo'lsa, kunni o'tkazib yuboramiz
    if (!(weekend && !dayMap)) {
      let onTime = 0;
      let late = 0;
      if (dayMap) {
        for (const emp of active) {
          const l = dayMap.get(emp.id);
          if (!l) continue;
          if (l.status === 'late') late += 1;
          else onTime += 1;
        }
      }
      out.push({
        date: key,
        day_uz: WD_UZ[dow],
        day_ru: WD_RU[dow],
        day_en: WD_EN[dow],
        on_time: onTime,
        late,
        absent: Math.max(0, active.length - onTime - late),
      });
    }
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}
