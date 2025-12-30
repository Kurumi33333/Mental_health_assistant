"""
聊天服务
处理会话、消息、Dify 对话的业务逻辑
支持阻塞式和流式两种模式
"""
from typing import List, AsyncGenerator
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
import re

from app.models.user import User
from app.models.conversation import Conversation
from app.models.message import Message, SenderType
from app.schemas.chat import (
    ConversationCreate,
    ConversationUpdate,
    ChatMessageRequest,
    ChatMessageResponse,
    MessageResponse
)
from app.services.dify_client import dify_client, DifyAPIException
from app.services.repository import get_by_id, create, update, delete


class ChatService:
    """聊天服务类"""
    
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
        conversation = Conversation(
            user_id=user.id,
            title=data.title  # 不设默认标题，让首次发消息时自动生成
        )
        
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        
        return conversation
    
    @staticmethod
    def get_user_conversations(db: Session, user: User) -> List[Conversation]:
        """
        获取用户的所有会话
        
        Args:
            db: 数据库会话
            user: 当前用户
        
        Returns:
            会话列表
        """
        conversations = db.query(Conversation)\
            .filter(Conversation.user_id == user.id)\
            .order_by(Conversation.updated_at.desc())\
            .all()
        
        return conversations
    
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
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user.id
        ).first()
        
        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="会话不存在或无权访问"
            )
        
        # 更新标题
        conversation.title = data.title
        db.commit()
        db.refresh(conversation)
        
        return conversation
    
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
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user.id
        ).first()
        
        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="会话不存在或无权访问"
            )
        
        # 删除会话（由于设置了级联删除，相关消息会自动删除）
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
            # 验证会话是否存在且属于当前用户
            conversation = db.query(Conversation).filter(
                Conversation.id == request.conversation_id,
                Conversation.user_id == user.id
            ).first()
            
            if not conversation:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="会话不存在或无权访问"
                )
        else:
            # 创建新会话
            conversation = Conversation(
                user_id=user.id,
                title="新对话"  # 后续可以根据首条消息自动生成标题
            )
            db.add(conversation)
            db.commit()
            db.refresh(conversation)
        
        # 2. 保存用户消息
        user_message = Message(
            conversation_id=conversation.id,
            sender=SenderType.USER,
            content=request.message
        )
        db.add(user_message)
        db.commit()
        db.refresh(user_message)
        
        # 3. 调用 Dify API
        try:
            dify_response = dify_client.send_chat_message(
                user_id=str(user.id),
                message=request.message,
                conversation_id=conversation.dify_conversation_id,  # 可能为 None（新会话）
                inputs={},  # 当前不传额外参数
                response_mode="blocking"
            )
        except DifyAPIException as e:
            # Dify 调用失败，记录错误并返回
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"AI 服务调用失败: {e.detail}"
            )
        
        # 4. 更新会话的 dify_conversation_id（如果是新会话）
        if not conversation.dify_conversation_id and dify_response.conversation_id:
            conversation.dify_conversation_id = dify_response.conversation_id
            db.commit()
            db.refresh(conversation)
        
        # 5. 保存 AI 回复
        assistant_message = Message(
            conversation_id=conversation.id,
            sender=SenderType.ASSISTANT,
            content=dify_response.reply_text
        )
        db.add(assistant_message)
        db.commit()
        db.refresh(assistant_message)
        
        # 6. 构造响应
        return ChatMessageResponse(
            conversation_id=conversation.id,
            dify_conversation_id=conversation.dify_conversation_id,
            user_message=MessageResponse.model_validate(user_message),
            assistant_message=MessageResponse.model_validate(assistant_message)
        )
    
    @staticmethod
    def get_conversation_messages(
        db: Session,
        user: User,
        conversation_id: int
    ) -> List[Message]:
        """
        获取会话的所有消息
        
        Args:
            db: 数据库会话
            user: 当前用户
            conversation_id: 会话 ID
        
        Returns:
            消息列表
        
        Raises:
            HTTPException: 如果会话不存在或无权访问
        """
        # 验证会话归属
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user.id
        ).first()
        
        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="会话不存在或无权访问"
            )
        
        # 获取消息
        messages = db.query(Message)\
            .filter(Message.conversation_id == conversation_id)\
            .order_by(Message.created_at.asc())\
            .all()
        
        return messages    
    @staticmethod
    def _generate_conversation_title(message: str, max_length: int = 20) -> str:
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
    async def send_message_stream(
        db: Session,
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
        
        Args:
            db: 数据库会话
            user: 当前用户
            request: 聊天请求
        
        Yields:
            SSE 格式的文本流
        
        Raises:
            HTTPException: 如果会话不存在或 Dify 调用失败
        """
        conversation = None
        is_new_conversation = False
        
        # 1. 获取或创建会话
        if request.conversation_id:
            # 验证会话是否存在且属于当前用户
            conversation = db.query(Conversation).filter(
                Conversation.id == request.conversation_id,
                Conversation.user_id == user.id
            ).first()
            
            if not conversation:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="会话不存在或无权访问"
                )
        else:
            # 创建新会话（标题暂时留空，后面根据首条消息生成）
            conversation = Conversation(
                user_id=user.id,
                title=None
            )
            db.add(conversation)
            db.commit()
            db.refresh(conversation)
            is_new_conversation = True
        
        # 2. 保存用户消息
        user_message = Message(
            conversation_id=conversation.id,
            sender=SenderType.USER,
            content=request.message
        )
        db.add(user_message)
        db.commit()
        db.refresh(user_message)
        
        # 3. 如果是新会话或标题为空/默认值，生成标题
        if is_new_conversation or not conversation.title or conversation.title == "新对话":
            conversation.title = ChatService._generate_conversation_title(request.message)
            db.commit()
            db.refresh(conversation)
            print(f"[DEBUG] Generated title: '{conversation.title}' for conversation {conversation.id}")
        
        # 4. 调用 Dify 流式 API
        assistant_reply_text = ""  # 累积 AI 回复内容
        dify_conversation_id = conversation.dify_conversation_id
        dify_message_id = None
        
        try:
            # 先发送会话 ID 和标题给前端
            import json
            yield f"data: {json.dumps({'event': 'conversation_id', 'conversation_id': conversation.id, 'title': conversation.title})}\n\n"
            
            async for event_data in dify_client.send_chat_message_stream(
                user_id=str(user.id),
                message=request.message,
                conversation_id=dify_conversation_id,
                inputs={}
            ):
                event_type = event_data.get("event", "")
                
                # 处理不同类型的事件
                # 根据 Dify API 文档支持所有事件类型
                
                if event_type == "workflow_started":
                    # 工作流开始
                    yield f"data: {json.dumps(event_data)}\n\n"
                
                elif event_type == "node_started":
                    # 节点开始执行
                    yield f"data: {json.dumps(event_data)}\n\n"
                
                elif event_type == "node_finished":
                    # 节点执行完成，只转发事件，不提取文本
                    # 避免累积中间节点的调试信息
                    yield f"data: {json.dumps(event_data)}\n\n"
                
                elif event_type == "workflow_finished":
                    # 工作流执行完成，提取最终输出
                    data = event_data.get("data", {})
                    
                    # 从 outputs 中提取最终文本
                    if "outputs" in data:
                        outputs = data.get("outputs", {})
                        if isinstance(outputs, dict):
                            # 打印调试信息
                            print(f"[DEBUG] Workflow outputs keys: {list(outputs.keys())}")
                            
                            # 优先查找常见的输出字段
                            for key in ["text", "result", "answer", "output", "response", "reply"]:
                                if key in outputs and isinstance(outputs[key], str):
                                    assistant_reply_text = outputs[key]
                                    print(f"[DEBUG] Found reply in '{key}' field")
                                    break
                            
                            # 如果没有找到，取最后一个非系统字段的字符串值
                            if not assistant_reply_text:
                                for key, value in outputs.items():
                                    # 跳过系统字段和空值
                                    if isinstance(value, str) and value and not key.startswith("_"):
                                        assistant_reply_text = value
                                        print(f"[DEBUG] Using field '{key}' as fallback")
                    
                    yield f"data: {json.dumps(event_data)}\n\n"
                
                elif event_type == "message":
                    # Chat 应用：AI 回复的内容增量（最重要的事件）
                    answer = event_data.get("answer", "")
                    if answer:
                        assistant_reply_text += answer
                    
                    # 转发给前端（保持原始事件数据）
                    yield f"data: {json.dumps(event_data)}\n\n"
                
                elif event_type == "message_end":
                    # 消息流结束，获取完整的元数据
                    dify_conversation_id = event_data.get("conversation_id")
                    dify_message_id = event_data.get("id")
                    
                    # 转发结束事件（包含所有元数据）
                    yield f"data: {json.dumps(event_data)}\n\n"
                
                elif event_type == "tts_message":
                    # TTS 音频消息块
                    yield f"data: {json.dumps(event_data)}\n\n"
                
                elif event_type == "tts_message_end":
                    # TTS 音频消息结束
                    yield f"data: {json.dumps(event_data)}\n\n"
                
                elif event_type == "error":
                    # 错误事件
                    error_msg = event_data.get("message", "未知错误")
                    yield f"data: {json.dumps({'event': 'error', 'message': error_msg})}\n\n"
                    raise DifyAPIException(500, error_msg)
                
                else:
                    # 其他未知事件也转发（保持兼容性）
                    yield f"data: {json.dumps(event_data)}\n\n"
        
        except DifyAPIException as e:
            # Dify 调用失败
            error_data = json.dumps({'event': 'error', 'message': f"AI 服务调用失败: {e.detail}"})
            yield f"data: {error_data}\n\n"
            return
        
        # 5. 保存 AI 回复到数据库
        if assistant_reply_text:
            assistant_message = Message(
                conversation_id=conversation.id,
                sender=SenderType.ASSISTANT,
                content=assistant_reply_text
            )
            db.add(assistant_message)
            db.commit()
        
        # 6. 更新会话的 dify_conversation_id
        if dify_conversation_id and not conversation.dify_conversation_id:
            conversation.dify_conversation_id = dify_conversation_id
            db.commit()