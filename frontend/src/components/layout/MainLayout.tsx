import { useRef, useLayoutEffect, useEffect } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import VerticalNav from './VerticalNav';
import { Button } from '@/components/ui/button';
import { AuroraBackground } from '@/components/ui/aurora-background';
import { ChevronLeft } from 'lucide-react';

interface MainLayoutProps {
  children: ReactNode;
  showSidebar?: boolean;
  sidebar?: ReactNode;
  onToggleSidebar?: () => void;
}

const SIDEBAR_WIDTH = 'var(--chat-sidebar-width)';
const SIDEBAR_TOGGLE_OFFSET = 'var(--chat-sidebar-toggle-offset)';

export default function MainLayout({ children, showSidebar = false, sidebar, onToggleSidebar }: MainLayoutProps) {
  const sidebarRef = useRef<HTMLDivElement>(null);
  const mainContentRef = useRef<HTMLDivElement>(null);
  const prevShowSidebarRef = useRef(showSidebar);


  useLayoutEffect(() => {
    if (showSidebar) return;
    const sidebarEl = sidebarRef.current;
    const activeEl = document.activeElement as HTMLElement | null;
    if (!sidebarEl || !activeEl) return;

    if (sidebarEl.contains(activeEl)) {
      activeEl.blur?.();
      mainContentRef.current?.focus();
    }
  }, [showSidebar]);

  // 侧边栏切换时保持滚动位置
  useEffect(() => {
    if (prevShowSidebarRef.current === showSidebar) return;
    prevShowSidebarRef.current = showSidebar;

    const mainContent = mainContentRef.current;
    if (!mainContent) return;

    // 找到所有可滚动的子元素
    const scrollableElements = mainContent.querySelectorAll<HTMLElement>('[class*="overflow-y-auto"], [class*="overflow-auto"]');
    const scrollPositions = new Map<HTMLElement, number>();

    // 保存当前滚动位置
    scrollableElements.forEach((el) => {
      scrollPositions.set(el, el.scrollTop);
    });

    // 在过渡期间持续恢复滚动位置
    let animationId: number;
    const restoreScroll = () => {
      scrollPositions.forEach((scrollTop, el) => {
        if (el.scrollTop !== scrollTop) {
          el.scrollTop = scrollTop;
        }
      });
    };

    const maintainScroll = () => {
      restoreScroll();
      animationId = requestAnimationFrame(maintainScroll);
    };
    animationId = requestAnimationFrame(maintainScroll);

    // 过渡结束后清理（300ms + 20ms 缓冲）
    const timeoutId = setTimeout(() => {
      cancelAnimationFrame(animationId);
      restoreScroll();
    }, 320);

    return () => {
      cancelAnimationFrame(animationId);
      clearTimeout(timeoutId);
    };
  }, [showSidebar]);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-background">
      {/* 背景层 - 极光动画 */}
      <div className="absolute inset-0 z-0">
        <AuroraBackground className="bg-background" showRadialGradient={true}>
          <span />
        </AuroraBackground>
      </div>

      <div className="relative z-10 flex h-full">
        {/* 最左侧：竖向导航栏 */}
        <VerticalNav />

        <div className="relative glass-boundary-clip flex h-full min-w-0 flex-1 gap-0 overflow-hidden bg-transparent pl-0">
          {/* 侧边栏：与主内容同属 flex 行，避免 absolute + margin 与父级 padding 盒基准不一致产生缝隙 */}
          <div
            ref={sidebarRef}
            className={cn(
              'relative z-20 h-full shrink-0 overflow-hidden glass-boundary-clip bg-[color:var(--sidebar-bg)] transition-[width] motion-duration-normal ease-out',
              showSidebar ? 'w-[var(--chat-sidebar-width)]' : 'w-0 min-w-0'
            )}
            aria-hidden={!showSidebar}
            inert={!showSidebar}
          >
            {sidebar}
          </div>

          {/* 侧边栏切换按钮 */}
          {onToggleSidebar && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className="glass-boundary-safe z-20 h-7 w-7 rounded-full transition-[left,background-color,border-color] motion-duration-normal ease-out hover:bg-[var(--glass-bg-hover)]"
            style={{
              position: 'absolute',
              top: '16px',
              left: showSidebar ? `calc(${SIDEBAR_WIDTH} - ${SIDEBAR_TOGGLE_OFFSET})` : '12px',
            }}
            tooltip={showSidebar ? '收起侧栏' : '展开侧栏'}
            tooltipSide="right"
            tooltipSideOffset={8}
            tooltipDelayDuration={280}
            aria-label={showSidebar ? '收起侧栏' : '展开侧栏'}
          >
            <ChevronLeft 
              className={cn(
                "w-4 h-4 transition-transform motion-duration-normal",
                !showSidebar && "rotate-180"
              )} 
            />
          </Button>
        )}

        {/* 主内容区 */}
        <div
          ref={mainContentRef}
          className={cn(
            'relative z-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden overflow-x-hidden',
            'fade-in-page' // 新增淡入动画类
          )}
          tabIndex={-1}
        >
          {children}
        </div>
      </div>
    </div>
  </div>
  );
}

