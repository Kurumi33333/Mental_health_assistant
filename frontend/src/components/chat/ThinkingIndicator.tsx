import type { FC } from 'react';
import styles from './ThinkingIndicator.module.css';

export interface ThinkingIndicatorProps {
  label?: string;
  variant?: 'pill' | 'inline';
}

const ThinkingIndicator: FC<ThinkingIndicatorProps> = ({ label, variant = 'pill' }) => {
  const containerClass = `${styles.root} ${variant === 'pill' ? styles.pill : styles.inline}`;
  return (
    <div
      className={containerClass}
      role="status"
      aria-live="polite"
      aria-label={label ?? '正在思考'}
    >
      <span className={styles.dot} aria-hidden />
      <span className={styles.dot} aria-hidden />
      <span className={styles.dot} aria-hidden />
      {label ? <span className={styles.label}>{label}</span> : null}
    </div>
  );
};

export default ThinkingIndicator;
