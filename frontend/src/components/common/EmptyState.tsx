import { type ComponentType, type ReactNode } from 'react';
import { WarmLeafIcon } from './EmptyStateIcons';

/**
 * 空态图标的统一签名。
 * lucide 图标同样满足该签名（`className` / `strokeWidth` 都是可选），所以两者可以混用。
 */
interface EmptyStateIconProps {
  className?: string;
  strokeWidth?: number;
}

interface EmptyStateProps {
  /**
   * 空态图标。不传时用 `WarmLeafIcon` 兜底——空态是用户「一个人待着」的时刻，
   * 留白配一片叶子，比什么都不放更有温度。
   */
  icon?: ComponentType<EmptyStateIconProps>;
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/**
 * 空状态组件
 *
 * 设计原则：
 * - 温和的视觉呈现，避免强烈的「空」的感觉
 * - 图标低对比度但**必须可辨**：色值走 `--text-tertiary`（暖褐 #A69986）。
 *   ⚠️ 不要用 shadcn 的 primary 前景类（`text-` + primary）——它解析为 #EDE1D3，
 *   压在卡片底色 #FAF7F4 上对比度只有约 1.2:1，等于看不见。品牌强调请用 `--text-brand`。
 * - 底色用 `--surface-bg-hover`（暖奶油 #EDE1D3）而不是冷灰 `--muted`，
 *   与「暖纸」基调一致。
 * - 文案温和、非命令式，传达「没关系，可以慢慢来」的感觉
 * - 图标尺寸 48px、外框 80px，不过度强调空状态
 */
export function EmptyState({
  icon: Icon = WarmLeafIcon,
  title = '暂无数据',
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`text-center py-12 ${className}`}>
      {/* 图标：暖色底 + 暖褐图标，温和但清晰可辨 */}
      <div className="flex justify-center mb-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-[var(--radius-xl)] bg-[color:var(--surface-bg-hover)]">
          <Icon className="h-12 w-12 text-[color:var(--text-tertiary)]" strokeWidth={1.5} />
        </div>
      </div>

      {/* 标题：温和非命令式 */}
      <p className="text-token-body-sm font-medium text-foreground mb-1.5">
        {title}
      </p>

      {/* 描述：辅助信息，引导但不施压 */}
      {description && (
        <p className="text-token-meta text-muted-foreground max-w-[280px] mx-auto leading-relaxed">
          {description}
        </p>
      )}

      {/* 操作按钮区域 */}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
