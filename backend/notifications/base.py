"""Umumiy interfeys (Strategy) va hodisa obyekti."""
from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class AttendanceEvent:
    full_name: str
    direction: str          # "in" / "out"
    status: str             # "on_time" / "late" / "early_leave" / "unknown"
    confidence: float
    timestamp: datetime
    org: str = "DavAktiv"

    def text(self) -> str:
        action = "ishga KELDI" if self.direction == "in" else "ishdan KETDI"
        late = " (kechikdi)" if self.status == "late" else ""
        return (f"{self.full_name} {action}{late}\n"
                f"Tashkilot: {self.org}\nVaqt: {self.timestamp:%H:%M}\n"
                f"Aniqlik: {self.confidence * 100:.1f}%")


class NotificationChannel(ABC):
    """Strategy: har bir kanal xabarni o'z usulida yuboradi."""
    name: str = "base"

    @abstractmethod
    def send(self, event: AttendanceEvent) -> None: ...
