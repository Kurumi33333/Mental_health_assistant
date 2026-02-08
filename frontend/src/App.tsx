import { Toaster } from 'sonner';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import PageTransition from './components/layout/PageTransition';
import ErrorBoundary from './components/ErrorBoundary';
import AuthPage from './pages/AuthPage';
import ChatPage from './pages/ChatPage';
import AssessmentListPage from './pages/AssessmentListPage';
import AssessmentTestPage from './pages/AssessmentTestPage';
import AssessmentResultPage from './pages/AssessmentResultPage';
import ProfilePage from './pages/ProfilePage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">加载�?..</div>
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/auth" />;
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <Toaster position="top-center" richColors theme="dark" closeButton />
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
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/" element={<Navigate to="/chat" />} />
              </Routes>
            </PageTransition>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
