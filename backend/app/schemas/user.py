"""
用户相关的 Pydantic Schemas
"""
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from datetime import datetime, timezone
from typing import Optional

from app.core.constants import MIN_PASSWORD_LENGTH, MAX_NAME_LENGTH
from app.schemas.base import BaseTimestampSchema


class UserBase(BaseModel):
    """用户基础信息"""
    email: EmailStr
    name: str | None = None


class UserCreate(UserBase):
    """创建用户（内部使用）"""
    password: str


class UserResponse(BaseTimestampSchema):
    """用户信息响应"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    name: Optional[str] = None
    is_active: bool
    created_at: datetime


class UserUpdate(BaseModel):
    """更新用户资料（用户自身只能改名字）"""
    name: Optional[str] = Field(None, min_length=1, max_length=MAX_NAME_LENGTH, description="用户昵称")


class UserAdminUpdate(BaseModel):
    """管理员级用户更新（可修改邮箱/状态）"""
    name: Optional[str] = None
    email: Optional[str] = None
    is_active: Optional[bool] = None


class PasswordChange(BaseModel):
    """修改密码"""
    old_password: str = Field(..., min_length=1, description="旧密码")
    new_password: str = Field(..., min_length=MIN_PASSWORD_LENGTH, description=f"新密码（至少 {MIN_PASSWORD_LENGTH} 位）")


class UserInDB(UserBase):
    """数据库中的用户（包含哈希密码）"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    password_hash: str
    is_active: bool
    created_at: datetime
