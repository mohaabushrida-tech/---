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
  universityName?: string;
  email?: string;
  photoDataUrl?: string;
  qrSvgElement?: SVGSVGElement | null;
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

export async function downloadCr80CardPng(payload: Cr80CardPngPayload): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const W = 1011; // 85.6 mm @ 300 DPI
  const H = 638;  // 54.0 mm @ 300 DPI
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const unionName = payload.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const universityName = payload.universityName?.trim() || 'جامعة سبها';
  const academicTerm = payload.academicTerm?.trim() || 'عضوية رسمية · 2026 / 2027';
  const email = payload.email?.trim() || 'itsu@fit.sebhau.edu.ly';

  if (payload.side === 'front') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    drawHexLatticeOnCanvas(ctx, W, H, 'rgba(2, 132, 199, 0.08)');

    // Top Official Gradient Header Band
    const grad = ctx.createLinearGradient(0, 0, W, 138);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.55, '#0369A1');
    grad.addColorStop(1, '#047857');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 136);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, 136);
    ctx.clip();
    drawHexLatticeOnCanvas(ctx, W, 136, 'rgba(255, 255, 255, 0.14)');
    ctx.restore();

    // Header text (RTL right-aligned & LTR serial badge on left)
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'right';
    ctx.font = 'bold 30px Cairo, sans-serif';
    ctx.fillText(unionName, W - 40, 62);
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(universityName, W - 40, 98);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#10B981';
    ctx.font = 'bold 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(academicTerm, 40, 60);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.fillText(payload.cardNumber, 40, 98);

    // Member Photo Frame (Right side for RTL)
    const photoX = W - 210;
    const photoY = 176;
    const photoW = 166;
    const photoH = 210;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.strokeRect(photoX, photoY, photoW, photoH);

    if (payload.photoDataUrl) {
      try {
        const photoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error('Photo load failed'));
          img.src = payload.photoDataUrl!;
        });
        ctx.save();
        ctx.beginPath();
        ctx.rect(photoX, photoY, photoW, photoH);
        ctx.clip();
        ctx.drawImage(photoImg, photoX, photoY, photoW, photoH);
        ctx.restore();
      } catch {
        ctx.fillStyle = '#475569';
        ctx.textAlign = 'center';
        ctx.font = '20px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText('بدون صورة', photoX + photoW / 2, photoY + photoH / 2);
      }
    }

    // Member Text Info (to left of photo, RTL aligned)
    const infoRight = photoX - 34;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 38px Cairo, sans-serif';
    ctx.fillText(payload.fullName, infoRight, 232);

    ctx.fillStyle = '#0369A1';
    ctx.font = '700 26px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(payload.roleTitle, infoRight, 286);

    ctx.fillStyle = '#475569';
    ctx.font = '600 23px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`قسم ${payload.department}`, infoRight, 332);

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(`القيد الجامعي: ${payload.studentId}`, infoRight, 382);

    // Bottom Strip
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, H - 78, W, 78);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, H - 78, W, 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#047857';
    ctx.font = '700 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('بطاقة عضوية معتمدة · الجهة الأمامية', W - 40, H - 30);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0369A1';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(payload.cardNumber, 40, H - 30);
  } else {
    // BACK FACE: Official Multi-Color Gradient + Hexagonal Lattice + High-Contrast QR
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.45, '#0C3051');
    grad.addColorStop(0.78, '#0369A1');
    grad.addColorStop(1, '#047857');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    drawHexLatticeOnCanvas(ctx, W, H, 'rgba(255, 255, 255, 0.14)');

    // Header bar
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px Cairo, sans-serif';
    ctx.fillText('بطاقة التعريف الرسمية · التحقق الرقمي', W - 44, 68);
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`${unionName} · ${universityName}`, W - 44, 102);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#10B981';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.fillText('ITSU · BACK', 44, 72);

    // QR Code white card on left side
    const qrBoxSize = 232;
    const qrBoxX = 56;
    const qrBoxY = 178;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

    if (payload.qrSvgElement) {
      const qrImg = await rasterizeSvgToImage(payload.qrSvgElement, qrBoxSize - 24);
      if (qrImg) {
        ctx.drawImage(qrImg, qrBoxX + 12, qrBoxY + 12, qrBoxSize - 24, qrBoxSize - 24);
      }
    }

    // Verification copy on right side
    const textRight = W - 48;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px Cairo, sans-serif';
    ctx.fillText('تُقرأ بالماسح الضوئي للتحقق من سريان العضوية', textRight, 234);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '500 21px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('• هذه البطاقة ملك لاتحاد طلبة كلية تقنية المعلومات.', textRight, 294);
    ctx.fillText('• تُستخدم لإثبات الهوية الطلابية والمشاركة في الفعاليات.', textRight, 338);
    ctx.fillText('• يُرجى تسليمها لأمانة الاتحاد عند العثور عليها.', textRight, 382);

    // Footer bar
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(44, H - 94, W - 88, 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.fillText(`SERIAL: ${payload.cardNumber}`, W - 44, H - 42);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(email, 44, H - 42);
  }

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
