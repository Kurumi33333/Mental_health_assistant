import { Toaster } from 'sonner';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { useTheme } from './contexts/ThemeContext';
import PageTransition from './components/layout/PageTransition';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthPage } from './pages/auth';
import { ChatPage } from './pages/chat';
import { AssessmentListPage, AssessmentTestPage, AssessmentResultPage } from './pages/assessment';
import { AnalyticsPage, ProfilePage } from './pages/profile';
import { LoadingState } from './components/common';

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
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <ToastProvider>
            <ThemedToaster />
            <div className="h-full w-full">
              <PageTransition>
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
                    path="/assessment/:templateId"
                    element={
                      <ProtectedRoute>
                        <AssessmentTestPage />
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
              </PageTransition>
            </div>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
