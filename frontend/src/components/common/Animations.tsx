import { type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { FRAMER_MOTION } from '@/lib/motion-config';
import { useEntranceFade, useMotionPreferences } from '@/hooks/useMotionPreferences';

interface PageEntranceProps {
    children: ReactNode;
    className?: string;
    speed?: 'normal' | 'slow' | 'fast';
}

/**
 * 页面入口统一动画容器
 * 封装了全局的滑入 + 淡入逻辑
 */
export function PageEntrance({
    children,
    className,
    speed = 'normal'
}: PageEntranceProps) {
    const { prefersReducedMotion, allowStaggerMotion } = useMotionPreferences();

    const sequence = FRAMER_MOTION.page.sequence[speed];
    const containerVariants = {
        hidden: prefersReducedMotion ? FRAMER_MOTION.reducedMotion.page.container.hidden : FRAMER_MOTION.page.container.hidden,
        visible: {
            ...(prefersReducedMotion ? FRAMER_MOTION.reducedMotion.page.container.visible : FRAMER_MOTION.page.container.visible),
            transition: {
                ...(prefersReducedMotion
                    ? FRAMER_MOTION.reducedMotion.page.container.visible.transition
                    : FRAMER_MOTION.page.container.visible.transition),
                staggerChildren: allowStaggerMotion ? sequence.staggerChildren : 0,
                delayChildren: allowStaggerMotion ? sequence.delayChildren : 0,
            },
        },
    };

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className={cn("w-full", className)}
        >
            {children}
        </motion.div>
    );
}

interface EntrancePartProps {
    children: ReactNode;
    delay: number;
    className?: string;
    type?: 'slide' | 'fade' | 'zoom';
}

/**
 * 页面分段入场组件
 * 用于实现 Staggered (阶梯式) 入场效果
 */
export function EntrancePart({
    children,
    delay,
    className,
    type = 'slide'
}: EntrancePartProps) {
    const { prefersReducedMotion, allowStaggerMotion } = useMotionPreferences();

    const variants = {
        slide: FRAMER_MOTION.page.item.slide,
        fade: FRAMER_MOTION.page.item.fade,
        zoom: FRAMER_MOTION.page.item.zoom,
    };

    const selectedVariant = prefersReducedMotion ? FRAMER_MOTION.reducedMotion.page.item : variants[type];

    return (
        <motion.div
            variants={selectedVariant}
            custom={delay}
            initial="hidden"
            animate="visible"
            className={cn("w-full", className)}
            transition={{
                ...selectedVariant.visible.transition,
                delay: allowStaggerMotion ? delay / FRAMER_MOTION.time.msPerSecond : 0,
            }}
        >
            {children}
        </motion.div>
    );
}

interface RevealListProps {
    children: ReactNode;
    className?: string;
    isFetching?: boolean;
}

/**
 * 统一列表 reveal 容器。
 *
 * 规则：
 * 1. 当前挂载周期只完整播放一次 stagger reveal。
 * 2. 同一路由内的 refetch / 筛选 / 分页只做容器级轻量 opacity 恢复。
 *
 * ⚠️ **适用范围：一屏能看全的短列表**（量表卡片栅格、分析卡片、欢迎页建议卡）。
 *    `staggerChildren` 是「每项 +step」的线性叠加，列表越长尾项等得越久
 *    （0.09s × 30 项 ≈ 2.7s）。因此：
 *    - 可滚动行列表（TeacherPage 学生明细、AdminPage 用户列表 / 审计日志）
 *      **刻意不用** —— 大部分行本来就在视口外，逐条延迟既看不见又拖慢可读性；
 *      它们的入场交给外层 `StateSwap` 的容器级淡入。
 *    - 无上界的竖排列表（Timeline）改用「算出来的 delay + 封顶步数」，
 *      见 `components/ui/timeline.tsx` 与 `FRAMER_MOTION.stagger.timelineItemStagger*`。
 */
export function RevealList({ children, className, isFetching = false }: RevealListProps) {
    const { prefersReducedMotion } = useMotionPreferences();

    const baseVariants = prefersReducedMotion
        ? FRAMER_MOTION.reducedMotion.list.container
        : FRAMER_MOTION.listReveal.firstMount.container;

    // ⚠️ 半透明降级必须放在**外层 div** 上，不能和 motion.div 是同一个元素。
    //
    //   原因：framer-motion 把 `opacity` 写进**行内样式**，而行内样式优先级高于
    //   `opacity-50` 这类工具类 —— 两者放同一个元素上时，降级会被静默吃掉
    //   （本组件此前就是这样：`isFetching` 传了也不生效，看起来像「没人用」）。
    //   拆成「外层管降级（CSS）+ 内层管入场（framer）」之后各管各的，互不覆盖。
    //
    //  降级也刻意**只用 CSS**（`transition-opacity` + `opacity-50`），
    //  不再走任何 framer 预设：既然内层已经占用了行内 opacity，
    //  再让 framer 去动它只会打架。
    return (
        <div
            className={cn(
                'transition-opacity motion-duration-normal motion-ease-out',
                isFetching ? 'pointer-events-none opacity-50' : 'opacity-100',
            )}
        >
            <motion.div
                variants={baseVariants}
                initial="hidden"
                animate="visible"
                className={className}
            >
                {children}
            </motion.div>
        </div>
    );
}

interface RevealListItemProps {
    children: ReactNode;
    className?: string;
    emphasis?: boolean;
}

export function RevealListItem({ children, className, emphasis = false }: RevealListItemProps) {
    const { prefersReducedMotion } = useMotionPreferences();

    const variants = prefersReducedMotion
        ? FRAMER_MOTION.reducedMotion.list.item
        : emphasis
            ? FRAMER_MOTION.listReveal.firstMount.emphasisItem
            : FRAMER_MOTION.listReveal.firstMount.item;

    return (
        <motion.div variants={variants} className={cn('w-full', className)}>
            {children}
        </motion.div>
    );
}

interface StateSwapProps {
    /**
     * 当前状态标识。**变化即触发**「旧内容退出 → 新内容进入」。
     *
     * ⚠️ 不要用 `Math.random()` / 自增计数器当 key —— 必须是「同一状态得到同一个值」的稳定标识
     * （`'loading'` / `'error'` / `empty-${filterKey}` / `list-${filterKey}`）。
     * 用随机值会让每次 render 都换 key，AnimatePresence 会无限重播退场动画。
     */
    stateKey: string | number;
    children: ReactNode;
    className?: string;
    /**
     * `wait`（默认）：旧内容**完全退完**再进新内容。同位置整块替换（骨架 ↔ 列表 ↔ 空态）用这个，
     * 两态同时存在会纵向叠高、把页面撑出跳动。
     * `sync`：新旧同时存在（交叉淡化）。仅适合两态**高度相近且都很矮**的场景。
     */
    mode?: 'wait' | 'sync';
    /**
     * 时长档位。`normal`（默认，220ms）用于整块内容区替换；
     * `fast`（120ms）用于**行内小区域**替换（例如会话卡 ↔ 重命名输入框）——
     * `mode="wait"` 下新内容的挂载要等旧内容退场跑完，行内场景用 220ms 会明显觉得「点了没反应」。
     */
    speed?: 'fast' | 'normal';
}

/**
 * 同位置多状态切换统一范式。
 *
 * 解决的是一类重复了十几遍的写法：`isLoading ? <LoadingState/> : error ? <EmptyState/> : list.length === 0 ? <EmptyState/> : <List/>`。
 * 之前各处要么直接硬切（内容「啪」地换掉），要么自己手写一份 `<AnimatePresence mode="wait">` +
 * `{...FRAMER_MOTION.entrance.fade}`，写法各异、有的漏了 exit、有的漏了 reduced motion。
 *
 * 用法：
 * ```tsx
 * <StateSwap stateKey={isLoading ? 'loading' : error ? 'error' : isEmpty ? `empty-${filterKey}` : `list-${filterKey}`}>
 *   {isLoading ? <Skeleton/> : error ? <ErrorView/> : isEmpty ? <EmptyView/> : <List/>}
 * </StateSwap>
 * ```
 *
 * ⚠️ **三个必须遵守的约束**：
 * 1. **这里刻意不写 `initial={false}`。** `AnimatePresence initial={false}` 会沿 `PresenceContext`
 *    抑制**整棵子树**的入场动画（framer 源码里 `variantToSet = isInitialAnimationBlocked ? animate : initial`，
 *    连子组件手写的 `initial={{opacity:0}}` 都会被丢弃）。本组件内部常常包着 `RevealList`
 *    这类需要首屏 stagger 的容器，加 `initial={false}` 会把它们的入场一起干掉。
 *    —— 首屏不重复淡入由外层 `PageEntrance` 负责，不在这里做。
 * 2. `stateKey` 必须稳定（见上）。
 * 3. 本组件**不注入任何宽度类名**。调用方各自的栅格/宽度类留在自己的分支上，
 *    避免「外层 w-full + 内层 grid」这类耦合。
 */
export function StateSwap({ stateKey, children, className, mode = 'wait', speed = 'normal' }: StateSwapProps) {
    // 「同位置淡入淡出」的统一预设（已内含 reduced motion 分支），见 useEntranceFade。
    const basePreset = useEntranceFade();

    const preset = speed === 'fast'
        ? { ...basePreset, transition: { ...basePreset.transition, duration: FRAMER_MOTION.duration.fast } }
        : basePreset;

    return (
        <AnimatePresence mode={mode}>
            <motion.div key={stateKey} {...preset} className={className}>
                {children}
            </motion.div>
        </AnimatePresence>
    );
}
