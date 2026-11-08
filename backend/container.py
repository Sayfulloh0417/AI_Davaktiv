"""Dependency Injection: qaysi adapter qaysi use case'ga ulanishini shu yerda yig'amiz."""
from dataclasses import dataclass
from typing import List, Optional

from adapters.memory import InMemoryAttendanceRepository, InMemoryEmployeeRepository
from adapters.sqlite_repo import SqliteEmployeeRepository
from adapters.system import ConsoleNotifier, SystemClock
from application.use_cases import GetDailySummary, RecordAttendance
from domain.entities import Employee


@dataclass
class Container:
    record_attendance: RecordAttendance
    daily_summary: GetDailySummary


def build_container(db_path: Optional[str] = None, employees: Optional[List[Employee]] = None,
                    notifier=None, clock=None) -> Container:
    employee_repo = SqliteEmployeeRepository(db_path) if db_path else InMemoryEmployeeRepository(employees or [])
    attendance_repo = InMemoryAttendanceRepository()
    notifier = notifier or ConsoleNotifier()
    clock = clock or SystemClock()
    return Container(
        record_attendance=RecordAttendance(employee_repo, attendance_repo, notifier, clock),
        daily_summary=GetDailySummary(employee_repo, attendance_repo, clock),
    )
