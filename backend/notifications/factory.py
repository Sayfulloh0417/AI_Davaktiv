"""Factory: kanal obyektini nomi va sozlamasiga qarab yaratadi."""
from typing import Callable, Dict, List

from notifications.base import NotificationChannel
from notifications.channels import ConsoleChannel, MemoryChannel, TelegramChannel, WebhookChannel


class ChannelFactory:
    _registry: Dict[str, Callable[..., NotificationChannel]] = {
        "telegram": TelegramChannel,
        "webhook": WebhookChannel,
        "console": ConsoleChannel,
        "memory": MemoryChannel,
    }

    @classmethod
    def register(cls, name: str, creator: Callable[..., NotificationChannel]) -> None:
        """Yangi kanal qo'shish uchun mavjud kodni o'zgartirish shart emas (Open/Closed)."""
        cls._registry[name] = creator

    @classmethod
    def create(cls, name: str, **config) -> NotificationChannel:
        if name not in cls._registry:
            raise ValueError(f"Noma'lum kanal: {name}. Mavjud: {sorted(cls._registry)}")
        return cls._registry[name](**config)

    @classmethod
    def from_config(cls, config: Dict[str, dict]) -> List[NotificationChannel]:
        """Masalan: {"telegram": {"token": ..., "chat_id": ...}, "console": {}}"""
        return [cls.create(name, **(params or {})) for name, params in config.items()]
