from core.i18n import get_lang, tr
import json
from datetime import datetime, date, time, timedelta
from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from core.database import get_db
from core.dependencies import get_current_user
from models.employee import Employee
from models.attendance import AttendanceLog, DirectionType, AttendanceStatus

router = APIRouter(prefix="/api/attendance", tags=["attendance"])


def _range(d: date):
    start = datetime.combine(d, time.min)
    return start, start + timedelta(days=1)


def _row(l: AttendanceLog):
    return {
        "id": l.id,
        "employee_id": l.employee_id,
        "is_known": bool(l.is_known),
        "full_name": l.employee.full_name if l.employee else "Noma'lum shaxs",
        "position": l.employee.position if l.employee else None,
        "direction": l.direction.value,
        "status": l.status.value if l.status else None,
        "confidence": l.confidence,
        "camera_id": l.camera_id,
        "snapshot_path": l.snapshot_path,
        "frame_path": l.frame_path,
        "bbox": json.loads(l.bbox) if l.bbox else None,
        "timestamp": l.timestamp.isoformat() if l.timestamp else None,
    }


@router.get("")
def list_logs(date_from: Optional[date] = None, date_to: Optional[date] = None,
              employee_id: Optional[int] = None, limit: int = 200,
              db: Session = Depends(get_db), user=Depends(get_current_user)):
    q = db.query(AttendanceLog)
    if date_from:
        q = q.filter(AttendanceLog.timestamp >= _range(date_from)[0])
    if date_to:
        q = q.filter(AttendanceLog.timestamp < _range(date_to)[1])
    if employee_id:
        q = q.filter(AttendanceLog.employee_id == employee_id)
    return [_row(l) for l in q.order_by(AttendanceLog.timestamp.desc()).limit(limit).all()]


@router.get("/today")
def today(db: Session = Depends(get_db), user=Depends(get_current_user)):
    start, end = _range(date.today())
    logs = (db.query(AttendanceLog)
            .filter(AttendanceLog.timestamp >= start, AttendanceLog.timestamp < end)
            .order_by(AttendanceLog.timestamp).all())
    by_emp, unknown = {}, []
    for l in logs:
        if l.employee_id is None:
            unknown.append(_row(l))
        else:
            by_emp.setdefault(l.employee_id, []).append(l)

    result, counts = [], {"present": 0, "late": 0, "absent": 0}
    for emp in db.query(Employee).filter(Employee.is_active == True).order_by(Employee.full_name).all():
        items = by_emp.get(emp.id, [])
        ins = [x for x in items if x.direction == DirectionType.IN]
        outs = [x for x in items if x.direction == DirectionType.OUT]
        first_in = ins[0] if ins else None
        last_out = outs[-1] if outs else None
        if not first_in:
            state = "absent"
        elif first_in.status == AttendanceStatus.LATE:
            state = "late"
        else:
            state = "present"
        counts[state] += 1
        result.append({
            "employee_id": emp.id,
            "full_name": emp.full_name,
            "position": emp.position,
            "state": state,
            "arrived_at": first_in.timestamp.isoformat() if first_in else None,
            "left_at": last_out.timestamp.isoformat() if last_out else None,
            "expected_arrival_time": emp.expected_arrival_time,
            "expected_departure_time": emp.expected_departure_time,
            "employee_id_number": emp.employee_id_number,
            "phone": emp.phone,
            "photo_path": emp.photo_path,
            "log": _row(first_in) if first_in else None,
            "out_log": _row(last_out) if last_out else None,
        })
    unknown.reverse()
    return {"date": date.today().isoformat(), "total": len(result), **counts,
            "unknown_count": len(unknown), "unknown": unknown, "employees": result}


@router.get("/late")
def late(date_from: Optional[date] = None, date_to: Optional[date] = None,
         db: Session = Depends(get_db), user=Depends(get_current_user)):
    d1 = date_from or date.today()
    d2 = date_to or date.today()
    q = (db.query(AttendanceLog)
         .filter(AttendanceLog.status == AttendanceStatus.LATE,
                 AttendanceLog.timestamp >= _range(d1)[0],
                 AttendanceLog.timestamp < _range(d2)[1])
         .order_by(AttendanceLog.timestamp.desc()))
    # Faqat kunning birinchi kirishi: tushlikdan keyingi qayta kirish kechikish emas
    from services import attendance_stats as st
    firsts = {(k[0], r["first_in"]) for k, r in st.day_records(db, d1, d2).items() if r["first_in"]}
    return [_row(l) for l in q.all() if (l.employee_id, l.timestamp) in firsts]


@router.get("/report")
def report(date_from: Optional[date] = None, date_to: Optional[date] = None,
           db: Session = Depends(get_db), user=Depends(get_current_user)):
    d2 = date_to or date.today()
    d1 = date_from or (d2 - timedelta(days=29))
    # Kechikish kunning birinchi kirishi bo'yicha: tushlikdan qaytish kechikish emas
    from services import attendance_stats as st
    recs = st.day_records(db, d1, d2)
    emps = {e.id: e for e in db.query(Employee).all()}
    days, lates = {}, {}
    for (emp_id, d), r in recs.items():
        if not r["first_in"]:
            continue
        days.setdefault(emp_id, set()).add(d)
        if emp_id in emps and st.is_late(emps[emp_id], r["first_in"]):
            lates.setdefault(emp_id, set()).add(d)
    total_days = (d2 - d1).days + 1
    out = []
    for emp in db.query(Employee).filter(Employee.is_active == True).order_by(Employee.full_name).all():
        out.append({
            "employee_id": emp.id, "full_name": emp.full_name, "position": emp.position,
            "photo_path": emp.photo_path,
            "days_present": len(days.get(emp.id, ())), "days_late": len(lates.get(emp.id, ())),
            "days_total": total_days,
        })
    return {"date_from": d1.isoformat(), "date_to": d2.isoformat(), "employees": out}


@router.delete("/clear")
def clear_logs(kind: str = "all", db: Session = Depends(get_db), user=Depends(get_current_user),
               lang: str = Depends(get_lang)):
    """Davomat loglarini va ularning rasmlarini o'chiradi. kind: all | known | unknown"""
    from fastapi import HTTPException
    from pathlib import Path
    from core.config import settings
    role = getattr(user.role, "value", user.role)
    if role not in ("admin", "super_admin"):
        raise HTTPException(403, tr("admin_only", lang))
    if kind not in ("all", "known", "unknown"):
        raise HTTPException(400, "kind: all | known | unknown")

    q = db.query(AttendanceLog)
    if kind == "known":
        q = q.filter(AttendanceLog.employee_id.isnot(None))
    elif kind == "unknown":
        q = q.filter(AttendanceLog.employee_id.is_(None))
    logs = q.all()

    static = Path(str(settings.static_dir))
    removed = 0
    for l in logs:
        for path in (l.snapshot_path, l.frame_path):
            if path and path.startswith("/static/"):
                f = static / path[len("/static/"):]
                if f.exists():
                    f.unlink()
                    removed += 1

    count = q.delete(synchronize_session=False)
    db.commit()
    return {"ok": True, "deleted_logs": count, "deleted_files": removed}
