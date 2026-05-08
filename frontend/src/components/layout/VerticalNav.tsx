import { useNavigate, useLocation } from 'react-router-dom';
import { MessageSquare, ClipboardList, User, Home, BarChart3, ShieldCheck, GraduationCap, HeartPulse, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';

export default function VerticalNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  // ...existing code...

  // ...existing code...

  const navItems = [
    { path: '/chat', icon: MessageSquare, label: 'AI咨询' },
    { path: '/assessment', icon: ClipboardList, label: '心理自测' },
    { path: '/mood', icon: HeartPulse, label: '情绪打卡' },
    { path: '/analytics', icon: BarChart3, label: '数据分析' },
    { path: '/palette', icon: Palette, label: '调色板' },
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
    <div className="glass-surface glass-no-border glass-boundary-clip flex w-16 flex-col items-center gap-1 py-4" style={{ '--nav-hover': '#ede1d3' } as React.CSSProperties}>
      {/* Logo/Home */}
      <Button
        variant="ghost"
        size="icon"
          className="mb-2 hover:bg-[color:var(--nav-hover)]"
        onClick={() => navigate('/chat')}
        tooltip="首页"
        tooltipSide="right"
        tooltipSideOffset={10}
        tooltipDelayDuration={280}
        aria-label="首页"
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
          tooltip={item.label}
          tooltipSide="right"
          tooltipSideOffset={10}
          tooltipDelayDuration={280}
          aria-label={item.label}
          className="w-11 h-11 mb-1 hover:bg-[color:var(--nav-hover)]"
        >
          <item.icon className="w-5 h-5" />
        </Button>
      ))}

      <div className="flex-1" />

      <div className="w-8 border-t border-border/50 my-2" />
      {/* 个人中心按钮移动到底部 */}
      <Button
        variant={location.pathname === '/profile' ? 'default' : 'ghost'}
        size="icon"
        onClick={() => navigate('/profile')}
        tooltip="个人中心"
        tooltipSide="right"
        tooltipSideOffset={10}
        tooltipDelayDuration={280}
        aria-label="个人中心"
        className="w-11 h-11 mb-1 hover:bg-[color:var(--nav-hover)]"
      >
        <User className="w-5 h-5" />
      </Button>
    </div>
  );
}
