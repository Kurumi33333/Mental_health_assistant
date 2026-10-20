import { Volume2, VolumeX } from 'lucide-react';
import { useLandingSound } from '@/lib/landing-audio';

/**
 * 页面级声音开关 —— 固定在视口左下角，**整页任何位置都够得着**。
 *
 * 声音的初次选择在 `LandingEntryGate`（进入前）完成，这里只负责进入后随时切换。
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
          : 'border-[color:var(--border-default)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_85%,transparent)] text-[color:var(--text-tertiary)]'
      }`}
    >
      <Icon className="relative h-4 w-4" strokeWidth={1.75} aria-hidden />
      <span className="relative">{enabled ? '声音 开' : '声音 关'}</span>
    </button>
  );
}
