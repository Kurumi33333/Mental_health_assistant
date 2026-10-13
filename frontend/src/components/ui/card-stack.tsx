import * as React from 'react';
import { motion } from 'framer-motion';

import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import { cn } from '@/lib/utils';

export interface CardStackItem {
  id: string | number;
  /** 卡片内容 */
  content: React.ReactNode;
  /**
   * 无障碍标签。读屏用户**看不到堆叠层次**，只能听到「第几张」，
   * 所以必须用一句话说明这张卡讲什么。
   */
  label: string;
}

export interface CardStackProps {
  items: readonly CardStackItem[];
  className?: string;
  /** 卡片本体附加类名（边框 / 底色 / 内边距由调用方决定） */
  cardClassName?: string;
  /** 卡片区域高度（px）。所有卡片等高，避免切换时容器抖动。 */
  height?: number;
  /** 每往后一张向上偏移的像素数 —— 也就是堆叠「露头」的高度 */
  offset?: number;
  /** 每往后一张缩小的比例 */
  scaleFactor?: number;
  /** 最多同时渲染几张（再深的完全隐藏，省得渲染一长串看不见的卡） */
  maxVisible?: number;
}

/**
 * 卡片堆叠（改编自 Aceternity `card-stack`）。
 *
 * ⚠️ **相对原版最重要的一处改动：原版是「不受控的无限自动轮播」**。
 * 它在**模块作用域**声明 `let interval`，挂载后 `setInterval(…, 5000)` 永久轮换：
 * - 模块级变量 = 所有实例共用一个 interval，多个实例互相覆盖、卸载时清理错对象；
 * - 无休止的定时器 = 用户没在看也一直重渲染，且与 `prefers-reduced-motion` 无关。
 * 本项目明确禁止这类不受控循环，因此改为**纯用户驱动**：点击卡片才切换。
 *
 * 其余改动：
 * 1. `motion/react` → `framer-motion`。
 * 2. 去掉 `dark:` 双套配色，改用项目 token。
 * 3. reduced motion 下**取消位移与缩放**（否则「后一张」会正好压在前一张底下、
 *    完全看不见），只保留透明度切换，并且切换是瞬时的。
 * 4. 容器是**一个原生 `<button>`**：整块卡片区就是一个可聚焦控件，
 *    Enter / Space 即可切换，不需要在卡片里再嵌按钮（嵌套交互违反 a11y）。
 * 5. 轮换用 `rotation` 计数 + 取模推导顺序，而不是把 `items` 拷进 state ——
 *    `items` 变化（结果重新加载）时顺序能自动跟上，不需要 `useEffect` 同步。
 */
export function CardStack({
  items,
  className,
  cardClassName,
  height = 360,
  offset = 10,
  scaleFactor = 0.05,
  maxVisible = 3,
}: CardStackProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const [rotation, setRotation] = React.useState(0);

  const count = items.length;

  if (count === 0) return null;

  const advance = () => setRotation((r) => (r + 1) % count);

  // depth 0 = 最前面。用取模推导，items 长度变化时自动纠正。
  // ⚠️ **渲染顺序固定按 items 原序**，只让 depth 变 —— 不要按 depth 排序后渲染。
  // 按 depth 排序会让 React 每次切换都**移动 DOM 节点**，实测 framer-motion 在这种
  // 重排下会漏掉被移动那一张的 `animate` 更新：被换到后排的那张会一直保持旧值
  // （scale 仍是 1、z-index 仍是最高），结果「点了没反应、最前面那张根本没换」。
  const depthOf = (index: number) => (index - rotation + count) % count;
  const frontIndex = rotation % count;
  const front = items[frontIndex];
  // 后面几张向上「露头」，需要在外层预留同样的高度，否则会压到上一段内容。
  const headroom = (Math.min(count, maxVisible) - 1) * offset;

  return (
    <div className={cn('w-full', className)}>
      <div style={{ marginTop: headroom }}>
        <button
          type="button"
          onClick={advance}
          disabled={count < 2}
          aria-label={
            count < 2
              ? front.label
              : `结果卡片，第 ${rotation + 1} 张，共 ${count} 张：${front.label}。点击查看下一张`
          }
          className="relative block w-full rounded-[var(--radius-2xl)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          style={{ height }}
        >
          {items.map((item, index) => {
            const depth = depthOf(index);
            const isFront = depth === 0;
            const hidden = depth >= maxVisible;

            return (
              <motion.div
                key={item.id}
                aria-hidden={!isFront}
                className={cn('absolute inset-x-0 top-0 overflow-hidden', cardClassName)}
                // z-index 是**离散**属性，交给 framer-motion 的 animate 会被当成数值补间
                // （3 → 1 会插值出 2.7 / 1.4 这种中间值），且实测会卡住不动。
                // 放进 style 直接赋值才可靠。
                style={{ height, transformOrigin: 'top center', zIndex: count - depth }}
                initial={false}
                animate={
                  prefersReducedMotion
                    ? // 取消位移/缩放：后一张会正好叠在前一张正下方而完全不可见，
                      // 所以这里直接让它们透明，只留最前面那张。
                      { opacity: isFront ? 1 : 0, y: 0, scale: 1 }
                    : {
                        opacity: hidden ? 0 : 1,
                        y: -depth * offset,
                        scale: 1 - depth * scaleFactor,
                      }
                }
                transition={{
                  duration: prefersReducedMotion
                    ? MOTION_FOUNDATION.time.durationSeconds.fast
                    : MOTION_FOUNDATION.time.durationSeconds.normal,
                  ease: MOTION_FOUNDATION.easing.gentle,
                }}
              >
                {item.content}
              </motion.div>
            );
          })}
        </button>
      </div>

      {count > 1 && (
        <>
          <div className="mt-4 flex items-center justify-center gap-2" aria-hidden="true">
            {items.map((item, index) => (
              <span
                key={item.id}
                className={cn(
                  'h-1.5 rounded-full transition-all motion-duration-fast motion-ease-out',
                  index === rotation ? 'w-5 bg-[color:var(--text-brand)]' : 'w-1.5 bg-border',
                )}
              />
            ))}
          </div>
          <p className="mt-2 text-center text-token-meta text-[color:var(--text-tertiary)]">
            点击卡片查看下一张
          </p>
        </>
      )}
    </div>
  );
}
