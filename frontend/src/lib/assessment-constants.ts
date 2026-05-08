/**
 * 量表评估相关常量配置
 * 统一管理量表分类、图标、颜色等配置
 */

import { COLORS } from './design-system';

export type ScoreDirection = 'higher_better' | 'higher_worse';

// ============ 量表分类配置 ============
export const CATEGORY_CONFIG = {
  depression: {
    icon: '😔',
    label: '抑郁评估',
    color: COLORS.violet.main,      // 绿色品牌 #7FBE9F
    maxScore: 27,
    scoreDirection: 'higher_worse' as const,
  },
  anxiety: {
    icon: '😰',
    label: '焦虑评估',
    color: COLORS.cyan.main,        // 绿色品牌 #7FBE9F
    maxScore: 21,
    scoreDirection: 'higher_worse' as const,
  },
  stress: {
    icon: '😓',
    label: '压力量表',
    color: COLORS.pink.main,        // 琥珀警示 #B8860B
    maxScore: 40,
    scoreDirection: 'higher_worse' as const,
  },
  sleep: {
    icon: '😴',
    label: '睡眠评估',
    color: COLORS.trust.main,
    maxScore: 28,
    scoreDirection: 'higher_worse' as const,
  },
  wellbeing: {
    icon: '🌱',
    label: '幸福感评估',
    color: COLORS.safe.main,
    maxScore: 25,
    scoreDirection: 'higher_better' as const,
  }
} as const;

export type Category = keyof typeof CATEGORY_CONFIG;

// ============ 工具函数 ============

/**
 * 获取分类图标
 */
export function getCategoryIcon(category: string): string {
  return CATEGORY_CONFIG[category as Category]?.icon || '📋';
}

/**
 * 获取分类标签
 */
export function getCategoryLabel(category: string): string {
  return CATEGORY_CONFIG[category as Category]?.label || category;
}

/**
 * 获取分类颜色
 */
export function getCategoryColor(category: string): string {
  return CATEGORY_CONFIG[category as Category]?.color || COLORS.neutral.main;
}

/**
 * 获取分类最大分数
 */
export function getCategoryMaxScore(category: string): number {
  return CATEGORY_CONFIG[category as Category]?.maxScore || 100;
}

/**
 * 获取分类分数方向（高分更好 / 高分更差）
 */
export function getCategoryScoreDirection(category: string): ScoreDirection {
  return CATEGORY_CONFIG[category as Category]?.scoreDirection ?? 'higher_worse';
}

// ============ 结果等级工具函数 ============

const LEVEL_CONFIG: Record<string, { text: string; color: string; bg: string }> = {
  normal:              { text: '正常', color: 'text-[color:var(--severity-low)]', bg: 'bg-[color:var(--severity-low)]' },
  minimal:             { text: '最小', color: 'text-[color:var(--severity-low)]', bg: 'bg-[color:var(--severity-low)]' },
  mild:                { text: '轻度', color: 'text-[color:var(--primary)]', bg: 'bg-[color:var(--primary)]' },
  moderate:            { text: '中度', color: 'text-[color:var(--severity-mid)]', bg: 'bg-[color:var(--severity-mid)]' },
  'moderately-severe': { text: '中重度', color: 'text-[color:var(--severity-mid)]', bg: 'bg-[color:var(--severity-mid)]' },
  severe:              { text: '重度', color: 'text-[color:var(--severity-high)]', bg: 'bg-[color:var(--severity-high)]' },
};

/**
 * 获取等级文本（中文）
 */
export function getLevelText(level: string): string {
  return LEVEL_CONFIG[level]?.text ?? level;
}

/**
 * 获取等级文字颜色 class（Tailwind）
 */
export function getLevelColor(level: string): string {
  return LEVEL_CONFIG[level]?.color ?? 'text-[color:var(--text-secondary)]';
}

/**
 * 获取等级进度条背景色 class（Tailwind）
 */
export function getLevelBgColor(level: string): string {
  return LEVEL_CONFIG[level]?.bg ?? 'bg-[color:var(--border-default)]';
}
