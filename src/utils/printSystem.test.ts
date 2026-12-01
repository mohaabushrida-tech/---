import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDynamicPageStyleCss,
  OFFICIAL_PAPER_FORMATS,
  PRINT_FORMAT_SPECS,
  resolvePrintSettings,
  wrapSvgTextLines,
} from './printSystem';

test('PRINT_FORMAT_SPECS includes exact physical sizes for A4, A5, A3, Letter, CR80, and DL envelopes', () => {
  assert.equal(PRINT_FORMAT_SPECS['a4-portrait'].pageCssSize, '210mm 297mm');
  assert.equal(PRINT_FORMAT_SPECS['a4-landscape'].pageCssSize, '297mm 210mm');
  assert.equal(PRINT_FORMAT_SPECS['a5-portrait'].pageCssSize, '148mm 210mm');
  assert.equal(PRINT_FORMAT_SPECS['a5-landscape'].pageCssSize, '210mm 148mm');
  assert.equal(PRINT_FORMAT_SPECS['a3-portrait'].pageCssSize, '297mm 420mm');
  assert.equal(PRINT_FORMAT_SPECS['a3-landscape'].pageCssSize, '420mm 297mm');
  assert.equal(PRINT_FORMAT_SPECS['letter-portrait'].pageCssSize, '215.9mm 279.4mm');
  assert.equal(PRINT_FORMAT_SPECS['cr80-card'].pageCssSize, '85.6mm 54mm');
  assert.equal(PRINT_FORMAT_SPECS['cr80-card'].pageCssMargin, '0mm');
  assert.equal(PRINT_FORMAT_SPECS['dl-envelope'].pageCssSize, '220mm 110mm');
  assert.ok(OFFICIAL_PAPER_FORMATS.includes('a4-portrait'));
  assert.ok(OFFICIAL_PAPER_FORMATS.includes('a5-portrait'));
  assert.ok(OFFICIAL_PAPER_FORMATS.includes('a3-portrait'));
  assert.ok(OFFICIAL_PAPER_FORMATS.includes('custom-mm'));
});

test('buildDynamicPageStyleCss generates valid @page rules per standard and custom format', () => {
  assert.equal(
    buildDynamicPageStyleCss('cr80-card'),
    '@page { size: 85.6mm 54mm; margin: 0mm; }'
  );
  assert.equal(
    buildDynamicPageStyleCss('dl-envelope'),
    '@page { size: 220mm 110mm; margin: 5mm; }'
  );
  assert.equal(
    buildDynamicPageStyleCss('a4-landscape'),
    '@page { size: 297mm 210mm; margin: 10mm; }'
  );
  assert.equal(
    buildDynamicPageStyleCss('a5-portrait', { marginMm: 8 }),
    '@page { size: 148mm 210mm; margin: 8mm; }'
  );
  assert.equal(
    buildDynamicPageStyleCss('custom-mm', { widthMm: 185, heightMm: 260, marginMm: 14 }),
    '@page { size: 185mm 260mm; margin: 14mm; }'
  );
});

test('resolvePrintSettings clamps out-of-range dimensions and handles orientation flip', () => {
  const clamped = resolvePrintSettings('custom-mm', {
    widthMm: 10,
    heightMm: 5000,
    marginMm: 99,
    scalePercent: 250,
  });
  assert.equal(clamped.widthMm, 50);
  assert.equal(clamped.heightMm, 1200);
  assert.equal(clamped.marginMm, 45);
  assert.equal(clamped.scalePercent, 130);

  const flippedA4 = resolvePrintSettings('a4-portrait', { orientation: 'landscape' });
  assert.equal(flippedA4.widthMm, 297);
  assert.equal(flippedA4.heightMm, 210);
  assert.equal(flippedA4.dimensionsLabel, '297 × 210 مم');
});

test('wrapSvgTextLines wraps Arabic titles cleanly without exceeding maxLines', () => {
  const lines = wrapSvgTextLines('إعلان رسمي لطلبة كلية تقنية المعلومات بجامعة سبها للعام الجامعي', 22, 3);
  assert.ok(lines.length >= 2 && lines.length <= 3);
  assert.equal(wrapSvgTextLines('   ', 20).length, 0);
  const capped = wrapSvgTextLines('كلمة أولى ثانية ثالثة رابعة خامسة سادسة سابعة ثامنة تاسعة', 14, 2);
  assert.equal(capped.length, 2);
  assert.ok(capped[1].endsWith('…'));
});
