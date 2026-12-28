/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: دوال الرسم المشتركة على Canvas للبطاقات والشهادات (الخطوط، الشعار، QR، التفاف النص).
 * أبرز الصادرات: waitForCanvasFonts، rasterizeSvgToImage، loadImageFromUrl، drawHexLatticeOnCanvas، buildAuthenticItsuMarkSvgString
 */
import { generateQrMatrix } from "../management/metrics";

export async function waitForCanvasFonts(): Promise<void> {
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

export async function rasterizeSvgToImage(svgEl: SVGSVGElement, size: number): Promise<HTMLImageElement | null> {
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

export async function loadImageFromUrl(src: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

export function drawHexLatticeOnCanvas(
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

export async function drawRealItsuMarkOnCanvas(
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

export function drawQrCodeDirectOnCanvas(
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

export function fitCanvasSingleLineText(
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

export function wrapCanvasTextToWidth(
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
