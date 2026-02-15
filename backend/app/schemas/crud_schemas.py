"""
为CRUD操作补充的Schema定义
"""
from pydantic import BaseModel
from typing import Optional


class UserUpdate(BaseModel):
    """用户更新Schema"""
    name: Optional[str] = None
    email: Optional[str] = None
    is_active: Optional[bool] = None


class AssessmentResultUpdate(BaseModel):
    """评估结果更新Schema（如果需要）"""
    notes: Optional[str] = None  # 例如：用户备注
