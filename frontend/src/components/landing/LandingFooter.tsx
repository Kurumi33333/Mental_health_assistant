import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { prefetchRoutes, type PrefetchKey } from '@/lib/prefetch-routes';
import { TearTicket } from '@/components/ui/tear-ticket';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { ScrollFloat } from '@/components/ui/scroll-float';
import { ShuffleText } from '@/components/ui/shuffle-text';
import { landingAudio } from '@/lib/landing-audio';
import './landing-extras.css';

/**
 * 落地页 · 收尾（页脚）。
 *
 * 位置：紧接 `LandingImmersive`，**共用同一块深色底**，整页只有「暖纸 → 深墨」一次主题切换。
 *
 * ⚠️ **撕票入口放在页面最末**（2026-10-20 由 Immersive 移来）：旧版票根在倒数第二段，
 * 用户滚到底时它已经在视口上方，想撕还得往回滚。现在整段是一屏式的收尾构图 ——
 * 巨幅字标 → 入场券（撕开 = 进入对话）→ 底栏，滚到底时票就在眼前，是整页的最后一个动作。
 *
 * ⚠️ 页脚导航**不放进 Hero 顶栏**，所以这里用 `<a>` + 手动 `prefetchRoutes`，
 * 而不是 `<Link>`：`mood` 不在 `LOADERS` 里（无懒加载 chunk），无需预热。
 */

/**
 * 票根条码的条宽序列（px）。
 * 纯装饰（渲染时 `aria-hidden`），但必须是**固定序列**而不是 `Math.random()`——
 * 否则每次 re-render 条码都在跳，而且会触发 react-hooks 的 purity 告警。
 */
const STUB_BAR_WIDTHS = [2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 1, 1, 2, 1, 3, 1, 2, 4, 1];

/**
 * 票根的印刷内容 —— 只画在票根那一块，撕下后随票根一起飞走。
 *
 * 全部用 `--text-primary` 的低透明度派生色，模拟「印在纸上的浅墨」，不新增 token。
 * 竖排的 `ADMIT ONE` 走 `[writing-mode:vertical-rl]`（Tailwind 任意属性），
 * 票根是窄长条，竖排比横排更贴合票券的版式习惯。
 */
function TicketStub() {
  return (
    <div className="flex h-full flex-col items-center justify-between py-7">
      <span className="text-token-meta font-medium tracking-[0.34em] [writing-mode:vertical-rl] text-[color:color-mix(in_srgb,var(--text-primary)_46%,transparent)]">
        ADMIT ONE
      </span>
      <div className="flex flex-col items-center gap-2.5">
        <div className="flex h-8 items-stretch gap-[2px]" aria-hidden="true">
          {STUB_BAR_WIDTHS.map((w, i) => (
            <span
              key={i}
              className="bg-[color:color-mix(in_srgb,var(--text-primary)_52%,transparent)]"
              style={{ width: `${w}px` }}
            />
          ))}
        </div>
        <span className="text-token-meta tracking-[0.14em] text-[color:color-mix(in_srgb,var(--text-primary)_46%,transparent)]">
          No. 0001
        </span>
      </div>
    </div>
  );
}

const FOOTER_LINKS: Array<{ label: string; to: string; prefetch?: PrefetchKey }> = [
  { label: '对话', to: '/chat', prefetch: 'chat' },
  { label: '测评', to: '/assessment', prefetch: 'assessment' },
  { label: '陪伴', to: '/mood' },
];

export function LandingFooter() {
  const navigate = useNavigate();
  const { prefersReducedMotion } = useMotionPreferences();

  const startChat = () => {
    prefetchRoutes(['chat']);
    navigate('/chat');
  };

  return (
    <footer
      // ⚠️ `w-screen` 原因同 `LandingImmersive`：避免滚动条沟右侧露出白边。
      className="relative z-10 flex min-h-dvh w-screen flex-col justify-between"
      // 与 `LandingImmersive` 用**完全相同的色值**，两段拼成一块连续的深色底。
      // ⚠️ 这里必须自己再铺一次：页脚是兄弟节点，不会继承上一段的背景。
      style={{ backgroundColor: 'color-mix(in srgb, var(--text-brand) 12%, var(--text-primary))' }}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-6 pb-10 sm:px-10">
        {/* 巨幅字标：逐字浮起，落地时一声低沉重击 + 钟声收尾 */}
        <div className="pt-16 text-center">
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
        {/* 入场券：整页最后一个动作。撕下票根 = 进入对话 */}
        <div className="flex flex-col items-center py-10">
                <TearTicket
                  image="/landing/mood-hope.jpg"
                  imageAlt="窗光落在一片叶子上"
                  width={520}
                  height={300}
                  stubSize={160}
                  radius={18}
                  imageRadius={10}
                  holes={13}
                  holeSize={7}
                  // 撕口毛边：让骑缝的「纸桥」带上纤维级的不规则（±1.8px 抖动），
                  // 而不是一条激光切割般的直线。票身与票根共用同一批抖动点，仍能严丝合缝地咬合。
                  roughness={1.8}
                  tearAngle={28}
                  stretch={32}
                  resistance={0.42}
                  rotate={3}
                  tiltMax={8}
                  parallax={8}
                  background="var(--palette-warm-surface)"
                  color="var(--text-primary)"
                  borderWidth={1}
                  ariaLabel="撕下票根，开始对话"
                  onTear={() => {
                    landingAudio.tear();
                    startChat();
                  }}
                  // 票根的印刷细节：竖排 ADMIT ONE + 条码 + 编号。
                  // 这些是「这是一张真票」最直接的视觉证据 —— 没有它们，票根只是一块空白纸片。
                  stub={<TicketStub />}
                >
                  <div className="flex h-full flex-col justify-between p-6">
                    <span className="text-token-meta font-medium tracking-[0.16em] text-[color:var(--severity-low-ink)]">
                      入场券
                    </span>
                    <p className="text-token-title-section font-content leading-[1.35] text-[color:var(--text-primary)]">
                      开始你的
                      <br />
                      第一次对话
                    </p>
                  </div>
                </TearTicket>

                {/*
                  引导动画：在提示文案旁加一个无限循环的右移脉冲箭头。
                  - reduced-motion 下完全静止（无 x、无 opacity 变化），只保留静态箭头。
                  - ⚠️ 动画参数走 framer-motion 的 `animate`/`transition` 而非 CSS keyframes，
                    因为 `transition-[color,gap]` 类会与 CSS transition 抢动画通道。
                */}
                <div className="mt-5 flex items-center justify-center gap-2 text-token-meta leading-[1.7] text-[color:color-mix(in_srgb,var(--palette-warm-bg)_62%,transparent)]">
                  <span>按住票根 · 向右拖动</span>
                  <motion.span
                    aria-hidden
                    className="inline-flex text-[color:var(--palette-warm-active)]"
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { x: [0, 6, 0], opacity: [0.55, 1, 0.55] }
                    }
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
                    }
                  >
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </motion.span>
                </div>

          <a
            href="/auth"
            onClick={(e) => {
              e.preventDefault();
              prefetchRoutes(['auth']);
              navigate('/auth');
            }}
            className="mt-4 text-token-meta text-[color:color-mix(in_srgb,var(--palette-warm-bg)_58%,transparent)] underline-offset-4 transition-colors motion-duration-normal motion-ease-out hover:text-[color:var(--palette-warm-bg)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--palette-warm-active)]/50"
          >
            已有账号？登录
          </a>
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
