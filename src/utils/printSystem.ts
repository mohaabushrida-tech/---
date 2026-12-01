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

export function cleanupIsolatedPrintHost(): void {
  if (typeof document === 'undefined') return;
  document.body.classList.remove('itsu-printing-isolated');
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

export function triggerIsolatedPrint(
  sourceElement: HTMLElement | null,
  format: PrintFormatId,
  custom?: CustomPrintDimensions
): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined' || !sourceElement) {
    return false;
  }

  cleanupIsolatedPrintHost();

  const resolved = resolvePrintSettings(format, custom);

  const styleEl = document.createElement('style');
  styleEl.id = PRINT_STYLE_ID;
  styleEl.textContent = buildDynamicPageStyleCss(format, custom);
  document.head.appendChild(styleEl);

  const host = document.createElement('div');
  host.id = PRINT_HOST_ID;
  host.setAttribute('data-print-format', format);
  host.setAttribute('data-paper-dimensions', resolved.dimensionsLabel);

  const clone = sourceElement.cloneNode(true) as HTMLElement;
  clone.classList.remove('hidden', 'print:hidden');
  clone.style.maxHeight = 'none';
  if (!clone.classList.contains('itsu-cr80-card-surface')) {
    clone.style.overflow = 'visible';
  }
  clone.style.boxSizing = 'border-box';
  if (resolved.scalePercent !== 100) {
    clone.style.zoom = `${resolved.scalePercent}%`;
  }
  remapClonedSvgIds(clone);

  host.appendChild(clone);
  document.body.appendChild(host);
  document.body.classList.add('itsu-printing-isolated');

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    window.removeEventListener('afterprint', cleanup);
    cleanupIsolatedPrintHost();
  };

  window.addEventListener('afterprint', cleanup);
  window.setTimeout(cleanup, 60000);

  window.requestAnimationFrame(() => {
    window.print();
  });

  return true;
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
