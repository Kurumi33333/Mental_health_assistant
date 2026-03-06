"""
会话（Conversation）相关的 Pydantic Schemas
"""
from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime

from app.schemas.base import BaseTimestampSchema


class ConversationCreate(BaseModel):
    """创建会话请求"""
    title: str | None = Field(None, max_length=255, description="会话标题（可选）")


class ConversationUpdate(BaseModel):
    """更新会话请求"""
    title: str = Field(..., min_length=1, max_length=255, description="新的会话标题")


class ConversationResponse(BaseTimestampSchema):
    """会话响应"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str | None
    dify_conversation_id: str | None
    created_at: datetime
    updated_at: datetime
