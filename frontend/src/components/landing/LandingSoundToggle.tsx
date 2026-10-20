import { Volume2, VolumeX } from 'lucide-react';
import { useLandingSound } from '@/lib/landing-audio';

/**
 * 页面级声音开关 —— 固定在视口左下角，**整页任何位置都够得着**。
 *
 * 默认关闭；点击即是「用户手势」，同时解锁 AudioContext。
 * 关闭状态下带一圈缓慢的呼吸光环 + 文字「开启声音体验」，因为整页的音效设计
 * 全靠它打开：不显眼，访客就永远听不到。开启后收敛成一枚小胶囊。
 * `aria-pressed` 表达开关状态，文字随状态变，不依赖颜色。
 */
export function LandingSoundToggle() {
  const { enabled, toggle } = useLandingSound();
  const Icon = enabled ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? '关闭声音' : '开启声音'}
      data-sound="off"
      className={`fixed bottom-6 left-6 z-50 inline-flex items-center gap-2 rounded-[var(--radius-pill)] border px-4 py-2.5 text-token-meta font-medium shadow-soft backdrop-blur-md transition-[background-color,border-color,color] motion-duration-normal motion-ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--text-brand)_40%,transparent)] ${
        enabled
          ? 'border-[color:var(--border-emphasis)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_85%,transparent)] text-[color:var(--text-brand)]'
          : 'border-[color:var(--border-emphasis)] bg-[color:var(--text-primary)] text-[color:var(--palette-warm-bg)] motion-safe:animate-pulse'
      }`}
    >
      <Icon className="relative h-4 w-4" strokeWidth={1.75} aria-hidden />
      <span className="relative">{enabled ? '声音 开' : '开启声音体验'}</span>
    </button>
  );
}
