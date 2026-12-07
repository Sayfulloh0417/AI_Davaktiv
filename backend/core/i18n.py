import os
from fastapi import Header

LANGS = ("uz", "ru", "en")

MSG = {
    "admin_only": {
        "uz": "Faqat admin jurnalni tozalay oladi",
        "ru": "Только администратор может очистить журнал",
        "en": "Only an admin can clear the log",
    },
    "unknown": {"uz": "Noma'lum", "ru": "Неизвестный", "en": "Unknown"},
    "unknown_person": {"uz": "Noma'lum shaxs", "ru": "Неизвестное лицо", "en": "Unknown person"},
    "tg_arrived": {"uz": "ishga KELDI", "ru": "ПРИШЁЛ на работу", "en": "ARRIVED at work"},
    "tg_left": {"uz": "ishdan KETDI", "ru": "УШЁЛ с работы", "en": "LEFT work"},
    "tg_arrived_unknown": {"uz": "tashkilotga KELDI", "ru": "ПРИШЁЛ в организацию", "en": "ARRIVED at the organization"},
    "tg_left_unknown": {"uz": "tashkilotdan KETDI", "ru": "УШЁЛ из организации", "en": "LEFT the organization"},
    "tg_short_arrived": {"uz": "KELDI", "ru": "ПРИШЁЛ", "en": "ARRIVED"},
    "tg_short_left": {"uz": "KETDI", "ru": "УШЁЛ", "en": "LEFT"},
    "tg_org": {"uz": "Tashkilot", "ru": "Организация", "en": "Organization"},
    "tg_position": {"uz": "Lavozim", "ru": "Должность", "en": "Position"},
    "tg_time": {"uz": "Vaqt", "ru": "Время", "en": "Time"},
    "tg_accuracy": {"uz": "Aniqlik", "ru": "Точность", "en": "Accuracy"},
}

def get_lang(accept_language: str = Header("uz")) -> str:
    l = (accept_language or "uz")[:2].lower()
    return l if l in LANGS else "uz"

def bot_lang() -> str:
    """Telegram xabarlari tili: .env dagi BOT_LANG (uz/ru/en), standart uz."""
    l = (os.getenv("BOT_LANG") or "uz")[:2].lower()
    return l if l in LANGS else "uz"

def tr(key: str, lang: str = "uz") -> str:
    m = MSG.get(key, {})
    return m.get(lang) or m.get("uz") or key

MSG["ai_faces"] = {"uz": "AI: {n} yuz", "ru": "ИИ: {n} лиц", "en": "AI: {n} faces"}
