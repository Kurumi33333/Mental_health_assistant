"""
聊天相关 API 路由
包括：创建会话、获取会话列表、发送消息、获取消息历史、重命名会话
"""
from fastapi import APIRouter, Depends, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List

from app.core.deps import get_db, get_current_user, get_pagination, PaginationParams
from app.db.session import SessionLocal
from app.models.user import User
from app.schemas.chat import (
    ConversationCreate,
    ConversationResponse,
    ConversationUpdate,
    ChatMessageRequest,
    ChatMessageResponse,
    MessageResponse,
    StopMessageResponse,
    SuggestedQuestionsResponse,
)
from app.services.chat_service import ChatService

router = APIRouter(prefix="/chat", tags=["聊天"])


# ============== 会话管理 ==============

@router.post("/conversations", response_model=ConversationResponse, status_code=status.HTTP_201_CREATED)
def create_conversation(
    data: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    创建新会话
    
    - **title**: 会话标题（可选）
    """
    conversation = ChatService.create_conversation(db, current_user, data)
    return conversation


@router.get("/conversations", response_model=List[ConversationResponse])
def list_conversations(
    pagination: PaginationParams = Depends(get_pagination),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    获取当前用户的会话列表
    
    - **limit**: 返回记录数量，默认20，最大100
    - **offset**: 分页偏移，默认0
    
    按更新时间倒序排列
    """
    conversations = ChatService.get_user_conversations(
        db, current_user, limit=pagination.limit, offset=pagination.offset
    )
    return conversations


@router.patch("/conversations/{conversation_id}", response_model=ConversationResponse)
def update_conversation(
    conversation_id: int,
    data: ConversationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    更新会话信息（如重命名标题）
    
    - **conversation_id**: 会话 ID
    - **title**: 新的会话标题
    """
    conversation = ChatService.update_conversation(db, current_user, conversation_id, data)
    return conversation


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    删除指定会话及其所有消息
    
    - **conversation_id**: 会话 ID
    
    注意：此操作不可逆，会同时删除该会话下的所有消息记录
    """
    ChatService.delete_conversation(db, current_user, conversation_id)
    return None


# ============== 消息管理 ==============

@router.post("/messages")
async def send_message_stream(
    request: ChatMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    发送聊天消息（流式响应 - SSE）
    
    这是与 AI 对话的核心接口：
    1. 如果 conversation_id 为空，会自动创建新会话
    2. 用户消息会被发送到 Dify
    3. AI 回复以 SSE 流式返回
    4. 流结束后，消息会自动保存到数据库
    5. 首次对话会自动生成会话标题
    
    **SSE 事件格式：**
    - `conversation_id`: 返回会话 ID（新会话时）
    - `message`: AI 回复的内容增量
    - `message_end`: 流结束事件
    - `error`: 错误信息
    
    - **conversation_id**: 会话 ID（可选，留空创建新会话）
    - **message**: 用户消息内容
    """
    # 流式响应的生命周期超出请求函数作用域，
    # Depends(get_db) 的 session 会在函数返回后关闭，而 streaming 可能仍在进行。
    # 因此在 streaming generator 内部自行管理 DB session。
    return StreamingResponse(
        ChatService.send_message_stream(current_user, request),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # 禁用 Nginx 缓冲
        }
    )


@router.post("/messages/blocking", response_model=ChatMessageResponse)
def send_message(
    request: ChatMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    发送聊天消息（阻塞式响应 - 兼容旧版）
    
    等待 AI 完整回复后一次性返回，适用于不需要流式体验的场景。
    建议使用 /messages 流式接口以获得更好的用户体验。
    
    - **conversation_id**: 会话 ID（可选，留空创建新会话）
    - **message**: 用户消息内容
    """
    response = ChatService.send_message(db, current_user, request)
    return response


@router.get("/conversations/{conversation_id}/messages", response_model=List[MessageResponse])
def get_conversation_messages(
    conversation_id: int,
    pagination: PaginationParams = Depends(get_pagination),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    获取指定会话的消息历史
    
    - **conversation_id**: 会话 ID
    - **limit**: 返回记录数量，默认20，最大100
    - **offset**: 分页偏移，默认0
    
    返回按时间正序排列的消息列表
    """
    messages = ChatService.get_conversation_messages(
        db, current_user, conversation_id,
        limit=pagination.limit, offset=pagination.offset
    )
    return messages


@router.post("/messages/{task_id}/stop", response_model=StopMessageResponse)
def stop_message_generation(
    task_id: str,
    current_user: User = Depends(get_current_user),
):
    """停止指定流式任务。"""
    result = ChatService.stop_message_generation(current_user, task_id)
    return StopMessageResponse.model_validate(result)


@router.get("/messages/{message_id}/suggested", response_model=SuggestedQuestionsResponse)
def get_suggested_questions(
    message_id: str,
    current_user: User = Depends(get_current_user),
):
    """获取某条消息的下一步建议问题。"""
    questions = ChatService.get_suggested_questions(current_user, message_id)
    return SuggestedQuestionsResponse(result="success", data=questions)
