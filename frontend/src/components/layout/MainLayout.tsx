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
         <AuroraBackground className="bg-[#f0f4f2] dark:bg-[#0c0e12]" showRadialGradient={true}>
            {/* AuroraBackground 需要 children 来正确渲染结构，但我们可以传空或者仅仅作为背景使用 */}
            <span /> 
         </AuroraBackground>
      </div>

      {/* 内容层 - 必须相对定位并高于背景 */}
      <div className="relative z-10 flex h-full">
        {/* 最左侧：竖向导航栏 */}
        <VerticalNav />

        <div className="relative flex h-full flex-1 overflow-hidden bg-transparent">
          {/* 侧边栏容器 */}
          <div
            ref={sidebarRef}
            className={cn(
              'absolute top-0 left-0 h-full w-[260px] bg-white/65 dark:bg-white/[0.05] backdrop-blur-2xl border-r border-black/[0.06] dark:border-white/[0.08] transition-transform duration-300 ease-in-out z-10',
              showSidebar ? 'translate-x-0' : '-translate-x-full'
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
            className="absolute z-20 w-7 h-7 rounded-full bg-white/80 dark:bg-[#0c0e12]/80 backdrop-blur-lg border border-black/[0.08] dark:border-white/[0.12] hover:bg-black/[0.06] dark:hover:bg-white/[0.06] transition-all duration-300 ease-in-out"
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
  </div>
  );
}
