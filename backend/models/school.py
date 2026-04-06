from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from core.database import Base

class School(Base):
    __tablename__ = "schools"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    address = Column(String(500))
    phone = Column(String(20))
    license_active = Column(Boolean, default=True)
    license_expires_at = Column(DateTime, nullable=True)
    default_arrival_time = Column(String(5), default="08:00")
    default_departure_time = Column(String(5), default="13:00")
    telegram_bot_token = Column(String(100), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())

    students = relationship("Student", back_populates="school")
    users = relationship("User", back_populates="school")