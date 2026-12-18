# attendance_stats.py — davomat hisob-kitobining yagona manbasi.
# Kechikish faqat kunning BIRINCHI kirishi bo'yicha aniqlanadi: tushlikdan keyin
# qayta kirgan xodim "kechikdi" deb hisoblanmaydi.
from datetime import date, datetime, time, timedelta
from typing import Dict, Iterable, Optional, Tuple

from sqlalchemy.orm import Session

from models.attendance import AttendanceLog, DirectionType
from models.employee import Employee


def day_bounds(d1: date, d2: Optional[date] = None) -> Tuple[datetime, datetime]:
    d2 = d2 or d1
    return datetime.combine(d1, time.min), datetime.combine(d2, time.min) + timedelta(days=1)


def expected_in(emp: Employee) -> str:
    return (emp.expected_arrival_time or "").strip() or "09:00"


def expected_out(emp: Employee) -> str:
    return (emp.expected_departure_time or "").strip() or "18:00"


def is_late(emp: Employee, first_in: datetime) -> bool:
    return first_in.strftime("%H:%M") > expected_in(emp)


def minutes_late(emp: Employee, first_in: datetime) -> int:
    h, m = (int(x) for x in expected_in(emp).split(":")[:2])
    exp = first_in.replace(hour=h, minute=m, second=0, microsecond=0)
    return max(0, int((first_in - exp).total_seconds() // 60))


def day_records(db: Session, d1: date, d2: date,
                employee_ids: Optional[Iterable[int]] = None) -> Dict[Tuple[int, date], dict]:
    """{(employee_id, kun): {"first_in": dt, "last_out": dt, "ins": n, "outs": n}}"""
    start, end = day_bounds(d1, d2)
    q = (db.query(AttendanceLog.employee_id, AttendanceLog.direction, AttendanceLog.timestamp)
         .filter(AttendanceLog.employee_id.isnot(None),
                 AttendanceLog.timestamp >= start, AttendanceLog.timestamp < end))
    if employee_ids is not None:
        q = q.filter(AttendanceLog.employee_id.in_(list(employee_ids)))
    out: Dict[Tuple[int, date], dict] = {}
    for emp_id, direction, ts in q.order_by(AttendanceLog.timestamp).all():
        rec = out.setdefault((emp_id, ts.date()), {"first_in": None, "last_out": None, "ins": 0, "outs": 0})
        if direction == DirectionType.IN:
            rec["ins"] += 1
            if rec["first_in"] is None:
                rec["first_in"] = ts
        else:
            rec["outs"] += 1
            rec["last_out"] = ts
    return out


def worked_hours(rec: dict) -> Optional[float]:
    if rec.get("first_in") and rec.get("last_out") and rec["last_out"] > rec["first_in"]:
        return round((rec["last_out"] - rec["first_in"]).total_seconds() / 3600, 2)
    return None


def active_employees(db: Session):
    return db.query(Employee).filter(Employee.is_active == True).order_by(Employee.full_name).all()


def late_streaks(db: Session, upto: date, min_days: int = 3) -> list:
    """Oxirgi ish kunlari ketma-ket kechikkan xodimlar (dam olish kunlari o'tkazib yuboriladi)."""
    d1 = upto - timedelta(days=min_days * 3)
    recs = day_records(db, d1, upto)
    result = []
    for emp in active_employees(db):
        days = sorted({d for (eid, d) in recs if eid == emp.id}, reverse=True)
        streak = 0
        for d in days:
            fi = recs[(emp.id, d)]["first_in"]
            if fi and is_late(emp, fi):
                streak += 1
            else:
                break
        if streak >= min_days and days and days[0] == upto:
            result.append({"employee_id": emp.id, "full_name": emp.full_name, "days": streak})
    return result
