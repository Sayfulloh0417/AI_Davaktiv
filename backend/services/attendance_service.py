"""Service qatlami: davomat biznes qoidalari.

Bu funksiyalar DB, HTTP yoki kameraga bog'liq emas, shuning uchun
ularni alohida test qilish oson.
"""


def arrival_status(arrived_hhmm: str, expected_hhmm: str = "09:00") -> str:
    """Kelish holati: belgilangan vaqtdan keyin kelsa 'late', aks holda 'on_time'."""
    return "late" if arrived_hhmm > (expected_hhmm or "09:00") else "on_time"


def departure_status(left_hhmm: str, expected_hhmm: str = "18:00") -> str:
    """Ketish holati: belgilangan vaqtdan oldin ketsa 'early_leave', aks holda 'on_time'."""
    return "early_leave" if left_hhmm < (expected_hhmm or "18:00") else "on_time"


def attendance_rate(days_present: int, work_days: int) -> int:
    """Davomat foizi (0..100)."""
    if work_days <= 0:
        return 0
    return min(100, round(days_present / work_days * 100))
