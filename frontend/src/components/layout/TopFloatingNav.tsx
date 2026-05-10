import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ClipboardList,
  GraduationCap,
  HeartPulse,
  MessageSquare,
  Palette,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface NavItem {
  path: string;
  label: string;
  icon: typeof MessageSquare;
}

const ACTIVE_TAB_LAYOUT_ID = 'top-floating-nav-active-tab';

export default function TopFloatingNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);

  const navItems = useMemo<NavItem[]>(() => ([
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
    { path: '/profile', icon: User, label: '个人中心' },
  ]), [user?.role]);

  const isActivePath = (path: string): boolean => {
    if (location.pathname === path) return true;
    if (path === '/chat') return false;
    return location.pathname.startsWith(`${path}/`);
  };

  return (
    <div className="pointer-events-none fixed left-1/2 top-4 z-40 w-full max-w-[calc(100vw-var(--space-8))] -translate-x-1/2 px-4">
      <nav
        aria-label="主导航"
        className="pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-[calc(var(--radius-pill)+var(--space-1))] border border-border/60 bg-[color:var(--palette-warm-surface)]/92 p-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.18)] backdrop-blur-xl"
      >
        {navItems.map((item) => {
          const isActive = isActivePath(item.path);
          const isHovered = hoveredPath === item.path;

          return (
            <motion.button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              onMouseEnter={() => setHoveredPath(item.path)}
              onMouseLeave={() => setHoveredPath((current) => (current === item.path ? null : current))}
              onFocus={() => setHoveredPath(item.path)}
              onBlur={() => setHoveredPath((current) => (current === item.path ? null : current))}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex shrink-0 items-center gap-2 rounded-[var(--radius-pill)] px-3.5 py-2 text-token-body-sm font-medium transition-[color,transform] motion-duration-normal motion-ease-out',
                isActive ? 'text-[color:var(--text-primary)]' : 'text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]',
              )}
              initial={false}
            >
                {isActive ? (
                  <motion.span
                    layoutId={ACTIVE_TAB_LAYOUT_ID}
                    className="absolute inset-0 rounded-[var(--radius-pill)] border border-border/80 bg-[color:var(--palette-warm-surface)] shadow-[0_10px_24px_rgba(0,0,0,0.10)]"
                    transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.7 }}
                  />
                ) : null}

              <AnimatePresence>
                {!isActive && isHovered ? (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 rounded-[var(--radius-pill)] bg-[color:var(--palette-warm-surface)]/72"
                  />
                ) : null}
              </AnimatePresence>

              <item.icon className="relative z-[1] h-4 w-4" />
              <span className="relative z-[1] whitespace-nowrap">{item.label}</span>
            </motion.button>
          );
        })}
      </nav>
    </div>
  );
}
