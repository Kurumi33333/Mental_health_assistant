"""
输入验证工具
"""
import re
from fastapi import HTTPException, status


def validate_password_strength(password: str) -> None:
    """
    验证密码强度
    
    要求：
    - 至少 8 个字符
    - 至少包含一个字母
    - 至少包含一个数字
    
    Args:
        password: 待验证的密码
        
    Raises:
        HTTPException: 密码不符合要求时抛出 400 错误
    """
    if len(password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="密码至少需要 8 个字符"
        )
    
    if not re.search(r'[A-Za-z]', password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="密码必须包含至少一个字母"
        )
    
    if not re.search(r'\d', password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="密码必须包含至少一个数字"
        )


def validate_email(email: str) -> None:
    """
    验证邮箱格式
    
    Args:
        email: 待验证的邮箱地址
        
    Raises:
        HTTPException: 邮箱格式不正确时抛出 400 错误
    """
    email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    if not re.match(email_pattern, email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="邮箱格式不正确"
        )
