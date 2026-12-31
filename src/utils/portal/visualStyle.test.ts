import assert from 'node:assert/strict';
import test from 'node:test';
import {
  VISUAL_STYLE_PROMPT_SEEN_KEY,
  VISUAL_STYLE_STORAGE_KEY,
  markVisualStylePromptSeen,
  normalizeVisualStyle,
  persistVisualStyle,
  readVisualStylePromptSeen,
  resolveInitialVisualStyle,
  shouldShowVisualStylePrompt,
} from './visualStyle.ts';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

test('visual style normalizes unknown values safely to classic', () => {
  assert.equal(normalizeVisualStyle('honor_glass'), 'honor_glass');
  assert.equal(normalizeVisualStyle('classic'), 'classic');
  assert.equal(normalizeVisualStyle('anything-else'), 'classic');
  assert.equal(normalizeVisualStyle(null), 'classic');
});

test('visual style persists and resolves from storage', () => {
  const storage = createMemoryStorage();
  assert.equal(resolveInitialVisualStyle(storage), 'classic');

  persistVisualStyle('honor_glass', storage);
  assert.equal(storage.getItem(VISUAL_STYLE_STORAGE_KEY), 'honor_glass');
  assert.equal(resolveInitialVisualStyle(storage), 'honor_glass');

  persistVisualStyle('classic', storage);
  assert.equal(resolveInitialVisualStyle(storage), 'classic');
});

test('first-visit visual style prompt shows only once and waits for welcome intro', () => {
  const storage = createMemoryStorage();
  assert.equal(readVisualStylePromptSeen(storage), false);

  assert.equal(
    shouldShowVisualStylePrompt({
      hasSeenPrompt: false,
      hasVerifyDeepLink: false,
      isShowingWelcomeIntro: true,
    }),
    false
  );

  assert.equal(
    shouldShowVisualStylePrompt({
      hasSeenPrompt: false,
      hasVerifyDeepLink: true,
      isShowingWelcomeIntro: false,
    }),
    false
  );

  assert.equal(
    shouldShowVisualStylePrompt({
      hasSeenPrompt: false,
      hasVerifyDeepLink: false,
      isShowingWelcomeIntro: false,
    }),
    true
  );

  markVisualStylePromptSeen(storage);
  assert.equal(storage.getItem(VISUAL_STYLE_PROMPT_SEEN_KEY), '1');
  assert.equal(readVisualStylePromptSeen(storage), true);
  assert.equal(
    shouldShowVisualStylePrompt({
      hasSeenPrompt: true,
      hasVerifyDeepLink: false,
      isShowingWelcomeIntro: false,
    }),
    false
  );
});
