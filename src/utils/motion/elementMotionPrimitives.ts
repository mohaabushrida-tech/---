/**
 * المنطق المساعد · محركات الحركة والفيديو والصوت
 * أبرز الصادرات: ChoreoAssetBundle، preloadChoreoAssets، roundedRectPath، wrapLines، fitLine
 */
import QRCode from "qrcode";
import type {
  ElementTransform,
  MotionShowSystemMeta,
} from "./motionChoreography";
import { buildAuthenticItsuMarkSvgString } from "../media/printSystem";
import type { SocialCampaign } from "../media/socialCampaign";

export interface ChoreoAssetBundle {
  markLight: HTMLImageElement | null;
  markColor: HTMLImageElement | null;
  sponsorImg: HTMLImageElement | null;
  slideImages: Map<string, HTMLImageElement | null>;
  qrImages: Map<string, HTMLImageElement | null>;
}

const cachedMarkPromises = new Map<string, Promise<HTMLImageElement | null>>();
const cachedImgPromises = new Map<string, Promise<HTMLImageElement | null>>();
let fontsReady: Promise<void> | null = null;

function ensureFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return Promise.resolve();
  if (!fontsReady) {
    fontsReady = Promise.race([
      document.fonts.ready.then(() => undefined),
      new Promise<void>((r) => window.setTimeout(r, 1200)),
    ]);
  }
  return fontsReady;
}

function loadMark(theme: 'light' | 'color', size = 280): Promise<HTMLImageElement | null> {
  const key = `${theme}:${size}`;
  const hit = cachedMarkPromises.get(key);
  if (hit) return hit;
  const p = (async () => {
    try {
      const svg = buildAuthenticItsuMarkSvgString(theme, size);
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      try {
        return await new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = url;
        });
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
    } catch {
      return null;
    }
  })();
  cachedMarkPromises.set(key, p);
  return p;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  const hit = cachedImgPromises.get(src);
  if (hit) return hit;
  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  if (cachedImgPromises.size > 40) {
    const first = cachedImgPromises.keys().next().value;
    if (first) cachedImgPromises.delete(first);
  }
  cachedImgPromises.set(src, p);
  return p;
}

async function makeQrImg(data: string): Promise<HTMLImageElement | null> {
  const clean = data.trim();
  if (!clean) return null;
  try {
    const url = await QRCode.toDataURL(clean, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0F172A', light: '#FFFFFF' },
    });
    return await loadImg(url);
  } catch {
    return null;
  }
}

export async function preloadChoreoAssets(campaign: SocialCampaign): Promise<ChoreoAssetBundle> {
  await ensureFonts();
  const [markLight, markColor, sponsorImg] = await Promise.all([
    loadMark('light', 280),
    loadMark('color', 280),
    campaign.sponsorLogoUrl ? loadImg(campaign.sponsorLogoUrl) : Promise.resolve(null),
  ]);

  const slideImages = new Map<string, HTMLImageElement | null>();
  const qrImages = new Map<string, HTMLImageElement | null>();

  await Promise.all(
    campaign.slides.map(async (slide) => {
      if (slide.imageUrl) {
        slideImages.set(slide.id, await loadImg(slide.imageUrl));
      }
      if (slide.show.qr && slide.qrData.trim()) {
        qrImages.set(slide.id, await makeQrImg(slide.qrData));
      }
    })
  );

  return { markLight, markColor, sponsorImg, slideImages, qrImages };
}

// ============================================================================
// DRAWING HELPERS
// ============================================================================

export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const cand = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(cand).width <= maxWidth) {
      cur = cand;
    } else {
      if (lines.length === maxLines - 1) {
        cur = cand + (i + 1 < words.length ? ` ${words.slice(i + 1).join(' ')}` : '');
        break;
      }
      if (cur) lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) lines.length = maxLines;
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    if (ctx.measureText(last).width > maxWidth) {
      while (last.length > 2 && ctx.measureText(`${last}…`).width > maxWidth) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = `${last.trimEnd()}…`;
    }
  }
  return lines;
}

export function fitLine(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (ctx.measureText(clean).width <= maxW) return clean;
  let out = clean;
  while (out.length > 2 && ctx.measureText(`${out}…`).width > maxW) {
    out = out.slice(0, -1);
  }
  return `${out.trimEnd()}…`;
}

export function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom = 1.0,
  offsetX = 0,
  offsetY = 0
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  const ir = img.width / Math.max(1, img.height);
  const br = dw / Math.max(1, dh);
  let drawW = dw;
  let drawH = dh;
  if (ir > br) {
    drawH = dh * zoom;
    drawW = drawH * ir;
  } else {
    drawW = dw * zoom;
    drawH = drawW / ir;
  }
  const mx = Math.max(0, (drawW - dw) / 2);
  const my = Math.max(0, (drawH - dh) / 2);
  ctx.drawImage(
    img,
    dx + (dw - drawW) / 2 + (offsetX / 50) * mx,
    dy + (dh - drawH) / 2 + (offsetY / 50) * my,
    drawW,
    drawH
  );
  ctx.restore();
}

/**
 * Wraps any drawing block inside an independent transform (translate, scale,
 * subtle tilt, opacity) anchored at its visual pivot point.
 */
export function withElementTransform(
  ctx: CanvasRenderingContext2D,
  t: ElementTransform,
  pivotX: number,
  pivotY: number,
  draw: () => void
) {
  if (t.alpha <= 0.006) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, t.alpha));
  ctx.translate(pivotX + t.dx, pivotY + t.dy);
  if (t.rotation !== 0) ctx.rotate(t.rotation);
  if (t.scale !== 1) ctx.scale(t.scale, t.scale);
  ctx.translate(-pivotX, -pivotY);
  draw();
  ctx.restore();
}

/**
 * Draws a single text line rising/sliding cleanly inside an invisible clip mask
 * so headlines emerge out of thin air like After Effects / Keynote text masks!
 */
export function drawMaskedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  baselineY: number,
  fontSize: number,
  t: ElementTransform,
  align: 'right' | 'center' | 'left',
  color: string,
  system: MotionShowSystemMeta
) {
  if (t.alpha <= 0.006) return;
  ctx.save();
  const clipPadTop = Math.ceil(fontSize * 1.15);
  const clipPadBottom = Math.ceil(fontSize * 0.45);
  const textW = Math.max(80, ctx.measureText(text).width + 48);
  const clipX =
    align === 'center' ? x - textW / 2 : align === 'right' ? x - textW + 24 : x - 24;
  ctx.beginPath();
  ctx.rect(clipX, baselineY - clipPadTop, textW, clipPadTop + clipPadBottom);
  ctx.clip();

  ctx.globalAlpha = Math.max(0, Math.min(1, t.alpha));
  ctx.fillStyle = color;
  ctx.textAlign = align;
  const shiftY =
    system.entryStyle === 'mask_rise' ? t.dy * 1.35 : t.dy;
  ctx.fillText(text, x + t.dx, baselineY + shiftY);
  ctx.restore();
}

export function hexPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = rot + (i * Math.PI) / 3;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

