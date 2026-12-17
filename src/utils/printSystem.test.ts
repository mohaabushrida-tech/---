import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRINT_FORMAT_SPECS,
  buildAuthenticItsuMarkSvgString,
  buildCardBatchPrintSequence,
  buildDynamicPageStyleCss,
  computeCoverCropRect,
  computeCr80PreviewScale,
  computeCr80SheetPages,
  computePaperAspectRatio,
  computePrintableContentHeightMm,
  computePrintableContentWidthMm,
  computeResponsivePreviewScale,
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

test('computeResponsivePreviewScale fits wide sheets on 360px phones without horizontal overflow', () => {
  const mobileScale = computeResponsivePreviewScale(340, 703, 1.0);
  assert.ok(mobileScale < 0.5 && mobileScale > 0.45);
  assert.ok(mobileScale * 703 <= 340.5);

  const desktopScale = computeResponsivePreviewScale(900, 703, 1.0);
  assert.equal(desktopScale, 1.0);
});

test('computeCoverCropRect maintains aspect ratio without squishing wide or tall portraits', () => {
  const wideCrop = computeCoverCropRect(1600, 900, 166, 212);
  assert.equal(wideCrop.sh, 900);
  assert.ok(wideCrop.sw < 1600);
  assert.ok(wideCrop.sx > 0);

  const tallCrop = computeCoverCropRect(600, 1200, 166, 212);
  assert.equal(tallCrop.sw, 600);
  assert.ok(tallCrop.sh < 1200);
  assert.ok(tallCrop.sy > 0);
});

test('buildCardBatchPrintSequence supports auto-duplex and single-sided manual flip with reverse backs', () => {
  const items = ['A', 'B', 'C'];
  const autoDuplex = buildCardBatchPrintSequence(items, 'auto-duplex');
  assert.deepEqual(
    autoDuplex.map((e) => `${e.item}:${e.face}`),
    ['A:front', 'A:back', 'B:front', 'B:back', 'C:front', 'C:back']
  );

  const frontsOnly = buildCardBatchPrintSequence(items, 'fronts-only');
  assert.deepEqual(
    frontsOnly.map((e) => `${e.item}:${e.face}`),
    ['A:front', 'B:front', 'C:front']
  );

  const backsNormal = buildCardBatchPrintSequence(items, 'backs-only', false);
  assert.deepEqual(
    backsNormal.map((e) => `${e.item}:${e.face}`),
    ['A:back', 'B:back', 'C:back']
  );

  const backsReversed = buildCardBatchPrintSequence(items, 'backs-only', true);
  assert.deepEqual(
    backsReversed.map((e) => `${e.item}:${e.face}`),
    ['C:back', 'B:back', 'A:back']
  );
});

test('computeCr80SheetPages arranges A4 sheets accurately across front-only, paired, and duplex-mirror modes', () => {
  const members = Array.from({ length: 5 }, (_, idx) => `M${idx + 1}`);

  const paired = computeCr80SheetPages(members, 'paired-side-by-side');
  assert.equal(paired.length, 2); // 4 per sheet + 1 on sheet 2
  assert.equal(paired[0].slots.length, 8);
  assert.equal(paired[1].slots.length, 2);
  assert.equal(paired[0].slots[0].face, 'front');
  assert.equal(paired[0].slots[1].face, 'back');

  const frontOnly = computeCr80SheetPages(members, 'front-only');
  assert.equal(frontOnly.length, 1);
  assert.equal(frontOnly[0].slots.length, 5);

  const duplex = computeCr80SheetPages(['M1', 'M2', 'M3'], 'duplex-mirror');
  assert.equal(duplex.length, 2);
  assert.equal(duplex[0].sheetKind, 'fronts');
  assert.equal(duplex[1].sheetKind, 'backs');
  // Row 1 on front: [M1, M2] -> mirrored backs: [M2, M1]
  assert.equal(duplex[1].slots[0].item, 'M2');
  assert.equal(duplex[1].slots[1].item, 'M1');
  // Row 2 on front: [M3, null] -> mirrored backs: [null, M3]
  assert.equal(duplex[1].slots[2].item, null);
  assert.equal(duplex[1].slots[3].item, 'M3');
});

test('buildAuthenticItsuMarkSvgString outputs exact hexagon polygon, network nodes, and chevron geometry', () => {
  const lightSvg = buildAuthenticItsuMarkSvgString('light', 72);
  assert.ok(lightSvg.includes('viewBox="0 0 64 64"'));
  assert.ok(lightSvg.includes('32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2'));
  assert.ok(lightSvg.includes('M11 40.6 L32 22.8 L53 40.6'));
  assert.ok(!lightSvg.includes('>IT<'));

  const colorSvg = buildAuthenticItsuMarkSvgString('color', 64);
  assert.ok(colorSvg.includes('#10B981'));
  assert.ok(colorSvg.includes('#0284C7'));
});

test('computeCr80PreviewScale downscales CR80 card cleanly for narrow phones and caps desktop zoom', () => {
  const narrowPhoneScale = computeCr80PreviewScale(280);
  assert.ok(narrowPhoneScale < 0.9 && narrowPhoneScale > 0.8);
  assert.ok(Math.round(324 * narrowPhoneScale) <= 280);

  const wideDesktopScale = computeCr80PreviewScale(480);
  assert.equal(wideDesktopScale, 1.08);
});

