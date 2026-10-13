import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import PageTransition from './components/layout/PageTransition';
import ErrorBoundary from './components/ErrorBoundary';
import { LoadingState } from './components/common';
import { AppToaster } from './components/common/AppToaster';
import { AppTooltipProvider } from './components/ui/tooltip';
import TopFloatingNav from './components/layout/TopFloatingNav';
import { FRAMER_MOTION } from './lib/motion-config';
import { useMotionPreferences } from './hooks/useMotionPreferences';
import { prefetchRoutesOnIdle, lazyRoute } from './lib/prefetch-routes';

// TanStack Query 全局配置
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,       // 30 秒内视为新鲜，不自动重新请求
      retry: 1,                // 失败重试 1 次
      refetchOnWindowFocus: false,
    },
  },
});

// ─── 路由级懒加载：每个页面独立 chunk，首屏只加载当前路由 ──────────────
// auth / landing 走 lazyRoute：预热命中时同步渲染，避免 Suspense 兜底整屏闪现
// （详见 lib/prefetch-routes.ts 的故障背景）。其余页面保持 React.lazy。
const AuthPage = lazyRoute('auth');
const LandingPage = lazyRoute('landing');
const ChatPage = lazy(() => import('./pages/chat/ChatPage'));
const AssessmentListPage = lazy(() => import('./pages/assessment/AssessmentListPage'));
const AssessmentTestPage = lazy(() => import('./pages/assessment/AssessmentTestPage'));
const AssessmentResultPage = lazy(() => import('./pages/assessment/AssessmentResultPage'));
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage'));
const MoodPage = lazy(() => import('./pages/mood/MoodPage'));
const AnalyticsPage = lazy(() => import('./pages/analytics/AnalyticsPage'));
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));
const DesignSystemPreviewPage = lazy(() => import('./pages/admin/DesignSystemPreviewPage'));
const PalettePage = lazy(() => import('./pages/admin/PalettePage'));
const TeacherPage = lazy(() => import('./pages/teacher/TeacherPage'));

const ROUTE_DEBUG = import.meta.env.DEV;

/**
 * 路由级加载：页面 chunk 还没到、或鉴权状态还没确定 —— 此时连页面壳都还没有，
 * 所以用 fill="viewport" 撑满视口。
 * 这是全站唯一的一处「整页加载」写法，`LazyFallback` 与 `ProtectedRoute` 共用。
 */
function RouteLoading() {
  return <LoadingState fill="viewport" />;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!ROUTE_DEBUG) return;
    console.debug('[ProtectedRoute]', {
      pathname: location.pathname,
      isLoading,
      isAuthenticated,
    });
  }, [isAuthenticated, isLoading, location.pathname]);

  if (isLoading) {
    return <RouteLoading />;
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/auth" />;
}

function RoleRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles: Array<'student' | 'teacher' | 'admin'>;
}) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/auth" />;
  }
  return roles.includes(user.role) ? <>{children}</> : <Navigate to="/chat" replace />;
}

function AppRoutes() {
  const location = useLocation();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { prefersReducedMotion, reducedDuration, reducedEase } = useMotionPreferences();

  // 落地页自带顶部栏（Hero 内的 header），不再叠加全局悬浮顶栏；登录页同理。
  const isTopNavRoute = location.pathname !== '/auth' && location.pathname !== '/landing';

  /*
   * 顶栏显示条件（修复「进登录页时顶栏闪一下」）。
   *
   * 触发场景：未登录访问 /chat 等受保护路由 → ProtectedRoute 重定向到 /auth。
   * 此时**不该**出现顶栏：顶栏全部链接都是受保护路由，未登录时点了也只会再被
   * 弹回 /auth，属于无意义 UI。
   *
   * 修法：顶栏只在「已登录 且 非落地/登录页 且 鉴权已确定」时渲染。
   *   `!isAuthLoading` 是关键——首帧鉴权结果还没落定时不能抢跑，
   *   否则会先按 pathname 渲染出来、几十毫秒后才被卸载，形成一次可见的闪现。
   *   另用 AnimatePresence 淡出：即便条件后置变化，也是平滑退场而非硬切。
   *
   * ⚠️ 注意：本条件**不解决**「从落地页点登录进 /auth」的闪烁——那是另一个
   *    成因（AuthPage 懒加载 chunk 未就绪 → Suspense 兜底整屏空白 316ms），
   *    由 lib/prefetch-routes.ts 的预热解决。详见该文件注释。
   */
  const showTopNav = isAuthenticated && isTopNavRoute && !isAuthLoading;

  // 鉴权结果落定后，按「用户此刻最可能去哪」预热路由 chunk。
  // 目的：把 React.lazy 的下载等待移到点击之前，消除进入页面时的空白兜底。
  useEffect(() => {
    if (isAuthLoading) return;
    if (isAuthenticated) {
      // 已登录：主应用壳顶栏的四个 Tab 最常被点。
      prefetchRoutesOnIdle(['chat', 'assessment']);
    } else {
      // 未登录：会停留在落地页或走登录流程，两者都预热。
      prefetchRoutesOnIdle(['landing', 'auth']);
    }
  }, [isAuthenticated, isAuthLoading]);

  return (
    <div className="h-full w-full">
      <AnimatePresence>
        {showTopNav ? (
          <motion.div
            key="top-floating-nav"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? reducedDuration : FRAMER_MOTION.route.shell.transition.duration,
              ease: prefersReducedMotion ? reducedEase : FRAMER_MOTION.route.shell.transition.ease,
            }}
          >
            <TopFloatingNav />
          </motion.div>
        ) : null}
      </AnimatePresence>
      <PageTransition routeKey={location.pathname}>
        <Suspense fallback={<RouteLoading />}>
          <Routes location={location}>
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="/chat"
              element={
                <ProtectedRoute>
                  <ChatPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/assessment"
              element={
                <ProtectedRoute>
                  <AssessmentListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/assessment/result/:resultId"
              element={
                <ProtectedRoute>
                  <AssessmentResultPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/assessment/:templateId"
              element={
                <ProtectedRoute>
                  <AssessmentTestPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <AnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mood"
              element={
                <ProtectedRoute>
                  <MoodPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher"
              element={
                <ProtectedRoute>
                  <RoleRoute roles={['teacher', 'admin']}>
                    <TeacherPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/palette"
              element={
                <ProtectedRoute>
                  <PalettePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <RoleRoute roles={['admin']}>
                    <AdminPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/design-system"
              element={
                <ProtectedRoute>
                  <RoleRoute roles={['admin']}>
                    <DesignSystemPreviewPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route path="/" element={<Navigate to="/landing" replace />} />
            <Route path="*" element={<Navigate to="/landing" replace />} />
          </Routes>
        </Suspense>
      </PageTransition>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppTooltipProvider>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AuthProvider>
              <AppToaster />
              <AppRoutes />
            </AuthProvider>
          </BrowserRouter>
        </AppTooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
