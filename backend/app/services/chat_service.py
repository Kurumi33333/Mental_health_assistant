"""
聊天服务
处理会话、消息、Dify 对话的业务逻辑
支持阻塞式和流式两种模式
"""
import json
import logging
import threading
from functools import lru_cache
from typing import List, AsyncGenerator
from sqlalchemy.orm import Session
import re

from app.models.user import User
from app.models.conversation import Conversation
from app.models.message import Message, SenderType, MessageStatus
from app.schemas.chat import (
    ConversationCreate,
    ConversationUpdate,
    ChatMessageRequest,
    ChatMessageResponse,
    MessageResponse
)
from app.providers import get_llm_provider, LLMProviderError
from app.core.exceptions import ExternalServiceError
from app.core.constants import (
    ERR_CONVERSATION_NOT_FOUND,
    MAX_CONVERSATIONS_PER_USER,
    MAX_MESSAGES_PER_CONVERSATION,
    MAX_TITLE_LENGTH,
)
from app.repositories.instances import conversation_crud, message_crud

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _get_llm():
    """懒加载 LLM Provider 单例。
    使用 lru_cache 而非模块级全局变量，使得测试中可通过 _get_llm.cache_clear() + mock 替换实现。
    """
    return get_llm_provider()


class ChatService:
    """聊天服务类"""

    _stopped_task_ids: set[str] = set()
    _stopped_task_ids_lock = threading.Lock()

    @classmethod
    def _mark_task_stopped(cls, task_id: str) -> None:
        if not task_id:
            return
        with cls._stopped_task_ids_lock:
            cls._stopped_task_ids.add(task_id)

    @classmethod
    def _consume_task_stopped(cls, task_id: str | None) -> bool:
        if not task_id:
            return False
        with cls._stopped_task_ids_lock:
            if task_id not in cls._stopped_task_ids:
                return False
            cls._stopped_task_ids.remove(task_id)
            return True
    
    @staticmethod
    def create_conversation(db: Session, user: User, data: ConversationCreate) -> Conversation:
        """
        创建新会话
        
        Args:
            db: 数据库会话
            user: 当前用户
            data: 会话创建数据
        
        Returns:
            创建的会话对象
        """
        # 使用 CRUD 基类简化创建操作
        return conversation_crud.create_with_user(
            db,
            obj_in=data,
            user_id=user.id
        )
    
    @staticmethod
    def get_user_conversations(
        db: Session, user: User,
        *, limit: int = MAX_CONVERSATIONS_PER_USER, offset: int = 0
    ) -> List[Conversation]:
        """
        获取用户的会话列表
        
        Args:
            db: 数据库会话
            user: 当前用户
            limit: 返回数量
            offset: 分页偏移
        
        Returns:
            会话列表
        """
        # 使用 CRUD 基类简化查询操作
        return conversation_crud.get_multi_by_user(
            db,
            user_id=user.id,
            order_by=Conversation.updated_at.desc(),
            limit=limit,
            offset=offset,
        )
    
    @staticmethod
    def update_conversation(
        db: Session, 
        user: User, 
        conversation_id: int, 
        data: ConversationUpdate
    ) -> Conversation:
        """
        更新会话信息（如重命名标题）
        
        Args:
            db: 数据库会话
            user: 当前用户
            conversation_id: 会话 ID
            data: 更新数据
        
        Returns:
            更新后的会话对象
        
        Raises:
            HTTPException: 如果会话不存在或无权访问
        """
        # 使用 CRUD 基类简化权限验证和更新
        conversation = conversation_crud.get_by_user_or_404(
            db,
            id=conversation_id,
            user_id=user.id,
            detail=ERR_CONVERSATION_NOT_FOUND
        )
        
        return conversation_crud.update(
            db,
            db_obj=conversation,
            obj_in=data
        )
    
    @staticmethod
    def delete_conversation(
        db: Session,
        user: User,
        conversation_id: int
    ) -> None:
        """
        删除会话及其所有消息
        
        Args:
            db: 数据库会话
            user: 当前用户
            conversation_id: 会话 ID
        
        Raises:
            HTTPException: 如果会话不存在或无权访问
        """
        # 使用 CRUD 基类简化删除操作（包含权限验证）
        # 先批量删除消息（避免 ORM cascade 逐条加载到内存）
        conversation = conversation_crud.get_by_user_or_404(
            db,
            id=conversation_id,
            user_id=user.id,
            detail=ERR_CONVERSATION_NOT_FOUND
        )
        db.query(Message).filter(Message.conversation_id == conversation_id).delete()
        db.delete(conversation)
        db.commit()
    
    @staticmethod
    def send_message(
        db: Session,
        user: User,
        request: ChatMessageRequest
    ) -> ChatMessageResponse:
        """
        发送消息并获取 AI 回复
        
        这是核心业务逻辑：
        1. 如果没有 conversation_id，创建新会话
        2. 保存用户消息
        3. 调用 Dify API
        4. 保存 AI 回复
        5. 更新会话的 dify_conversation_id
        
        Args:
            db: 数据库会话
            user: 当前用户
            request: 聊天请求
        
        Returns:
            包含用户消息和 AI 回复的响应
        
        Raises:
            HTTPException: 如果会话不存在或 Dify 调用失败
        """
        conversation = None
        
        # 1. 获取或创建会话
        if request.conversation_id:
            # 使用 CRUD 基类验证会话权限
            conversation = conversation_crud.get_by_user_or_404(
                db,
                id=request.conversation_id,
                user_id=user.id,
                detail=ERR_CONVERSATION_NOT_FOUND
            )
        else:
            # 使用首条消息生成标题
            generated_title = ChatService._generate_conversation_title(request.message)
            conversation = conversation_crud.create_with_user(
                db,
                obj_in={'title': generated_title},
                user_id=user.id,
                commit=False,
            )
        
        # 2. 不先提交，将用户消息暂存在事务中
        user_message = Message(
            conversation_id=conversation.id,
            sender=SenderType.USER,
            content=request.message,
            status=MessageStatus.COMPLETED,
        )
        db.add(user_message)
        
        # 3. 调用 LLM Provider（当前实现为 Dify）
        try:
            llm_response = _get_llm().chat(
                user_id=str(user.id),
                message=request.message,
                conversation_id=conversation.dify_conversation_id,  # 可能为 None（新会话）
                inputs={},
            )
        except LLMProviderError as e:
            # LLM 调用失败，回滚用户消息，保持数据库清洁
            db.rollback()
            raise ExternalServiceError(f"AI 服务调用失败: {e.detail}")
        
        # 4. Dify 调用成功，一起提交用户消息 + AI 回复（保持事务一致性）
        db.flush()  # 获取 user_message.id
        db.refresh(user_message)
        
        # 5. 更新会话的 dify_conversation_id（如果是新会话）
        if not conversation.dify_conversation_id and llm_response.conversation_id:
            conversation.dify_conversation_id = llm_response.conversation_id
        
        # 6. 保存 AI 回复
        assistant_message = Message(
            conversation_id=conversation.id,
            sender=SenderType.ASSISTANT,
            content=llm_response.reply_text,
            status=MessageStatus.COMPLETED,
        )
        db.add(assistant_message)
        db.commit()
        db.refresh(user_message)
        db.refresh(assistant_message)
        db.refresh(conversation)
        
        # 7. 构造响应
        return ChatMessageResponse(
            conversation_id=conversation.id,
            user_message=MessageResponse.model_validate(user_message),
            assistant_message=MessageResponse.model_validate(assistant_message)
        )
    
    @staticmethod
    def get_conversation_messages(
        db: Session,
        user: User,
        conversation_id: int,
        *,
        limit: int = MAX_MESSAGES_PER_CONVERSATION,
        offset: int = 0,
    ) -> List[Message]:
        """
        获取会话的消息历史
        
        Args:
            db: 数据库会话
            user: 当前用户
            conversation_id: 会话 ID
        
        Returns:
            消息列表
        
        Raises:
            HTTPException: 如果会话不存在或无权访问
        """
        # 使用 CRUD 基类简化权限验证
        conversation_crud.get_by_user_or_404(
            db,
            id=conversation_id,
            user_id=user.id,
            detail=ERR_CONVERSATION_NOT_FOUND
        )
        
        # 获取消息
        return message_crud.get_multi(
            db,
            filters={'conversation_id': conversation_id},
            limit=limit,
            offset=offset,
        )

    @staticmethod
    def stop_message_generation(user: User, task_id: str) -> dict:
        """停止指定流式任务。"""
        try:
            result = _get_llm().stop_chat_generation(task_id=task_id, user_id=str(user.id))
            ChatService._mark_task_stopped(task_id)
            return result
        except LLMProviderError as e:
            raise ExternalServiceError(f"停止生成失败: {e.detail}")

    @staticmethod
    def get_suggested_questions(user: User, message_id: str) -> list[str]:
        """获取某条消息的下一步建议问题。"""
        try:
            return _get_llm().get_suggested_questions(message_id=message_id, user_id=str(user.id))
        except LLMProviderError as e:
            raise ExternalServiceError(f"获取建议问题失败: {e.detail}")

    @staticmethod
    def _generate_conversation_title(message: str, max_length: int = MAX_TITLE_LENGTH) -> str:
        """
        根据首条消息生成会话标题
        
        Args:
            message: 用户消息内容
            max_length: 最大标题长度
        
        Returns:
            生成的标题
        """
        # 去掉多余的空白字符
        title = re.sub(r'\s+', ' ', message.strip())
        
        # 截取前 N 个字符
        if len(title) > max_length:
            title = title[:max_length] + "..."
        
        return title if title else "新对话"

    @staticmethod
    def _try_generate_provider_conversation_title(
        *,
        provider_conversation_id: str | None,
        user_id: str,
    ) -> str | None:
        """尝试使用 LLM Provider 的平台侧能力生成会话标题，失败时返回 None。"""
        if not provider_conversation_id:
            return None

        try:
            result = _get_llm().rename_conversation(
                conversation_id=provider_conversation_id,
                user_id=user_id,
                auto_generate=True,
            )
        except LLMProviderError as e:
            logger.warning(
                "provider conversation auto-name failed: provider_conversation_id=%s detail=%s",
                provider_conversation_id,
                e.detail,
            )
            return None

        name = result.get("name") if isinstance(result, dict) else None
        if not isinstance(name, str):
            return None
        normalized = re.sub(r'\s+', ' ', name.strip())
        return normalized or None
    
    @staticmethod
    async def send_message_stream(
        user: User,
        request: ChatMessageRequest
    ) -> AsyncGenerator[str, None]:
        """
        发送消息并以 SSE 流式返回 AI 回复（核心流式接口）

        处理流程：
        1. 获取或创建会话
        2. 保存用户消息
        3. 调用 Dify 流式 API
        4. 逐块转发给前端
        5. 流结束后保存完整的 AI 回复
        6. 更新会话的 dify_conversation_id 和 title

        注意：此方法内部自行管理 DB session，因为 StreamingResponse 的生命周期
        超出 FastAPI Depends(get_db) 的作用域——后者在路由函数返回时就关闭。

        Args:
            user: 当前用户
            request: 聊天请求

        Yields:
            SSE 格式的文本流
        """
        from app.db.session import SessionLocal
        db = SessionLocal()

        conversation = None
        is_new_conversation = False
        dify_task_id: str | None = None

        try:
            # 1. 获取或创建会话
            if request.conversation_id:
                conversation = conversation_crud.get_by_user_or_404(
                    db,
                    id=request.conversation_id,
                    user_id=user.id,
                    detail=ERR_CONVERSATION_NOT_FOUND
                )
            else:
                conversation = conversation_crud.create_with_user(
                    db,
                    obj_in={"title": None},
                    user_id=user.id,
                    commit=False,
                )
                is_new_conversation = True

            logger.info(
                "stream start: user_id=%s conversation_id=%s is_new=%s",
                user.id,
                conversation.id,
                is_new_conversation,
            )

            # 2. 保存用户消息（先 flush 获取 ID，流结束后统一 commit）
            user_message = Message(
                conversation_id=conversation.id,
                sender=SenderType.USER,
                content=request.message,
                status=MessageStatus.COMPLETED,
            )
            db.add(user_message)
            db.flush()
            db.refresh(user_message)
            # commit 后属性会过期，先把本地自增 ID 取出来备用（下发给前端做 ID 对齐）
            user_message_id = user_message.id

            # 3. 如果是新会话或标题为空/默认值，生成标题
            if is_new_conversation or not conversation.title or conversation.title == "新对话":
                conversation.title = ChatService._generate_conversation_title(request.message)
                db.flush()

            # 4. 调用 Dify 流式 API
            assistant_reply_text = ""
            dify_conversation_id = conversation.dify_conversation_id
            dify_message_id = None
            has_native_message_end = False
            interrupted_by_user = False

            try:
                # 先发送会话 ID 和标题给前端
                # 同时下发本地用户消息 ID：前端用它把乐观插入的临时消息 ID 换成真实 ID
                yield f"data: {json.dumps({'event': 'conversation_id', 'conversation_id': conversation.id, 'title': conversation.title, 'user_message_id': user_message_id})}\n\n"

                async for event_data in _get_llm().stream_chat(
                    user_id=str(user.id),
                    message=request.message,
                    conversation_id=dify_conversation_id,
                    inputs={},
                ):
                    event_type = event_data.get("event", "")
                    event_task_id = event_data.get("task_id")
                    if event_task_id:
                        dify_task_id = event_task_id
                        if ChatService._consume_task_stopped(dify_task_id):
                            interrupted_by_user = True

                    if event_type == "workflow_started":
                        yield f"data: {json.dumps(event_data)}\n\n"

                    elif event_type == "node_started":
                        yield f"data: {json.dumps(event_data)}\n\n"

                    elif event_type == "node_finished":
                        yield f"data: {json.dumps(event_data)}\n\n"

                    elif event_type == "workflow_finished":
                        data = event_data.get("data", {})
                        if "outputs" in data:
                            outputs = data.get("outputs", {})
                            if isinstance(outputs, dict):
                                for key in ["text", "result", "answer", "output", "response", "reply"]:
                                    if key in outputs and isinstance(outputs[key], str):
                                        assistant_reply_text = outputs[key]
                                        break
                                if not assistant_reply_text:
                                    for key, value in outputs.items():
                                        if isinstance(value, str) and value and not key.startswith("_"):
                                            assistant_reply_text = value
                                            break
                        yield f"data: {json.dumps(event_data)}\n\n"

                    elif event_type == "message":
                        answer = event_data.get("answer", "")
                        event_message_id = event_data.get("message_id") or event_data.get("id")
                        if event_message_id:
                            dify_message_id = event_message_id
                        if answer:
                            assistant_reply_text += answer
                        normalized = dict(event_data)
                        if event_message_id and not normalized.get("message_id"):
                            normalized["message_id"] = event_message_id
                        yield f"data: {json.dumps(normalized)}\n\n"

                    elif event_type == "message_end":
                        dify_conversation_id = event_data.get("conversation_id")
                        event_message_id = event_data.get("message_id") or event_data.get("id")
                        dify_message_id = event_message_id
                        has_native_message_end = True
                        normalized = dict(event_data)
                        if event_message_id and not normalized.get("message_id"):
                            normalized["message_id"] = event_message_id
                        yield f"data: {json.dumps(normalized)}\n\n"

                    elif event_type == "tts_message":
                        yield f"data: {json.dumps(event_data)}\n\n"

                    elif event_type == "tts_message_end":
                        yield f"data: {json.dumps(event_data)}\n\n"

                    elif event_type == "error":
                        error_msg = event_data.get("message", "未知错误")
                        yield f"data: {json.dumps({'event': 'error', 'message': error_msg})}\n\n"
                        raise LLMProviderError(500, error_msg)

                    else:
                        yield f"data: {json.dumps(event_data)}\n\n"

            except LLMProviderError as e:
                if interrupted_by_user or ChatService._consume_task_stopped(dify_task_id):
                    interrupted_by_user = True
                    logger.info(
                        "stream interrupted by stop: user_id=%s conversation_id=%s task_id=%s message_id=%s",
                        user.id,
                        conversation.id if conversation else None,
                        dify_task_id,
                        dify_message_id,
                    )
                else:
                    # LLM 调用失败，回滚未提交的用户消息
                    db.rollback()
                    logger.error(
                        "stream failed: user_id=%s conversation_id=%s task_id=%s message_id=%s detail=%s",
                        user.id,
                        conversation.id if conversation else None,
                        dify_task_id,
                        dify_message_id,
                        e.detail,
                    )
                    error_data = json.dumps({'event': 'error', 'message': f"AI 服务调用失败: {e.detail}"})
                    yield f"data: {error_data}\n\n"
                    return

            # stop 在流尾部发生但未触发 provider 异常时，仍需持久化 interrupted
            if ChatService._consume_task_stopped(dify_task_id):
                interrupted_by_user = True

            # 5. Chatflow 不发原生 message_end，补发合成终止信号
            if not has_native_message_end:
                yield f"data: {json.dumps({'event': 'message_end', 'conversation_id': conversation.id, 'task_id': dify_task_id, 'message_id': dify_message_id})}\n\n"

            # 6. 统一 commit（用户消息 + AI 回复 + 会话元数据）
            assistant_message: Message | None = None
            assistant_message_id: int | None = None
            try:
                if assistant_reply_text:
                    assistant_message = Message(
                        conversation_id=conversation.id,
                        sender=SenderType.ASSISTANT,
                        content=assistant_reply_text,
                        status=MessageStatus.INTERRUPTED if interrupted_by_user else MessageStatus.COMPLETED,
                    )
                    db.add(assistant_message)
                elif interrupted_by_user:
                    assistant_message = Message(
                        conversation_id=conversation.id,
                        sender=SenderType.ASSISTANT,
                        content="",
                        status=MessageStatus.INTERRUPTED,
                    )
                    db.add(assistant_message)

                # 先 flush 取得本地自增 ID（commit 后属性会过期，必须在 commit 前取好），
                # 供流末尾下发给前端做「临时消息 ID → 真实消息 ID」的对齐。
                if assistant_message is not None:
                    db.flush()
                    assistant_message_id = assistant_message.id

                provider_conversation_id = dify_conversation_id or conversation.dify_conversation_id
                if dify_conversation_id and not conversation.dify_conversation_id:
                    conversation.dify_conversation_id = dify_conversation_id

                provider_title = None
                if is_new_conversation and provider_conversation_id:
                    provider_title = ChatService._try_generate_provider_conversation_title(
                        provider_conversation_id=provider_conversation_id,
                        user_id=str(user.id),
                    )
                    if provider_title:
                        conversation.title = provider_title
                        yield f"data: {json.dumps({'event': 'conversation_title', 'conversation_id': conversation.id, 'title': provider_title})}\n\n"

                db.commit()

                # 下发真实消息 ID（本地 DB 自增 ID，注意不是 Dify 的 message_id）：
                # 前端据此把乐观插入的临时消息 ID 替换为服务端 ID，从而在
                # 「历史消息尚未加载完就发送消息」的场景下能按 ID 正确合并、
                # 既不会丢失服务端历史，也不会产生重复气泡。
                yield f"data: {json.dumps({'event': 'message_ids', 'conversation_id': conversation.id, 'user_message_id': user_message_id, 'assistant_message_id': assistant_message_id})}\n\n"

                logger.info(
                    "stream commit: user_id=%s conversation_id=%s task_id=%s message_id=%s reply_chars=%s",
                    user.id,
                    conversation.id,
                    dify_task_id,
                    dify_message_id,
                    len(assistant_reply_text),
                )
            except Exception as e:
                logger.error("保存 AI 回复到数据库失败: %s", e, exc_info=True)
                db.rollback()
                yield f"data: {json.dumps({'event': 'db_error', 'message': '对话未保存，请稍后刷新重试'})}\n\n"

        finally:
            db.close()
