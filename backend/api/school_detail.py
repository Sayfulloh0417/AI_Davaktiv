"""
SchoolGuard — Maktab detail endpointlari
Fayl: backend/api/school_detail.py
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import Optional
from datetime import date
from core.database import get_db
from models.student import Student
from models.attendance import AttendanceLog, DirectionType
from models.school import School

router = APIRouter(prefix="/schools", tags=["school-detail"])


# ── 1. O'quvchilar ro'yxati ───────────────────────────────────────────────────
@router.get("/{school_id}/students")
def get_school_students(
    school_id: int,
    search: Optional[str] = Query(None),
    cls: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Student).filter(Student.school_id == school_id)

    if search:
        query = query.filter(Student.full_name.ilike(f"%{search}%"))
    if cls:
        query = query.filter(Student.class_name == cls)

    total = query.count()
    students = query.offset((page - 1) * limit).limit(limit).all()

    result = []
    for s in students:
        last_log = (
            db.query(AttendanceLog)
            .filter(AttendanceLog.student_id == s.id)
            .order_by(desc(AttendanceLog.timestamp))
            .first()
        )
        today_log = (
            db.query(AttendanceLog)
            .filter(
                AttendanceLog.student_id == s.id,
                func.date(AttendanceLog.timestamp) == date.today(),
                AttendanceLog.direction == DirectionType.ENTRY,
            )
            .first()
        )
        result.append({
            "id": s.id,
            "full_name": s.full_name,
            "cls": s.class_name,
            "face_image": s.photo_path,
            "came_today": today_log is not None,
            "last_seen": last_log.timestamp.isoformat() if last_log else None,
        })

    return {"total": total, "page": page, "students": result}


# ── 2. Davomat loglari ────────────────────────────────────────────────────────
@router.get("/{school_id}/attendance-logs")
def get_attendance_logs(
    school_id: int,
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    cls: Optional[str] = Query(None),
    direction: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = (
        db.query(AttendanceLog)
        .filter(
            AttendanceLog.school_id == school_id,
            AttendanceLog.student_id != 0,
        )
        .order_by(desc(AttendanceLog.timestamp))
    )

    if date_from:
        query = query.filter(func.date(AttendanceLog.timestamp) >= date_from)
    if date_to:
        query = query.filter(func.date(AttendanceLog.timestamp) <= date_to)
    if cls:
        query = query.join(Student).filter(Student.class_name == cls)
    if direction:
        dir_type = DirectionType.ENTRY if direction == "entry" else DirectionType.EXIT
        query = query.filter(AttendanceLog.direction == dir_type)

    total = query.count()
    logs = query.offset((page - 1) * limit).limit(limit).all()

    result = []
    for log in logs:
        student = db.query(Student).filter(Student.id == log.student_id).first()
        result.append({
            "id": log.id,
            "student_id": log.student_id,
            "student_name": student.full_name if student else "—",
            "cls": student.class_name if student else "—",
            "direction": log.direction.value if log.direction else "entry",
            "confidence": round(log.confidence_score * 100, 1) if log.confidence_score else None,
            "camera_id": log.camera_id,
            "face_img": log.face_img,
            "timestamp": log.timestamp.isoformat(),
        })

    return {"total": total, "page": page, "logs": result}


# ── 3. Unknown loglar ─────────────────────────────────────────────────────────
@router.get("/{school_id}/unknown-logs")
def get_unknown_logs(
    school_id: int,
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    camera_id: Optional[int] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = (
        db.query(AttendanceLog)
        .filter(
            AttendanceLog.school_id == school_id,
            AttendanceLog.student_id == 0,
        )
        .order_by(desc(AttendanceLog.timestamp))
    )

    if date_from:
        query = query.filter(func.date(AttendanceLog.timestamp) >= date_from)
    if date_to:
        query = query.filter(func.date(AttendanceLog.timestamp) <= date_to)
    if camera_id:
        query = query.filter(AttendanceLog.camera_id == camera_id)

    total = query.count()
    logs = query.offset((page - 1) * limit).limit(limit).all()

    result = []
    for log in logs:
        result.append({
            "id": log.id,
            "direction": log.direction.value if log.direction else "entry",
            "camera_id": log.camera_id,
            "camera_name": f"Kamera {log.camera_id}" if log.camera_id else "Noma'lum kamera",
            "face_img": log.face_img,
            "timestamp": log.timestamp.isoformat(),
        })

    return {"total": total, "page": page, "logs": result}


# ── 4. Kameralar (camera_id lardan) ──────────────────────────────────────────
@router.get("/{school_id}/cameras")
def get_school_cameras(
    school_id: int,
    db: Session = Depends(get_db),
):
    # Camera modeli yo'q — attendance loglardan camera_id larni olamiz
    camera_ids = (
        db.query(AttendanceLog.camera_id)
        .filter(AttendanceLog.school_id == school_id, AttendanceLog.camera_id != None)
        .distinct()
        .all()
    )

    result = []
    for (cam_id,) in camera_ids:
        today_total = (
            db.query(func.count(AttendanceLog.id))
            .filter(
                AttendanceLog.camera_id == cam_id,
                func.date(AttendanceLog.timestamp) == date.today(),
            )
            .scalar()
        )
        today_unknown = (
            db.query(func.count(AttendanceLog.id))
            .filter(
                AttendanceLog.camera_id == cam_id,
                AttendanceLog.student_id == 0,
                func.date(AttendanceLog.timestamp) == date.today(),
            )
            .scalar()
        )
        result.append({
            "id": cam_id,
            "name": f"Kamera {cam_id}",
            "is_active": True,
            "today_logs": today_total,
            "today_unknown": today_unknown,
        })

    return result


# ── 5. Summary ────────────────────────────────────────────────────────────────
@router.get("/{school_id}/summary")
def get_school_summary(
    school_id: int,
    db: Session = Depends(get_db),
):
    total_students = (
        db.query(func.count(Student.id)).filter(Student.school_id == school_id).scalar()
    )

    came_today = (
        db.query(func.count(func.distinct(AttendanceLog.student_id)))
        .filter(
            AttendanceLog.school_id == school_id,
            AttendanceLog.student_id != 0,
            AttendanceLog.direction == DirectionType.ENTRY,
            func.date(AttendanceLog.timestamp) == date.today(),
        )
        .scalar()
    )

    unknown_today = (
        db.query(func.count(AttendanceLog.id))
        .filter(
            AttendanceLog.school_id == school_id,
            AttendanceLog.student_id == 0,
            func.date(AttendanceLog.timestamp) == date.today(),
        )
        .scalar()
    )

    total_cameras = (
        db.query(func.count(func.distinct(AttendanceLog.camera_id)))
        .filter(AttendanceLog.school_id == school_id)
        .scalar()
    )

    return {
        "total_students": total_students,
        "came_today": came_today,
        "absent_today": total_students - came_today,
        "unknown_today": unknown_today,
        "total_cameras": total_cameras,
    }


# ── 6. Davomat loglarini tozalash ─────────────────────────────────────────────
@router.delete("/{school_id}/attendance-logs/clear")
def clear_attendance_logs(
    school_id: int,
    db: Session = Depends(get_db),
):
    deleted = (
        db.query(AttendanceLog)
        .filter(
            AttendanceLog.school_id == school_id,
            AttendanceLog.student_id != 0,
        )
        .delete(synchronize_session=False)
    )
    db.commit()
    return {"deleted": deleted, "message": f"{deleted} ta log o'chirildi"}


# ── 7. Noma'lum loglarini tozalash ────────────────────────────────────────────
@router.delete("/{school_id}/unknown-logs/clear")
def clear_unknown_logs(
    school_id: int,
    db: Session = Depends(get_db),
):
    deleted = (
        db.query(AttendanceLog)
        .filter(
            AttendanceLog.school_id == school_id,
            AttendanceLog.student_id == 0,
        )
        .delete(synchronize_session=False)
    )
    db.commit()
    return {"deleted": deleted, "message": f"{deleted} ta noma'lum log o'chirildi"}
