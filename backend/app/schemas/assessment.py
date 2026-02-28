"""
心理评估量表相关的 Schema
"""
from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone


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
    options: List[AssessmentOption] = Field(..., description="选项列表")


class AssessmentQuestionCreate(AssessmentQuestionBase):
    """创建题目"""
    template_id: int


class AssessmentQuestionOut(AssessmentQuestionBase):
    """题目输出"""
    id: int
    template_id: int
    created_at: datetime

    @field_validator('created_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v

    class Config:
        from_attributes = True


# ============ 量表模板 ============
class AssessmentTemplateBase(BaseModel):
    """模板基础信息"""
    name: str = Field(..., description="量表名称")
    description: Optional[str] = Field(None, description="量表描述")
    category: Optional[str] = Field(None, description="分类")
    total_questions: int = Field(..., description="总题数")


class AssessmentTemplateCreate(AssessmentTemplateBase):
    """创建量表模板"""
    scoring_rules: Optional[Dict[str, Any]] = Field(None, description="评分规则")
    interpretation_rules: Optional[Dict[str, Any]] = Field(None, description="结果解释规则")


class AssessmentTemplateListOut(AssessmentTemplateBase):
    """量表列表输出（简略信息）"""
    id: int
    category: Optional[str]
    is_active: bool
    created_at: datetime

    @field_validator('created_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v

    class Config:
        from_attributes = True


class AssessmentTemplateDetailOut(AssessmentTemplateBase):
    """量表详情输出（包含题目）"""
    id: int
    category: Optional[str]
    is_active: bool
    created_at: datetime
    questions: List[AssessmentQuestionOut] = Field(default_factory=list, description="题目列表")
    scoring_rules: Optional[Dict[str, Any]] = None
    interpretation_rules: Optional[Dict[str, Any]] = None

    @field_validator('created_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v

    class Config:
        from_attributes = True


# ============ 用户答案 ============
class UserAnswer(BaseModel):
    """用户单题答案"""
    question_id: int = Field(..., description="题目ID")
    answer_value: int = Field(..., description="选择的分值")


class AssessmentSubmit(BaseModel):
    """提交测评"""
    template_id: int = Field(..., description="量表模板ID")
    answers: List[UserAnswer] = Field(..., description="用户答案列表")


# ============ 测评结果 ============
class AssessmentResultOut(BaseModel):
    """测评结果输出"""
    id: int
    user_id: int
    template_id: int
    template_name: str = Field(..., description="量表名称")
    category: Optional[str] = Field(None, description="量表分类")
    total_score: int = Field(..., description="总分")
    result_level: Optional[str] = Field(None, description="结果等级")
    interpretation: Optional[str] = Field(None, description="结果解释")
    recommendations: Optional[List[str]] = Field(default_factory=list, description="建议")
    completed_at: datetime

    @field_validator('completed_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v

    class Config:
        from_attributes = True


class AssessmentResultDetail(AssessmentResultOut):
    """测评结果详情（包含答案）"""
    answers: List[Dict[str, Any]] = Field(..., description="用户答案详情")


class AssessmentHistoryOut(BaseModel):
    """测评历史记录（列表）"""
    id: int
    template_id: int
    template_name: str
    category: Optional[str]
    total_score: int
    result_level: Optional[str]
    completed_at: datetime

    @field_validator('completed_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v

    class Config:
        from_attributes = True


# ============ 数据分析统计 ============

class StatisticsOverview(BaseModel):
    """统计概览数据"""
    total_count: int = Field(..., description="总测评次数")
    average_score: float = Field(..., description="平均分数")
    latest_score: Optional[int] = Field(None, description="最近一次得分")
    latest_date: Optional[datetime] = Field(None, description="最近测评日期")
    frequency_per_week: float = Field(..., description="每周测评频率")
    
    @field_validator('latest_date', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v

    class Config:
        from_attributes = True


class TrendDataPoint(BaseModel):
    """趋势数据点"""
    date: str = Field(..., description="日期 (YYYY-MM-DD)")
    score: int = Field(..., description="分数")
    level: Optional[str] = Field(None, description="等级")
    template_name: str = Field(..., description="量表名称")
    category: Optional[str] = Field(None, description="分类")


class LevelDistribution(BaseModel):
    """等级分布"""
    level: str = Field(..., description="等级")
    count: int = Field(..., description="数量")
    percentage: float = Field(..., description="百分比")


class CategoryComparison(BaseModel):
    """类别对比"""
    category: str = Field(..., description="分类")
    template_name: str = Field(..., description="量表名称")
    average_score: float = Field(..., description="平均分")
    count: int = Field(..., description="测评次数")
    latest_score: Optional[int] = Field(None, description="最近得分")


class AnalyticsResponse(BaseModel):
    """分析数据响应"""
    overview: StatisticsOverview = Field(..., description="统计概览")
    trend_data: List[TrendDataPoint] = Field(default_factory=list, description="趋势数据")
    level_distribution: List[LevelDistribution] = Field(default_factory=list, description="等级分布")
    category_comparison: List[CategoryComparison] = Field(default_factory=list, description="类别对比")
