/**
 * 量表评估相关常量配置
 * 统一管理量表分类、图标、颜色等配置
 */

import { COLORS } from './design-system';

// ============ 量表分类配置 ============
export const CATEGORY_CONFIG = {
  depression: {
    icon: '😔',
    label: 'PHQ-9 抑郁',
    color: COLORS.violet.main,      // 柔和紫 #8b78c9
    maxScore: 27
  },
  anxiety: {
    icon: '😰',
    label: 'GAD-7 焦虑',
    color: COLORS.cyan.main,        // 柔和青 #4bb8c9
    maxScore: 21
  },
  stress: {
    icon: '😓',
    label: '压力量表',
    color: COLORS.pink.main,        // 柔和粉 #d678ab
    maxScore: 40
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
