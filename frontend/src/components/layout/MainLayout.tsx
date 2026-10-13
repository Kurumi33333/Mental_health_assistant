import { useRef, useLayoutEffect, useEffect } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ChevronLeft } from 'lucide-react';

interface MainLayoutProps {
  children: ReactNode;
  showSidebar?: boolean;
  sidebar?: ReactNode;
  onToggleSidebar?: () => void;
}

const SIDEBAR_WIDTH = 'var(--chat-sidebar-width)';
const SIDEBAR_TOGGLE_OFFSET = 'var(--chat-sidebar-toggle-offset)';
const SIDEBAR_TOGGLE_TOP = 'var(--space-4)';
const SIDEBAR_TOGGLE_COLLAPSED_LEFT = 'var(--space-3)';

const parseCssTimeToMs = (value: string) => {
  const trimmed = value.trim();
  if (trimmed.endsWith('ms')) {
    return Number.parseFloat(trimmed);
  }
  if (trimmed.endsWith('s')) {
    return Number.parseFloat(trimmed) * 1000;
  }
  return 0;
};

const getLongestTransitionMs = (element: HTMLElement) => {
  const style = window.getComputedStyle(element);
  const durations = style.transitionDuration.split(',');
  const delays = style.transitionDelay.split(',');

  return durations.reduce((longest, duration, index) => {
    const pairedDelay = delays[index] ?? delays[delays.length - 1] ?? '0s';
    return Math.max(longest, parseCssTimeToMs(duration) + parseCssTimeToMs(pairedDelay));
  }, 0);
};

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
    const sidebarEl = sidebarRef.current;
    if (!mainContent || !sidebarEl) return;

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

    const stopMaintaining = () => {
      cancelAnimationFrame(animationId);
      restoreScroll();
      sidebarEl.removeEventListener('transitionend', handleTransitionEnd);
    };

    const handleTransitionEnd = (event: TransitionEvent) => {
      if (event.target === sidebarEl && event.propertyName === 'transform') {
        stopMaintaining();
      }
    };

    sidebarEl.addEventListener('transitionend', handleTransitionEnd);
    const timeoutId = window.setTimeout(stopMaintaining, getLongestTransitionMs(sidebarEl));

    return () => {
      cancelAnimationFrame(animationId);
      clearTimeout(timeoutId);
      sidebarEl.removeEventListener('transitionend', handleTransitionEnd);
    };
  }, [showSidebar]);

  // 视口高度用动态单位 dvh 而非 100vh：移动端 100vh 含浏览器地址栏高度，
  // 会把底部输入区顶到地址栏后面。
  // 这里外层是不滚动、裁切溢出的应用外壳，地址栏不会随滚动收起，
  // 所以用动态的 dvh 不会带来抖动。
  // ⚠️ 注意：Tailwind 按「纯文本」扫描源码（注释也算），所以这里刻意不写出
  // 旧类名的原文——否则它会被重新编译出那条没用的 CSS。
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-background">
      <div className="relative z-10 flex h-full">
        <div
          className="relative grid h-full min-w-0 flex-1 gap-0 overflow-hidden bg-transparent transition-[grid-template-columns] motion-duration-normal ease-out"
          style={{ gridTemplateColumns: showSidebar ? `${SIDEBAR_WIDTH} 1fr` : '0px 1fr' }}
        >
          {/* 侧边栏外壳：占据 grid track，提供背景与裁切边界，自身不参与动画 */}
          <div
            className="relative z-20 h-full overflow-hidden bg-[color:var(--sidebar-bg)]"
            aria-hidden={!showSidebar}
            inert={!showSidebar}
          >
            {/* 侧边栏内壳：固定宽度 + transform 平移，避免内部内容在收起过程中被回流挤压 */}
            <div
              ref={sidebarRef}
              className="h-full w-[var(--chat-sidebar-width)] transition-transform motion-duration-normal ease-out"
              style={{ transform: showSidebar ? 'translateX(0)' : 'translateX(-100%)' }}
            >
              {sidebar}
            </div>
          </div>

          {/* 侧边栏切换按钮 */}
          {onToggleSidebar && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className="z-20 h-7 w-7 rounded-full border border-border/50 bg-background/80 shadow-sm backdrop-blur-none transition-[left,background-color,border-color,box-shadow] motion-duration-normal ease-out hover:bg-accent/30 hover:border-border/70 hover:shadow-md"
            style={{
              position: 'absolute',
              top: SIDEBAR_TOGGLE_TOP,
              left: showSidebar ? `calc(${SIDEBAR_WIDTH} - ${SIDEBAR_TOGGLE_OFFSET})` : SIDEBAR_TOGGLE_COLLAPSED_LEFT,
            }}
            tooltip={showSidebar ? '收起侧栏' : '展开侧栏'}
            tooltipSide="bottom"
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
            'relative z-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden overflow-x-hidden'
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
