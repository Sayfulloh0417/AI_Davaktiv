# # attendance.py — Kirish-chiqish jurnali API
# # Kamera moduli bu API ga "o'quvchi kirdi/chiqdi" deb xabar beradi
# # Admin panel bu API dan "bugungi holat" ni so'raydi

# from fastapi import APIRouter, Depends, HTTPException, Query
# from sqlalchemy.orm import Session
# from sqlalchemy import func, and_
# from typing import List, Optional
# from datetime import datetime, date, timedelta
# from pydantic import BaseModel

# from core.database import get_db
# from core.dependencies import get_current_user
# from models.attendance import AttendanceLog, DirectionType, AttendanceStatus
# from models.student import Student
# from models.user import User, UserRole

# router = APIRouter(prefix="/api/attendance", tags=["Kirish-Chiqish Jurnali"])


# # ── Pydantic schemalar ──────────────────────────────────────────────────────

# class AttendanceCreate(BaseModel):
#     """Kamera moduli yuboradigan ma'lumot."""
#     student_id: int
#     school_id: int
#     direction: DirectionType          # "entry" yoki "exit"
#     confidence_score: Optional[float] = None   # Yuz tanish ishonch darajasi
#     camera_id: Optional[str] = None  # Qaysi kamera: "building_a"

# class AttendanceResponse(BaseModel):
#     """API javobida qaytariladigan ma'lumot."""
#     id: int
#     student_id: int
#     school_id: int
#     direction: DirectionType
#     status: Optional[AttendanceStatus]
#     confidence_score: Optional[float]
#     camera_id: Optional[str]
#     notification_sent: bool
#     timestamp: datetime

#     # O'quvchi ismi ham qo'shib qaytaramiz — frontend uchun qulay
#     student_name: Optional[str] = None

#     class Config:
#         from_attributes = True


# # ── Yordamchi funksiya: o'quvchi o'z vaqtidami? ────────────────────────────

# def calculate_status(student: Student, direction: DirectionType) -> AttendanceStatus:
#     """
#     O'quvchining kelish/ketish vaqtini jadval bilan solishtiradi.
#     Masalan: o'quvchi 08:15 da keldi, jadvali 08:00 — 'kech' deb belgilanadi.
#     """
#     now = datetime.now().time()

#     if direction == DirectionType.ENTRY:
#         if not student.expected_arrival_time:
#             return AttendanceStatus.ON_TIME  # Jadval yo'q — hech narsa demaymiz

#         # "08:00" → saot va daqiqaga ajratamiz
#         h, m = map(int, student.expected_arrival_time.split(":"))
#         expected = datetime.now().replace(hour=h, minute=m, second=0).time()

#         # 10 daqiqa kechikish — kech hisoblanadi
#         tolerance = (datetime.combine(date.today(), expected) + timedelta(minutes=10)).time()
#         return AttendanceStatus.ON_TIME if now <= tolerance else AttendanceStatus.LATE

#     else:  # EXIT
#         if not student.expected_departure_time:
#             return AttendanceStatus.ON_TIME

#         h, m = map(int, student.expected_departure_time.split(":"))
#         expected = datetime.now().replace(hour=h, minute=m, second=0).time()

#         # Rejalashtirilgan vaqtdan 15 daqiqa oldin chiqsa — "erta chiqdi"
#         early_limit = (datetime.combine(date.today(), expected) - timedelta(minutes=15)).time()
#         return AttendanceStatus.ON_TIME if now >= early_limit else AttendanceStatus.EARLY_EXIT


# # ── Endpointlar ─────────────────────────────────────────────────────────────

# @router.post("/", response_model=AttendanceResponse)
# def create_attendance_log(
#     data: AttendanceCreate,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     """
#     Yangi kirish yoki chiqish yozuvini saqlaydi.
#     Bu endpointni asosan kamera moduli chaqiradi.

#     Muhim: bir o'quvchi 5 daqiqa ichida ikki marta kirgan bo'lsa,
#     ikkinchi yozuv saqlanmaydi — bu tasodifiy ikki marta o'qib olishdan himoya.
#     """
#     student = db.query(Student).filter(Student.id == data.student_id).first()
#     if not student:
#         raise HTTPException(status_code=404, detail="O'quvchi topilmadi.")

#     # 5 daqiqa ichida xuddi shu yo'nalishda yozuv bormi? (takrorlanishni oldini olish)
#     five_minutes_ago = datetime.utcnow() - timedelta(minutes=5)
#     recent = db.query(AttendanceLog).filter(
#         AttendanceLog.student_id == data.student_id,
#         AttendanceLog.direction == data.direction,
#         AttendanceLog.timestamp >= five_minutes_ago
#     ).first()

#     if recent:
#         raise HTTPException(
#             status_code=400,
#             detail="Bu o'quvchi so'nggi 5 daqiqada allaqachon qayd etilgan."
#         )

#     # O'z vaqtidami yoki kechmi — avtomatik hisoblaymiz
#     status = calculate_status(student, data.direction)

#     log = AttendanceLog(
#         student_id=data.student_id,
#         school_id=data.school_id,
#         direction=data.direction,
#         status=status,
#         confidence_score=data.confidence_score,
#         camera_id=data.camera_id,
#         notification_sent=False   # Telegram xabar hali yuborilmagan
#     )
#     db.add(log)
#     db.commit()
#     db.refresh(log)

#     # Javobga o'quvchi ismini qo'shamiz
#     response = AttendanceResponse.model_validate(log)
#     response.student_name = student.full_name

#     # Ota-onaga Telegram xabar yuborish
#     if student.telegram_chat_id:
#         from bot.telegram_bot import send_message, make_entry_message, make_exit_message
#         from models.school import School

#         school = db.query(School).filter(School.id == data.school_id).first()
#         school_name = school.name if school else "Maktab"
#         time_str = datetime.now().strftime("%H:%M")

#         if data.direction == DirectionType.ENTRY:
#             text = make_entry_message(student.full_name, school_name, time_str, status.value)
#         else:
#             text = make_exit_message(student.full_name, school_name, time_str, status.value)

#         sent = send_message(student.telegram_chat_id, text)

#         # Xabar yuborildi — bazada belgilaymiz
#         if sent:
#             log.notification_sent = True
#             db.commit()
            
#     return response


# @router.get("/today", response_model=List[AttendanceResponse])
# def get_today_attendance(
#     school_id: Optional[int] = None,
#     direction: Optional[DirectionType] = None,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     """
#     Bugungi kirish-chiqish jurnalini qaytaradi.
#     Admin panel dashboard uchun asosiy endpoint.
#     """
#     # Bugunning boshi va oxiri (UTC)
#     today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
#     today_end = today_start + timedelta(days=1)

#     query = db.query(AttendanceLog).filter(
#         AttendanceLog.timestamp >= today_start,
#         AttendanceLog.timestamp < today_end
#     )

#     # Super-admin barcha maktablarni ko'radi, boshqalar — faqat o'zinikini
#     if current_user.role == UserRole.SUPER_ADMIN:
#         if school_id:
#             query = query.filter(AttendanceLog.school_id == school_id)
#     else:
#         query = query.filter(AttendanceLog.school_id == current_user.school_id)

#     if direction:
#         query = query.filter(AttendanceLog.direction == direction)

#     logs = query.order_by(AttendanceLog.timestamp.desc()).all()

#     # Har bir yozuvga o'quvchi ismini qo'shamiz
#     result = []
#     for log in logs:
#         item = AttendanceResponse.model_validate(log)
#         if log.student:
#             item.student_name = log.student.full_name
#         result.append(item)

#     return result


# @router.get("/summary/today")
# def get_today_summary(
#     school_id: Optional[int] = None,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     """
#     Bugungi umumiy hisobot — dashboard kartochkalari uchun.
#     Nechta o'quvchi keldi, nechta kech keldi, nechta ketdi.
#     """
#     today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
#     today_end = today_start + timedelta(days=1)

#     # Filtr sharti
#     if current_user.role != UserRole.SUPER_ADMIN:
#         school_id = current_user.school_id

#     base_filter = [
#         AttendanceLog.timestamp >= today_start,
#         AttendanceLog.timestamp < today_end,
#     ]
#     if school_id:
#         base_filter.append(AttendanceLog.school_id == school_id)

#     # Statistikani bir so'rovda hisoblaymiz (samaradorlik uchun)
#     total_entries = db.query(func.count(AttendanceLog.id)).filter(
#         *base_filter, AttendanceLog.direction == DirectionType.ENTRY
#     ).scalar()

#     late_entries = db.query(func.count(AttendanceLog.id)).filter(
#         *base_filter,
#         AttendanceLog.direction == DirectionType.ENTRY,
#         AttendanceLog.status == AttendanceStatus.LATE
#     ).scalar()

#     total_exits = db.query(func.count(AttendanceLog.id)).filter(
#         *base_filter, AttendanceLog.direction == DirectionType.EXIT
#     ).scalar()

#     return {
#         "date": date.today().isoformat(),
#         "total_entries": total_entries,      # Bugun kelgan o'quvchilar soni
#         "late_entries": late_entries,         # Kech kelganlar soni
#         "on_time_entries": total_entries - late_entries,  # O'z vaqtida kelganlar
#         "total_exits": total_exits,           # Ketganlar soni
#        "still_in_school": max(0, total_entries - total_exits),
#     }


# @router.get("/student/{student_id}/history")
# def get_student_history(
#     student_id: int,
#     days: int = Query(default=30, le=90),  # Max 90 kun tarix
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     """
#     Bitta o'quvchining so'nggi N kunlik tarixi.
#     Ota-onalar va o'qituvchilar uchun foydali.
#     """
#     student = db.query(Student).filter(Student.id == student_id).first()
#     if not student:
#         raise HTTPException(status_code=404, detail="O'quvchi topilmadi.")

#     since = datetime.utcnow() - timedelta(days=days)
#     logs = db.query(AttendanceLog).filter(
#         AttendanceLog.student_id == student_id,
#         AttendanceLog.timestamp >= since
#     ).order_by(AttendanceLog.timestamp.desc()).all()

#     return {
#         "student_id": student_id,
#         "student_name": student.full_name,
#         "period_days": days,
#         "total_entries": len([l for l in logs if l.direction == DirectionType.ENTRY]),
#         "late_count": len([l for l in logs if l.status == AttendanceStatus.LATE]),
#         "logs": [AttendanceResponse.model_validate(l) for l in logs]
#     }

# # ──────────────────────────────────────────────────────────────────────────────
# # JURNALNI TOZALASH ENDPOINTLARI
# # ──────────────────────────────────────────────────────────────────────────────

# @router.delete("/clear-logs")
# def clear_all_attendance_logs(
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     """
#     Barcha kirish-chiqish jurnallarini tozalash.
#     Faqat SUPER_ADMIN va ADMIN uchun ruxsat.
#     """
#     # Faqat adminlar tozalay olishi kerak
#     if current_user.role not in [UserRole.SUPER_ADMIN, UserRole.ADMIN]:
#         raise HTTPException(
#             status_code=403,
#             detail="Faqat adminlar jurnalni tozalashi mumkin"
#         )
    
#     try:
#         deleted_count = db.query(AttendanceLog).delete()
#         db.commit()
        
#         return {
#             "message": "Barcha jurnallar tozalandi",
#             "deleted_count": deleted_count,
#             "timestamp": datetime.now().isoformat()
#         }
#     except Exception as e:
#         db.rollback()
#         raise HTTPException(
#             status_code=500,
#             detail=f"Jurnalni tozalashda xato: {str(e)}"
#         )


# @router.delete("/clear-logs/student/{student_id}")
# def clear_student_attendance_logs(
#     student_id: int,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     """
#     Bir o'quvchining barcha jurnallarini tozalash.
#     """
#     if current_user.role not in [UserRole.SUPER_ADMIN, UserRole.ADMIN]:
#         raise HTTPException(
#             status_code=403,
#             detail="Faqat adminlar jurnalni tozalashi mumkin"
#         )
    
#     # O'quvchi mavjudligini tekshirish
#     student = db.query(Student).filter(Student.id == student_id).first()
#     if not student:
#         raise HTTPException(status_code=404, detail="O'quvchi topilmadi")
    
#     try:
#         deleted_count = db.query(AttendanceLog).filter(
#             AttendanceLog.student_id == student_id
#         ).delete()
#         db.commit()
        
#         return {
#             "message": f"{student.full_name} o'quvchisining jurnali tozalandi",
#             "student_id": student_id,
#             "student_name": student.full_name,
#             "deleted_count": deleted_count,
#             "timestamp": datetime.now().isoformat()
#         }
#     except Exception as e:
#         db.rollback()
#         raise HTTPException(
#             status_code=500,
#             detail=f"Jurnalni tozalashda xato: {str(e)}"
#         )


# @router.delete("/clear-logs/before/{date}")
# def clear_attendance_logs_before_date(
#     date: str,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     """
#     Belgilangan sanadan oldingi jurnallarni tozalash.
#     date formati: YYYY-MM-DD (masalan: 2026-03-20)
#     """
#     if current_user.role not in [UserRole.SUPER_ADMIN, UserRole.ADMIN]:
#         raise HTTPException(
#             status_code=403,
#             detail="Faqat adminlar jurnalni tozalashi mumkin"
#         )
    
#     try:
#         target_date = datetime.strptime(date, "%Y-%m-%d")
        
#         deleted_count = db.query(AttendanceLog).filter(
#             AttendanceLog.timestamp < target_date
#         ).delete()
#         db.commit()
        
#         return {
#             "message": f"{date} sanadan oldingi jurnallar tozalandi",
#             "before_date": date,
#             "deleted_count": deleted_count,
#             "timestamp": datetime.now().isoformat()
#         }
#     except ValueError:
#         raise HTTPException(
#             status_code=400,
#             detail="Noto'g'ri sana formati. YYYY-MM-DD formatida yozing (masalan: 2026-03-20)"
#         )
#     except Exception as e:
#         db.rollback()
#         raise HTTPException(
#             status_code=500,
#             detail=f"Jurnalni tozalashda xato: {str(e)}"
#         )




# attendance.py — Kirish-chiqish jurnali API
# Kamera moduli bu API ga "o'quvchi kirdi/chiqdi" deb xabar beradi
# Admin panel bu API dan "bugungi holat" ni so'raydi

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from typing import List, Optional
from datetime import datetime, date, timedelta
from pydantic import BaseModel

from core.database import get_db
from core.dependencies import get_current_user
from models.attendance import AttendanceLog, DirectionType, AttendanceStatus
from models.student import Student
from models.user import User, UserRole

router = APIRouter(prefix="/api/attendance", tags=["Kirish-Chiqish Jurnali"])


# ── Pydantic schemalar ──────────────────────────────────────────────────────

class AttendanceCreate(BaseModel):
    """Kamera moduli yuboradigan ma'lumot."""
    student_id: int
    school_id: int
    direction: DirectionType          # "entry" yoki "exit"
    confidence_score: Optional[float] = None   # Yuz tanish ishonch darajasi
    camera_id: Optional[str] = None  # Qaysi kamera: "building_a"
    face_img: Optional[str] = None
    db_photo: Optional[str] = None

class AttendanceResponse(BaseModel):
    """API javobida qaytariladigan ma'lumot."""
    id: int
    student_id: int
    school_id: int
    direction: DirectionType
    status: Optional[AttendanceStatus]
    confidence_score: Optional[float]
    camera_id: Optional[str]
    notification_sent: bool
    timestamp: datetime

    # O'quvchi ismi ham qo'shib qaytaramiz — frontend uchun qulay
    student_name: Optional[str] = None
    face_img: Optional[str] = None

    db_photo: Optional[str] = None
    class Config:
        from_attributes = True


# ── Yordamchi funksiya: o'quvchi o'z vaqtidami? ────────────────────────────

def calculate_status(student: Student, direction: DirectionType) -> AttendanceStatus:
    """
    O'quvchining kelish/ketish vaqtini jadval bilan solishtiradi.
    Masalan: o'quvchi 08:15 da keldi, jadvali 08:00 — 'kech' deb belgilanadi.
    """
    now = datetime.now().time()

    if direction == DirectionType.ENTRY:
        if not student.expected_arrival_time:
            return AttendanceStatus.ON_TIME  # Jadval yo'q — hech narsa demaymiz

        # "08:00" → saot va daqiqaga ajratamiz
        h, m = map(int, student.expected_arrival_time.split(":"))
        expected = datetime.now().replace(hour=h, minute=m, second=0).time()

        # 10 daqiqa kechikish — kech hisoblanadi
        tolerance = (datetime.combine(date.today(), expected) + timedelta(minutes=10)).time()
        return AttendanceStatus.ON_TIME if now <= tolerance else AttendanceStatus.LATE

    else:  # EXIT
        if not student.expected_departure_time:
            return AttendanceStatus.ON_TIME

        h, m = map(int, student.expected_departure_time.split(":"))
        expected = datetime.now().replace(hour=h, minute=m, second=0).time()

        # Rejalashtirilgan vaqtdan 15 daqiqa oldin chiqsa — "erta chiqdi"
        early_limit = (datetime.combine(date.today(), expected) - timedelta(minutes=15)).time()
        return AttendanceStatus.ON_TIME if now >= early_limit else AttendanceStatus.EARLY_EXIT


# ── Endpointlar ─────────────────────────────────────────────────────────────

@router.post("/", response_model=AttendanceResponse)
def create_attendance_log(
    data: AttendanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Yangi kirish yoki chiqish yozuvini saqlaydi.
    Bu endpointni asosan kamera moduli chaqiradi.

    Muhim: bir o'quvchi 5 daqiqa ichida ikki marta kirgan bo'lsa,
    ikkinchi yozuv saqlanmaydi — bu tasodifiy ikki marta o'qib olishdan himoya.
    """
    student = db.query(Student).filter(Student.id == data.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="O'quvchi topilmadi.")

    # 5 daqiqa ichida xuddi shu yo'nalishda yozuv bormi? (takrorlanishni oldini olish)
    five_minutes_ago = datetime.utcnow() - timedelta(minutes=5)
    recent = db.query(AttendanceLog).filter(
        AttendanceLog.student_id == data.student_id,
        AttendanceLog.direction == data.direction,
        AttendanceLog.timestamp >= five_minutes_ago
    ).first()

    if recent:
        raise HTTPException(
            status_code=400,
            detail="Bu o'quvchi so'nggi 5 daqiqada allaqachon qayd etilgan."
        )

    # O'z vaqtidami yoki kechmi — avtomatik hisoblaymiz
    status = calculate_status(student, data.direction)

    log = AttendanceLog(
        student_id=data.student_id,
        school_id=data.school_id,
        direction=data.direction,
        status=status,
        confidence_score=data.confidence_score,
        camera_id=data.camera_id,
        notification_sent=False,
        face_img=data.face_img if hasattr(data, 'face_img') else None,
        db_photo=data.db_photo if hasattr(data, 'db_photo') else None
    )
    db.add(log)
    db.commit()
    db.refresh(log)

    # Javobga o'quvchi ismini qo'shamiz
    response = AttendanceResponse.model_validate(log)
    response.student_name = student.full_name

    # Ota-onaga Telegram xabar yuborish
    if student.telegram_chat_id:
        from bot.telegram_bot import send_message, make_entry_message, make_exit_message
        from models.school import School

        school = db.query(School).filter(School.id == data.school_id).first()
        school_name = school.name if school else "Maktab"
        time_str = datetime.now().strftime("%H:%M")

        if data.direction == DirectionType.ENTRY:
            text = make_entry_message(student.full_name, school_name, time_str, status.value)
        else:
            text = make_exit_message(student.full_name, school_name, time_str, status.value)

        sent = send_message(student.telegram_chat_id, text)

        # Xabar yuborildi — bazada belgilaymiz
        if sent:
            log.notification_sent = True
            db.commit()
            
    return response


@router.get("/today", response_model=List[AttendanceResponse])
def get_today_attendance(
    school_id: Optional[int] = None,
    direction: Optional[DirectionType] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Bugungi kirish-chiqish jurnalini qaytaradi.
    Admin panel dashboard uchun asosiy endpoint.
    """
    # Bugunning boshi va oxiri (UTC)
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)

    query = db.query(AttendanceLog).filter(
        AttendanceLog.timestamp >= today_start,
        AttendanceLog.timestamp < today_end
    )

    # Super-admin barcha maktablarni ko'radi, boshqalar — faqat o'zinikini
    if current_user.role == UserRole.SUPER_ADMIN:
        if school_id:
            query = query.filter(AttendanceLog.school_id == school_id)
    else:
        query = query.filter(AttendanceLog.school_id == current_user.school_id)

    if direction:
        query = query.filter(AttendanceLog.direction == direction)

    logs = query.order_by(AttendanceLog.timestamp.desc()).all()

    # Har bir yozuvga o'quvchi ismini qo'shamiz
    result = []
    for log in logs:
        item = AttendanceResponse.model_validate(log)
        if log.student:
            item.student_name = log.student.full_name
        elif log.student_name:
            item.student_name = log.student_name
        item.face_img = log.face_img
        item.db_photo = log.db_photo
        result.append(item)

    return result


@router.get("/summary/today")
def get_today_summary(
    school_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Bugungi umumiy hisobot — dashboard kartochkalari uchun.
    Nechta o'quvchi keldi, nechta kech keldi, nechta ketdi.
    """
    now_uz = datetime.now()
    today_start = now_uz.replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)

    # Filtr sharti
    if current_user.role != UserRole.SUPER_ADMIN:
        school_id = current_user.school_id

    base_filter = [
        AttendanceLog.timestamp >= today_start,
        AttendanceLog.timestamp < today_end,
    ]
    if school_id:
        base_filter.append(AttendanceLog.school_id == school_id)

    # Statistikani bir so'rovda hisoblaymiz (samaradorlik uchun)
    total_entries = db.query(func.count(AttendanceLog.id)).filter(
        *base_filter, AttendanceLog.direction == DirectionType.ENTRY
    ).scalar()

    late_entries = db.query(func.count(AttendanceLog.id)).filter(
        *base_filter,
        AttendanceLog.direction == DirectionType.ENTRY,
        AttendanceLog.status == AttendanceStatus.LATE
    ).scalar()

    total_exits = db.query(func.count(AttendanceLog.id)).filter(
        *base_filter, AttendanceLog.direction == DirectionType.EXIT
    ).scalar()

    return {
        "date": date.today().isoformat(),
        "total_entries": total_entries,      # Bugun kelgan o'quvchilar soni
        "late_entries": late_entries,         # Kech kelganlar soni
        "on_time_entries": total_entries - late_entries,  # O'z vaqtida kelganlar
        "total_exits": total_exits,
        "still_in_school": max(0, total_entries - total_exits),
        "still_in_school": total_entries - total_exits,   # Hali maktabda borlar
    }


@router.get("/student/{student_id}/history")
def get_student_history(
    student_id: int,
    days: int = Query(default=30, le=90),  # Max 90 kun tarix
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Bitta o'quvchining so'nggi N kunlik tarixi.
    Ota-onalar va o'qituvchilar uchun foydali.
    """
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="O'quvchi topilmadi.")

    since = datetime.utcnow() - timedelta(days=days)
    logs = db.query(AttendanceLog).filter(
        AttendanceLog.student_id == student_id,
        AttendanceLog.timestamp >= since
    ).order_by(AttendanceLog.timestamp.desc()).all()

    return {
        "student_id": student_id,
        "student_name": student.full_name,
        "period_days": days,
        "total_entries": len([l for l in logs if l.direction == DirectionType.ENTRY]),
        "late_count": len([l for l in logs if l.status == AttendanceStatus.LATE]),
        "logs": [AttendanceResponse.model_validate(l) for l in logs]
    }


# ──────────────────────────────────────────────────────────────────────────────
# JURNALNI TOZALASH ENDPOINTLARI
# ──────────────────────────────────────────────────────────────────────────────

@router.delete("/clear-logs")
def clear_all_attendance_logs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Barcha kirish-chiqish jurnallarini tozalash.
    Faqat SUPER_ADMIN va SCHOOL_ADMIN uchun ruxsat.
    """
    # Faqat adminlar tozalay olishi kerak
    if current_user.role not in [UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN]:
        raise HTTPException(
            status_code=403,
            detail="Faqat adminlar jurnalni tozalashi mumkin"
        )
    
    try:
        deleted_count = db.query(AttendanceLog).delete()
        db.commit()
        
        return {
            "message": "Barcha jurnallar tozalandi",
            "deleted_count": deleted_count,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Jurnalni tozalashda xato: {str(e)}"
        )


@router.delete("/clear-logs/student/{student_id}")
def clear_student_attendance_logs(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Bir o'quvchining barcha jurnallarini tozalash.
    """
    if current_user.role not in [UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN]:
        raise HTTPException(
            status_code=403,
            detail="Faqat adminlar jurnalni tozalashi mumkin"
        )
    
    # O'quvchi mavjudligini tekshirish
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="O'quvchi topilmadi")
    
    try:
        deleted_count = db.query(AttendanceLog).filter(
            AttendanceLog.student_id == student_id
        ).delete()
        db.commit()
        
        return {
            "message": f"{student.full_name} o'quvchisining jurnali tozalandi",
            "student_id": student_id,
            "student_name": student.full_name,
            "deleted_count": deleted_count,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Jurnalni tozalashda xato: {str(e)}"
        )


@router.delete("/clear-logs/before/{date}")
def clear_attendance_logs_before_date(
    date: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Belgilangan sanadan oldingi jurnallarni tozalash.
    date formati: YYYY-MM-DD (masalan: 2026-03-20)
    """
    if current_user.role not in [UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN]:
        raise HTTPException(
            status_code=403,
            detail="Faqat adminlar jurnalni tozalashi mumkin"
        )
    
    try:
        target_date = datetime.strptime(date, "%Y-%m-%d")
        
        deleted_count = db.query(AttendanceLog).filter(
            AttendanceLog.timestamp < target_date
        ).delete()
        db.commit()
        
        return {
            "message": f"{date} sanadan oldingi jurnallar tozalandi",
            "before_date": date,
            "deleted_count": deleted_count,
            "timestamp": datetime.now().isoformat()
        }
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Noto'g'ri sana formati. YYYY-MM-DD formatida yozing (masalan: 2026-03-20)"
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Jurnalni tozalashda xato: {str(e)}"
        )



# ── Statistics endpoint ──────────────────────────────────────────────────────
@router.get("/statistics/overview")
def get_statistics(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    from sqlalchemy import func
    from datetime import datetime, timedelta
    today = datetime.now().date()
    month_start = today.replace(day=1)
    total_students = db.query(Student).filter(Student.is_active == True).count()
    month_entries = db.query(AttendanceLog).filter(
        AttendanceLog.direction == "entry",
        func.date(AttendanceLog.timestamp) >= month_start
    ).count()
    month_late = db.query(AttendanceLog).filter(
        AttendanceLog.direction == "entry",
        AttendanceLog.status == "late",
        func.date(AttendanceLog.timestamp) >= month_start
    ).count()
    late_rate = round((month_late / month_entries * 100), 1) if month_entries > 0 else 0
    entries_today = db.query(AttendanceLog).filter(
        AttendanceLog.direction == "entry",
        func.date(AttendanceLog.timestamp) == today
    ).all()
    avg_time = "--:--"
    if entries_today:
        times = [e.timestamp for e in entries_today if e.timestamp]
        if times:
            avg_minutes = sum(t.hour * 60 + t.minute for t in times) // len(times)
            avg_time = f"{avg_minutes // 60:02d}:{avg_minutes % 60:02d}"
    weekly = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        count = db.query(AttendanceLog).filter(
            AttendanceLog.direction == "entry",
            func.date(AttendanceLog.timestamp) == day
        ).count()
        weekly.append({"date": str(day), "day": day.strftime("%a"), "count": count})
    top_students = db.query(
        Student.full_name,
        func.count(AttendanceLog.id).label("cnt")
    ).join(AttendanceLog, AttendanceLog.student_id == Student.id).filter(
        AttendanceLog.direction == "entry",
        func.date(AttendanceLog.timestamp) >= month_start
    ).group_by(Student.id).order_by(func.count(AttendanceLog.id).desc()).limit(5).all()
    class_stats = db.query(
        Student.class_name,
        func.count(AttendanceLog.id).label("cnt")
    ).join(AttendanceLog, AttendanceLog.student_id == Student.id).filter(
        AttendanceLog.direction == "entry",
        func.date(AttendanceLog.timestamp) >= month_start
    ).group_by(Student.class_name).all()
    return {
        "total_students": total_students,
        "month_entries": month_entries,
        "avg_checkin_time": avg_time,
        "late_rate": late_rate,
        "weekly": weekly,
        "top_students": [{"name": r[0], "count": r[1]} for r in top_students],
        "class_stats": [{"class_name": r[0], "count": r[1]} for r in class_stats]
    }
