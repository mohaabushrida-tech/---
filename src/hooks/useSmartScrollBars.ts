/**
 * خطاطيف الواجهة المشتركة (React Hooks)
 * أبرز الصادرات: useSmartScrollBars
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { resolveScrollChromeVisibility } from '../utils/portal/scrollChrome';

interface UseSmartScrollBarsOptions {
  /** Force both top and bottom bars visible (e.g., menu/drawer open or keyboard focus inside). */
  forceVisible?: boolean;
  /** Changing this value (e.g., active route/section) reveals bars again. */
  resetKey?: string;
}

/**
 * Smooth, rAF-throttled scroll-direction hook that hides the sticky top header
 * and fixed mobile bottom bar on downward scroll and brings them right back on upward scroll.
 */
export function useSmartScrollBars({
  forceVisible = false,
  resetKey,
}: UseSmartScrollBarsOptions = {}) {
  const [hidden, setHidden] = useState(false);
  const hiddenRef = useRef(false);
  const anchorYRef = useRef(0);
  const tickingRef = useRef(false);

  const reveal = useCallback(() => {
    hiddenRef.current = false;
    if (typeof window !== 'undefined') {
      anchorYRef.current = Math.max(0, window.scrollY || 0);
    }
    setHidden(false);
  }, []);

  useEffect(() => {
    if (forceVisible) {
      reveal();
    }
  }, [forceVisible, reveal]);

  useEffect(() => {
    if (resetKey !== undefined) {
      reveal();
    }
  }, [resetKey, reveal]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    anchorYRef.current = Math.max(0, window.scrollY || 0);

    const update = () => {
      tickingRef.current = false;
      const next = resolveScrollChromeVisibility({
        currentY: window.scrollY || 0,
        anchorY: anchorYRef.current,
        currentlyHidden: hiddenRef.current,
        forceVisible,
      });
      anchorYRef.current = next.anchorY;
      if (next.hidden !== hiddenRef.current) {
        hiddenRef.current = next.hidden;
        setHidden(next.hidden);
      }
    };

    const onScroll = () => {
      if (tickingRef.current) return;
      tickingRef.current = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, [forceVisible]);

  return {
    barsHidden: forceVisible ? false : hidden,
    revealBars: reveal,
  };
}
