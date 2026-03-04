"""
Schema 基类

提取公共字段和 validator，避免在各领域 Schema 中重复定义。
"""
from pydantic import BaseModel, model_validator
from datetime import datetime, timezone
from typing import Optional, Any


class BaseTimestampSchema(BaseModel):
    """
    带时区感知时间戳的基类。

    通过 model_validator 自动修正任意 *_at 字段中的 naive datetime（设为 UTC），
    所有含时间戳字段的响应 Schema 应继承此类，不再重复定义 ensure_utc field_validator。
    """

    @model_validator(mode='before')
    @classmethod
    def _ensure_utc_timestamps(cls, data: Any) -> Any:
        """将所有 *_at 时间戳字段中的 naive datetime 统一标记为 UTC"""
        if isinstance(data, dict):
            ts_fields = {k: v for k, v in data.items() if k.endswith('_at') and isinstance(v, datetime)}
            for field_name, dt in ts_fields.items():
                if dt.tzinfo is None:
                    data[field_name] = dt.replace(tzinfo=timezone.utc)
        return data
