import { HEATMAP_CONFIG } from '@/lib/analytics-config';
import { AppTooltip } from '@/components/ui/tooltip';

interface HeatmapLegendProps {
  compact?: boolean;
}

export function HeatmapLegend({ compact = false }: HeatmapLegendProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
      {!compact && <div className="text-token-meta text-muted-foreground">强度由绿到红，代表情绪负担由轻到重</div>}
      <div className="flex items-center gap-2 text-token-meta text-muted-foreground">
        <span>少</span>
        <span
          className="h-3 w-3 rounded-[calc(var(--radius-sm)/2)] border border-border/50"
          style={{ backgroundColor: HEATMAP_CONFIG.emptyColor }}
          aria-label="无数据"
        />
        {HEATMAP_CONFIG.levels.map((level) => (
          <AppTooltip key={level.key} content={level.label}>
            <span
              className="h-3 w-3 rounded-[calc(var(--radius-sm)/2)] border border-border/50"
              style={{ backgroundColor: level.color }}
              aria-label={level.label}
            />
          </AppTooltip>
        ))}
        <span>多</span>
      </div>
    </div>
  );
}
