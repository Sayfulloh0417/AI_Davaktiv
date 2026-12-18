# gemini.py — Gemini bilan asinxron muloqot va function calling sikli.
# API kaliti URL'da emas, "x-goog-api-key" sarlavhasida yuboriladi, shuning uchun
# xato matnlarida yoki jurnallarda ko'rinib qolmaydi. So'rovlar httpx.AsyncClient bilan
# yuboriladi: javob kutilayotganda server (kameralar, panel) qotib qolmaydi.
import asyncio
import json
import logging
import time
from datetime import datetime
from typing import List, Optional

import httpx

from core.config import settings
from services import agent_tools

logger = logging.getLogger(__name__)
BASE = "https://generativelanguage.googleapis.com/v1beta"
# Tezlik tartibida: "lite" modellar va past "thinking" darajasi javobni bir necha barobar tezlashtiradi
FALLBACK_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-2.5-flash-lite",
    "gemini-flash-latest",
    "gemini-2.0-flash",
]
_cooldown = {}          # model -> qachongacha ishlatilmaydi (kvota tugagan / mavjud emas)
_preferred = {"model": None}   # oxirgi marta ishlagan model birinchi sinaladi
_no_thinking_cfg = set()       # thinkingConfig qabul qilmaydigan modellar


def _thinking_cfg(model: str):
    """Agent uchun chuqur fikrlash shart emas: eng past darajani so'raymiz."""
    if model in _no_thinking_cfg or "2.0" in model:
        return None
    if "2.5" in model:
        return {"thinkingBudget": 0}
    return {"thinkingLevel": "low"}
MAX_STEPS = 8
_models_cache = {"at": 0.0, "list": None}
_client: Optional[httpx.AsyncClient] = None

LANG_NAME = {"uz": "o'zbek (lotin)", "ru": "rus", "en": "ingliz"}
WEEKDAYS_UZ = ["dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba", "yakshanba"]


class AgentUnavailable(Exception):
    pass


class AgentStopped(Exception):
    """Foydalanuvchi "to'xtatish" tugmasini bosdi."""


def _http() -> httpx.AsyncClient:
    global _client
    if _client is None:
        _client = httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=8.0),
                                    headers={"x-goog-api-key": settings.gemini_api_key})
    return _client


async def _models() -> List[str]:
    if _models_cache["list"] and time.time() - _models_cache["at"] < 3600:
        return _models_cache["list"]
    try:
        r = await _http().get(f"{BASE}/models", params={"pageSize": 200})
        if r.status_code == 200:
            live = [m["name"].replace("models/", "") for m in r.json().get("models", [])
                    if "generateContent" in m.get("supportedGenerationMethods", [])
                    and "flash" in m["name"]
                    and not any(x in m["name"] for x in ("thinking", "image", "audio", "tts", "live"))]
            ordered = [m for m in FALLBACK_MODELS if m in live] + [m for m in live if m not in FALLBACK_MODELS]
            if ordered:
                _models_cache.update(at=time.time(), list=ordered)
                return ordered
    except Exception as e:
        logger.warning(f"Gemini modellar ro'yxati olinmadi: {type(e).__name__}")
    return FALLBACK_MODELS


def system_prompt(lang: str, can_write: bool, channel: str = "panel") -> str:
    now = datetime.now()
    rules = [
        "Sen DavAktiv tashkilotining AI agentisan. Yuzni tanish orqali xodimlar davomatini yurituvchi tizimni boshqarishda yordam berasan.",
        f"Hozir: {now:%Y-%m-%d %H:%M}, {WEEKDAYS_UZ[now.weekday()]}. 'Bugun', 'kecha', 'shu hafta', 'o'tgan oy' kabi iboralarni shu sanadan hisobla.",
        f"Javob tili: {LANG_NAME.get(lang, LANG_NAME['uz'])}. Agar foydalanuvchi boshqa tilda yozsa, o'sha tilda javob ber.",
        "Raqam va ro'yxatlarni faqat asboblardan olingan ma'lumotdan ol, o'zingdan to'qima. Ma'lumot bo'lmasa, ochiq ayt.",
        "Javoblar qisqa va tushunarli bo'lsin. Ro'yxatlar uchun '•' belgisidan foydalan, kerak bo'lsa emoji (✅ ⚠️ ❌ 📊). Formatlashdan faqat **qalin** ishlat: bitta yulduzcha (*), sarlavha (#) va jadval ishlatma.",
        "Kechikish kunning birinchi kirishi bo'yicha hisoblanadi; tushlikdan qaytish kechikish emas.",
        "Hisobot yoki fayl so'ralsa create_attendance_report asbobini chaqir.",
        "Telegramdagi oxirgi xabar so'ralsa get_telegram_messages ni chaqirib, xabar matnini to'liq va o'zgartirmasdan ko'rsat.",
        "Sen fayl tizimiga, kodga yoki serverga kira olmaysan: faqat berilgan asboblar bilan ishlaysan.",
    ]
    if can_write:
        rules += [
            "Xodim qo'shish, o'zgartirish yoki o'chirish so'ralsa: avval yetishmayotgan ma'lumotni so'ra.",
            "Yangi xodim uchun kerak: F.I.Sh. va lavozim (majburiy), telefon, xodim raqami, kelish va ketish vaqti (aytilmasa 09:00 va 18:00 ekanini ayt) va YUZ RASMI (majburiy, rasmsiz kamera xodimni taniy olmaydi). Hammasini bir xabarda so'ra.",
            "Yuz rasmini chatga yozib bo'lmaydi: uni add_employee chaqirilgandan keyin chiqadigan tasdiqlash kartasidagi 'Rasm tanlash' tugmasi orqali kompyuterdan yuklashini ayt. Rasm tanlanmaguncha 'Tasdiqlash' tugmasi ishlamaydi.",
            "Ma'lumot yetarli bo'lgach tegishli asbobni chaqir. Asbob amalni darhol bajarmaydi: oynada 'Tasdiqlash' tugmasi chiqadi. Foydalanuvchiga tugmani bosishini ayt, 'bajarildi' dema.",
            "O'chirishda ism bir nechta xodimga mos kelsa, qaysi biri ekanini so'ra.",
        ]
    else:
        why = "Telegram orqali" if channel == "telegram" else "Sizning rolingiz bilan"
        rules.append(f"{why} xodim qo'shish/o'zgartirish/o'chirish mumkin emas: buni panelga admin sifatida kirib qilish kerakligini ayt.")
    return "\n".join(f"- {r}" if i else r for i, r in enumerate(rules))


async def run_agent(history: List[dict], message: str, ctx: agent_tools.ToolContext,
                    lang: str = "uz", channel: str = "panel", should_stop=None) -> str:
    """history: [{"role": "user"|"assistant", "text": ...}] (eskidan yangiga)."""
    if not settings.gemini_api_key:
        raise AgentUnavailable("Gemini API kaliti sozlanmagan (.env: GEMINI_API_KEY)")

    contents = []
    for h in history:
        if h.get("text"):
            contents.append({"role": "model" if h["role"] == "assistant" else "user", "parts": [{"text": h["text"]}]})
    contents.append({"role": "user", "parts": [{"text": message}]})
    base_payload = {
        "system_instruction": {"parts": [{"text": system_prompt(lang, ctx.can_write, channel)}]},
        "tools": [{"functionDeclarations": agent_tools.declarations(ctx.can_write)}],
        "generationConfig": {"temperature": 0.2, "maxOutputTokens": 2048},
    }

    now = time.time()
    models = [m for m in await _models() if _cooldown.get(m, 0) < now] or await _models()
    if _preferred["model"] in models:
        models.remove(_preferred["model"])
        models.insert(0, _preferred["model"])
    model_idx = 0
    started = time.time()
    def check_stop():
        if should_stop and should_stop():
            raise AgentStopped()

    for _step in range(MAX_STEPS):
        check_stop()
        data = None
        while model_idx < len(models):
            model = models[model_idx]
            payload = {**base_payload, "contents": contents}
            tc = _thinking_cfg(model)
            if tc:
                payload["generationConfig"] = {**base_payload["generationConfig"], "thinkingConfig": tc}
            t0 = time.time()
            try:
                r = await _http().post(f"{BASE}/models/{model}:generateContent", json=payload)
            except httpx.HTTPError as e:
                logger.warning(f"Gemini ulanish xatosi ({model}): {type(e).__name__}")
                _cooldown[model] = time.time() + 60
                model_idx += 1
                continue
            logger.info(f"Gemini {model}: HTTP {r.status_code}, {time.time() - t0:.1f}s")
            check_stop()
            if r.status_code == 400 and tc and "think" in r.text.lower():
                _no_thinking_cfg.add(model)       # shu model bilan sozlamasiz qayta urinamiz
                continue
            if r.status_code in (404, 429, 500, 503):
                _cooldown[model] = time.time() + (3600 if r.status_code == 404 else 60)
                model_idx += 1
                continue
            _preferred["model"] = model
            data = r.json()
            if r.status_code != 200:
                logger.error(f"Gemini xatosi {r.status_code}: {str(data.get('error', {}).get('message', ''))[:200]}")
                raise AgentUnavailable("AI xizmati so'rovni qabul qilmadi. Birozdan keyin qayta urinib ko'ring.")
            break
        if data is None:
            raise AgentUnavailable("AI xizmati hozir band. Biroz kutib qayta urinib ko'ring.")

        cand = (data.get("candidates") or [{}])[0]
        content = cand.get("content") or {}
        parts = content.get("parts") or []
        calls = [p["functionCall"] for p in parts if "functionCall" in p]
        if not calls:
            text = "".join(p.get("text", "") for p in parts if not p.get("thought")).strip()
            if text:
                logger.info(f"Agent javobi: {_step + 1} qadam, {time.time() - started:.1f}s, {models[model_idx]}")
                return text
            if cand.get("finishReason") == "SAFETY":
                return "Bu savolga javob bera olmayman."
            return "Javob olinmadi, savolni boshqacha yozib ko'ring."

        # Model javobini o'zgarishsiz qaytaramiz (thoughtSignature saqlanishi shart)
        contents.append({"role": "model", "parts": parts})
        responses = []
        for c in calls:
            result = await asyncio.to_thread(agent_tools.run_tool, ctx, c.get("name", ""), c.get("args") or {})
            fr = {"name": c.get("name", ""), "response": {"result": json.loads(json.dumps(result, default=str))}}
            if c.get("id"):
                fr["id"] = c["id"]
            responses.append({"functionResponse": fr})
        contents.append({"role": "user", "parts": responses})

    return "So'rov juda ko'p qadam talab qildi. Savolni soddaroq qilib qayta yozing."
