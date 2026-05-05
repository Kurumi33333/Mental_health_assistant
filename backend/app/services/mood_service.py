"""
情绪打卡业务服务
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.constants import USER_ROLE_ADMIN
from app.core.exceptions import ForbiddenError
from app.core.config import get_settings
from app.models.authorization import TeacherClassScope
from app.models.mood_checkin import MoodCheckin
from app.models.user import User
from app.schemas.mood import (
    MoodAnalyticsResponse,
    MoodCheckinCreate,
    MoodCheckinResponse,
    MoodStatisticsOverview,
    MoodTrendDataPoint,
    TeacherMoodHeatmapResponse,
)

MOOD_LEVEL_LABELS = {
    5: "状态很好",
    4: "状态较好",
    3: "状态平稳",
    2: "状态偏低",
    1: "状态较差",
}


def _db_today() -> date:
    return datetime.now(timezone.utc).date()


def _normalize_date(value: date | str | None) -> str:
    if value is None:
        return _db_today().isoformat()
    if isinstance(value, str):
        return value[:10]
    return value.isoformat()


def _mood_level(score: float | int | None) -> str | None:
    if score is None:
        return None
    rounded = int(round(float(score)))
    return MOOD_LEVEL_LABELS.get(rounded, "状态平稳")


def _build_trend_point(checkin: MoodCheckin) -> MoodTrendDataPoint:
    return MoodTrendDataPoint(
        date=checkin.checkin_date,
        score=checkin.mood_score,
        level=_mood_level(checkin.mood_score),
        template_name="情绪打卡",
        category="mood",
        energy_score=checkin.energy_score,
        stress_score=checkin.stress_score,
    )


def _calculate_current_streak_days(checkin_dates: list[str]) -> int:
    normalized_dates = sorted({date.fromisoformat(item[:10]) for item in checkin_dates if item})
    if not normalized_dates:
        return 0

    streak_days = 1
    previous_date = normalized_dates[-1]
    for current_date in reversed(normalized_dates[:-1]):
        if (previous_date - current_date).days != 1:
            break
        streak_days += 1
        previous_date = current_date

    return streak_days


def _build_overview(
    points: list[MoodTrendDataPoint],
    window_days: int,
    *,
    current_streak_days: int = 0,
) -> MoodStatisticsOverview:
    total_count = len(points)
    scores = [item.score for item in points]
    average_score = round(sum(scores) / total_count, 2) if total_count else 0.0
    latest = points[-1] if points else None
    effective_window = window_days if window_days > 0 else max(total_count or 7, 7)
    frequency_per_week = round((total_count / effective_window) * 7, 2) if effective_window else 0.0
    return MoodStatisticsOverview(
        total_count=total_count,
        average_score=average_score,
        latest_score=latest.score if latest else None,
        latest_date=latest.date if latest else None,
        current_streak_days=current_streak_days,
        frequency_per_week=frequency_per_week,
    )


class MoodService:
    """情绪打卡服务"""

    @staticmethod
    def upsert_checkin(db: Session, user: User, data: MoodCheckinCreate) -> MoodCheckin:
        checkin_date = _normalize_date(data.checkin_date)
        existing = (
            db.query(MoodCheckin)
            .filter(MoodCheckin.user_id == user.id, MoodCheckin.checkin_date == checkin_date)
            .first()
        )

        payload = {
            "user_id": user.id,
            "checkin_date": checkin_date,
            "mood_score": data.mood_score,
            "energy_score": data.energy_score,
            "stress_score": data.stress_score,
            "note": data.note,
        }

        if existing is None:
            checkin = MoodCheckin(**payload)
            db.add(checkin)
        else:
            for key, value in payload.items():
                setattr(existing, key, value)
            checkin = existing

        db.commit()
        db.refresh(checkin)
        return checkin

    @staticmethod
    def get_user_checkins(
        db: Session,
        user: User,
        start_date: date | None = None,
        end_date: date | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> list[MoodCheckin]:
        query = db.query(MoodCheckin).filter(MoodCheckin.user_id == user.id)
        if start_date is not None:
            query = query.filter(MoodCheckin.checkin_date >= start_date.isoformat())
        if end_date is not None:
            query = query.filter(MoodCheckin.checkin_date <= end_date.isoformat())
        return (
            query.order_by(MoodCheckin.checkin_date.desc(), MoodCheckin.id.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )

    @staticmethod
    def get_user_analytics(
        db: Session,
        user: User,
        days: int = 30,
    ) -> MoodAnalyticsResponse:
        cutoff = None
        if days > 0:
            cutoff = (_db_today() - timedelta(days=days - 1)).isoformat()

        query = db.query(MoodCheckin).filter(MoodCheckin.user_id == user.id)
        if cutoff is not None:
            query = query.filter(MoodCheckin.checkin_date >= cutoff)

        checkins = query.order_by(MoodCheckin.checkin_date.asc(), MoodCheckin.id.asc()).all()
        trend_data = [_build_trend_point(item) for item in checkins]
        streak_rows = (
            db.query(MoodCheckin.checkin_date)
            .filter(MoodCheckin.user_id == user.id)
            .order_by(MoodCheckin.checkin_date.asc(), MoodCheckin.id.asc())
            .all()
        )
        current_streak_days = _calculate_current_streak_days([row.checkin_date for row in streak_rows])
        return MoodAnalyticsResponse(
            overview=_build_overview(trend_data, days, current_streak_days=current_streak_days),
            trend_data=trend_data,
            retention_days=get_settings().CN_ANALYTICS_RETENTION_DAYS,
            privacy_notice=f"统计结果默认仅展示近 {get_settings().CN_ANALYTICS_RETENTION_DAYS} 天数据，用于个人心理支持，不用于公开排名。",
        )

    @staticmethod
    def _visible_student_query(db: Session, teacher: User):
        query = db.query(User).filter(User.role == "student")
        if teacher.role == USER_ROLE_ADMIN:
            return query

        scopes = (
            db.query(TeacherClassScope)
            .filter(TeacherClassScope.teacher_id == teacher.id, TeacherClassScope.is_active == True)  # noqa: E712
            .all()
        )
        if not scopes:
            return query.filter(False)

        from sqlalchemy import and_, or_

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
        if not scope_filters:
            return query.filter(False)
        return query.filter(or_(*scope_filters))

    @staticmethod
    def get_teacher_heatmap(
        db: Session,
        teacher: User,
        *,
        days: int = 30,
        department: str | None = None,
        grade: str | None = None,
        class_name: str | None = None,
    ) -> TeacherMoodHeatmapResponse:
        if teacher.role not in ("teacher", USER_ROLE_ADMIN):
            raise ForbiddenError("权限不足")

        student_query = MoodService._visible_student_query(db, teacher)
        if department:
            student_query = student_query.filter(User.department == department)
        if grade:
            student_query = student_query.filter(User.grade == grade)
        if class_name:
            student_query = student_query.filter(User.class_name == class_name)

        students = student_query.order_by(User.id.asc()).all()
        student_ids = [item.id for item in students]
        cutoff = (_db_today() - timedelta(days=days - 1)).isoformat() if days > 0 else None

        trend_points: list[MoodTrendDataPoint] = []
        if student_ids:
            agg_query = (
                db.query(
                    MoodCheckin.checkin_date.label("checkin_date"),
                    func.avg(MoodCheckin.mood_score).label("avg_score"),
                    func.count(MoodCheckin.id).label("count"),
                )
                .filter(MoodCheckin.user_id.in_(student_ids))
            )
            if cutoff is not None:
                agg_query = agg_query.filter(MoodCheckin.checkin_date >= cutoff)
            rows = agg_query.group_by(MoodCheckin.checkin_date).order_by(MoodCheckin.checkin_date.asc()).all()
            trend_points = [
                MoodTrendDataPoint(
                    date=row.checkin_date,
                    score=int(round(float(row.avg_score or 0))),
                    level=_mood_level(row.avg_score),
                    template_name="情绪打卡",
                    category="mood",
                )
                for row in rows
            ]

        overview = _build_overview(trend_points, days)
        return TeacherMoodHeatmapResponse(
            overview=overview,
            trend_data=trend_points,
            retention_days=get_settings().CN_ANALYTICS_RETENTION_DAYS,
            privacy_notice=f"教师端默认仅展示近 {get_settings().CN_ANALYTICS_RETENTION_DAYS} 天的聚合情绪数据。",
            window_days=days,
            scope_count=len(student_ids),
            total_students=len(student_ids),
            minimum_group_size=get_settings().CN_DETAIL_MIN_STUDENT_COUNT,
            department=department,
            grade=grade,
            class_name=class_name,
        )
