"""
校园隐私合规策略服务
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.assessment import AssessmentResult

DETAIL_LEVEL_AGGREGATE = "aggregate"
DETAIL_LEVEL_MASKED = "masked"
DETAIL_LEVEL_IDENTIFIED = "identified"

DETAIL_LEVEL_ORDER = {
    DETAIL_LEVEL_AGGREGATE: 0,
    DETAIL_LEVEL_MASKED: 1,
    DETAIL_LEVEL_IDENTIFIED: 2,
}
DETAIL_LEVEL_CHOICES = tuple(DETAIL_LEVEL_ORDER.keys())


def _db_utcnow() -> datetime:
    """返回与 SQLite/PostgreSQL 兼容的 UTC 时间"""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def get_analytics_retention_days() -> int:
    """获取测评数据保留天数"""
    return get_settings().CN_ANALYTICS_RETENTION_DAYS


def get_min_detail_student_count() -> int:
    """获取最小明细展示人数阈值"""
    return get_settings().CN_DETAIL_MIN_STUDENT_COUNT


def apply_retention_cleanup_if_enabled(db: Session) -> int:
    """按配置执行过期测评数据删除（默认关闭）"""
    settings = get_settings()
    if (not settings.CN_CAMPUS_PRIVACY_ENABLED) or (not settings.CN_RETENTION_DELETE_ENABLED):
        return 0

    retention_days = settings.CN_ANALYTICS_RETENTION_DAYS
    if retention_days <= 0:
        return 0

    cutoff = _db_utcnow() - timedelta(days=retention_days)
    deleted_rows = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.completed_at < cutoff)
        .delete(synchronize_session=False)
    )
    if deleted_rows > 0:
        db.commit()
    return deleted_rows


def build_assessment_cutoff(days: int = 0) -> datetime | None:
    """构建测评数据有效时间下界（同时叠加 retention 与查询 days）"""
    settings = get_settings()
    now = _db_utcnow()
    cutoffs: list[datetime] = []
    if settings.CN_CAMPUS_PRIVACY_ENABLED and settings.CN_ANALYTICS_RETENTION_DAYS > 0:
        cutoffs.append(now - timedelta(days=settings.CN_ANALYTICS_RETENTION_DAYS))
    if days > 0:
        cutoffs.append(now - timedelta(days=days))
    if not cutoffs:
        return None
    return max(cutoffs)


def _normalize_level(raw_level: str | None, fallback: str) -> str:
    normalized = (raw_level or fallback or "").strip().lower()
    if normalized not in DETAIL_LEVEL_ORDER:
        return fallback
    return normalized


def resolve_detail_policy(
    requested_level: str | None,
    max_allowed_level: str,
    student_count: int,
) -> tuple[str, bool]:
    """
    解析详情展示策略。

    Returns:
        (effective_level, detail_access_granted)
    """
    settings = get_settings()

    if not settings.CN_CAMPUS_PRIVACY_ENABLED:
        fallback = DETAIL_LEVEL_IDENTIFIED
    else:
        fallback = settings.CN_RBAC_DEFAULT_DETAIL_LEVEL
    requested = _normalize_level(requested_level, fallback)
    max_allowed = _normalize_level(max_allowed_level, DETAIL_LEVEL_IDENTIFIED)

    if DETAIL_LEVEL_ORDER[requested] > DETAIL_LEVEL_ORDER[max_allowed]:
        requested = max_allowed

    if requested == DETAIL_LEVEL_AGGREGATE:
        return DETAIL_LEVEL_AGGREGATE, False

    if settings.CN_CAMPUS_PRIVACY_ENABLED and student_count < settings.CN_DETAIL_MIN_STUDENT_COUNT:
        return DETAIL_LEVEL_AGGREGATE, False

    return requested, True


def mask_student_name(name: str | None, index: int) -> str:
    """脱敏学生姓名"""
    stripped = (name or "").strip()
    if not stripped:
        return f"学生{index:03d}"
    if len(stripped) == 1:
        return f"{stripped}同学"
    return f"{stripped[0]}同学"


def mask_student_email(email: str) -> str:
    """脱敏邮箱，仅保留首字符与域名"""
    local, sep, domain = email.partition("@")
    if not sep:
        return "匿名用户"
    masked_local = f"{local[:1]}***" if local else "***"
    return f"{masked_local}@{domain}"
