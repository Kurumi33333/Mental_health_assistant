"""
SQLAdmin 管理面板接入
"""
from __future__ import annotations

from fastapi import FastAPI
from sqladmin import Admin, ModelView
from sqladmin.authentication import AuthenticationBackend

from app.core.constants import ACCOUNT_STATUS_ACTIVE, USER_ROLE_ADMIN
from app.core.security import verify_password
from app.db.session import SessionLocal, engine
from app.models.assessment import AssessmentQuestion, AssessmentResult, AssessmentTemplate
from app.models.authorization import AuthorizationAuditLog, TeacherClassScope
from app.models.conversation import Conversation
from app.models.message import Message
from app.models.user import User


class SQLAdminAuthBackend(AuthenticationBackend):
    """SQLAdmin 登录鉴权（仅允许 admin 角色）"""

    def __init__(self, secret_key: str):
        super().__init__(secret_key=secret_key)

    async def login(self, request) -> bool:
        form = await request.form()
        email = str(form.get("username") or form.get("email") or "").strip()
        password = str(form.get("password") or "")
        if not email or not password:
            return False

        db = SessionLocal()
        try:
            user = db.query(User).filter(User.email == email).first()
            if user is None:
                return False
            if user.role != USER_ROLE_ADMIN:
                return False
            if (not user.is_active) or (user.account_status != ACCOUNT_STATUS_ACTIVE):
                return False
            if not verify_password(password, user.password_hash):
                return False

            request.session.update({"sqladmin_user_id": user.id})
            return True
        finally:
            db.close()

    async def logout(self, request) -> bool:
        request.session.clear()
        return True

    async def authenticate(self, request) -> bool:
        user_id = request.session.get("sqladmin_user_id")
        if user_id is None:
            return False

        db = SessionLocal()
        try:
            user = db.query(User).filter(User.id == user_id).first()
            if user is None:
                return False
            if user.role != USER_ROLE_ADMIN:
                return False
            if (not user.is_active) or (user.account_status != ACCOUNT_STATUS_ACTIVE):
                return False
            return True
        finally:
            db.close()


class UserAdmin(ModelView, model=User):
    name = "用户"
    name_plural = "用户"
    icon = "fa-solid fa-user"
    can_create = False
    can_delete = False
    column_list = [
        User.id,
        User.email,
        User.name,
        User.role,
        User.department,
        User.grade,
        User.class_name,
        User.account_status,
        User.is_active,
        User.created_at,
    ]
    column_searchable_list = [User.email, User.name]
    column_sortable_list = [User.id, User.created_at]
    form_excluded_columns = [User.password_hash, User.password_changed_at, User.conversations, User.teacher_class_scopes]


class ConversationAdmin(ModelView, model=Conversation):
    name = "会话"
    name_plural = "会话"
    icon = "fa-solid fa-comments"
    column_list = [Conversation.id, Conversation.user_id, Conversation.title, Conversation.created_at, Conversation.updated_at]
    column_sortable_list = [Conversation.id, Conversation.created_at, Conversation.updated_at]


class MessageAdmin(ModelView, model=Message):
    name = "消息"
    name_plural = "消息"
    icon = "fa-solid fa-message"
    column_list = [Message.id, Message.conversation_id, Message.sender, Message.status, Message.created_at]
    column_sortable_list = [Message.id, Message.created_at]


class AssessmentTemplateAdmin(ModelView, model=AssessmentTemplate):
    name = "量表模板"
    name_plural = "量表模板"
    icon = "fa-solid fa-clipboard-list"
    column_list = [AssessmentTemplate.id, AssessmentTemplate.name, AssessmentTemplate.category, AssessmentTemplate.track, AssessmentTemplate.is_active]
    column_searchable_list = [AssessmentTemplate.name]
    column_sortable_list = [AssessmentTemplate.id]


class AssessmentQuestionAdmin(ModelView, model=AssessmentQuestion):
    name = "量表题目"
    name_plural = "量表题目"
    icon = "fa-solid fa-list-check"
    column_list = [AssessmentQuestion.id, AssessmentQuestion.template_id, AssessmentQuestion.question_number, AssessmentQuestion.created_at]
    column_sortable_list = [AssessmentQuestion.id, AssessmentQuestion.question_number]


class AssessmentResultAdmin(ModelView, model=AssessmentResult):
    name = "测评结果"
    name_plural = "测评结果"
    icon = "fa-solid fa-chart-line"
    column_list = [
        AssessmentResult.id,
        AssessmentResult.user_id,
        AssessmentResult.template_id,
        AssessmentResult.total_score,
        AssessmentResult.result_level,
        AssessmentResult.completed_at,
    ]
    column_sortable_list = [AssessmentResult.id, AssessmentResult.completed_at]


class TeacherClassScopeAdmin(ModelView, model=TeacherClassScope):
    name = "教师可见班级"
    name_plural = "教师可见班级"
    icon = "fa-solid fa-school"
    column_list = [
        TeacherClassScope.id,
        TeacherClassScope.teacher_id,
        TeacherClassScope.department,
        TeacherClassScope.grade,
        TeacherClassScope.class_name,
        TeacherClassScope.is_active,
        TeacherClassScope.created_at,
    ]
    column_sortable_list = [TeacherClassScope.id, TeacherClassScope.created_at]


class AuthorizationAuditLogAdmin(ModelView, model=AuthorizationAuditLog):
    name = "授权审计日志"
    name_plural = "授权审计日志"
    icon = "fa-solid fa-shield-halved"
    can_create = False
    can_edit = False
    can_delete = False
    column_list = [
        AuthorizationAuditLog.id,
        AuthorizationAuditLog.actor_user_id,
        AuthorizationAuditLog.target_user_id,
        AuthorizationAuditLog.action,
        AuthorizationAuditLog.reason,
        AuthorizationAuditLog.created_at,
    ]
    column_sortable_list = [AuthorizationAuditLog.id, AuthorizationAuditLog.created_at]


def setup_sqladmin(
    app: FastAPI,
    base_url: str,
    session_secret: str,
) -> Admin:
    """初始化 SQLAdmin 面板并注册模型视图"""
    admin = Admin(
        app=app,
        engine=engine,
        title="心理健康助手 SQLAdmin",
        base_url=base_url,
        authentication_backend=SQLAdminAuthBackend(secret_key=session_secret),
    )
    admin.add_view(UserAdmin)
    admin.add_view(ConversationAdmin)
    admin.add_view(MessageAdmin)
    admin.add_view(AssessmentTemplateAdmin)
    admin.add_view(AssessmentQuestionAdmin)
    admin.add_view(AssessmentResultAdmin)
    admin.add_view(TeacherClassScopeAdmin)
    admin.add_view(AuthorizationAuditLogAdmin)
    return admin
