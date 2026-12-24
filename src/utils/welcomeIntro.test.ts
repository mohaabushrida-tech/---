import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WELCOME_INTRO_EXIT_MS,
  WELCOME_INTRO_HOLD_MS,
  WELCOME_INTRO_STORAGE_KEY,
  WELCOME_INTRO_TOTAL_MS,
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

test('welcome intro timing stays within requested 2 to 3 second window', () => {
  assert.equal(WELCOME_INTRO_HOLD_MS + WELCOME_INTRO_EXIT_MS, WELCOME_INTRO_TOTAL_MS);
  assert.ok(WELCOME_INTRO_TOTAL_MS >= 2000 && WELCOME_INTRO_TOTAL_MS <= 3000);
});
