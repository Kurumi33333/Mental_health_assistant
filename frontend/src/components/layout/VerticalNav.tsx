import { useNavigate, useLocation } from 'react-router-dom';
import { MessageSquare, ClipboardList, User, Home, Sun, Moon, BarChart3, ShieldCheck, GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';

export default function VerticalNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  // ...existing code...

  // ...existing code...

  const navItems = [
    { path: '/chat', icon: MessageSquare, label: 'AI咨询' },
    { path: '/assessment', icon: ClipboardList, label: '心理自测' },
    { path: '/analytics', icon: BarChart3, label: '数据分析' },
    ...(user?.role === 'teacher' || user?.role === 'admin'
      ? [{ path: '/teacher', icon: GraduationCap, label: '教师看板' }]
      : []),
    ...(user?.role === 'admin'
      ? [{ path: '/admin', icon: ShieldCheck, label: '管理员' }]
      : []),
    // 个人中心按钮将被移动到底部
  ];

  const isActivePath = (path: string): boolean => {
    if (location.pathname === path) return true;
    if (path === '/chat') return false;
    return location.pathname.startsWith(`${path}/`);
  };

  return (
    <div className="glass-surface flex w-16 flex-col items-center gap-1 border-r border-border/65 py-4">
      {/* Logo/Home */}
      <Button
        variant="ghost"
        size="icon"
        className="mb-2 hover:bg-accent"
        onClick={() => navigate('/chat')}
        title="首页"
      >
        <Home className="w-5 h-5" />
      </Button>

      <div className="w-8 border-t border-border/50 my-2" />

      {/* 导航按钮 */}
      {navItems.map((item) => (
        <Button
          key={item.path}
          variant={isActivePath(item.path) ? 'default' : 'ghost'}
          size="icon"
          onClick={() => navigate(item.path)}
          title={item.label}
          className="w-11 h-11 mb-1"
        >
          <item.icon className="w-5 h-5" />
        </Button>
      ))}

      <div className="flex-1" />

      {/* 主题切换按钮 */}
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        title={theme === 'light' ? '切换深色模式' : '切换浅色模式'}
        className="w-11 h-11 mb-1"
      >
        {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
      </Button>

      <div className="w-8 border-t border-border/50 my-2" />
      {/* 个人中心按钮移动到底部 */}
      <Button
        variant={location.pathname === '/profile' ? 'default' : 'ghost'}
        size="icon"
        onClick={() => navigate('/profile')}
        title="个人中心"
        className="w-11 h-11 mb-1"
      >
        <User className="w-5 h-5" />
      </Button>
    </div>
  );
}
