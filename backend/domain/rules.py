"""Biznes qoidalari: faqat domain obyektlari bilan ishlaydi."""
from datetime import datetime
from typing import Optional

from domain.entities import AttendanceRecord, Direction, Employee, Status

MATCH_THRESHOLD = 0.45   # yuz o'xshashligi shu qiymatdan past bo'lsa, xodim tanilmagan
COOLDOWN_SEC = 180       # bir xodim bir yo'nalishda 3 daqiqada bir marta qayd etiladi


def is_recognized(confidence: float, threshold: float = MATCH_THRESHOLD) -> bool:
    return confidence >= threshold


def attendance_status(employee: Employee, direction: Direction, at: datetime) -> Status:
    hhmm = at.strftime("%H:%M")
    if direction == Direction.IN:
        return Status.LATE if hhmm > employee.expected_arrival else Status.ON_TIME
    return Status.EARLY_LEAVE if hhmm < employee.expected_departure else Status.ON_TIME


def within_cooldown(last: Optional[AttendanceRecord], at: datetime,
                    cooldown_sec: int = COOLDOWN_SEC) -> bool:
    return last is not None and (at - last.timestamp).total_seconds() < cooldown_sec
