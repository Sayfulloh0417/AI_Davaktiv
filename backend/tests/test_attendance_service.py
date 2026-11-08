"""Service qatlami uchun unit testlar."""
from services.attendance_service import arrival_status, departure_status, attendance_rate


def test_arrival_on_time():
    assert arrival_status("08:55", "09:00") == "on_time"


def test_arrival_exactly_on_time():
    assert arrival_status("09:00", "09:00") == "on_time"


def test_arrival_late():
    assert arrival_status("09:15", "09:00") == "late"


def test_arrival_default_expected_time():
    assert arrival_status("09:01", None) == "late"


def test_departure_early_leave():
    assert departure_status("17:30", "18:00") == "early_leave"


def test_departure_on_time():
    assert departure_status("18:05", "18:00") == "on_time"


def test_attendance_rate():
    assert attendance_rate(4, 5) == 80
    assert attendance_rate(7, 5) == 100
    assert attendance_rate(0, 0) == 0
