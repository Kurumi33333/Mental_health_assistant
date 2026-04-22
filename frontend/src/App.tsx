import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import PageTransition from './components/layout/PageTransition';
import ErrorBoundary from './components/ErrorBoundary';
import { LoadingState } from './components/common';
import { AppToaster } from './components/common/AppToaster';
import { AppTooltipProvider } from './components/ui/tooltip';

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
const MoodPage = lazy(() => import('./pages/mood/MoodPage'));
const AnalyticsPage = lazy(() => import('./pages/analytics/AnalyticsPage'));
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));
const DesignSystemPreviewPage = lazy(() => import('./pages/admin/DesignSystemPreviewPage'));
const PalettePage = lazy(() => import('./pages/admin/PalettePage'));
const TeacherPage = lazy(() => import('./pages/teacher/TeacherPage'));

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

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppTooltipProvider>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AuthProvider>
              <AppToaster />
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
                      <Route path="/" element={<Navigate to="/chat" replace />} />
                      <Route path="*" element={<Navigate to="/chat" replace />} />
                    </Routes>
                  </Suspense>
                </PageTransition>
              </div>
            </AuthProvider>
          </BrowserRouter>
        </AppTooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
