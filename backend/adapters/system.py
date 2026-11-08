"""Tizim adapterlari: haqiqiy soat va bildirishnomalar."""
from datetime import datetime

from domain.entities import AttendanceRecord, Employee


class SystemClock:
    def now(self) -> datetime:
        return datetime.now()


class ConsoleNotifier:
    def notify(self, employee: Employee, record: AttendanceRecord) -> None:
        action = "KELDI" if record.direction.value == "in" else "KETDI"
        print(f"[{record.timestamp:%H:%M}] {employee.full_name} {action} ({record.status.value}, "
              f"{record.confidence * 100:.0f}%)")


class TelegramNotifier:
    def __init__(self, token: str, chat_id: str):
        self.token, self.chat_id = token, chat_id

    def notify(self, employee: Employee, record: AttendanceRecord) -> None:
        import requests   # tashqi kutubxona faqat adapter ichida
        action = "ishga KELDI" if record.direction.value == "in" else "ishdan KETDI"
        requests.post(f"https://api.telegram.org/bot{self.token}/sendMessage",
                      json={"chat_id": self.chat_id,
                            "text": f"{employee.full_name} {action} ({record.timestamp:%H:%M})"},
                      timeout=10)
