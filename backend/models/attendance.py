# from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Float, Boolean
# from sqlalchemy.orm import relationship
# from sqlalchemy.sql import func
# import enum
# from core.database import Base

# class DirectionType(str, enum.Enum):
#     ENTRY = "entry"
#     EXIT = "exit"

# class AttendanceStatus(str, enum.Enum):
#     ON_TIME = "on_time"
#     LATE = "late"
#     EARLY_EXIT = "early_exit"

# class AttendanceLog(Base):
#     __tablename__ = "attendance_logs"

#     id = Column(Integer, primary_key=True, index=True)
#     student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
#     school_id = Column(Integer, ForeignKey("schools.id"), nullable=False)
#     direction = Column(Enum(DirectionType), nullable=False)
#     status = Column(Enum(AttendanceStatus), nullable=True)
#     confidence_score = Column(Float, nullable=True)
#     camera_id = Column(String(50), nullable=True)
#     notification_sent = Column(Boolean, default=False)
#     timestamp = Column(DateTime, server_default=func.now(), index=True)

#     student = relationship("Student", back_populates="attendance_logs")

from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Float, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from core.database import Base
import datetime  # ← QO'SHILDI (faqat shu qator)

class DirectionType(str, enum.Enum):
    ENTRY = "entry"
    EXIT = "exit"

class AttendanceStatus(str, enum.Enum):
    ON_TIME = "on_time"
    LATE = "late"
    EARLY_EXIT = "early_exit"

class AttendanceLog(Base):
    __tablename__ = "attendance_logs"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    school_id = Column(Integer, ForeignKey("schools.id"), nullable=False)
    direction = Column(Enum(DirectionType), nullable=False)
    status = Column(Enum(AttendanceStatus), nullable=True)
    confidence_score = Column(Float, nullable=True)
    camera_id = Column(String(50), nullable=True)
    notification_sent = Column(Boolean, default=False)
    face_img = Column(String, nullable=True)
    db_photo = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.now, index=True)
    student_name = Column(String(200), nullable=True)  # ← O'ZGARTIRILDI

    student = relationship("Student", back_populates="attendance_logs")