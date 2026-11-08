"""L5: Strategy, Factory, Observer va Dependency Injection testlari."""
from datetime import datetime

import pytest

from notifications.base import AttendanceEvent, NotificationChannel
from notifications.channels import MemoryChannel, TelegramChannel
from notifications.event_bus import AttendanceEventBus
from notifications.factory import ChannelFactory
from notifications.service import NotificationService

EVENT = AttendanceEvent("Qalandarov Sayfulloh", "in", "late", 0.817, datetime(2026, 11, 9, 9, 12))


class FakeHttp:
    def __init__(self):
        self.calls = []

    def __call__(self, url, **kwargs):
        self.calls.append((url, kwargs))


def test_strategy_channels_are_interchangeable():
    a, b = MemoryChannel(), MemoryChannel()
    NotificationService([a, b]).handle(EVENT)
    assert a.sent == [EVENT] and b.sent == [EVENT]


def test_telegram_uses_injected_http():
    http = FakeHttp()
    TelegramChannel("TOKEN", "-100", http_post=http).send(EVENT)
    url, kwargs = http.calls[0]
    assert url.endswith("/botTOKEN/sendMessage")
    assert "kechikdi" in kwargs["json"]["text"]


def test_factory_creates_by_name():
    http = FakeHttp()
    ch = ChannelFactory.create("telegram", token="T", chat_id="1", http_post=http)
    assert isinstance(ch, TelegramChannel)
    assert [c.name for c in ChannelFactory.from_config({"console": {}, "memory": {}})] == ["console", "memory"]


def test_factory_unknown_channel():
    with pytest.raises(ValueError):
        ChannelFactory.create("sms")


def test_factory_is_extensible():
    class SmsChannel(NotificationChannel):
        name = "sms"
        def __init__(self, phone): self.phone, self.sent = phone, []
        def send(self, event): self.sent.append(event)
    ChannelFactory.register("sms", SmsChannel)
    assert ChannelFactory.create("sms", phone="+998").phone == "+998"


def test_observer_notifies_all_subscribers():
    bus, seen = AttendanceEventBus(), []
    mem = MemoryChannel()
    NotificationService([mem]).attach(bus)
    bus.subscribe(seen.append)
    assert bus.publish(EVENT) == 2
    assert mem.sent == [EVENT] and seen == [EVENT]


def test_observer_isolates_failing_subscriber():
    bus, seen = AttendanceEventBus(), []
    bus.subscribe(lambda e: 1 / 0)
    bus.subscribe(seen.append)
    assert bus.publish(EVENT) == 1 and seen == [EVENT]


def test_unknown_filter():
    mem = MemoryChannel()
    unknown = AttendanceEvent("Noma'lum", "in", "unknown", 0.1, datetime(2026, 11, 9, 9, 0))
    NotificationService([mem], notify_unknown=False).handle(unknown)
    assert mem.sent == []
