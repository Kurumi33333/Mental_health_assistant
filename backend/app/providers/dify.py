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

    def stop_chat_message_generation(self, *, task_id: str, user_id: str) -> Dict[str, Any]:
        """停止指定任务的生成。"""
        url = f"{self.base_url}/v1/chat-messages/{task_id}/stop"
        payload = {"user": str(user_id)}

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
            raise DifyAPIException(408, "Dify 停止生成请求超时")
        except httpx.RequestError as e:
            raise DifyAPIException(500, f"Dify 停止生成请求失败: {str(e)}")

    def get_next_suggested_questions(self, *, message_id: str, user_id: str) -> list[str]:
        """获取下一步建议问题列表。"""
        url = f"{self.base_url}/v1/messages/{message_id}/suggested"
        params = {"user": str(user_id)}

        try:
            with httpx.Client(timeout=self.timeout) as client:
                response = client.get(url, params=params, headers=self.headers)
                if response.status_code != 200:
                    error_detail = response.text
                    try:
                        error_detail = response.json().get("message", error_detail)
                    except (json.JSONDecodeError, ValueError):
                        pass

                    # Dify 关闭 Suggested Questions 功能时，返回空列表而非抛错，
                    # 保证前端 UI 优雅降级且不产生 502 噪音。
                    normalized = str(error_detail).lower()
                    if "suggested questions is disabled" in normalized:
                        return []

                    raise DifyAPIException(response.status_code, error_detail)

                data = response.json()
                questions = data.get("data", [])
                if not isinstance(questions, list):
                    return []
                return [q for q in questions if isinstance(q, str)]
        except httpx.TimeoutException:
            raise DifyAPIException(408, "Dify 获取建议问题请求超时")
        except httpx.RequestError as e:
            raise DifyAPIException(500, f"Dify 获取建议问题请求失败: {str(e)}")

    def rename_conversation(
        self,
        *,
        conversation_id: str,
        user_id: str,
        name: Optional[str] = None,
        auto_generate: bool = True,
    ) -> Dict[str, Any]:
        """重命名 Dify 会话，支持由 Dify 自动生成会话名。"""
        url = f"{self.base_url}/v1/conversations/{conversation_id}/name"
        payload: Dict[str, Any] = {
            "auto_generate": auto_generate,
            "user": str(user_id),
        }
        if name is not None:
            payload["name"] = name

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
            raise DifyAPIException(408, "Dify 会话命名请求超时")
        except httpx.RequestError as e:
            raise DifyAPIException(500, f"Dify 会话命名请求失败: {str(e)}")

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

    def stop_chat_generation(
        self,
        *,
        task_id: str,
        user_id: str,
    ) -> Dict[str, Any]:
        return self._client.stop_chat_message_generation(task_id=task_id, user_id=user_id)

    def get_suggested_questions(
        self,
        *,
        message_id: str,
        user_id: str,
    ) -> list[str]:
        return self._client.get_next_suggested_questions(message_id=message_id, user_id=user_id)

    def rename_conversation(
        self,
        *,
        conversation_id: str,
        user_id: str,
        name: Optional[str] = None,
        auto_generate: bool = True,
    ) -> Dict[str, Any]:
        return self._client.rename_conversation(
            conversation_id=conversation_id,
            user_id=user_id,
            name=name,
            auto_generate=auto_generate,
        )


# ============================================================
#  单例工厂
# ============================================================


def get_dify_provider() -> DifyProvider:
    """创建 DifyProvider 实例。单例缓存由上层 chat_service._get_llm() 的 lru_cache 负责。"""
    return DifyProvider()
