import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDynamicPageStyleCss, PRINT_FORMAT_SPECS } from './printSystem';

test('PRINT_FORMAT_SPECS includes exact physical sizes for A4, CR80, and DL envelopes', () => {
  assert.equal(PRINT_FORMAT_SPECS['a4-portrait'].pageCssSize, '210mm 297mm');
  assert.equal(PRINT_FORMAT_SPECS['a4-landscape'].pageCssSize, '297mm 210mm');
  assert.equal(PRINT_FORMAT_SPECS['cr80-card'].pageCssSize, '85.6mm 54mm');
  assert.equal(PRINT_FORMAT_SPECS['cr80-card'].pageCssMargin, '0mm');
  assert.equal(PRINT_FORMAT_SPECS['dl-envelope'].pageCssSize, '220mm 110mm');
});

test('buildDynamicPageStyleCss generates valid @page rules per format', () => {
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
});
