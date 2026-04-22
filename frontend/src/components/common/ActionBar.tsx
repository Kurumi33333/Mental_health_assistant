import { type FC, type ReactNode } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { AppTooltip } from '@/components/ui/tooltip';
import styles from './ActionBar.module.css';

/**
 * ActionBar.Root - 操作按键容器
 *
 * 提供统一的玻璃样式按键栏。支持两种玻璃样式：
 * - glass-pill: 启用 backdrop-filter，用于内容区域
 * - glass-boundary-safe: 禁用 backdrop-filter，用于边界附近
 */

interface ActionBarRootProps {
  children: ReactNode;
  className?: string;
  /** 玻璃样式类型 */
  variant?: 'glass-pill' | 'glass-boundary-safe';
  /** 布局位置 */
  placement?: 'overlay' | 'inline';
  /** 显隐模式 */
  mode?: 'hover' | 'always' | 'group';
  /** 是否在不活跃时禁用 */
  disabled?: boolean;
}

type ActionBarMode = NonNullable<ActionBarRootProps['mode']>;
type ActionBarRootVariant = NonNullable<ActionBarRootProps['variant']>;
type ActionBarPlacement = NonNullable<ActionBarRootProps['placement']>;

const ACTION_BAR_MODE_CLASS_NAMES: Record<ActionBarMode, string> = {
  hover: styles.showOnHover,
  always: styles.always,
  group: styles['group-aware'],
};

const ACTION_BAR_ROOT_VARIANT_CLASS_NAMES: Record<ActionBarRootVariant, string | null> = {
  'glass-pill': null,
  'glass-boundary-safe': styles['glass-boundary-safe'],
};

const ACTION_BAR_PLACEMENT_CLASS_NAMES: Record<ActionBarPlacement, string | null> = {
  overlay: null,
  inline: styles.inlineFlow,
};

const ActionBarRoot: FC<ActionBarRootProps> = ({
  children,
  className,
  variant = 'glass-pill',
  placement = 'overlay',
  mode = 'hover',
  disabled,
}) => {
  const modeClass = ACTION_BAR_MODE_CLASS_NAMES[mode];
  const variantClassName = ACTION_BAR_ROOT_VARIANT_CLASS_NAMES[variant];
  const placementClassName = ACTION_BAR_PLACEMENT_CLASS_NAMES[placement];

  const rootClassName = [
    styles.root,
    variantClassName,
    placementClassName,
    modeClass,
    disabled && styles.disabled,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootClassName} onClick={(e) => e.stopPropagation()}>
      {children}
    </div>
  );
};

/**
 * ActionBar.Item - 单个操作按键
 *
 * 包装 Button 组件，自动处理正确的 variant 和尺寸
 */

interface ActionBarItemProps extends Omit<ButtonProps, 'variant' | 'size' | 'children'> {
  /** 按键类型 */
  variant?: 'default' | 'danger' | 'success';
  /** 图标元素 */
  children: ReactNode;
  /** 按键标签（用于 aria-label） */
  label?: string;
  /** Tooltip 文本 */
  tooltip?: ReactNode;
  /** Tooltip 弹出方向 */
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left';
  /** Tooltip 对齐方式 */
  tooltipAlign?: 'start' | 'center' | 'end';
  /** Tooltip 偏移 */
  tooltipSideOffset?: number;
  /** Tooltip 单实例延迟 */
  tooltipDelayDuration?: number;
  /** 是否禁用 Tooltip */
  tooltipDisabled?: boolean;
}

type ActionBarItemVariant = NonNullable<ActionBarItemProps['variant']>;

const ACTION_BAR_ITEM_VARIANT_MAP: Record<ActionBarItemVariant, ButtonProps['variant']> = {
  default: 'iconGlass',
  danger: 'iconGlassDanger',
  success: 'iconGlassSuccess',
};

const ActionBarItem: FC<ActionBarItemProps> = ({
  variant = 'default',
  label,
  tooltip,
  tooltipSide = 'top',
  tooltipAlign = 'center',
  tooltipSideOffset,
  tooltipDelayDuration,
  tooltipDisabled = false,
  children,
  ...props
}) => {
  const buttonVariant = ACTION_BAR_ITEM_VARIANT_MAP[variant];

  const actionButton = (
    <Button
      type="button"
      variant={buttonVariant}
      size="iconXs"
      aria-label={label}
      {...props}
    >
      {children}
    </Button>
  );

  if (!tooltip) {
    return actionButton;
  }

  return (
    <AppTooltip
      content={tooltip}
      side={tooltipSide}
      align={tooltipAlign}
      sideOffset={tooltipSideOffset}
      delayDuration={tooltipDelayDuration}
      disabled={tooltipDisabled}
    >
      {actionButton}
    </AppTooltip>
  );
};

type ActionBarCompoundComponent = FC<ActionBarRootProps> & {
  Root: typeof ActionBarRoot;
  Item: typeof ActionBarItem;
};

export const ActionBar: ActionBarCompoundComponent = ((props) => (
  <ActionBarRoot {...props} />
)) as ActionBarCompoundComponent;

ActionBar.Root = ActionBarRoot;
ActionBar.Item = ActionBarItem;
