# schools.py — Maktab boshqaruvi API
# Faqat super-admin maktab qo'sha, o'zgartira va o'chira oladi

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from core.database import get_db
from core.dependencies import require_super_admin, get_current_user
from models.school import School
from models.student import Student
from models.attendance import AttendanceLog
from models.user import User, UserRole
from api.schemas import SchoolCreate, SchoolUpdate, SchoolResponse
from datetime import date, datetime

router = APIRouter(prefix="/api/schools", tags=["Maktablar"])

@router.post("/", response_model=SchoolResponse)
def create_school(
    school_data: SchoolCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)  # Faqat super-admin
):
    """Yangi maktab yaratadi. Faqat super-admin bajara oladi."""
    # Bir xil nomli maktab ikki marta qo'shilmasligi uchun tekshiramiz
    existing = db.query(School).filter(School.name == school_data.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Bu nomli maktab allaqachon mavjud.")
    
    school = School(**school_data.model_dump())
    db.add(school)
    db.commit()
    db.refresh(school)
    return school

def _enrich_school(school, db):
    """Maktabga student_count va today_count qo'shamiz."""
    today = date.today()
    student_count = db.query(Student).filter(
        Student.school_id == school.id,
        Student.is_active == True
    ).count()
    today_count = db.query(AttendanceLog).filter(
        AttendanceLog.school_id == school.id,
        AttendanceLog.direction.in_(["entry", "ENTRY"]),
        AttendanceLog.timestamp >= datetime.combine(today, datetime.min.time())
    ).count()
    d = {c.name: getattr(school, c.name) for c in school.__table__.columns}
    d["student_count"] = student_count
    d["today_count"] = today_count
    return d

@router.get("/", response_model=List[SchoolResponse])
def get_schools(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == UserRole.SUPER_ADMIN:
        schools = db.query(School).filter(School.is_active == True).all()
    else:
        schools = db.query(School).filter(
            School.id == current_user.school_id,
            School.is_active == True
        ).all()
    return [_enrich_school(s, db) for s in schools]

@router.get("/{school_id}", response_model=SchoolResponse)
def get_school(
    school_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Bitta maktab ma'lumotini qaytaradi."""
    school = db.query(School).filter(School.id == school_id).first()
    if not school:
        raise HTTPException(status_code=404, detail="Maktab topilmadi.")
    return school

@router.put("/{school_id}", response_model=SchoolResponse)
def update_school(
    school_id: int,
    school_data: SchoolUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """Maktab ma'lumotlarini yangilaydi. Faqat super-admin."""
    school = db.query(School).filter(School.id == school_id).first()
    if not school:
        raise HTTPException(status_code=404, detail="Maktab topilmadi.")
    
    # Faqat yuborilgan maydonlarni yangilaymiz (None bo'lmaganlarni)
    for field, value in school_data.model_dump(exclude_none=True).items():
        setattr(school, field, value)
    
    db.commit()
    db.refresh(school)
    return school

@router.delete("/{school_id}")
def delete_school(
    school_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Maktabni o'chiradi — aslida 'is_active = False' qilib qo'yadi.
    Nima uchun to'liq o'chirmaymiz? Chunki o'quvchilar tarixi saqlanib qolishi kerak.
    Bu 'soft delete' deb ataladi — ma'lumot yo'qolmaydi, faqat ko'rinmay qoladi.
    """
    school = db.query(School).filter(School.id == school_id).first()
    if not school:
        raise HTTPException(status_code=404, detail="Maktab topilmadi.")
    
    school.is_active = False
    db.commit()
    return {"message": f"'{school.name}' maktabi o'chirildi."}