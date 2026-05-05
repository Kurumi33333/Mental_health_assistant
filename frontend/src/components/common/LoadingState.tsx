import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  text?: string;
  className?: string;
  /** 加载图标尺寸 */
  size?: 'sm' | 'md' | 'lg';
}

/**
 * 加载状态组件
 * 
 * 设计原则：
 * - 温和的加载反馈，避免快速旋转带来的视觉压力
 * - 使用柔和的主色调，传达稳定感
 * - 文案引导性强，让用户知道系统在工作
 * - 适度的尺寸，不过度占据视觉注意力
 */
export function LoadingState({ 
  text = '加载中...', 
  className = '',
  size = 'md' 
}: LoadingStateProps) {
  const sizeClasses = {
    sm: 'w-5 h-5',
    md: 'w-7 h-7',
    lg: 'w-10 h-10'
  };

  return (
    <div
      className={`flex flex-col items-center justify-center py-12 ${className}`}
      role="status"
      aria-live="polite"
    >
      {/* 加载图标：使用主色调，适度旋转速度 */}
      <Loader2 
        className={`${sizeClasses[size]} mb-3 animate-spin text-primary/80 motion-reduce:animate-none`}
        strokeWidth={2}
      />
      
      {/* 加载文案：温和引导 */}
      <p className="text-token-body-sm text-muted-foreground font-medium">
        {text}
      </p>
    </div>
  );
}
