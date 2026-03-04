"""
Message 模型
"""
from sqlalchemy import Column, Index, Integer, String, Text, ForeignKey, DateTime, Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.db.base import Base


class SenderType(str, enum.Enum):
    """消息发送者类型"""
    USER = "user"
    ASSISTANT = "assistant"


class Message(Base):
    """消息表"""
    __tablename__ = "messages"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    sender = Column(SQLEnum(SenderType), nullable=False)  # 'user' 或 'assistant'
    content = Column(Text, nullable=False)  # 消息内容
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # 关系
    conversation = relationship("Conversation", back_populates="messages")

    # 复合索引：按会话 + 创建时间正序加载消息
    __table_args__ = (
        Index("ix_messages_conversation_created", "conversation_id", created_at.asc()),
    )
    
    def __repr__(self):
        return f"<Message(id={self.id}, sender={self.sender}, conversation_id={self.conversation_id})>"
