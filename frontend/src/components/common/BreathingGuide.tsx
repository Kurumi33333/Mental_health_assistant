import { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Play, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/common/GlassCard';
import { FRAMER_MOTION } from '@/lib/motion-config';

type BreathPhase = 'inhale' | 'hold' | 'exhale';

interface BreathStep {
  phase: BreathPhase;
  seconds: number;
  label: string;
  hint: string;
  /** 该阶段结束时圆圈的目标缩放。吸气放大、屏息保持、呼气收回。 */
  scale: number;
}

/**
 * 4-7-8 呼吸节奏。刻意偏慢——这个组件服务的场景本身就是「焦虑 / 紧张」，
 * 节奏一快就失去意义。要调节奏请改这里，不要在组件里散落魔法数字。
 */
const BREATH_PATTERN: readonly BreathStep[] = [
  { phase: 'inhale', seconds: 4, label: '吸气', hint: '用鼻子缓缓吸气，让腹部先鼓起来', scale: 1 },
  { phase: 'hold', seconds: 7, label: '屏息', hint: '轻轻停住，不要用力憋气', scale: 1 },
  { phase: 'exhale', seconds: 8, label: '呼气', hint: '用嘴慢慢呼出，比吸气更长', scale: 0.6 },
];

/** 未开始时的圆圈静止缩放。 */
const IDLE_SCALE = 0.6;

interface BreathingGuideProps {
  className?: string;
}

/**
 * 呼吸引导。
 *
 * 设计约定（契合本项目「暖纸 + 克制」的语言）：
 * 1. **不自动播放**。呼吸动画本质是无限循环，项目规则明确禁止不受控的循环动画，
 *    因此必须由用户点击「开始呼吸」显式启动，且随时可停。
 * 2. `prefers-reduced-motion` 下圆圈不再缩放，但**阶段文字与倒计时照常工作**
 *    ——信息不丢，只去掉位移/缩放。
 * 3. 配色只用 token：圆环走 `--primary`（暖色三元组，必须包 `hsl()`）、
 *    底色走 `--brand-subtle`，不写死任何色值。
 */
export function BreathingGuide({ className }: BreathingGuideProps) {
  const prefersReducedMotion = useReducedMotion();
  const [running, setRunning] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  /** 本阶段的起点时刻（ms）。倒计时由它推导，而不是靠每秒 setState 递减。 */
  const [phaseStartedAt, setPhaseStartedAt] = useState(0);
  /** 计时心跳。只在运行时存在，用于刷新「现在」。 */
  const [nowMs, setNowMs] = useState(0);

  const current = BREATH_PATTERN[stepIndex];

  // 心跳：每 200ms 刷新一次「现在」。真正的倒计时是下面推导出来的，
  // 所以这里不需要（也不应该）在 effect 体里同步 setState。
  useEffect(() => {
    if (!running) return;
    const heartbeat = window.setInterval(() => setNowMs(Date.now()), 200);
    return () => window.clearInterval(heartbeat);
  }, [running]);

  // 阶段推进：到点后切下一段，并把「本段起点」重置为当前时刻。
  // setState 只发生在定时器回调里，不会触发级联渲染。
  useEffect(() => {
    if (!running) return;
    const advance = window.setTimeout(() => {
      setStepIndex((index) => (index + 1) % BREATH_PATTERN.length);
      setPhaseStartedAt(Date.now());
      setNowMs(Date.now());
    }, current.seconds * 1000);
    return () => window.clearTimeout(advance);
  }, [running, stepIndex, current.seconds]);

  const elapsedSeconds =
    phaseStartedAt > 0 && nowMs > phaseStartedAt
      ? Math.floor((nowMs - phaseStartedAt) / 1000)
      : 0;
  const remaining = Math.max(current.seconds - elapsedSeconds, 0);

  const handleToggle = useCallback(() => {
    if (running) {
      // 停止时回到第一段，下次开始仍从「吸气」起步。
      setRunning(false);
      setStepIndex(0);
      setPhaseStartedAt(0);
      setNowMs(0);
      return;
    }
    setStepIndex(0);
    setPhaseStartedAt(Date.now());
    setNowMs(Date.now());
    setRunning(true);
  }, [running]);

  const targetScale = !running ? IDLE_SCALE : current.scale;
  const transitionSeconds = running ? current.seconds : FRAMER_MOTION.duration.slow;

  return (
    <GlassCard hover={false} className={className}>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-token-title-card font-semibold text-foreground">跟着呼吸</h2>
          <p className="mt-2 text-token-body-sm leading-relaxed text-muted-foreground">
            4-7-8 呼吸：吸气 4 秒、屏息 7 秒、呼气 8 秒。跟着圆圈的节奏走就好，不用刻意用力。
          </p>
          <p className="mt-3 text-token-meta leading-relaxed text-muted-foreground" aria-live="polite">
            {running ? current.hint : '准备好了就开始，随时可以停下来。'}
          </p>
          <Button
            type="button"
            variant={running ? 'outline' : 'cta'}
            onClick={handleToggle}
            className="mt-4 w-full sm:w-auto"
          >
            {running ? (
              <>
                <Square className="mr-2 h-4 w-4" />
                结束
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                开始呼吸
              </>
            )}
          </Button>
        </div>

        {/* 呼吸圆圈。外层固定尺寸，内层缩放，所以居中文字不会被带着一起缩放。 */}
        <div className="relative mx-auto flex h-44 w-44 shrink-0 items-center justify-center">
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-[color:var(--border-default)] bg-[color:var(--surface-bg-hover)]"
            animate={{ scale: prefersReducedMotion ? 1 : targetScale }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: transitionSeconds, ease: 'easeInOut' }
            }
          />
          <div className="relative text-center">
            <div className="text-token-title-card font-semibold text-foreground">
              {running ? current.label : '准备'}
            </div>
            <div className="mt-1 text-token-meta text-muted-foreground">
              {running ? `${remaining} 秒` : '4 · 7 · 8'}
            </div>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
