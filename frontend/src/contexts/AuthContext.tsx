import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { api } from '@/services/api';
import type { User } from '@/services/api';

let bootstrapUserRequest: Promise<User | null> | null = null;

function getBootstrapUser(): Promise<User | null> {
  if (!bootstrapUserRequest) {
    bootstrapUserRequest = api
      .getCurrentUser()
      .then((currentUser) => currentUser)
      .catch(() => null)
      .finally(() => {
        bootstrapUserRequest = null;
      });
  }

  return bootstrapUserRequest;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(
    () => (typeof window !== 'undefined' ? Boolean(localStorage.getItem('token')) : false)
  );

  useEffect(() => {
    let isMounted = true;
    const token = localStorage.getItem('token');
    if (token) {
      getBootstrapUser()
        .then((currentUser) => {
          if (!isMounted) return;

          if (currentUser) {
            setUser(currentUser);
            return;
          }

          localStorage.removeItem('token');
        })
        .finally(() => {
          if (isMounted) {
            setIsLoading(false);
          }
        });
    }

    // 监听 API 层派发的 401 事件，token 过期时自动清除会话并跳转登录
    const handleUnauthorized = () => {
      if (isMounted) {
        localStorage.removeItem('token');
        setUser(null);
      }
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);

    return () => {
      isMounted = false;
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = async (email: string, password: string) => {
    const response = await api.login({ email, password });
    localStorage.setItem('token', response.access_token);
    const user = await api.getCurrentUser();
    setUser(user);
  };

  const register = async (email: string, password: string, name: string) => {
    await api.register({ email, password, name });
    // 注册后自动登录
    await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
