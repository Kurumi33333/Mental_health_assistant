"""
聊天相关的 Pydantic Schemas

Conversation / Message 的独立 Schema 已拆分至：
  - schemas/conversation.py
  - schemas/message.py

本文件仅保留聊天接口的请求/响应聚合体，并重新导出拆分出去的 Schema，
保持旧代码 `from app.schemas.chat import ConversationCreate` 等导入不变。
"""
from pydantic import BaseModel, ConfigDict, Field

from app.core.constants import MAX_MESSAGE_LENGTH

# 重新导出，向后兼容
from app.schemas.conversation import (  # noqa: F401
    ConversationCreate,
    ConversationUpdate,
    ConversationResponse,
)
from app.schemas.message import MessageBase, MessageResponse  # noqa: F401


# ============== Chat Request/Response ==============

class ChatMessageRequest(BaseModel):
    """发送聊天消息请求"""
    conversation_id: int | None = Field(None, description="会话 ID（留空则创建新会话）")
    message: str = Field(..., min_length=1, max_length=MAX_MESSAGE_LENGTH, description=f"用户消息内容（最多 {MAX_MESSAGE_LENGTH} 字符）")


class ChatMessageResponse(BaseModel):
    """聊天消息响应"""
    model_config = ConfigDict(from_attributes=True)

    conversation_id: int
    user_message: MessageResponse
    assistant_message: MessageResponse


class StopMessageResponse(BaseModel):
    """停止生成响应"""
    result: str = Field(..., description="操作结果，成功时为 success")


class SuggestedQuestionsResponse(BaseModel):
    """建议问题响应"""
    result: str = Field(..., description="操作结果，成功时为 success")
    data: list[str] = Field(default_factory=list, description="建议问题列表")
