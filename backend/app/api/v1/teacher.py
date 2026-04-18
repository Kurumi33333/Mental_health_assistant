"""
教师 API
"""
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_db, require_roles
from app.models.user import User
from app.schemas.rbac import TeacherOverviewResponse
from app.services.teacher_service import TeacherService

router = APIRouter(prefix="/teacher", tags=["教师"])


@router.get("/overview", response_model=TeacherOverviewResponse)
def get_teacher_overview(
    detail_level: Literal["aggregate", "masked"] | None = Query(
        None,
        description="明细展示级别（教师端最大仅支持 masked）",
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("teacher", "admin")),
):
    return TeacherService.get_teacher_overview(db, current_user, detail_level=detail_level)
