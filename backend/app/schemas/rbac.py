"""
RBAC 与管理后台相关 Schema
"""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.base import BaseTimestampSchema


RiskBucket = Literal["high", "medium", "low", "unknown"]


class RiskBandThresholds(BaseModel):
    high: list[str] = Field(default_factory=list, description="高风险阈值（result_level 标准化后）")
    medium: list[str] = Field(default_factory=list, description="中风险阈值（result_level 标准化后）")
    low: list[str] = Field(default_factory=list, description="低风险阈值（result_level 标准化后）")


class RiskBandCounts(BaseModel):
    high: int = Field(..., description="高风险学生数")
    medium: int = Field(..., description="中风险学生数")
    low: int = Field(..., description="低风险学生数")
    unknown: int = Field(..., description="未知风险学生数（无有效测评或等级未命中阈值）")


class CoverageMetrics(BaseModel):
    covered_students: int = Field(..., description="存在有效最新测评的学生数")
    total_students: int = Field(..., description="纳入统计的学生总数")
    coverage_rate: float = Field(..., description="覆盖率 = covered_students / total_students")


class RbacAnalyticsSemantics(BaseModel):
    contract_version: str = Field(..., description="RBAC analytics 合同版本")
    student_status_record_rule: Literal["latest_valid_record"] = Field(
        ...,
        description="学生状态取值规则",
    )
    aggregation_window_rule: Literal["valid_assessment_completed_at_gte_now_minus_window_days"] = Field(
        ...,
        description="窗口聚合规则",
    )
    risk_counting_rule: Literal["count_each_student_once_by_latest_valid_record"] = Field(
        ...,
        description="风险统计规则",
    )
    coverage_rule: Literal["students_with_latest_valid_record_divided_by_total_students"] = Field(
        ...,
        description="覆盖率定义",
    )
    risk_band_thresholds: RiskBandThresholds = Field(..., description="风险阈值映射")


class DepartmentSummary(BaseModel):
    department: str = Field(..., description="系别")
    student_count: int = Field(..., description="学生人数")
    high_risk_count: int = Field(..., description="高风险人数")
    medium_risk_count: int = Field(..., description="中风险人数")
    low_risk_count: int = Field(..., description="低风险人数")
    unknown_risk_count: int = Field(..., description="未知风险人数")


class StudentRiskRecord(BaseTimestampSchema):
    """学生风险记录

    继承 BaseTimestampSchema 以保证 latest_completed_at 带时区标记
    （DB 中为 naive UTC，不标记会让前端按本地时间解析、偏差 8 小时）。
    """
    user_id: int | None = Field(None, description="学生ID（实名级别可见）")
    name: str | None = Field(None, description="学生姓名")
    email: str | None = Field(None, description="学生邮箱（实名/脱敏级别可见）")
    department: str | None = Field(None, description="系别")
    grade: str | None = Field(None, description="年级")
    class_name: str | None = Field(None, description="班级")
    latest_score: int | None = Field(None, description="最近测评分数")
    latest_level: str | None = Field(None, description="最近测评等级")
    latest_completed_at: datetime | None = Field(None, description="最近有效测评完成时间")
    risk_bucket: RiskBucket = Field(..., description="风险等级 high/medium/low/unknown")


class CampusOverviewResponse(BaseModel):
    contract_version: str = Field(..., description="合同版本（冗余字段，便于前端快速判断）")
    semantics: RbacAnalyticsSemantics = Field(..., description="固定语义合同")
    window_days: int = Field(..., description="聚合窗口天数（0 表示全量）")
    total_students: int = Field(..., description="学生总数")
    total_teachers: int = Field(..., description="教师总数")
    total_assessments: int = Field(..., description="窗口内有效测评数")
    high_risk_students: int = Field(..., description="高风险学生数")
    medium_risk_students: int = Field(..., description="中风险学生数")
    low_risk_students: int = Field(..., description="低风险学生数")
    unknown_risk_students: int = Field(..., description="未知风险学生数")
    risk_band_counts: RiskBandCounts = Field(..., description="风险分桶计数")
    coverage: CoverageMetrics = Field(..., description="覆盖率指标")
    department_summaries: list[DepartmentSummary] = Field(default_factory=list)
    students: list[StudentRiskRecord] = Field(default_factory=list)
    detail_level: Literal["aggregate", "masked", "identified"] = Field("aggregate", description="实际返回明细级别")
    detail_access_granted: bool = Field(False, description="是否返回了学生明细")
    minimum_group_size: int = Field(5, description="最小明细样本阈值")
    retention_days: int = Field(365, description="测评数据保留期（天）")


class TeacherOverviewResponse(BaseModel):
    contract_version: str = Field(..., description="合同版本（冗余字段，便于前端快速判断）")
    semantics: RbacAnalyticsSemantics = Field(..., description="固定语义合同")
    window_days: int = Field(..., description="聚合窗口天数（教师端固定为 30）")
    scope_count: int = Field(..., description="教师授权范围数量")
    total_students: int = Field(..., description="可见学生总数")
    total_assessments: int = Field(..., description="窗口内有效测评数")
    high_risk_students: int = Field(..., description="高风险学生数")
    medium_risk_students: int = Field(..., description="中风险学生数")
    low_risk_students: int = Field(..., description="低风险学生数")
    unknown_risk_students: int = Field(..., description="未知风险学生数")
    risk_band_counts: RiskBandCounts = Field(..., description="风险分桶计数")
    coverage: CoverageMetrics = Field(..., description="覆盖率指标")
    students: list[StudentRiskRecord] = Field(default_factory=list)
    detail_level: Literal["aggregate", "masked", "identified"] = Field("aggregate", description="实际返回明细级别")
    detail_access_granted: bool = Field(False, description="是否返回了学生明细")
    minimum_group_size: int = Field(5, description="最小明细样本阈值")
    retention_days: int = Field(365, description="测评数据保留期（天）")
