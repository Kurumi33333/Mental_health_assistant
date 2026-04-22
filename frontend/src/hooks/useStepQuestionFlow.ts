import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';

type StepKey = string | number;

interface HandleAnswerOptions {
  autoAdvance?: boolean;
}

export interface UseStepQuestionFlowOptions<TItem, TKey extends StepKey> {
  items: readonly TItem[];
  getItemKey: (item: TItem) => TKey;
  autoAdvanceDelayMs?: number;
}

export interface UseStepQuestionFlowResult<TItem, TValue, TKey extends StepKey> {
  currentStepIndex: number;
  currentStep: TItem | undefined;
  answers: Map<TKey, TValue>;
  currentAnswer: TValue | undefined;
  isLastStep: boolean;
  progress: number;
  setCurrentStepIndex: Dispatch<SetStateAction<number>>;
  handleAnswerSelect: (key: TKey, value: TValue, options?: HandleAnswerOptions) => void;
  handlePrevious: () => void;
  handleNext: () => void;
  resetFlow: () => void;
}

export function useStepQuestionFlow<TItem, TValue, TKey extends StepKey>({
  items,
  getItemKey,
  autoAdvanceDelayMs = 300,
}: UseStepQuestionFlowOptions<TItem, TKey>): UseStepQuestionFlowResult<TItem, TValue, TKey> {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<TKey, TValue>>(new Map());
  const advanceTimerRef = useRef<number | null>(null);

  const safeStepIndex = items.length === 0 ? 0 : Math.min(currentStepIndex, items.length - 1);
  const currentStep = items[safeStepIndex];
  const currentKey = currentStep ? getItemKey(currentStep) : undefined;
  const currentAnswer = currentKey !== undefined ? answers.get(currentKey) : undefined;
  const isLastStep = items.length > 0 && safeStepIndex >= items.length - 1;
  const progress = useMemo(() => {
    if (items.length === 0) {
      return 0;
    }
    return ((safeStepIndex + 1) / items.length) * 100;
  }, [safeStepIndex, items.length]);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  const handlePrevious = useCallback(() => {
    clearAdvanceTimer();
    setCurrentStepIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, [clearAdvanceTimer]);

  const handleNext = useCallback(() => {
    clearAdvanceTimer();
    setCurrentStepIndex((prev) => (prev < items.length - 1 ? prev + 1 : prev));
  }, [clearAdvanceTimer, items.length]);

  const handleAnswerSelect = useCallback(
    (key: TKey, value: TValue, options?: HandleAnswerOptions) => {
      const shouldAutoAdvance = options?.autoAdvance ?? true;
      setAnswers((prev) => {
        const next = new Map(prev);
        next.set(key, value);
        return next;
      });

      if (!shouldAutoAdvance) {
        return;
      }

      clearAdvanceTimer();
      if (safeStepIndex < items.length - 1) {
        advanceTimerRef.current = window.setTimeout(() => {
          setCurrentStepIndex((prev) => (prev < items.length - 1 ? prev + 1 : prev));
        }, autoAdvanceDelayMs);
      }
    },
    [autoAdvanceDelayMs, clearAdvanceTimer, items.length, safeStepIndex],
  );

  const resetFlow = useCallback(() => {
    clearAdvanceTimer();
    setCurrentStepIndex(0);
    setAnswers(new Map());
  }, [clearAdvanceTimer]);

  useEffect(() => () => clearAdvanceTimer(), [clearAdvanceTimer]);

  return {
    currentStepIndex,
    currentStep,
    answers,
    currentAnswer,
    isLastStep,
    progress,
    setCurrentStepIndex,
    handleAnswerSelect,
    handlePrevious,
    handleNext,
    resetFlow,
  };
}
