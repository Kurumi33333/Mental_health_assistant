import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { api } from '@/services/api';
// 演示用户是同步消费的（useState 初始化 + logout 回退），无法改成动态 import；
// 而 DEMO_MODE 是构建期常量，正常构建里这些引用会被摇掉，不会把演示数据带进产物。
import { DEMO_USER } from '@/services/demo-api';
import type { User } from '@/types/auth';

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

const AUTH_DEBUG = import.meta.env.DEV;

let bootstrapUserRequest: Promise<User | null> | null = null;

function getBootstrapUser(): Promise<User | null> {
  if (!bootstrapUserRequest) {
    if (AUTH_DEBUG) {
      console.debug('[Auth] bootstrap start');
    }
    bootstrapUserRequest = api
      .getCurrentUser()
      .then((currentUser) => {
        if (AUTH_DEBUG) {
          console.debug('[Auth] bootstrap success', {
            userId: currentUser.id,
            role: currentUser.role,
          });
        }
        return currentUser;
      })
      .catch((error) => {
        if (AUTH_DEBUG) {
          console.debug('[Auth] bootstrap failed', {
            error: error instanceof Error ? error.message : String(error),
          });
        }
        return null;
      })
      .finally(() => {
        if (AUTH_DEBUG) {
          console.debug('[Auth] bootstrap finalize');
        }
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
  const [user, setUser] = useState<User | null>(() => (DEMO_MODE ? DEMO_USER : null));
  const [isLoading, setIsLoading] = useState(
    () => (DEMO_MODE ? false : (typeof window !== 'undefined' ? Boolean(localStorage.getItem('token')) : false))
  );

  useEffect(() => {
    if (!AUTH_DEBUG) return;
    console.debug('[Auth] state', {
      hasUser: Boolean(user),
      isLoading,
      isAuthenticated: Boolean(user),
    });
  }, [isLoading, user]);

  useEffect(() => {
    if (DEMO_MODE) return;

    let isMounted = true;
    const token = localStorage.getItem('token');
    if (AUTH_DEBUG) {
      console.debug('[Auth] effect init', {
        hasToken: Boolean(token),
      });
    }
    if (token) {
      getBootstrapUser()
        .then((currentUser) => {
          if (!isMounted) return;

          if (currentUser) {
            setUser(currentUser);
            return;
          }

          if (AUTH_DEBUG) {
            console.debug('[Auth] clearing token after bootstrap miss');
          }
          localStorage.removeItem('token');
        })
        .finally(() => {
          if (isMounted) {
            if (AUTH_DEBUG) {
              console.debug('[Auth] set loading false');
            }
            setIsLoading(false);
          }
        });
    }

    // 监听 API 层派发的 401 事件，token 过期时自动清除会话并跳转登录
    const handleUnauthorized = () => {
      if (isMounted) {
        if (AUTH_DEBUG) {
          console.debug('[Auth] unauthorized event received');
        }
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
    setUser(DEMO_MODE ? DEMO_USER : null);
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
