from typing import List, Optional
import os
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel
from sqlalchemy.orm import Session
from core.database import get_db
from core.dependencies import get_current_user
from models.employee import Employee
from core.config import settings

router = APIRouter(prefix="/api/employees", tags=["employees"])


class EmployeeIn(BaseModel):
    full_name: str
    employee_id_number: Optional[str] = None
    position: Optional[str] = None
    phone: Optional[str] = None
    expected_arrival_time: Optional[str] = "09:00"
    expected_departure_time: Optional[str] = "18:00"


class EmployeeOut(EmployeeIn):
    id: int
    photo_path: Optional[str] = None
    face_update_required: bool = True
    is_active: bool = True

    class Config:
        from_attributes = True


@router.get("", response_model=List[EmployeeOut])
def list_employees(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(Employee).filter(Employee.is_active == True).order_by(Employee.full_name).all()


@router.post("", response_model=EmployeeOut)
def create_employee(data: EmployeeIn, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if data.employee_id_number and db.query(Employee).filter(
        Employee.employee_id_number == data.employee_id_number
    ).first():
        raise HTTPException(400, "Bu xodim raqami allaqachon mavjud")
    emp = Employee(**data.model_dump())
    db.add(emp)
    db.commit()
    db.refresh(emp)
    return emp


@router.get("/{emp_id}", response_model=EmployeeOut)
def get_employee(emp_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    emp = db.query(Employee).get(emp_id)
    if not emp:
        raise HTTPException(404, "Xodim topilmadi")
    return emp


@router.put("/{emp_id}", response_model=EmployeeOut)
def update_employee(emp_id: int, data: EmployeeIn, db: Session = Depends(get_db), user=Depends(get_current_user)):
    emp = db.query(Employee).get(emp_id)
    if not emp:
        raise HTTPException(404, "Xodim topilmadi")
    for k, v in data.model_dump().items():
        setattr(emp, k, v)
    db.commit()
    db.refresh(emp)
    return emp


@router.delete("/{emp_id}")
def delete_employee(emp_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    emp = db.query(Employee).get(emp_id)
    if not emp:
        raise HTTPException(404, "Xodim topilmadi")
    emp.is_active = False
    db.commit()
    return {"ok": True}


@router.post("/{emp_id}/photo")
def upload_photo(emp_id: int, file: UploadFile = File(...),
                 db: Session = Depends(get_db), user=Depends(get_current_user)):
    emp = db.query(Employee).get(emp_id)
    if not emp:
        raise HTTPException(404, "Xodim topilmadi")

    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in (".jpg", ".jpeg", ".png"):
        raise HTTPException(400, "Faqat jpg/png rasm qabul qilinadi")

    fname = f"emp_{emp_id}_{datetime.now().strftime('%Y%m%d%H%M%S')}{ext}"
    path = str(settings.ai_photos_dir / fname)
    with open(path, "wb") as f:
        f.write(file.file.read())

    from api.face_recognition import FaceRecognitionEngine
    ok = FaceRecognitionEngine().register_student(emp_id, path)
    if not ok:
        os.remove(path)
        raise HTTPException(400, "Rasmda yuz topilmadi. Aniqroq rasm yuklang")

    emp.photo_path = f"/ai-photos/{fname}"
    emp.face_updated_at = datetime.now()
    emp.face_update_required = False
    db.commit()
    return {"ok": True, "photo_path": emp.photo_path}
