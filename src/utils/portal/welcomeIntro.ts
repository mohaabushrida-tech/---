/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: WELCOME_INTRO_STORAGE_KEY، WELCOME_INTRO_SHOWCASE_MS، WELCOME_INTRO_MORPH_MS، WELCOME_INTRO_DOCK_MS، WELCOME_INTRO_SETTLE_MS
 */
import type { NavSection } from '../../types/itsu';

export const WELCOME_INTRO_STORAGE_KEY = 'itsu_welcome_intro_seen_v4';

// Calm, cinematic 4-act sequence (~5.7s total, with ambient blue-emerald light & 3D depth):
// 1. Showcase (0–2900ms): pure white canvas, breathing blue-emerald aura, 3D tilted mark & dual gyro rings, title & greeting
// 2. Morph (2900–4050ms): mark levels flat, Arabic title folds in 3D into exact-ratio "ITSU" lockup
// 3. Dock (4050–5350ms): veil dissolves while [Mark + ITSU] glides directly onto the top-right header
// 4. Settle (5350–5700ms): seamless pixel-matched handoff to the live TopBar brand
export const WELCOME_INTRO_SHOWCASE_MS = 2900;
export const WELCOME_INTRO_MORPH_MS = 1150;
export const WELCOME_INTRO_DOCK_MS = 1300;
export const WELCOME_INTRO_SETTLE_MS = 350;
export const WELCOME_INTRO_SKIP_EXIT_MS = 320;

export const WELCOME_INTRO_MORPH_AT_MS = WELCOME_INTRO_SHOWCASE_MS;
export const WELCOME_INTRO_DOCK_AT_MS = WELCOME_INTRO_SHOWCASE_MS + WELCOME_INTRO_MORPH_MS;
export const WELCOME_INTRO_SETTLE_AT_MS =
  WELCOME_INTRO_SHOWCASE_MS + WELCOME_INTRO_MORPH_MS + WELCOME_INTRO_DOCK_MS;
export const WELCOME_INTRO_TOTAL_MS = WELCOME_INTRO_SETTLE_AT_MS + WELCOME_INTRO_SETTLE_MS;

/**
 * Exact TopBar brand geometry (source of truth matching TopBar.tsx):
 * - Logo mark: 28px × 28px
 * - Flex gap between mark and acronym: 8px (gap-2)
 * - Acronym label: 14px font-display font-extrabold tracking-wide (0.025em)
 */
export const TOPBAR_BRAND_METRICS = {
  markSizePx: 28,
  gapPx: 8,
  acronymFontSizePx: 14,
  acronymTrackingEm: 0.025,
} as const;

export const INTRO_LOCKUP_SCALE = {
  mobile: 2.5, // 70px mark, 20px gap, 35px ITSU
  desktop: 3, // 84px mark, 24px gap, 42px ITSU
} as const;

export interface ScaledLockupMetrics {
  markSizePx: number;
  gapPx: number;
  acronymFontSizePx: number;
  dockScale: number;
}

export function getIntroLockupMetrics(scale: number): ScaledLockupMetrics {
  return {
    markSizePx: TOPBAR_BRAND_METRICS.markSizePx * scale,
    gapPx: TOPBAR_BRAND_METRICS.gapPx * scale,
    acronymFontSizePx: TOPBAR_BRAND_METRICS.acronymFontSizePx * scale,
    dockScale: Math.round((1 / scale) * 1000) / 1000,
  };
}

export interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DockTransform {
  dx: number;
  dy: number;
  scale: number;
}

/**
 * Computes the GPU transform (translateX, translateY, scale) that glides the
 * centered compact intro mark directly onto the exact TopBar brand mark center.
 */
export function computeBrandDockTransform(source: RectBox, target: RectBox): DockTransform {
  const sourceCx = source.left + source.width / 2;
  const sourceCy = source.top + source.height / 2;
  const targetCx = target.left + target.width / 2;
  const targetCy = target.top + target.height / 2;

  const rawScale = source.height > 0 && target.height > 0 ? target.height / source.height : 1 / 3;
  const clampedScale = Math.min(1, Math.max(0.24, rawScale));

  return {
    dx: Math.round((targetCx - sourceCx) * 100) / 100,
    dy: Math.round((targetCy - sourceCy) * 100) / 100,
    scale: Math.round(clampedScale * 1000) / 1000,
  };
}

export interface WelcomeIntroGateParams {
  hasSeenInSession: boolean;
  isManualLite: boolean;
  prefersReducedMotion: boolean;
  initialSection?: NavSection;
  hasVerifyDeepLink?: boolean;
}

/**
 * Pure decision helper controlling whether the white cinematic welcome intro
 * should play on initial entry. Plays once per browser session on the homepage,
 * respecting user reduced-motion preferences and bypassing QR verification links.
 */
export function shouldShowWelcomeIntro(params: WelcomeIntroGateParams): boolean {
  if (params.hasSeenInSession) return false;
  if (params.isManualLite) return false;
  if (params.prefersReducedMotion) return false;
  if (params.hasVerifyDeepLink) return false;
  if (params.initialSection && params.initialSection !== 'overview') return false;
  return true;
}

export function readWelcomeIntroSeen(storage?: Pick<Storage, 'getItem'> | null): boolean {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.sessionStorage : null);
    if (!target) return false;
    return target.getItem(WELCOME_INTRO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markWelcomeIntroSeen(storage?: Pick<Storage, 'setItem'> | null): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.sessionStorage : null);
    if (!target) return;
    target.setItem(WELCOME_INTRO_STORAGE_KEY, '1');
  } catch {
    // ignore storage errors in restricted browsing modes
  }
}

export function readPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
