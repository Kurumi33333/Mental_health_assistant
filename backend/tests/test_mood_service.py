from app.services.mood_service import _calculate_current_streak_days


def test_calculate_current_streak_days_counts_latest_consecutive_dates():
    assert _calculate_current_streak_days([
        '2026-05-01',
        '2026-05-02',
        '2026-05-03',
    ]) == 3


def test_calculate_current_streak_days_stops_at_first_gap_from_latest_date():
    assert _calculate_current_streak_days([
        '2026-05-01',
        '2026-05-03',
        '2026-05-04',
        '2026-05-05',
    ]) == 3
