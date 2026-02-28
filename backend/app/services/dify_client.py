"""
Dify API 客户端
封装对 Dify API 的调用，支持阻塞式和流式响应
"""
import httpx
import json
from typing import Optional, Dict, Any, AsyncGenerator
from app.core.config import get_settings

settings = get_settings()


class DifyAPIException(Exception):
    """Dify API 调用异常"""
    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(f"Dify API Error [{status_code}]: {detail}")


class DifyChatResponse:
    """Dify 聊天响应封装"""
    def __init__(self, data: Dict[str, Any]):
        self.raw_data = data
        self.reply_text = data.get("answer", "")
        self.conversation_id = data.get("conversation_id")
        self.message_id = data.get("message_id")
    
    def __repr__(self):
        return f"<DifyChatResponse(conversation_id={self.conversation_id}, reply_length={len(self.reply_text)})>"


class DifyClient:
    """Dify API 客户端"""
    
    def __init__(
        self, 
        api_key: str = settings.DIFY_API_KEY,
        base_url: str = settings.DIFY_BASE_URL,
        timeout: int = settings.DIFY_TIMEOUT
    ):
        """
        初始化 Dify 客户端
        
        Args:
            api_key: Dify API Key
            base_url: Dify API 基础 URL
            timeout: 请求超时时间（秒）
        """
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        
        # 构建请求头
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
    
    def send_chat_message(
        self,
        *,
        user_id: str,
        message: str,
        conversation_id: Optional[str] = None,
        inputs: Optional[Dict[str, Any]] = None,
        response_mode: str = "blocking"
    ) -> DifyChatResponse:
        """
        发送聊天消息到 Dify
        
        Args:
            user_id: 用户唯一标识（业务系统的 user.id）
            message: 用户消息内容
            conversation_id: Dify 会话 ID（新会话时传 None）
            inputs: 传递给 Dify 应用的变量（可选）
            response_mode: 响应模式，'blocking' 或 'streaming'
        
        Returns:
            DifyChatResponse 对象
        
        Raises:
            DifyAPIException: 当 API 调用失败时
        """
        url = f"{self.base_url}/v1/chat-messages"
        
        # 构建请求体
        payload = {
            "inputs": inputs or {},
            "query": message,
            "response_mode": response_mode,
            "user": str(user_id),  # 确保是字符串
        }
        
        # 如果有 conversation_id，加入请求
        if conversation_id:
            payload["conversation_id"] = conversation_id
        
        try:
            with httpx.Client(timeout=self.timeout) as client:
                response = client.post(url, json=payload, headers=self.headers)
                
                # 检查响应状态
                if response.status_code != 200:
                    error_detail = response.text
                    try:
                        error_json = response.json()
                        error_detail = error_json.get("message", error_detail)
                    except (json.JSONDecodeError, ValueError):
                        pass
                    raise DifyAPIException(response.status_code, error_detail)
                
                # 解析响应
                data = response.json()
                return DifyChatResponse(data)
        
        except httpx.TimeoutException:
            raise DifyAPIException(408, "Dify API 请求超时")
        except httpx.RequestError as e:
            raise DifyAPIException(500, f"Dify API 请求失败: {str(e)}")
    
    async def send_chat_message_stream(
        self,
        *,
        user_id: str,
        message: str,
        conversation_id: Optional[str] = None,
        inputs: Optional[Dict[str, Any]] = None,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """
        发送聊天消息到 Dify（流式响应）
        
        支持 Chat 应用和 Chatflow 应用：
        - Chat 应用使用 /v1/chat-messages 端点
        - Chatflow 应用使用 /v1/workflows/run 端点
        
        自动检测应用类型：先尝试 Chat API，失败则尝试 Workflow API
        
        Args:
            user_id: 用户唯一标识（业务系统的 user.id）
            message: 用户消息内容
            conversation_id: Dify 会话 ID（新会话时传 None）
            inputs: 传递给 Dify 应用的变量（可选）
        
        Yields:
            解析后的 SSE 事件字典
        
        Raises:
            DifyAPIException: 当 API 调用失败时
        """
        # 首先尝试 Chat API
        try:
            async for event in self._try_chat_api(user_id, message, conversation_id, inputs):
                yield event
            return
        except DifyAPIException as chat_error:
            # 如果是认证错误，直接抛出
            if chat_error.status_code == 401:
                raise
            
            # 如果是 404/405，可能是 Chatflow 应用，尝试 Workflow API
            if chat_error.status_code in [404, 405]:
                try:
                    async for event in self._try_workflow_api(user_id, message, inputs):
                        yield event
                    return
                except DifyAPIException:
                    # Workflow API 也失败，抛出原始错误
                    raise chat_error
            else:
                raise
    
    async def _try_chat_api(
        self,
        user_id: str,
        message: str,
        conversation_id: Optional[str],
        inputs: Optional[Dict[str, Any]]
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """尝试使用 Chat API"""
        url = f"{self.base_url}/v1/chat-messages"
        
        payload = {
            "inputs": inputs or {},
            "query": message,
            "response_mode": "streaming",
            "user": str(user_id),
        }
        
        if conversation_id:
            payload["conversation_id"] = conversation_id
        
        async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
            async with client.stream(
                "POST", 
                url, 
                json=payload, 
                headers=self.headers
            ) as response:
                if response.status_code != 200:
                    error_detail = await response.aread()
                    try:
                        error_json = json.loads(error_detail)
                        error_detail = error_json.get("message", error_detail.decode())
                    except:
                        error_detail = error_detail.decode()
                    raise DifyAPIException(response.status_code, error_detail)
                
                # 逐行读取 SSE 流
                async for line in response.aiter_lines():
                    line = line.strip()
                    
                    if not line or line.startswith(":"):
                        continue
                    
                    if line.startswith("data: "):
                        data_str = line[6:]
                        
                        try:
                            data = json.loads(data_str)
                            yield data
                        except json.JSONDecodeError:
                            continue
    
    async def _try_workflow_api(
        self,
        user_id: str,
        message: str,
        inputs: Optional[Dict[str, Any]]
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """尝试使用 Workflow API (Chatflow 应用)"""
        url = f"{self.base_url}/v1/workflows/run"
        
        # Chatflow 需要在 inputs 中传递 query
        workflow_inputs = inputs or {}
        if "query" not in workflow_inputs:
            workflow_inputs["query"] = message
        
        payload = {
            "inputs": workflow_inputs,
            "response_mode": "streaming",
            "user": str(user_id),
        }
        
        async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
            async with client.stream(
                "POST", 
                url, 
                json=payload, 
                headers=self.headers
            ) as response:
                if response.status_code != 200:
                    error_detail = await response.aread()
                    try:
                        error_json = json.loads(error_detail)
                        error_detail = error_json.get("message", error_detail.decode())
                    except:
                        error_detail = error_detail.decode()
                    raise DifyAPIException(response.status_code, error_detail)
                
                # 逐行读取 SSE 流
                async for line in response.aiter_lines():
                    line = line.strip()
                    
                    if not line or line.startswith(":"):
                        continue
                    
                    if line.startswith("data: "):
                        data_str = line[6:]
                        
                        try:
                            data = json.loads(data_str)
                            yield data
                        except json.JSONDecodeError:
                            continue


# 延迟初始化单例（避免模块导入时即读取配置，干扰测试和多环境部署）
_dify_client_instance: "DifyClient | None" = None


def get_dify_client() -> "DifyClient":
    """获取 DifyClient 单例（懒加载）"""
    global _dify_client_instance
    if _dify_client_instance is None:
        _dify_client_instance = DifyClient()
    return _dify_client_instance


# 向后兼容：保持 dify_client 属性可用
class _LazyDifyClient:
    """透明代理，第一次访问时才创建真实客户端"""
    def __getattr__(self, name):
        return getattr(get_dify_client(), name)


dify_client = _LazyDifyClient()
