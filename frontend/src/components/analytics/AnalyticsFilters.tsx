/**
 * 数据筛选器组件
 * 提供时间范围和类别筛选功能
 */
import { Card } from '@/components/ui/card';
import { TIME_RANGES } from '@/lib/analytics-config';
import { CATEGORY_CONFIG } from '@/lib/assessment-constants';
import { TRANSITIONS } from '@/lib/design-system';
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

// 统一的选择器内容样式
const SELECT_CONTENT_CLASSNAME = "rounded-xl border-border/70 bg-card/90 backdrop-blur-xl shadow-xl";
const TRIGGER_MOTION_STYLE = {
  transitionDuration: TRANSITIONS.default,
  transitionTimingFunction: TRANSITIONS.ease,
} as const;

export function AnalyticsFilters({
  selectedDays,
  selectedCategory,
  onDaysChange,
  onCategoryChange
}: AnalyticsFiltersProps) {
  return (
    <Card className="glass-card rounded-2xl border-border/70 p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <label className="text-sm font-medium text-muted-foreground mb-2 block px-1">
            时间范围
          </label>
          <Select
            value={selectedDays.toString()}
            onValueChange={(value) => onDaysChange(Number(value))}
          >
            <SelectTrigger
              className="h-auto w-full rounded-2xl border-border/70 bg-card/65 px-4 py-2.5 text-sm transition-[background-color,border-color,box-shadow] hover:bg-card/82 focus-visible:border-primary/55 focus-visible:ring-2 focus-visible:ring-ring/35"
              style={TRIGGER_MOTION_STYLE}
            >
              <SelectValue placeholder="选择时间范围" />
            </SelectTrigger>
            <SelectContent className={SELECT_CONTENT_CLASSNAME}>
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
          <label className="text-sm font-medium text-muted-foreground mb-2 block px-1">
            量表类别
          </label>
          <Select
            value={selectedCategory}
            onValueChange={onCategoryChange}
          >
            <SelectTrigger
              className="h-auto w-full rounded-2xl border-border/70 bg-card/65 px-4 py-2.5 text-sm transition-[background-color,border-color,box-shadow] hover:bg-card/82 focus-visible:border-primary/55 focus-visible:ring-2 focus-visible:ring-ring/35"
              style={TRIGGER_MOTION_STYLE}
            >
              <SelectValue placeholder="选择类别" />
            </SelectTrigger>
            <SelectContent className={SELECT_CONTENT_CLASSNAME}>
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
    </Card>
  );
}
