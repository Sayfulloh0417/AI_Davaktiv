from fastapi import APIRouter
from core.config import settings
import requests
import sqlite3
import time
from datetime import date

router = APIRouter(prefix="/api/agent", tags=["Agent"])

GEMINI_MODEL = "gemini-3.1-flash-lite"
GEMINI_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"


def get_db_context() -> str:
    try:
        conn = sqlite3.connect(str(settings.backend_db_path))
        cursor = conn.cursor()
        today = date.today().isoformat()

        # Jami faol xodimlar
        cursor.execute("SELECT COUNT(*) FROM employees WHERE is_active=1")
        total = cursor.fetchone()[0]

        # Bugun kelganlar
        cursor.execute("""
            SELECT COUNT(DISTINCT employee_id) FROM attendance_logs
            WHERE DATE(timestamp) = ? AND direction='entry'
        """, (today,))
        came = cursor.fetchone()[0]

        # Bugun ketganlar
        cursor.execute("""
            SELECT COUNT(DISTINCT employee_id) FROM attendance_logs
            WHERE DATE(timestamp) = ? AND direction='exit'
        """, (today,))
        left = cursor.fetchone()[0]

        # F5: Kechikkan xodimlar (09:00 dan keyin kirganlar)
        cursor.execute("""
            SELECT e.full_name, MIN(a.timestamp) as check_in
            FROM attendance_logs a
            JOIN employees e ON a.employee_id = e.id
            WHERE DATE(a.timestamp) = ? AND a.direction = 'entry'
            GROUP BY a.employee_id
            HAVING TIME(MIN(a.timestamp)) > '09:00:00'
        """, (today,))
        late_rows = cursor.fetchall()
        late_count = len(late_rows)
        if late_rows:
            late_str = "\n".join([f"  - {r[0]} (kirish: {r[1][11:16]})" for r in late_rows])
        else:
            late_str = "  Hech kim kechhikmadi"

        # Kelmaganlar ro'yxati
        cursor.execute("""
            SELECT e.full_name, e.position FROM employees e
            WHERE e.is_active = 1
              AND e.id NOT IN (
                  SELECT DISTINCT employee_id FROM attendance_logs
                  WHERE DATE(timestamp) = ? AND direction = 'entry'
              )
        """, (today,))
        absent_rows = cursor.fetchall()
        if absent_rows:
            absent_str = "\n".join([f"  - {r[0]} ({r[1] or 'lavozim kiritilmagan'})" for r in absent_rows])
        else:
            absent_str = "  Hammasi kelgan"

        # Ishtirok foizi
        percent = round(came / total * 100) if total > 0 else 0

        # Oxirgi 5 ta hodisa
        cursor.execute("""
            SELECT e.full_name, a.direction, a.timestamp
            FROM attendance_logs a
            JOIN employees e ON a.employee_id = e.id
            ORDER BY a.timestamp DESC LIMIT 5
        """)
        recent = cursor.fetchall()
        direction_uz = {"entry": "kirdi", "exit": "chiqdi"}
        recent_str = "\n".join([
            f"  - {r[0]} {r[2][11:16]}da {direction_uz.get(r[1], r[1])}"
            for r in recent
        ]) or "  Ma'lumot yo'q"

        # Barcha xodimlar ro'yxati
        cursor.execute("SELECT full_name, position FROM employees WHERE is_active=1")
        emps = cursor.fetchall()
        emp_str = "\n".join([
            f"  - {e[0]} ({e[1] or 'lavozim kiritilmagan'})" for e in emps
        ]) or "  Xodim yo'q"

        conn.close()

        return f"""Bugun: {today}
Jami faol xodimlar: {total}
Bugun kelganlar: {came} ({percent}%)
Bugun ketganlar: {left}
Kechikkanlar: {late_count}

Kechikkanlar ro'yxati:
{late_str}

Kelmaganlar ro'yxati:
{absent_str}

So'nggi hodisalar:
{recent_str}

Xodimlar ro'yxati:
{emp_str}"""

    except Exception as e:
        return f"DB xatosi: {e}"


@router.post("/chat")
async def chat(body: dict):
    message = body.get("message", "").strip()
    if not message:
        return {"reply": "Savol yozmadingiz."}

    context = get_db_context()

    payload = {
        "system_instruction": {
            "parts": [{
                "text": (
                    "Sen DavAktiv tashkilotining aqlli yordamchi agentisan.\n"
                    "Vazifang: xodimlar davomati va tashkilot haqida savollarga javob berish.\n"
                    "Qoidalar:\n"
                    "- Har doim o'zbek tilida, qisqa va aniq javob ber\n"
                    "- Faqat berilgan ma'lumotlar asosida javob ber\n"
                    "- Noma'lum ma'lumot so'ralsa: \"Ma'lumot mavjud emas\" de\n"
                    "- Kerak bo'lsa emoji ishlatishingiz mumkin (✅ ❌ ⚠️ 📊)"
                )
            }]
        },
        "contents": [{
            "role": "user",
            "parts": [{
                "text": f"Tizim ma'lumotlari:\n{context}\n\nSavol: {message}"
            }]
        }],
        "generationConfig": {
            "temperature": 0.3,
            "maxOutputTokens": 512
        }
    }

    for attempt in range(3):
        try:
            resp = requests.post(
                f"{GEMINI_URL}?key={settings.gemini_api_key}",
                json=payload,
                timeout=30
            )
            data = resp.json()

            if resp.status_code == 503:
                if attempt < 2:
                    time.sleep(2)
                    continue
                return {"reply": "Hozir tizim band. Biroz kutib qayta urinib ko'ring."}

            if "candidates" in data:
                answer = data["candidates"][0]["content"]["parts"][0]["text"]
                return {"reply": answer}
            else:
                error_msg = data.get("error", {}).get("message", "Noma'lum xato")
                return {"reply": f"API xatosi: {error_msg}"}

        except Exception as e:
            if attempt < 2:
                time.sleep(2)
                continue
            return {"reply": f"Ulanish xatosi: {str(e)}"}

    return {"reply": "Hozir tizim band. Biroz kutib qayta urinib ko'ring."}