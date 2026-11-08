"""Clean Architecture: use case'larni DB, kamera va internetsiz test qilish."""
import pathlib
import sqlite3
from datetime import datetime, timedelta

from adapters.memory import (FixedClock, InMemoryAttendanceRepository,
                             InMemoryEmployeeRepository, RecordingNotifier)
from adapters.sqlite_repo import SqliteEmployeeRepository
from application.use_cases import GetDailySummary, RecordAttendance
from domain.entities import Direction, Employee, Status

EMP = Employee(1, "Qalandarov Sayfulloh", "IT Manager")


def make(at, employees=(EMP,)):
    clock = FixedClock(at)
    notifier = RecordingNotifier()
    emp_repo = InMemoryEmployeeRepository(list(employees))
    att_repo = InMemoryAttendanceRepository()
    return RecordAttendance(emp_repo, att_repo, notifier, clock), notifier, clock, emp_repo, att_repo


def test_on_time_arrival():
    uc, notifier, *_ = make(datetime(2026, 11, 9, 8, 55))
    res = uc.execute(1, Direction.IN, 0.80)
    assert res.saved and res.record.status == Status.ON_TIME
    assert notifier.sent == [("Qalandarov Sayfulloh", "in", "on_time")]


def test_late_arrival():
    uc, *_ = make(datetime(2026, 11, 9, 9, 15))
    assert uc.execute(1, Direction.IN, 0.80).record.status == Status.LATE


def test_early_leave():
    uc, *_ = make(datetime(2026, 11, 9, 17, 0))
    assert uc.execute(1, Direction.OUT, 0.80).record.status == Status.EARLY_LEAVE


def test_low_confidence_is_rejected():
    uc, notifier, *_ = make(datetime(2026, 11, 9, 8, 55))
    assert uc.execute(1, Direction.IN, 0.30).reason == "low_confidence"
    assert notifier.sent == []


def test_unknown_employee_is_rejected():
    uc, *_ = make(datetime(2026, 11, 9, 8, 55))
    assert uc.execute(99, Direction.IN, 0.90).reason == "unknown_employee"


def test_cooldown_blocks_duplicate():
    uc, _, clock, *_ = make(datetime(2026, 11, 9, 8, 55))
    assert uc.execute(1, Direction.IN, 0.80).saved
    clock.at += timedelta(seconds=60)
    assert uc.execute(1, Direction.IN, 0.80).reason == "cooldown"
    clock.at += timedelta(seconds=200)
    assert uc.execute(1, Direction.IN, 0.80).saved


def test_daily_summary():
    emps = [EMP, Employee(2, "Bahronov Bahrom"), Employee(3, "Karimov Jasur")]
    uc, _, clock, emp_repo, att_repo = make(datetime(2026, 11, 9, 8, 50), emps)
    uc.execute(1, Direction.IN, 0.8)
    clock.at = datetime(2026, 11, 9, 9, 30)
    uc.execute(2, Direction.IN, 0.7)
    summary = GetDailySummary(emp_repo, att_repo, clock).execute()
    assert summary == {"total": 3, "on_time": 1, "late": 1, "absent": 1}


def test_same_use_case_with_sqlite_adapter(tmp_path):
    db = tmp_path / "test.db"
    with sqlite3.connect(db) as conn:
        conn.execute("CREATE TABLE employees (id INTEGER, full_name TEXT, position TEXT, "
                     "expected_arrival_time TEXT, expected_departure_time TEXT, is_active INTEGER)")
        conn.execute("INSERT INTO employees VALUES (1, 'Qalandarov Sayfulloh', 'IT Manager', '09:00', '18:00', 1)")
    uc = RecordAttendance(SqliteEmployeeRepository(str(db)), InMemoryAttendanceRepository(),
                          RecordingNotifier(), FixedClock(datetime(2026, 11, 9, 9, 10)))
    assert uc.execute(1, Direction.IN, 0.8).record.status == Status.LATE


def test_dependency_rule():
    """Ichki qatlamlar tashqi texnologiyalarni import qilmasligi kerak."""
    forbidden = ("fastapi", "sqlalchemy", "sqlite3", "cv2", "requests", "insightface", "adapters")
    root = pathlib.Path(__file__).resolve().parents[1]
    for layer in ("domain", "application"):
        for py in (root / layer).glob("*.py"):
            text = py.read_text(encoding="utf-8")
            for name in forbidden:
                assert f"import {name}" not in text and f"from {name}" not in text, f"{py.name}: {name}"
