from sqlalchemy import Column, Integer, String, Boolean, DateTime, LargeBinary, Float, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from core.database import Base

class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(200), nullable=False)
    employee_id_number = Column(String(50), unique=True, nullable=True)
    position = Column(String(100), nullable=True)
    phone = Column(String(20), nullable=True)
    expected_arrival_time = Column(String(5), nullable=True, default="09:00")
    expected_departure_time = Column(String(5), nullable=True, default="18:00")
    photo_path = Column(String(500), nullable=True)
    face_updated_at = Column(DateTime, nullable=True)
    face_update_required = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())

    embeddings = relationship("FaceEmbedding", back_populates="employee", cascade="all, delete-orphan")


class FaceEmbedding(Base):
    __tablename__ = "face_embeddings"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    embedding = Column(LargeBinary, nullable=False)
    quality_score = Column(Float, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    employee = relationship("Employee", back_populates="embeddings")
