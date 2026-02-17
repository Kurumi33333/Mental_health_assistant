"""
聊天相关的 Pydantic Schemas
"""
from pydantic import BaseModel, Field, field_validator
from datetime import datetime, timezone
from typing import Optional


# ============== Conversation Schemas ==============

class ConversationCreate(BaseModel):
    """创建会话请求"""
    title: Optional[str] = Field(None, max_length=255, description="会话标题（可选）")


class ConversationUpdate(BaseModel):
    """更新会话请求"""
    title: str = Field(..., min_length=1, max_length=255, description="新的会话标题")


class ConversationResponse(BaseModel):
    """会话响应"""
    id: int
    user_id: int
    title: Optional[str]
    dify_conversation_id: Optional[str]
    created_at: datetime
    updated_at: datetime

    @field_validator('created_at', 'updated_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        """确保时间戳带有时区信息（默认为 UTC）"""
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v
    
    class Config:
        from_attributes = True


# ============== Message Schemas ==============

class MessageBase(BaseModel):
    """消息基础"""
    sender: str  # 'user' 或 'assistant'
    content: str


class MessageResponse(MessageBase):
    """消息响应"""
    id: int
    conversation_id: int
    created_at: datetime
    updated_at: datetime

    @field_validator('created_at', 'updated_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        """确保时间戳带有时区信息（默认为 UTC）"""
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v
    
    class Config:
        from_attributes = True


# ============== Chat Request/Response ==============

class ChatMessageRequest(BaseModel):
    """发送聊天消息请求"""
    conversation_id: Optional[int] = Field(None, description="会话 ID（留空则创建新会话）")
    message: str = Field(..., min_length=1, description="用户消息内容")


class ChatMessageResponse(BaseModel):
    """聊天消息响应"""
    conversation_id: int
    dify_conversation_id: Optional[str]
    user_message: MessageResponse
    assistant_message: MessageResponse
    
    class Config:
        from_attributes = True
