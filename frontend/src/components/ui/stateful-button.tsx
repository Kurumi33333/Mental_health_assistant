import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';

import { Button, type ButtonProps } from '@/components/ui/button';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import { cn } from '@/lib/utils';

/**
 * 带异步状态机的按钮：`idle` → `loading` → `success`。
 *
 * 与 Aceternity 原版 `stateful-button` 的三处刻意差异：
 *
 * 1. **状态由外部驱动**（`status` prop），而不是点击后内部 `await onClick`。
 *    项目里的 loading 态来自 react-query mutation / 表单 `isSubmitting`，
 *    是外部状态；内部 await 的模型接不上，硬套会让 5 个落点全部改成命令式。
 * 2. **不使用 `layoutId`**。原版写死 `layoutId="button"`，同一页面出现多个实例时
 *    framer-motion 会认为它们是同一个共享布局元素而互相串场
 *    （`card-hover-effect` 的 `layoutId="hoverBackground"` 就是这个毛病）。
 *    这里改用 `AnimatePresence` 在按钮内部局部切换。
 * 3. **不引入任何色值**。原版是 `bg-green-500 text-white ring-green-500`，
 *    这里图标一律继承按钮自身的 `currentColor`，尺寸交给 `Button` 基础样式的
 *    `[&_svg]:size-4`，因此任何 variant 都能直接用。
 */
export type StatefulButtonStatus = 'idle' | 'loading' | 'success';

export interface StatefulButtonProps extends ButtonProps {
  /** 由外部状态驱动。缺省 `'idle'`。 */
  status?: StatefulButtonStatus;
  /** loading 态文案；缺省沿用 children（按钮宽度变化最小） */
  loadingText?: React.ReactNode;
  /** success 态文案；缺省沿用 children */
  successText?: React.ReactNode;
}

/** 图标槽位宽度 = `Button` 基础样式里 `[&_svg]:size-4` 的 16px，避免文字横向跳动。 */
const ICON_SLOT_PX = 16;

const StatefulButton = React.forwardRef<HTMLButtonElement, StatefulButtonProps>(
  ({ status = 'idle', loadingText, successText, children, disabled, className, ...props }, ref) => {
    const { prefersReducedMotion } = useMotionPreferences();

    const isBusy = status === 'loading';
    const isDone = status === 'success';
    const hasIcon = isBusy || isDone;

    const duration = prefersReducedMotion
      ? MOTION_FOUNDATION.time.durationSeconds.fast
      : MOTION_FOUNDATION.time.durationSeconds.normal;

    // 「减少动效」下只留透明度过渡，不做宽度补间 —— 否则等于用位移传达状态。
    const iconMotion = prefersReducedMotion
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 },
        }
      : {
          initial: { width: 0, opacity: 0 },
          animate: { width: ICON_SLOT_PX, opacity: 1 },
          exit: { width: 0, opacity: 0 },
        };

    const label = isDone
      ? (successText ?? children)
      : isBusy
        ? (loadingText ?? children)
        : children;

    return (
      <Button
        ref={ref}
        disabled={disabled || isBusy}
        // 屏幕阅读器据此播报「正在处理」，比把可访问名整个换掉更准确。
        aria-busy={isBusy || undefined}
        // busy 与「不可用」不是一回事：`Button` 基础样式的 `disabled:opacity-40`
        // 会把主 CTA 压到几乎看不见，读起来像按钮坏了。这里在 busy 时把不透明度拉回，
        // 状态改由 spinner + 文案 + aria-busy 传达。
        // ⚠️ 两者同为 `disabled:` 变体、特异性相同，靠源码顺序决胜 —— 已用真实浏览器
        //    实测确认 opacity-100 生效（见 .verify-glasscard/verify-stateful-button.cjs）。
        className={cn(className, isBusy && 'disabled:opacity-100')}
        {...props}
      >
        <AnimatePresence mode="wait" initial={false}>
          {hasIcon && (
            <motion.span
              key={isBusy ? 'loading' : 'success'}
              className="inline-flex shrink-0 items-center overflow-hidden"
              transition={{ duration, ease: MOTION_FOUNDATION.easing.gentle }}
              aria-hidden="true"
              {...iconMotion}
            >
              {isBusy ? (
                // 与 LoadingState 保持同一套旋转约定：减少动效下停转。
                <Loader2 className="animate-spin motion-reduce:animate-none" />
              ) : (
                <Check />
              )}
            </motion.span>
          )}
        </AnimatePresence>
        <span>{label}</span>
      </Button>
    );
  },
);

StatefulButton.displayName = 'StatefulButton';

export { StatefulButton };
