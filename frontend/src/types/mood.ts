/**
 * 情绪打卡相关类型定义
 */

export interface MoodCheckinBase {
  checkin_date: string;
  mood_score: number;
  energy_score: number | null;
  stress_score: number | null;
  note: string | null;
}

export type MoodCheckinCreate = MoodCheckinBase;

export interface MoodCheckin extends MoodCheckinBase {
  id: number;
  user_id: number;
  created_at: string;
  updated_at: string;
}

export interface MoodTrendDataPoint {
  date: string;
  score: number;
  level: string | null;
  template_name: string;
  category: string | null;
  energy_score: number | null;
  stress_score: number | null;
}

export interface MoodStatisticsOverview {
  total_count: number;
  average_score: number;
  latest_score: number | null;
  latest_date: string | null;
  current_streak_days: number;
  frequency_per_week: number;
}

export interface MoodAnalyticsResponse {
  overview: MoodStatisticsOverview;
  trend_data: MoodTrendDataPoint[];
  retention_days: number;
  privacy_notice: string;
}

export interface TeacherMoodHeatmapResponse extends MoodAnalyticsResponse {
  window_days: number;
  scope_count: number;
  total_students: number;
  minimum_group_size: number;
  detail_level: 'aggregate';
  detail_access_granted: boolean;
  department: string | null;
  grade: string | null;
  class_name: string | null;
  title: string;
  description: string;
}
