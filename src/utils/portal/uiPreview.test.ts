import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveHomeCustomization } from './homeConfig';
import {
  applyUiPreviewHomeOverride,
  normalizeUiPreviewStyle,
  resolveInitialUiPreviewStyle,
} from './uiPreview';

test('normalizes unknown UI preview values safely to current', () => {
  assert.equal(normalizeUiPreviewStyle('editorial'), 'editorial');
  assert.equal(normalizeUiPreviewStyle('bento'), 'bento');
  assert.equal(normalizeUiPreviewStyle('refined'), 'refined');
  assert.equal(normalizeUiPreviewStyle('invalid_mode'), 'current');
  assert.equal(normalizeUiPreviewStyle(null), 'current');
});

test('prefers URL query parameter over stored preference', () => {
  assert.equal(resolveInitialUiPreviewStyle('?ui_preview=editorial', 'bento'), 'editorial');
  assert.equal(resolveInitialUiPreviewStyle('', 'bento'), 'bento');
  assert.equal(resolveInitialUiPreviewStyle('?foo=bar', null), 'current');
});

test('returns distinct layout overrides without mutating base config', () => {
  const base = resolveHomeCustomization(undefined, {
    isApprovedMember: false,
    isSignedIn: false,
  });

  assert.equal(applyUiPreviewHomeOverride(base, 'current'), base);

  const editorial = applyUiPreviewHomeOverride(base, 'editorial');
  assert.equal(editorial.heroLayout, 'split');
  assert.equal(editorial.heroSurfaceStyle, 'surface');
  assert.equal(editorial.cardRadius, 'sharp');
  assert.equal(editorial.displaySystem, 'clean_editorial');

  const bento = applyUiPreviewHomeOverride(base, 'bento');
  assert.equal(bento.heroLayout, 'banner');
  assert.equal(bento.heroSurfaceStyle, 'tinted');
  assert.equal(bento.cardRadius, 'soft');
  assert.equal(bento.servicesGridColumns, 2);

  const refined = applyUiPreviewHomeOverride(base, 'refined');
  assert.equal(refined.heroLayout, 'banner_backdrop');
  assert.equal(refined.heroSurfaceStyle, 'primary_band');
});
