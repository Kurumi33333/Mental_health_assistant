import { Volume2, VolumeX } from 'lucide-react';
import { useLandingSound } from '@/lib/landing-audio';

/**
 * 顶栏声音开关。默认关闭；点击即是「用户手势」，同时解锁 AudioContext。
 * `aria-pressed` 表达开关状态，标签文字随状态变，不依赖颜色。
 */
export function LandingSoundToggle() {
  const { enabled, remembered, toggle } = useLandingSound();
  const Icon = enabled ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? '关闭声音' : '开启声音'}
      title={remembered && !enabled ? '上次开启过，点击再次开启' : undefined}
      className={`inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-3 py-2 text-token-meta transition-[background-color,border-color,color] motion-duration-normal motion-ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-brand)]/40 ${
        enabled
          ? 'border-[color:var(--border-emphasis)] bg-[color:var(--surface-bg-hover)] text-[color:var(--text-brand)]'
          : 'border-transparent text-[color:var(--text-tertiary)] hover:bg-[color:var(--surface-bg-hover)] hover:text-[color:var(--text-primary)]'
      }`}
    >
      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden />
      <span>{enabled ? '声音 开' : '声音 关'}</span>
    </button>
  );
}
