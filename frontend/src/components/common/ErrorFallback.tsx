import { Button } from '@/components/ui/button';
import { EmptyState } from './EmptyState';
import { WarmAlertIcon } from './EmptyStateIcons';

interface ErrorFallbackProps {
  /** 错误对象 */
  error: Error;
  /** 重试回调函数 */
  reset?: () => void;
  /** 自定义标题 */
  title?: string;
  /** 自定义描述 */
  description?: string;
}

/**
 * 通用错误回退组件
 * 
 * 用于统一处理页面级错误展示
 */
export function ErrorFallback({ 
  error, 
  reset, 
  title, 
  description 
}: ErrorFallbackProps) {
  return (
    <EmptyState
      icon={WarmAlertIcon}
      title={title || error.message || '加载失败'}
      description={description || '请稍后重试或刷新页面'}
      action={reset && <Button onClick={reset}>重试</Button>}
    />
  );
}
