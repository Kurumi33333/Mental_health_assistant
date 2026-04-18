/**
 * 动画预设库
 * 
 * 设计原则（医疗心理健康产品）：
 * - 温和不急促：避免快速动画引发不适
 * - 可预期：使用标准缓动曲线
 * - 克制：避免过度的弹跳、缩放等炫技效果
 * - 稳定：保持视觉稳定性，不使用剧烈位移
 * 
 * 动画时长标准：
 * - 统一从 design-system 的 motion token 读取
 * - fast/default/slow 对应 motion-duration-fast/normal/slow
 * 
 * 缓动函数：
 * - 统一从 design-system 的 motion token 读取
 */

import { MOTION, TRANSITIONS } from '@/lib/design-system';

function msToSeconds(ms: string): number {
  const parsed = Number.parseFloat(ms.replace('ms', '').trim());
  return Number.isFinite(parsed) ? parsed / 1000 : 0;
}

// ============ 基础动画配置 ============
export const ANIMATION_CONFIG = {
  // 动画时长
  duration: {
    fast: TRANSITIONS.fast,
    default: TRANSITIONS.default,
    slow: TRANSITIONS.slow,
  },
  
  // 缓动曲线
  easing: {
    easeOut: TRANSITIONS.ease,
    easeInOut: TRANSITIONS.ease,
    gentle: MOTION.easing.soft,
  },
} as const;

// ============ 淡入淡出动画 ============
/**
 * 淡入动画（最常用）
 * 适用场景：内容加载、Tooltip出现、卡片入场
 */
export const fadeIn = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: {
    duration: msToSeconds(ANIMATION_CONFIG.duration.default),
    ease: ANIMATION_CONFIG.easing.easeOut,
  },
};

/**
 * 淡入 + 轻微上移（推荐用于页面内容入场）
 * 移动距离：8px（克制，避免过度位移）
 */
export const fadeInUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: {
    duration: msToSeconds(ANIMATION_CONFIG.duration.default),
    ease: ANIMATION_CONFIG.easing.easeOut,
  },
};

/**
 * 淡入 + 轻微下移
 * 适用场景：下拉菜单、Tooltip
 */
export const fadeInDown = {
  initial: { opacity: 0, y: -8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 8 },
  transition: {
    duration: msToSeconds(ANIMATION_CONFIG.duration.default),
    ease: ANIMATION_CONFIG.easing.easeOut,
  },
};

// ============ 缩放动画（极度克制）============
/**
 * 轻微缩放淡入（scale: 0.98 → 1.0）
 * 适用场景：模态框、重要提示
 * 注意：仅2%缩放，避免过度效果
 */
export const scaleIn = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.98 },
  transition: {
    duration: msToSeconds(ANIMATION_CONFIG.duration.default),
    ease: ANIMATION_CONFIG.easing.easeOut,
  },
};

// ============ 滑入动画（适度位移）============
/**
 * 从右侧滑入（12px位移）
 * 适用场景：侧边栏、抽屉
 */
export const slideInRight = {
  initial: { x: 12, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  exit: { x: 12, opacity: 0 },
  transition: {
    duration: msToSeconds(ANIMATION_CONFIG.duration.slow),
    ease: ANIMATION_CONFIG.easing.easeOut,
  },
};

/**
 * 从左侧滑入（12px位移）
 */
export const slideInLeft = {
  initial: { x: -12, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  exit: { x: -12, opacity: 0 },
  transition: {
    duration: msToSeconds(ANIMATION_CONFIG.duration.slow),
    ease: ANIMATION_CONFIG.easing.easeOut,
  },
};

// ============ 渐进式入场动画（列表项）============
/**
 * 生成列表项渐进式入场动画配置
 * @param index - 列表项索引
 * @param delayStep - 每项延迟时间（ms），默认50ms
 * 
 * 使用示例：
 * ```tsx
 * {items.map((item, index) => (
 *   <motion.div key={item.id} {...staggerFadeIn(index)}>
 *     {item.content}
 *   </motion.div>
 * ))}
 * ```
 */
export function staggerFadeIn(index: number, delayStep = 50) {
  return {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: msToSeconds(ANIMATION_CONFIG.duration.default),
      ease: ANIMATION_CONFIG.easing.easeOut,
      delay: index * (delayStep / 1000),
    },
  };
}

// ============ CSS类名动画（无需framer-motion）============
/**
 * 仅使用CSS transition的动画类名
 * 适用于不需要JavaScript动画库的场景
 */
export const CSS_TRANSITIONS = {
  // 标准过渡
  default: 'transition-[background-color,border-color,color,box-shadow,transform,opacity] motion-duration-normal motion-ease-out',
  
  // 仅颜色过渡（性能更好）
  colors: 'transition-[color,background-color,border-color] motion-duration-normal motion-ease-out',
  
  // 仅变换过渡（用于hover效果）
  transform: 'transition-transform motion-duration-normal motion-ease-out',
  
  // 仅透明度（淡入淡出）
  opacity: 'transition-opacity motion-duration-normal motion-ease-out',
  
  // 快速过渡（按钮等微交互）
  fast: 'transition-[background-color,border-color,color,box-shadow,transform,opacity] motion-duration-fast motion-ease-out',
  
  // 慢速过渡（大型容器）
  slow: 'transition-[background-color,border-color,color,box-shadow,transform,opacity] motion-duration-slow motion-ease-out',
} as const;

// ============ Hover动画预设 ============
/**
 * 卡片hover效果（推荐）
 * - 轻微上移（2px）
 * - 边框加深
 * - 阴影提升
 */
export const CARD_HOVER = {
  className: 'transition-[transform,border-color,box-shadow] motion-duration-normal motion-ease-out',
  hover: '-translate-y-0.5 border-border shadow-[var(--shadow-card-hover)]',
} as const;

/**
 * 按钮hover效果（推荐）
 * - 背景加深10%
 * - 轻微阴影
 */
export const BUTTON_HOVER = {
  className: 'transition-[background-color,box-shadow] motion-duration-normal motion-ease-out',
  hover: 'shadow-[var(--shadow-card-hover)]',
} as const;

// ============ 页面过渡动画 ============
/**
 * 页面切换动画（极度克制）
 * 仅淡入淡出，避免复杂动画引发不适
 */
export const PAGE_TRANSITION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: {
    duration: msToSeconds(ANIMATION_CONFIG.duration.default),
    ease: ANIMATION_CONFIG.easing.gentle,
  },
};

// ============ 禁忌动画（不要使用）============
/**
 * ❌ 禁止使用的动画效果：
 * 
 * 1. 大幅度缩放（scale: 0 → 1 或 1 → 1.2）
 *    - 原因：剧烈变化引发不适
 * 
 * 2. 弹跳效果（spring动画）
 *    - 原因：不稳定，缺少医疗产品的专业感
 * 
 * 3. 旋转动画（除了loading）
 *    - 原因：眩晕感，不适合焦虑用户
 * 
 * 4. 快速闪烁（<100ms）
 *    - 原因：可能触发光敏感
 * 
 * 5. 大幅度位移（>20px）
 *    - 原因：视觉不稳定，增加认知负担
 */

// ============ 使用建议 ============
/**
 * 优先级：
 * 1. 首选：fadeIn, fadeInUp（最安全）
 * 2. 适度使用：scaleIn（仅重要内容）
 * 3. 谨慎使用：slideIn系列（仅侧边栏等）
 * 4. 避免：任何超过350ms或超过20px位移的动画
 * 
 * 最佳实践：
 * - 同一页面同一时间最多3个动画元素
 * - 优先使用CSS transition而非JavaScript动画
 * - 提供"减少动画"选项（未来实现）
 */

export type AnimationPreset = typeof fadeIn | typeof fadeInUp | typeof fadeInDown | typeof scaleIn;
export type CSSTransition = keyof typeof CSS_TRANSITIONS;
