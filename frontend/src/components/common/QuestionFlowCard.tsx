import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { motion } from 'framer-motion';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { MOTION_FOUNDATION } from '@/lib/motion-config';

export interface QuestionFlowOption<TValue extends string | number> {
  value: TValue;
  label: string;
  emoji?: string;
}

interface QuestionFlowCardProps<TValue extends string | number> {
  title: string;
  subtitle?: string;
  stepLabel: string;
  progress: number;
  prompt: string;
  description?: string;
  options: readonly QuestionFlowOption<TValue>[];
  currentValue?: TValue;
  answeredCountLabel?: string;
  isAnimating?: boolean;
  onSelect: (value: TValue) => void;
  onPrevious?: () => void;
  previousDisabled?: boolean;
  previousLabel?: string;
  footerHint?: string;
  footerAction?: React.ReactNode;
  optionHeight?: 'sm' | 'md' | 'lg';
  columnsClassName?: string;
}

const optionItemVariants = {
  hidden: { opacity: 0, y: 8, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: MOTION_FOUNDATION.time.durationSeconds.slow,
      ease: MOTION_FOUNDATION.easing.gentle,
    },
  },
};

const optionItemVariantsReduced = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: MOTION_FOUNDATION.time.durationSeconds.fast },
  },
};

export function QuestionFlowCard<TValue extends string | number>({
  title,
  subtitle,
  stepLabel,
  progress,
  prompt,
  description,
  options,
  currentValue,
  answeredCountLabel,
  isAnimating = true,
  onSelect,
  onPrevious,
  previousDisabled = false,
  previousLabel = '上一步',
  footerHint,
  footerAction,
  optionHeight = 'md',
  columnsClassName = 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
}: QuestionFlowCardProps<TValue>) {
  const { prefersReducedMotion, allowStaggerMotion } = useMotionPreferences();

  // 聚焦卡（Aceternity `focus-cards`）：指针落在某个选项上时，其余选项后退，突出当前项。
  // 实现要点：
  // ① 只在**容器**上监听 pointerleave，子项只监听 pointerenter —— 指针在兄弟选项之间移动时
  //    不会经过 null，避免整格「亮一下又暗回去」的闪烁（Aceternity 原版子项自带 leave 就有这毛病）。
  // ② 视觉一律挂 `[@media(hover:hover)]` —— 触屏没有 hover 语义，否则点按会先闪一下再跳题。
  // ③ 降级由 JS 决定（`prefersReducedMotion`），不赌 Tailwind 变体输出顺序：reduced motion 只保留淡出，去掉缩放。
  // ④ 原版的 `blur-sm` 未采用 —— 选项是文字（测评题干选项需要可读），模糊会让未选中项糊成一团。
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const handleOptionPointerEnter = (index: number, pointerType: string) => {
    if (pointerType === 'touch') return;
    setFocusedIndex(index);
  };
  const dimClasses = prefersReducedMotion
    ? '[@media(hover:hover)]:opacity-60'
    : '[@media(hover:hover)]:opacity-60 [@media(hover:hover)]:scale-[0.97]';
  // reduced motion 下只留阴影提示，不做位移/缩放。
  const hoverClasses = prefersReducedMotion
    ? 'hover:shadow-card-hover'
    : 'hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-card-hover';

  const optionHeightClass =
    optionHeight === 'sm'
      ? 'min-h-[calc(var(--interaction-button-height-md)+var(--space-10))] gap-2 px-3 py-3'
      : optionHeight === 'lg'
        ? 'min-h-[calc(var(--interaction-button-height-md)+var(--space-10)+var(--space-8)+var(--space-3))] gap-3 px-3 py-5'
        : 'min-h-[calc(var(--interaction-button-height-md)+var(--space-10)+var(--space-6)+var(--space-1))] gap-3 px-3 py-4';

  const itemVariants = prefersReducedMotion ? optionItemVariantsReduced : optionItemVariants;

  return (
    <>
      <div className={`mb-6 transition-opacity motion-duration-normal ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
        <div className="mb-3 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-token-title-section font-semibold text-foreground">{title}</h2>
            {subtitle && <p className="mt-1 text-token-body-sm text-muted-foreground">{subtitle}</p>}
          </div>
          {answeredCountLabel && <div className="pt-0.5 text-token-body-sm text-muted-foreground">{answeredCountLabel}</div>}
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-token-body-sm text-muted-foreground">
            <span>{stepLabel}</span>
            <span className="font-medium text-[color:var(--text-brand)]">{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      </div>

      <Card className={`mb-8 border border-border transition-opacity motion-duration-normal delay-75 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
        <CardContent className="pt-6 pb-6">
          <div className="mb-6">
            <div className="mb-4 text-token-body font-medium text-muted-foreground">{prompt}</div>
            {description && <p className="text-token-body leading-relaxed text-muted-foreground">{description}</p>}
          </div>

          <motion.div
            className={`grid gap-3 ${columnsClassName}`}
            onPointerLeave={() => setFocusedIndex(null)}
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: {
                  when: 'beforeChildren',
                  staggerChildren: allowStaggerMotion ? 0.06 : 0,
                  delayChildren: 0.02,
                },
              },
            }}
            initial="hidden"
            animate="visible"
          >
            {options.map((option, index) => {
              const isSelected = currentValue === option.value;
              // 已选中的选项永不后退 —— 那是用户的答案，任何时候都该是最显眼的。
              const isDimmed = focusedIndex !== null && focusedIndex !== index && !isSelected;
              return (
                // ⚠️ 入场动画必须挂在**外层包裹 div** 上，不能挂在 <button> 上。
                // framer-motion 会把 opacity/transform 写成**内联样式**，内联样式优先级高于
                // Tailwind 的类工具 → 挂在上面的 `hover:scale-*`、`opacity-60` 会被静默吃掉
                // （浏览器不报错，只表现为「hover 没有位移」）。把动画挪到包裹层后，
                // button 上不再有内联 transform/opacity，类工具全部生效。
                <motion.div
                  key={String(option.value)}
                  variants={itemVariants}
                  className="flex"
                >
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={option.label}
                    onClick={() => onSelect(option.value)}
                    onPointerEnter={(event) => handleOptionPointerEnter(index, event.pointerType)}
                    className={[
                      'focus-ring-soft flex w-full flex-col items-center justify-center rounded-[var(--radius-xl)] border text-center transition-[border-color,background-color,color,transform,box-shadow,opacity] motion-duration-normal motion-ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                      hoverClasses,
                      'active:translate-y-0 active:scale-[0.98]',
                      optionHeightClass,
                      isSelected
                        ? 'border-primary/45 bg-primary text-primary-foreground shadow-[0_0_0_1px_hsl(var(--primary)/0.3)] hover:border-primary/65'
                        : 'border-border/60 bg-background/45 text-foreground hover:border-primary/35 hover:bg-accent/55',
                      isDimmed ? dimClasses : '',
                    ].join(' ')}
                  >
                    {option.emoji && (
                      <span className="text-token-icon-lg" aria-hidden="true">
                        {option.emoji}
                      </span>
                    )}
                    <span className="text-token-body-sm font-medium">{option.label}</span>
                  </button>
                </motion.div>
              );
            })}
          </motion.div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-4">
        <Button variant="outline" onClick={onPrevious} disabled={!onPrevious || previousDisabled}>
          <ChevronLeft className="mr-2 h-4 w-4" />
          {previousLabel}
        </Button>

        <div className="text-token-body-sm text-muted-foreground">{footerHint}</div>

        {footerAction ?? <div className="w-24" />}
      </div>
    </>
  );
}
