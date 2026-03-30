"""
心理评估量表 API 路由
包括：获取量表列表、获取量表详情、提交测评、获取测评历史、获取测评详情、获取统计
"""
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.deps import get_db, get_current_user, get_current_user_optional, get_pagination, PaginationParams
from app.models.user import User
from app.schemas.assessment import (
    AssessmentTemplateListResponse,
    AssessmentTemplateDetailResponse,
    AssessmentSubmit,
    AssessmentResultResponse,
    AssessmentResultDetail,
    AssessmentHistoryResponse,
    AnalyticsResponse
)
from app.services.assessment_service import AssessmentService

router = APIRouter(prefix="/assessments", tags=["心理评估"])


# ============== 量表模板管理 ==============

@router.get("/templates", response_model=List[AssessmentTemplateListResponse])
def get_assessment_templates(
    category: Optional[str] = Query(None, description="按分类筛选 (depression/anxiety/stress/sleep/wellbeing)"),
    track: Optional[str] = Query(None, description="按轨道筛选 (quick/standard)"),
    is_active: bool = Query(True, description="是否只显示启用的量表"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    获取所有可用的心理量表列表
    
    - **category**: 按分类筛选（可选）
    - **is_active**: 是否只显示启用的量表，默认 true
    
    返回量表的基本信息列表
    """
    templates = AssessmentService.get_templates(db, category, track, is_active)
    return templates


@router.get("/templates/{template_id}", response_model=AssessmentTemplateDetailResponse)
def get_assessment_template_detail(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    获取指定量表的完整信息
    
    - **template_id**: 量表ID
    
    返回量表详情，包括所有题目和选项
    """
    return AssessmentService.get_template_detail_out(db, template_id)


# ============== 测评提交 ==============

@router.post("/submit", response_model=AssessmentResultResponse, status_code=status.HTTP_201_CREATED)
def submit_assessment(
    data: AssessmentSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    提交量表测评答案
    
    - **template_id**: 量表模板ID
    - **answers**: 用户答案列表，每个答案包含 question_id 和 answer_value
    
    系统会自动：
    1. 验证答案的有效性
    2. 计算总分
    3. 确定结果等级
    4. 生成解释和建议
    5. 保存测评记录
    
    返回完整的测评结果
    """
    result = AssessmentService.submit_assessment(db, current_user, data)
    return result


# ============== 测评结果管理 ==============

@router.get("/results", response_model=List[AssessmentHistoryResponse])
def get_assessment_results(
    template_id: Optional[int] = Query(None, description="按量表ID筛选"),
    pagination: PaginationParams = Depends(get_pagination),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    获取当前用户的测评历史记录
    
    - **template_id**: 按量表ID筛选（可选）
    - **limit**: 返回记录数量，默认20，最大100
    - **offset**: 分页偏移，默认0
    
    按完成时间倒序返回
    """
    results = AssessmentService.get_user_results(
        db, current_user, template_id, pagination.limit, pagination.offset
    )
    return results


@router.get("/results/{result_id}", response_model=AssessmentResultDetail)
def get_assessment_result_detail(
    result_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    获取单次测评的详细结果
    
    - **result_id**: 测评结果ID
    
    返回完整的测评详情，包括：
    - 基本信息
    - 总分和等级
    - 结果解释和建议
    - 每道题的答案详情
    
    注意：只能查看自己的测评结果
    """
    result = AssessmentService.get_result_detail(db, current_user, result_id)
    return result


# ============== 统计数据 ==============

@router.get("/statistics")
def get_assessment_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    获取当前用户的测评统计数据
    
    包括：
    - 总测评次数
    - 按分类统计
    - 最近的测评结果
    
    用于个人中心展示
    """
    statistics = AssessmentService.get_user_statistics(db, current_user)
    return statistics


@router.get("/analytics", response_model=AnalyticsResponse)
def get_analytics_data(
    days: int = Query(0, ge=0, description="时间范围（天数），0表示全部"),
    category: Optional[str] = Query(None, description="按分类筛选 (depression/anxiety/stress/sleep/wellbeing)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    获取数据分析统计
    
    - **days**: 时间范围（天数），0表示全部，默认0
    - **category**: 按分类筛选（可选）
    
    返回包含：
    1. **统计概览**: 总次数、平均分、最近得分、测评频率
    2. **趋势数据**: 按时间序列的分数变化
    3. **等级分布**: 各等级的次数和百分比
    4. **类别对比**: 不同量表的平均分对比
    
    用于数据分析页面的可视化展示
    """
    analytics = AssessmentService.get_analytics_data(db, current_user, days, category)
    return analytics
