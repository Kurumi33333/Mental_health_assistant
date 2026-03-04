"""
Repository（数据访问）层

封装通用 CRUD 操作与各模型的 Repository 实例。
Service 层通过本包获取数据访问能力，不直接操作 SQLAlchemy 查询。
"""
from app.repositories.base import CRUDBase  # noqa: F401
from app.repositories.instances import (  # noqa: F401
    user_crud,
    conversation_crud,
    message_crud,
    template_crud,
    question_crud,
    result_crud,
)

__all__ = [
    "CRUDBase",
    "user_crud",
    "conversation_crud",
    "message_crud",
    "template_crud",
    "question_crud",
    "result_crud",
]
