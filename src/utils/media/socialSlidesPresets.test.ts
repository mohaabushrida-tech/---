import test from 'node:test';
import assert from 'node:assert/strict';
import { OFFICIAL_PORTAL_URL } from './cardVerification';
import {
  BACKDROP_TEXTURES,
  FRAME_VARIANTS,
  SLIDE_LAYOUT_TEMPLATES,
  SOCIAL_CAMPAIGN_PRESETS,
  SOCIAL_POST_LAYOUTS,
  SOCIAL_STORY_LAYOUTS,
  STUDIO_VISUAL_THEMES,
  TYPOGRAPHY_SCALES,
  getStudioThemePalette,
  resolveSocialFeedDimensions,
} from './socialSlidesPresets';

test('STUDIO_VISUAL_THEMES provides 8 distinct institutional themes with valid fallback', () => {
  assert.equal(STUDIO_VISUAL_THEMES.length, 8);
  const gold = getStudioThemePalette('obsidian_gold');
  assert.equal(gold.isDark, true);
  assert.equal(gold.logoAppearance, 'mono-light');
  const light = getStudioThemePalette('ivory_editorial');
  assert.equal(light.isDark, false);
  assert.equal(light.logoAppearance, 'color');
});

test('Expanded layout catalogs include 7 social posts, 5 stories, 8 slides, 6 textures, and 6 presets', () => {
  assert.equal(SOCIAL_POST_LAYOUTS.length, 7);
  assert.equal(SOCIAL_STORY_LAYOUTS.length, 5);
  assert.equal(SLIDE_LAYOUT_TEMPLATES.length, 8);
  assert.equal(SOCIAL_CAMPAIGN_PRESETS.length, 6);
  assert.equal(BACKDROP_TEXTURES.length, 6);
  assert.equal(FRAME_VARIANTS.length, 4);
  assert.equal(TYPOGRAPHY_SCALES.length, 3);
  assert.ok(SLIDE_LAYOUT_TEMPLATES.every((s, idx) => s.indexLabel === `0${idx + 1}`));
  assert.ok(SOCIAL_CAMPAIGN_PRESETS.every((p) => p.suggestedQrData.startsWith(OFFICIAL_PORTAL_URL)));
});

test('resolveSocialFeedDimensions returns crisp pixel targets for 4:5, 1:1, and 16:9', () => {
  const portrait = resolveSocialFeedDimensions('4:5');
  assert.equal(portrait.exportWidth, 1080);
  assert.equal(portrait.exportHeight, 1350);

  const square = resolveSocialFeedDimensions('1:1');
  assert.equal(square.exportWidth, 1080);
  assert.equal(square.exportHeight, 1080);

  const wide = resolveSocialFeedDimensions('16:9');
  assert.equal(wide.exportWidth, 1920);
  assert.equal(wide.exportHeight, 1080);
});
