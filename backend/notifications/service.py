"""NotificationService: kanallarni tashqaridan oladi (DI) va Observer'ga ulanadi."""
from typing import List

from notifications.base import AttendanceEvent, NotificationChannel
from notifications.event_bus import AttendanceEventBus


class NotificationService:
    def __init__(self, channels: List[NotificationChannel], notify_unknown: bool = True):
        self.channels = channels
        self.notify_unknown = notify_unknown

    def handle(self, event: AttendanceEvent) -> None:
        if event.status == "unknown" and not self.notify_unknown:
            return
        for channel in self.channels:
            channel.send(event)

    def attach(self, bus: AttendanceEventBus) -> None:
        bus.subscribe(self.handle)
