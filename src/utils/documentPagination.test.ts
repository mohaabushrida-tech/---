import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePageLayoutBudget,
  estimateTextPaginationStats,
  expandTextToDisplayLines,
  paginateListChunks,
  paginateSections,
  paginateTableRows,
  paginateTextBody,
} from './documentPagination';

test('computePageLayoutBudget adapts capacity cleanly between portrait, landscape, A5, and scalePercent', () => {
  const a4Portrait = computePageLayoutBudget('a4-portrait');
  const a4Landscape = computePageLayoutBudget('a4-landscape');
  const a5Portrait = computePageLayoutBudget('a5-portrait');
  const a4LargeFont = computePageLayoutBudget('a4-portrait', { scalePercent: 120 });

  assert.equal(a4Portrait.contentHeightMm, 273);
  assert.equal(a4Landscape.contentHeightMm, 190);
  assert.ok(a4Landscape.maxCharsPerLine > a4Portrait.maxCharsPerLine);
  assert.ok(a4Portrait.firstPageTextLines > a5Portrait.firstPageTextLines);
  assert.ok(a4Portrait.firstPageTextLines > a4LargeFont.firstPageTextLines);
});

test('paginateTextBody keeps short letter on 1 fixed page and splits long multi-paragraph text into 2+ pages', () => {
  const shortLetter = 'تحية طيبة وبعد،\n\nيرجى اعتماد محضر الاجتماع.';
  const shortPages = paginateTextBody(shortLetter, 55, 18, 24);
  assert.equal(shortPages.length, 1);
  assert.equal(shortPages[0].isFirstPage, true);
  assert.equal(shortPages[0].isLastPage, true);
  assert.equal(shortPages[0].totalPages, 1);

  const paragraphs = Array.from(
    { length: 28 },
    (_, i) => `البند رقم ${i + 1}: يلتزم فريق العمل بإتمام المتطلبات الإدارية والتقنية المقررة في الجدول الزمني المعتمد.`
  ).join('\n');
  const budget = computePageLayoutBudget('a4-portrait', undefined, {
    hasFirstPageIntroCard: true,
  });
  const longPages = paginateTextBody(
    paragraphs,
    budget.maxCharsPerLine,
    budget.firstPageTextLines,
    budget.followingPageTextLines
  );

  assert.ok(longPages.length >= 2, `Expected >=2 pages, got ${longPages.length}`);
  assert.equal(longPages[0].pageNumber, 1);
  assert.equal(longPages[0].isFirstPage, true);
  assert.equal(longPages[0].isLastPage, false);
  assert.equal(longPages[longPages.length - 1].isLastPage, true);
  assert.equal(longPages[longPages.length - 1].totalPages, longPages.length);

  // Verify every paragraph text is preserved across paginated pages
  const combined = longPages.map((p) => p.content).join('\n');
  assert.ok(combined.includes('البند رقم 1:'));
  assert.ok(combined.includes('البند رقم 28:'));
});

test('paginateSections splits long meeting minutes or decisions cleanly while marking continuations', () => {
  const attendees = '• رئيس الاتحاد\n• أمين السر\n• رئيس اللجنة العلمية\n• رئيس اللجنة التقنية';
  const decisions = Array.from(
    { length: 30 },
    (_, i) => `المادة (${i + 1}): تكليف اللجنة المختصة بمتابعة تنفيذ المبادرة الطلابية وإعداد التقرير النهائي.`
  ).join('\n');
  const nextActions = '• رفع التوصيات للعمادة خلال أسبوع.\n• نشر التعميم بالبوابة.';

  const pages = paginateSections(
    [
      { id: 'att', title: 'أولاً: السادة الحضور', text: attendees },
      { id: 'dec', title: 'ثانياً: القرارات المعتمدة', text: decisions },
      { id: 'next', title: 'ثالثاً: التوصيات', text: nextActions, variant: 'emerald' },
    ],
    45,
    18,
    24
  );

  assert.ok(pages.length >= 2);
  assert.equal(pages[0].isFirstPage, true);
  assert.equal(pages[pages.length - 1].isLastPage, true);

  const flattenedSections = pages.flatMap((p) => p.content);
  assert.ok(flattenedSections.some((s) => s.continuationLabel === '(تابع)'));
  assert.ok(flattenedSections.some((s) => s.id.startsWith('next')));
  assert.ok(flattenedSections.map((s) => s.text).join('\n').includes('المادة (30):'));
});

test('paginateTableRows handles empty rows and multi-page rosters with continuous startIndex', () => {
  const empty = paginateTableRows([], 14, 18);
  assert.equal(empty.length, 1);
  assert.equal(empty[0].rows.length, 0);
  assert.equal(empty[0].pageNumber, 1);

  const manyRows = Array.from({ length: 40 }, (_, idx) => ({ id: idx + 1, name: `طالب ${idx + 1}` }));
  const pages = paginateTableRows(manyRows, 14, 18);
  assert.equal(pages.length, 3); // 14 + 18 + 8 = 40
  assert.equal(pages[0].startIndex, 0);
  assert.equal(pages[0].rows.length, 14);
  assert.equal(pages[1].startIndex, 14);
  assert.equal(pages[1].rows.length, 18);
  assert.equal(pages[2].startIndex, 32);
  assert.equal(pages[2].rows.length, 8);
  assert.equal(pages[2].isLastPage, true);
});

test('paginateTableRows reserves rows on the final page when lastPageReserveRows is specified', () => {
  const rows = Array.from({ length: 14 }, (_, idx) => ({ id: idx + 1 }));
  // First page can hold 14 rows without reserve, so reserving 2 forces spillover to page 2 for totals/signatures
  const reservedPages = paginateTableRows(rows, 14, 18, { lastPageReserveRows: 2 });
  assert.equal(reservedPages.length, 2);
  assert.equal(reservedPages[0].rows.length, 12);
  assert.equal(reservedPages[1].rows.length, 2);
  assert.equal(reservedPages[1].startIndex, 12);
});

test('paginateListChunks and estimateTextPaginationStats split items and estimate page count accurately', () => {
  const chunks = paginateListChunks(['a', 'b', 'c', 'd', 'e'], 2);
  assert.deepEqual(chunks, [['a', 'b'], ['c', 'd'], ['e']]);

  const stats = estimateTextPaginationStats(
    Array.from({ length: 24 }, (_, i) => `سطر رقم ${i + 1} للتجربة المستمرة.`).join('\n'),
    50,
    10,
    14
  );
  assert.ok(stats.pageCount >= 2);
  assert.ok(stats.lineCount >= 24);
  assert.ok(stats.lastPageFillPercent > 0 && stats.lastPageFillPercent <= 100);
});

test('expandTextToDisplayLines wraps very long unbroken strings safely', () => {
  const lines = expandTextToDisplayLines('A'.repeat(65), 30);
  assert.equal(lines.length, 3);
  assert.equal(lines[0].length, 30);
  assert.equal(lines[1].length, 30);
  assert.equal(lines[2].length, 5);
});
