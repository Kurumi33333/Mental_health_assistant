"""
Dify LLM Provider

封装 Dify API 的具体实现，实现 LLMProvider 接口。
Dify 同时支持 Chat 应用（/v1/chat-messages）和
Chatflow 应用（/v1/workflows/run），自动检测并切换。
"""
import httpx
import json
from typing import Optional, Dict, Any, AsyncGenerator

from app.core.config import get_settings
from app.providers.base import LLMProvider, LLMProviderError, ChatResponse

settings = get_settings()


# ============================================================
#  Dify 专用异常（继承 LLMProviderError，对外透明）
# ============================================================

class DifyAPIException(LLMProviderError):
    """Dify API 调用异常（LLMProviderError 的具体实现）"""

    def __repr__(self) -> str:
        return f"DifyAPIException(status_code={self.status_code}, detail={self.detail!r})"


# ============================================================
#  底层 HTTP 客户端
# ============================================================

class DifyClient:
    """
    Dify API 底层 HTTP 客户端

    职责：与 Dify API 进行 HTTP 通信。
    业务逻辑请使用上层的 DifyProvider。
    """

    def __init__(
        self,
        api_key: str = settings.DIFY_API_KEY,
        base_url: str = settings.DIFY_BASE_URL,
        timeout: int = settings.DIFY_TIMEOUT,
    ):
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    # ---- 阻塞式 ----

    def send_chat_message(
        self,
        *,
        user_id: str,
        message: str,
        conversation_id: Optional[str] = None,
        inputs: Optional[Dict[str, Any]] = None,
        response_mode: str = "blocking",
    ) -> Dict[str, Any]:
        """发送聊天消息（阻塞），返回原始响应 JSON。"""
        url = f"{self.base_url}/v1/chat-messages"
        payload: Dict[str, Any] = {
            "inputs": inputs or {},
            "query": message,
            "response_mode": response_mode,
            "user": str(user_id),
        }
        if conversation_id:
            payload["conversation_id"] = conversation_id

        try:
            with httpx.Client(timeout=self.timeout) as client:
                response = client.post(url, json=payload, headers=self.headers)
                if response.status_code != 200:
                    error_detail = response.text
                    try:
                        error_detail = response.json().get("message", error_detail)
                    except (json.JSONDecodeError, ValueError):
                        pass
                    raise DifyAPIException(response.status_code, error_detail)
                return response.json()
        except httpx.TimeoutException:
            raise DifyAPIException(408, "Dify API 请求超时")
        except httpx.RequestError as e:
            raise DifyAPIException(500, f"Dify API 请求失败: {str(e)}")

    # ---- 流式 ----

    async def stream_chat_message(
        self,
        *,
        user_id: str,
        message: str,
        conversation_id: Optional[str] = None,
        inputs: Optional[Dict[str, Any]] = None,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """
        发送聊天消息（流式）。
        自动检测 Chat / Chatflow 应用：先尝试 Chat API，失败则回退到 Workflow API。
        """
        try:
            async for event in self._try_chat_api(user_id, message, conversation_id, inputs):
                yield event
            return
        except DifyAPIException as chat_error:
            if chat_error.status_code == 401:
                raise
            if chat_error.status_code in [404, 405]:
                try:
                    async for event in self._try_workflow_api(user_id, message, inputs):
                        yield event
                    return
                except DifyAPIException:
                    raise chat_error
            else:
                raise

    async def _stream_post(
        self,
        url: str,
        payload: Dict[str, Any],
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """共享 HTTP POST + SSE 逐行读取逻辑。"""
        async with httpx.AsyncClient(timeout=httpx.Timeout(self.timeout, connect=10.0)) as client:
            async with client.stream("POST", url, json=payload, headers=self.headers) as response:
                if response.status_code != 200:
                    raw = await response.aread()
                    try:
                        error_detail = json.loads(raw).get("message", raw.decode())
                    except (json.JSONDecodeError, ValueError):
                        error_detail = raw.decode()
                    raise DifyAPIException(response.status_code, error_detail)
                async for line in response.aiter_lines():
                    line = line.strip()
                    if not line or line.startswith(":"):
                        continue
                    if line.startswith("data: "):
                        try:
                            yield json.loads(line[6:])
                        except json.JSONDecodeError:
                            continue

    async def _try_chat_api(
        self,
        user_id: str,
        message: str,
        conversation_id: Optional[str],
        inputs: Optional[Dict[str, Any]],
    ) -> AsyncGenerator[Dict[str, Any], None]:
        payload: Dict[str, Any] = {
            "inputs": inputs or {},
            "query": message,
            "response_mode": "streaming",
            "user": str(user_id),
        }
        if conversation_id:
            payload["conversation_id"] = conversation_id
        async for event in self._stream_post(f"{self.base_url}/v1/chat-messages", payload):
            yield event

    async def _try_workflow_api(
        self,
        user_id: str,
        message: str,
        inputs: Optional[Dict[str, Any]],
    ) -> AsyncGenerator[Dict[str, Any], None]:
        workflow_inputs = dict(inputs or {})
        if "query" not in workflow_inputs:
            workflow_inputs["query"] = message
        payload: Dict[str, Any] = {
            "inputs": workflow_inputs,
            "response_mode": "streaming",
            "user": str(user_id),
        }
        async for event in self._stream_post(f"{self.base_url}/v1/workflows/run", payload):
            yield event


# ============================================================
#  LLMProvider 实现
# ============================================================

class DifyProvider(LLMProvider):
    """
    基于 Dify 的 LLMProvider 实现。

    将 DifyClient 的原始 API 适配为 LLMProvider 接口，
    业务层（chat_service）只依赖 LLMProvider 抽象。
    """

    def __init__(self, client: Optional[DifyClient] = None):
        self._client = client or DifyClient()

    # ---- 同步 ----

    def chat(
        self,
        *,
        user_id: str,
        message: str,
        conversation_id: Optional[str] = None,
        inputs: Optional[Dict[str, Any]] = None,
    ) -> ChatResponse:
        raw = self._client.send_chat_message(
            user_id=user_id,
            message=message,
            conversation_id=conversation_id,
            inputs=inputs,
            response_mode="blocking",
        )
        return ChatResponse(
            reply_text=raw.get("answer", ""),
            conversation_id=raw.get("conversation_id"),
            message_id=raw.get("message_id"),
            raw_data=raw,
        )

    # ---- 流式 ----

    async def stream_chat(
        self,
        *,
        user_id: str,
        message: str,
        conversation_id: Optional[str] = None,
        inputs: Optional[Dict[str, Any]] = None,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        async for event in self._client.stream_chat_message(
            user_id=user_id,
            message=message,
            conversation_id=conversation_id,
            inputs=inputs,
        ):
            yield event


# ============================================================
#  单例工厂
# ============================================================

_dify_provider: "DifyProvider | None" = None


def get_dify_provider() -> DifyProvider:
    """获取 DifyProvider 单例（懒加载）。"""
    global _dify_provider
    if _dify_provider is None:
        _dify_provider = DifyProvider()
    return _dify_provider
