"""
LLM Providers 包

业务层通过 get_llm_provider() 获取当前配置的 LLM 服务，
无需感知底层使用的具体平台。

切换 AI 平台只需修改 get_llm_provider() 的返回值。
"""
from app.providers.base import LLMProvider, LLMProviderError, ChatResponse
from app.providers.dify import DifyProvider, DifyAPIException, get_dify_provider


def get_llm_provider() -> LLMProvider:
    """
    获取当前配置的 LLM Provider 实例。

    目前使用 Dify。如需切换平台，只改此函数即可：
        return get_openai_provider()
        return get_azure_openai_provider()
    """
    return get_dify_provider()


__all__ = [
    "LLMProvider",
    "LLMProviderError",
    "ChatResponse",
    "DifyProvider",
    "DifyAPIException",
    "get_llm_provider",
]
