import { motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import { SoftAurora } from '@/components/ui/soft-aurora';
import { ShuffleText } from '@/components/ui/shuffle-text';
import { FRAMER_MOTION } from '@/lib/motion-config';
import { landingAudio } from '@/lib/landing-audio';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import './landing-extras.css';

/**
 * 落地页 · 入场门。
 *
 * 整页的音效设计需要一次「用户手势」才能解锁 AudioContext，所以把选择放在**进入之前**：
 * 访客先选「带声音进入」或「静音进入」，而不是进了页面再去找角落里的开关。
 * 选「带声音」的这一下点击本身就是手势，随即播一声长长的迎宾 swell + 亮铃，
 * 让「声音已经开了」立刻有反馈。
 *
 * Hero 在门关闭后才挂载，这样首屏的入场动画（标题、水晶球、心情泡）是**被看见**的，
 * 而不是在门后面悄悄放完。
 */
interface LandingEntryGateProps {
  onEnter: () => void;
}

export function LandingEntryGate({ onEnter }: LandingEntryGateProps) {
  const { prefersReducedMotion } = useMotionPreferences();

  const enter = async (withSound: boolean) => {
    if (withSound) {
      await landingAudio.enable();
      landingAudio.swell(2.4);
      landingAudio.bell(9, 0.16);
    }
    onEnter();
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="进入心屿"
      data-lenis-prevent
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[color:var(--surface-bg)] px-6 text-center"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.04 }}
      transition={{ duration: FRAMER_MOTION.duration.slow }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-80">
        <SoftAurora color1="#3E9A6B" color2="#A6E0CF" opacity={0.7} bandHeight={0.8} noiseAmplitude={3} noiseFrequency={1.4} />
      </div>

      <div className="relative flex flex-col items-center">
        <ShuffleText
          text="WELCOME · 欢迎来到"
          charset="心安静柔缓暖光呼吸陪伴听见"
          className="text-token-meta font-medium tracking-[0.34em] text-[color:var(--severity-low-ink)]"
        />
        <h1 className="landing-wordmark mt-6 font-content font-normal leading-none tracking-[0.08em] text-[color:var(--text-primary)]">
          心屿
        </h1>
        <p className="text-token-body mt-8 max-w-[24em] leading-[1.9] text-[color:var(--text-secondary)]">
          这里有一些轻轻的声音：气泡、钟声、呼吸。戴上耳机，体验会更完整。
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            data-sound="off"
            onClick={() => void enter(true)}
            className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] bg-[color:var(--text-primary)] px-8 py-3.5 text-token-button-md font-medium text-[color:var(--palette-warm-bg)] shadow-soft transition-transform motion-duration-normal motion-ease-out hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-brand)] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Volume2 className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            带声音进入
          </button>
          <button
            type="button"
            data-sound="off"
            onClick={() => void enter(false)}
            className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[color:var(--border-emphasis)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_70%,transparent)] px-8 py-3.5 text-token-button-md font-medium text-[color:var(--text-brand)] backdrop-blur-md transition-transform motion-duration-normal motion-ease-out hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-brand)] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <VolumeX className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            静音进入
          </button>
        </div>
        <p className="mt-6 text-token-meta text-[color:var(--text-tertiary)]">进入后随时可在左下角切换</p>
      </div>
    </motion.div>
  );
}

export default LandingEntryGate;
