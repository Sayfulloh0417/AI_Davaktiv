from fastapi import APIRouter
from core.config import settings
import requests
import sqlite3
import time
from datetime import date

router = APIRouter(prefix="/api/agent", tags=["Agent"])

MODELS_TO_TRY = [
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-3.1-flash-lite-preview",
    "gemini-2.0-flash",
]


def _discover_flash_model(api_key: str) -> str | None:
    try:
        r = requests.get(
            f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}",
            timeout=10,
        )
        for m in r.json().get("models", []):
            name = m.get("name", "").replace("models/", "")
            methods = m.get("supportedGenerationMethods", [])
            if "generateContent" in methods and "flash" in name:
                return name
    except Exception:
        pass
    return None


def get_db_context() -> str:
    try:
        conn = sqlite3.connect(str(settings.backend_db_path))
        cursor = conn.cursor()
        today = date.today().isoformat()

        # Jami faol xodimlar
        cursor.execute("SELECT COUNT(*) FROM employees WHERE is_active=1")
        total = cursor.fetchone()[0]

        # Bugun kelgan xodimlar (vaqtida va kechikkan)
        cursor.execute("""
            SELECT e.id, e.full_name, e.position, MIN(a.timestamp) as check_in,
                   COALESCE(NULLIF(e.expected_arrival_time, ''), '09:00') as exp_time,
                   MIN(a.status) as st
            FROM attendance_logs a
            JOIN employees e ON a.employee_id = e.id
            WHERE DATE(a.timestamp) = ? AND a.direction = 'IN'
              AND a.employee_id IS NOT NULL AND e.is_active = 1
            GROUP BY e.id
        """, (today,))
        arrived_rows = cursor.fetchall()
        came = len(arrived_rows)

        on_time_rows = []
        late_rows = []
        for r in arrived_rows:
            t_in = r[3][11:16]
            if r[5] == "LATE" or t_in > r[4]:
                late_rows.append((r[1], r[2], t_in))
            else:
                on_time_rows.append((r[1], r[2], t_in))

        on_time_str = "\n".join([f"  - {r[0]} ({r[1] or 'lavozim yo\'q'}, kirish: {r[2]})" for r in on_time_rows]) or "  Yo'q"
        late_str = "\n".join([f"  - {r[0]} ({r[1] or 'lavozim yo\'q'}, kirish: {r[2]})" for r in late_rows]) or "  Hech kim kechikmadi"

        # Bugun ketganlar
        cursor.execute("""
            SELECT COUNT(DISTINCT employee_id) FROM attendance_logs
            WHERE DATE(timestamp) = ? AND direction='OUT' AND employee_id IS NOT NULL
        """, (today,))
        left = cursor.fetchone()[0]

        # Kelmaganlar ro'yxati (employee_id IS NOT NULL sharti bilan)
        cursor.execute("""
            SELECT e.full_name, e.position FROM employees e
            WHERE e.is_active = 1
              AND e.id NOT IN (
                  SELECT DISTINCT employee_id FROM attendance_logs
                  WHERE DATE(timestamp) = ? AND direction = 'IN' AND employee_id IS NOT NULL
              )
        """, (today,))
        absent_rows = cursor.fetchall()
        absent_count = len(absent_rows)
        absent_str = "\n".join([f"  - {r[0]} ({r[1] or 'lavozim kiritilmagan'})" for r in absent_rows]) or "  Hammasi kelgan"

        # Noma'lum shaxslar soni
        cursor.execute("""
            SELECT COUNT(*) FROM attendance_logs
            WHERE DATE(timestamp) = ? AND (is_known = 0 OR employee_id IS NULL)
        """, (today,))
        unknown_count = cursor.fetchone()[0]

        percent = round(came / total * 100) if total > 0 else 0

        # Oxirgi 5 ta xodim hodisasi
        cursor.execute("""
            SELECT e.full_name, a.direction, a.timestamp
            FROM attendance_logs a
            JOIN employees e ON a.employee_id = e.id
            WHERE a.employee_id IS NOT NULL
            ORDER BY a.timestamp DESC LIMIT 5
        """)
        recent = cursor.fetchall()
        direction_uz = {"IN": "kirdi", "OUT": "chiqdi"}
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
Vaqtida kelganlar: {len(on_time_rows)}
Kechikkanlar: {len(late_rows)}
Kelmaganlar: {absent_count}
Bugun ketganlar: {left}
Noma'lum shaxslar: {unknown_count}

Vaqtida kelganlar ro'yxati:
{on_time_str}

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


FALLBACK_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
]


def _get_candidate_models() -> list[str]:
    try:
        r = requests.get(
            f"https://generativelanguage.googleapis.com/v1beta/models?key={settings.gemini_api_key}",
            timeout=10,
        )
        if r.status_code == 200 and "models" in r.json():
            live = [
                m["name"].replace("models/", "")
                for m in r.json()["models"]
                if "generateContent" in m.get("supportedGenerationMethods", [])
                and "flash" in m["name"]
                and "thinking" not in m["name"]
                and "image" not in m["name"]
                and "audio" not in m["name"]
            ]
            ordered = [m for m in FALLBACK_MODELS if m in live]
            for m in live:
                if m not in ordered:
                    ordered.append(m)
            if ordered:
                return ordered
    except Exception:
        pass
    return FALLBACK_MODELS


FALLBACK_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
]


def _get_candidate_models() -> list[str]:
    try:
        r = requests.get(
            f"https://generativelanguage.googleapis.com/v1beta/models?key={settings.gemini_api_key}",
            timeout=10,
        )
        if r.status_code == 200 and "models" in r.json():
            live = [
                m["name"].replace("models/", "")
                for m in r.json()["models"]
                if "generateContent" in m.get("supportedGenerationMethods", [])
                and "flash" in m["name"]
                and "thinking" not in m["name"]
                and "image" not in m["name"]
                and "audio" not in m["name"]
            ]
            ordered = [m for m in FALLBACK_MODELS if m in live]
            for m in live:
                if m not in ordered:
                    ordered.append(m)
            if ordered:
                return ordered
    except Exception:
        pass
    return FALLBACK_MODELS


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

    last_error = "Hozir tizim band. Biroz kutib qayta urinib ko'ring."
    for model in _get_candidate_models():
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        try:
            resp = requests.post(
                f"{url}?key={settings.gemini_api_key}",
                json=payload,
                timeout=20
            )
            data = resp.json()

            if resp.status_code in (404, 429, 503):
                last_error = data.get("error", {}).get("message", last_error)
                continue

            if "candidates" in data:
                answer = data["candidates"][0]["content"]["parts"][0]["text"]
                return {"reply": answer}

            last_error = data.get("error", {}).get("message", "Noma'lum xato")
        except Exception as e:
            last_error = f"Ulanish xatosi: {str(e)}"
            continue

    return {"reply": f"API xatosi: {last_error}"}
