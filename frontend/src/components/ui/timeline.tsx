import * as React from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { FRAMER_MOTION, MOTION_FOUNDATION } from '@/lib/motion-config';
import { cn } from '@/lib/utils';

export interface TimelineEntry {
  id: string | number;
  /** 节点内容（卡片本体） */
  content: React.ReactNode;
}

export interface TimelineProps {
  entries: readonly TimelineEntry[];
  className?: string;
  /** 滚动容器（本项目 `PageScroll` 是内部滚动，必须显式传入，否则进度不会更新） */
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

/**
 * 时间轴（改编自 Aceternity `timeline`）。
 *
 * 相对原版的改动：
 * 1. `motion/react` → **`framer-motion`**（项目约定）。
 * 2. **去掉紫→蓝渐变**（项目硬约束「去一切渐变」），改为品牌墨色单色轨道。
 * 3. **去掉 `useEffect` + `getBoundingClientRect` 量高度再 `setState`** —— 那会触发
 *    `react-hooks/set-state-in-effect`，且首帧高度为 0 会闪。改用**百分比** `0% → 100%`，
 *    不需要测量。
 * 4. **`container` 必须显式指向滚动容器**：本项目 `PageScroll` 是内部滚动，window 不滚动，
 *    不传的话 `useScroll` 收不到任何 scroll 事件，进度会永远停在 0。
 * 5. 原版的 sticky 大标题列与左右交替布局未采用 —— 本项目两处落点（测评历史 / 最近打卡）
 *    都是窄栏列表，交替布局在窄栏里会挤成两列。
 * 6. **`offset` 没有沿用原版的 `["start 10%", "end 50%"]`**。原版那个区间是为「时间轴即整页」
 *    的长页面设计的，需要滚过很长的距离才走完。本项目时间轴只是短页里的一张卡片，
 *    实测沿用后**滚到底也只填到 63%**，看着像没画完。
 *
 *    改用**对称的元素几何锚点** `["start 100%", "end 100%"]`：
 *    - `start 100%` → 元素**顶边**刚碰到视口底边时进度 = 0（列表还没露头）
 *    - `end 100%`   → 元素**底边**进入视口底边时进度 = 1（列表整条已露完）
 *
 *    语义正好是「这条列表露出来多少」，因此：
 *    - 列表短到一屏放得下 → 静止时底边早已越过视口底边 → 进度直接 1，轨道铺满；
 *    - 列表长过一屏 → 进度跟着「读到哪里」走，读到末尾才铺满。
 *    ⚠️ 两个百分比**越大越容易达标**（`end 90%` 比 `end 100%` 更苛刻，因为它要求元素底边
 *    爬到视口 90% 高度处）。这一点与直觉相反，实测踩过：`end 90%` 时 /mood 只到 92%。
 *    区间长度 ≈ 元素自身高度，**与页面总长度无关**，所以不会因页面内容多少而失效。
 * 7. reduced motion 下轨道退化为静态描边，不做滚动联动。
 * 8. **逐条入场（本文件新增）**：每个 `<li>` 从 `opacity 0 / y +8` 淡入，按索引叠加
 *    `timelineItemStaggerSeconds` 的延迟，并在 `timelineItemStaggerMaxSteps` 处**封顶**。
 *
 *    ⚠️ 为什么不用 `RevealList` + `staggerChildren`：那是「每项线性 +step」，
 *    而测评历史条数没有上界，30 条会让最后一条等 ~1.8s。这里改成「算出来的 delay +
 *    `Math.min(index, 封顶)`」，总时长恒定，长列表也不会拖尾。
 *
 *    ⚠️ 逐条入场**只适合这类「跟着页面滚动、一屏能看全」的列表**。
 *    可滚动行列表（TeacherPage 学生明细、AdminPage 用户列表 / 审计日志）刻意**不做**
 *    —— 那些列表大部分行本来就在视口外，逐条延迟入场既看不见又拖慢首屏可读性，
 *    它们该由外层 `StateSwap` 的容器级淡入负责。
 */
export function Timeline({ entries, className, scrollContainerRef }: TimelineProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const { prefersReducedMotion, allowStaggerMotion, reducedDuration, reducedEase } = useMotionPreferences();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    container: scrollContainerRef,
    // 见文件头注释第 6 条：锚定元素自身几何，短列表静止即铺满，长列表跟着阅读进度走。
    offset: ['start 100%', 'end 100%'],
  });

  const fillHeight = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  const fillOpacity = useTransform(scrollYProgress, [0, 0.12], [0, 1]);

  if (entries.length === 0) return null;

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* 轨道 */}
      <div
        className="absolute bottom-1 left-[5px] top-1 w-[2px] overflow-hidden rounded-full bg-border/60"
        aria-hidden="true"
      >
        {prefersReducedMotion ? (
          <div className="h-full w-full rounded-full bg-[color:var(--text-brand)]/30" />
        ) : (
          <motion.div
            className="w-full rounded-full bg-[color:var(--text-brand)]"
            style={{ height: fillHeight, opacity: fillOpacity }}
          />
        )}
      </div>

      <ul className="space-y-3">
        {entries.map((entry, index) => {
          // 逐条入场延迟：线性叠加到封顶步数为止，总时长不随列表长度增长。
          const staggerSteps = Math.min(index, FRAMER_MOTION.stagger.timelineItemStaggerMaxSteps);
          const delay = allowStaggerMotion
            ? staggerSteps * FRAMER_MOTION.stagger.timelineItemStaggerSeconds
            : 0;

          return (
            <motion.li
              key={entry.id}
              className="relative pl-6"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: MOTION_FOUNDATION.distance.normalY }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? reducedDuration : FRAMER_MOTION.duration.normal,
                ease: prefersReducedMotion ? reducedEase : FRAMER_MOTION.easing.gentle,
                delay,
              }}
            >
              <span
                className="absolute left-0 top-[18px] h-3 w-3 rounded-full border-2 border-background bg-[color:var(--text-brand)]"
                aria-hidden="true"
              />
              {entry.content}
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
