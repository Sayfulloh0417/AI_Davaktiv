# agent.py — AI agent suhbatlari, tasdiq kutayotgan amallar va Telegram xabarlari jurnali
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean
from datetime import datetime
from core.database import Base


class AgentConversation(Base):
    """Suhbat. Foydalanuvchi "Yangi chat" bosmaguncha bitta faol suhbat davom etadi."""
    __tablename__ = "agent_conversations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    tg_chat_id = Column(String(50), nullable=True, index=True)   # Telegram orqali suhbat
    title = Column(String(200), nullable=True)
    is_active = Column(Boolean, default=True, index=True)
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)


class AgentMessage(Base):
    __tablename__ = "agent_messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("agent_conversations.id"), nullable=False, index=True)
    role = Column(String(20), nullable=False)          # user | assistant
    text = Column(Text, nullable=False, default="")
    meta = Column(Text, nullable=True)                 # JSON: actions, files
    created_at = Column(DateTime, default=datetime.now)


class AgentPendingAction(Base):
    """Agent taklif qilgan, admin tasdiqlashini kutayotgan amal (qo'shish/o'zgartirish/o'chirish)."""
    __tablename__ = "agent_pending_actions"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("agent_conversations.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action = Column(String(50), nullable=False)        # add_employee | update_employee | delete_employee
    payload = Column(Text, nullable=False)             # JSON
    summary = Column(Text, nullable=False)
    status = Column(String(20), default="pending")     # pending | done | cancelled | failed | expired
    result = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.now)


class TelegramMessageLog(Base):
    """Telegramga yuborilgan har bir xabar (agent "oxirgi xabar"ni ko'rsata olishi uchun)."""
    __tablename__ = "telegram_messages"

    id = Column(Integer, primary_key=True, index=True)
    chat_id = Column(String(50), nullable=True)
    kind = Column(String(30), nullable=True)           # attendance | unknown | summary | alert | agent
    text = Column(Text, nullable=False, default="")
    has_photo = Column(Boolean, default=False)
    ok = Column(Boolean, default=True)
    error = Column(String(300), nullable=True)
    tg_message_id = Column(Integer, nullable=True)
    sent_at = Column(DateTime, default=datetime.now, index=True)
