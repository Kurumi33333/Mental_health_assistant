import { useState, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { getAvatarInitials } from '@/lib/avatar';
import styles from './Avatar.module.css';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  /** 用户名；无图片时用它生成首字母/首字兜底 */
  name?: string | null;
  /** 头像图片地址；加载失败会自动退回文字兜底，调用方无需自己处理 onError */
  src?: string | null;
  size?: AvatarSize;
  /** 既无 name 也无 src 时展示的图标 */
  icon?: ReactNode;
}

const SIZE_CLASS: Record<AvatarSize, string> = {
  xs: styles.xs,
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
  xl: styles.xl,
};

/**
 * 用户头像。
 *
 * 尺寸、字号与圆角全部来自 tokens/tokens.json 的 shared.avatar
 * （--avatar-size-* / --avatar-font-size-* / --avatar-radius），**不要在这里写死像素值**。
 * 形状默认为正圆；需要方形时覆盖 border-radius 即可。
 */
export function Avatar({ name, src, size = 'md', icon, className, ...rest }: AvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = getAvatarInitials(name);
  const showImage = Boolean(src) && !imageFailed;

  return (
    <span
      className={cn(styles.avatar, SIZE_CLASS[size], className)}
      title={name ?? undefined}
      {...rest}
    >
      {showImage ? (
        <img
          className={styles.image}
          src={src as string}
          alt={name ? `${name} 的头像` : '头像'}
          onError={() => setImageFailed(true)}
        />
      ) : initials ? (
        <span aria-hidden>{initials}</span>
      ) : (
        <span className={styles.icon} aria-hidden>
          {icon}
        </span>
      )}
    </span>
  );
}
