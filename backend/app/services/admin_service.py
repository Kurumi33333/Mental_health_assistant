"""
管理员服务
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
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
from app.services.privacy_compliance_service import (
    DETAIL_LEVEL_IDENTIFIED,
    DETAIL_LEVEL_MASKED,
    apply_retention_cleanup_if_enabled,
    build_assessment_cutoff,
    get_analytics_retention_days,
    get_min_detail_student_count,
    mask_student_email,
    mask_student_name,
    resolve_detail_policy,
)
from app.services.rbac_analytics_contract import (
    RBAC_ANALYTICS_CONTRACT_VERSION,
    build_coverage_metrics,
    build_latest_valid_result_map,
    build_rbac_analytics_semantics,
    build_risk_band_counts,
    count_window_valid_assessments,
    risk_bucket_from_level,
)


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
        detail_level: str | None = None,
    ) -> CampusOverviewResponse:
        apply_retention_cleanup_if_enabled(db)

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
        valid_assessments_in_window = 0
        total_assessments = 0
        if student_ids:
            results_query = db.query(AssessmentResult).filter(AssessmentResult.user_id.in_(student_ids))
            cutoff = build_assessment_cutoff(0)
            if cutoff is not None:
                results_query = results_query.filter(AssessmentResult.completed_at >= cutoff)
            results = results_query.order_by(AssessmentResult.user_id.asc(), AssessmentResult.completed_at.desc()).all()
            latest_result_map = build_latest_valid_result_map(results)
            valid_assessments_in_window = count_window_valid_assessments(results, window_days=days)
            total_assessments = valid_assessments_in_window

        student_rows: list[StudentRiskRecord] = []
        student_snapshots: list[tuple[int, User, AssessmentResult | None, str]] = []
        dept_counter: dict[str, dict[str, int]] = {}
        high = medium = low = unknown = 0
        covered_students = 0

        for idx, student in enumerate(students, start=1):
            latest = latest_result_map.get(student.id)
            if latest is not None:
                covered_students += 1
            # 优先用归一化 severity；存量行没有时退回 result_level（老口径，可能落 unknown）。
            risk = risk_bucket_from_level(latest.severity or latest.result_level if latest else None)
            if risk == "high":
                high += 1
            elif risk == "medium":
                medium += 1
            elif risk == "low":
                low += 1
            else:
                unknown += 1

            dept_name = student.department or "未分配"
            if dept_name not in dept_counter:
                dept_counter[dept_name] = {"student": 0, "high": 0, "medium": 0, "low": 0, "unknown": 0}
            dept_counter[dept_name]["student"] += 1
            if risk in ("high", "medium", "low"):
                dept_counter[dept_name][risk] += 1
            else:
                dept_counter[dept_name]["unknown"] += 1

            student_snapshots.append((idx, student, latest, risk))

        effective_detail_level, detail_access_granted = resolve_detail_policy(
            requested_level=detail_level,
            max_allowed_level=DETAIL_LEVEL_IDENTIFIED,
            student_count=total_students,
        )
        if detail_access_granted:
            for idx, student, latest, risk in student_snapshots:
                is_masked = effective_detail_level == DETAIL_LEVEL_MASKED
                student_rows.append(
                    StudentRiskRecord(
                        user_id=None if is_masked else student.id,
                        name=mask_student_name(student.name, idx) if is_masked else student.name,
                        email=mask_student_email(student.email) if is_masked else student.email,
                        department=student.department,
                        grade=student.grade,
                        class_name=student.class_name,
                        latest_score=latest.total_score if latest else None,
                        latest_level=latest.result_level if latest else None,
                        latest_completed_at=latest.completed_at if latest else None,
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
                unknown_risk_count=values["unknown"],
            )
            for dept, values in sorted(dept_counter.items(), key=lambda item: item[0])
        ]

        return CampusOverviewResponse(
            contract_version=RBAC_ANALYTICS_CONTRACT_VERSION,
            semantics=build_rbac_analytics_semantics(),
            window_days=days,
            total_students=total_students,
            total_teachers=total_teachers,
            total_assessments=total_assessments,
            high_risk_students=high,
            medium_risk_students=medium,
            low_risk_students=low,
            unknown_risk_students=unknown,
            risk_band_counts=build_risk_band_counts(high=high, medium=medium, low=low, unknown=unknown),
            coverage=build_coverage_metrics(covered_students=covered_students, total_students=total_students),
            department_summaries=dept_rows,
            students=student_rows,
            detail_level=effective_detail_level,
            detail_access_granted=detail_access_granted,
            minimum_group_size=get_min_detail_student_count(),
            retention_days=get_analytics_retention_days(),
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
