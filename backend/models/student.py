from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, LargeBinary, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from core.database import Base

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(200), nullable=False)
    student_id_number = Column(String(50), unique=True, nullable=True)
    class_name = Column(String(20))
    school_id = Column(Integer, ForeignKey("schools.id"), nullable=False)
    expected_arrival_time = Column(String(5), nullable=True)
    expected_departure_time = Column(String(5), nullable=True)
    parent_name = Column(String(200))
    parent_phone = Column(String(20))
    parent_telegram_username = Column(String(100), nullable=True)
    telegram_chat_id = Column(String(50), nullable=True)
    face_updated_at = Column(DateTime, nullable=True)
    face_update_required = Column(Boolean, default=False)
    photo_path = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())

    school = relationship("School", back_populates="students")
    attendance_logs = relationship("AttendanceLog", back_populates="student")
    face_embeddings = relationship("FaceEmbedding", back_populates="student")


class FaceEmbedding(Base):
    __tablename__ = "face_embeddings"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    embedding_data = Column(LargeBinary, nullable=False)
    model_version = Column(String(50), default="insightface-v1")
    created_at = Column(DateTime, server_default=func.now())

    student = relationship("Student", back_populates="face_embeddings")