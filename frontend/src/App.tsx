import { lazy, Suspense } from 'react';
import { Toaster } from 'sonner';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import PageTransition from './components/layout/PageTransition';
import ErrorBoundary from './components/ErrorBoundary';
import { LoadingState } from './components/common';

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
const AuthPage = lazy(() => import('./pages/auth/AuthPage'));
const ChatPage = lazy(() => import('./pages/chat/ChatPage'));
const AssessmentListPage = lazy(() => import('./pages/assessment/AssessmentListPage'));
const AssessmentTestPage = lazy(() => import('./pages/assessment/AssessmentTestPage'));
const AssessmentResultPage = lazy(() => import('./pages/assessment/AssessmentResultPage'));
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage'));
const AnalyticsPage = lazy(() => import('./pages/analytics/AnalyticsPage'));

function LazyFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <LoadingState />
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingState />
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/auth" />;
}

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster position="top-center" richColors theme={theme} closeButton />;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
      <QueryClientProvider client={queryClient}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
            <ThemedToaster />
            <div className="h-full w-full">
              <PageTransition>
                <Suspense fallback={<LazyFallback />}>
                <Routes>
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
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/" element={<Navigate to="/chat" replace />} />
                  <Route path="*" element={<Navigate to="/chat" replace />} />
                </Routes>
                </Suspense>
              </PageTransition>
            </div>
        </AuthProvider>
      </BrowserRouter>
      </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
