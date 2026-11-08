"""Observer: davomat hodisasi bo'lganda barcha obunachilarni xabardor qiladi."""
import logging
from typing import Callable, List

from notifications.base import AttendanceEvent

logger = logging.getLogger(__name__)
Subscriber = Callable[[AttendanceEvent], None]


class AttendanceEventBus:
    def __init__(self):
        self._subscribers: List[Subscriber] = []

    def subscribe(self, subscriber: Subscriber) -> None:
        self._subscribers.append(subscriber)

    def unsubscribe(self, subscriber: Subscriber) -> None:
        self._subscribers.remove(subscriber)

    def publish(self, event: AttendanceEvent) -> int:
        """Bitta obunachi xato bersa ham qolganlari xabar oladi. Muvaffaqiyatlilar sonini qaytaradi."""
        delivered = 0
        for subscriber in list(self._subscribers):
            try:
                subscriber(event)
                delivered += 1
            except Exception as e:
                logger.error(f"Obunachi xatosi: {e}")
        return delivered
