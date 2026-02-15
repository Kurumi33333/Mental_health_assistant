"""
通用验证工具库
消除重复的验证逻辑
"""
from typing import Optional
from fastapi import HTTPException, status
import re


class ValidationError(HTTPException):
    """统一的验证错误"""
    def __init__(self, detail: str, status_code: int = status.HTTP_400_BAD_REQUEST):
        super().__init__(status_code=status_code, detail=detail)


def validate_email(email: str) -> None:
    """
    验证邮箱格式
    
    Args:
        email: 邮箱地址
    
    Raises:
        ValidationError: 如果邮箱格式无效
    """
    email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    
    if not email or not re.match(email_pattern, email):
        raise ValidationError("邮箱格式无效")
    
    if len(email) > 255:
        raise ValidationError("邮箱长度不能超过 255 个字符")


def validate_password(password: str, min_length: int = 8) -> None:
    """
    验证密码强度
    
    Args:
        password: 密码
        min_length: 最小长度
    
    Raises:
        ValidationError: 如果密码不符合要求
    """
    if not password:
        raise ValidationError("密码不能为空")
    
    if len(password) < min_length:
        raise ValidationError(f"密码长度至少需要 {min_length} 个字符")
    
    if len(password) > 128:
        raise ValidationError("密码长度不能超过 128 个字符")
    
    # 检查密码复杂性
    has_upper = any(c.isupper() for c in password)
    has_lower = any(c.islower() for c in password)
    has_digit = any(c.isdigit() for c in password)
    
    if not (has_upper and has_lower and has_digit):
        raise ValidationError("密码必须包含大小写字母和数字")


def validate_name(name: Optional[str], min_length: int = 2, max_length: int = 100) -> None:
    """
    验证用户名/昵称
    
    Args:
        name: 名字
        min_length: 最小长度
        max_length: 最大长度
    
    Raises:
        ValidationError: 如果名字不符合要求
    """
    if name is None or name == "":
        return  # 允许为空
    
    name = name.strip()
    
    if len(name) < min_length:
        raise ValidationError(f"名字长度至少需要 {min_length} 个字符")
    
    if len(name) > max_length:
        raise ValidationError(f"名字长度不能超过 {max_length} 个字符")
    
    if not all(c.isalnum() or c.isspace() or c in '-_' for c in name):
        raise ValidationError("名字只能包含字母、数字、空格、下划线和横线")


def validate_title(title: str, min_length: int = 1, max_length: int = 200) -> None:
    """
    验证标题（如聊天标题）
    
    Args:
        title: 标题
        min_length: 最小长度
        max_length: 最大长度
    
    Raises:
        ValidationError: 如果标题不符合要求
    """
    if not title or not isinstance(title, str):
        raise ValidationError("标题不能为空")
    
    title = title.strip()
    
    if len(title) < min_length:
        raise ValidationError(f"标题长度至少需要 {min_length} 个字符")
    
    if len(title) > max_length:
        raise ValidationError(f"标题长度不能超过 {max_length} 个字符")
