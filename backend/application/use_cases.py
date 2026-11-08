"""Use cases: tizim bajaradigan amallar. Faqat port'lar orqali tashqi dunyo bilan ishlaydi."""
from dataclasses import dataclass
from datetime import date
from typing import Optional

from application.ports import AttendanceRepository, Clock, EmployeeRepository, Notifier
from domain.entities import AttendanceRecord, Direction, Status
from domain.rules import attendance_status, is_recognized, within_cooldown


@dataclass
class RecordResult:
    saved: bool
    reason: str
    record: Optional[AttendanceRecord] = None


class RecordAttendance:
    """Kamera xodimni tanidi: davomatni qayd etish."""

    def __init__(self, employees: EmployeeRepository, attendance: AttendanceRepository,
                 notifier: Notifier, clock: Clock):
        self.employees = employees
        self.attendance = attendance
        self.notifier = notifier
        self.clock = clock

    def execute(self, employee_id: int, direction: Direction, confidence: float) -> RecordResult:
        if not is_recognized(confidence):
            return RecordResult(False, "low_confidence")
        employee = self.employees.get(employee_id)
        if employee is None or not employee.is_active:
            return RecordResult(False, "unknown_employee")
        now = self.clock.now()
        if within_cooldown(self.attendance.last_for(employee_id, direction), now):
            return RecordResult(False, "cooldown")
        record = AttendanceRecord(employee.id, direction, now, confidence,
                                  attendance_status(employee, direction, now))
        record = self.attendance.add(record)
        self.notifier.notify(employee, record)
        return RecordResult(True, "saved", record)


class GetDailySummary:
    """Kunlik hisobot: vaqtida kelgan, kechikkan va kelmaganlar soni."""

    def __init__(self, employees: EmployeeRepository, attendance: AttendanceRepository, clock: Clock):
        self.employees = employees
        self.attendance = attendance
        self.clock = clock

    def execute(self, day: Optional[date] = None) -> dict:
        day = day or self.clock.now().date()
        first_in = {}
        for r in sorted(self.attendance.list_by_date(day), key=lambda r: r.timestamp):
            if r.direction == Direction.IN:
                first_in.setdefault(r.employee_id, r)
        summary = {"total": 0, "on_time": 0, "late": 0, "absent": 0}
        for emp in self.employees.list_active():
            summary["total"] += 1
            rec = first_in.get(emp.id)
            if rec is None:
                summary["absent"] += 1
            elif rec.status == Status.LATE:
                summary["late"] += 1
            else:
                summary["on_time"] += 1
        return summary
