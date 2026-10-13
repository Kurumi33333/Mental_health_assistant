/**
 * 路由 chunk 预热 + 惰性组件（避免 Suspense 兜底闪现）。
 *
 * ─── 故障背景（真实，2026-10-11）───────────────────────────────────────────
 * 从落地页点「登录」进入 `/auth` 时，页面会「闪一下」。
 * 实测（Playwright，每 5ms 采样）：
 *   t=44ms   路由已切到 /auth，落地页还在交叉淡出
 *   t=74ms   **整屏 Suspense 兜底 `RouteLoading` 出现**（`min-h-dvh`，高 900px，
 *            内容为居中转圈 +「正在加载…」）
 *   t≈366ms  真正的登录页才渲染
 *   ⇒ 约 290ms 用户看到的是空白加载态，顶部区域因此发生三次跳变。
 *
 * ─── 为什么「只预热网络」不够 ──────────────────────────────────────────────
 * 最初用 `import()` 预热，实测**无效**。原因：`React.lazy` 仍然在**首次渲染
 * 该组件时**挂起——它要执行模块、求值组件树，这与「chunk 是否已在 HTTP 缓存」
 * 是两件事。chunk 早已到本地（实测请求在页面加载 +258ms 就发出了），
 * 但 React 依然抛 Promise 让 Suspense 接管。
 *
 * ─── 解法 ─────────────────────────────────────────────────────────────────
 * 把「模块 Promise」与「已求值模块」都缓存起来，并让惰性组件先读缓存：
 *   · 模块已求值 → 同步返回组件，不挂起（Suspense 兜底不出现）；
 *   · 未求值     → 复用 React.lazy 的挂起行为，由 Suspense 接管，不会白屏。
 *
 * 这样只要预热有足够时间完成（用户从落地页到点击通常有数秒），
 * 跳转时即为同步渲染。直接刷新 /auth 等未预热路径，行为与原先完全一致。
 *
 * ⚠️ 新增需预热的页面：在 LOADERS 里加一条即可，预热与懒加载自动共享缓存。
 */

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

type RouteModule = { default: ComponentType };

const LOADERS = {
  landing: () => import('@/pages/landing/LandingPage'),
  auth: () => import('@/pages/auth/AuthPage'),
  chat: () => import('@/pages/chat/ChatPage'),
  assessment: () => import('@/pages/assessment/AssessmentListPage'),
} as const satisfies Record<string, () => Promise<RouteModule>>;

export type PrefetchKey = keyof typeof LOADERS;

/** 模块 Promise 缓存：预热与懒加载共用，保证同一模块只发一次请求。 */
const moduleCache = new Map<PrefetchKey, Promise<RouteModule>>();

/** 已成功求值的模块：命中它就能同步拿到组件，不触发 Suspense。 */
const resolvedCache = new Map<PrefetchKey, RouteModule>();

function loadRoute(key: PrefetchKey): Promise<RouteModule> {
  const cached = moduleCache.get(key);
  if (cached) return cached;

  const p = LOADERS[key]()
    .then((mod) => {
      resolvedCache.set(key, mod);
      return mod;
    })
    .catch((err) => {
      // 失败时清掉缓存，允许下次重试（否则会永久卡在 rejected Promise）。
      moduleCache.delete(key);
      throw err;
    });

  moduleCache.set(key, p);
  return p;
}

/** 预热一组路由 chunk。失败静默忽略——预热只是优化，绝不影响功能。 */
export function prefetchRoutes(keys: PrefetchKey[]): void {
  for (const key of keys) void loadRoute(key).catch(() => {});
}

/**
 * 在浏览器空闲时预热。
 * 用于「无明确用户意图、但页面随时可能被访问」的场景（如落地页首屏渲染后）。
 */
export function prefetchRoutesOnIdle(keys: PrefetchKey[]): void {
  const run = () => prefetchRoutes(keys);

  // 优先用 requestIdleCallback；Safari 等不支持时退回 setTimeout。
  const ric = (
    globalThis as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }
  ).requestIdleCallback;

  if (typeof ric === 'function') {
    ric(run, { timeout: 2000 });
  } else {
    window.setTimeout(run, 1200);
  }
}

/**
 * 惰性路由组件（React.lazy 的缓存增强版）。
 *
 * 关键差异：若模块已被预热并求值，把它包成 `Promise.resolve` 交给 React.lazy，
 * React 在首次渲染时可**同步**取到 resolved 的 thenable 并直接渲染组件，
 * 不会抛 Promise、不会让 Suspense 显示兜底。
 */
export function lazyRoute(key: PrefetchKey): LazyExoticComponent<ComponentType> {
  const resolved = resolvedCache.get(key);
  const payload = resolved ? Promise.resolve(resolved) : loadRoute(key);
  return lazy(() => payload);
}
