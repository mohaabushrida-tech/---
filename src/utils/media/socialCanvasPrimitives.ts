/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: عناصر الرسم المساعدة على Canvas للشرائح (الخلفيات، الشعار، الإطارات، التذييل، QR).
 * أبرز الصادرات: ensureFontsReady، loadImage، loadAuthenticItsuMark، generateQrImage، drawRoundedRect
 */
import QRCode from "qrcode";
import { buildAuthenticItsuMarkSvgString } from "./printSystem";
import {
  type CampaignFontMeta,
  type CampaignFrameId,
  type CampaignLockupId,
  type CampaignPatternId,
  type CampaignSlide,
  type CampaignStylePalette,
  type OfficialBrandMeta,
} from "./socialCampaign";

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();
const markCache = new Map<string, Promise<HTMLImageElement | null>>();
let fontsReadyPromise: Promise<void> | null = null;

export function ensureFontsReady(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return Promise.resolve();
  }
  if (!fontsReadyPromise) {
    fontsReadyPromise = Promise.race([
      document.fonts.ready.then(() => undefined),
      new Promise<void>((r) => window.setTimeout(r, 1200)),
    ]);
  }
  return fontsReadyPromise;
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  const cached = imageCache.get(src);
  if (cached) return cached;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

  if (imageCache.size > 32) {
    const firstKey = imageCache.keys().next().value;
    if (firstKey) imageCache.delete(firstKey);
  }
  imageCache.set(src, promise);
  return promise;
}

/**
 * Loads the EXACT official ITSU hexagonal circuit-and-chevron logo mark
 * directly from `buildAuthenticItsuMarkSvgString` so exported social visuals
 * are 100% identical to the portal header and official documents.
 */
export function loadAuthenticItsuMark(
  theme: 'light' | 'color',
  sizePx = 256
): Promise<HTMLImageElement | null> {
  const key = `${theme}:${sizePx}`;
  const cached = markCache.get(key);
  if (cached) return cached;

  const promise = (async () => {
    try {
      const svgStr = buildAuthenticItsuMarkSvgString(theme, sizePx);
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      try {
        const img = await new Promise<HTMLImageElement | null>((resolve) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => resolve(null);
          image.src = url;
        });
        // Wait a frame so browser commits rasterized image buffer before revoking URL
        return img;
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
    } catch {
      return null;
    }
  })();

  markCache.set(key, promise);
  return promise;
}

export async function generateQrImage(value: string, sizePx: number): Promise<HTMLImageElement | null> {
  const clean = value.trim();
  if (!clean) return null;
  try {
    const dataUrl = await QRCode.toDataURL(clean, {
      width: Math.max(220, Math.round(sizePx)),
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0F172A', light: '#FFFFFF' },
    });
    return await loadImage(dataUrl);
  } catch {
    return null;
  }
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (lines.length === maxLines - 1) {
        current = candidate;
        // Include remaining words so ellipsis accurately indicates overflow
        if (i + 1 < words.length) {
          current = `${current} ${words.slice(i + 1).join(' ')}`;
        }
        break;
      }
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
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

export function fitSingleLineText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  if (ctx.measureText(cleaned).width <= maxWidth) return cleaned;
  let out = cleaned;
  while (out.length > 2 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out.trimEnd()}…`;
}

export function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  offsetX: number,
  offsetY: number,
  zoom: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  const imgRatio = img.width / Math.max(1, img.height);
  const boxRatio = dw / Math.max(1, dh);
  let drawW = dw;
  let drawH = dh;
  if (imgRatio > boxRatio) {
    drawH = dh * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = dw * zoom;
    drawH = drawW / imgRatio;
  }
  const maxShiftX = Math.max(0, (drawW - dw) / 2);
  const maxShiftY = Math.max(0, (drawH - dh) / 2);
  const x = dx + (dw - drawW) / 2 + (offsetX / 50) * maxShiftX;
  const y = dy + (dh - drawH) / 2 + (offsetY / 50) * maxShiftY;
  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

export function drawBackgroundBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: CampaignStylePalette,
  pattern: CampaignPatternId
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, palette.bgStart);
  grad.addColorStop(0.52, palette.bgMid);
  grad.addColorStop(1, palette.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Ambient soft glows for richness
  if (pattern !== 'clean_none') {
    const r1 = Math.max(w, h) * 0.56;
    const g1 = ctx.createRadialGradient(w * 0.9, h * 0.08, 0, w * 0.9, h * 0.08, r1);
    g1.addColorStop(0, palette.glowA);
    g1.addColorStop(1, 'transparent');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const r2 = Math.max(w, h) * 0.52;
    const g2 = ctx.createRadialGradient(w * 0.08, h * 0.92, 0, w * 0.08, h * 0.92, r2);
    g2.addColorStop(0, palette.glowB);
    g2.addColorStop(1, 'transparent');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.save();
  if (pattern === 'hex_circuit') {
    const strokeCol = palette.isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.055)';
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.4;
    const size = Math.max(46, Math.min(82, Math.round(w / 14)));
    const dx = size * 1.5;
    const dy = size * Math.sqrt(3);
    for (let col = -1; col <= Math.ceil(w / dx) + 1; col++) {
      for (let row = -1; row <= Math.ceil(h / dy) + 1; row++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const px = cx + size * 0.62 * Math.cos(a);
          const py = cy + size * 0.62 * Math.sin(a);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  } else if (pattern === 'diagonal_beams') {
    ctx.fillStyle = palette.isLight ? 'rgba(2, 132, 199, 0.045)' : 'rgba(255, 255, 255, 0.04)';
    for (let i = -h; i < w + h; i += 140) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 56, 0);
      ctx.lineTo(i - h * 0.42 + 56, h);
      ctx.lineTo(i - h * 0.42, h);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'dot_matrix') {
    ctx.fillStyle = palette.isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';
    const gap = 42;
    for (let gx = gap / 2; gx < w; gx += gap) {
      for (let gy = gap / 2; gy < h; gy += gap) {
        ctx.beginPath();
        ctx.arc(gx, gy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

export function drawFrameDecoration(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: CampaignStylePalette,
  frameId: CampaignFrameId
) {
  if (frameId === 'none') return;
  ctx.save();
  const inset = Math.round(Math.min(w, h) * 0.03);
  if (frameId === 'hairline') {
    ctx.strokeStyle = palette.surfaceBorder;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, inset, inset, w - inset * 2, h - inset * 2, 18);
    ctx.stroke();
  } else if (frameId === 'double_official') {
    ctx.strokeStyle = palette.isLight ? '#0F172A' : palette.accent;
    ctx.globalAlpha = palette.isLight ? 0.55 : 0.48;
    ctx.lineWidth = 3;
    ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(inset + 10, inset + 10, w - (inset + 10) * 2, h - (inset + 10) * 2);
  } else if (frameId === 'corner_ticks') {
    const len = Math.max(32, Math.round(Math.min(w, h) * 0.045));
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 5;
    ctx.lineCap = 'square';
    const corners: [number, number, number, number][] = [
      [inset, inset, 1, 1],
      [w - inset, inset, -1, 1],
      [inset, h - inset, 1, -1],
      [w - inset, h - inset, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * len, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawAuthenticLogoImage(
  ctx: CanvasRenderingContext2D,
  markImg: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  palette: CampaignStylePalette
) {
  if (markImg) {
    ctx.drawImage(markImg, x, y, size, size);
    return;
  }
  // Safe clean hexagon outline fallback (only if blob image creation ever fails)
  ctx.save();
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size * 0.42;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const px = cx + r * Math.cos(a);
    const py = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

export function drawWatermarkMark(
  ctx: CanvasRenderingContext2D,
  markImg: HTMLImageElement | null,
  cx: number,
  cy: number,
  size: number,
  opacity: number
) {
  if (!markImg || opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(markImg, cx - size / 2, cy - size / 2, size, size);
  ctx.restore();
}

export interface LockupParams {
  w: number;
  pad: number;
  topY: number;
  lockupId: CampaignLockupId;
  brand: OfficialBrandMeta;
  palette: CampaignStylePalette;
  fonts: CampaignFontMeta;
  markImg: HTMLImageElement | null;
  sponsorImg: HTMLImageElement | null;
  slideIndex: number;
  totalSlides: number;
  showSlideNumber: boolean;
  isBanner?: boolean;
}

/**
 * Draws the official ITSU brand lockup with the EXACT real logo SVG and EXACT brand name.
 * Returns the Y position immediately below the header block.
 */
export function drawBrandLockup(ctx: CanvasRenderingContext2D, p: LockupParams): number {
  const {
    w,
    pad,
    topY,
    lockupId,
    brand,
    palette,
    fonts,
    markImg,
    sponsorImg,
    slideIndex,
    totalSlides,
    showSlideNumber,
    isBanner = false,
  } = p;

  const markSize = isBanner ? 74 : lockupId === 'stacked_center' ? 92 : 76;
  const subText = `${brand.institutionLabel} · ${brand.universityLabel}`;

  const renderSponsorOrCounter = (yCenter: number) => {
    if (sponsorImg) {
      const spW = isBanner ? 132 : 140;
      const spH = isBanner ? 62 : 68;
      drawRoundedRect(ctx, pad, yCenter - spH / 2, spW, spH, 14);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fill();
      ctx.drawImage(sponsorImg, pad + 10, yCenter - spH / 2 + 8, spW - 20, spH - 16);
    } else if (showSlideNumber && totalSlides > 1 && !isBanner) {
      drawRoundedRect(ctx, pad, yCenter - 22, 108, 44, 22);
      ctx.fillStyle = palette.isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.10)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.ink;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.save();
      ctx.direction = 'ltr';
      ctx.fillText(
        `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`,
        pad + 54,
        yCenter + 7
      );
      ctx.restore();
    }
  };

  if (lockupId === 'stacked_center' && !isBanner) {
    drawAuthenticLogoImage(ctx, markImg, w / 2 - markSize / 2, topY, markSize, palette);
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.ink;
    ctx.font = `800 27px ${fonts.displayFamily}`;
    ctx.fillText(brand.unionName, w / 2, topY + markSize + 34);
    ctx.fillStyle = palette.muted;
    ctx.font = `500 20px ${fonts.bodyFamily}`;
    ctx.fillText(subText, w / 2, topY + markSize + 64);
    if (showSlideNumber && totalSlides > 1) {
      ctx.fillStyle = palette.accent;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(
        `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`,
        pad + 44,
        topY + 46
      );
    }
    return topY + markSize + 88;
  }

  if (lockupId === 'pill_badge' && !isBanner) {
    ctx.font = `800 24px ${fonts.displayFamily}`;
    const nameW = Math.min(w - pad * 2 - 200, ctx.measureText(brand.unionName).width);
    const pillW = Math.max(360, nameW + 132);
    const pillH = 74;
    const pillX = w - pad - pillW;
    drawRoundedRect(ctx, pillX, topY, pillW, pillH, 37);
    ctx.fillStyle = palette.isLight ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.strokeStyle = palette.surfaceBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    drawAuthenticLogoImage(ctx, markImg, w - pad - 66, topY + 9, 56, palette);
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.ink;
    ctx.fillText(brand.unionName, w - pad - 82, topY + 34);
    ctx.fillStyle = palette.accent;
    ctx.font = `600 17px "JetBrains Mono", monospace`;
    ctx.fillText(`${brand.unionCode} · ${brand.universityLabel}`, w - pad - 82, topY + 58);

    renderSponsorOrCounter(topY + pillH / 2);
    return topY + pillH + 28;
  }

  if (lockupId === 'letterhead_bar' && !isBanner) {
    drawAuthenticLogoImage(ctx, markImg, w - pad - markSize, topY, markSize, palette);
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.ink;
    ctx.font = `800 28px ${fonts.displayFamily}`;
    ctx.fillText(brand.unionName, w - pad - markSize - 18, topY + 34);
    ctx.fillStyle = palette.muted;
    ctx.font = `600 20px ${fonts.bodyFamily}`;
    ctx.fillText(subText, w - pad - markSize - 18, topY + 64);

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.accent;
    ctx.font = '800 24px "JetBrains Mono", monospace';
    ctx.fillText(brand.unionCode, pad, topY + 34);
    ctx.fillStyle = palette.muted;
    ctx.font = '500 17px "JetBrains Mono", monospace';
    ctx.fillText(brand.officialDomain, pad, topY + 62);

    const lineY = topY + markSize + 20;
    const ruleGrad = ctx.createLinearGradient(pad, lineY, w - pad, lineY);
    ruleGrad.addColorStop(0, palette.accent);
    ruleGrad.addColorStop(0.5, palette.secondary);
    ruleGrad.addColorStop(1, palette.ink);
    ctx.fillStyle = ruleGrad;
    ctx.fillRect(pad, lineY, w - pad * 2, 4);
    return lineY + 26;
  }

  // Default: horizontal_full — matches official portal ItsuLogo cleanly
  drawAuthenticLogoImage(ctx, markImg, w - pad - markSize, topY, markSize, palette);
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.ink;
  ctx.font = `800 ${isBanner ? 27 : 26}px ${fonts.displayFamily}`;
  ctx.fillText(brand.unionName, w - pad - markSize - 18, topY + markSize * 0.44);
  ctx.fillStyle = palette.muted;
  ctx.font = `500 ${isBanner ? 19 : 20}px ${fonts.bodyFamily}`;
  ctx.fillText(`${subText} · \u2066${brand.unionCode}\u2069`, w - pad - markSize - 18, topY + markSize * 0.80);

  renderSponsorOrCounter(topY + markSize / 2);
  return topY + markSize + (isBanner ? 20 : 28);
}

export function drawFooterBar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pad: number,
  safeBottom: number,
  slide: CampaignSlide,
  brand: OfficialBrandMeta,
  palette: CampaignStylePalette,
  fonts: CampaignFontMeta
) {
  if (!slide.show.footer) return;
  const lineY = h - safeBottom - 62;
  ctx.save();
  ctx.strokeStyle = palette.surfaceBorder;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(pad, lineY);
  ctx.lineTo(w - pad, lineY);
  ctx.stroke();

  const isolateNumeric = (s: string) =>
    s.replace(/\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4}/g, (m) => `\u2066${m}\u2069`);
  const metaParts: string[] = [];
  if (slide.show.date && slide.dateLabel.trim()) metaParts.push(isolateNumeric(slide.dateLabel.trim()));
  if (slide.show.location && slide.locationLabel.trim()) metaParts.push(isolateNumeric(slide.locationLabel.trim()));
  const rawMeta = metaParts.join(' · ') || brand.officialDomain;

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.accent;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  const brandFoot = `${brand.unionCode} · ${brand.officialDomain}`;
  const brandFootW = ctx.measureText(brandFoot).width;
  ctx.save();
  ctx.direction = 'ltr';
  ctx.fillText(brandFoot, pad, lineY + 38);
  ctx.restore();

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.muted;
  ctx.font = `500 21px ${fonts.bodyFamily}`;
  const maxMetaW = Math.max(180, w - pad * 2 - brandFootW - 44);
  const fittedMeta = fitSingleLineText(ctx, rawMeta, maxMetaW);
  ctx.fillText(fittedMeta, w - pad, lineY + 38);
  ctx.restore();
}

export function drawQrBadge(
  ctx: CanvasRenderingContext2D,
  qrImg: HTMLImageElement,
  x: number,
  y: number,
  size: number,
  caption?: string,
  fonts?: CampaignFontMeta
) {
  ctx.save();
  const totalH = caption ? size + 30 : size;
  drawRoundedRect(ctx, x, y, size, totalH, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.drawImage(qrImg, x + 12, y + 12, size - 24, size - 24);
  if (caption && fonts) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 16px ${fonts.bodyFamily}`;
    ctx.fillText(caption.slice(0, 22), x + size / 2, y + size + 16);
  }
  ctx.restore();
}

export function drawKickerPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: 'right' | 'center',
  palette: CampaignStylePalette,
  fonts: CampaignFontMeta
): number {
  const clean = text.trim();
  if (!clean) return y;
  ctx.save();
  ctx.font = `700 24px ${fonts.displayFamily}`;
  const tw = Math.min(720, ctx.measureText(clean).width + 44);
  const ph = 48;
  const px = align === 'center' ? x - tw / 2 : x - tw;
  drawRoundedRect(ctx, px, y, tw, ph, 24);
  ctx.fillStyle = palette.accent;
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.accentInk;
  ctx.fillText(clean, px + tw / 2, y + 32);
  ctx.restore();
  return y + ph + 24;
}

export function drawCtaPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  align: 'right' | 'center',
  palette: CampaignStylePalette,
  fonts: CampaignFontMeta
) {
  const clean = text.trim();
  if (!clean) return;
  ctx.save();
  ctx.font = `800 27px ${fonts.displayFamily}`;
  const btnW = Math.min(maxW, Math.max(260, ctx.measureText(clean).width + 76));
  const btnH = 68;
  const bx = align === 'center' ? x - btnW / 2 : x - btnW;
  drawRoundedRect(ctx, bx, y, btnW, btnH, 16);
  ctx.fillStyle = palette.accent;
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.accentInk;
  ctx.fillText(clean, bx + btnW / 2, y + 44);
  ctx.restore();
}
