import { prefetchRoutes, type PrefetchKey } from '@/lib/prefetch-routes';
import { ScrollFloat } from '@/components/ui/scroll-float';
import { ShuffleText } from '@/components/ui/shuffle-text';
import { landingAudio } from '@/lib/landing-audio';
import './landing-extras.css';

/**
 * 落地页 · 页脚。
 *
 * 位置：紧接 `LandingImmersive`，**共用同一块深色底**（`LandingImmersive` 已经
 * 铺好背景，这里只负责延续，不再自绘背景），整页因此只有「暖纸 → 深墨」一次主题切换。
 *
 * 注意：CTA 已经全部放在 `LandingImmersive`（撕票入场 + 测评入口），
 * 这里只保留品牌标识与免责声明，**不再重复放按钮**（避免同一意图的 CTA 出现两次）。
 *
 * ⚠️ 页脚导航**不放进 Hero 顶栏**，所以这里用 `<a>` + 手动 `prefetchRoutes`，
 * 而不是 `<Link>`：`mood` 不在 `LOADERS` 里（无懒加载 chunk），无需预热。
 */

const FOOTER_LINKS: Array<{ label: string; to: string; prefetch?: PrefetchKey }> = [
  { label: '对话', to: '/chat', prefetch: 'chat' },
  { label: '测评', to: '/assessment', prefetch: 'assessment' },
  { label: '陪伴', to: '/mood' },
];

export function LandingFooter() {
  return (
    <footer
      // ⚠️ `w-screen` 原因同 `LandingImmersive`：避免滚动条沟右侧露出白边。
      className="relative z-10 w-screen"
      // 与 `LandingImmersive` 用**完全相同的色值**，两段拼成一块连续的深色底。
      // ⚠️ 这里必须自己再铺一次：页脚是兄弟节点，不会继承上一段的背景。
      style={{ backgroundColor: 'color-mix(in srgb, var(--text-brand) 12%, var(--text-primary))' }}
    >
      <div className="mx-auto w-full max-w-6xl px-6 pb-14 sm:px-10">
        {/* 巨幅字标：逐字浮起，落地时一声低沉重击 + 钟声收尾 */}
        <div className="pb-6 pt-10 text-center">
          <ScrollFloat
            as="p"
            start="top 95%"
            stagger={0.12}
            className="landing-wordmark font-content font-normal leading-none tracking-[0.08em] text-[color:var(--palette-warm-bg)]"
            onChar={(i) => landingAudio.bell(7 + i * 3, 0.1)}
            onDone={() => landingAudio.thump(0.9)}
          >
            心屿
          </ScrollFloat>
          <ShuffleText
            text="A QUIET CORNER FOR YOUR MIND"
            replayOnHover
            className="mt-6 block text-token-meta tracking-[0.34em] text-[color:color-mix(in_srgb,var(--palette-warm-bg)_52%,transparent)]"
            onScramble={() => landingAudio.scramble()}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 border-t border-[color:color-mix(in_srgb,var(--palette-warm-bg)_16%,transparent)] pt-8">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[color:var(--palette-warm-active)]" aria-hidden />
            <span className="text-token-meta tracking-[0.08em] text-[color:color-mix(in_srgb,var(--palette-warm-bg)_58%,transparent)]">
              心屿 · MENTAL HEALTH
            </span>
          </div>

          <nav className="flex items-center gap-5" aria-label="页脚导航">
            {FOOTER_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.to}
                onMouseEnter={item.prefetch ? () => prefetchRoutes([item.prefetch!]) : undefined}
                className="text-token-meta text-[color:color-mix(in_srgb,var(--palette-warm-bg)_58%,transparent)] transition-colors motion-duration-normal motion-ease-out hover:text-[color:var(--palette-warm-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--palette-warm-active)]/50"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <p className="w-full text-token-meta leading-[1.7] text-[color:color-mix(in_srgb,var(--palette-warm-bg)_48%,transparent)] sm:w-auto">
            本站内容不构成医疗诊断。如遇紧急情况，请联系专业机构。
          </p>
        </div>
      </div>
    </footer>
  );
}

export default LandingFooter;
