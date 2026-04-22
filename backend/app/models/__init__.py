"""
Models 包初始化
导入所有模型，方便 Alembic 自动检测
"""
from app.db.base import Base
from app.models.user import User
from app.models.conversation import Conversation
from app.models.message import Message
from app.models.assessment import AssessmentTemplate, AssessmentQuestion, AssessmentResult
from app.models.authorization import TeacherClassScope, AuthorizationAuditLog
from app.models.mood_checkin import MoodCheckin

__all__ = [
    "Base",
    "User",
    "Conversation",
    "Message",
    "AssessmentTemplate",
    "AssessmentQuestion",
    "AssessmentResult",
    "TeacherClassScope",
    "AuthorizationAuditLog",
    "MoodCheckin",
]
