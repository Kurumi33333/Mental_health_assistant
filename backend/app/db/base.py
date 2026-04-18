"""
SQLAlchemy Base
所有模型的基类
"""
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()

# 导入所有模型以确保 Base.metadata 包含所有表
from app.models.user import User  # noqa
from app.models.conversation import Conversation  # noqa
from app.models.message import Message  # noqa
from app.models.assessment import AssessmentTemplate, AssessmentQuestion, AssessmentResult  # noqa
from app.models.authorization import TeacherClassScope, AuthorizationAuditLog  # noqa
