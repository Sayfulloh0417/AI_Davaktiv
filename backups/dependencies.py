# dependencies.py — Har bir API endpointga "qo'riqchi" qo'yadi
# FastAPI da "Dependency Injection" deb ataladi —
# ya'ni har bir endpoint o'zi ishlamasdan avval shu funksiyani chaqiradi

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from core.database import get_db
from core.security import decode_token
from models.user import User, UserRole

# HTTP so'rovning "Authorization: Bearer <token>" qismini o'qiydi
security_scheme = HTTPBearer()

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security_scheme),
    db: Session = Depends(get_db)
) -> User:
    """
    Har bir himoyalangan endpointga kirishdan avval shu funksiya ishga tushadi.
    Token tekshiriladi → bazadan foydalanuvchi topiladi → qaytariladi.
    """
    # Xato bo'lganda qaytariladigan standart javob
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token yaroqsiz yoki muddati o'tgan. Qayta kiring.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    payload = decode_token(credentials.credentials)
    if payload is None:
        raise credentials_exception
    
    email: str = payload.get("sub")  # "sub" = subject = foydalanuvchi emaili
    if email is None:
        raise credentials_exception
    
    user = db.query(User).filter(User.email == email).first()
    if user is None or not user.is_active:
        raise credentials_exception
    
    return user

def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    """Faqat super-admin o'ta oladigan endpointlar uchun."""
    if current_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu amalni faqat super-admin bajarishi mumkin."
        )
    return current_user

def require_school_admin(current_user: User = Depends(get_current_user)) -> User:
    """Maktab admini yoki super-admin o'ta oladigan endpointlar uchun."""
    if current_user.role not in [UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu amalni bajarish uchun ruxsat yo'q."
        )
    return current_user