import type { ReactNode } from 'react';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import { cn } from '@/lib/utils';

export type GlassCardInteraction = 'lift' | 'none';

interface GlassCardInteractiveProps {
    children: ReactNode;
    title?: ReactNode;
    description?: string;
    className?: string;
    headerClassName?: string;
    contentClassName?: string;
    /**
     * 交互档位。
     * - `lift`（默认）：抬升 + 2px 微位移，走项目既有的 cardSubtle 规范。
     * - `none`：纯静态容器，行为与 GlassCard 一致。
     */
    interaction?: GlassCardInteraction;
    /** 传入后根节点渲染为原生 button，保证语义正确与键盘可达。 */
    onClick?: () => void;
    disabled?: boolean;
    /** 可点击卡片必须提供无障碍名称。 */
    ariaLabel?: string;
}

/**
 * GlassCard 的交互增强版（第三方组件引入 · 阶段 2 试点）。
 *
 * 设计约束（改动前请先读）：
 * - 交互强度锁定「极克制」档：只做阴影抬升 + 2px 位移，无鼠标跟随高光、无发光层、无无限循环。
 * - 动效复用 MOTION_FOUNDATION.css.hover.cardSubtle，不自造 transition，也不引入新的动效库。
 * - 阴影一律走 --shadow-card-hover 这类 token，不使用 Tailwind 默认阴影档位。
 * - 外层 overflow-hidden 会裁掉外扩焦点环，因此焦点环必须 inset。
 * - 尊重「减少动效」偏好：该偏好下位移与缩放被中和，只保留边框/阴影变化。
 * - 与 GlassCard 的分工：GlassCard 的 hover 只做阴影抬升（适合展示型容器），
 *   本组件额外做 2px 位移 + 边框提亮（适合可点击卡片），避免用位移误导用户。
 */
export function GlassCardInteractive({
    children,
    title,
    description,
    className,
    headerClassName,
    contentClassName,
    interaction = 'lift',
    onClick,
    disabled = false,
    ariaLabel,
}: GlassCardInteractiveProps) {
    const interactive = typeof onClick === 'function';
    const lift = interaction === 'lift' && !disabled;

    const shellClassName = cn(
        // 视觉底座与 ui/card.tsx 对齐：同样的圆角 / 边框 / 底色 / **静息阴影**。
        // ⚠️ 静息阴影必须与 GlassCard 一致（都用 `shadow-soft`），
        // 否则同页会出现「有的卡有层次、有的卡平贴」的割裂感。
        'rounded-[var(--radius-xl)] border bg-card text-foreground shadow-soft',
        'overflow-hidden flex flex-col w-full text-left',
        // 极克制交互：2px 微位移 + 阴影抬升 + 边框提亮
        lift && MOTION_FOUNDATION.css.hover.cardSubtle.className,
        lift && MOTION_FOUNDATION.css.hover.cardSubtle.hover,
        lift && 'hover:border-[color:var(--border-emphasis)] hover:shadow-card-hover',
        lift && MOTION_FOUNDATION.css.hover.cardSubtle.active,
        // 减少动效偏好下中和位移/缩放
        'motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100',
        interactive && 'cursor-pointer',
        interactive && 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        disabled && 'cursor-not-allowed opacity-50',
        className,
    );

    const body = (
        <>
            {(title || description) && (
                <CardHeader className={cn('pb-4', headerClassName)}>
                    {title && (
                        <CardTitle className="text-token-title-card font-semibold tracking-tight">{title}</CardTitle>
                    )}
                    {description && (
                        <CardDescription className="text-token-body-sm leading-relaxed">{description}</CardDescription>
                    )}
                </CardHeader>
            )}
            <CardContent className={cn('flex-1 flex flex-col', contentClassName)}>{children}</CardContent>
        </>
    );

    if (interactive) {
        return (
            <button
                type="button"
                onClick={onClick}
                disabled={disabled}
                aria-label={ariaLabel}
                className={shellClassName}
            >
                {body}
            </button>
        );
    }

    return <div className={shellClassName}>{body}</div>;
}
