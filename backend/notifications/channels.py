"""Konkret strategiyalar: Telegram, Webhook, Konsol, Xotira (test)."""
from typing import Callable, List, Optional

from notifications.base import AttendanceEvent, NotificationChannel

HttpPost = Callable[..., object]


def _default_post(*args, **kwargs):
    import requests                       # tashqi kutubxona faqat kerak bo'lganda
    return requests.post(*args, **kwargs)


class TelegramChannel(NotificationChannel):
    name = "telegram"

    def __init__(self, token: str, chat_id: str, http_post: Optional[HttpPost] = None):
        if not token or not chat_id:
            raise ValueError("Telegram uchun token va chat_id kerak")
        self.token, self.chat_id = token, chat_id
        self.http_post = http_post or _default_post     # Dependency Injection

    def send(self, event: AttendanceEvent) -> None:
        self.http_post(f"https://api.telegram.org/bot{self.token}/sendMessage",
                       json={"chat_id": self.chat_id, "text": event.text()}, timeout=10)


class WebhookChannel(NotificationChannel):
    name = "webhook"

    def __init__(self, url: str, http_post: Optional[HttpPost] = None):
        self.url = url
        self.http_post = http_post or _default_post

    def send(self, event: AttendanceEvent) -> None:
        self.http_post(self.url, json={"name": event.full_name, "direction": event.direction,
                                       "status": event.status, "confidence": event.confidence,
                                       "time": event.timestamp.isoformat()}, timeout=10)


class ConsoleChannel(NotificationChannel):
    name = "console"

    def send(self, event: AttendanceEvent) -> None:
        print("[NOTIFY]", event.text().replace("\n", " | "))


class MemoryChannel(NotificationChannel):
    """Test uchun: yuborilgan hodisalarni saqlaydi."""
    name = "memory"

    def __init__(self):
        self.sent: List[AttendanceEvent] = []

    def send(self, event: AttendanceEvent) -> None:
        self.sent.append(event)
