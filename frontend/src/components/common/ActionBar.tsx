import { type FC, type ReactNode } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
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
  /** 显隐模式 */
  mode?: 'hover' | 'always' | 'group';
  /** 是否在不活跃时禁用 */
  disabled?: boolean;
}

const ActionBarRoot: FC<ActionBarRootProps> = ({
  children,
  className,
  variant = 'glass-pill',
  mode = 'hover',
  disabled,
}) => {
  const modeClass = mode === 'always'
    ? styles.always
    : mode === 'group'
      ? styles['group-aware']
      : styles.showOnHover;

  const rootClassName = [
    styles.root,
    variant === 'glass-boundary-safe' && styles['glass-boundary-safe'],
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
}

const ActionBarItem: FC<ActionBarItemProps> = ({
  variant = 'default',
  label,
  children,
  ...props
}) => {
  const buttonVariant =
    variant === 'danger'
      ? 'iconGlassDanger'
      : variant === 'success'
        ? 'iconGlassSuccess'
        : 'iconGlass';

  return (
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
