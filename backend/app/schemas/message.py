"""
消息（Message）相关的 Pydantic Schemas
"""
from pydantic import BaseModel
from datetime import datetime

from app.schemas.base import BaseTimestampSchema


class MessageBase(BaseModel):
    """消息基础"""
    sender: str  # 'user' 或 'assistant'
    content: str


class MessageResponse(BaseTimestampSchema, MessageBase):
    """消息响应"""
    id: int
    conversation_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
