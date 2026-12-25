import type { NavSection } from '../types/itsu';

export const WELCOME_INTRO_STORAGE_KEY = 'itsu_welcome_intro_seen_v2';

// Calm, unhurried 4-act cinematic sequence (~4.45s total):
// 1. Showcase (0–2050ms): logo, orbiting blue/emerald lights, shimmering full title & greeting
// 2. Morph (2050–3050ms): full Arabic name converges smoothly into the compact "ITSU" lockup
// 3. Dock (3050–4100ms): white veil lifts while logo + ITSU glides up to the top-right header mark
// 4. Settle (4100–4450ms): brief luminous handoff onto the live TopBar logo, then unmount
export const WELCOME_INTRO_SHOWCASE_MS = 2050;
export const WELCOME_INTRO_MORPH_MS = 1000;
export const WELCOME_INTRO_DOCK_MS = 1050;
export const WELCOME_INTRO_SETTLE_MS = 350;
export const WELCOME_INTRO_SKIP_EXIT_MS = 360;

// Derived milestones from start
export const WELCOME_INTRO_MORPH_AT_MS = WELCOME_INTRO_SHOWCASE_MS;
export const WELCOME_INTRO_DOCK_AT_MS = WELCOME_INTRO_SHOWCASE_MS + WELCOME_INTRO_MORPH_MS;
export const WELCOME_INTRO_SETTLE_AT_MS =
  WELCOME_INTRO_SHOWCASE_MS + WELCOME_INTRO_MORPH_MS + WELCOME_INTRO_DOCK_MS;
export const WELCOME_INTRO_TOTAL_MS = WELCOME_INTRO_SETTLE_AT_MS + WELCOME_INTRO_SETTLE_MS;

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

  const rawScale = source.height > 0 && target.height > 0 ? target.height / source.height : 0.4;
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
