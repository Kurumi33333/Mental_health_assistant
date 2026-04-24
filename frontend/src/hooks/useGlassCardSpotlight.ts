import { type PointerEvent, useCallback } from 'react';

interface UseGlassCardSpotlightOptions {
  tiltMax?: number;
  disabled?: boolean;
}

/**
 * 统一的玻璃卡片鼠标追踪效果。
 *
 * 负责维护 spotlight 与 tilt 所需的 CSS 变量，
 * 供 `.glass-card-spotlight` 在不同业务卡片中复用。
 */
export function useGlassCardSpotlight({ tiltMax = 4, disabled = false }: UseGlassCardSpotlightOptions = {}) {
  const handlePointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (disabled) {
      return;
    }

    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    if (event.pointerType && event.pointerType !== 'mouse') {
      return;
    }

    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const ratioX = rect.width > 0 ? x / rect.width - 0.5 : 0;
    const ratioY = rect.height > 0 ? y / rect.height - 0.5 : 0;

    target.style.setProperty('--glass-spotlight-x', `${x}px`);
    target.style.setProperty('--glass-spotlight-y', `${y}px`);
    target.style.setProperty('--glass-tilt-rotate-x', `${ratioY * -tiltMax}deg`);
    target.style.setProperty('--glass-tilt-rotate-y', `${ratioX * tiltMax}deg`);
  }, [disabled, tiltMax]);

  const handlePointerLeave = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    target.style.setProperty('--glass-spotlight-x', '50%');
    target.style.setProperty('--glass-spotlight-y', '50%');
    target.style.setProperty('--glass-tilt-rotate-x', '0deg');
    target.style.setProperty('--glass-tilt-rotate-y', '0deg');
  }, []);

  return {
    handlePointerMove,
    handlePointerLeave,
  };
}
