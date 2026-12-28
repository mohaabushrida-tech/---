/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * أبرز الصادرات: PageLayoutBudget، TextSectionInput، PaginatedSectionSlice، PaginatedPage، TablePageSlice
 */
import {
  resolvePrintSettings,
  type CustomPrintDimensions,
  type PrintFormatId,
} from './printSystem';

export interface PageLayoutBudget {
  format: PrintFormatId;
  contentWidthMm: number;
  contentHeightMm: number;
  maxCharsPerLine: number;
  firstPageTextLines: number;
  followingPageTextLines: number;
  firstPageTableRows: number;
  followingPageTableRows: number;
}

export interface TextSectionInput {
  id: string;
  title?: string;
  text: string;
  variant?: 'default' | 'highlight' | 'emerald';
}

export interface PaginatedSectionSlice {
  id: string;
  title?: string;
  continuationLabel?: string;
  text: string;
  variant?: 'default' | 'highlight' | 'emerald';
}

export interface PaginatedPage<T> {
  pageNumber: number;
  totalPages: number;
  isFirstPage: boolean;
  isLastPage: boolean;
  content: T;
}

export interface TablePageSlice<T> {
  pageNumber: number;
  totalPages: number;
  isFirstPage: boolean;
  isLastPage: boolean;
  startIndex: number;
  rows: T[];
}

export function computePageLayoutBudget(
  format: PrintFormatId,
  custom?: CustomPrintDimensions,
  options?: {
    hasFirstPageIntroCard?: boolean;
    compactRows?: boolean;
  }
): PageLayoutBudget {
  const resolved = resolvePrintSettings(format, custom);
  const contentWidthMm = Math.max(40, resolved.widthMm - resolved.marginMm * 2);
  const contentHeightMm = Math.max(60, resolved.heightMm - resolved.marginMm * 2);
  const scaleFactor = Math.max(0.6, Math.min(1.4, (resolved.scalePercent || 100) / 100));

  // Sheet outer padding + flex gaps + header + footer + signature reserve in physical mm
  const sheetChromeMm = 25 * scaleFactor;
  const headerReserveMm = 25 * scaleFactor;
  const firstPageIntroMm = (options?.hasFirstPageIntroCard ? 40 : 29) * scaleFactor;
  const continuationBannerMm = 15 * scaleFactor;
  const signatureAndFooterMm = 42 * scaleFactor;
  const followingFooterMm = 14 * scaleFactor;

  // Approximate line & row heights in mm at 100% scale (Arabic body ~14px with leading-loose ~ 7.4mm + safety margin)
  const textLineHeightMm = 7.7 * scaleFactor;
  const tableRowHeightMm = (options?.compactRows ? 10.6 : 12.6) * scaleFactor;
  const tableHeaderReserveMm = 16 * scaleFactor;

  // Measured Arabic glyph width (~1.85mm incl. word-wrap margin at 14px) so lines fill 85-90% width cleanly without premature wraps
  const innerTextWidthMm = Math.max(36, contentWidthMm - 22);
  const maxCharsPerLine = Math.max(20, Math.floor(innerTextWidthMm / (1.85 * scaleFactor)));

  const firstPageBodyMm = Math.max(
    textLineHeightMm * 3,
    contentHeightMm - sheetChromeMm - headerReserveMm - firstPageIntroMm - signatureAndFooterMm
  );
  const followingPageBodyMm = Math.max(
    textLineHeightMm * 4,
    contentHeightMm - sheetChromeMm - headerReserveMm - continuationBannerMm - followingFooterMm
  );

  const firstPageTextLines = Math.max(4, Math.floor(firstPageBodyMm / textLineHeightMm));
  const followingPageTextLines = Math.max(6, Math.floor(followingPageBodyMm / textLineHeightMm));

  const firstPageTableRows = Math.max(
    3,
    Math.floor((firstPageBodyMm - tableHeaderReserveMm) / tableRowHeightMm)
  );
  const followingPageTableRows = Math.max(
    4,
    Math.floor((followingPageBodyMm - tableHeaderReserveMm) / tableRowHeightMm)
  );

  return {
    format,
    contentWidthMm,
    contentHeightMm,
    maxCharsPerLine,
    firstPageTextLines,
    followingPageTextLines,
    firstPageTableRows,
    followingPageTableRows,
  };
}

/**
 * Wraps a logical paragraph into physical display lines without breaking words mid-token
 * unless a single unbroken token exceeds maxCharsPerLine.
 */
export function wrapParagraphLines(paragraph: string, maxCharsPerLine: number): string[] {
  const limit = Math.max(12, maxCharsPerLine);
  const trimmed = paragraph.replace(/\s+$/g, '');
  if (!trimmed) return [''];

  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      if (word.length <= limit) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += limit) {
          lines.push(word.slice(i, i + limit));
        }
        current = '';
      }
      continue;
    }

    if (current.length + 1 + word.length <= limit) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (word.length <= limit) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += limit) {
          const chunk = word.slice(i, i + limit);
          if (i + limit < word.length) {
            lines.push(chunk);
          } else {
            current = chunk;
          }
        }
      }
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

/**
 * Expands multi-paragraph raw text into visual wrapped lines preserving explicit blank lines.
 */
export function expandTextToDisplayLines(text: string, maxCharsPerLine: number): string[] {
  const normalized = text.replace(/\r\n/g, '\n');
  const rawParagraphs = normalized.split('\n');
  const displayLines: string[] = [];

  for (const rawLine of rawParagraphs) {
    if (rawLine.trim() === '') {
      displayLines.push('');
    } else {
      displayLines.push(...wrapParagraphLines(rawLine, maxCharsPerLine));
    }
  }

  return displayLines;
}

/**
 * Paginates plain multi-paragraph text into fixed-capacity text slices, one per page.
 * Trims leading/trailing blank lines on page boundaries and guarantees at least 1 page.
 */
export function paginateTextBody(
  text: string,
  maxCharsPerLine: number,
  firstPageMaxLines: number,
  followingPageMaxLines: number
): PaginatedPage<string>[] {
  const allLines = expandTextToDisplayLines(text, maxCharsPerLine);
  if (allLines.length === 0 || (allLines.length === 1 && allLines[0] === '')) {
    return [
      {
        pageNumber: 1,
        totalPages: 1,
        isFirstPage: true,
        isLastPage: true,
        content: text,
      },
    ];
  }

  const pageChunks: string[] = [];
  let cursor = 0;

  while (cursor < allLines.length) {
    // Skip redundant leading blank lines at the start of continuation pages
    if (pageChunks.length > 0) {
      while (cursor < allLines.length && allLines[cursor] === '') {
        cursor += 1;
      }
      if (cursor >= allLines.length) break;
    }

    const capacity = Math.max(
      1,
      pageChunks.length === 0 ? firstPageMaxLines : followingPageMaxLines
    );
    const slice = allLines.slice(cursor, cursor + capacity);
    while (slice.length > 0 && slice[slice.length - 1] === '') {
      slice.pop();
    }
    pageChunks.push(slice.join('\n'));
    cursor += capacity;
  }

  if (pageChunks.length === 0) {
    pageChunks.push('');
  }

  const totalPages = pageChunks.length;
  return pageChunks.map((content, index) => ({
    pageNumber: index + 1,
    totalPages,
    isFirstPage: index === 0,
    isLastPage: index === totalPages - 1,
    content,
  }));
}

/**
 * Paginates structured document sections (e.g., Minutes: Attendees + Decisions + Next Actions,
 * or Administrative Decision: Preamble + Articles) across fixed-capacity pages without losing sections.
 */
export function paginateSections(
  sections: TextSectionInput[],
  maxCharsPerLine: number,
  firstPageMaxLines: number,
  followingPageMaxLines: number
): PaginatedPage<PaginatedSectionSlice[]>[] {
  const nonEmpty = sections.filter((s) => s.text.trim().length > 0);
  if (nonEmpty.length === 0) {
    return [
      {
        pageNumber: 1,
        totalPages: 1,
        isFirstPage: true,
        isLastPage: true,
        content: [],
      },
    ];
  }

  const pages: PaginatedSectionSlice[][] = [[]];
  const getPageCapacity = (pageIdx: number) =>
    Math.max(3, pageIdx === 0 ? firstPageMaxLines : followingPageMaxLines);

  let currentPageIdx = 0;
  let remainingLines = getPageCapacity(0);

  for (const section of nonEmpty) {
    const titleCost = section.title ? 2 : 0;
    const lines = expandTextToDisplayLines(section.text, maxCharsPerLine);
    let lineOffset = 0;
    let partIndex = 0;

    while (lineOffset < lines.length) {
      while (lineOffset < lines.length && lines[lineOffset] === '') {
        lineOffset += 1;
      }
      if (lineOffset >= lines.length) break;

      // Ensure at least header + 2 content lines fit before starting a section on current page
      const minNeededToStart = titleCost + Math.min(2, lines.length - lineOffset);
      if (remainingLines < minNeededToStart && pages[currentPageIdx].length > 0) {
        currentPageIdx += 1;
        pages.push([]);
        remainingLines = getPageCapacity(currentPageIdx);
      }

      const availableForText = Math.max(1, remainingLines - titleCost);
      const takeCount = Math.min(availableForText, lines.length - lineOffset);
      const sliceLines = lines.slice(lineOffset, lineOffset + takeCount);
      while (sliceLines.length > 0 && sliceLines[sliceLines.length - 1] === '') {
        sliceLines.pop();
      }

      if (sliceLines.length > 0) {
        pages[currentPageIdx].push({
          id: partIndex === 0 ? section.id : `${section.id}-cont-${partIndex}`,
          title: partIndex === 0 ? section.title : section.title,
          continuationLabel: partIndex > 0 ? '(تابع)' : undefined,
          text: sliceLines.join('\n'),
          variant: section.variant,
        });
      }

      lineOffset += takeCount;
      partIndex += 1;
      remainingLines -= titleCost + takeCount + 1;

      if (lineOffset < lines.length && remainingLines <= titleCost + 1) {
        currentPageIdx += 1;
        pages.push([]);
        remainingLines = getPageCapacity(currentPageIdx);
      }
    }
  }

  // If the last page only contains zero items (safety guard), remove it
  while (pages.length > 1 && pages[pages.length - 1].length === 0) {
    pages.pop();
  }

  const totalPages = pages.length;
  return pages.map((content, index) => ({
    pageNumber: index + 1,
    totalPages,
    isFirstPage: index === 0,
    isLastPage: index === totalPages - 1,
    content,
  }));
}

/**
 * Paginates table rows cleanly across pages while tracking the 0-based `startIndex`
 * and reserving rows on the final page when needed so totals & 3-column signatures
 * never collide or clip at the bottom of the last fixed page.
 */
export function paginateTableRows<T>(
  rows: readonly T[],
  firstPageCapacity: number,
  followingPageCapacity: number,
  options?: {
    lastPageReserveRows?: number;
  }
): TablePageSlice<T>[] {
  if (rows.length === 0) {
    return [
      {
        pageNumber: 1,
        totalPages: 1,
        isFirstPage: true,
        isLastPage: true,
        startIndex: 0,
        rows: [],
      },
    ];
  }

  const reserve = Math.max(0, options?.lastPageReserveRows ?? 0);
  const chunks: { startIndex: number; rows: T[] }[] = [];
  let cursor = 0;

  while (cursor < rows.length) {
    const isFirst = chunks.length === 0;
    const baseCap = Math.max(1, isFirst ? firstPageCapacity : followingPageCapacity);
    const remaining = rows.length - cursor;

    // On a potential final chunk, ensure room remains for totals/signatures if reserve > 0
    const safeLastCap = reserve > 0 ? Math.max(1, baseCap - reserve) : baseCap;
    let take: number;
    if (remaining <= safeLastCap) {
      take = remaining;
    } else if (remaining <= baseCap && reserve > 0) {
      take = safeLastCap;
    } else {
      take = Math.min(baseCap, remaining);
    }

    const slice = rows.slice(cursor, cursor + take);
    chunks.push({ startIndex: cursor, rows: slice });
    cursor += take;
  }

  const totalPages = chunks.length;
  return chunks.map((chunk, index) => ({
    pageNumber: index + 1,
    totalPages,
    isFirstPage: index === 0,
    isLastPage: index === totalPages - 1,
    startIndex: chunk.startIndex,
    rows: chunk.rows,
  }));
}

/**
 * Splits any heterogeneous list (committees, departments, task forces) into fixed chunks per page
 * without silently slicing off overflow items.
 */
export function paginateListChunks<T>(items: readonly T[], itemsPerPage: number): T[][] {
  if (items.length === 0) return [[]];
  const cap = Math.max(1, itemsPerPage);
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += cap) {
    pages.push(items.slice(i, i + cap));
  }
  return pages;
}

/**
 * Quick real-time line & page estimator for editor textareas so authors see how many
 * fixed pages their draft will produce while typing.
 */
export function estimateTextPaginationStats(
  text: string,
  maxCharsPerLine: number,
  firstPageMaxLines: number,
  followingPageMaxLines: number
): { lineCount: number; pageCount: number; lastPageFillPercent: number } {
  const lines = expandTextToDisplayLines(text, maxCharsPerLine);
  const pages = paginateTextBody(text, maxCharsPerLine, firstPageMaxLines, followingPageMaxLines);
  const lastPageLines = pages.length > 0 ? expandTextToDisplayLines(pages[pages.length - 1].content, maxCharsPerLine).length : 0;
  const lastCap = Math.max(1, pages.length <= 1 ? firstPageMaxLines : followingPageMaxLines);
  return {
    lineCount: lines.length,
    pageCount: pages.length,
    lastPageFillPercent: Math.min(100, Math.round((lastPageLines / lastCap) * 100)),
  };
}
