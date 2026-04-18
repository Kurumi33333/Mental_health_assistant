"""
教师 API
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_db, require_roles
from app.models.user import User
from app.schemas.rbac import TeacherOverviewResponse
from app.services.teacher_service import TeacherService

router = APIRouter(prefix="/teacher", tags=["教师"])


@router.get("/overview", response_model=TeacherOverviewResponse)
def get_teacher_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("teacher", "admin")),
):
    return TeacherService.get_teacher_overview(db, current_user)
