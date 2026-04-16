import { type ReactNode, useEffect, useState } from 'react';

interface FadeInProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
}

/**
 * 淡入动画组件
 * 封装常用的淡入动画逻辑，避免在每个页面重复实现
 */
export function FadeIn({ 
  children, 
  delay = 0, 
  duration = 300,
  className = '' 
}: FadeInProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <div
      className={`transition-opacity ${className}`}
      style={{
        transition: `opacity ${duration}ms var(--motion-easing-out)`,
        opacity: isVisible ? 1 : 0,
      }}
    >
      {children}
    </div>
  );
}
