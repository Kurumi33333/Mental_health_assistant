import { type ReactNode, type RefObject, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { cn } from '@/lib/utils';

interface PageScrollProps {
  children: ReactNode;
  className?: string;
  /**
   * 可选：把内部滚动容器暴露给需要做**滚动联动**的子组件。
   *
   * 为什么需要：本组件是「内部滚动」，window 不滚动。子组件若用
   * `useScroll({ target })` 而不传 `container`，framer-motion 会去监听 window 的 scroll 事件，
   * 结果**一个事件都收不到**，进度永远停在 0（页面看着「滚动联动没生效」）。
   * 典型使用者：`components/ui/timeline.tsx` 的进度线。
   */
  scrollRef?: RefObject<HTMLDivElement | null>;
}

/**
 * 页面级滚动容器。
 *
 * 契约（与 `MainLayout` 配套）：
 * 1. 它是 `MainLayout` 内容区的直接子元素，负责「撑满可用高度 + 纵向滚动」。
 *    高度来自 `h-full`，而 `MainLayout` 内容区是 flex 列，所以能拿到确定高度。
 * 2. `[scrollbar-gutter:stable]` 常驻滚动条槽位——否则内容在「出现 / 消失滚动条」
 *    之间切换时整页会横向抖动。
 * 3. `overflow-x-hidden` 兜住子元素的横向溢出；本组件不提供横向滚动。
 * 4. 内容宽度（`mx-auto max-w-*`）由调用方决定，本组件不预设——各页阅读宽度不同。
 * 5. 顶部附一条滚动进度发丝线。它是 `sticky top-0` + `h-0`：钉在滚动视口顶部，
 *    但**不占布局高度**，所以不会给任何页面引入 2px 的位移。
 * 6. 顶部预留 `--layout-top-nav-clearance`，用来让开 `TopFloatingNav` 那条 fixed 悬浮
 *    导航（`top-4` + 药丸高度 ≈ 72px）。它固定覆盖在视口顶部，若页面不预留这段高度，
 *    标题会直接压在导航下面——药丸带 `backdrop-blur`，被盖住的字会糊掉。
 *    ⚠️ 只有本组件预留；`ChatPage` 不走 `PageScroll`，它刻意让消息滚到导航下方，
 *    用一层渐变遮罩做过渡（见 `ChatPage` 的 `maskImage`）。
 */
export function PageScroll({ children, className, scrollRef }: PageScrollProps) {
  const innerRef = useRef<HTMLDivElement>(null);
  const containerRef = scrollRef ?? innerRef;
  const { scrollYProgress } = useScroll({ container: containerRef });
  const prefersReducedMotion = useReducedMotion();

  // 轻微弹性让进度条跟随不那么生硬；reduced-motion 下直接用原始进度，不做补间。
  const smoothedProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 40,
    restDelta: 0.0005,
  });
  const progress = prefersReducedMotion ? scrollYProgress : smoothedProgress;

  return (
    <div
      ref={containerRef}
      className={cn(
        'h-full w-full overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable]',
        className,
      )}
    >
      <div className="sticky top-0 z-30 h-0">
        <motion.div
          aria-hidden="true"
          className="h-[2px] origin-left bg-[color:var(--text-tertiary)]"
          style={{ scaleX: progress }}
        />
      </div>
      {/* ⚠️ 顶部让位内边距必须加在这层包裹上，不能加在上面的滚动容器上：
          滚动容器一旦有 padding-top，进度条的 sticky 包含块就会整体下移，
          进度条便不再钉在视口顶部（会一直停在 padding 下沿）。 */}
      <div className="pt-[var(--layout-top-nav-clearance)]">{children}</div>
    </div>
  );
}
