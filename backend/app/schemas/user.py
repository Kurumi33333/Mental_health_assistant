"""
用户相关的 Pydantic Schemas
"""
from pydantic import BaseModel, EmailStr, Field, field_validator
from datetime import datetime, timezone
from typing import Optional


class UserBase(BaseModel):
    """用户基础信息"""
    email: EmailStr
    name: str | None = None


class UserCreate(UserBase):
    """创建用户（内部使用）"""
    password: str


class UserResponse(BaseModel):
    """用户信息响应"""
    id: int
    email: str
    name: Optional[str] = None
    is_active: bool
    created_at: datetime
    
    @field_validator('created_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        """确保时间戳带有时区信息（默认为 UTC）"""
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    """更新用户资料"""
    name: Optional[str] = Field(None, min_length=1, max_length=100, description="用户昵称")


class PasswordChange(BaseModel):
    """修改密码"""
    old_password: str = Field(..., min_length=6, description="旧密码")
    new_password: str = Field(..., min_length=6, description="新密码")


class UserInDB(UserBase):
    """数据库中的用户（包含哈希密码）"""
    id: int
    password_hash: str
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True
