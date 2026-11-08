"""L5 demo: konfiguratsiyadan kanallar yaratiladi va hodisa barcha obunachilarga tarqaladi."""
from datetime import datetime

from notifications.base import AttendanceEvent
from notifications.event_bus import AttendanceEventBus
from notifications.factory import ChannelFactory
from notifications.service import NotificationService

channels = ChannelFactory.from_config({"console": {}})       # Factory
service = NotificationService(channels)                      # Dependency Injection
bus = AttendanceEventBus()                                    # Observer
service.attach(bus)
bus.subscribe(lambda e: print("[DASHBOARD] yangilash:", e.full_name))

delivered = bus.publish(AttendanceEvent("Qalandarov Sayfulloh", "in", "late", 0.817,
                                        datetime(2026, 11, 9, 9, 12)))
print("Yetkazilgan obunachilar:", delivered)
