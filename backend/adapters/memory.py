"""Xotiradagi adapterlar: testlar va demo uchun."""
from datetime import date, datetime
from typing import Dict, List, Optional

from domain.entities import AttendanceRecord, Direction, Employee


class InMemoryEmployeeRepository:
    def __init__(self, employees: List[Employee]):
        self._items: Dict[int, Employee] = {e.id: e for e in employees}

    def get(self, employee_id: int) -> Optional[Employee]:
        return self._items.get(employee_id)

    def list_active(self) -> List[Employee]:
        return [e for e in self._items.values() if e.is_active]


class InMemoryAttendanceRepository:
    def __init__(self):
        self._items: List[AttendanceRecord] = []

    def add(self, record: AttendanceRecord) -> AttendanceRecord:
        record.id = len(self._items) + 1
        self._items.append(record)
        return record

    def last_for(self, employee_id: int, direction: Direction) -> Optional[AttendanceRecord]:
        found = [r for r in self._items if r.employee_id == employee_id and r.direction == direction]
        return max(found, key=lambda r: r.timestamp) if found else None

    def list_by_date(self, day: date) -> List[AttendanceRecord]:
        return [r for r in self._items if r.timestamp.date() == day]


class FixedClock:
    """Test uchun: vaqtni qo'lda boshqarish mumkin."""

    def __init__(self, at: datetime):
        self.at = at

    def now(self) -> datetime:
        return self.at


class RecordingNotifier:
    """Test uchun: yuborilgan xabarlarni eslab qoladi."""

    def __init__(self):
        self.sent = []

    def notify(self, employee: Employee, record: AttendanceRecord) -> None:
        self.sent.append((employee.full_name, record.direction.value, record.status.value))
