"""
权限与审计相关模型
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.base import Base


class TeacherClassScope(Base):
    """教师可见班级范围"""

    __tablename__ = "teacher_class_scopes"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    teacher_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    department = Column(String(100), nullable=True)
    grade = Column(String(50), nullable=True)
    class_name = Column(String(100), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), nullable=True)

    teacher = relationship("User", back_populates="teacher_class_scopes")

    __table_args__ = (
        Index(
            "ix_teacher_scope_unique",
            "teacher_id",
            "department",
            "grade",
            "class_name",
            unique=True,
        ),
    )


class AuthorizationAuditLog(Base):
    """授权与敏感操作审计日志"""

    __tablename__ = "authorization_audit_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    actor_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    target_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(80), nullable=False)
    reason = Column(String(255), nullable=True)
    before_state = Column(Text, nullable=True)
    after_state = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
