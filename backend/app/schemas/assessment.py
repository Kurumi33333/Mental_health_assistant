"""
心理评估量表相关的 Schema
"""
from pydantic import BaseModel, ConfigDict, Field
from typing import Any, Optional
from datetime import datetime

from app.schemas.base import BaseTimestampSchema


# ============ 量表选项 ============
class AssessmentOption(BaseModel):
    """量表题目选项"""
    value: int = Field(..., description="选项分值")
    label: str = Field(..., description="选项文本")


# ============ 量表题目 ============
class AssessmentQuestionBase(BaseModel):
    """题目基础信息"""
    question_number: int = Field(..., description="题目序号")
    question_text: str = Field(..., description="题目内容")
    options: list[AssessmentOption] = Field(..., description="选项列表")


class AssessmentQuestionCreate(AssessmentQuestionBase):
    """创建题目"""
    template_id: int


class AssessmentQuestionResponse(BaseTimestampSchema, AssessmentQuestionBase):
    """题目输出"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    template_id: int
    created_at: datetime


# ============ 量表模板 ============
class AssessmentTemplateBase(BaseModel):
    """模板基础信息"""
    name: str = Field(..., description="量表名称")
    description: str | None = Field(None, description="量表描述")
    category: str | None = Field(None, description="分类")
    track: str = Field("standard", description="量表轨道（quick/standard）")
    total_questions: int = Field(..., description="总题数")


class AssessmentTemplateCreate(AssessmentTemplateBase):
    """创建量表模板"""
    scoring_rules: dict[str, Any] | None = Field(None, description="评分规则")
    interpretation_rules: dict[str, Any] | None = Field(None, description="结果解释规则")


class AssessmentTemplateListResponse(BaseTimestampSchema, AssessmentTemplateBase):
    """量表列表输出（简略信息）"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    category: str | None
    is_active: bool
    created_at: datetime


class AssessmentTemplateDetailResponse(BaseTimestampSchema, AssessmentTemplateBase):
    """量表详情输出（包含题目）"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    category: str | None
    is_active: bool
    created_at: datetime
    questions: list[AssessmentQuestionResponse] = Field(default_factory=list, description="题目列表")
    scoring_rules: dict[str, Any] | None = None
    interpretation_rules: dict[str, Any] | None = None


# ============ 用户答案 ============
class UserAnswer(BaseModel):
    """用户单题答案"""
    question_id: int = Field(..., description="题目ID")
    answer_value: int = Field(..., description="选择的分值")


class AssessmentSubmit(BaseModel):
    """提交测评"""
    template_id: int = Field(..., description="量表模板ID")
    answers: list[UserAnswer] = Field(..., description="用户答案列表")


# ============ 测评结果 ============
class AssessmentResultResponse(BaseTimestampSchema):
    """测评结果输出"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    template_id: int
    template_name: str = Field(..., description="量表名称")
    category: str | None = Field(None, description="量表分类")
    total_score: int = Field(..., description="总分")
    result_level: str | None = Field(None, description="结果等级文案（各量表自定义）")
    severity: str | None = Field(
        None,
        description="归一化严重度代码：minimal/mild/moderate/moderately_severe/severe（用于配色与风险分档）",
    )
    interpretation: str | None = Field(None, description="结果解释")
    recommendations: list[str] | None = Field(default_factory=list, description="建议")
    completed_at: datetime


class AssessmentResultDetail(AssessmentResultResponse):
    """测评结果详情（包含答案）"""
    answers: list[dict[str, Any]] = Field(..., description="用户答案详情")


class AssessmentHistoryResponse(BaseTimestampSchema):
    """测评历史记录（列表）"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    template_id: int
    template_name: str
    category: str | None
    total_score: int
    result_level: str | None
    severity: str | None = Field(
        None,
        description="归一化严重度代码：minimal/mild/moderate/moderately_severe/severe",
    )
    completed_at: datetime


# ============ 数据分析统计 ============

class StatisticsOverview(BaseTimestampSchema):
    """统计概览数据"""
    model_config = ConfigDict(from_attributes=True)

    total_count: int = Field(..., description="总测评次数")
    average_score: float = Field(..., description="平均分数")
    latest_score: int | None = Field(None, description="最近一次得分")
    latest_date: datetime | None = Field(None, description="最近测评日期")
    frequency_per_week: float = Field(..., description="每周测评频率")


class TrendDataPoint(BaseModel):
    """趋势数据点"""
    date: str = Field(..., description="日期 (YYYY-MM-DD)")
    score: int = Field(..., description="分数")
    level: str | None = Field(None, description="等级")
    template_name: str = Field(..., description="量表名称")
    category: str | None = Field(None, description="分类")


class UnifiedTrendDataPoint(BaseModel):
    """统一健康指数趋势数据点（0-100，越高越好）"""
    date: str = Field(..., description="日期 (YYYY-MM-DD)")
    score: float = Field(..., description="统一健康指数（0-100，越高越好）")
    raw_count: int = Field(..., description="当日参与聚合的原始测评条数")
    template_count: int = Field(..., description="当日参与聚合的量表数量")


class UnifiedTrendMeta(BaseModel):
    """统一健康指数的计算元数据"""
    index_name: str = Field("统一健康指数", description="指数名称")
    index_range: str = Field("0-100", description="指数范围")
    direction: str = Field("higher_better", description="方向语义")
    default_weight_standard: float = Field(1.0, description="standard 轨道权重")
    default_weight_quick: float = Field(0.6, description="quick 轨道权重")
    score_formula: str = Field(
        "normalized = raw/maxScore; health = normalized(if higher_better) else (1-normalized); daily = weighted_mean(health)*100",
        description="计算公式说明",
    )


class LevelDistribution(BaseModel):
    """等级分布"""
    level: str = Field(..., description="等级（给人看的文案，各量表措辞不一）")
    severity: str | None = Field(
        None,
        description="等级对应的闭集枚举（minimal/mild/moderate/moderately_severe/severe），供前端上色",
    )
    count: int = Field(..., description="数量")
    percentage: float = Field(..., description="百分比")


class CategoryComparison(BaseModel):
    """类别对比"""
    category: str = Field(..., description="分类")
    template_name: str = Field(..., description="量表名称")
    average_score: float = Field(..., description="平均分")
    count: int = Field(..., description="测评次数")
    latest_score: int | None = Field(None, description="最近得分")


class AnalyticsResponse(BaseModel):
    """分析数据响应"""
    overview: StatisticsOverview = Field(..., description="统计概览")
    trend_data: list[TrendDataPoint] = Field(default_factory=list, description="趋势数据")
    unified_trend_data: list[UnifiedTrendDataPoint] = Field(default_factory=list, description="统一健康指数趋势")
    unified_trend_meta: UnifiedTrendMeta = Field(default_factory=UnifiedTrendMeta, description="统一健康指数元数据")
    level_distribution: list[LevelDistribution] = Field(default_factory=list, description="等级分布")
    category_comparison: list[CategoryComparison] = Field(default_factory=list, description="类别对比")
    retention_days: int = Field(365, description="数据保留天数")
    privacy_notice: str = Field("统计结果默认仅展示数据保留期内记录。", description="隐私披露提示")


class AssessmentResultUpdate(BaseModel):
    """评估结果更新（如用户备注）"""
    notes: Optional[str] = None
