"""
管理员服务
"""
from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from typing import Iterable

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.constants import USER_ROLE_ADMIN, USER_ROLE_STUDENT, USER_ROLE_TEACHER
from app.core.exceptions import ForbiddenError, NotFoundError, DomainValidationError
from app.models.assessment import AssessmentResult
from app.models.authorization import AuthorizationAuditLog, TeacherClassScope
from app.models.user import User
from app.schemas.rbac import CampusOverviewResponse, DepartmentSummary, StudentRiskRecord
from app.schemas.user import UserPermissionUpdate


HIGH_RISK_LEVELS = {"severe", "moderately_severe", "high", "重度"}
MEDIUM_RISK_LEVELS = {"moderate", "中度"}
LOW_RISK_LEVELS = {"mild", "minimal", "轻度", "低"}


def _risk_bucket_from_level(level: str | None) -> str:
    normalized = (level or "").strip().lower()
    if normalized in HIGH_RISK_LEVELS:
        return "high"
    if normalized in MEDIUM_RISK_LEVELS:
        return "medium"
    if normalized in LOW_RISK_LEVELS:
        return "low"
    return "unknown"


def _serialize_scopes(scopes: Iterable[TeacherClassScope]) -> list[dict]:
    return [
        {
            "department": item.department,
            "grade": item.grade,
            "class_name": item.class_name,
            "is_active": item.is_active,
        }
        for item in scopes
    ]


class AdminService:
    """管理员服务"""

    @staticmethod
    def list_users(
        db: Session,
        role: str | None = None,
        department: str | None = None,
        grade: str | None = None,
        class_name: str | None = None,
    ) -> list[User]:
        query = db.query(User)
        if role:
            query = query.filter(User.role == role)
        if department:
            query = query.filter(User.department == department)
        if grade:
            query = query.filter(User.grade == grade)
        if class_name:
            query = query.filter(User.class_name == class_name)
        return query.order_by(User.created_at.desc()).all()

    @staticmethod
    def update_user_permission(
        db: Session,
        actor: User,
        target_user_id: int,
        payload: UserPermissionUpdate,
    ) -> tuple[User, list[TeacherClassScope]]:
        target = db.query(User).filter(User.id == target_user_id).first()
        if target is None:
            raise NotFoundError("目标用户不存在")
        if target.id == actor.id and payload.role and payload.role != USER_ROLE_ADMIN:
            raise ForbiddenError("管理员不能降低自己的权限")

        before_state = {
            "role": target.role,
            "account_status": target.account_status,
            "department": target.department,
            "grade": target.grade,
            "class_name": target.class_name,
            "must_reset_password": target.must_reset_password,
            "teacher_scopes": _serialize_scopes(target.teacher_class_scopes),
        }

        target.role = payload.role
        if payload.account_status is not None:
            target.account_status = payload.account_status
            target.status_changed_at = datetime.now(timezone.utc).replace(microsecond=0)
            target.status_reason = payload.reason
        if payload.department is not None:
            target.department = payload.department
        if payload.grade is not None:
            target.grade = payload.grade
        if payload.class_name is not None:
            target.class_name = payload.class_name
        if payload.must_reset_password is not None:
            target.must_reset_password = payload.must_reset_password

        if target.role == USER_ROLE_TEACHER:
            db.query(TeacherClassScope).filter(TeacherClassScope.teacher_id == target.id).delete(synchronize_session=False)
            seen_scope_keys: set[tuple[str | None, str | None, str | None]] = set()
            for scope in payload.teacher_scopes:
                if not scope.department and not scope.grade and not scope.class_name:
                    raise DomainValidationError("教师可见班级至少需填写一个范围条件")
                scope_key = (scope.department, scope.grade, scope.class_name)
                if scope_key in seen_scope_keys:
                    continue
                seen_scope_keys.add(scope_key)
                db.add(
                    TeacherClassScope(
                        teacher_id=target.id,
                        department=scope.department,
                        grade=scope.grade,
                        class_name=scope.class_name,
                        is_active=True,
                    )
                )
        else:
            db.query(TeacherClassScope).filter(TeacherClassScope.teacher_id == target.id).delete(synchronize_session=False)

        db.add(
            AuthorizationAuditLog(
                actor_user_id=actor.id,
                target_user_id=target.id,
                action="user.permission.update",
                reason=payload.reason,
                before_state=json.dumps(before_state, ensure_ascii=False),
                after_state=json.dumps(
                    {
                        "role": target.role,
                        "account_status": target.account_status,
                        "department": target.department,
                        "grade": target.grade,
                        "class_name": target.class_name,
                        "must_reset_password": target.must_reset_password,
                        "teacher_scopes": [
                            {"department": s.department, "grade": s.grade, "class_name": s.class_name}
                            for s in payload.teacher_scopes
                        ],
                    },
                    ensure_ascii=False,
                ),
            )
        )

        db.commit()
        db.refresh(target)
        scopes = db.query(TeacherClassScope).filter(TeacherClassScope.teacher_id == target.id).order_by(TeacherClassScope.id.asc()).all()
        return target, scopes

    @staticmethod
    def get_campus_overview(
        db: Session,
        department: str | None = None,
        grade: str | None = None,
        class_name: str | None = None,
        days: int = 0,
    ) -> CampusOverviewResponse:
        user_query = db.query(User).filter(User.role == USER_ROLE_STUDENT)
        if department:
            user_query = user_query.filter(User.department == department)
        if grade:
            user_query = user_query.filter(User.grade == grade)
        if class_name:
            user_query = user_query.filter(User.class_name == class_name)
        students = user_query.order_by(User.id.asc()).all()
        student_ids = [item.id for item in students]

        total_teachers = db.query(func.count(User.id)).filter(User.role == USER_ROLE_TEACHER).scalar() or 0
        total_students = len(student_ids)

        latest_result_map: dict[int, AssessmentResult] = {}
        total_assessments = 0
        if student_ids:
            results_query = db.query(AssessmentResult).filter(AssessmentResult.user_id.in_(student_ids))
            if days > 0:
                cutoff = datetime.now(timezone.utc) - timedelta(days=days)
                results_query = results_query.filter(AssessmentResult.completed_at >= cutoff)
            results = results_query.order_by(AssessmentResult.user_id.asc(), AssessmentResult.completed_at.desc()).all()
            total_assessments = len(results)
            for result in results:
                if result.user_id not in latest_result_map:
                    latest_result_map[result.user_id] = result

        student_rows: list[StudentRiskRecord] = []
        dept_counter: dict[str, dict[str, int]] = {}
        high = medium = low = 0

        for student in students:
            latest = latest_result_map.get(student.id)
            risk = _risk_bucket_from_level(latest.result_level if latest else None)
            if risk == "high":
                high += 1
            elif risk == "medium":
                medium += 1
            elif risk == "low":
                low += 1

            dept_name = student.department or "未分配"
            if dept_name not in dept_counter:
                dept_counter[dept_name] = {"student": 0, "high": 0, "medium": 0, "low": 0}
            dept_counter[dept_name]["student"] += 1
            if risk in ("high", "medium", "low"):
                dept_counter[dept_name][risk] += 1

            student_rows.append(
                StudentRiskRecord(
                    user_id=student.id,
                    name=student.name,
                    email=student.email,
                    department=student.department,
                    grade=student.grade,
                    class_name=student.class_name,
                    latest_score=latest.total_score if latest else None,
                    latest_level=latest.result_level if latest else None,
                    risk_bucket=risk,
                )
            )

        dept_rows = [
            DepartmentSummary(
                department=dept,
                student_count=values["student"],
                high_risk_count=values["high"],
                medium_risk_count=values["medium"],
                low_risk_count=values["low"],
            )
            for dept, values in sorted(dept_counter.items(), key=lambda item: item[0])
        ]

        return CampusOverviewResponse(
            total_students=total_students,
            total_teachers=total_teachers,
            total_assessments=total_assessments,
            high_risk_students=high,
            medium_risk_students=medium,
            low_risk_students=low,
            department_summaries=dept_rows,
            students=student_rows,
        )

    @staticmethod
    def list_audit_logs(
        db: Session,
        limit: int = 50,
        offset: int = 0,
    ) -> list[AuthorizationAuditLog]:
        return (
            db.query(AuthorizationAuditLog)
            .order_by(AuthorizationAuditLog.created_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
