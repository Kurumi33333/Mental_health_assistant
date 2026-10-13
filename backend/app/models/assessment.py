"""
心理评估量表相关模型
"""
import json
from typing import List, Dict, Any

from sqlalchemy import Column, Index, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.base import Base


class AssessmentTemplate(Base):
    """量表模板表"""
    __tablename__ = "assessment_templates"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(255), nullable=False, unique=True)  # 量表名称（如"PHQ-9抑郁量表"）
    description = Column(Text, nullable=True)  # 量表描述
    category = Column(String(50), nullable=True)  # 分类（depression/anxiety/stress等）
    track = Column(String(20), nullable=False, default="standard")  # 分流轨道（quick/standard）
    total_questions = Column(Integer, nullable=False)  # 总题数
    scoring_rules = Column(Text, nullable=True)  # 评分规则（JSON格式）
    interpretation_rules = Column(Text, nullable=True)  # 结果解释（JSON格式）
    is_active = Column(Boolean, default=True, nullable=False)  # 是否启用
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # 关系：一个模板有多个题目
    questions = relationship("AssessmentQuestion", back_populates="template", cascade="all, delete-orphan")
    # 关系：一个模板有多个测评结果
    results = relationship("AssessmentResult", back_populates="template")

    # ---------- JSON 解析属性（消除 service 层重复 json.loads） ----------

    @property
    def parsed_scoring_rules(self) -> Dict[str, Any]:
        """解析 scoring_rules JSON 字段"""
        if isinstance(self.scoring_rules, str):
            return json.loads(self.scoring_rules) if self.scoring_rules else {}
        return self.scoring_rules or {}

    @property
    def parsed_interpretation_rules(self) -> Dict[str, Any]:
        """解析 interpretation_rules JSON 字段"""
        if isinstance(self.interpretation_rules, str):
            return json.loads(self.interpretation_rules) if self.interpretation_rules else {}
        return self.interpretation_rules or {}
    
    def __repr__(self):
        return f"<AssessmentTemplate(id={self.id}, name='{self.name}')>"


class AssessmentQuestion(Base):
    """量表题目表"""
    __tablename__ = "assessment_questions"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    template_id = Column(Integer, ForeignKey("assessment_templates.id", ondelete="CASCADE"), nullable=False, index=True)
    question_number = Column(Integer, nullable=False)  # 题目序号（1, 2, 3...）
    question_text = Column(Text, nullable=False)  # 题目内容
    options = Column(Text, nullable=False)  # 选项（JSON数组格式）
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # 关系：属于某个模板
    template = relationship("AssessmentTemplate", back_populates="questions")

    @property
    def parsed_options(self) -> List[Dict[str, Any]]:
        """解析 options JSON 字段"""
        if isinstance(self.options, str):
            return json.loads(self.options) if self.options else []
        return self.options or []
    
    def __repr__(self):
        return f"<AssessmentQuestion(id={self.id}, template_id={self.template_id}, number={self.question_number})>"


class AssessmentResult(Base):
    """用户测评结果表"""
    __tablename__ = "assessment_results"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    template_id = Column(Integer, ForeignKey("assessment_templates.id", ondelete="SET NULL"), nullable=True, index=True)
    answers = Column(Text, nullable=False)  # 用户答案（JSON格式）
    total_score = Column(Integer, nullable=False)  # 总分
    result_level = Column(String(50), nullable=True)  # 结果等级文案（各量表自定义，如「轻度抑郁」「低风险」）
    # 归一化严重度代码（minimal/mild/moderate/moderately_severe/severe）。
    # ⚠️ 与 result_level 分工不同：result_level 是**给人看的文案**（各量表措辞不一），
    # severity 是**给程序用的枚举**（配色、风险分档、统计）。二者不可互相推导——
    # 中文文案是开放集合（「无明显失眠」「幸福感较低」…），拿它反查枚举必然落空。
    severity = Column(String(32), nullable=True)
    interpretation = Column(Text, nullable=True)  # 结果解释
    completed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # 关系：属于某个用户
    user = relationship("User", backref="assessment_results")
    # 关系：使用某个模板
    template = relationship("AssessmentTemplate", back_populates="results")

    # 复合索引：按用户 + 完成时间倒序查询历史
    __table_args__ = (
        Index("ix_assessment_results_user_completed", "user_id", completed_at.desc()),
    )
    
    def __repr__(self):
        return f"<AssessmentResult(id={self.id}, user_id={self.user_id}, template_id={self.template_id}, score={self.total_score})>"
