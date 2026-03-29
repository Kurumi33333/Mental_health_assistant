"""
消息（Message）相关的 Pydantic Schemas
"""
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from app.models.message import MessageStatus

from app.schemas.base import BaseTimestampSchema


class MessageBase(BaseModel):
    """消息基础"""
    sender: str  # 'user' 或 'assistant'
    content: str
    status: MessageStatus = MessageStatus.COMPLETED


class MessageResponse(BaseTimestampSchema, MessageBase):
    """消息响应"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    conversation_id: int
    created_at: datetime
    updated_at: datetime
