"""
情绪打卡相关 Schema
"""
from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.base import BaseTimestampSchema


class MoodCheckinBase(BaseModel):
    """情绪打卡基础字段"""

    checkin_date: date = Field(..., description="打卡日期")
    mood_score: int = Field(..., ge=1, le=5, description="心情分值，1-5")
    energy_score: int | None = Field(None, ge=1, le=5, description="精力分值，1-5")
    stress_score: int | None = Field(None, ge=1, le=5, description="压力分值，1-5")
    note: str | None = Field(None, max_length=1000, description="备注")


class MoodCheckinCreate(MoodCheckinBase):
    """创建或更新情绪打卡"""


class MoodCheckinResponse(BaseTimestampSchema, MoodCheckinBase):
    """情绪打卡输出"""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime


class MoodTrendDataPoint(BaseModel):
    """情绪趋势数据点"""

    date: str = Field(..., description="日期 (YYYY-MM-DD)")
    score: int = Field(..., description="心情分值")
    level: str | None = Field(None, description="情绪等级")
    template_name: str = Field("情绪打卡", description="展示名称")
    category: str | None = Field("mood", description="数据分类")
    energy_score: int | None = Field(None, description="精力分值")
    stress_score: int | None = Field(None, description="压力分值")


class MoodStatisticsOverview(BaseModel):
    """情绪统计概览"""

    total_count: int = Field(..., description="总打卡次数")
    average_score: float = Field(..., description="平均心情分数")
    latest_score: int | None = Field(None, description="最近一次心情分数")
    latest_date: str | None = Field(None, description="最近一次打卡日期")
    current_streak_days: int = Field(..., description="当前连续打卡天数")
    frequency_per_week: float = Field(..., description="每周平均打卡频率")


class MoodAnalyticsResponse(BaseModel):
    """情绪分析响应"""

    overview: MoodStatisticsOverview = Field(..., description="统计概览")
    trend_data: list[MoodTrendDataPoint] = Field(default_factory=list, description="趋势数据")
    retention_days: int = Field(365, description="数据保留天数")
    privacy_notice: str = Field("统计结果默认仅展示数据保留期内记录。", description="隐私披露提示")


class TeacherMoodHeatmapResponse(MoodAnalyticsResponse):
    """教师端情绪热力图响应"""

    window_days: int = Field(..., description="聚合窗口天数")
    scope_count: int = Field(..., description="授权范围数量")
    total_students: int = Field(..., description="可见学生总数")
    minimum_group_size: int = Field(..., description="最小明细样本阈值")
    detail_level: Literal["aggregate"] = Field("aggregate", description="返回级别")
    detail_access_granted: bool = Field(False, description="是否允许查看明细")
    department: str | None = Field(None, description="系别过滤")
    grade: str | None = Field(None, description="年级过滤")
    class_name: str | None = Field(None, description="班级过滤")
    title: str = Field("班级情绪热力图", description="前端标题")
    description: str = Field("基于授权范围内的情绪打卡聚合数据", description="前端描述")
