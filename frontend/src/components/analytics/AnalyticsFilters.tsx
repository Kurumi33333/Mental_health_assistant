/**
 * 数据筛选器组件
 * 提供时间范围和类别筛选功能
 */
import { Card } from '@/components/ui/card';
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

// 统一的选择器内容样式
const SELECT_CONTENT_CLASSNAME = "rounded-xl border-black/[0.08] dark:border-white/[0.12] bg-white/95 dark:bg-[#1a1d24]/95 backdrop-blur-xl";

export function AnalyticsFilters({
  selectedDays,
  selectedCategory,
  onDaysChange,
  onCategoryChange
}: AnalyticsFiltersProps) {
  return (
    <Card className="glass-card rounded-2xl border-black/[0.08] dark:border-white/[0.12] p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <label className="text-sm font-medium text-muted-foreground mb-2 block px-1">
            时间范围
          </label>
          <Select
            value={selectedDays.toString()}
            onValueChange={(value) => onDaysChange(Number(value))}
          >
            <SelectTrigger className="w-full px-4 py-2.5 border border-black/[0.08] dark:border-white/[0.12] rounded-2xl bg-white/50 dark:bg-black/20 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all hover:bg-white/80 dark:hover:bg-white/[0.08] h-auto">
              <SelectValue placeholder="选择时间范围" />
            </SelectTrigger>
            <SelectContent className={SELECT_CONTENT_CLASSNAME}>
              {TIME_RANGES.map((range) => (
                <SelectItem
                  key={range.value}
                  value={range.value.toString()}
                  className="focus:bg-transparent focus:text-primary pl-8"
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
            <SelectTrigger className="w-full px-4 py-2.5 border border-black/[0.08] dark:border-white/[0.12] rounded-2xl bg-white/50 dark:bg-black/20 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all hover:bg-white/80 dark:hover:bg-white/[0.08] h-auto">
              <SelectValue placeholder="选择类别" />
            </SelectTrigger>
            <SelectContent className={SELECT_CONTENT_CLASSNAME}>
              <SelectItem
                value="all"
                className="focus:bg-transparent focus:text-primary pl-8"
              >
                全部
              </SelectItem>
              {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
                <SelectItem
                  key={key}
                  value={key}
                  className="focus:bg-transparent focus:text-primary pl-8"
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
