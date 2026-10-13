/**
 * 数据分析相关类型定义
 */

export interface StatisticsOverview {
  total_count: number;
  average_score: number;
  latest_score: number | null;
  latest_date: string | null;
  frequency_per_week: number;
}

export interface TrendDataPoint {
  date: string;
  score: number;
  level: string | null;
  template_name: string;
  category: string | null;
}

export interface UnifiedTrendDataPoint {
  date: string;
  score: number;
  raw_count: number;
  template_count: number;
}

export interface UnifiedTrendMeta {
  index_name: string;
  index_range: string;
  direction: 'higher_better' | 'higher_worse';
  default_weight_standard: number;
  default_weight_quick: number;
  score_formula: string;
}

export interface LevelDistribution {
  /** 等级文案（各量表自定义，开放集合，**只用于展示**） */
  level: string;
  /**
   * 等级对应的闭集枚举，用于上色。
   * ⚠️ 与 `level` 是两回事：拿中文标签反查枚举必然落空（见 assessment-constants.ts）。
   */
  severity: string | null;
  count: number;
  percentage: number;
}

export interface CategoryComparison {
  category: string;
  template_name: string;
  average_score: number;
  count: number;
  latest_score: number | null;
}

export interface AnalyticsData {
  overview: StatisticsOverview;
  trend_data: TrendDataPoint[];
  unified_trend_data: UnifiedTrendDataPoint[];
  unified_trend_meta: UnifiedTrendMeta;
  level_distribution: LevelDistribution[];
  category_comparison: CategoryComparison[];
  retention_days: number;
  privacy_notice: string;
}
