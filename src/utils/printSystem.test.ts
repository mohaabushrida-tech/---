import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRINT_FORMAT_SPECS,
  buildDynamicPageStyleCss,
  computePaperAspectRatio,
  computePrintableContentHeightMm,
  computePrintableContentWidthMm,
  resolvePrintSettings,
} from './printSystem';

test('resolvePrintSettings computes accurate dimensions for A4 portrait/landscape and native CR80 card', () => {
  const a4p = resolvePrintSettings('a4-portrait');
  assert.equal(a4p.widthMm, 210);
  assert.equal(a4p.heightMm, 297);
  assert.equal(a4p.marginMm, 12);
  assert.equal(a4p.orientation, 'portrait');

  const a4l = resolvePrintSettings('a4-landscape');
  assert.equal(a4l.widthMm, 297);
  assert.equal(a4l.heightMm, 210);
  assert.equal(a4l.marginMm, 10);
  assert.equal(a4l.orientation, 'landscape');

  const cr80 = resolvePrintSettings('cr80-card');
  assert.equal(cr80.widthMm, 85.6);
  assert.equal(cr80.heightMm, 54);
  assert.equal(cr80.marginMm, 0);
  assert.equal(cr80.orientation, 'landscape');
});

test('computePrintableContentHeightMm and computePrintableContentWidthMm yield exact net full-page mm bounds', () => {
  assert.equal(computePrintableContentHeightMm('a4-portrait'), 273);
  assert.equal(computePrintableContentWidthMm('a4-portrait'), 186);

  assert.equal(computePrintableContentHeightMm('a4-landscape'), 190);
  assert.equal(computePrintableContentWidthMm('a4-landscape'), 277);

  assert.equal(
    computePrintableContentHeightMm('a4-portrait', { orientation: 'landscape', marginMm: 10 }),
    190
  );
  assert.equal(computePrintableContentHeightMm('cr80-card'), 54);
  assert.equal(computePrintableContentWidthMm('cr80-card'), 85.6);
});

test('computePaperAspectRatio respects paper orientation and custom flips', () => {
  const portraitRatio = computePaperAspectRatio('a4-portrait');
  assert.ok(Math.abs(portraitRatio - 297 / 210) < 0.001);

  const landscapeRatio = computePaperAspectRatio('a4-landscape');
  assert.ok(Math.abs(landscapeRatio - 210 / 297) < 0.001);

  const flippedRatio = computePaperAspectRatio('a4-portrait', { orientation: 'landscape' });
  assert.ok(Math.abs(flippedRatio - 210 / 297) < 0.001);
});

test('buildDynamicPageStyleCss produces exact @page dimensions including native cr80-card 85.6mm 54mm', () => {
  const cr80Css = buildDynamicPageStyleCss('cr80-card');
  assert.equal(cr80Css, '@page { size: 85.6mm 54mm; margin: 0mm; }');
  assert.equal(PRINT_FORMAT_SPECS['cr80-card'].pageCssSize, '85.6mm 54mm');

  const customPortraitCss = buildDynamicPageStyleCss('a4-landscape', {
    orientation: 'portrait',
    marginMm: 10,
  });
  assert.equal(customPortraitCss, '@page { size: 210mm 297mm; margin: 10mm; }');
});
