import { useRef, useLayoutEffect, useEffect } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import VerticalNav from './VerticalNav';
import { Button } from '@/components/ui/button';
import { ChevronLeft } from 'lucide-react';

interface MainLayoutProps {
  children: ReactNode;
  showSidebar?: boolean;
  sidebar?: ReactNode;
  onToggleSidebar?: () => void;
}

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
    <div className="flex h-screen bg-background overflow-hidden">
      {/* 最左侧：竖向导航栏 */}
      <VerticalNav />

      <div className="relative flex h-full flex-1 overflow-hidden bg-background">
        {/* 侧边栏容器 */}
        <div
          ref={sidebarRef}
          className={cn(
            'absolute top-0 left-0 h-full w-[260px] bg-[#171717] border-r border-white/5 transition-transform duration-300 ease-in-out z-10',
            showSidebar ? 'translate-x-0' : '-translate-x-full'
          )}
          aria-hidden={!showSidebar}
          inert={!showSidebar}
        >
          {sidebar}
        </div>

        {/* 侧边栏切换按钮 - 跟随侧边栏平移，与logo垂直对齐 */}
        {onToggleSidebar && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className="absolute z-20 w-7 h-7 rounded-full bg-[#171717] border border-white/10 hover:bg-white/10 transition-all duration-300 ease-in-out"
            style={{ top: '16px', left: showSidebar ? '220px' : '12px' }}
            title={showSidebar ? '收起侧栏' : '展开侧栏'}
          >
            <ChevronLeft 
              className={cn(
                "w-4 h-4 transition-transform duration-300",
                !showSidebar && "rotate-180"
              )} 
            />
          </Button>
        )}

        {/* 主内容区 */}
        <div
          ref={mainContentRef}
          className={cn(
            'flex-1 flex flex-col overflow-hidden min-w-0 transition-[margin-left] duration-300 ease-in-out',
            'fade-in-page' // 新增淡入动画类
          )}
          style={{ marginLeft: showSidebar ? '260px' : '0px' }}
          tabIndex={-1}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
