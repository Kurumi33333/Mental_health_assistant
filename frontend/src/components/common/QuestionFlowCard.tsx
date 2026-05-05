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
            <h2 className="text-xl font-semibold text-foreground">{title}</h2>
            {subtitle && <p className="mt-1 text-token-body-sm text-muted-foreground">{subtitle}</p>}
          </div>
          {answeredCountLabel && <div className="pt-0.5 text-token-body-sm text-muted-foreground">{answeredCountLabel}</div>}
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-token-body-sm text-muted-foreground">
            <span>{stepLabel}</span>
            <span className="font-medium text-primary">{Math.round(progress)}%</span>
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
            {options.map((option) => {
              const isSelected = currentValue === option.value;
              return (
                <motion.button
                  key={String(option.value)}
                  variants={itemVariants}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={option.label}
                  onClick={() => onSelect(option.value)}
                  className={[
                    'focus-ring-soft flex w-full flex-col items-center justify-center rounded-[var(--radius-xl)] border text-center transition-[border-color,background-color,color,transform,box-shadow] motion-duration-normal motion-ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    'hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-[var(--shadow-card-hover)]',
                    'active:translate-y-0 active:scale-[0.98]',
                    optionHeightClass,
                    isSelected
                      ? 'border-primary/45 bg-primary text-primary-foreground shadow-[0_0_0_1px_hsl(var(--primary)/0.3)] hover:border-primary/65'
                      : 'border-border/60 bg-background/45 text-foreground hover:border-primary/35 hover:bg-accent/55',
                  ].join(' ')}
                >
                  {option.emoji && (
                    <span className="text-4xl leading-none" aria-hidden="true">
                      {option.emoji}
                    </span>
                  )}
                  <span className="text-token-body-sm font-medium">{option.label}</span>
                </motion.button>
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
