/**
 * 数据分析页面统一配置
 * 包含颜色、图表样式、等级定义等
 * 
 * 设计原则：使用低饱和度柔和配色，降低视觉压力，传达专业与信任感
 */

import { BORDER_RADIUS, COLORS, SHADOWS, SPACING } from './design-system';
import { formatShortDate, formatFullDate } from './helpers';
import { CATEGORY_CONFIG, type Category } from './assessment-constants';

const BAR_RADIUS = Number.parseInt(BORDER_RADIUS.md, 10);

// ============ 结果等级配置 (低饱和度柔和配色) ============
export const RESULT_LEVELS = {
  minimal: {
    label: '无/极轻微',
    color: COLORS.safe.main,        // 绿色语义 #7FBE9F
    bgColor: COLORS.safe.subtle,    // 极浅绿背景
    description: '状态良好'
  },
  mild: {
    label: '轻度',
    color: COLORS.trust.main,       // 绿色品牌 #7FBE9F
    bgColor: COLORS.trust.subtle,   // 极浅蓝背景
    description: '需要关注'
  },
  moderate: {
    label: '中度',
    color: COLORS.attention.main,   // 琥珀警示 #B8860B
    bgColor: COLORS.attention.subtle, // 极浅橙背景
    description: '建议干预'
  },
  moderately_severe: {
    label: '中重度',
    color: COLORS.attention.main,
    // --background 是 HSL 三元组，color-mix 里必须包 hsl()，否则整条颜色非法被丢弃
    bgColor: 'color-mix(in srgb, var(--severity-mid) 16%, hsl(var(--background)) 84%)',
    description: '需要干预'
  },
  severe: {
    label: '重度',
    color: COLORS.alert.main,       // 深红警示 #8B3A3A
    bgColor: COLORS.alert.subtle,   // 极浅红背景
    description: '需要专业帮助'
  }
} as const;

export type ResultLevel = keyof typeof RESULT_LEVELS;

// ============ 量表类别配置 (低饱和度区分色) ============
// 从 assessment-constants 导入，保持向后兼容
export const ASSESSMENT_CATEGORIES = CATEGORY_CONFIG;
export type AssessmentCategory = Category;

// ============ 图表样式配置 (柔和低饱和度) ============
export const CHART_CONFIG = {
  // 图表容器样式
  container: {
    width: '100%',
    minHeight: 350,
    maxHeight: 450
  },
  
  // 通用颜色 (全部使用低饱和度柔和色)
  colors: {
    primary: COLORS.trust.main,     // 柔和蓝
    secondary: COLORS.violet.main,  // 柔和紫
    success: COLORS.safe.main,      // 柔和绿
    warning: COLORS.attention.main, // 柔和橙
    danger: COLORS.alert.main,      // 柔和红
    neutral: COLORS.neutral.main    // 柔和灰蓝
  },
  
   // 折线图配置 (减轻视觉冲击)
  lineChart: {
    strokeWidth: 1.5,
    dot: {
      r: 3,
      strokeWidth: 1.5
    },
    activeDot: {
      r: 5,
      strokeWidth: 1.5
    }
  },
  
  // 柱状图配置 (统一使用12px圆角)
  barChart: {
    radius: [BAR_RADIUS, BAR_RADIUS, 0, 0] as [number, number, number, number],
    barSize: 40
  },
  
  // 饼图配置
  pieChart: {
    innerRadius: 60,
    outerRadius: 100,
    paddingAngle: 2
  },
  
  // 网格和坐标轴 (降低对比度，减少视觉噪音)
  grid: {
    stroke: 'var(--border-subtle)',
    strokeDasharray: '0'
  },
  
  axis: {
    stroke: 'var(--text-tertiary)',
    style: {
      fontSize: 12,
      fill: 'var(--text-secondary)'
    }
  },
  
  // Tooltip 样式 (使用12px圆角，符合MD层级)
  tooltip: {
    contentStyle: {
      backgroundColor: 'var(--bg-surface)',
      border: '1px solid var(--border-default)',
      borderRadius: BORDER_RADIUS.md,
      boxShadow: SHADOWS.elevated.light,
      padding: SPACING.md
    },
    labelStyle: {
      color: 'var(--text-primary)',
      fontWeight: 600,
      marginBottom: SPACING.xs
    },
    // 禁用Recharts自带的平移滑入动画，改用CSS淡入
    defaultProps: {
      isAnimationActive: false,
      cursor: { opacity: 0.1 }
    }
  },
  
  // Legend 样式
  legend: {
    wrapperStyle: {
      paddingTop: SPACING.xl
    },
    iconType: 'circle' as const
  }
} as const;

// ============ 情绪热力图配置 (GitHub风格日历网格) ============
export const HEATMAP_CONFIG = {
  defaultDays: 365,
  emptyColor: 'var(--bg-surface)',
  levels: [
    { key: 'very_low', label: '轻微波动', min: 1, max: 20, color: 'color-mix(in srgb, var(--brand-primary) 18%, var(--bg-surface) 82%)' },
    { key: 'low', label: '轻度负担', min: 21, max: 40, color: 'color-mix(in srgb, var(--brand-primary) 36%, var(--bg-surface) 64%)' },
    { key: 'medium', label: '中等负担', min: 41, max: 60, color: 'color-mix(in srgb, var(--severity-mid) 52%, var(--bg-surface) 48%)' },
    { key: 'high', label: '较高负担', min: 61, max: 80, color: 'color-mix(in srgb, var(--severity-mid) 70%, var(--bg-surface) 30%)' },
    { key: 'very_high', label: '高负担', min: 81, max: 100, color: 'color-mix(in srgb, var(--severity-high) 76%, var(--bg-surface) 24%)' }
  ]
} as const;

export function getHeatmapLevelByScore(score: number | null) {
  if (score === null || score <= 0) {
    return {
      key: 'empty',
      label: '无记录',
      color: HEATMAP_CONFIG.emptyColor,
    } as const;
  }

  const safeScore = Math.max(1, Math.min(100, score));
  const matched = HEATMAP_CONFIG.levels.find((level) => safeScore >= level.min && safeScore <= level.max);

  if (matched) {
    return matched;
  }

  return HEATMAP_CONFIG.levels[HEATMAP_CONFIG.levels.length - 1];
}

// ============ 时间范围配置 ============
export const TIME_RANGES = [
  { value: 7, label: '最近7天' },
  { value: 30, label: '最近30天' },
  { value: 90, label: '最近90天' },
  { value: 365, label: '最近一年' },
  { value: 0, label: '全部' }
] as const;

// ============ 统计卡片图标配置 ============
export const STAT_ICONS = {
  total: 'ClipboardList',
  average: 'TrendingUp',
  frequency: 'Calendar',
  latest: 'Clock'
} as const;

// ============ 工具函数 ============

/**
 * 根据分数获取等级
 */
export function getResultLevel(score: number, category: AssessmentCategory): ResultLevel {
  if (category === 'depression') {
    // PHQ-9: 0-27
    if (score <= 4) return 'minimal';
    if (score <= 9) return 'mild';
    if (score <= 14) return 'moderate';
    if (score <= 19) return 'moderately_severe';
    return 'severe';
  } else if (category === 'anxiety') {
    // GAD-7: 0-21
    if (score <= 4) return 'minimal';
    if (score <= 9) return 'mild';
    if (score <= 14) return 'moderate';
    return 'severe';
  }
  
  // 默认分级
  if (score <= 4) return 'minimal';
  if (score <= 9) return 'mild';
  if (score <= 14) return 'moderate';
  return 'severe';
}

// 日期格式化函数已迁移到 helpers.ts，这里重新导出以保持向后兼容
export { formatShortDate as formatChartDate, formatFullDate };
