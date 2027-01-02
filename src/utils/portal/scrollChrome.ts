/**
 * البوابة العامة وإعداداتها · سلوك الأشرطة الذكية عند التمرير
 * أبرز الصادرات: ScrollChromeInput، ScrollChromeState، resolveScrollChromeVisibility
 */

export interface ScrollChromeInput {
  currentY: number;
  anchorY: number;
  currentlyHidden: boolean;
  /** Keep bars always visible above this scroll offset (px). */
  topThreshold?: number;
  /** Allow hiding only once scrolled past this offset (px). */
  hideAfter?: number;
  /** Minimum downward delta (px) before hiding. */
  hideDelta?: number;
  /** Minimum upward delta (px) before showing again. */
  showDelta?: number;
  /** Forces bars visible (e.g., when a menu, drawer, or focus is inside). */
  forceVisible?: boolean;
}

export interface ScrollChromeState {
  hidden: boolean;
  anchorY: number;
}

/**
 * Computes whether the sticky top header and fixed mobile bottom bar
 * should be hidden while scrolling down or revealed while scrolling up.
 * Ignores tiny jitter and negative elastic overscroll.
 */
export function resolveScrollChromeVisibility({
  currentY,
  anchorY,
  currentlyHidden,
  topThreshold = 56,
  hideAfter = 110,
  hideDelta = 16,
  showDelta = 10,
  forceVisible = false,
}: ScrollChromeInput): ScrollChromeState {
  const clampedY = Number.isFinite(currentY) ? Math.max(0, currentY) : 0;
  const clampedAnchor = Number.isFinite(anchorY) ? Math.max(0, anchorY) : 0;

  if (forceVisible || clampedY <= topThreshold) {
    return { hidden: false, anchorY: clampedY };
  }

  const delta = clampedY - clampedAnchor;

  if (delta > 0) {
    if (clampedY > hideAfter && delta >= hideDelta) {
      return { hidden: true, anchorY: clampedY };
    }
    return { hidden: currentlyHidden, anchorY: clampedAnchor };
  }

  if (delta < 0) {
    if (Math.abs(delta) >= showDelta) {
      return { hidden: false, anchorY: clampedY };
    }
    return { hidden: currentlyHidden, anchorY: clampedAnchor };
  }

  return { hidden: currentlyHidden, anchorY: clampedAnchor };
}
