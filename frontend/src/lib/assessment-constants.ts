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
  normal:              { text: '正常', color: 'text-[color:var(--severity-low-ink)]', bg: 'bg-[color:var(--severity-low)]' },
  minimal:             { text: '最小', color: 'text-[color:var(--severity-low-ink)]', bg: 'bg-[color:var(--severity-low)]' },
  // ⚠️ 这里曾写 `text-[color:hsl(var(--primary))]`。`--primary` 是 HSL 三元组没错，
  // 但它本身是**浅色底纹**（hsl(32 43% 88%) = #EDE1D3），当文字色用压在卡片底上
  // 只有约 1.2:1——「轻度」这个等级标签实际上是看不见的。文字改用品牌墨色。
  mild:                { text: '轻度', color: 'text-[color:var(--text-brand)]', bg: 'bg-[color:hsl(var(--primary))]' },
  moderate:            { text: '中度', color: 'text-[color:var(--severity-mid-ink)]', bg: 'bg-[color:var(--severity-mid)]' },
  'moderately-severe': { text: '中重度', color: 'text-[color:var(--severity-mid-ink)]', bg: 'bg-[color:var(--severity-mid)]' },
  severe:              { text: '重度', color: 'text-[color:var(--severity-high-ink)]', bg: 'bg-[color:var(--severity-high)]' },
};

/**
 * 把后端下发的 severity 归一化成 `LEVEL_CONFIG` 的键。
 * ⚠️ 后端用**下划线**（`moderately_severe`），前端这张表用**连字符**（`moderately-severe`）——
 * 不做归一化的话「中重度」这一档会静默落到兜底色。
 */
function normalizeSeverity(severity?: string | null): string {
  return (severity ?? '').trim().toLowerCase().replace(/_/g, '-');
}

/**
 * 等级展示文案。
 *
 * ⚠️ 优先用后端下发的 `result_level`：它是**各量表自定义**的文案
 * （「轻度抑郁」「无明显失眠」「幸福感较低」…），信息量远大于这里的通用文案（「轻度」）。
 * 只有在 `result_level` 缺失时才退回通用文案。
 *
 * ⚠️ 反过来**不能**拿 `result_level` 去查配色 —— 它是开放集合，查表必然落空，
 * 配色必须走 `severity`（闭集枚举）。
 */
export function getLevelDisplayText(
  resultLevel?: string | null,
  severity?: string | null,
): string {
  const label = (resultLevel ?? '').trim();
  if (label) return label;
  return LEVEL_CONFIG[normalizeSeverity(severity)]?.text ?? '已评估';
}

/**
 * severity → 风险色 token 对（填充色 / 墨色）。
 *
 * ⚠️ 徽章必须「浅填充底 + **墨色**文字」：`--severity-*` 填充值当文字对卡片底只有
 * 2–3:1，不达 AA。返回 null 表示未知等级，调用方自己决定兜底。
 */
export function getSeverityTone(
  severity?: string | null,
): { tone: string; ink: string } | null {
  const key = normalizeSeverity(severity);
  if (!key) return null;
  if (key === 'normal' || key === 'minimal' || key === 'mild') {
    return { tone: '--severity-low', ink: '--severity-low-ink' };
  }
  if (key === 'moderately-severe' || key === 'severe') {
    return { tone: '--severity-high', ink: '--severity-high-ink' };
  }
  if (key === 'moderate') {
    return { tone: '--severity-mid', ink: '--severity-mid-ink' };
  }
  return null;
}

/**
 * 获取等级通用文案（入参是 **severity 代码**）。信息量不如 `result_level`，
 * 一般请用 `getLevelDisplayText`。
 */
export function getLevelText(severity?: string | null): string {
  return LEVEL_CONFIG[normalizeSeverity(severity)]?.text ?? '';
}

/**
 * 获取等级文字颜色 class（Tailwind）。入参是 **severity 代码**，不是 `result_level`。
 */
export function getLevelColor(severity?: string | null): string {
  return LEVEL_CONFIG[normalizeSeverity(severity)]?.color ?? 'text-[color:var(--text-secondary)]';
}

/**
 * 获取等级进度条背景色 class（Tailwind）。入参是 **severity 代码**。
 */
export function getLevelBgColor(severity?: string | null): string {
  return LEVEL_CONFIG[normalizeSeverity(severity)]?.bg ?? 'bg-[color:var(--border-default)]';
}
