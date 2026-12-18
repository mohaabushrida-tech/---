import { buildCardSerialQrPayload } from './cardVerification';
import { generateQrMatrix } from './metrics';

export type PrintFormatId =
  | 'a4-portrait'
  | 'a4-landscape'
  | 'a5-portrait'
  | 'a5-landscape'
  | 'a3-portrait'
  | 'a3-landscape'
  | 'letter-portrait'
  | 'cr80-card'
  | 'cr80-sheet'
  | 'dl-envelope'
  | 'custom-mm';

export interface CustomPrintDimensions {
  widthMm?: number;
  heightMm?: number;
  marginMm?: number;
  scalePercent?: number;
  orientation?: 'portrait' | 'landscape';
}

export interface PrintFormatSpec {
  id: PrintFormatId;
  shortName: string;
  label: string;
  widthMm: number;
  heightMm: number;
  defaultMarginMm: number;
  dimensionsLabel: string;
  pageCssSize: string;
  pageCssMargin: string;
  description: string;
  category: 'paper' | 'card' | 'envelope';
}

export const PRINT_FORMAT_SPECS: Record<PrintFormatId, PrintFormatSpec> = {
  'a4-portrait': {
    id: 'a4-portrait',
    shortName: 'A4 عمودي',
    label: 'ورقة رسمية A4 عمودي',
    widthMm: 210,
    heightMm: 297,
    defaultMarginMm: 12,
    dimensionsLabel: '210 × 297 مم',
    pageCssSize: '210mm 297mm',
    pageCssMargin: '12mm',
    description: 'للترويسات الرسمية، محاضر الاجتماعات، القرارات الإدارية، طلبات الميزانية، وكشوف الحضور.',
    category: 'paper',
  },
  'a4-landscape': {
    id: 'a4-landscape',
    shortName: 'A4 أفقي',
    label: 'ورقة رسمية A4 أفقي',
    widthMm: 297,
    heightMm: 210,
    defaultMarginMm: 10,
    dimensionsLabel: '297 × 210 مم',
    pageCssSize: '297mm 210mm',
    pageCssMargin: '10mm',
    description: 'لشهادات الشكر والتقدير، الجداول العريضة، وبروفات اللافتات الأفقية.',
    category: 'paper',
  },
  'a5-portrait': {
    id: 'a5-portrait',
    shortName: 'A5 عمودي',
    label: 'ورقة مذكرة / دعوة A5 عمودي',
    widthMm: 148,
    heightMm: 210,
    defaultMarginMm: 10,
    dimensionsLabel: '148 × 210 مم',
    pageCssSize: '148mm 210mm',
    pageCssMargin: '10mm',
    description: 'للدعوات الرسمية، المذكرات المختصرة، وكتيبات البرامج والفعاليات.',
    category: 'paper',
  },
  'a5-landscape': {
    id: 'a5-landscape',
    shortName: 'A5 أفقي',
    label: 'بطاقة / دعوة A5 أفقي',
    widthMm: 210,
    heightMm: 148,
    defaultMarginMm: 8,
    dimensionsLabel: '210 × 148 مم',
    pageCssSize: '210mm 148mm',
    pageCssMargin: '8mm',
    description: 'للبطاقات التذكارية والدعوات العرضية وبطاقات الطاولات.',
    category: 'paper',
  },
  'a3-portrait': {
    id: 'a3-portrait',
    shortName: 'A3 عمودي',
    label: 'بوستر / ملصق جداري A3 عمودي',
    widthMm: 297,
    heightMm: 420,
    defaultMarginMm: 12,
    dimensionsLabel: '297 × 420 مم',
    pageCssSize: '297mm 420mm',
    pageCssMargin: '12mm',
    description: 'للملصقات الإعلانية الجدارية، مخططات الفعاليات، وبروفات Roll-up الكبيرة.',
    category: 'paper',
  },
  'a3-landscape': {
    id: 'a3-landscape',
    shortName: 'A3 أفقي',
    label: 'لوحة / مخطط A3 أفقي',
    widthMm: 420,
    heightMm: 297,
    defaultMarginMm: 12,
    dimensionsLabel: '420 × 297 مم',
    pageCssSize: '420mm 297mm',
    pageCssMargin: '12mm',
    description: 'لبروفات خلفيات المسرح والبنرات العريضة والهياكل التنظيمية.',
    category: 'paper',
  },
  'letter-portrait': {
    id: 'letter-portrait',
    shortName: 'Letter عمودي',
    label: 'ورقة قياسية US Letter',
    widthMm: 215.9,
    heightMm: 279.4,
    defaultMarginMm: 12,
    dimensionsLabel: '215.9 × 279.4 مم',
    pageCssSize: '215.9mm 279.4mm',
    pageCssMargin: '12mm',
    description: 'للمراسلات الدولية والنماذج المعتمدة على مقاس Letter.',
    category: 'paper',
  },
  'cr80-card': {
    id: 'cr80-card',
    shortName: 'CR80 فعلي',
    label: 'بطاقة PVC بحجمها الفعلي (CR80)',
    widthMm: 85.6,
    heightMm: 54,
    defaultMarginMm: 0,
    dimensionsLabel: '85.6 × 54 مم',
    pageCssSize: '85.6mm 54mm',
    pageCssMargin: '0mm',
    description: 'مقاس طابعات البطاقات البلاستيكية المباشرة دون أي هوامش زائدة.',
    category: 'card',
  },
  'cr80-sheet': {
    id: 'cr80-sheet',
    shortName: 'شيت بطاقات A4',
    label: 'شيت بطاقات مجمع على A4',
    widthMm: 210,
    heightMm: 297,
    defaultMarginMm: 10,
    dimensionsLabel: '210 × 297 مم (شبكة بطاقات)',
    pageCssSize: '210mm 297mm',
    pageCssMargin: '10mm',
    description: 'طباعة بطاقة أو عدة بطاقات بمقاس 85.6×54 مم على ورقة A4 عادية جاهزة للقص.',
    category: 'card',
  },
  'dl-envelope': {
    id: 'dl-envelope',
    shortName: 'ظرف DL',
    label: 'ظرف المراسلات الرسمي (DL)',
    widthMm: 220,
    heightMm: 110,
    defaultMarginMm: 5,
    dimensionsLabel: '220 × 110 مم',
    pageCssSize: '220mm 110mm',
    pageCssMargin: '5mm',
    description: 'مقاس الظرف الرسمي للمراسلات الخارجية الموجهة لعمادة الكلية والجامعة.',
    category: 'envelope',
  },
  'custom-mm': {
    id: 'custom-mm',
    shortName: 'مقاس مخصص',
    label: 'ورقة بمقاس مخصص (مم)',
    widthMm: 210,
    heightMm: 297,
    defaultMarginMm: 12,
    dimensionsLabel: 'أبعاد حرة بالمليمتر',
    pageCssSize: '210mm 297mm',
    pageCssMargin: '12mm',
    description: 'تحديد العرض والارتفاع والهامش يدوياً بالمليمتر ونسبة تكبير المحتوى.',
    category: 'paper',
  },
};

export const OFFICIAL_PAPER_FORMATS: PrintFormatId[] = [
  'a4-portrait',
  'a4-landscape',
  'a5-portrait',
  'a5-landscape',
  'a3-portrait',
  'a3-landscape',
  'letter-portrait',
  'custom-mm',
];

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export interface ResolvedPrintSettings {
  format: PrintFormatId;
  paperName: string;
  shortName: string;
  widthMm: number;
  heightMm: number;
  marginMm: number;
  scalePercent: number;
  orientation: 'portrait' | 'landscape';
  dimensionsLabel: string;
}

export function resolvePrintSettings(
  format: PrintFormatId,
  custom?: CustomPrintDimensions
): ResolvedPrintSettings {
  const spec = PRINT_FORMAT_SPECS[format] ?? PRINT_FORMAT_SPECS['a4-portrait'];
  const baseWidth =
    format === 'custom-mm' && custom?.widthMm !== undefined
      ? clampNumber(custom.widthMm, 50, 1200)
      : custom?.widthMm !== undefined && custom.widthMm > 0
        ? clampNumber(custom.widthMm, 50, 1200)
        : spec.widthMm;

  const baseHeight =
    format === 'custom-mm' && custom?.heightMm !== undefined
      ? clampNumber(custom.heightMm, 50, 1200)
      : custom?.heightMm !== undefined && custom.heightMm > 0
        ? clampNumber(custom.heightMm, 50, 1200)
        : spec.heightMm;

  const naturalOrientation: 'portrait' | 'landscape' =
    baseWidth > baseHeight ? 'landscape' : 'portrait';
  const orientation = custom?.orientation ?? naturalOrientation;

  let widthMm = baseWidth;
  let heightMm = baseHeight;
  if (custom?.orientation && naturalOrientation !== custom.orientation) {
    widthMm = baseHeight;
    heightMm = baseWidth;
  }

  const marginMm =
    custom?.marginMm !== undefined
      ? clampNumber(custom.marginMm, 0, 45)
      : spec.defaultMarginMm;

  const scalePercent =
    custom?.scalePercent !== undefined
      ? clampNumber(custom.scalePercent, 60, 130)
      : 100;

  const widthText = Number.isInteger(widthMm) ? String(widthMm) : widthMm.toFixed(1);
  const heightText = Number.isInteger(heightMm) ? String(heightMm) : heightMm.toFixed(1);
  const dimensionsLabel = `${widthText} × ${heightText} مم`;

  return {
    format,
    paperName:
      format === 'custom-mm'
        ? `مقاس مخصص (${dimensionsLabel})`
        : spec.label,
    shortName: format === 'custom-mm' ? `مخصص ${widthText}×${heightText}` : spec.shortName,
    widthMm,
    heightMm,
    marginMm,
    scalePercent,
    orientation,
    dimensionsLabel,
  };
}

export function computePrintableContentHeightMm(
  format: PrintFormatId,
  custom?: CustomPrintDimensions
): number {
  const resolved = resolvePrintSettings(format, custom);
  const net = resolved.heightMm - resolved.marginMm * 2;
  return Math.max(40, Math.round(net * 10) / 10);
}

export function computePrintableContentWidthMm(
  format: PrintFormatId,
  custom?: CustomPrintDimensions
): number {
  const resolved = resolvePrintSettings(format, custom);
  const net = resolved.widthMm - resolved.marginMm * 2;
  return Math.max(40, Math.round(net * 10) / 10);
}

export function computePaperAspectRatio(
  format: PrintFormatId,
  custom?: CustomPrintDimensions
): number {
  const resolved = resolvePrintSettings(format, custom);
  return resolved.heightMm / Math.max(1, resolved.widthMm);
}

export function buildDynamicPageStyleCss(
  format: PrintFormatId,
  custom?: CustomPrintDimensions
): string {
  const hasCustomOverride =
    Boolean(custom) &&
    (custom?.widthMm !== undefined ||
      custom?.heightMm !== undefined ||
      custom?.marginMm !== undefined ||
      custom?.orientation !== undefined ||
      format === 'custom-mm');

  if (!hasCustomOverride) {
    const spec = PRINT_FORMAT_SPECS[format];
    return `@page { size: ${spec.pageCssSize}; margin: ${spec.pageCssMargin}; }`;
  }

  const resolved = resolvePrintSettings(format, custom);
  return `@page { size: ${resolved.widthMm}mm ${resolved.heightMm}mm; margin: ${resolved.marginMm}mm; }`;
}

const PRINT_HOST_ID = 'itsu-print-host';
const PRINT_STYLE_ID = 'itsu-dynamic-page-style';
const PRINT_WAS_DARK_ATTR = 'data-itsu-print-was-dark';

export function cleanupIsolatedPrintHost(): void {
  if (typeof document === 'undefined') return;
  document.body.classList.remove('itsu-printing-isolated');
  const rootEl = document.documentElement;
  if (rootEl.getAttribute(PRINT_WAS_DARK_ATTR) === 'true') {
    rootEl.classList.add('dark');
    rootEl.removeAttribute(PRINT_WAS_DARK_ATTR);
  }
  const existingHost = document.getElementById(PRINT_HOST_ID);
  if (existingHost) {
    existingHost.remove();
  }
  const existingStyle = document.getElementById(PRINT_STYLE_ID);
  if (existingStyle) {
    existingStyle.remove();
  }
}

function remapClonedSvgIds(rootEl: HTMLElement): void {
  const idElements = rootEl.querySelectorAll('[id]');
  if (idElements.length === 0) return;

  const nonce = `p${Date.now().toString(36)}`;
  const idMap = new Map<string, string>();

  idElements.forEach((el) => {
    const oldId = el.getAttribute('id');
    if (!oldId) return;
    const newId = `${oldId}_${nonce}`;
    idMap.set(oldId, newId);
    el.setAttribute('id', newId);
  });

  if (idMap.size === 0) return;

  const urlAttrs = ['fill', 'stroke', 'filter', 'clip-path', 'mask', 'style'];
  const allEls = [rootEl, ...Array.from(rootEl.querySelectorAll('*'))];

  allEls.forEach((el) => {
    const href = el.getAttribute('href');
    if (href && href.startsWith('#')) {
      const mapped = idMap.get(href.slice(1));
      if (mapped) el.setAttribute('href', `#${mapped}`);
    }

    const xlinkHref = el.getAttribute('xlink:href');
    if (xlinkHref && xlinkHref.startsWith('#')) {
      const mapped = idMap.get(xlinkHref.slice(1));
      if (mapped) el.setAttribute('xlink:href', `#${mapped}`);
    }

    urlAttrs.forEach((attr) => {
      const val = el.getAttribute(attr);
      if (!val || !val.includes('url(#')) return;
      const updated = val.replace(/url\(#([^)]+)\)/g, (full, refId: string) => {
        const mapped = idMap.get(refId);
        return mapped ? `url(#${mapped})` : full;
      });
      if (updated !== val) {
        el.setAttribute(attr, updated);
      }
    });
  });
}

export interface IsolatedPrintOptions {
  inkSaver?: boolean;
  timeoutMs?: number;
}

export function triggerIsolatedPrint(
  sourceElement: HTMLElement | null,
  format: PrintFormatId,
  custom?: CustomPrintDimensions,
  options?: IsolatedPrintOptions
): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined' || !sourceElement) {
    return false;
  }

  cleanupIsolatedPrintHost();

  const resolved = resolvePrintSettings(format, custom);
  const contentHeightMm = computePrintableContentHeightMm(format, custom);
  const contentWidthMm = computePrintableContentWidthMm(format, custom);

  const styleEl = document.createElement('style');
  styleEl.id = PRINT_STYLE_ID;
  styleEl.textContent = buildDynamicPageStyleCss(format, custom);
  document.head.appendChild(styleEl);

  const host = document.createElement('div');
  host.id = PRINT_HOST_ID;
  host.setAttribute('data-print-format', format);
  host.setAttribute('data-paper-dimensions', resolved.dimensionsLabel);
  host.setAttribute('data-ink-saver', options?.inkSaver ? 'true' : 'false');
  host.style.setProperty('--itsu-print-width-mm', `${resolved.widthMm}mm`);
  host.style.setProperty('--itsu-print-height-mm', `${resolved.heightMm}mm`);
  host.style.setProperty('--itsu-print-margin-mm', `${resolved.marginMm}mm`);
  host.style.setProperty('--itsu-print-content-width', `${contentWidthMm}mm`);
  host.style.setProperty('--itsu-print-content-height', `${contentHeightMm}mm`);
  host.style.setProperty('--itsu-print-scale-percent', `${resolved.scalePercent}%`);

  const clone = sourceElement.cloneNode(true) as HTMLElement;
  clone.classList.remove('hidden', 'print:hidden');
  clone.querySelectorAll('.print\\:hidden').forEach((node) => node.remove());
  clone.style.maxHeight = 'none';
  clone.style.transform = 'none';
  clone.style.width = '';
  if (
    !clone.classList.contains('itsu-cr80-card-surface') &&
    !clone.querySelector('.itsu-cr80-card-surface')
  ) {
    clone.style.overflow = 'visible';
  }
  clone.style.boxSizing = 'border-box';
  const usesFixedPages =
    clone.classList.contains('itsu-print-pages-stack') ||
    clone.classList.contains('itsu-fixed-page') ||
    clone.classList.contains('itsu-certificate-sheet') ||
    Boolean(clone.querySelector('.itsu-fixed-page, .itsu-certificate-sheet'));
  if (resolved.scalePercent !== 100 && !usesFixedPages) {
    clone.style.zoom = `${resolved.scalePercent}%`;
  }
  remapClonedSvgIds(clone);

  host.appendChild(clone);
  document.body.appendChild(host);
  const rootEl = document.documentElement;
  if (rootEl.classList.contains('dark')) {
    rootEl.setAttribute(PRINT_WAS_DARK_ATTR, 'true');
    rootEl.classList.remove('dark');
  } else {
    rootEl.removeAttribute(PRINT_WAS_DARK_ATTR);
  }
  document.body.classList.add('itsu-printing-isolated');

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    window.removeEventListener('afterprint', cleanup);
    cleanupIsolatedPrintHost();
  };

  window.addEventListener('afterprint', cleanup);
  window.setTimeout(cleanup, Math.max(60000, options?.timeoutMs ?? 300000));

  window.requestAnimationFrame(() => {
    window.print();
  });

  return true;
}

/**
 * Pure scale helper for responsive screen preview on both narrow phones (320-430px)
 * and wide desktop viewports so a physical sheet canvas never causes horizontal blowout.
 */
export function computeCr80PreviewScale(containerWidthPx: number, maxScale = 1.08): number {
  if (!Number.isFinite(containerWidthPx) || containerWidthPx <= 0) return 1;
  return Math.min(maxScale, Math.max(0.55, Math.round((containerWidthPx / 324) * 1000) / 1000));
}

export function computeResponsivePreviewScale(
  availableWidthPx: number,
  physicalWidthPx: number,
  maxDesktopScale = 1.0
): number {
  if (!Number.isFinite(availableWidthPx) || !Number.isFinite(physicalWidthPx) || physicalWidthPx <= 0) {
    return 1;
  }
  if (availableWidthPx <= 0) return 0.4;
  const fitRatio = availableWidthPx / physicalWidthPx;
  return Math.min(maxDesktopScale, Math.max(0.22, Math.round(fitRatio * 1000) / 1000));
}

/**
 * Computes source crop rectangle matching CSS `object-fit: cover` so portrait photos
 * of any aspect ratio never appear squished or stretched on Canvas exports.
 */
export function computeCoverCropRect(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number
): { sx: number; sy: number; sw: number; sh: number } {
  if (srcWidth <= 0 || srcHeight <= 0 || dstWidth <= 0 || dstHeight <= 0) {
    return { sx: 0, sy: 0, sw: Math.max(1, srcWidth), sh: Math.max(1, srcHeight) };
  }
  const srcRatio = srcWidth / srcHeight;
  const dstRatio = dstWidth / dstHeight;

  if (srcRatio > dstRatio) {
    // Source is wider -> crop horizontally centered
    const sw = srcHeight * dstRatio;
    const sx = (srcWidth - sw) / 2;
    return { sx, sy: 0, sw, sh: srcHeight };
  }
  // Source is taller -> crop vertically biased slightly toward top (faces)
  const sh = srcWidth / dstRatio;
  const sy = (srcHeight - sh) * 0.25;
  return { sx: 0, sy, sw: srcWidth, sh };
}

export type CardPrinterFeedMode = 'auto-duplex' | 'fronts-only' | 'backs-only';

export interface CardBatchFaceItem<T> {
  item: T;
  face: 'front' | 'back';
  index: number;
}

/**
 * Orders CR80 card faces for either Auto-Duplex PVC printers (F1, B1, F2, B2...)
 * or Single-Sided Manual Flip PVC printers (all Fronts 1..N, then all Backs either 1..N or N..1).
 */
export function buildCardBatchPrintSequence<T>(
  items: readonly T[],
  mode: CardPrinterFeedMode,
  reverseBackOrder = false
): CardBatchFaceItem<T>[] {
  if (items.length === 0) return [];
  if (mode === 'fronts-only') {
    return items.map((item, index) => ({ item, face: 'front', index }));
  }
  if (mode === 'backs-only') {
    const ordered = reverseBackOrder ? [...items].reverse() : [...items];
    return ordered.map((item, index) => ({ item, face: 'back', index }));
  }
  const result: CardBatchFaceItem<T>[] = [];
  items.forEach((item, index) => {
    result.push({ item, face: 'front', index });
    result.push({ item, face: 'back', index });
  });
  return result;
}

export type Cr80SheetLayoutMode = 'front-only' | 'paired-side-by-side' | 'duplex-mirror';

export interface Cr80SheetSlot<T> {
  item: T | null;
  face: 'front' | 'back';
}

export interface Cr80SheetPage<T> {
  sheetNumber: number;
  totalSheets: number;
  sheetKind: 'fronts' | 'backs' | 'paired';
  columns: 2;
  slots: Cr80SheetSlot<T>[];
}

/**
 * Arranges CR80 cards into exact A4 2-column × 4-row cutting sheets (8 slots per A4 page).
 * In `duplex-mirror` mode, emits a Fronts sheet followed by a mirrored Backs sheet
 * (left/right columns swapped on each row) so 2-sided A4 printing aligns Fronts & Backs identically.
 */
export function computeCr80SheetPages<T>(
  items: readonly T[],
  layoutMode: Cr80SheetLayoutMode
): Cr80SheetPage<T>[] {
  if (items.length === 0) return [];

  const rawSheets: Omit<Cr80SheetPage<T>, 'sheetNumber' | 'totalSheets'>[] = [];

  if (layoutMode === 'paired-side-by-side') {
    // 4 members per A4 sheet = 8 faces (each row: Front + Back for the same member)
    const perSheet = 4;
    for (let i = 0; i < items.length; i += perSheet) {
      const slice = items.slice(i, i + perSheet);
      const slots: Cr80SheetSlot<T>[] = [];
      slice.forEach((item) => {
        slots.push({ item, face: 'front' });
        slots.push({ item, face: 'back' });
      });
      rawSheets.push({ sheetKind: 'paired', columns: 2, slots });
    }
  } else if (layoutMode === 'front-only') {
    const perSheet = 8;
    for (let i = 0; i < items.length; i += perSheet) {
      const slice = items.slice(i, i + perSheet);
      rawSheets.push({
        sheetKind: 'fronts',
        columns: 2,
        slots: slice.map((item) => ({ item, face: 'front' })),
      });
    }
  } else {
    // duplex-mirror: Front sheet (col A, col B) + Back sheet (col B, col A per row)
    const perSheet = 8;
    for (let i = 0; i < items.length; i += perSheet) {
      const slice = items.slice(i, i + perSheet);
      const frontSlots: Cr80SheetSlot<T>[] = slice.map((item) => ({ item, face: 'front' }));
      const backSlots: Cr80SheetSlot<T>[] = [];
      for (let r = 0; r < slice.length; r += 2) {
        const rightCell = slice[r] ?? null;
        const leftCell = slice[r + 1] ?? null;
        // Mirror horizontally across the vertical fold axis for RTL A4 duplex alignment
        backSlots.push({ item: leftCell, face: 'back' });
        backSlots.push({ item: rightCell, face: 'back' });
      }
      rawSheets.push({ sheetKind: 'fronts', columns: 2, slots: frontSlots });
      rawSheets.push({ sheetKind: 'backs', columns: 2, slots: backSlots });
    }
  }

  const totalSheets = rawSheets.length;
  return rawSheets.map((sheet, idx) => ({
    ...sheet,
    sheetNumber: idx + 1,
    totalSheets,
  }));
}

export function wrapSvgTextLines(
  text: string,
  maxCharsPerLine: number,
  maxLines = 4
): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  const limit = Math.max(4, maxCharsPerLine);
  const words = normalized.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      if (word.length <= limit) {
        current = word;
      } else {
        current = word.slice(0, limit);
      }
      continue;
    }

    if (current.length + 1 + word.length <= limit) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (lines.length >= maxLines) {
        const lastIndex = lines.length - 1;
        if (!lines[lastIndex].endsWith('…')) {
          lines[lastIndex] = `${lines[lastIndex].slice(0, Math.max(1, limit - 1))}…`;
        }
        return lines;
      }
      current = word.length <= limit ? word : word.slice(0, limit);
    }
  }

  if (current) {
    if (lines.length < maxLines) {
      lines.push(current);
    } else if (lines.length > 0 && !lines[lines.length - 1].endsWith('…')) {
      const last = lines[lines.length - 1];
      lines[lines.length - 1] = `${last.slice(0, Math.max(1, limit - 1))}…`;
    }
  }

  return lines;
}

export function triggerDownloadBlob(filename: string, blob: Blob): void {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function downloadSvgElementAsSvg(svgEl: SVGSVGElement | null, filename: string): boolean {
  if (!svgEl) return false;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const serializer = new XMLSerializer();
  const source = `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`;
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownloadBlob(filename.endsWith('.svg') ? filename : `${filename}.svg`, blob);
  return true;
}

export async function downloadSvgElementAsPng(
  svgEl: SVGSVGElement | null,
  filename: string,
  width: number,
  height: number
): Promise<boolean> {
  if (!svgEl || typeof document === 'undefined') return false;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(clone);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to rasterize SVG'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, width, height);

    let pngBlob: Blob | null = null;
    try {
      pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
    } catch {
      pngBlob = null;
    }

    if (!pngBlob) {
      return downloadSvgElementAsSvg(svgEl, filename);
    }

    triggerDownloadBlob(filename.endsWith('.png') ? filename : `${filename}.png`, pngBlob);
    return true;
  } catch {
    return downloadSvgElementAsSvg(svgEl, filename);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface Cr80CardPngPayload {
  side: 'front' | 'back';
  filename: string;
  fullName: string;
  roleTitle: string;
  department: string;
  studentId: string;
  cardNumber: string;
  academicTerm?: string;
  unionName?: string;
  unionCode?: string;
  universityName?: string;
  email?: string;
  statusLabel?: string;
  photoDataUrl?: string;
  qrValue?: string;
  qrSvgElement?: SVGSVGElement | null;
}

async function waitForCanvasFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 450)),
    ]);
  } catch {
    // Continue gracefully
  }
}

async function rasterizeSvgToImage(svgEl: SVGSVGElement, size: number): Promise<HTMLImageElement | null> {
  try {
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(size));
    clone.setAttribute('height', String(size));
    const serialized = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    try {
      return await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('SVG rasterize failed'));
        img.src = url;
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}

async function loadImageFromUrl(src: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function drawHexLatticeOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strokeStyle: string
): void {
  const r = 34;
  const dx = r * 1.5;
  const dy = Math.sqrt(3) * r;
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1.4;
  for (let col = -1; col <= Math.ceil(width / dx) + 1; col++) {
    for (let row = -1; row <= Math.ceil(height / dy) + 1; row++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i;
        const px = cx + r * Math.cos(angle);
        const py = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function buildAuthenticItsuMarkSvgString(theme: 'light' | 'color', sizePx: number): string {
  const isLight = theme === 'light';
  const primary = '#0F172A';
  const outerFill = isLight ? primary : '#FFFFFF';
  const outerStroke = isLight ? '#FFFFFF' : primary;
  const nodeColor = isLight ? '#FFFFFF' : '#0284C7';
  const circuitColor = isLight ? '#FFFFFF' : primary;
  const chevronPrimary = isLight ? '#FFFFFF' : '#10B981';
  const chevronBevel = isLight ? '#E2E8F0' : '#059669';
  const chevronHalo = isLight ? primary : '#FFFFFF';
  const op = isLight ? '0.9' : '0.82';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 64 64" fill="none">
    <polygon points="32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2" fill="${outerFill}" stroke="${outerStroke}" stroke-width="4.6" stroke-linejoin="round"/>
    <g stroke="${circuitColor}" stroke-width="1.5" stroke-dasharray="2.4 2.0" stroke-linecap="round" stroke-opacity="${op}">
      <line x1="32" y1="15.5" x2="20" y2="24.5"/>
      <line x1="32" y1="15.5" x2="44" y2="24.5"/>
      <line x1="20" y1="24.5" x2="12.5" y2="41"/>
      <line x1="44" y1="24.5" x2="51.5" y2="41"/>
      <line x1="20" y1="24.5" x2="32" y2="46.8"/>
      <line x1="44" y1="24.5" x2="32" y2="46.8"/>
      <line x1="32" y1="46.8" x2="14" y2="43.5"/>
      <line x1="32" y1="46.8" x2="50" y2="43.5"/>
    </g>
    <circle cx="32" cy="15.5" r="2.75" fill="${nodeColor}"/>
    <circle cx="20" cy="24.5" r="2.75" fill="${nodeColor}"/>
    <circle cx="44" cy="24.5" r="2.75" fill="${nodeColor}"/>
    <circle cx="32" cy="46.8" r="2.75" fill="${nodeColor}"/>
    <path d="M11 40.6 L32 22.8 L53 40.6 L53 47.4 L32 30.0 L11 47.4 Z" fill="${chevronHalo}" stroke="${chevronHalo}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M11 40.6 L32 22.8 L53 40.6 L53 46.6 L32 29.4 L11 46.6 Z" fill="${chevronPrimary}" stroke-linejoin="round"/>
    ${!isLight ? `<path d="M11 44.3 L32 27.3 L53 44.3 L53 46.8 L32 29.9 L11 46.8 Z" fill="${chevronBevel}"/>` : ''}
  </svg>`;
}

async function drawRealItsuMarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  theme: 'light' | 'color'
): Promise<void> {
  const size = Math.round(radius * 2.2);
  const svgStr = buildAuthenticItsuMarkSvgString(theme, size);
  try {
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('ItsuMark SVG rasterize failed'));
        image.src = url;
      });
      ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
      return;
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    // Pure vector canvas fallback matching hexagon + upward growth chevron
    const scale = size / 64;
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(32, 4.5);
    ctx.lineTo(56, 18.2);
    ctx.lineTo(56, 45.8);
    ctx.lineTo(32, 59.5);
    ctx.lineTo(8, 45.8);
    ctx.lineTo(8, 18.2);
    ctx.closePath();
    ctx.fillStyle = theme === 'light' ? '#0F172A' : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4.6;
    ctx.strokeStyle = theme === 'light' ? '#FFFFFF' : '#0F172A';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(11, 40.6);
    ctx.lineTo(32, 22.8);
    ctx.lineTo(53, 40.6);
    ctx.lineTo(53, 46.6);
    ctx.lineTo(32, 29.4);
    ctx.lineTo(11, 46.6);
    ctx.closePath();
    ctx.fillStyle = theme === 'light' ? '#FFFFFF' : '#10B981';
    ctx.fill();
    ctx.restore();
  }
}

function drawQrCodeDirectOnCanvas(
  ctx: CanvasRenderingContext2D,
  payloadText: string,
  x: number,
  y: number,
  size: number
): void {
  const matrix = generateQrMatrix(payloadText.trim() || 'ITSU', 21);
  const modules = matrix.length || 21;
  const pad = Math.round(size * 0.06);
  const inner = size - pad * 2;
  const cell = inner / modules;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#0F172A';
  matrix.forEach((row, r) => {
    row.forEach((filled, c) => {
      if (filled) {
        ctx.fillRect(x + pad + c * cell, y + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    });
  });
}

function fitCanvasSingleLineText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startFontSize: number,
  minFontSize: number,
  fontWeight: string,
  fontFamily: string
): { font: string; text: string } {
  const clean = text.trim();
  for (let size = startFontSize; size >= minFontSize; size -= 2) {
    const font = `${fontWeight} ${size}px ${fontFamily}`;
    ctx.font = font;
    if (ctx.measureText(clean).width <= maxWidth) {
      return { font, text: clean };
    }
  }
  const minFont = `${fontWeight} ${minFontSize}px ${fontFamily}`;
  ctx.font = minFont;
  let truncated = clean;
  while (truncated.length > 3 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1).trimEnd();
  }
  return { font: minFont, text: truncated === clean ? clean : `${truncated}…` };
}

function wrapCanvasTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length >= maxLines) {
        return lines;
      }
      current = word;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export async function renderCr80CardCanvas(
  payload: Omit<Cr80CardPngPayload, 'filename'>
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  await waitForCanvasFonts();

  const W = 1011; // 85.6 mm @ 300 DPI
  const H = 638;  // 54.0 mm @ 300 DPI
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.direction = 'rtl';

  const unionName = payload.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const unionCode = payload.unionCode?.trim() || 'ITSU';
  const universityName = payload.universityName?.trim() || 'جامعة سبها';
  const academicTerm = payload.academicTerm?.trim() || '2026 / 2027';
  const email = payload.email?.trim() || 'itsu@fit.sebhau.edu.ly';
  const statusLabel = payload.statusLabel?.trim() || 'بطاقة عضوية رسمية معتمدة';

  if (payload.side === 'front') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    drawHexLatticeOnCanvas(ctx, W, H, 'rgba(2, 132, 199, 0.075)');

    // Top Official Gradient Header Band matching ITSU_CARD_HERO_GRADIENT (150px ~ 48/204 * 638)
    const headerH = 150;
    const grad = ctx.createLinearGradient(0, 0, W, headerH);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.36, '#0C3051');
    grad.addColorStop(0.72, '#0369A1');
    grad.addColorStop(1, '#047857');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, headerH);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, headerH);
    ctx.clip();
    drawHexLatticeOnCanvas(ctx, W, headerH, 'rgba(255, 255, 255, 0.14)');
    ctx.restore();

    // Real ItsuMark Vector Emblem + Header Text
    await drawRealItsuMarkOnCanvas(ctx, W - 70, 75, 36, 'light');

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    const fittedUnion = fitCanvasSingleLineText(ctx, unionName, 540, 29, 20, '800', 'Cairo, sans-serif');
    ctx.font = fittedUnion.font;
    ctx.fillText(fittedUnion.text, W - 126, 68);

    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`${universityName} · ${unionCode}`, W - 126, 108);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6EE7B7';
    ctx.font = 'bold 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(academicTerm, 34, 62);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px "JetBrains Mono", monospace';
    ctx.fillText(payload.cardNumber, 34, 102);
    ctx.direction = 'rtl';

    // 1. Right Column: Photo Frame (48x62 scaled by 3.12 => 150x194px)
    const photoX = W - 186;
    const photoY = 210;
    const photoW = 150;
    const photoH = 194;
    ctx.fillStyle = '#F0F9FF';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 3;
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.strokeRect(photoX, photoY, photoW, photoH);

    if (payload.photoDataUrl) {
      try {
        const photoImg = await loadImageFromUrl(payload.photoDataUrl);
        const crop = computeCoverCropRect(
          photoImg.naturalWidth || photoImg.width,
          photoImg.naturalHeight || photoImg.height,
          photoW,
          photoH
        );
        ctx.save();
        ctx.beginPath();
        ctx.rect(photoX, photoY, photoW, photoH);
        ctx.clip();
        ctx.drawImage(photoImg, crop.sx, crop.sy, crop.sw, crop.sh, photoX, photoY, photoW, photoH);
        ctx.restore();
      } catch {
        await drawRealItsuMarkOnCanvas(ctx, photoX + photoW / 2, photoY + photoH / 2 - 16, 28, 'color');
        ctx.fillStyle = '#0369A1';
        ctx.textAlign = 'center';
        ctx.font = 'bold 18px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText('صورة العضو', photoX + photoW / 2, photoY + photoH - 28);
      }
    } else {
      await drawRealItsuMarkOnCanvas(ctx, photoX + photoW / 2, photoY + photoH / 2 - 16, 28, 'color');
      ctx.fillStyle = '#0369A1';
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('صورة العضو', photoX + photoW / 2, photoY + photoH - 28);
    }

    // 2. Left Column: QR Verification Box + Card Serial (Moved to Front Face!)
    const qrBoxSize = 186;
    const qrBoxX = 34;
    const qrBoxY = 200;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 3;
    ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
    ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

    const resolvedQrPayload =
      payload.qrValue?.trim() || buildCardSerialQrPayload(payload.cardNumber || 'ITSU-2026');
    if (payload.qrSvgElement) {
      const qrImg = await rasterizeSvgToImage(payload.qrSvgElement, qrBoxSize - 20);
      if (qrImg) {
        ctx.drawImage(qrImg, qrBoxX + 10, qrBoxY + 10, qrBoxSize - 20, qrBoxSize - 20);
      } else {
        drawQrCodeDirectOnCanvas(ctx, resolvedQrPayload, qrBoxX + 8, qrBoxY + 8, qrBoxSize - 16);
      }
    } else {
      drawQrCodeDirectOnCanvas(ctx, resolvedQrPayload, qrBoxX + 8, qrBoxY + 8, qrBoxSize - 16);
    }

    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0369A1';
    ctx.font = '800 20px "JetBrains Mono", monospace';
    ctx.fillText(payload.cardNumber, qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize + 30);
    ctx.direction = 'rtl';

    // 3. Center Column: Member Variable Details (strictly bounded between photo and QR)
    const infoRight = photoX - 28;
    const infoLeft = qrBoxX + qrBoxSize + 24;
    const infoMaxW = infoRight - infoLeft;
    ctx.textAlign = 'right';

    ctx.fillStyle = '#0F172A';
    const fittedName = fitCanvasSingleLineText(ctx, payload.fullName, infoMaxW, 36, 24, '800', 'Cairo, sans-serif');
    ctx.font = fittedName.font;
    ctx.fillText(fittedName.text, infoRight, 248);

    ctx.fillStyle = '#0369A1';
    const fittedRole = fitCanvasSingleLineText(
      ctx,
      payload.roleTitle,
      infoMaxW,
      25,
      18,
      '700',
      '"IBM Plex Sans Arabic", sans-serif'
    );
    ctx.font = fittedRole.font;
    ctx.fillText(fittedRole.text, infoRight, 300);

    ctx.fillStyle = '#475569';
    const deptText =
      payload.department.startsWith('قسم') || payload.department.includes('اللجان')
        ? payload.department
        : `قسم ${payload.department}`;
    const fittedDept = fitCanvasSingleLineText(
      ctx,
      deptText,
      infoMaxW,
      23,
      17,
      '600',
      '"IBM Plex Sans Arabic", sans-serif'
    );
    ctx.font = fittedDept.font;
    ctx.fillText(fittedDept.text, infoRight, 346);

    ctx.fillStyle = '#0F172A';
    const idText = payload.studentId.includes(':') ? payload.studentId : `القيد: ${payload.studentId}`;
    const fittedId = fitCanvasSingleLineText(
      ctx,
      idText,
      infoMaxW,
      22,
      17,
      '700',
      '"JetBrains Mono", "IBM Plex Sans Arabic", sans-serif'
    );
    ctx.font = fittedId.font;
    ctx.fillText(fittedId.text, infoRight, 396);

    // Bottom Gradient Footer Strip (68px)
    const footerH = 68;
    const fGrad = ctx.createLinearGradient(0, H - footerH, W, H - footerH);
    fGrad.addColorStop(0, '#047857');
    fGrad.addColorStop(0.48, '#0369A1');
    fGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = fGrad;
    ctx.fillRect(0, H - footerH, W, footerH);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#D1FAE5';
    ctx.font = 'bold 21px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(statusLabel, W - 34, H - 26);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(email, 34, H - 26);
    ctx.direction = 'rtl';
  } else {
    // 100% UNIFORM INSTITUTIONAL BACK FACE (Zero per-member data or QR)
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.34, '#0C3051');
    grad.addColorStop(0.72, '#0369A1');
    grad.addColorStop(1, '#047857');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    drawHexLatticeOnCanvas(ctx, W, H, 'rgba(255, 255, 255, 0.13)');

    // Corner watermark emblem
    ctx.save();
    ctx.globalAlpha = 0.09;
    await drawRealItsuMarkOnCanvas(ctx, 110, H - 100, 128, 'light');
    ctx.restore();

    await drawRealItsuMarkOnCanvas(ctx, W - 66, 70, 34, 'light');

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    const fittedBackUnion = fitCanvasSingleLineText(ctx, unionName, 620, 29, 21, '800', 'Cairo, sans-serif');
    ctx.font = fittedBackUnion.font;
    ctx.fillText(fittedBackUnion.text, W - 118, 66);

    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`${universityName} · الهوية المؤسسية المعتمدة · التحقق من الأمام`, W - 118, 102);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.fillRect(36, 42, 116, 46);
    ctx.strokeRect(36, 42, 116, 46);
    ctx.fillStyle = '#6EE7B7';
    ctx.font = 'bold 21px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(unionCode, 94, 72);
    ctx.direction = 'rtl';

    // Divider line under header
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(36, 134, W - 72, 2);

    // Translucent Institutional Guidelines Panel
    const boxX = 36;
    const boxY = 172;
    const boxW = W - 72;
    const boxH = 342;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    const textRight = boxX + boxW - 32;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '800 25px Cairo, sans-serif';
    ctx.fillText('ضوابط وتعليمات البطاقة الرسمية الموحّدة', textRight, boxY + 52);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 21px "IBM Plex Sans Arabic", sans-serif';
    const bullets = [
      `• هذه البطاقة وثيقة رسمية مملوكة لـ ${unionName}.`,
      '• تُبرز لإثبات الصفة الطلابية وحضور الفعاليات والمجالس الرسمية.',
      '• للتحقق الفوري من الصلاحية يُمسح رمز QR المطبوع على الوجه الأمامي.',
    ];
    let yCursor = boxY + 114;
    bullets.forEach((line) => {
      const wrapped = wrapCanvasTextToWidth(ctx, line, boxW - 64, 2);
      wrapped.forEach((wLine) => {
        ctx.fillText(wLine, textRight, yCursor);
        yCursor += 42;
      });
      yCursor += 8;
    });

    // Uniform Footer
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(36, H - 84, W - 72, 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('يُرجى تسليمها لأمانة الاتحاد عند العثور عليها', W - 36, H - 34);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(email, 36, H - 34);
    ctx.direction = 'rtl';
  }

  return canvas;
}

export async function downloadCr80CardPng(payload: Cr80CardPngPayload): Promise<boolean> {
  const canvas = await renderCr80CardCanvas(payload);
  if (!canvas) return false;

  const pngBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!pngBlob) return false;
  triggerDownloadBlob(
    payload.filename.endsWith('.png') ? payload.filename : `${payload.filename}.png`,
    pngBlob
  );
  return true;
}

export interface CertificatePngPayload {
  filename: string;
  orientation: 'landscape' | 'portrait';
  styleVariant: 'classic' | 'modern' | 'minimal';
  unionName: string;
  unionCode: string;
  institution: string;
  university: string;
  recipientName: string;
  roleReason: string;
  eventTitle: string;
  committeeName: string;
  presidentName?: string;
  secondSignerTitle: string;
  dateLabel: string;
  certCode: string;
  qrSvgElement?: SVGSVGElement | null;
}

export async function downloadCertificatePng(payload: CertificatePngPayload): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  await waitForCanvasFonts();

  const isLandscape = payload.orientation === 'landscape';
  const W = isLandscape ? 1754 : 1240; // Crisp 150 DPI A4 PNG
  const H = isLandscape ? 1240 : 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  if (payload.styleVariant === 'modern') {
    drawHexLatticeOnCanvas(ctx, W, H, 'rgba(2, 132, 199, 0.06)');
    const topBar = ctx.createLinearGradient(0, 0, W, 0);
    topBar.addColorStop(0, '#0F172A');
    topBar.addColorStop(0.5, '#0284C7');
    topBar.addColorStop(1, '#047857');
    ctx.fillStyle = topBar;
    ctx.fillRect(36, 36, W - 72, 14);
  }

  // Outer Frame
  ctx.strokeStyle =
    payload.styleVariant === 'classic'
      ? '#0F172A'
      : payload.styleVariant === 'modern'
        ? '#0284C7'
        : '#475569';
  ctx.lineWidth = payload.styleVariant === 'minimal' ? 4 : 8;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.strokeStyle =
    payload.styleVariant === 'classic' ? '#B45309' : 'rgba(2, 132, 199, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  // Header
  await drawRealItsuMarkOnCanvas(ctx, W - 124, 138, 42, 'color');
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 30px Cairo, sans-serif';
  ctx.fillText(payload.unionName, W - 186, 130);
  ctx.fillStyle = '#0369A1';
  ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${payload.institution} · ${payload.university}`, W - 186, 168);

  // QR & Code on left
  if (payload.qrSvgElement) {
    const qrImg = await rasterizeSvgToImage(payload.qrSvgElement, 96);
    if (qrImg) ctx.drawImage(qrImg, 90, 92, 96, 96);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0369A1';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillText(payload.certCode, 200, 132);
  ctx.fillStyle = '#475569';
  ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(payload.dateLabel, 200, 164);

  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(88, 224, W - 176, 2);

  // Center Body
  const centerX = W / 2;
  const centerY = H * 0.5;
  ctx.textAlign = 'center';

  ctx.fillStyle = '#0369A1';
  ctx.font = '700 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${payload.university} · ${payload.institution}`, centerX, centerY - (isLandscape ? 210 : 280));

  ctx.fillStyle = '#0F172A';
  ctx.font = `800 ${isLandscape ? 58 : 64}px Cairo, sans-serif`;
  ctx.fillText('شهادة شكر وتقدير', centerX, centerY - (isLandscape ? 135 : 190));

  ctx.fillStyle = payload.styleVariant === 'classic' ? '#B45309' : '#0284C7';
  ctx.fillRect(centerX - 90, centerY - (isLandscape ? 102 : 148), 180, 6);

  ctx.fillStyle = '#475569';
  ctx.font = '600 27px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`يتقدم ${payload.unionName} بخالص الشكر والتقدير إلى:`, centerX, centerY - (isLandscape ? 42 : 74));

  // Auto-fit Recipient Name
  const nameFit = fitCanvasSingleLineText(
    ctx,
    payload.recipientName,
    W - 240,
    isLandscape ? 66 : 62,
    38,
    '800',
    'Cairo, sans-serif'
  );
  ctx.fillStyle = '#0F172A';
  ctx.font = nameFit.font;
  ctx.fillText(nameFit.text, centerX, centerY + (isLandscape ? 48 : 34));

  ctx.fillStyle = 'rgba(2, 132, 199, 0.35)';
  ctx.fillRect(centerX - 280, centerY + (isLandscape ? 72 : 62), 560, 3);

  // Reason + Event multi-line wrap
  const reasonFull = `${payload.roleReason} ضمن فعاليات «${payload.eventTitle}»، متمنين له دوام التوفيق والتميز الأكاديمي.`;
  ctx.fillStyle = '#1E293B';
  ctx.font = '500 27px "IBM Plex Sans Arabic", sans-serif';
  const wrappedReason = wrapCanvasTextToWidth(ctx, reasonFull, W - 260, 4);
  let yReason = centerY + (isLandscape ? 130 : 134);
  wrappedReason.forEach((line) => {
    ctx.fillText(line, centerX, yReason);
    yReason += 44;
  });

  if (payload.committeeName) {
    ctx.fillStyle = '#047857';
    ctx.font = '700 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`الجهة الموصية بالإصدار: ${payload.committeeName}`, centerX, yReason + 28);
  }

  // Footer Signatures
  const footerY = H - 180;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(88, footerY - 36, W - 176, 2);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 23px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('رئيس اتحاد الطلبة', W - 104, footerY);
  if (payload.presidentName?.trim()) {
    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(payload.presidentName, W - 104, footerY + 34);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(payload.university, centerX, footerY + 46);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 23px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(payload.secondSignerTitle, 104, footerY);
  ctx.fillStyle = '#475569';
  ctx.font = '500 20px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(payload.dateLabel, 104, footerY + 34);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  if (!blob) return false;
  triggerDownloadBlob(
    payload.filename.endsWith('.png') ? payload.filename : `${payload.filename}.png`,
    blob
  );
  return true;
}

export interface DigitalCardPngPayload {
  side?: 'front' | 'back';
  filename: string;
  fullName: string;
  usernameLine: string;
  departmentLine: string;
  cardNumber: string;
  deliveryLabel: string;
  unionTitle: string;
  unionCode?: string;
  institutionName?: string;
  universityName?: string;
  officialEmail?: string;
  termLabel?: string;
  statusVariant?: 'active' | 'pending' | 'rejected' | 'suspended' | 'draft';
  statusShortLabel?: string;
  studentId?: string;
  photoDataUrl?: string;
  qrValue?: string;
  qrSvgElement?: SVGSVGElement | null;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export async function renderDigitalMembershipCardCanvas(
  payload: Omit<DigitalCardPngPayload, 'filename'>
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  await waitForCanvasFonts();

  const W = 860;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.direction = 'rtl';

  const unionName = payload.unionTitle?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const unionCode = payload.unionCode?.trim() || 'ITSU';
  const institutionName = payload.institutionName?.trim() || 'كلية تقنية المعلومات';
  const universityName = payload.universityName?.trim() || 'جامعة سبها';
  const officialEmail = payload.officialEmail?.trim() || 'itsu@fit.sebhau.edu.ly';
  const termLabel = payload.termLabel?.trim() || '2026 / 2027';
  const statusVariant = payload.statusVariant ?? 'active';
  const statusShortLabel = payload.statusShortLabel?.trim() || 'معتمدة وسارية';

  const statusColorHex =
    statusVariant === 'active'
      ? '#6EE7B7'
      : statusVariant === 'pending'
        ? '#FDE68A'
        : statusVariant === 'rejected'
          ? '#FCA5A5'
          : statusVariant === 'suspended'
            ? '#FDBA74'
            : '#7DD3FC';

  // Background Deep Institutional Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#0B162B');
  bgGrad.addColorStop(0.5, '#0F2744');
  bgGrad.addColorStop(1, '#0A1F38');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);
  drawHexLatticeOnCanvas(ctx, W, H, 'rgba(186, 230, 253, 0.06)');

  // Top Sky -> Emerald / Semantic Ribbon
  const ribbonGrad = ctx.createLinearGradient(0, 0, W, 0);
  if (payload.side === 'back') {
    ribbonGrad.addColorStop(0, '#047857');
    ribbonGrad.addColorStop(0.6, '#0284C7');
    ribbonGrad.addColorStop(1, '#0F172A');
  } else if (statusVariant === 'pending') {
    ribbonGrad.addColorStop(0, '#0284C7');
    ribbonGrad.addColorStop(1, '#F59E0B');
  } else if (statusVariant === 'rejected') {
    ribbonGrad.addColorStop(0, '#B91C1C');
    ribbonGrad.addColorStop(1, '#F87171');
  } else if (statusVariant === 'suspended') {
    ribbonGrad.addColorStop(0, '#C2410C');
    ribbonGrad.addColorStop(1, '#FB923C');
  } else {
    ribbonGrad.addColorStop(0, '#0284C7');
    ribbonGrad.addColorStop(0.45, '#0EA5E9');
    ribbonGrad.addColorStop(1, '#10B981');
  }
  ctx.fillStyle = ribbonGrad;
  ctx.fillRect(0, 0, W, 14);

  const pad = 56;

  // Slim top status bar matching DigitalMembershipCard header
  if (payload.side !== 'back') {
    ctx.textAlign = 'right';
    ctx.fillStyle = statusColorHex;
    ctx.font = 'bold 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(statusShortLabel, W - pad, 62);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(`${unionCode} · ${termLabel}`, pad, 62);
    ctx.direction = 'rtl';
  }

  const lockupTop = payload.side === 'back' ? 62 : 92;

  // Header Logo Housing
  drawRoundedRectPath(ctx, W - pad - 86, lockupTop, 86, 86, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();
  await drawRealItsuMarkOnCanvas(ctx, W - pad - 43, lockupTop + 43, 28, 'light');

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  const headerUnion = fitCanvasSingleLineText(
    ctx,
    payload.side === 'back' ? 'ضوابط البطاقة الإلكترونية' : unionName,
    payload.side === 'back' ? 500 : 620,
    29,
    22,
    '800',
    'Cairo, sans-serif'
  );
  ctx.font = headerUnion.font;
  ctx.fillText(headerUnion.text, W - pad - 110, lockupTop + 34);

  ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
  ctx.font = '600 21px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${institutionName} · ${universityName}`, W - pad - 110, lockupTop + 72);

  if (payload.side === 'back') {
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6EE7B7';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.fillText(unionCode, pad, lockupTop + 50);
    ctx.direction = 'rtl';
  }

  // Header divider
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(pad, 206, W - pad * 2, 2);

  if (payload.side === 'back') {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '800 30px Cairo, sans-serif';
    ctx.fillText('صلاحيات وإرشادات الاستخدام', W - pad, 266);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 26px "IBM Plex Sans Arabic", sans-serif';
    const bullets = [
      `• تُعتمد هذه البطاقة الإلكترونية لإثبات العضوية وتسجيل الحضور في فعاليات ومجالس ${unionName}.`,
      '• النسخة البلاستيكية الرسمية تُطبع بمكتب الاتحاد وتُسلّم يداً بيد وفق السجل المعتمد.',
      '• عند تغيير البيانات الأكاديمية أو فقدان البطاقة الورقية يُقدّم الطلب من البوابة مباشرة.',
    ];
    let yCursor = 344;
    bullets.forEach((line) => {
      const wrapped = wrapCanvasTextToWidth(ctx, line, W - pad * 2 - 20, 4);
      wrapped.forEach((wLine) => {
        ctx.fillText(wLine, W - pad, yCursor);
        yCursor += 48;
      });
      yCursor += 26;
    });

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(pad, 860, W - pad * 2, 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('العام الجامعي', W - pad, 926);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(termLabel, W - pad, 974);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('رقم العضوية المرجعي', pad, 926);
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(payload.cardNumber || 'ITSU', pad, 974);
    ctx.direction = 'rtl';
  } else {
    // Portrait Box (Right side)
    const photoW = 180;
    const photoH = 224;
    const photoX = W - pad - photoW;
    const photoY = 236;

    drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (payload.photoDataUrl) {
      try {
        const photoImg = await loadImageFromUrl(payload.photoDataUrl);
        const crop = computeCoverCropRect(
          photoImg.naturalWidth || photoImg.width,
          photoImg.naturalHeight || photoImg.height,
          photoW,
          photoH
        );
        ctx.save();
        drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 24);
        ctx.clip();
        ctx.drawImage(photoImg, crop.sx, crop.sy, crop.sw, crop.sh, photoX, photoY, photoW, photoH);
        ctx.restore();
      } catch {
        await drawRealItsuMarkOnCanvas(ctx, photoX + photoW / 2, photoY + photoH / 2 - 16, 36, 'light');
      }
    } else {
      await drawRealItsuMarkOnCanvas(ctx, photoX + photoW / 2, photoY + photoH / 2 - 16, 36, 'light');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#BAE6FD';
      ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('الصورة الشخصية', photoX + photoW / 2, photoY + photoH - 36);
    }

    // Identity Text next to portrait
    const textRight = photoX - 36;
    const textMaxW = textRight - pad;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#38BDF8';
    const roleFit = fitCanvasSingleLineText(ctx, payload.usernameLine, textMaxW, 24, 19, '700', '"IBM Plex Sans Arabic", sans-serif');
    ctx.font = roleFit.font;
    ctx.fillText(roleFit.text, textRight, 286);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 38px Cairo, sans-serif';
    const nameLines = wrapCanvasTextToWidth(ctx, payload.fullName, textMaxW, 2);
    let nameY = 342;
    nameLines.forEach((line) => {
      ctx.fillText(line, textRight, nameY);
      nameY += 48;
    });

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
    const deptLines = wrapCanvasTextToWidth(ctx, payload.departmentLine, textMaxW, 2);
    let deptY = nameY + 10;
    deptLines.forEach((line) => {
      ctx.fillText(line, textRight, deptY);
      deptY += 34;
    });

    // Hairline Spec Ledger
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(pad, 514, W - pad * 2, 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('رقم العضوية', W - pad, 566);
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '800 30px "JetBrains Mono", monospace';
    ctx.fillText(payload.cardNumber, W - pad, 614);

    // Center divider
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(W / 2, 534, 2, 98);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('رقم القيد الجامعي', W / 2 - 32, 566);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 30px "JetBrains Mono", monospace';
    ctx.fillText(payload.studentId || payload.cardNumber, W / 2 - 32, 614);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(pad, 654, W - pad * 2, 2);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('حالة البطاقة والتسليم', W - pad, 706);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 25px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(payload.deliveryLabel, W - pad, 750);

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(pad, 786, W - pad * 2, 2);

    // QR Verification Dock
    drawRoundedRectPath(ctx, pad, 830, W - pad * 2, 290, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const qrWhiteBox = 224;
    const qrWhiteX = pad + 32;
    const qrWhiteY = 863;
    drawRoundedRectPath(ctx, qrWhiteX, qrWhiteY, qrWhiteBox, qrWhiteBox, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    const qrPayload = payload.qrValue?.trim() || buildCardSerialQrPayload(payload.cardNumber || 'ITSU');
    if (payload.qrSvgElement) {
      const qrImg = await rasterizeSvgToImage(payload.qrSvgElement, qrWhiteBox - 24);
      if (qrImg) {
        ctx.drawImage(qrImg, qrWhiteX + 12, qrWhiteY + 12, qrWhiteBox - 24, qrWhiteBox - 24);
      } else {
        drawQrCodeDirectOnCanvas(ctx, qrPayload, qrWhiteX + 12, qrWhiteY + 12, qrWhiteBox - 24);
      }
    } else {
      drawQrCodeDirectOnCanvas(ctx, qrPayload, qrWhiteX + 12, qrWhiteY + 12, qrWhiteBox - 24);
    }

    const qrTextRight = W - pad - 32;
    const qrTextMaxW = qrTextRight - (qrWhiteX + qrWhiteBox + 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#38BDF8';
    ctx.font = '800 28px Cairo, sans-serif';
    ctx.fillText('التحقق الرقمي الفوري', qrTextRight, 922);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 23px "IBM Plex Sans Arabic", sans-serif';
    const noteLines = wrapCanvasTextToWidth(
      ctx,
      'امسح الرمز ضوئياً عبر بوابة الاتحاد للتحقق المباشر من سريان العضوية.',
      qrTextMaxW,
      3
    );
    let qy = 974;
    noteLines.forEach((line) => {
      ctx.fillText(line, qrTextRight, qy);
      qy += 36;
    });
  }

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(pad, H - 104, W - pad * 2, 2);

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 21px "JetBrains Mono", monospace';
  ctx.fillText(officialEmail, pad, H - 52);

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#BAE6FD';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`${unionCode} Digital Pass`, W - pad, H - 52);

  return canvas;
}

export async function downloadDigitalMembershipPng(payload: DigitalCardPngPayload): Promise<boolean> {
  const canvas = await renderDigitalMembershipCardCanvas(payload);
  if (!canvas) return false;

  const pngBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!pngBlob) return false;
  triggerDownloadBlob(
    payload.filename.endsWith('.png') ? payload.filename : `${payload.filename}.png`,
    pngBlob
  );
  return true;
}

export interface EventPassPngPayload {
  filename: string;
  eventTitle: string;
  dateLabel: string;
  studentName: string;
  studentId: string;
  department: string;
  passCode: string;
  qrSvgElement?: SVGSVGElement | null;
}

export async function downloadEventPassPng(payload: EventPassPngPayload): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  await waitForCanvasFonts();

  const W = 900;
  const H = 480;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  const headerGrad = ctx.createLinearGradient(0, 0, W, 110);
  headerGrad.addColorStop(0, '#0F172A');
  headerGrad.addColorStop(1, '#0284C7');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(14, 14, W - 28, 108);

  await drawRealItsuMarkOnCanvas(ctx, W - 70, 68, 28, 'light');
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  const titleFit = fitCanvasSingleLineText(ctx, payload.eventTitle, W - 150, 26, 18, '800', 'Cairo, sans-serif');
  ctx.font = titleFit.font;
  ctx.fillText(titleFit.text, W - 114, 62);
  ctx.fillStyle = '#BAE6FD';
  ctx.font = '600 18px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`تصريح حضور فعالية · ${payload.dateLabel}`, W - 114, 96);

  if (payload.qrSvgElement) {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.fillRect(46, 160, 240, 240);
    ctx.strokeRect(46, 160, 240, 240);
    const qrImg = await rasterizeSvgToImage(payload.qrSvgElement, 212);
    if (qrImg) ctx.drawImage(qrImg, 60, 174, 212, 212);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  const nameFit = fitCanvasSingleLineText(ctx, payload.studentName, W - 360, 34, 22, '800', 'Cairo, sans-serif');
  ctx.font = nameFit.font;
  ctx.fillText(nameFit.text, W - 48, 214);

  ctx.fillStyle = '#475569';
  ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`القسم: ${payload.department}`, W - 48, 266);
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`القيد الجامعي: ${payload.studentId}`, W - 48, 314);
  ctx.fillStyle = '#047857';
  ctx.font = '800 24px "JetBrains Mono", monospace';
  ctx.fillText(`PASS: ${payload.passCode}`, W - 48, 372);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  if (!blob) return false;
  triggerDownloadBlob(
    payload.filename.endsWith('.png') ? payload.filename : `${payload.filename}.png`,
    blob
  );
  return true;
}
