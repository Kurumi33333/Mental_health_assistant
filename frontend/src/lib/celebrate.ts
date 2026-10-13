import confetti from 'canvas-confetti';

/**
 * 庆祝彩带的暖色配色。
 *
 * 取自 tokens 的暖色家族（`accent.brand` / `warm.*` / 危机色系的中低档），
 * **不要改成高饱和冷色**——那会和「暖纸」基调冲突，属于引入第二套配色语言。
 */
const CELEBRATION_COLORS = [
  '#EDE1D3', // accent.brand
  '#F5EADC', // warm.msg-user
  '#D8C09A',
  '#C9A227',
  '#E8B4A0',
  '#B08D57',
];

/**
 * 一次「打卡成功」的彩带爆炸。
 *
 * - `canvas-confetti` 自带 `disableForReducedMotion`，会在 `prefers-reduced-motion: reduce`
 *   下直接 no-op，无需我们再判断一次（该库创建的 canvas 是 `pointer-events: none`，不会挡住点击）。
 * - 结构刻意是「中心一簇 + 两侧补两簇」，而不是单发冲天柱——后者更像游戏化奖励，
 *   与本项目的克制气质不符。
 * - 定时器不清理是安全的：它只做一次 `setTimeout` 触发，且组件卸载后调用
 *   `confetti()` 只是往一个独立 canvas 上画一帧，不会触碰已卸载的 React 树。
 */
export function celebrateCheckin() {
  const shared: confetti.Options = {
    colors: CELEBRATION_COLORS,
    disableForReducedMotion: true,
    scalar: 0.85,
    ticks: 190,
  };

  confetti({
    ...shared,
    particleCount: 80,
    spread: 74,
    startVelocity: 32,
    gravity: 0.85,
    origin: { x: 0.5, y: 0.58 },
  });

  window.setTimeout(() => {
    confetti({
      ...shared,
      particleCount: 34,
      angle: 60,
      spread: 58,
      startVelocity: 26,
      gravity: 0.85,
      origin: { x: 0.16, y: 0.66 },
    });
    confetti({
      ...shared,
      particleCount: 34,
      angle: 120,
      spread: 58,
      startVelocity: 26,
      gravity: 0.85,
      origin: { x: 0.84, y: 0.66 },
    });
  }, 130);
}
