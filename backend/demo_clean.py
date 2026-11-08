"""Clean Architecture demo: use case'lar xotiradagi adapterlar bilan ishlaydi."""
from datetime import datetime

from adapters.memory import FixedClock
from container import build_container
from domain.entities import Direction, Employee

employees = [
    Employee(1, "Qalandarov Sayfulloh", "IT Manager"),
    Employee(2, "Bahronov Bahrom", "IT"),
    Employee(3, "Karimov Jasur", "Buxgalter"),
]
clock = FixedClock(datetime(2026, 11, 9, 8, 50))
app = build_container(employees=employees, clock=clock)

print(app.record_attendance.execute(1, Direction.IN, 0.82).reason)   # vaqtida
clock.at = datetime(2026, 11, 9, 9, 20)
print(app.record_attendance.execute(2, Direction.IN, 0.64).reason)   # kechikdi
print(app.record_attendance.execute(2, Direction.IN, 0.66).reason)   # cooldown
print(app.record_attendance.execute(3, Direction.IN, 0.30).reason)   # past o'xshashlik
print("Kunlik hisobot:", app.daily_summary.execute())
