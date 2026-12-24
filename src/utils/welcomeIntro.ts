import type { NavSection } from '../types/itsu';

export const WELCOME_INTRO_STORAGE_KEY = 'itsu_welcome_intro_seen_v1';
export const WELCOME_INTRO_HOLD_MS = 2150;
export const WELCOME_INTRO_EXIT_MS = 500;
export const WELCOME_INTRO_TOTAL_MS = WELCOME_INTRO_HOLD_MS + WELCOME_INTRO_EXIT_MS;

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
