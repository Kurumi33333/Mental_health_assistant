"""
User 模型
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.base import Base


class User(Base):
    """用户表"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    name = Column(String(100), nullable=True)  # 用户昵称（可选）
    role = Column(String(20), nullable=False, default="student")  # student/teacher/admin
    department = Column(String(100), nullable=True)  # 系别
    grade = Column(String(50), nullable=True)  # 年级
    class_name = Column(String(100), nullable=True)  # 班级
    is_active = Column(Boolean, default=True, nullable=False)
    account_status = Column(String(20), nullable=False, default="active")  # active/disabled/pending
    status_changed_at = Column(DateTime(timezone=True), nullable=True)
    status_reason = Column(String(255), nullable=True)
    must_reset_password = Column(Boolean, default=False, nullable=False)
    last_login_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    # 记录最近一次密码修改时间，用于使旧 JWT Token 失效
    password_changed_at = Column(DateTime(timezone=True), nullable=True)
    
    # 关系：一个用户可以有多个会话
    conversations = relationship("Conversation", back_populates="user", cascade="all, delete-orphan")
    teacher_class_scopes = relationship("TeacherClassScope", back_populates="teacher", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<User(id={self.id}, email='{self.email}', role='{self.role}')>"
