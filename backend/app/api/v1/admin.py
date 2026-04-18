"""
管理员 API
"""
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_db, require_roles
from app.models.user import User
from app.schemas.rbac import CampusOverviewResponse
from app.schemas.user import (
    TeacherScopeItem,
    UserListResponse,
    UserPermissionResponse,
    UserPermissionUpdate,
)
from app.services.admin_service import AdminService

router = APIRouter(prefix="/admin", tags=["管理员"])


@router.get("/users", response_model=list[UserListResponse])
def list_users(
    role: str | None = Query(None, description="角色过滤"),
    department: str | None = Query(None, description="系别过滤"),
    grade: str | None = Query(None, description="年级过滤"),
    class_name: str | None = Query(None, description="班级过滤"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    return AdminService.list_users(db, role=role, department=department, grade=grade, class_name=class_name)


@router.patch("/users/{user_id}/permissions", response_model=UserPermissionResponse)
def update_user_permissions(
    user_id: int,
    payload: UserPermissionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    user, scopes = AdminService.update_user_permission(db, current_user, user_id, payload)
    return UserPermissionResponse(
        user=user,
        teacher_scopes=[
            TeacherScopeItem(department=item.department, grade=item.grade, class_name=item.class_name)
            for item in scopes
        ],
    )


@router.get("/overview", response_model=CampusOverviewResponse)
def get_campus_overview(
    department: str | None = Query(None, description="系别"),
    grade: str | None = Query(None, description="年级"),
    class_name: str | None = Query(None, description="班级"),
    days: int = Query(0, ge=0, description="统计天数，0表示全部"),
    detail_level: Literal["aggregate", "masked", "identified"] | None = Query(
        None,
        description="明细展示级别（默认遵循合规策略）",
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    return AdminService.get_campus_overview(
        db,
        department=department,
        grade=grade,
        class_name=class_name,
        days=days,
        detail_level=detail_level,
    )


@router.get("/audit-logs")
def get_audit_logs(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    logs = AdminService.list_audit_logs(db, limit=limit, offset=offset)
    return [
        {
            "id": item.id,
            "actor_user_id": item.actor_user_id,
            "target_user_id": item.target_user_id,
            "action": item.action,
            "reason": item.reason,
            "before_state": item.before_state,
            "after_state": item.after_state,
            "created_at": item.created_at,
        }
        for item in logs
    ]
