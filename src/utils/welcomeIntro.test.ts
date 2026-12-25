import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WELCOME_INTRO_DOCK_AT_MS,
  WELCOME_INTRO_DOCK_MS,
  WELCOME_INTRO_MORPH_AT_MS,
  WELCOME_INTRO_MORPH_MS,
  WELCOME_INTRO_SETTLE_AT_MS,
  WELCOME_INTRO_SETTLE_MS,
  WELCOME_INTRO_SHOWCASE_MS,
  WELCOME_INTRO_STORAGE_KEY,
  WELCOME_INTRO_TOTAL_MS,
  computeBrandDockTransform,
  markWelcomeIntroSeen,
  readWelcomeIntroSeen,
  shouldShowWelcomeIntro,
} from './welcomeIntro';

test('welcome intro plays once per session on homepage with motion enabled', () => {
  assert.equal(
    shouldShowWelcomeIntro({
      hasSeenInSession: false,
      isManualLite: false,
      prefersReducedMotion: false,
      initialSection: 'overview',
      hasVerifyDeepLink: false,
    }),
    true
  );

  assert.equal(
    shouldShowWelcomeIntro({
      hasSeenInSession: true,
      isManualLite: false,
      prefersReducedMotion: false,
      initialSection: 'overview',
      hasVerifyDeepLink: false,
    }),
    false
  );
});

test('welcome intro respects reduced motion, manual lite mode, and deep links', () => {
  assert.equal(
    shouldShowWelcomeIntro({
      hasSeenInSession: false,
      isManualLite: true,
      prefersReducedMotion: false,
      initialSection: 'overview',
    }),
    false
  );

  assert.equal(
    shouldShowWelcomeIntro({
      hasSeenInSession: false,
      isManualLite: false,
      prefersReducedMotion: true,
      initialSection: 'overview',
    }),
    false
  );

  assert.equal(
    shouldShowWelcomeIntro({
      hasSeenInSession: false,
      isManualLite: false,
      prefersReducedMotion: false,
      initialSection: 'overview',
      hasVerifyDeepLink: true,
    }),
    false
  );

  assert.equal(
    shouldShowWelcomeIntro({
      hasSeenInSession: false,
      isManualLite: false,
      prefersReducedMotion: false,
      initialSection: 'showcase',
    }),
    false
  );
});

test('welcome intro session storage helpers persist and read seen flag safely', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  assert.equal(readWelcomeIntroSeen(mockStorage), false);
  markWelcomeIntroSeen(mockStorage);
  assert.equal(store.get(WELCOME_INTRO_STORAGE_KEY), '1');
  assert.equal(readWelcomeIntroSeen(mockStorage), true);
});

test('welcome intro 4-act timeline sums cleanly and avoids rushing exit', () => {
  assert.equal(WELCOME_INTRO_MORPH_AT_MS, WELCOME_INTRO_SHOWCASE_MS);
  assert.equal(WELCOME_INTRO_DOCK_AT_MS, WELCOME_INTRO_SHOWCASE_MS + WELCOME_INTRO_MORPH_MS);
  assert.equal(
    WELCOME_INTRO_SETTLE_AT_MS,
    WELCOME_INTRO_SHOWCASE_MS + WELCOME_INTRO_MORPH_MS + WELCOME_INTRO_DOCK_MS
  );
  assert.equal(WELCOME_INTRO_SETTLE_AT_MS + WELCOME_INTRO_SETTLE_MS, WELCOME_INTRO_TOTAL_MS);
  assert.ok(WELCOME_INTRO_TOTAL_MS >= 4000 && WELCOME_INTRO_TOTAL_MS <= 5000);
});

test('computeBrandDockTransform glides centered intro mark accurately to top-right RTL header mark', () => {
  // Desktop 1440px: centered 80x80 mark flying to top-right 28x28 header logo
  const desktop = computeBrandDockTransform(
    { left: 680, top: 410, width: 80, height: 80 },
    { left: 1360, top: 20, width: 28, height: 28 }
  );
  // source center: (720, 450), target center: (1374, 34) -> dx = +654, dy = -416, scale = 0.35
  assert.equal(desktop.dx, 654);
  assert.equal(desktop.dy, -416);
  assert.equal(desktop.scale, 0.35);

  // Clamps absurdly tiny scale ratios cleanly
  const tiny = computeBrandDockTransform(
    { left: 100, top: 200, width: 200, height: 200 },
    { left: 300, top: 10, width: 10, height: 10 }
  );
  assert.equal(tiny.scale, 0.24);
});
