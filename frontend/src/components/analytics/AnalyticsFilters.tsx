/**
 * 数据筛选器组件
 * 提供时间范围和类别筛选功能
 */
import { GlassCard } from '@/components/common';
import { useGlassCardSpotlight } from '@/hooks/useGlassCardSpotlight';
import { TIME_RANGES } from '@/lib/analytics-config';
import { CATEGORY_CONFIG } from '@/lib/assessment-constants';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface AnalyticsFiltersProps {
  selectedDays: number;
  selectedCategory: string;
  onDaysChange: (days: number) => void;
  onCategoryChange: (category: string) => void;
}

export function AnalyticsFilters({
  selectedDays,
  selectedCategory,
  onDaysChange,
  onCategoryChange
}: AnalyticsFiltersProps) {
  const { handlePointerMove, handlePointerLeave } = useGlassCardSpotlight();

  return (
    <GlassCard
      className="glass-card-spotlight p-6 shadow-[var(--shadow-card)]"
      contentClassName="p-0"
      hover={false}
      edgeHighlight={false}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <label className="text-token-body-sm font-medium text-muted-foreground mb-2 block px-1">
            时间范围
          </label>
          <Select
            value={selectedDays.toString()}
            onValueChange={(value) => onDaysChange(Number(value))}
          >
            <SelectTrigger variant="analytics">
              <SelectValue placeholder="选择时间范围" />
            </SelectTrigger>
            <SelectContent variant="analytics">
              {TIME_RANGES.map((range) => (
                <SelectItem
                  key={range.value}
                  value={range.value.toString()}
                  className="pl-8"
                >
                  {range.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1">
          <label className="text-token-body-sm font-medium text-muted-foreground mb-2 block px-1">
            量表类别
          </label>
          <Select
            value={selectedCategory}
            onValueChange={onCategoryChange}
          >
            <SelectTrigger variant="analytics">
              <SelectValue placeholder="选择类别" />
            </SelectTrigger>
            <SelectContent variant="analytics">
              <SelectItem
                value="all"
                className="pl-8"
              >
                全部
              </SelectItem>
              {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
                <SelectItem
                  key={key}
                  value={key}
                  className="pl-8"
                >
                  {config.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </GlassCard>
  );
}
