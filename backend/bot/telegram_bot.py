# telegram_bot.py — Ota-onalarga xabar yuboruvchi bot moduli
# Bu modul to'g'ridan-to'g'ri Telegram API ga ulanib, xabar yuboradi
# Attendance API yozuv saqlaganda shu modulni chaqiradi

import asyncio
from telegram import Bot
from telegram.error import TelegramError
from core.config import settings

# Bot obyektini bir marta yaratamiz — har safar yangidan yaratish sekin
_bot = None

def get_bot() -> Bot:
    """
    Bot obyektini qaytaradi. Singleton pattern — faqat bitta nusxa bo'ladi.
    Bu xuddi telefon kabi: har gal yangi telefon sotib olmasdan,
    bir xil telefondan qo'ng'iroq qilaversiz.
    """
    global _bot
    if _bot is None:
        _bot = Bot(token=settings.telegram_bot_token)
    return _bot


async def send_message_async(chat_id: str, text: str) -> bool:
    """
    Telegram ga xabar yuboradi (asinxron versiya).
    True — muvaffaqiyatli, False — xato bo'ldi.
    """
    try:
        bot = get_bot()
        await bot.send_message(
            chat_id=chat_id,
            text=text,
            parse_mode="HTML"  # <b>qalin</b> va <i>kursiv</i> ishlatish mumkin
        )
        return True
    except TelegramError as e:
        # Xato bo'lsa dastur to'xtamasligi kerak — faqat log yozamiz
        print(f"Telegram xato [{chat_id}]: {e}")
        return False


def send_message(chat_id: str, text: str) -> bool:
    """
    Oddiy (sinxron) funksiya — FastAPI endpointlaridan chaqirish uchun.
    asyncio.run() yordamida asinxron funksiyani sinxron qilib ishlatamiz.
    """
    try:
        return asyncio.run(send_message_async(chat_id, text))
    except RuntimeError:
        # Agar allaqachon event loop ishlayotgan bo'lsa (ba'zi muhitlarda)
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        return loop.run_until_complete(send_message_async(chat_id, text))


# ── Xabar shablonlari ────────────────────────────────────────────────────────
# Har bir holat uchun alohida shablon — o'zbek tilida, tushunarli va qisqa

def make_entry_message(student_name: str, school_name: str, time_str: str, status: str) -> str:
    """O'quvchi maktabga kelganda ota-onaga yuboriladi."""
    status_emoji = "✅" if status == "on_time" else "⚠️"
    status_text = "O'z vaqtida" if status == "on_time" else "Kech keldi"

    return (
        f"🏫 <b>SchoolGuard</b>\n\n"
        f"{status_emoji} Farzandingiz maktabga keldi\n\n"
        f"👤 <b>Ism:</b> {student_name}\n"
        f"🏫 <b>Maktab:</b> {school_name}\n"
        f"🕐 <b>Vaqt:</b> {time_str}\n"
        f"📊 <b>Holat:</b> {status_text}"
    )


def make_exit_message(student_name: str, school_name: str, time_str: str, status: str) -> str:
    """O'quvchi maktabdan chiqqanda ota-onaga yuboriladi."""
    status_emoji = "✅" if status == "on_time" else "⚠️"
    status_text = "O'z vaqtida" if status == "on_time" else "Erta chiqdi"

    return (
        f"🏫 <b>SchoolGuard</b>\n\n"
        f"{status_emoji} Farzandingiz maktabdan chiqdi\n\n"
        f"👤 <b>Ism:</b> {student_name}\n"
        f"🏫 <b>Maktab:</b> {school_name}\n"
        f"🕐 <b>Vaqt:</b> {time_str}\n"
        f"📊 <b>Holat:</b> {status_text}"
    )


def make_absent_message(student_name: str, school_name: str, expected_time: str) -> str:
    """O'quvchi belgilangan vaqtda kelmasa yuboriladi."""
    return (
        f"🏫 <b>SchoolGuard</b>\n\n"
        f"❌ Farzandingiz maktabga kelmadi\n\n"
        f"👤 <b>Ism:</b> {student_name}\n"
        f"🏫 <b>Maktab:</b> {school_name}\n"
        f"⏰ <b>Kelishi kerak edi:</b> {expected_time}\n\n"
        f"📞 Iltimos, farzandingiz bilan bog'laning."
    )

async def send_attendance_notification(student, attendance_type, confidence: float):
    """
    O'quvchi tanilganda Telegram xabari yuboradi.
    
    student — SQLAlchemy modeli (full_name, telegram_chat_id, class_name)
    attendance_type — ENTRY (keldi) yoki EXIT (ketdi)
    confidence — tanish ishonchliligi (0.45 - 1.0 oralig'ida)
    """
    import os
    from telegram import Bot
    from models.attendance import DirectionType
    from datetime import datetime

    token = os.getenv("TELEGRAM_BOT_TOKEN")
    if not token:
        return

    # O'quvchining ota-onasi bot bilan bog'liq bo'lmasa, yubormaymiz
    if not student.telegram_chat_id:
        return

    bot = Bot(token=token)

    # Keldi yoki ketdi belgisi
    if attendance_type == DirectionType.ENTRY:
        emoji = "✅"
        action = "maktabga KELDI"
    else:
        emoji = "🏠"
        action = "maktabdan KETDI"

    now = datetime.now().strftime("%H:%M")
    conf_percent = round(confidence * 100, 1)

    message = (
        f"{emoji} <b>{student.full_name}</b> {action}\n"
        f"🕐 Vaqt: {now}\n"
        f"📚 Sinf: {student.class_name}\n"
        f"🎯 Aniqlik: {conf_percent}%"
    )

    try:
        await bot.send_message(
            chat_id=student.telegram_chat_id,
            text=message,
            parse_mode="HTML"
        )
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"Telegram xatosi: {e}")

# ── /start handler — ota-ona botga birinchi marta yozganda ──────────────────
async def start_handler(update, context):
    print(f"📩 /start xabari keldi: {update.effective_chat.username}")
    """
    Ota-ona /start bosganda:
    1. chat_id ni olamiz
    2. username bo'yicha student topamiz
    3. student.telegram_chat_id ga saqlaymiz
    """
    from core.database import SessionLocal
    from models.student import Student

    chat_id = str(update.effective_chat.id)
    username = update.effective_chat.username  # @ belgisisiz

    db = SessionLocal()
    try:
        # username bo'yicha student topamiz
        student = db.query(Student).filter(
            Student.parent_telegram_username == username
        ).first()

        if student:
            student.telegram_chat_id = chat_id
            db.commit()
            await update.message.reply_text(
                f"✅ Salom, {student.parent_name or username}!\n\n"
                f"Siz {student.full_name} ning ota-onasi sifatida ro'yxatdan o'tdingiz.\n"
                f"Endi farzandingiz maktabga kirsa yoki chiqsa, sizga xabar yuboriladi! 🏫"
            )
        else:
            await update.message.reply_text(
                f"⚠️ Sizning Telegram username (@{username}) tizimda topilmadi.\n\n"
                f"Iltimos, maktab administratoriga murojaat qiling."
            )
    finally:
        db.close()


def run_bot():
    """Botni ishga tushiradi — polling rejimida."""
    from telegram.ext import Application, CommandHandler
    from core.config import settings

    token = settings.telegram_bot_token
    if not token:
        print("❌ TELEGRAM_BOT_TOKEN topilmadi")
        return

    app = Application.builder().token(token).build()
    app.add_handler(CommandHandler("start", start_handler))

    print("✅ Telegram bot ishga tushdi...")
    app.run_polling()

