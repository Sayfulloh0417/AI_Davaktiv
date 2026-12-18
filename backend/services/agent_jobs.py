# agent_jobs.py — fon vazifalari: kunlik xulosa, ogohlantirishlar va Telegram orqali agent.
# Hammasi .env orqali yoqiladi (standart holatda o'chiq), shuning uchun yangilanish
# Telegram kanaliga o'z-o'zidan yangi xabarlar yubormaydi.
#
#   AGENT_DAILY_SUMMARY_TIME=18:30     har kuni shu vaqtda Telegramga xulosa (bo'sh = o'chiq)
#   AGENT_ALERTS=1                      kamera o'chishi, ko'p noma'lum shaxs haqida ogohlantirish
#   AGENT_UNKNOWN_ALERT_PER_HOUR=10     bir soatda shuncha noma'lum hodisa bo'lsa ogohlantirish
#   TELEGRAM_ALERT_CHAT_ID=             ogohlantirish va xulosalar uchun chat (bo'sh = kanal)
#   TELEGRAM_AGENT=1                    Telegram bot orqali agentga savol berish
#   TELEGRAM_AGENT_CHAT_IDS=123,456     botga savol bera oladigan chat/foydalanuvchi ID'lari
import asyncio
import logging
import os
from datetime import date, datetime, timedelta

import httpx

from core.config import settings

logger = logging.getLogger(__name__)
_tasks = []


def _env(name, default=""):
    return (os.getenv(name) or default).strip()


def _alert_chat():
    return _env("TELEGRAM_ALERT_CHAT_ID") or settings.telegram_channel_id


async def _send(text, kind):
    from services import telegram
    await asyncio.to_thread(telegram.send, text, kind, None, _alert_chat())


# ── Kunlik xulosa ────────────────────────────────────────────────────────────
def build_daily_summary(d: date) -> str:
    from core.database import SessionLocal
    from services import agent_tools, attendance_stats as st
    db = SessionLocal()
    try:
        ctx = agent_tools.ToolContext(db=db)
        day = agent_tools.get_day_attendance(ctx, {"date": d.isoformat()})
        streaks = st.late_streaks(db, d, 3)
    finally:
        db.close()
    pct = round(day["arrived"] / day["total_active_employees"] * 100) if day["total_active_employees"] else 0
    lines = [
        f"📊 <b>Kunlik xulosa — {d:%d.%m.%Y}</b>",
        f"👥 Jami: {day['total_active_employees']} | Keldi: {day['arrived']} ({pct}%)",
        f"✅ Vaqtida: {day['on_time_count']} | ⚠️ Kechikdi: {day['late_count']} | ❌ Kelmadi: {day['absent_count']}",
        f"🚫 Noma'lum shaxs hodisalari: {day['unknown_person_events']}",
    ]
    if day["late"]:
        lines.append("\n<b>Kechikkanlar:</b>")
        lines += [f"• {x['full_name']} — {x['arrived']} (+{x['minutes_late']} daq)" for x in day["late"][:20]]
    if day["absent"]:
        lines.append("\n<b>Kelmaganlar:</b>")
        lines += [f"• {x['full_name']}" for x in day["absent"][:20]]
        if len(day["absent"]) > 20:
            lines.append(f"… va yana {len(day['absent']) - 20} kishi")
    if streaks:
        lines.append("\n🔔 <b>Ketma-ket 3+ kun kechikkanlar:</b>")
        lines += [f"• {s['full_name']} — {s['days']} kun" for s in streaks]
    return "\n".join(lines)


async def _daily_summary_loop():
    at = _env("AGENT_DAILY_SUMMARY_TIME")
    last_sent = None
    while True:
        now = datetime.now()
        if now.strftime("%H:%M") >= at and last_sent != now.date() and now.weekday() < 6:
            last_sent = now.date()
            try:
                text = await asyncio.to_thread(build_daily_summary, now.date())
                await _send(text, "summary")
            except Exception as e:
                logger.error(f"Kunlik xulosa xatosi: {type(e).__name__}: {e}")
        elif last_sent is None and now.strftime("%H:%M") >= at:
            last_sent = now.date()      # server kech yoqilgan bo'lsa, bugungisini qayta yubormaymiz
        await asyncio.sleep(30)


# ── Ogohlantirishlar ─────────────────────────────────────────────────────────
def _unknown_last_hour() -> int:
    from core.database import SessionLocal
    from models.attendance import AttendanceLog
    db = SessionLocal()
    try:
        return (db.query(AttendanceLog)
                .filter(AttendanceLog.employee_id.is_(None),
                        AttendanceLog.timestamp >= datetime.now() - timedelta(hours=1)).count())
    finally:
        db.close()


async def _alerts_loop():
    from api import camera
    limit = int(_env("AGENT_UNKNOWN_ALERT_PER_HOUR", "10") or 10)
    no_video = {cid: 0 for cid in camera.CAMS}
    alerted = set()
    last_unknown_alert = datetime.min
    await asyncio.sleep(120)            # ishga tushishda kameralarga ulanish vaqti
    while True:
        try:
            if camera._is_running:
                for cid, cam in camera.CAMS.items():
                    no_video[cid] = 0 if cam.frame is not None else no_video[cid] + 1
                    if no_video[cid] >= 3 and cid not in alerted:
                        alerted.add(cid)
                        await _send(f"📷❌ <b>Kamera ishlamayapti:</b> {cam.label}\n3 daqiqadan beri video kelmayapti.", "alert")
                    elif no_video[cid] == 0 and cid in alerted:
                        alerted.discard(cid)
                        await _send(f"📷✅ Kamera qayta ishladi: {cam.label}", "alert")
            n = await asyncio.to_thread(_unknown_last_hour)
            if n >= limit and datetime.now() - last_unknown_alert > timedelta(hours=1):
                last_unknown_alert = datetime.now()
                await _send(f"🚫 <b>Diqqat:</b> oxirgi 1 soatda {n} marta noma'lum shaxs qayd etildi.", "alert")
        except Exception as e:
            logger.error(f"Ogohlantirish xatosi: {type(e).__name__}: {e}")
        await asyncio.sleep(60)


# ── Telegram orqali agent (faqat ruxsat berilgan chatlar, faqat o'qish) ─────
async def _answer_telegram(chat_id: str, text: str) -> str:
    from core.database import SessionLocal
    from api.agent import active_conversation, history_for_model, save_message
    from models.agent import AgentConversation
    from services import agent_tools, gemini
    db = SessionLocal()
    try:
        if text.strip().lower() in ("/new", "/start", "/yangi"):
            (db.query(AgentConversation)
             .filter(AgentConversation.tg_chat_id == chat_id, AgentConversation.is_active == True)
             .update({"is_active": False}, synchronize_session=False))
            db.commit()
            return "🆕 Yangi suhbat boshlandi. Davomat bo'yicha savolingizni yozing."
        conv = active_conversation(db, tg_chat_id=chat_id)
        history = history_for_model(db, conv)
        save_message(db, conv, "user", text)
        ctx = agent_tools.ToolContext(db=db, conversation_id=conv.id, can_write=False)
        try:
            reply = await gemini.run_agent(history, text, ctx, lang="uz", channel="telegram")
        except gemini.AgentUnavailable as e:
            reply = str(e)
        save_message(db, conv, "assistant", reply, {"files": ctx.files} if ctx.files else None)
        if ctx.files:
            reply += "\n\n📎 Hisobot fayli panelda, AI yordamchi oynasida."
        return reply
    finally:
        db.close()


async def _telegram_agent_loop():
    from services import telegram
    allowed = {x.strip() for x in _env("TELEGRAM_AGENT_CHAT_IDS").split(",") if x.strip()}
    if not allowed:
        logger.warning("TELEGRAM_AGENT yoqilgan, lekin TELEGRAM_AGENT_CHAT_IDS bo'sh: bot ishga tushmadi")
        return
    url = f"https://api.telegram.org/bot{settings.telegram_bot_token}"
    offset = None
    async with httpx.AsyncClient(timeout=40) as client:
        while True:
            try:
                params = {"timeout": 30, "allowed_updates": '["message"]'}
                if offset:
                    params["offset"] = offset
                r = await client.get(f"{url}/getUpdates", params=params)
                for upd in r.json().get("result", []):
                    offset = upd["update_id"] + 1
                    msg = upd.get("message") or {}
                    chat_id = str((msg.get("chat") or {}).get("id", ""))
                    from_id = str((msg.get("from") or {}).get("id", ""))
                    text = (msg.get("text") or "").strip()
                    if not text or (chat_id not in allowed and from_id not in allowed):
                        continue
                    reply = await _answer_telegram(chat_id, text)
                    for i in range(0, len(reply), 4000):
                        await asyncio.to_thread(telegram.send, reply[i:i + 4000], "agent", None, chat_id)
            except Exception as e:
                logger.error(f"Telegram agent xatosi: {type(e).__name__}")
                await asyncio.sleep(5)


def start():
    if _env("AGENT_DAILY_SUMMARY_TIME"):
        _tasks.append(asyncio.create_task(_daily_summary_loop()))
    if _env("AGENT_ALERTS") == "1":
        _tasks.append(asyncio.create_task(_alerts_loop()))
    if _env("TELEGRAM_AGENT") == "1" and settings.telegram_bot_token:
        _tasks.append(asyncio.create_task(_telegram_agent_loop()))
