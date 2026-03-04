"""
[已迁移] Dify 客户端 → app.providers.dify

此模块保留为向后兼容垫片，新代码请直接使用：
    from app.providers import get_llm_provider, LLMProviderError
    from app.providers.dify import DifyAPIException, DifyProvider
"""
import warnings

warnings.warn(
    "app.services.dify_client 已弃用，请使用 app.providers.dify",
    DeprecationWarning,
    stacklevel=2,
)

# 向后兼容：重新导出，老代码无需修改
from app.providers.dify import (  # noqa: F401
    DifyAPIException,
    DifyClient,
    DifyProvider,
    get_dify_provider,
)
from app.providers.base import LLMProviderError  # noqa: F401

# 懒加载单例（兼容旧导入：from app.services.dify_client import dify_client）
from app.providers.dify import get_dify_provider as _get


class _LazyDifyClient:
    """透明代理，第一次访问时才创建真实客户端（仅用于向后兼容）"""

    def __getattr__(self, name):
        return getattr(_get()._client, name)


dify_client = _LazyDifyClient()
