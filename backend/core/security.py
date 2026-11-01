# security.py — yangilangan versiya
# passlib o'rniga to'g'ridan-to'g'ri bcrypt ishlatamiz — ishonchliroq

import bcrypt
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from core.config import settings

ACCESS_TOKEN_EXPIRE_HOURS = 8

def hash_password(password: str) -> str:
    """Parolni bcrypt bilan shifrlaydi. Natija har doim string bo'ladi."""
    # bcrypt bytes talab qiladi, shuning uchun encode() qilamiz
    password_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password_bytes, salt)
    # Bazaga saqlash uchun string ga aylantiramiz
    return hashed.decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Kirish paytida parolni tekshiradi."""
    password_bytes = plain_password.encode('utf-8')
    hashed_bytes = hashed_password.encode('utf-8')
    return bcrypt.checkpw(password_bytes, hashed_bytes)

import secrets as _secrets
# Har ishga tushganda yangi kalit: eski tokenlar yaroqsiz bo'ladi, login so'raladi
_SIGNING_KEY = settings.secret_key + _secrets.token_hex(16)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """JWT token yaratadi."""
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, _SIGNING_KEY, algorithm="HS256")

def decode_token(token: str) -> Optional[dict]:
    """Tokenni ochib, ichidagi ma'lumotni qaytaradi."""
    try:
        payload = jwt.decode(token, _SIGNING_KEY, algorithms=["HS256"])
        return payload
    except JWTError:
        return None