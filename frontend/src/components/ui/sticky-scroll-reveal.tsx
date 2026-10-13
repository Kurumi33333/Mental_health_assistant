import * as React from 'react';
import { motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { cn } from '@/lib/utils';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * 滚动揭示（改编自 Aceternity `sticky-scroll-reveal`）。
 *
 * 相对原版的刻意改动（改前先读）：
 *
 * 1. `motion/react` → **`framer-motion`**（项目统一，不引第二套运行时）。
 * 2. **去掉内部滚动容器**。原版是 `h-[30rem] overflow-y-auto` 自己滚 —— 那会与页面滚动
 *    打架，并且嵌一个内滚动条在移动端很难用。这里改成「左列步骤走正常文档流 + 右列
 *    `position: sticky`」，滚的是页面本身。
 *    ⚠️ 因此本组件的**任何祖先都不能有 `overflow: hidden`**，否则 `sticky` 会静默失效
 *    （不报错，只是不再吸顶）。落地页 Hero 根节点就带 `overflow-hidden`，所以本组件
 *    必须挂在它的**兄弟位**，不能嵌进去。
 * 3. **去掉深色底与霓虹渐变**。原版用 slate-900/black 背景 + 青绿/粉紫渐变，与产品
 *    「暖纸静物」调性直接冲突，也违反项目「禁止渐变/发光/粒子」的基线。
 * 4. 去掉原版 `useEffect` + `setBackgroundGradient` 的派生 state —— 纯计算即可。
 * 5. 视觉内容由调用方以 `visual` 传入；本组件只负责**布局、激活态判定与降级**。
 *
 * 激活态判定：用 `useScroll` 的进度除以步骤数取整。
 * `offset` 取 `['start center', 'end center']` —— 容器顶碰到视口中心时进度为 0、
 * 容器底碰到视口中心时为 1，滚动距离恰好等于容器高度。配合每个步骤 `min-h-[58vh]`，
 * 「一步一屏」的手感刚好对齐。
 *
 * ⚠️ **当前无引用（2026-10-13 起）**。
 * 落地页「三步」段落已换成 GSAP `ScrollTrigger` 的**整屏 pin** 版（`LandingProcess.tsx`）——
 * 本组件的 `sticky` 方案做不到「把一屏钉住再让内部时间轴走完」，也给不出可驱动进度轨的
 * 「进度」量，且每步只能给到半屏多的滚动距离。文件保留是因为它是个通用组件（API 与
 * 落地页内容无关），换到别的页面仍可用；**但落地页不再走这条路，别照着它改回去**。
 */

export interface StickyScrollStep {
  /** 稳定 key */
  id: string;
  /** 序号展示，如 `01` */
  index: string;
  title: string;
  description: string;
  /** 右侧粘性面板里随激活项切换的视觉 */
  visual: React.ReactNode;
}

export interface StickyScrollRevealProps {
  steps: readonly StickyScrollStep[];
  className?: string;
}

export function StickyScrollReveal({ steps, className }: StickyScrollRevealProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const { prefersReducedMotion } = useMotionPreferences();
  const [activeIndex, setActiveIndex] = React.useState(0);
  // 用 ref 记住上一次的值，避免同一档位内每帧都触发一次 setState
  const activeRef = React.useRef(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start center', 'end center'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    const next = Math.min(
      steps.length - 1,
      Math.max(0, Math.floor(progress * steps.length)),
    );
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActiveIndex(next);
    }
  });

  const active = steps[activeIndex];
  const fadeClass = MOTION_FOUNDATION.css.transitions.slow;

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:gap-20',
        className,
      )}
    >
      {/* 左：随页面滚动的步骤 */}
      <ol className="relative m-0 list-none p-0">
        {steps.map((step, i) => {
          const isActive = i === activeIndex;
          return (
            <li key={step.id} className="flex min-h-[58vh] items-center">
              <div
                className={cn(
                  fadeClass,
                  isActive ? 'opacity-100' : 'opacity-[0.34]',
                  // reduced-motion 下不做透明度渐变，直接切换
                  prefersReducedMotion && 'transition-none',
                )}
              >
                <div className="flex items-baseline gap-3.5">
                  <span
                    className="font-content text-token-display-metric-sm leading-none tabular-nums text-[color:var(--severity-low-ink)]"
                    aria-hidden
                  >
                    {step.index}
                  </span>
                  <h3 className="text-token-title-section font-content font-normal text-[color:var(--text-primary)]">
                    {step.title}
                  </h3>
                </div>
                <p className="mt-5 max-w-[25em] text-token-body leading-[1.9] text-[color:var(--text-secondary)]">
                  {step.description}
                </p>

                {/* 小屏没有右侧粘性面板，把视觉直接跟在步骤下面 */}
                <div className="mt-7 lg:hidden">{step.visual}</div>
              </div>
            </li>
          );
        })}
      </ol>

      {/* 右：粘性面板 */}
      <div className="hidden lg:block">
        <div className="sticky top-28">
          <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-border bg-card p-7 shadow-card">
            {/* 极淡网格，与落地页 Hero 的底纹同源但更淡 */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.5]"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(90,60,30,0.05) 1px, transparent 0)',
                backgroundSize: '18px 18px',
              }}
            />

            <div className="relative">
              {/* 进度轨：三段，激活段填墨色 */}
              <div className="flex items-center gap-1.5" aria-hidden>
                {steps.map((step, i) => (
                  <span
                    key={step.id}
                    className={cn(
                      'h-[3px] rounded-full',
                      fadeClass,
                      i <= activeIndex
                        ? 'w-9 bg-[color:var(--severity-low-ink)]'
                        : 'w-3 bg-[color:var(--border-emphasis)]',
                    )}
                  />
                ))}
                <span className="ml-2 text-token-meta tabular-nums text-[color:var(--text-tertiary)]">
                  {active.index} / {String(steps.length).padStart(2, '0')}
                </span>
              </div>

              <p className="mt-6 text-token-meta tracking-[0.05em] text-[color:var(--text-tertiary)]">
                {active.title}
              </p>

              {/* 视觉区：key 变化时交叉淡入。
                  固定高度 + 垂直居中 —— 三个步骤的视觉高矮不一（对话 3 条气泡 / 分数条 / 折线图），
                  若按内容撑高，面板会随激活项忽高忽低，滚动中像在跳。 */}
              <div className="mt-5 flex min-h-[264px] items-center">
                <motion.div
                  key={active.id}
                  className="w-full"
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: prefersReducedMotion
                      ? MOTION_FOUNDATION.time.durationSeconds.fast
                      : MOTION_FOUNDATION.time.durationSeconds.slow,
                    ease: MOTION_FOUNDATION.easing.gentle,
                  }}
                >
                  {active.visual}
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StickyScrollReveal;
