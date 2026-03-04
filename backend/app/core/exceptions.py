"""
领域异常体系

Service 层只抛出这些领域异常，不依赖 HTTP 层。
API 层统一通过 main.py 中的异常处理器将领域异常映射为 HTTP 响应。
"""
from typing import Optional


class AppError(Exception):
    """应用层基础异常"""
    def __init__(self, message: str, detail: Optional[str] = None):
        self.message = message
        self.detail = detail or message
        super().__init__(self.message)


class AuthenticationError(AppError):
    """
    认证失败异常
    场景：密码错误、邮箱不存在
    映射：HTTP 401 Unauthorized
    """
    pass


class ForbiddenError(AppError):
    """
    权限不足异常
    场景：账户被禁用、无操作资源的权限
    映射：HTTP 403 Forbidden
    """
    pass


# 向后兼容别名（避免遮蔽内置 PermissionError）
PermissionError_ = ForbiddenError


class NotFoundError(AppError):
    """
    资源不存在异常
    场景：查询不存在的量表、会话、用户
    映射：HTTP 404 Not Found
    """
    pass


class ConflictError(AppError):
    """
    唯一约束冲突异常
    场景：邮箱已注册、会话名称重复
    映射：HTTP 409 Conflict
    """
    pass


class DomainValidationError(AppError):
    """
    业务校验失败异常（区别于 Pydantic 的输入格式校验）
    场景：答案数量不匹配、答案值超出范围
    映射：HTTP 422 Unprocessable Entity
    """
    pass


class ExternalServiceError(AppError):
    """
    外部服务调用失败异常
    场景：LLM Provider（Dify）调用失败
    映射：HTTP 502 Bad Gateway
    """
    pass
