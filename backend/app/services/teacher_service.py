"""
教师数据访问服务
"""
from __future__ import annotations

from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError
from app.models.assessment import AssessmentResult
from app.models.authorization import TeacherClassScope
from app.models.user import User
from app.schemas.rbac import StudentRiskRecord, TeacherOverviewResponse
from app.services.privacy_compliance_service import (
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
    TEACHER_OVERVIEW_WINDOW_DAYS,
    build_coverage_metrics,
    build_latest_valid_result_map,
    build_rbac_analytics_semantics,
    build_risk_band_counts,
    count_window_valid_assessments,
    risk_bucket_from_level,
)


class TeacherService:
    """教师服务"""

    @staticmethod
    def _build_empty_response(scope_count: int, detail_level: str | None) -> TeacherOverviewResponse:
        effective_detail_level, detail_access_granted = resolve_detail_policy(
            requested_level=detail_level,
            max_allowed_level=DETAIL_LEVEL_MASKED,
            student_count=0,
        )
        return TeacherOverviewResponse(
            contract_version=RBAC_ANALYTICS_CONTRACT_VERSION,
            semantics=build_rbac_analytics_semantics(),
            window_days=TEACHER_OVERVIEW_WINDOW_DAYS,
            scope_count=scope_count,
            total_students=0,
            total_assessments=0,
            high_risk_students=0,
            medium_risk_students=0,
            low_risk_students=0,
            unknown_risk_students=0,
            risk_band_counts=build_risk_band_counts(high=0, medium=0, low=0, unknown=0),
            coverage=build_coverage_metrics(covered_students=0, total_students=0),
            students=[],
            detail_level=effective_detail_level,
            detail_access_granted=detail_access_granted,
            minimum_group_size=get_min_detail_student_count(),
            retention_days=get_analytics_retention_days(),
        )

    @staticmethod
    def get_teacher_overview(
        db: Session,
        teacher: User,
        detail_level: str | None = None,
    ) -> TeacherOverviewResponse:
        if teacher.role not in ("teacher", "admin"):
            raise ForbiddenError("权限不足")

        apply_retention_cleanup_if_enabled(db)

        scope_query = db.query(TeacherClassScope).filter(
            TeacherClassScope.teacher_id == teacher.id,
            TeacherClassScope.is_active == True,  # noqa: E712
        )
        scopes = scope_query.all()

        if teacher.role == "teacher" and len(scopes) == 0:
            return TeacherService._build_empty_response(scope_count=0, detail_level=detail_level)

        student_query = db.query(User).filter(User.role == "student")
        if teacher.role == "teacher":
            scope_filters = []
            for scope in scopes:
                conditions = []
                if scope.department:
                    conditions.append(User.department == scope.department)
                if scope.grade:
                    conditions.append(User.grade == scope.grade)
                if scope.class_name:
                    conditions.append(User.class_name == scope.class_name)
                if conditions:
                    scope_filters.append(and_(*conditions))
            if scope_filters:
                student_query = student_query.filter(or_(*scope_filters))
            else:
                return TeacherService._build_empty_response(scope_count=0, detail_level=detail_level)

        students = student_query.order_by(User.id.asc()).all()
        student_ids = [item.id for item in students]
        latest_result_map: dict[int, AssessmentResult] = {}
        total_assessments = 0
        if student_ids:
            results_query = db.query(AssessmentResult).filter(AssessmentResult.user_id.in_(student_ids))
            cutoff = build_assessment_cutoff(0)
            if cutoff is not None:
                results_query = results_query.filter(AssessmentResult.completed_at >= cutoff)
            results = results_query.order_by(AssessmentResult.user_id.asc(), AssessmentResult.completed_at.desc()).all()
            latest_result_map = build_latest_valid_result_map(results)
            total_assessments = count_window_valid_assessments(results, window_days=TEACHER_OVERVIEW_WINDOW_DAYS)

        high = medium = low = unknown = 0
        covered_students = 0
        rows: list[StudentRiskRecord] = []
        student_snapshots: list[tuple[int, User, AssessmentResult | None, str]] = []
        for idx, student in enumerate(students, start=1):
            latest = latest_result_map.get(student.id)
            if latest is not None:
                covered_students += 1
            risk = risk_bucket_from_level(latest.result_level if latest else None)
            if risk == "high":
                high += 1
            elif risk == "medium":
                medium += 1
            elif risk == "low":
                low += 1
            else:
                unknown += 1
            student_snapshots.append((idx, student, latest, risk))

        total_students = len(students)
        effective_detail_level, detail_access_granted = resolve_detail_policy(
            requested_level=detail_level,
            max_allowed_level=DETAIL_LEVEL_MASKED,
            student_count=total_students,
        )
        if detail_access_granted:
            for idx, student, latest, risk in student_snapshots:
                rows.append(
                    StudentRiskRecord(
                        user_id=None,
                        name=mask_student_name(student.name, idx),
                        email=mask_student_email(student.email),
                        department=student.department,
                        grade=student.grade,
                        class_name=student.class_name,
                        latest_score=latest.total_score if latest else None,
                        latest_level=latest.result_level if latest else None,
                        latest_completed_at=latest.completed_at if latest else None,
                        risk_bucket=risk,
                    )
                )

        return TeacherOverviewResponse(
            contract_version=RBAC_ANALYTICS_CONTRACT_VERSION,
            semantics=build_rbac_analytics_semantics(),
            window_days=TEACHER_OVERVIEW_WINDOW_DAYS,
            scope_count=len(scopes),
            total_students=total_students,
            total_assessments=total_assessments,
            high_risk_students=high,
            medium_risk_students=medium,
            low_risk_students=low,
            unknown_risk_students=unknown,
            risk_band_counts=build_risk_band_counts(high=high, medium=medium, low=low, unknown=unknown),
            coverage=build_coverage_metrics(covered_students=covered_students, total_students=total_students),
            students=rows,
            detail_level=effective_detail_level,
            detail_access_granted=detail_access_granted,
            minimum_group_size=get_min_detail_student_count(),
            retention_days=get_analytics_retention_days(),
        )
