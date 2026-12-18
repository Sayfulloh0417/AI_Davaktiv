from typing import List, Optional
import os
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.config import settings
from core.database import get_db
from core.dependencies import get_current_user
from models.employee import Employee

router = APIRouter(prefix="/api/employees", tags=["employees"])


class EmployeeIn(BaseModel):
    full_name: str
    employee_id_number: Optional[str] = None
    position: Optional[str] = None
    department: Optional[str] = None
    phone: Optional[str] = None
    expected_arrival_time: Optional[str] = "09:00"
    expected_departure_time: Optional[str] = "18:00"


class EmployeeOut(EmployeeIn):
    id: int
    photo_path: Optional[str] = None
    face_update_required: bool = True
    is_active: bool = True
    face_updated_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    embeddings_count: int = 0
    quality_score: Optional[float] = None

    class Config:
        from_attributes = True


def _get_or_404(db: Session, emp_id: int) -> Employee:
    emp = db.get(Employee, emp_id)
    if not emp:
        raise HTTPException(404, "Xodim topilmadi")
    return emp


def _reload_camera_embeddings():
    """Kamera yangi/o'chirilgan xodimni server restartsiz bilishi uchun."""
    from api import camera
    camera.reload_embeddings()


@router.get("", response_model=List[EmployeeOut])
def list_employees(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(Employee).filter(Employee.is_active == True).order_by(Employee.full_name).all()


@router.post("", response_model=EmployeeOut)
def create_employee(data: EmployeeIn, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if data.employee_id_number:
        existing = db.query(Employee).filter(
            Employee.employee_id_number == data.employee_id_number
        ).first()
        if existing and existing.is_active:
            raise HTTPException(400, "Bu xodim raqami allaqachon mavjud")
        if existing:
            # Oldin o'chirilgan xodim: yangi ma'lumot bilan qayta faollashtiramiz
            for k, v in data.model_dump().items():
                setattr(existing, k, v)
            existing.is_active = True
            existing.photo_path = None
            existing.face_update_required = True
            db.commit()
            db.refresh(existing)
            return existing

    emp = Employee(**data.model_dump())
    db.add(emp)
    db.commit()
    db.refresh(emp)
    return emp


@router.get("/{emp_id}", response_model=EmployeeOut)
def get_employee(emp_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    return _get_or_404(db, emp_id)


@router.put("/{emp_id}", response_model=EmployeeOut)
def update_employee(emp_id: int, data: EmployeeIn, db: Session = Depends(get_db), user=Depends(get_current_user)):
    emp = _get_or_404(db, emp_id)
    for k, v in data.model_dump(exclude_unset=True).items():   # yuborilmagan maydon o'zgarmaydi
        setattr(emp, k, v)
    db.commit()
    db.refresh(emp)
    _reload_camera_embeddings()   # ism/lavozim o'zgargan bo'lishi mumkin
    return emp


@router.delete("/{emp_id}")
def delete_employee(emp_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    from api.face_recognition import face_registry
    emp = _get_or_404(db, emp_id)
    emp.is_active = False
    db.commit()
    face_registry.remove_employee(emp_id)
    _reload_camera_embeddings()
    return {"ok": True}


@router.post("/{emp_id}/photo")
def upload_photo(emp_id: int, file: UploadFile = File(...),
                 db: Session = Depends(get_db), user=Depends(get_current_user)):
    from api.face_recognition import face_registry
    emp = _get_or_404(db, emp_id)

    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in (".jpg", ".jpeg", ".png"):
        raise HTTPException(400, "Faqat jpg/png rasm qabul qilinadi")

    data = file.file.read()
    if not data:
        raise HTTPException(400, "Rasm fayli bo'sh")

    fname = f"emp_{emp_id}_{datetime.now().strftime('%Y%m%d%H%M%S')}{ext}"
    path = str(settings.ai_photos_dir / fname)
    with open(path, "wb") as f:
        f.write(data)

    try:
        face_registry.register_employee(emp_id, path)
    except ValueError as e:
        os.remove(path)
        raise HTTPException(400, str(e))

    emp.photo_path = f"/ai-photos/{fname}"
    emp.face_updated_at = datetime.now()
    emp.face_update_required = False
    db.commit()

    _reload_camera_embeddings()
    return {"ok": True, "photo_path": emp.photo_path}