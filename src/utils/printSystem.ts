export type PrintFormatId =
  | 'a4-portrait'
  | 'a4-landscape'
  | 'cr80-card'
  | 'cr80-sheet'
  | 'dl-envelope';

export interface PrintFormatSpec {
  id: PrintFormatId;
  label: string;
  dimensionsLabel: string;
  pageCssSize: string;
  pageCssMargin: string;
  description: string;
}

export const PRINT_FORMAT_SPECS: Record<PrintFormatId, PrintFormatSpec> = {
  'a4-portrait': {
    id: 'a4-portrait',
    label: 'ورقة رسمية A4 عمودي',
    dimensionsLabel: '210 × 297 مم',
    pageCssSize: '210mm 297mm',
    pageCssMargin: '12mm',
    description: 'للترويسات الرسمية، محاضر الاجتماعات، طلبات الميزانية، ووثيقة الخطة متعددة الصفحات.',
  },
  'a4-landscape': {
    id: 'a4-landscape',
    label: 'ورقة رسمية A4 أفقي',
    dimensionsLabel: '297 × 210 مم',
    pageCssSize: '297mm 210mm',
    pageCssMargin: '10mm',
    description: 'لشهادات الشكر والتقدير وملخص الأداء التنفيذي والمالي المرفوع لعمادة الكلية.',
  },
  'cr80-card': {
    id: 'cr80-card',
    label: 'بطاقة PVC بحجمها الفعلي (CR80)',
    dimensionsLabel: '85.6 × 54 مم',
    pageCssSize: '85.6mm 54mm',
    pageCssMargin: '0mm',
    description: 'مقاس طابعات البطاقات البلاستيكية المباشرة دون أي هوامش زائدة.',
  },
  'cr80-sheet': {
    id: 'cr80-sheet',
    label: 'شيت بطاقات مجمع على A4',
    dimensionsLabel: '210 × 297 مم (شبكة بطاقات)',
    pageCssSize: '210mm 297mm',
    pageCssMargin: '10mm',
    description: 'طباعة بطاقة أو عدة بطاقات بمقاس 85×55 مم على ورقة A4 عادية جاهزة للقص.',
  },
  'dl-envelope': {
    id: 'dl-envelope',
    label: 'ظرف المراسلات الرسمي (DL)',
    dimensionsLabel: '220 × 110 مم',
    pageCssSize: '220mm 110mm',
    pageCssMargin: '5mm',
    description: 'مقاس الظرف الرسمي للمراسلات الخارجية الموجهة لعمادة الكلية والجامعة.',
  },
};

export function buildDynamicPageStyleCss(format: PrintFormatId): string {
  const spec = PRINT_FORMAT_SPECS[format];
  return `@page { size: ${spec.pageCssSize}; margin: ${spec.pageCssMargin}; }`;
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
  format: PrintFormatId
): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined' || !sourceElement) {
    return false;
  }

  cleanupIsolatedPrintHost();

  const styleEl = document.createElement('style');
  styleEl.id = PRINT_STYLE_ID;
  styleEl.textContent = buildDynamicPageStyleCss(format);
  document.head.appendChild(styleEl);

  const host = document.createElement('div');
  host.id = PRINT_HOST_ID;
  host.setAttribute('data-print-format', format);

  const clone = sourceElement.cloneNode(true) as HTMLElement;
  clone.classList.remove('hidden', 'print:hidden');
  clone.style.maxHeight = 'none';
  if (!clone.classList.contains('itsu-cr80-card-surface')) {
    clone.style.overflow = 'visible';
  }
  clone.style.boxSizing = 'border-box';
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
