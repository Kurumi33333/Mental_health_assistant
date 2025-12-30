"""
用户相关的 Pydantic Schemas
"""
from pydantic import BaseModel, EmailStr
from datetime import datetime


class UserBase(BaseModel):
    """用户基础信息"""
    email: EmailStr
    name: str | None = None


class UserCreate(UserBase):
    """创建用户（内部使用）"""
    password: str


class UserResponse(UserBase):
    """用户响应（公开信息）"""
    id: int
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True  # SQLAlchemy 2.x 使用 from_attributes


class UserInDB(UserBase):
    """数据库中的用户（包含哈希密码）"""
    id: int
    password_hash: str
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True
