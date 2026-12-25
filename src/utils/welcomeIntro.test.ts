import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INTRO_LOCKUP_SCALE,
  TOPBAR_BRAND_METRICS,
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
  getIntroLockupMetrics,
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

test('welcome intro 4-act timeline sums cleanly and remains unhurried', () => {
  assert.equal(WELCOME_INTRO_MORPH_AT_MS, WELCOME_INTRO_SHOWCASE_MS);
  assert.equal(WELCOME_INTRO_DOCK_AT_MS, WELCOME_INTRO_SHOWCASE_MS + WELCOME_INTRO_MORPH_MS);
  assert.equal(
    WELCOME_INTRO_SETTLE_AT_MS,
    WELCOME_INTRO_SHOWCASE_MS + WELCOME_INTRO_MORPH_MS + WELCOME_INTRO_DOCK_MS
  );
  assert.equal(WELCOME_INTRO_SETTLE_AT_MS + WELCOME_INTRO_SETTLE_MS, WELCOME_INTRO_TOTAL_MS);
  assert.ok(WELCOME_INTRO_TOTAL_MS >= 5200 && WELCOME_INTRO_TOTAL_MS <= 6400);
});

test('scaled intro lockup matches TopBar mark, gap, and ITSU acronym proportions identically', () => {
  for (const scale of [INTRO_LOCKUP_SCALE.mobile, INTRO_LOCKUP_SCALE.desktop]) {
    const m = getIntroLockupMetrics(scale);
    const ratio = TOPBAR_BRAND_METRICS.markSizePx / m.markSizePx;
    assert.ok(Math.abs(m.markSizePx * ratio - TOPBAR_BRAND_METRICS.markSizePx) < 0.01);
    assert.ok(Math.abs(m.gapPx * ratio - TOPBAR_BRAND_METRICS.gapPx) < 0.01);
    assert.ok(
      Math.abs(m.acronymFontSizePx * ratio - TOPBAR_BRAND_METRICS.acronymFontSizePx) < 0.01
    );
  }
});

test('computeBrandDockTransform glides centered intro mark accurately to top-right RTL header mark', () => {
  const desktop = computeBrandDockTransform(
    { left: 678, top: 408, width: 84, height: 84 },
    { left: 1348, top: 23, width: 28, height: 28 }
  );
  // source center: (720, 450), target center: (1362, 37) -> dx = +642, dy = -413, scale = 0.333
  assert.equal(desktop.dx, 642);
  assert.equal(desktop.dy, -413);
  assert.equal(desktop.scale, 0.333);

  const mobile = computeBrandDockTransform(
    { left: 160, top: 387, width: 70, height: 70 },
    { left: 350, top: 17, width: 28, height: 28 }
  );
  assert.equal(mobile.scale, 0.4);
});
