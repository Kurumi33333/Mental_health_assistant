import { SplashCursor } from '@/components/ui/splash-cursor';
import { LandingHero } from '@/components/landing/LandingHero';
import { LandingProcess } from '@/components/landing/LandingProcess';
import { LandingFeatures } from '@/components/landing/LandingFeatures';
import { LandingImmersive } from '@/components/landing/LandingImmersive';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { LandingStatement } from '@/components/landing/LandingStatement';
import { LandingLab } from '@/components/landing/LandingLab';
import { LandingVoices } from '@/components/landing/LandingVoices';
import { LandingSoundToggle } from '@/components/landing/LandingSoundToggle';
import { landingAudio } from '@/lib/landing-audio';
import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { LandingEntryGate } from '@/components/landing/LandingEntryGate';
import { useSmoothScroll } from '@/lib/landing-scroll';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * 落地页（对外介绍页）。
 *
 * 定位：产品对外门户，与登录/主应用壳分离，**不走鉴权**。
 *
 * ── 结构（改前必读）────────────────────────────────────────────────────────
 * 八段互为**兄弟**，不嵌套：
 *   Hero → Statement（宣言）→ Process（钉住）→ Lab（互动）→ Features（钉住）→ Voices（心声墙）
 *   均为暖纸；→ Immersive（深墨）→ Footer（深墨）
 * 整页只有「暖纸 → 深墨」**一次**主题切换，深色段是刻意的收尾高潮。
 *
 * ⚠️ `LandingHero` 根节点带 `overflow-hidden`（用于裁掉两处装饰光晕），而
 * `overflow: hidden` 的祖先会让子元素的 `position: sticky` / GSAP 的 `pin`
 * 静默失效 —— `LandingProcess` 的整屏钉住依赖 pin，所以必须挂在 Hero 外面。
 *
 * ⚠️ `SplashCursor` 是**页面级**的 fixed 浮层，层级刻意压到 `z-index: 0`
 * （2026-10-13 由 1 下调）—— **浮在「画布」之上、所有内容之下**。
 * 它与各 `position: relative` 的 section 同层，靠**文档顺序**排在它们之前，
 * 于是被 section 的内容自然遮住，只在段落空白处显影（`multiply` 只加深背景，
 * 不再把卡片和正文一起染色）。配套的两个前提，改结构时必须一起维护：
 *   ① 各**浅色** section（Hero / Process / Features）**不铺不透明背景** ——
 *      body 的底色本就是 `--surface-bg`，section 再铺一层既冗余、又会把墨迹整段挡住；
 *   ② **深色** section（Immersive / Footer）自带 `z-10`，确保墨迹不会渗进深色区。
 *
 * ⚠️ **滚动层（Lenis + ScrollTrigger）也挂在这里**，随本页卸载一起销毁。
 * 它属于「非必要动效」，reduced-motion 下完全不启用。
 */

/**
 * 流体光标色板。
 *
 * ── 2026-10-13 改版：从「跨色相水彩」收敛成「近似绿」────────────────────────
 * 旧板是**陶土 → 琥珀 → 暖玫 → 紫藤 → 雾蓝 → 青瓷**六色，色相跨度 12°→321°。
 * 问题是它在**一直变色**：指针划过去像打翻了一盒水彩，与产品「安静的角落」的调性
 * 不符，也抢了正文的注意力。
 *
 * 现板是**同一色相族的五个绿**（H 137°–148°，即「近似色」），只有明度在走：
 *   深松 → 中绿 → 灰调 → 浅苔 → 艳绿。
 * 其中**只有最后一个 `#2BC94F` 是「艳」的** —— 它正是项目 2026-10-12 新增的
 * `--accent-positive`（首屏标题色块用的那个亮正绿），全板唯一的「亮」，
 * 混进来才有「一点点艳绿」而不是一片死绿。
 *
 * ⚠️ **饱和度是硬指标，不是审美偏好。** `multiply` 的可见强度正比于染料的
 * **色度**（推导见 `splash-cursor.tsx` 的 display shader 注释）：染料越接近中性灰，
 * 纸面就越只是被「洗淡」而不是被染色 —— 那正是「流体发白」的观感。
 * 好消息是**同色相插值天生安全**：RGB 线性插值在两个相近绿之间走，分量比例基本不变，
 * 不会像「暖玫 → 紫藤」那样在中点掉进灰。实测平均饱和度 **0.497**、
 * 最差插值段 **0.358**（旧板 0.481 / 0.336，校验脚本
 * `.verify-landing/palette-check.cjs`）。
 *
 * ⚠️ 顺序即**色相坡**（`generateColor` 只在相邻两项之间插值，且不做首尾环绕）：
 *    深松 148° → 中绿 148° → 灰调 145° → 浅苔 141° → 艳绿 137°
 * 首尾（深松 ↔ 艳绿）永远不会被插值，所以把明度差最大的这一对放在两端是安全的。
 */
const CURSOR_PALETTE = [
  '#1F7A4D', // 深松绿 148°  L 0.30
  '#3E9A6B', // 中绿   148°  L 0.42
  '#63B98A', // 灰调绿 145°  L 0.56
  '#8FD3A8', // 浅苔绿 141°  L 0.69
  '#2BC94F', // 艳绿   137°  L 0.48 —— 即 `--accent-positive`，全板唯一的「亮」
];

export default function LandingPage() {
  const { prefersReducedMotion } = useMotionPreferences();

  // 入场门：先选声音，再进页面（Hero 在门关闭后才挂载，保证首屏入场动画被看见）
  const [entered, setEntered] = useState(false);

  // 平滑滚动只在这一页开；reduced-motion 下连 Lenis 都不创建。
  useSmoothScroll(!prefersReducedMotion);

  // 落地页隐藏原生滚动条：用户反馈末段右侧滚动条沟像「白边」。
  // 只在落地页生效，离开页面即恢复，避免影响 /chat 等需要滚动条的页面。
  useEffect(() => {
    if (entered) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = prev;
    };
  }, [entered]);

  useEffect(() => {
    document.documentElement.classList.add('landing-no-scrollbar');
    return () => document.documentElement.classList.remove('landing-no-scrollbar');
  }, []);

  // ── 全页音效的「通用层」──────────────────────────────────────────────
  // 事件委托：任何 <a> / <button> 悬停 = 短促 tick，点击 = click；
  // 带 `data-sound="off"` 的元素（自带专属音效的控件）跳过，避免两层声音叠在一起。
  // 章节进入：带 `data-landing-section` 的段落进入视口过半时给一次转场音（深色段给低鸣）。
  useEffect(() => {
    const target = (e: Event) => (e.target as HTMLElement | null)?.closest<HTMLElement>('a, button');
    const skip = (el: HTMLElement | null | undefined) => !el || el.closest('[data-sound="off"]');
    const over = (e: PointerEvent) => {
      const el = target(e);
      if (skip(el) || e.pointerType === 'touch') return;
      landingAudio.tick(Math.floor(Math.random() * 5));
    };
    const click = (e: MouseEvent) => {
      const el = target(e);
      if (!skip(el)) landingAudio.click();
    };
    document.addEventListener('pointerover', over);
    document.addEventListener('click', click);

    const sections = document.querySelectorAll<HTMLElement>('[data-landing-section]');
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) landingAudio.section((entry.target as HTMLElement).dataset.landingSection === 'dark' ? 'dark' : 'light');
        }),
      { threshold: 0.45 },
    );
    sections.forEach((el) => io.observe(el));
    return () => {
      document.removeEventListener('pointerover', over);
      document.removeEventListener('click', click);
      io.disconnect();
    };
  }, []);

  return (
    <>
      <AnimatePresence>{entered ? null : <LandingEntryGate key="gate" onEnter={() => setEntered(true)} />}</AnimatePresence>
      <LandingSoundToggle />
      {/*
        `colorBoost` 0.85 → 0.65：染料叠加会累积，单次笔触越浓，核心越容易过曝。
        过曝本身已由 `splash-cursor.tsx` 的归一化修正兜住（不再变纯白），
        但压低一点能让整体更「柔和」，也避免笔迹压过正文。
        色板换成同色相绿之后整体更沉，`colorBoost` 保持 0.65 即可 —— 不必为了「看得见」
        再往上推，推高了浅苔绿那一段会先糊掉。
      */}
      <SplashCursor palette={CURSOR_PALETTE} intensity={0.85} colorBoost={0.65} opacity={0.85} />
      {entered ? <LandingHero /> : <div className="min-h-dvh" aria-hidden />}
      <LandingStatement />
      <LandingProcess />
      <LandingLab />
      <LandingFeatures />
      <LandingVoices />
      <LandingImmersive />
      <LandingFooter />
    </>
  );
}
