# schemas.py — API ga kirib-chiqadigan ma'lumotlarning "qoliplari"
# Pydantic har bir maydonni avtomatik tekshiradi — biz qo'lda tekshirmasak ham bo'ladi

from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

# ========================
# MAKTAB SCHEMALAR
# ========================

class SchoolCreate(BaseModel):
    """Yangi maktab yaratishda keladigan ma'lumotlar."""
    name: str
    address: Optional[str] = None
    phone: Optional[str] = None
    default_arrival_time: Optional[str] = "08:00"
    default_departure_time: Optional[str] = "13:00"
    telegram_bot_token: Optional[str] = None

class SchoolUpdate(BaseModel):
    """Maktabni tahrirlashda — barcha maydonlar ixtiyoriy."""
    name: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    default_arrival_time: Optional[str] = None
    default_departure_time: Optional[str] = None
    telegram_bot_token: Optional[str] = None
    license_active: Optional[bool] = None

class SchoolResponse(BaseModel):
    """API javobida qaytariladigan maktab ma'lumotlari."""
    id: int
    name: str
    address: Optional[str]
    phone: Optional[str]
    license_active: bool
    license_expires_at: Optional[datetime]
    default_arrival_time: Optional[str]
    default_departure_time: Optional[str]
    is_active: bool
    created_at: datetime
    student_count: Optional[int] = 0
    today_count: Optional[int] = 0

    class Config:
        from_attributes = True  # SQLAlchemy modelini Pydantic ga aylantirish uchun

# ========================
# O'QUVCHI SCHEMALAR
# ========================

class StudentCreate(BaseModel):
    """Yangi o'quvchi qo'shishda keladigan ma'lumotlar."""
    full_name: str
    student_id_number: Optional[str] = None
    class_name: Optional[str] = None
    school_id: int
    expected_arrival_time: Optional[str] = None    # "08:00"
    expected_departure_time: Optional[str] = None  # "13:00"
    parent_name: Optional[str] = None
    parent_phone: Optional[str] = None
    parent_telegram_username: Optional[str] = None

class StudentUpdate(BaseModel):
    """O'quvchi ma'lumotlarini tahrirlash — barcha maydonlar ixtiyoriy."""
    full_name: Optional[str] = None
    class_name: Optional[str] = None
    expected_arrival_time: Optional[str] = None
    expected_departure_time: Optional[str] = None
    parent_name: Optional[str] = None
    parent_phone: Optional[str] = None
    parent_telegram_username: Optional[str] = None
    is_active: Optional[bool] = None

class StudentResponse(BaseModel):
    """API javobida qaytariladigan o'quvchi ma'lumotlari."""
    id: int
    full_name: str
    student_id_number: Optional[str]
    class_name: Optional[str]
    school_id: int
    expected_arrival_time: Optional[str]
    expected_departure_time: Optional[str]
    parent_name: Optional[str]
    parent_phone: Optional[str]
    parent_telegram_username: Optional[str]
    telegram_chat_id: Optional[str] = None
    photo_path: Optional[str] = None
    face_update_required: bool
    face_updated_at: Optional[datetime]
    is_active: bool
    created_at: datetime
    student_count: Optional[int] = 0
    today_count: Optional[int] = 0

    class Config:
        from_attributes = True