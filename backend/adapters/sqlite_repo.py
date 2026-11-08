"""SQLite adapteri: davaktiv.db dagi employees jadvalidan o'qiydi."""
import sqlite3
from typing import List, Optional

from domain.entities import Employee

_COLUMNS = "id, full_name, position, expected_arrival_time, expected_departure_time, is_active"


def _to_employee(row) -> Employee:
    return Employee(id=row[0], full_name=row[1], position=row[2] or "",
                    expected_arrival=row[3] or "09:00", expected_departure=row[4] or "18:00",
                    is_active=bool(row[5]))


class SqliteEmployeeRepository:
    def __init__(self, db_path: str):
        self.db_path = db_path

    def get(self, employee_id: int) -> Optional[Employee]:
        with sqlite3.connect(self.db_path) as conn:
            row = conn.execute(f"SELECT {_COLUMNS} FROM employees WHERE id = ?", (employee_id,)).fetchone()
        return _to_employee(row) if row else None

    def list_active(self) -> List[Employee]:
        with sqlite3.connect(self.db_path) as conn:
            rows = conn.execute(f"SELECT {_COLUMNS} FROM employees WHERE is_active = 1").fetchall()
        return [_to_employee(r) for r in rows]
