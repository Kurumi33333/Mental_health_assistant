"""
Schema 基类

提取公共字段和 validator，避免在各领域 Schema 中重复定义。
"""
from pydantic import BaseModel, model_validator
from datetime import datetime, timezone
from typing import Any


def _ensure_utc(dt: datetime) -> datetime:
    """若 datetime 无时区信息则标记为 UTC，否则原样返回"""
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


class BaseTimestampSchema(BaseModel):
    """
    带时区感知时间戳的基类。

    通过 model_validator 自动修正任意 *_at 字段中的 naive datetime（设为 UTC），
    所有含时间戳字段的响应 Schema 应继承此类，不再重复定义 ensure_utc field_validator。

    支持两种输入形态：
    - dict：Pydantic 常规验证路径
    - ORM 模型实例：from_attributes=True 时 Pydantic 直接传入原始对象
    """

    @model_validator(mode='before')
    @classmethod
    def _ensure_utc_timestamps(cls, data: Any) -> Any:
        """将所有 *_at 时间戳字段中的 naive datetime 统一标记为 UTC

        ⚠️ 副作用（已知，2026-10-09 评估后决定保留）：
        ORM 实例分支用 `object.__setattr__` **原地修改**传入对象，实测会把该实例
        标记为 dirty（`sqlalchemy.inspect(obj).modified` 由 False 变 True，history
        出现 added/deleted）。也就是说「序列化一个响应」会顺带污染 ORM 会话状态。

        当前无实际危害：`app/core/deps.py::get_db` 只 `close()` 不 `commit`，
        脏状态随事务回滚，不会产生多余的 UPDATE。

        风险点：若将来出现「先序列化、后在同一 session 内 commit」的路径，
        就会触发意料之外的写库。届时应改为不改原对象（例如先转成 dict 再校验）。
        """
        if isinstance(data, dict):
            for field_name, value in data.items():
                if field_name.endswith('_at') and isinstance(value, datetime) and value.tzinfo is None:
                    data[field_name] = value.replace(tzinfo=timezone.utc)
        elif hasattr(data, '__dict__'):
            # ORM 模型实例：from_attributes=True 时 Pydantic 传入原始对象
            for attr_name in vars(type(data)):
                if attr_name.endswith('_at'):
                    value = getattr(data, attr_name, None)
                    if isinstance(value, datetime) and value.tzinfo is None:
                        object.__setattr__(data, attr_name, _ensure_utc(value))
        return data
