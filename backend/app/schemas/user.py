"""
用户相关的 Pydantic Schemas
"""
from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from datetime import datetime, timezone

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
    name: str | None = None
    role: str
    department: str | None = None
    grade: str | None = None
    class_name: str | None = None
    is_active: bool
    account_status: str
    must_reset_password: bool
    created_at: datetime


class UserUpdate(BaseModel):
    """更新用户资料（用户自身只能改名字）"""
    name: str | None = Field(None, min_length=1, max_length=MAX_NAME_LENGTH, description="用户昵称")


class UserAdminUpdate(BaseModel):
    """管理员级用户更新（可修改邮箱/状态）"""
    name: str | None = None
    email: str | None = None
    is_active: bool | None = None
    role: Literal["student", "teacher", "admin"] | None = None
    department: str | None = None
    grade: str | None = None
    class_name: str | None = None
    account_status: Literal["active", "disabled", "pending"] | None = None
    must_reset_password: bool | None = None
    status_reason: str | None = None


class TeacherScopeItem(BaseModel):
    """教师可见班级项"""
    department: str | None = Field(None, description="系别")
    grade: str | None = Field(None, description="年级")
    class_name: str | None = Field(None, description="班级")


class UserPermissionUpdate(BaseModel):
    """管理员授权更新"""
    role: Literal["student", "teacher", "admin"] = Field(..., description="目标角色")
    account_status: Literal["active", "disabled", "pending"] | None = Field(None, description="账户状态")
    department: str | None = Field(None, description="系别")
    grade: str | None = Field(None, description="年级")
    class_name: str | None = Field(None, description="班级")
    must_reset_password: bool | None = Field(None, description="是否强制下次重置密码")
    reason: str | None = Field(None, max_length=255, description="变更原因")
    teacher_scopes: list[TeacherScopeItem] = Field(default_factory=list, description="教师可见班级列表")


class UserListResponse(BaseTimestampSchema):
    """后台用户列表项

    必须继承 BaseTimestampSchema：否则 naive datetime 会原样序列化、
    丢掉时区标记（实测同一 ORM 值经 UserResponse 输出 `...Z`、
    经本类输出无时区串），前端按本地时间解析会偏差 8 小时。
    """
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    name: str | None = None
    role: str
    is_active: bool
    account_status: str
    department: str | None = None
    grade: str | None = None
    class_name: str | None = None
    created_at: datetime


class UserPermissionResponse(BaseModel):
    """授权更新返回"""
    user: UserResponse
    teacher_scopes: list[TeacherScopeItem] = Field(default_factory=list)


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
