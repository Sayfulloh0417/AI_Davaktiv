# auth.py — Tizimga kirish va foydalanuvchi boshqaruvi
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from core.database import get_db
from core.security import verify_password, create_access_token, hash_password
from core.config import settings
from core.dependencies import get_current_user
from models.user import User, UserRole

router = APIRouter(prefix="/api/auth", tags=["Autentifikatsiya"])


# ── Pydantic modellari ─────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    full_name: str

class CreateAdminRequest(BaseModel):
    # Bu model create_admin endpointi uchun — setup_super_admin dan TASHQARIDA
    full_name: str
    email: str
    password: str
    school_id: int
    role: str = "school_admin"  # school_admin yoki director


# ── Endpointlar ────────────────────────────────────────────────────────────

@router.post("/login", response_model=TokenResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """
    Email va parol qabul qiladi, JWT token qaytaradi.
    Bu token keyingi barcha so'rovlarda Authorization header da yuboriladi.
    """
    user = db.query(User).filter(User.email == request.email).first()

    # Ikki xatolikni bir xil xabar bilan qaytaramiz —
    # xakerlar "email yo'q" va "parol xato" ni farqlay olmasligi uchun
    if not user or not verify_password(request.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email yoki parol noto'g'ri."
        )

    if not user.is_active:
        raise HTTPException(status_code=400, detail="Akkaunt bloklangan.")

    token = create_access_token(data={"sub": user.email, "role": user.role})

    return TokenResponse(
        access_token=token,
        role=user.role,
        full_name=user.full_name
    )


@router.post("/setup-super-admin", include_in_schema=True)
def setup_super_admin(db: Session = Depends(get_db)):
    """
    Birinchi marta ishga tushirganda super-admin yaratadi.
    Agar allaqachon mavjud bo'lsa — xato qaytaradi.
    """
    existing = db.query(User).filter(User.role == UserRole.SUPER_ADMIN).first()
    if existing:
        raise HTTPException(status_code=400, detail="Super-admin allaqachon mavjud.")

    super_admin = User(
        full_name="Super Admin",
        email=settings.super_admin_email,
        hashed_password=hash_password(settings.super_admin_password),
        role=UserRole.SUPER_ADMIN,
        school_id=None
    )
    db.add(super_admin)
    db.commit()

    return {"message": f"Super-admin yaratildi: {settings.super_admin_email}"}
    # ↑ Bu funksiya shu yerda tugaydi — keyingi kod funksiya TASHQARISIDA


@router.post("/create-admin")
def create_admin(
    request: CreateAdminRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)  # Token tekshiruvi
):
    """
    Yangi maktab admini yoki direktori yaratadi.
    Faqat super_admin bu endpointni ishlatishi mumkin.
    """
    # Rol tekshiruvi — super_admin emas bo'lsa, 403 qaytaramiz
    if current_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Faqat super-admin yangi admin yarata oladi."
        )

    # Bu email allaqachon ro'yxatdan o'tganmi?
    existing = db.query(User).filter(User.email == request.email).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail="Bu email allaqachon ro'yxatdan o'tgan."
        )

    # Faqat ruxsat etilgan rollar qabul qilinadi
    allowed_roles = ["school_admin", "director"]
    if request.role not in allowed_roles:
        raise HTTPException(
            status_code=400,
            detail=f"Rol faqat {allowed_roles} dan biri bo'lishi mumkin."
        )

    new_admin = User(
        full_name=request.full_name,
        email=request.email,
        hashed_password=hash_password(request.password),
        role=UserRole(request.role),
        school_id=request.school_id,
        is_active=True
    )
    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)

    return {
        "message": f"Admin muvaffaqiyatli yaratildi: {request.email}",
        "id": new_admin.id,
        "role": str(new_admin.role),
        "school_id": new_admin.school_id
    }