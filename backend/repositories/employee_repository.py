"""Repository qatlami: xodimlar bilan bog'liq ma'lumotlar bazasi so'rovlari."""
from typing import List, Optional

from sqlalchemy.orm import Session

from models.employee import Employee


class EmployeeRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, emp_id: int) -> Optional[Employee]:
        return self.db.get(Employee, emp_id)

    def list_active(self) -> List[Employee]:
        return (self.db.query(Employee)
                .filter(Employee.is_active == True)
                .order_by(Employee.full_name)
                .all())

    def get_by_number(self, number: str) -> Optional[Employee]:
        return self.db.query(Employee).filter(Employee.employee_id_number == number).first()

    def save(self, emp: Employee) -> Employee:
        self.db.add(emp)
        self.db.commit()
        self.db.refresh(emp)
        return emp
