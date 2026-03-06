"""
输入验证工具库
提供统一的字段验证函数：邮箱、密码强度、用户名、标题等。
"""
from typing import Optional
import re

from app.core.exceptions import DomainValidationError


class ValidationError(DomainValidationError):
    """统一的输入验证错误（继承领域异常，统一走 422）"""

    def __init__(self, detail: str):
        super().__init__(message=detail)


def validate_email(email: str) -> None:
    """
    验证邮箱格式

    Raises:
        ValidationError: 格式无效时
    """
    from email_validator import validate_email as _validate, EmailNotValidError
    if not email:
        raise ValidationError("邮箱格式无效")
    if len(email) > 255:
        raise ValidationError("邮箱长度不能超过 255 个字符")
    try:
        _validate(email, check_deliverability=False)
    except EmailNotValidError:
        raise ValidationError("邮箱格式无效")


def validate_password(password: str, min_length: int = 8) -> None:
    """
    验证密码强度（长度 + 复杂性）

    Raises:
        ValidationError: 不符合要求时
    """
    if not password:
        raise ValidationError("密码不能为空")
    if len(password) < min_length:
        raise ValidationError(f"密码长度至少需要 {min_length} 个字符")
    if len(password) > 128:
        raise ValidationError("密码长度不能超过 128 个字符")

    has_upper = any(c.isupper() for c in password)
    has_lower = any(c.islower() for c in password)
    has_digit = any(c.isdigit() for c in password)
    if not (has_upper and has_lower and has_digit):
        raise ValidationError("密码必须包含大小写字母和数字")


def validate_name(name: Optional[str], min_length: int = 2, max_length: int = 100) -> None:
    """
    验证用户名/昵称（允许为空/None）

    Raises:
        ValidationError: 不符合要求时
    """
    if name is None or name == "":
        return
    name = name.strip()
    if len(name) < min_length:
        raise ValidationError(f"名字长度至少需要 {min_length} 个字符")
    if len(name) > max_length:
        raise ValidationError(f"名字长度不能超过 {max_length} 个字符")
    if not all(c.isalnum() or c.isspace() or c in '-_' for c in name):
        raise ValidationError("名字只能包含字母、数字、空格、下划线和横线")


def validate_title(title: str, min_length: int = 1, max_length: int = 200) -> None:
    """
    验证标题（如聊天会话标题）

    Raises:
        ValidationError: 不符合要求时
    """
    if not title or not isinstance(title, str):
        raise ValidationError("标题不能为空")
    title = title.strip()
    if len(title) < min_length:
        raise ValidationError(f"标题长度至少需要 {min_length} 个字符")
    if len(title) > max_length:
        raise ValidationError(f"标题长度不能超过 {max_length} 个字符")
