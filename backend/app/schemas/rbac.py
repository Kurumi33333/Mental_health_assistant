"""
RBAC 与管理后台相关 Schema
"""
from pydantic import BaseModel, Field


class DepartmentSummary(BaseModel):
    department: str = Field(..., description="系别")
    student_count: int = Field(..., description="学生人数")
    high_risk_count: int = Field(..., description="高风险人数")
    medium_risk_count: int = Field(..., description="中风险人数")
    low_risk_count: int = Field(..., description="低风险人数")


class StudentRiskRecord(BaseModel):
    user_id: int = Field(..., description="学生ID")
    name: str | None = Field(None, description="学生姓名")
    email: str = Field(..., description="学生邮箱")
    department: str | None = Field(None, description="系别")
    grade: str | None = Field(None, description="年级")
    class_name: str | None = Field(None, description="班级")
    latest_score: int | None = Field(None, description="最近测评分数")
    latest_level: str | None = Field(None, description="最近测评等级")
    risk_bucket: str = Field(..., description="风险等级 high/medium/low/unknown")


class CampusOverviewResponse(BaseModel):
    total_students: int
    total_teachers: int
    total_assessments: int
    high_risk_students: int
    medium_risk_students: int
    low_risk_students: int
    department_summaries: list[DepartmentSummary] = Field(default_factory=list)
    students: list[StudentRiskRecord] = Field(default_factory=list)


class TeacherOverviewResponse(BaseModel):
    scope_count: int
    total_students: int
    high_risk_students: int
    medium_risk_students: int
    low_risk_students: int
    students: list[StudentRiskRecord] = Field(default_factory=list)
