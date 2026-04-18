"""
RBAC 管理看板统计合同与语义工具。
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Iterable

from app.models.assessment import AssessmentResult
from app.schemas.rbac import CoverageMetrics, RbacAnalyticsSemantics, RiskBandCounts, RiskBandThresholds

RBAC_ANALYTICS_CONTRACT_VERSION = "rbac-analytics-v1"
TEACHER_OVERVIEW_WINDOW_DAYS = 30

HIGH_RISK_LEVELS = frozenset({"severe", "moderately_severe", "high", "重度"})
MEDIUM_RISK_LEVELS = frozenset({"moderate", "中度"})
LOW_RISK_LEVELS = frozenset({"mild", "minimal", "轻度", "低"})


def _normalize_level(level: str | None) -> str:
    return (level or "").strip().lower()


def _normalize_datetime(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value
    return value.astimezone(timezone.utc).replace(tzinfo=None)


def is_valid_assessment_record(result: AssessmentResult) -> bool:
    """有效记录：completed_at 存在且 result_level 非空（用于学生状态计算）。"""
    return result.completed_at is not None and _normalize_level(result.result_level) != ""


def risk_bucket_from_level(level: str | None) -> str:
    normalized = _normalize_level(level)
    if normalized in HIGH_RISK_LEVELS:
        return "high"
    if normalized in MEDIUM_RISK_LEVELS:
        return "medium"
    if normalized in LOW_RISK_LEVELS:
        return "low"
    return "unknown"


def build_latest_valid_result_map(results: Iterable[AssessmentResult]) -> dict[int, AssessmentResult]:
    """
    从按 user_id + completed_at 倒序的结果集中，提取每位学生最新有效记录。
    """
    latest_result_map: dict[int, AssessmentResult] = {}
    for result in results:
        if result.user_id in latest_result_map:
            continue
        if not is_valid_assessment_record(result):
            continue
        latest_result_map[result.user_id] = result
    return latest_result_map


def count_window_valid_assessments(
    results: Iterable[AssessmentResult],
    window_days: int,
    now: datetime | None = None,
) -> int:
    if now is None:
        now = datetime.now(timezone.utc).replace(tzinfo=None)
    else:
        now = _normalize_datetime(now) or datetime.now(timezone.utc).replace(tzinfo=None)
    if window_days <= 0:
        return sum(1 for item in results if is_valid_assessment_record(item))

    cutoff = now - timedelta(days=window_days)
    return sum(
        1
        for item in results
        if is_valid_assessment_record(item)
        and ((completed_at := _normalize_datetime(item.completed_at)) is not None)
        and completed_at >= cutoff
    )


def build_risk_band_counts(*, high: int, medium: int, low: int, unknown: int) -> RiskBandCounts:
    return RiskBandCounts(high=high, medium=medium, low=low, unknown=unknown)


def build_coverage_metrics(*, covered_students: int, total_students: int) -> CoverageMetrics:
    coverage_rate = covered_students / total_students if total_students else 0.0
    return CoverageMetrics(
        covered_students=covered_students,
        total_students=total_students,
        coverage_rate=round(coverage_rate, 4),
    )


def build_rbac_analytics_semantics() -> RbacAnalyticsSemantics:
    return RbacAnalyticsSemantics(
        contract_version=RBAC_ANALYTICS_CONTRACT_VERSION,
        student_status_record_rule="latest_valid_record",
        aggregation_window_rule="valid_assessment_completed_at_gte_now_minus_window_days",
        risk_counting_rule="count_each_student_once_by_latest_valid_record",
        coverage_rule="students_with_latest_valid_record_divided_by_total_students",
        risk_band_thresholds=RiskBandThresholds(
            high=sorted(HIGH_RISK_LEVELS),
            medium=sorted(MEDIUM_RISK_LEVELS),
            low=sorted(LOW_RISK_LEVELS),
        ),
    )
