"""
认证相关的 Pydantic Schemas
"""
from pydantic import BaseModel, EmailStr, Field

from app.core.constants import MIN_PASSWORD_LENGTH, MAX_NAME_LENGTH


class UserRegister(BaseModel):
    """用户注册请求"""
    email: EmailStr = Field(..., description="邮箱地址")
    password: str = Field(..., min_length=MIN_PASSWORD_LENGTH, description=f"密码（至少 {MIN_PASSWORD_LENGTH} 位，包含字母和数字）")
    name: str | None = Field(None, max_length=MAX_NAME_LENGTH, description="用户昵称（可选）")


class UserLogin(BaseModel):
    """用户登录请求"""
    email: EmailStr = Field(..., description="邮箱地址")
    password: str = Field(..., description="密码")


class Token(BaseModel):
    """JWT Token 响应"""
    access_token: str = Field(..., description="访问令牌")
    token_type: str = Field(default="bearer", description="令牌类型")


class TokenData(BaseModel):
    """Token 中包含的数据"""
    user_id: int | None = None
