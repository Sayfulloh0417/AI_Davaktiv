from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
import os, json
from pathlib import Path
from core.database import get_db
from core.dependencies import get_current_user, require_school_admin
from models.student import Student
from models.user import User, UserRole
from api.schemas import StudentCreate, StudentUpdate, StudentResponse

router = APIRouter(prefix="/api/students", tags=["O'quvchilar"])
JSON_FILE = Path("/home/uzb/schoolguard/backend/students_data.json")

def sync_json(db: Session):
    students = db.query(Student).all()
    data = []
    for s in students:
        data.append({
            "id": s.id, "full_name": s.full_name, "class_name": s.class_name,
            "school_id": s.school_id, "school_name": s.school.name if s.school else None,
            "parent_phone": s.parent_phone, "is_active": s.is_active
        })
    with open(JSON_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

@router.post("/", response_model=StudentResponse)
def create_student(student_data: StudentCreate, db: Session = Depends(get_db), current_user: User = Depends(require_school_admin)):
    student = Student(**student_data.model_dump())
    db.add(student)
    db.commit()
    db.refresh(student)
    sync_json(db)
    student.school_name = student.school.name if student.school else None
    
    # Frontend ga notification yuboramiz
    try:
        import requests
        requests.post("http://localhost:8000/api/notify", json={
            "type": "embedding_ready",
            "message": f"✅ Yangi o'quvchi qo'shildi: {student.full_name}",
            "student_id": student.id,
            "student_name": student.full_name,
            "class_name": student.class_name
        }, timeout=3)
    except Exception:
        pass
    
    return student

@router.get("/", response_model=List[StudentResponse])
def get_students(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = db.query(Student).filter(Student.is_active == True)
    if current_user.role != UserRole.SUPER_ADMIN:
        query = query.filter(Student.school_id == current_user.school_id)
    students = query.all()
    for s in students: s.school_name = s.school.name if s.school else None
    return students


@router.get("/{student_id}", response_model=StudentResponse)
def get_student(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="O'quvchi topilmadi")
    student.school_name = student.school.name if student.school else None
    return student

@router.post("/{student_id}/photo")
def upload_photo(student_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(require_school_admin)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="O'quvchi topilmadi")
    upload_dir = Path("/home/uzb/schoolguard/AI_school/photos")
    upload_dir.mkdir(parents=True, exist_ok=True)
    file_path = upload_dir / f"student_{student_id}_{file.filename}"
    with open(file_path, "wb") as f:
        f.write(file.file.read())
    relative_path = f"/ai-photos/student_{student_id}_{file.filename}"
    student.photo_path = relative_path
    db.commit()

    # Embedding yaratamiz
    try:
        import sys
        sys.path.insert(0, '/home/uzb/schoolguard/AI_school/venv/lib/python3.12/site-packages')
        import cv2
        import numpy as np
        from insightface.app import FaceAnalysis

        app = FaceAnalysis(name="buffalo_l", providers=["CPUExecutionProvider"])
        app.prepare(ctx_id=-1, det_size=(640, 640))

        img = cv2.imread(str(file_path))
        if img is not None:
            faces = app.get(img)
            if faces:
                best = max(faces, key=lambda f: (f.bbox[2]-f.bbox[0]) * (f.bbox[3]-f.bbox[1]))
                emb = best.embedding.astype(np.float32)
                emb = emb / (np.linalg.norm(emb) + 1e-9)
                blob = emb.tobytes()

                # Avvalgisini o'chirib yangi embedding saqlaymiz
                from sqlalchemy import text
                db.execute(text("DELETE FROM face_embeddings WHERE student_id = :sid"), {"sid": student_id})
                db.execute(text("INSERT INTO face_embeddings(student_id, embedding_data, model_version) VALUES (:sid, :emb, :mv)"),
                    {"sid": student_id, "emb": blob, "mv": "ArcFace-buffalo_l"})
                db.commit()
                print(f"✅ Embedding yaratildi: student_id={student_id}")
            else:
                print(f"⚠️ Yuz topilmadi: {file_path}")
    except Exception as e:
        print(f"⚠️ Embedding xatosi: {e}")

    return {"ok": True, "photo_path": relative_path}

@router.put("/{student_id}", response_model=StudentResponse)
def update_student(student_id: int, student_data: StudentUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_school_admin)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student: raise HTTPException(status_code=404)
    for field, value in student_data.model_dump(exclude_none=True).items():
        setattr(student, field, value)
    db.commit()
    db.refresh(student)
    sync_json(db)
    student.school_name = student.school.name if student.school else None
    
    # Frontend ga notification yuboramiz
    try:
        import requests
        requests.post("http://localhost:8000/api/notify", json={
            "type": "embedding_ready",
            "message": f"✅ Yangi o'quvchi qo'shildi: {student.full_name}",
            "student_id": student.id,
            "student_name": student.full_name,
            "class_name": student.class_name
        }, timeout=3)
    except Exception:
        pass
    
    return student

@router.delete("/{student_id}")
def delete_student(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_school_admin)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student: raise HTTPException(status_code=404)
    
    # Rasmni o'chiramiz
    import os
    if student.photo_path:
        photo_full = f"/home/uzb/schoolguard/AI_school/photos/{student.photo_path.split('/')[-1]}"
        if os.path.exists(photo_full):
            os.remove(photo_full)
    
    # Avval bog'liq barcha yozuvlarni o'chiramiz
    from models.attendance import AttendanceLog
    db.query(AttendanceLog).filter(AttendanceLog.student_id == student_id).delete()
    
    # face_embeddings ni o'chiramiz
    from sqlalchemy import text
    db.execute(text("DELETE FROM face_embeddings WHERE student_id = :sid"), {"sid": student_id})
    
    # Keyin student ni o'chiramiz
    db.delete(student)
    db.commit()
    sync_json(db)
    return {"ok": True}
