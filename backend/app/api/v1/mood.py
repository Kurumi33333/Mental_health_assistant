"""
情绪打卡 API 路由
"""
from __future__ import annotations

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.deps import PaginationParams, get_current_user, get_db, get_pagination, require_roles
from app.models.user import User
from app.schemas.mood import MoodAnalyticsResponse, MoodCheckinCreate, MoodCheckinResponse, TeacherMoodHeatmapResponse
from app.services.mood_service import MoodService

router = APIRouter(prefix="/mood", tags=["情绪打卡"])


@router.post("/checkins", response_model=MoodCheckinResponse, status_code=status.HTTP_201_CREATED)
def upsert_mood_checkin(
    payload: MoodCheckinCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """创建或更新当前用户当天的情绪打卡。"""
    return MoodService.upsert_checkin(db, current_user, payload)


@router.get("/checkins", response_model=list[MoodCheckinResponse])
def list_mood_checkins(
    start_date: Optional[date] = Query(None, description="开始日期"),
    end_date: Optional[date] = Query(None, description="结束日期"),
    pagination: PaginationParams = Depends(get_pagination),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取当前用户的情绪打卡列表。"""
    return MoodService.get_user_checkins(
        db,
        current_user,
        start_date=start_date,
        end_date=end_date,
        limit=pagination.limit,
        offset=pagination.offset,
    )


@router.get("/trend", response_model=MoodAnalyticsResponse)
def get_mood_trend(
    days: int = Query(30, ge=0, le=3650, description="时间范围（天数），0 表示全部"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取当前用户的情绪趋势数据。"""
    return MoodService.get_user_analytics(db, current_user, days=days)


@router.get("/teacher/heatmap", response_model=TeacherMoodHeatmapResponse)
def get_teacher_mood_heatmap(
    days: int = Query(30, ge=0, le=3650, description="时间范围（天数），0 表示全部"),
    department: Optional[str] = Query(None, description="系别筛选"),
    grade: Optional[str] = Query(None, description="年级筛选"),
    class_name: Optional[str] = Query(None, description="班级筛选"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("teacher", "admin")),
):
    """获取教师端班级情绪热力图聚合数据。"""
    return MoodService.get_teacher_heatmap(
        db,
        current_user,
        days=days,
        department=department,
        grade=grade,
        class_name=class_name,
    )
