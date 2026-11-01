from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, Float, ForeignKey, Enum, Boolean
from sqlalchemy.orm import relationship
import enum
from core.database import Base

class DirectionType(str, enum.Enum):
    IN = "in"
    OUT = "out"

class AttendanceStatus(str, enum.Enum):
    ON_TIME = "on_time"
    LATE = "late"
    EARLY_LEAVE = "early_leave"

class AttendanceLog(Base):
    __tablename__ = "attendance_logs"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=True, index=True)  # None = noma'lum
    is_known = Column(Boolean, default=True)
    camera_id = Column(String(30), nullable=True)
    direction = Column(Enum(DirectionType), nullable=False)
    status = Column(Enum(AttendanceStatus), nullable=True)
    confidence = Column(Float, nullable=True)
    snapshot_path = Column(String(500), nullable=True)   # yuz rasmi
    frame_path = Column(String(500), nullable=True)      # qutisi chizilgan to'liq kadr
    bbox = Column(String(100), nullable=True)            # [x1,y1,x2,y2]
    timestamp = Column(DateTime, default=datetime.now, index=True)

    employee = relationship("Employee")
