"""
心理评估量表相关的 Schema
"""
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime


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
    total_score: int = Field(..., description="总分")
    result_level: Optional[str] = Field(None, description="结果等级")
    interpretation: Optional[str] = Field(None, description="结果解释")
    recommendations: Optional[List[str]] = Field(default_factory=list, description="建议")
    completed_at: datetime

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

    class Config:
        from_attributes = True
