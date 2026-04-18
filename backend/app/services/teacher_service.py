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
from app.services.admin_service import _risk_bucket_from_level


class TeacherService:
    """教师服务"""

    @staticmethod
    def get_teacher_overview(db: Session, teacher: User) -> TeacherOverviewResponse:
        if teacher.role not in ("teacher", "admin"):
            raise ForbiddenError("权限不足")

        scope_query = db.query(TeacherClassScope).filter(
            TeacherClassScope.teacher_id == teacher.id,
            TeacherClassScope.is_active == True,  # noqa: E712
        )
        scopes = scope_query.all()

        if teacher.role == "teacher" and len(scopes) == 0:
            return TeacherOverviewResponse(
                scope_count=0,
                total_students=0,
                high_risk_students=0,
                medium_risk_students=0,
                low_risk_students=0,
                students=[],
            )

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
                return TeacherOverviewResponse(
                    scope_count=0,
                    total_students=0,
                    high_risk_students=0,
                    medium_risk_students=0,
                    low_risk_students=0,
                    students=[],
                )

        students = student_query.order_by(User.id.asc()).all()
        student_ids = [item.id for item in students]
        latest_result_map: dict[int, AssessmentResult] = {}
        if student_ids:
            results = (
                db.query(AssessmentResult)
                .filter(AssessmentResult.user_id.in_(student_ids))
                .order_by(AssessmentResult.user_id.asc(), AssessmentResult.completed_at.desc())
                .all()
            )
            for result in results:
                if result.user_id not in latest_result_map:
                    latest_result_map[result.user_id] = result

        high = medium = low = 0
        rows: list[StudentRiskRecord] = []
        for student in students:
            latest = latest_result_map.get(student.id)
            risk = _risk_bucket_from_level(latest.result_level if latest else None)
            if risk == "high":
                high += 1
            elif risk == "medium":
                medium += 1
            elif risk == "low":
                low += 1
            rows.append(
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

        return TeacherOverviewResponse(
            scope_count=len(scopes),
            total_students=len(students),
            high_risk_students=high,
            medium_risk_students=medium,
            low_risk_students=low,
            students=rows,
        )
