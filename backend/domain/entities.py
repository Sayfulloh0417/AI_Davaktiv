"""Entities: tizimning asosiy biznes obyektlari."""
from dataclasses import dataclass
from datetime import datetime
from enum import Enum
from typing import Optional


class Direction(str, Enum):
    IN = "in"     # kirish kamerasi: keldi
    OUT = "out"   # chiqish kamerasi: ketdi


class Status(str, Enum):
    ON_TIME = "on_time"
    LATE = "late"
    EARLY_LEAVE = "early_leave"


@dataclass(frozen=True)
class Employee:
    id: int
    full_name: str
    position: str = ""
    expected_arrival: str = "09:00"
    expected_departure: str = "18:00"
    is_active: bool = True


@dataclass
class AttendanceRecord:
    employee_id: int
    direction: Direction
    timestamp: datetime
    confidence: float
    status: Status
    id: Optional[int] = None
