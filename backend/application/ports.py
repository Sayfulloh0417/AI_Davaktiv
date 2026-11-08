"""Ports: use case'lar tashqi dunyodan nimani kutishini belgilaydigan interfeyslar."""
from datetime import date, datetime
from typing import List, Optional, Protocol

from domain.entities import AttendanceRecord, Direction, Employee


class EmployeeRepository(Protocol):
    def get(self, employee_id: int) -> Optional[Employee]: ...
    def list_active(self) -> List[Employee]: ...


class AttendanceRepository(Protocol):
    def add(self, record: AttendanceRecord) -> AttendanceRecord: ...
    def last_for(self, employee_id: int, direction: Direction) -> Optional[AttendanceRecord]: ...
    def list_by_date(self, day: date) -> List[AttendanceRecord]: ...


class Notifier(Protocol):
    def notify(self, employee: Employee, record: AttendanceRecord) -> None: ...


class Clock(Protocol):
    def now(self) -> datetime: ...
