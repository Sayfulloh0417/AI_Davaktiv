# telegram.py — Telegramga xabar yuborishning yagona joyi.
# Har bir yuborilgan xabar telegram_messages jadvaliga yoziladi, shunda agent
# "oxirgi marta qaysi xabar yuborildi?" savoliga aniq javob bera oladi.
import logging
from typing import Optional

import requests

from core.config import settings

logger = logging.getLogger(__name__)
API = "https://api.telegram.org/bot{token}/{method}"


def _log(chat_id, kind, text, has_photo, ok, error=None, tg_message_id=None):
    try:
        from core.database import SessionLocal
        from models.agent import TelegramMessageLog
        db = SessionLocal()
        try:
            db.add(TelegramMessageLog(
                chat_id=str(chat_id or ""), kind=kind, text=text or "", has_photo=has_photo,
                ok=ok, error=(error or "")[:300] or None, tg_message_id=tg_message_id,
            ))
            db.commit()
        finally:
            db.close()
    except Exception as e:
        logger.error(f"Telegram jurnaliga yozib bo'lmadi: {e}")


def send(text: str, kind: str = "attendance", photo: Optional[bytes] = None,
         chat_id: Optional[str] = None, photo_name: str = "photo.jpg",
         reply_markup: Optional[dict] = None) -> bool:
    """Sinxron yuborish (kamera oqimlari va fon vazifalari uchun). True = yuborildi."""
    token = settings.telegram_bot_token
    chat_id = chat_id or settings.telegram_channel_id
    if not token or not chat_id:
        return False
    try:
        if photo:
            data = {"chat_id": chat_id, "caption": text, "parse_mode": "HTML"}
            r = requests.post(API.format(token=token, method="sendPhoto"), data=data,
                              files={"photo": (photo_name, photo, "image/jpeg")}, timeout=15)
        else:
            body = {"chat_id": chat_id, "text": text, "parse_mode": "HTML"}
            if reply_markup:
                body["reply_markup"] = reply_markup
            r = requests.post(API.format(token=token, method="sendMessage"), json=body, timeout=10)
        data = r.json() if r.content else {}
        ok = bool(data.get("ok"))
        msg_id = (data.get("result") or {}).get("message_id") if ok else None
        _log(chat_id, kind, text, bool(photo), ok, None if ok else data.get("description"), msg_id)
        return ok
    except Exception as e:
        # Xato matnida token bo'lishi mumkin: faqat xato turini yozamiz
        _log(chat_id, kind, text, bool(photo), False, type(e).__name__)
        logger.error(f"Telegram xatosi: {type(e).__name__}")
        return False
