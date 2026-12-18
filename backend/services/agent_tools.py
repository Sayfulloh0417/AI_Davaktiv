# agent_tools.py — AI agent ishlata oladigan aniq belgilangan asboblar.
# Agent faylga yoki shell'ga erkin kira olmaydi: faqat shu ro'yxatdagi amallar bor.
# O'zgartiruvchi amallar (qo'shish/o'zgartirish/o'chirish) darhol bajarilmaydi:
# ular "tasdiq kutilmoqda" holatida saqlanadi va faqat admin tugmani bosgandan keyin bajariladi.
import json
import re
import secrets
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional

from sqlalchemy import or_
from sqlalchemy.orm import Session

from core.config import BASE_DIR
from models.agent import AgentPendingAction, TelegramMessageLog
from models.attendance import AttendanceLog
from models.employee import Employee
from services import attendance_stats as st

REPORTS_DIR = BASE_DIR / "agent_reports"
TIME_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
MAX_RANGE_DAYS = 370


@dataclass
class ToolContext:
    db: Session
    user: Any = None                 # models.user.User yoki None (Telegram)
    conversation_id: Optional[int] = None
    can_write: bool = False          # faqat admin / super_admin
    actions: List[dict] = field(default_factory=list)   # shu javobda yaratilgan amallar
    files: List[dict] = field(default_factory=list)     # shu javobda tayyorlangan fayllar


class ToolError(Exception):
    pass


# ── Yordamchilar ─────────────────────────────────────────────────────────────
def _d(v: Optional[str], default: Optional[date] = None) -> date:
    if not v:
        if default is None:
            raise ToolError("Sana ko'rsatilmagan")
        return default
    try:
        return date.fromisoformat(str(v)[:10])
    except ValueError:
        raise ToolError(f"Sana noto'g'ri: {v}. Format: YYYY-MM-DD")


def _range(args: dict, default_days: int = 0):
    today = date.today()
    d2 = _d(args.get("date_to"), today)
    d1 = _d(args.get("date_from"), d2 - timedelta(days=default_days))
    if d1 > d2:
        d1, d2 = d2, d1
    if (d2 - d1).days > MAX_RANGE_DAYS:
        raise ToolError("Oraliq juda katta (ko'pi bilan 1 yil)")
    return d1, d2


def _hm(dt: Optional[datetime]) -> Optional[str]:
    return dt.strftime("%H:%M") if dt else None


def _emp_brief(e: Employee) -> dict:
    return {
        "id": e.id, "full_name": e.full_name, "position": e.position,
        "department": getattr(e, "department", None), "phone": e.phone,
        "employee_id_number": e.employee_id_number,
        "expected_arrival_time": st.expected_in(e), "expected_departure_time": st.expected_out(e),
        "has_face_photo": bool(e.photo_path) and not e.face_update_required,
    }


def _find_employee(db: Session, employee: Any) -> Employee:
    """ID yoki ism bo'yicha bitta faol xodimni topadi. Bir nechta mos kelsa, ro'yxatni qaytaradi."""
    if employee is None or str(employee).strip() == "":
        raise ToolError("Xodim ko'rsatilmagan")
    s = str(employee).strip()
    if s.isdigit():
        e = db.get(Employee, int(s))
        if e and e.is_active:
            return e
    q = db.query(Employee).filter(Employee.is_active == True)
    exact = q.filter(Employee.full_name.ilike(s)).all()
    if len(exact) == 1:
        return exact[0]
    parts = [p for p in s.split() if p]
    for p in parts:
        q = q.filter(Employee.full_name.ilike(f"%{p}%"))
    found = q.limit(10).all()
    if len(found) == 1:
        return found[0]
    if not found:
        raise ToolError(f"'{s}' nomli faol xodim topilmadi")
    raise ToolError("Bir nechta xodim mos keldi, aniqlashtiring: " +
                    "; ".join(f"#{e.id} {e.full_name} ({e.position or '-'})" for e in found))


def _norm_time(v: Optional[str], field_name: str) -> Optional[str]:
    if v is None or v == "":
        return None
    v = str(v).strip().replace(".", ":")
    if re.match(r"^\d:\d\d$", v):
        v = "0" + v
    if not TIME_RE.match(v):
        raise ToolError(f"{field_name} noto'g'ri: {v}. Format: SS:DD, masalan 09:00")
    return v


# ── O'qish asboblari ─────────────────────────────────────────────────────────
def get_day_attendance(ctx: ToolContext, args: dict) -> dict:
    d = _d(args.get("date"), date.today())
    recs = st.day_records(ctx.db, d, d)
    on_time, late, absent = [], [], []
    for e in st.active_employees(ctx.db):
        r = recs.get((e.id, d))
        if not r or not r["first_in"]:
            absent.append({"id": e.id, "full_name": e.full_name, "position": e.position})
            continue
        item = {"id": e.id, "full_name": e.full_name, "position": e.position,
                "arrived": _hm(r["first_in"]), "left": _hm(r["last_out"]),
                "expected_arrival": st.expected_in(e)}
        if st.is_late(e, r["first_in"]):
            item["minutes_late"] = st.minutes_late(e, r["first_in"])
            late.append(item)
        else:
            on_time.append(item)
    start, end = st.day_bounds(d)
    unknown = (ctx.db.query(AttendanceLog)
               .filter(AttendanceLog.employee_id.is_(None),
                       AttendanceLog.timestamp >= start, AttendanceLog.timestamp < end).count())
    left = len({eid for (eid, dd), r in recs.items() if dd == d and r["last_out"]})
    total = len(on_time) + len(late) + len(absent)
    return {
        "date": d.isoformat(), "total_active_employees": total,
        "arrived": len(on_time) + len(late), "on_time_count": len(on_time), "late_count": len(late),
        "absent_count": len(absent), "left_count": left, "unknown_person_events": unknown,
        "on_time": on_time, "late": late, "absent": absent,
        "note": "Kechikish kunning birinchi kirishi bo'yicha hisoblanadi." if d == date.today() else None,
    }


def get_period_stats(ctx: ToolContext, args: dict) -> dict:
    d1, d2 = _range(args, default_days=6)
    recs = st.day_records(ctx.db, d1, d2)
    rows = []
    for e in st.active_employees(ctx.db):
        days = [(dd, r) for (eid, dd), r in recs.items() if eid == e.id and r["first_in"]]
        late_days = [dd for dd, r in days if st.is_late(e, r["first_in"])]
        mins = [r["first_in"].hour * 60 + r["first_in"].minute for _, r in days]
        hours = [h for h in (st.worked_hours(r) for _, r in days) if h]
        rows.append({
            "id": e.id, "full_name": e.full_name, "position": e.position,
            "days_present": len(days), "days_late": len(late_days),
            "total_minutes_late": sum(st.minutes_late(e, r["first_in"]) for _, r in days),
            "avg_arrival": f"{int(sum(mins) / len(mins)) // 60:02d}:{int(sum(mins) / len(mins)) % 60:02d}" if mins else None,
            "total_hours": round(sum(hours), 1),
        })
    sort_by = args.get("sort_by") or "days_late"
    keymap = {
        "days_late": lambda r: (-r["days_late"], -r["total_minutes_late"]),
        "days_present": lambda r: -r["days_present"],
        "total_hours": lambda r: -r["total_hours"],
        "discipline": lambda r: (r["days_late"], r["total_minutes_late"], -r["days_present"]),
    }
    rows.sort(key=keymap.get(sort_by, keymap["days_late"]))
    limit = int(args.get("limit") or 0)
    workdays = sum(1 for i in range((d2 - d1).days + 1) if (d1 + timedelta(days=i)).weekday() < 5)
    return {"date_from": d1.isoformat(), "date_to": d2.isoformat(), "calendar_days": (d2 - d1).days + 1,
            "weekdays": workdays, "sorted_by": sort_by, "employees": rows[:limit] if limit > 0 else rows}


def get_employee_report(ctx: ToolContext, args: dict) -> dict:
    e = _find_employee(ctx.db, args.get("employee"))
    d1, d2 = _range(args, default_days=29)
    recs = st.day_records(ctx.db, d1, d2, [e.id])
    daily = []
    for (eid, dd), r in sorted(recs.items(), key=lambda x: x[0][1]):
        if not r["first_in"] and not r["last_out"]:
            continue
        daily.append({
            "date": dd.isoformat(), "arrived": _hm(r["first_in"]), "left": _hm(r["last_out"]),
            "late": bool(r["first_in"] and st.is_late(e, r["first_in"])),
            "minutes_late": st.minutes_late(e, r["first_in"]) if r["first_in"] else 0,
            "hours": st.worked_hours(r), "entries": r["ins"], "exits": r["outs"],
        })
    present = [x for x in daily if x["arrived"]]
    mins = [int(x["arrived"][:2]) * 60 + int(x["arrived"][3:]) for x in present]
    return {
        "employee": _emp_brief(e), "date_from": d1.isoformat(), "date_to": d2.isoformat(),
        "days_present": len(present), "days_late": sum(1 for x in present if x["late"]),
        "total_minutes_late": sum(x["minutes_late"] for x in present),
        "avg_arrival": f"{sum(mins) // len(mins) // 60:02d}:{sum(mins) // len(mins) % 60:02d}" if mins else None,
        "total_hours": round(sum(x["hours"] or 0 for x in daily), 1),
        "daily": daily[-62:],
    }


def search_employees(ctx: ToolContext, args: dict) -> dict:
    q = ctx.db.query(Employee).filter(Employee.is_active == True)
    s = (args.get("query") or "").strip()
    if s:
        like = f"%{s}%"
        q = q.filter(or_(Employee.full_name.ilike(like), Employee.position.ilike(like),
                         Employee.employee_id_number.ilike(like), Employee.phone.ilike(like)))
    emps = q.order_by(Employee.full_name).limit(100).all()
    return {"count": len(emps), "employees": [_emp_brief(e) for e in emps]}


def get_recent_events(ctx: ToolContext, args: dict) -> dict:
    limit = min(max(int(args.get("limit") or 10), 1), 50)
    q = ctx.db.query(AttendanceLog)
    if args.get("date"):
        start, end = st.day_bounds(_d(args["date"]))
        q = q.filter(AttendanceLog.timestamp >= start, AttendanceLog.timestamp < end)
    if args.get("only_unknown"):
        q = q.filter(AttendanceLog.employee_id.is_(None))
    out = []
    for l in q.order_by(AttendanceLog.timestamp.desc()).limit(limit).all():
        out.append({
            "time": l.timestamp.strftime("%Y-%m-%d %H:%M"),
            "who": l.employee.full_name if l.employee else "Noma'lum shaxs",
            "direction": "kirdi" if l.direction.name == "IN" else "chiqdi",
            "camera": l.camera_id, "confidence": round(l.confidence or 0, 3),
        })
    return {"events": out}


def get_telegram_messages(ctx: ToolContext, args: dict) -> dict:
    limit = min(max(int(args.get("limit") or 1), 1), 20)
    q = ctx.db.query(TelegramMessageLog)
    if args.get("kind"):
        q = q.filter(TelegramMessageLog.kind == args["kind"])
    rows = q.order_by(TelegramMessageLog.id.desc()).limit(limit).all()
    if not rows:
        return {"messages": [], "note": "Telegram jurnalida xabar yo'q (jurnal shu yangilanishdan keyin yozila boshlaydi)."}
    return {"messages": [{
        "sent_at": r.sent_at.strftime("%Y-%m-%d %H:%M:%S") if r.sent_at else None,
        "kind": r.kind, "text": re.sub(r"</?b>", "", r.text or ""), "with_photo": bool(r.has_photo),
        "delivered": bool(r.ok), "error": r.error,
    } for r in rows]}


def get_camera_status(ctx: ToolContext, args: dict) -> dict:
    try:
        from api import camera
        return {
            "cameras_running": bool(camera._is_running),
            "cameras": {cid: {"label": c.label, "has_video": c.frame is not None} for cid, c in camera.CAMS.items()},
            "registered_faces": len(camera._index[1]),
        }
    except Exception:
        return {"error": "Kamera holatini o'qib bo'lmadi"}


def create_attendance_report(ctx: ToolContext, args: dict) -> dict:
    d1, d2 = _range(args, default_days=29)
    stats = get_period_stats(ctx, {"date_from": d1.isoformat(), "date_to": d2.isoformat(), "sort_by": "days_late"})
    recs = st.day_records(ctx.db, d1, d2)
    emps = {e.id: e for e in st.active_employees(ctx.db)}
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    stamp = f"{d1:%Y%m%d}-{d2:%Y%m%d}_{secrets.token_hex(4)}"
    head = ["Xodim", "Lavozim", "Kelgan kunlar", "Kechikkan kunlar", "Jami kechikish (daq)",
            "O'rtacha kelish", "Jami soat"]
    detail_head = ["Sana", "Xodim", "Lavozim", "Keldi", "Ketdi", "Kechikdi", "Kechikish (daq)", "Soat"]
    detail = []
    for (eid, dd), r in sorted(recs.items(), key=lambda x: (x[0][1], emps[x[0][0]].full_name if x[0][0] in emps else "")):
        e = emps.get(eid)
        if not e:
            continue
        late = bool(r["first_in"] and st.is_late(e, r["first_in"]))
        detail.append([dd.isoformat(), e.full_name, e.position or "", _hm(r["first_in"]) or "", _hm(r["last_out"]) or "",
                       "Ha" if late else "Yo'q", st.minutes_late(e, r["first_in"]) if r["first_in"] else 0,
                       st.worked_hours(r) or ""])
    rows = [[r["full_name"], r["position"] or "", r["days_present"], r["days_late"], r["total_minutes_late"],
             r["avg_arrival"] or "", r["total_hours"]] for r in stats["employees"]]
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font, PatternFill
        wb = Workbook()
        for ws, title, h, data in ((wb.active, "Umumiy", head, rows), (None, "Kunlik", detail_head, detail)):
            ws = ws or wb.create_sheet()
            ws.title = title
            ws.append([f"DavAktiv davomat hisoboti: {d1.isoformat()} — {d2.isoformat()}"])
            ws["A1"].font = Font(bold=True, size=13)
            ws.append(h)
            for c in ws[2]:
                c.font = Font(bold=True, color="FFFFFF")
                c.fill = PatternFill("solid", fgColor="00A07A")
            for row in data:
                ws.append(row)
            for col in ws.columns:
                width = max(len(str(c.value or "")) for c in col[1:]) if len(col) > 1 else 10
                ws.column_dimensions[col[0].column_letter].width = min(max(width + 2, 10), 40)
        name = f"davomat_{stamp}.xlsx"
        wb.save(REPORTS_DIR / name)
    except ImportError:
        import csv
        name = f"davomat_{stamp}.csv"
        with open(REPORTS_DIR / name, "w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f)
            w.writerow(head)
            w.writerows(rows)
            w.writerow([])
            w.writerow(detail_head)
            w.writerows(detail)
    info = {"name": name, "url": f"/api/agent/files/{name}", "title": f"Davomat hisoboti {d1.isoformat()} — {d2.isoformat()}"}
    ctx.files.append(info)
    return {"ok": True, "file": info["name"], "employees": len(rows), "days_with_records": len(detail),
            "note": "Fayl suhbat oynasida yuklab olish tugmasi sifatida ko'rsatiladi."}


# ── O'zgartiruvchi asboblar (tasdiq bilan) ───────────────────────────────────
def _propose(ctx: ToolContext, action: str, payload: dict, summary: str) -> dict:
    if not ctx.can_write or ctx.user is None:
        raise ToolError("Bu amal faqat panelga admin sifatida kirgan foydalanuvchi uchun ruxsat etilgan")
    pa = AgentPendingAction(conversation_id=ctx.conversation_id, user_id=ctx.user.id, action=action,
                            payload=json.dumps(payload, ensure_ascii=False), summary=summary)
    ctx.db.add(pa)
    ctx.db.commit()
    ctx.db.refresh(pa)
    ctx.actions.append({"id": pa.id, "action": action, "summary": summary, "status": "pending", "payload": payload})
    return {"status": "pending_confirmation", "action_id": pa.id, "summary": summary,
            "note": "Amal hali BAJARILMADI. Foydalanuvchi oynadagi 'Tasdiqlash' tugmasini bosishi kerak."
                    + (" Avval kartadagi 'Rasm tanlash' tugmasi bilan xodimning yuz rasmini yuklashi SHART." if action == "add_employee" else "")}


EMP_FIELDS = ("full_name", "position", "department", "phone", "employee_id_number",
              "expected_arrival_time", "expected_departure_time")
FIELD_UZ = {"full_name": "F.I.Sh.", "position": "Lavozim", "department": "Bo'lim", "phone": "Telefon", "employee_id_number": "Xodim raqami",
            "expected_arrival_time": "Kelish vaqti", "expected_departure_time": "Ketish vaqti"}


def _clean_emp_fields(args: dict, partial: bool) -> dict:
    out = {}
    for k in EMP_FIELDS:
        if k not in args or args[k] is None:
            continue
        v = str(args[k]).strip()
        if k in ("expected_arrival_time", "expected_departure_time"):
            v = _norm_time(v, FIELD_UZ[k])
        if k == "phone" and v and not re.match(r"^\+?[\d\s\-()]{7,20}$", v):
            raise ToolError(f"Telefon raqami noto'g'ri: {v}")
        if k == "full_name" and v and len(v) < 3:
            raise ToolError("F.I.Sh. juda qisqa")
        out[k] = v or None
    if not partial and not out.get("full_name"):
        raise ToolError("F.I.Sh. majburiy")
    return out


def _summary_lines(fields: dict) -> str:
    return "\n".join(f"• {FIELD_UZ[k]}: {v}" for k, v in fields.items() if v)


def add_employee(ctx: ToolContext, args: dict) -> dict:
    fields = _clean_emp_fields(args, partial=False)
    fields.setdefault("expected_arrival_time", "09:00")
    fields.setdefault("expected_departure_time", "18:00")
    num = fields.get("employee_id_number")
    if num and ctx.db.query(Employee).filter(Employee.employee_id_number == num, Employee.is_active == True).first():
        raise ToolError(f"{num} raqamli faol xodim allaqachon bor")
    dup = ctx.db.query(Employee).filter(Employee.is_active == True, Employee.full_name.ilike(fields["full_name"])).first()
    summary = "Yangi xodim qo'shish:\n" + _summary_lines(fields)
    if dup:
        summary += f"\n⚠️ Shu ismli xodim allaqachon bor (#{dup.id})"
    return _propose(ctx, "add_employee", fields, summary)


def update_employee(ctx: ToolContext, args: dict) -> dict:
    e = _find_employee(ctx.db, args.get("employee"))
    fields = _clean_emp_fields(args, partial=True)
    changes = {k: v for k, v in fields.items() if (getattr(e, k) or None) != v}
    if not changes:
        raise ToolError("O'zgartiriladigan maydon ko'rsatilmagan yoki qiymatlar bir xil")
    lines = "\n".join(f"• {FIELD_UZ[k]}: {getattr(e, k) or '—'} → {v or '—'}" for k, v in changes.items())
    return _propose(ctx, "update_employee", {"employee_id": e.id, **changes},
                    f"Xodim ma'lumotini o'zgartirish: {e.full_name} (#{e.id})\n{lines}")


def delete_employee(ctx: ToolContext, args: dict) -> dict:
    e = _find_employee(ctx.db, args.get("employee"))
    return _propose(ctx, "delete_employee", {"employee_id": e.id},
                    f"Xodimni o'chirish: {e.full_name} (#{e.id}, {e.position or 'lavozim yo‘q'})\n"
                    "Davomat tarixi saqlanib qoladi, xodim ro'yxatdan va yuz bazasidan olib tashlanadi.")


# ── Ro'yxat va Gemini uchun tavsiflar ────────────────────────────────────────
def _obj(props: dict, required: Optional[list] = None) -> dict:
    o = {"type": "object", "properties": props}
    if required:
        o["required"] = required
    return o


S = lambda d: {"type": "string", "description": d}
I = lambda d: {"type": "integer", "description": d}
RANGE = {"date_from": S("Boshlanish sanasi YYYY-MM-DD"), "date_to": S("Tugash sanasi YYYY-MM-DD")}
EMP_PROPS = {
    "full_name": S("Familiya, ism, otasining ismi"), "position": S("Lavozimi"),
    "department": S("Bo'limi (ixtiyoriy)"),
    "phone": S("Telefon raqami, masalan +998901234567"), "employee_id_number": S("Tabel / xodim raqami (ixtiyoriy)"),
    "expected_arrival_time": S("Ishga kelish vaqti SS:DD, odatda 09:00"),
    "expected_departure_time": S("Ishdan ketish vaqti SS:DD, odatda 18:00"),
}

TOOLS: Dict[str, dict] = {
    "get_day_attendance": {
        "fn": get_day_attendance, "write": False,
        "description": "Bitta kun davomati: kim vaqtida keldi, kim kechikdi (necha daqiqa), kim kelmadi, ketganlar, noma'lum shaxslar. Bugun, kecha yoki istalgan sana uchun.",
        "parameters": _obj({"date": S("Sana YYYY-MM-DD. Berilmasa bugun.")}),
    },
    "get_period_stats": {
        "fn": get_period_stats, "write": False,
        "description": "Oraliq (hafta, oy va h.k.) bo'yicha har bir xodim statistikasi va reyting: kelgan kunlar, kechikishlar, o'rtacha kelish vaqti, ishlagan soatlar.",
        "parameters": _obj({**RANGE,
                            "sort_by": {"type": "string", "enum": ["days_late", "days_present", "total_hours", "discipline"],
                                        "description": "Saralash: days_late = eng ko'p kechikkan birinchi, discipline = eng intizomli birinchi"},
                            "limit": I("Nechta xodim qaytarilsin (0 = hammasi)")}),
    },
    "get_employee_report": {
        "fn": get_employee_report, "write": False,
        "description": "Bitta xodim kartasi: ma'lumotlari, o'rtacha kelish vaqti, kechikishlar soni, ishlagan soatlari va kunma-kun ro'yxat.",
        "parameters": _obj({"employee": S("Xodim ismi yoki ID raqami"), **RANGE}, ["employee"]),
    },
    "search_employees": {
        "fn": search_employees, "write": False,
        "description": "Faol xodimlarni ism, lavozim, telefon yoki raqam bo'yicha qidirish. Bo'sh so'rov = hamma xodimlar.",
        "parameters": _obj({"query": S("Qidiruv matni")}),
    },
    "get_recent_events": {
        "fn": get_recent_events, "write": False,
        "description": "Kameralar qayd etgan oxirgi kirish/chiqish hodisalari (noma'lum shaxslar ham).",
        "parameters": _obj({"limit": I("Nechta hodisa (1-50)"), "date": S("Faqat shu sana YYYY-MM-DD"),
                            "only_unknown": {"type": "boolean", "description": "Faqat noma'lum shaxslar"}}),
    },
    "get_telegram_messages": {
        "fn": get_telegram_messages, "write": False,
        "description": "Telegramga oxirgi yuborilgan xabarlar matni va vaqti. 'Oxirgi Telegram xabari qaysi?' kabi savollar uchun. Matnni foydalanuvchiga to'liq ko'rsat.",
        "parameters": _obj({"limit": I("Nechta xabar (standart 1)"),
                            "kind": {"type": "string", "enum": ["attendance", "unknown", "summary", "alert", "agent"],
                                     "description": "Xabar turi bo'yicha filtr (ixtiyoriy)"}}),
    },
    "get_camera_status": {
        "fn": get_camera_status, "write": False,
        "description": "Kameralar ishlayaptimi, video bormi, bazada nechta yuz ro'yxatdan o'tgan.",
        "parameters": _obj({}),
    },
    "create_attendance_report": {
        "fn": create_attendance_report, "write": False,
        "description": "Oraliq bo'yicha Excel davomat hisobotini tayyorlaydi (umumiy va kunlik varaqlar). Foydalanuvchi hisobot yoki fayl so'raganda ishlat.",
        "parameters": _obj(RANGE),
    },
    "add_employee": {
        "fn": add_employee, "write": True,
        "description": "Yangi xodim qo'shishni TAKLIF qiladi. Tasdiqlash kartasi chiqadi, unda admin xodimning yuz rasmini (majburiy) tanlab tasdiqlaydi. Chaqirishdan oldin F.I.Sh. va lavozimni, so'ng telefon, xodim raqami, kelish/ketish vaqtini so'ra.",
        "parameters": _obj(EMP_PROPS, ["full_name", "position"]),
    },
    "update_employee": {
        "fn": update_employee, "write": True,
        "description": "Xodim ma'lumotini o'zgartirishni TAKLIF qiladi (tasdiqdan keyin bajariladi). Faqat o'zgaradigan maydonlarni ber.",
        "parameters": _obj({"employee": S("Xodim ismi yoki ID raqami"), **EMP_PROPS}, ["employee"]),
    },
    "delete_employee": {
        "fn": delete_employee, "write": True,
        "description": "Xodimni o'chirishni TAKLIF qiladi (tasdiqdan keyin bajariladi). Ism bir nechta xodimga mos kelsa, avval aniqlashtir.",
        "parameters": _obj({"employee": S("Xodim ismi yoki ID raqami")}, ["employee"]),
    },
}


def declarations(can_write: bool) -> list:
    return [{"name": n, "description": t["description"], "parameters": t["parameters"]}
            for n, t in TOOLS.items() if can_write or not t["write"]]


def run_tool(ctx: ToolContext, name: str, args: dict) -> dict:
    t = TOOLS.get(name)
    if not t:
        return {"error": f"Bunday asbob yo'q: {name}"}
    if t["write"] and not ctx.can_write:
        return {"error": "Bu amal uchun admin huquqi kerak"}
    try:
        return t["fn"](ctx, args or {})
    except ToolError as e:
        return {"error": str(e)}
    except Exception as e:
        ctx.db.rollback()
        return {"error": f"Ichki xato: {type(e).__name__}"}
