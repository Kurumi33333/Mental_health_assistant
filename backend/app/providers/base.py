"""
LLM Provider 抽象基类

定义业务层（chat_service）与具体 AI 平台之间的契约。
当需要切换 AI 平台（Dify → OpenAI 直接调用 / 其他平台）时，
只需新建一个实现类并修改 __init__.py 中的 get_llm_provider()，
无需改动任何业务逻辑。
"""
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Optional, Dict, Any, AsyncGenerator


# ============================================================
#  平台无关的数据结构
# ============================================================

@dataclass
class ChatResponse:
    """LLM 同步聊天响应（平台无关）"""
    reply_text: str
    conversation_id: Optional[str] = None
    message_id: Optional[str] = None
    raw_data: Dict[str, Any] = field(default_factory=dict)


class LLMProviderError(Exception):
    """LLM Provider 调用异常（平台无关）"""

    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(f"LLM Provider Error [{status_code}]: {detail}")


# ============================================================
#  抽象接口
# ============================================================

class LLMProvider(ABC):
    """
    LLM 服务提供者抽象基类

    实现者需要提供两种调用模式：
    - chat()        : 阻塞/同步调用，适用于非流式场景
    - stream_chat() : 异步流式调用，yield 原始 SSE 事件字典

    SSE 事件字典的 key 约定（各平台 Provider 负责归一化）：
        event         : 事件类型（"message" / "message_end" / "error" 等）
        answer        : 本次增量文本（"message" 事件）
        conversation_id: 平台侧会话 ID
    """

    @abstractmethod
    def chat(
        self,
        *,
        user_id: str,
        message: str,
        conversation_id: Optional[str] = None,
        inputs: Optional[Dict[str, Any]] = None,
    ) -> ChatResponse:
        """
        阻塞式聊天

        Args:
            user_id         : 业务系统的用户唯一标识
            message         : 用户消息内容
            conversation_id : 平台侧会话 ID（新会话传 None）
            inputs          : 传递给平台的额外变量（可选）

        Returns:
            ChatResponse

        Raises:
            LLMProviderError: 调用失败时
        """
        ...

    @abstractmethod
    async def stream_chat(
        self,
        *,
        user_id: str,
        message: str,
        conversation_id: Optional[str] = None,
        inputs: Optional[Dict[str, Any]] = None,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """
        异步流式聊天

        Args:
            user_id         : 业务系统的用户唯一标识
            message         : 用户消息内容
            conversation_id : 平台侧会话 ID（新会话传 None）
            inputs          : 传递给平台的额外变量（可选）

        Yields:
            解析后的 SSE 事件字典

        Raises:
            LLMProviderError: 调用失败时
        """
        ...

    @abstractmethod
    def stop_chat_generation(
        self,
        *,
        task_id: str,
        user_id: str,
    ) -> Dict[str, Any]:
        """
        停止指定任务的流式生成。

        Args:
            task_id: 流式任务 ID
            user_id: 业务系统用户 ID

        Returns:
            平台返回结果（通常包含 result 字段）

        Raises:
            LLMProviderError: 调用失败时
        """
        ...

    @abstractmethod
    def get_suggested_questions(
        self,
        *,
        message_id: str,
        user_id: str,
    ) -> list[str]:
        """
        获取某条消息的下一步建议问题。

        Args:
            message_id: 消息 ID
            user_id: 业务系统用户 ID

        Returns:
            建议问题列表

        Raises:
            LLMProviderError: 调用失败时
        """
        ...

    def rename_conversation(
        self,
        *,
        conversation_id: str,
        user_id: str,
        name: Optional[str] = None,
        auto_generate: bool = True,
    ) -> Dict[str, Any]:
        """
        重命名平台侧会话，或让平台根据上下文自动生成会话名。

        默认实现表示当前 Provider 不支持该能力，业务层可捕获后降级。
        """
        raise LLMProviderError(501, "当前 LLM Provider 不支持会话命名")
