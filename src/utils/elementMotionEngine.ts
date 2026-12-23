/**
 * True Element-Level Motion Graphics Choreography Engine for ITSU.
 *
 * Unlike flat bitmap slide transitions (which move the entire slide like a sheet
 * of paper), this engine keeps the living background and authentic ITSU brand
 * chrome anchored in place while EVERY inner element (kicker pill, each headline
 * line, accent rule, subtitle, metric card, timeline node, ticket stub, speaker
 * portrait, quote marks, image frame, CTA, QR) animates independently on its own
 * staggered spring/mask curve with overlapping exit -> enter hand-offs.
 */

import QRCode from 'qrcode';
import {
  buildChoreographyTimeline,
  clamp01,
  computeAnchorStateForLayout,
  computeElementTransform,
  computeOdometerReels,
  easeInOutQuart,
  easeOutCubic,
  easeOutExpo,
  getMotionShowSystem,
  interpolateStatValue,
  lerpAnchorState,
  resolveChoreographyAtTime,
  type ElementLayerMode,
  type ElementTransform,
  type MorphAnchorState,
  type MotionShowSystemId,
  type MotionShowSystemMeta,
} from './motionChoreography';
import { buildAuthenticItsuMarkSvgString } from './printSystem';
import {
  DEFAULT_OFFICIAL_BRAND,
  getCampaignFontMeta,
  getCampaignFormatMeta,
  getCampaignStylePalette,
  resolveSlideDurationSec,
  resolveSlideLayout,
  type CampaignFontMeta,
  type CampaignFormatId,
  type CampaignLayoutId,
  type CampaignSlide,
  type CampaignStylePalette,
  type OfficialBrandMeta,
  type SocialCampaign,
} from './socialCampaign';
import { pickBestVideoMime } from './socialMotionEngine';
import {
  renderBuiltInMusicBuffer,
  scheduleShowSystemHandOffSfx,
  type BuiltInMusicId,
} from './transitionAudioEngine';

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

function roundedRectPath(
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

function wrapLines(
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

function fitLine(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (ctx.measureText(clean).width <= maxW) return clean;
  let out = clean;
  while (out.length > 2 && ctx.measureText(`${out}…`).width > maxW) {
    out = out.slice(0, -1);
  }
  return `${out.trimEnd()}…`;
}

function drawCover(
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
function withElementTransform(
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
function drawMaskedLine(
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

function hexPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rot = 0) {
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

// ============================================================================
// LAYER 0: PERSISTENT LIVING BACKGROUND (NEVER CUTS LIKE PAPER)
// ============================================================================

function drawLivingBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: CampaignStylePalette,
  system: MotionShowSystemMeta,
  globalSec: number
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, palette.bgStart);
  grad.addColorStop(0.54, palette.bgMid);
  grad.addColorStop(1, palette.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const s = system.ambientSpeed;
  // Smooth drifting radial orbs
  const orb1X = w * (0.82 + Math.sin(globalSec * 0.42 * s) * 0.08);
  const orb1Y = h * (0.14 + Math.cos(globalSec * 0.35 * s) * 0.06);
  const r1 = Math.max(w, h) * 0.54;
  const g1 = ctx.createRadialGradient(orb1X, orb1Y, 0, orb1X, orb1Y, r1);
  g1.addColorStop(0, palette.glowA);
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const orb2X = w * (0.14 + Math.cos(globalSec * 0.38 * s) * 0.07);
  const orb2Y = h * (0.88 + Math.sin(globalSec * 0.31 * s) * 0.06);
  const r2 = Math.max(w, h) * 0.5;
  const g2 = ctx.createRadialGradient(orb2X, orb2Y, 0, orb2X, orb2Y, r2);
  g2.addColorStop(0, palette.glowB);
  g2.addColorStop(1, 'transparent');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Continuously drifting geometric pattern tied to the show system
  ctx.save();
  if (system.chromeStyle === 'matrix' || system.chromeStyle === 'keynote') {
    const size = Math.max(46, Math.min(80, Math.round(w / 15)));
    const dx = size * 1.5;
    const dy = size * Math.sqrt(3);
    const driftX = (globalSec * 12 * s) % dx;
    const driftY = (globalSec * 7 * s) % dy;
    ctx.strokeStyle = palette.isLight ? 'rgba(15, 23, 42, 0.055)' : 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1.25;
    for (let col = -2; col <= Math.ceil(w / dx) + 2; col++) {
      for (let row = -2; row <= Math.ceil(h / dy) + 2; row++) {
        const cx = col * dx + driftX;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2) + driftY;
        hexPath(ctx, cx, cy, size * 0.62, 0);
        ctx.stroke();
      }
    }
    // Floating tech nodes pulsing subtly
    if (system.chromeStyle === 'matrix') {
      for (let i = 0; i < 6; i++) {
        const nx = w * ((0.12 + i * 0.16 + Math.sin(globalSec * 0.4 + i) * 0.03) % 1);
        const ny = h * ((0.2 + ((i * 0.27) % 0.65) + Math.cos(globalSec * 0.5 + i * 2) * 0.03));
        const pulse = 0.25 + 0.35 * Math.abs(Math.sin(globalSec * 1.5 + i));
        ctx.fillStyle = i % 2 === 0 ? palette.accent : palette.secondary;
        ctx.globalAlpha = pulse * 0.4;
        hexPath(ctx, nx, ny, 9 + pulse * 6, globalSec * 0.25 + i);
        ctx.fill();
      }
    }
  } else if (system.chromeStyle === 'broadcast') {
    const gap = 110;
    const offset = (globalSec * 28 * s) % gap;
    ctx.fillStyle = palette.isLight ? 'rgba(2, 132, 199, 0.045)' : 'rgba(56, 189, 248, 0.045)';
    for (let i = -h; i < w + h; i += gap) {
      const x = i - offset;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 36, 0);
      ctx.lineTo(x - h * 0.35 + 36, h);
      ctx.lineTo(x - h * 0.35, h);
      ctx.closePath();
      ctx.fill();
    }
  } else if (system.chromeStyle === 'editorial') {
    // Crisp editorial architectural grid slowly breathing
    ctx.strokeStyle = palette.isLight ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    const step = Math.round(Math.min(w, h) / 10);
    const drift = (globalSec * 5 * s) % step;
    for (let gx = drift; gx < w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
  } else {
    // Ceremony: soft diagonal silk light beam
    const bx = w * (0.2 + ((globalSec * 0.045) % 0.8));
    const beam = ctx.createLinearGradient(bx - 160, 0, bx + 160, h);
    beam.addColorStop(0, 'transparent');
    beam.addColorStop(0.5, palette.isLight ? 'rgba(16, 185, 129, 0.06)' : 'rgba(251, 191, 36, 0.055)');
    beam.addColorStop(1, 'transparent');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

// ============================================================================
// LAYER 1: PERSISTENT ANCHORED ITSU BRAND CHROME (NEVER MOVES LIKE PAPER!)
// ============================================================================

function drawPersistentBrandChrome(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pad: number,
  safeTop: number,
  safeBottom: number,
  isWide: boolean,
  brand: OfficialBrandMeta,
  palette: CampaignStylePalette,
  fonts: CampaignFontMeta,
  assets: ChoreoAssetBundle,
  system: MotionShowSystemMeta,
  activeSlideIndex: number,
  incomingIndex: number | null,
  transitionProgress: number | null,
  totalSlides: number,
  activeSlide: CampaignSlide,
  storyProgress: number,
  showStoryBar: boolean,
  globalSec: number
): number {
  const mark = palette.isLight ? assets.markColor : assets.markLight;

  // 1. Top signature tricolor brand ribbon (anchored!)
  const ribbonH = isWide ? 8 : 10;
  const rGrad = ctx.createLinearGradient(0, 0, w, 0);
  rGrad.addColorStop(0, '#10B981');
  rGrad.addColorStop(0.45, '#0284C7');
  rGrad.addColorStop(1, palette.accent);
  ctx.fillStyle = rGrad;
  ctx.fillRect(0, 0, w, ribbonH);

  // Subtle traveling highlight along ribbon
  const hlX = ((globalSec * w * 0.24) % (w * 1.4)) - w * 0.2;
  const hlGrad = ctx.createLinearGradient(hlX, 0, hlX + w * 0.18, 0);
  hlGrad.addColorStop(0, 'transparent');
  hlGrad.addColorStop(0.5, 'rgba(255,255,255,0.65)');
  hlGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = hlGrad;
  ctx.fillRect(0, 0, w, ribbonH);

  // 2. Optional Story Progress Bar at very top
  if (showStoryBar && totalSlides > 1) {
    const bp = Math.max(18, Math.round(pad * 0.55));
    const bt = ribbonH + (isWide ? 10 : 16);
    const gap = 8;
    const segW = (w - bp * 2 - gap * (totalSlides - 1)) / totalSlides;
    const segH = isWide ? 5 : 6;
    const currentIdx = incomingIndex !== null && (transitionProgress ?? 0) > 0.35 ? incomingIndex : activeSlideIndex;
    for (let s = 0; s < totalSlides; s++) {
      const sx = w - bp - segW - s * (segW + gap);
      roundedRectPath(ctx, sx, bt, segW, segH, segH / 2);
      ctx.fillStyle = palette.isLight ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.24)';
      ctx.fill();
      const fill = s < currentIdx ? 1 : s === currentIdx ? clamp01(storyProgress) : 0;
      if (fill > 0) {
        const fw = segW * fill;
        roundedRectPath(ctx, sx + (segW - fw), bt, fw, segH, segH / 2);
        ctx.fillStyle = palette.accent;
        ctx.fill();
      }
    }
  }

  // 3. Anchored corner reticle ticks (matrix/keynote subtle elegance)
  if (system.chromeStyle === 'matrix' || system.chromeStyle === 'keynote') {
    const inset = Math.round(Math.min(w, h) * 0.024);
    const len = Math.max(24, Math.round(Math.min(w, h) * 0.036));
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.globalAlpha = palette.isLight ? 0.4 : 0.48;
    ctx.lineWidth = 3;
    const cs: [number, number, number, number][] = [
      [inset, inset, 1, 1],
      [w - inset, inset, -1, 1],
      [inset, h - inset, 1, -1],
      [w - inset, h - inset, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of cs) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * len, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Anchored authentic ITSU logo mark (subtle arrival pulse ONLY during transition!)
  const markSize = isWide ? 66 : 72;
  const topY = safeTop;
  const pulse =
    transitionProgress !== null
      ? Math.sin(clamp01(transitionProgress) * Math.PI)
      : 0;
  const markCx = w - pad - markSize / 2;
  const markCy = topY + markSize / 2;

  if (pulse > 0.02) {
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = pulse * 0.65;
    hexPath(ctx, markCx, markCy, markSize * (0.6 + pulse * 0.25), pulse * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  if (pulse > 0) {
    ctx.translate(markCx, markCy);
    ctx.scale(1 + pulse * 0.08, 1 + pulse * 0.08);
    ctx.translate(-markCx, -markCy);
  }
  if (mark) {
    ctx.drawImage(mark, w - pad - markSize, topY, markSize, markSize);
  } else {
    hexPath(ctx, markCx, markCy, markSize * 0.42, -Math.PI / 2);
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.restore();

  // Official exact Union Name + Institution (pinned!)
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.ink;
  ctx.font = `800 ${isWide ? 24 : 25}px ${fonts.displayFamily}`;
  ctx.fillText(brand.unionName, w - pad - markSize - 16, topY + markSize * 0.44);
  ctx.fillStyle = palette.muted;
  ctx.font = `500 ${isWide ? 17 : 18}px ${fonts.bodyFamily}`;
  ctx.fillText(
    `${brand.institutionLabel} · ${brand.universityLabel} · \u2066${brand.unionCode}\u2069`,
    w - pad - markSize - 16,
    topY + markSize * 0.8
  );
  ctx.restore();

  // Broadcast live badge indicator (left side) OR rolling odometer slide counter!
  if (totalSlides > 1) {
    const pillW = 104;
    const pillH = 42;
    const pillX = pad;
    const pillY = topY + markSize / 2 - pillH / 2;
    roundedRectPath(ctx, pillX, pillY, pillW, pillH, 21);
    ctx.fillStyle = palette.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = palette.surfaceBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Odometer rolling number animation inside fixed clip box!
    ctx.save();
    roundedRectPath(ctx, pillX, pillY, pillW, pillH, 21);
    ctx.clip();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillStyle = palette.ink;
    const cx = pillX + pillW / 2;
    const base = pillY + 27;

    if (incomingIndex !== null && transitionProgress !== null) {
      const rp = easeInOutQuart(clamp01((transitionProgress - 0.12) / 0.65));
      ctx.globalAlpha = 1 - rp;
      ctx.fillText(
        `${String(activeSlideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`,
        cx,
        base - rp * 30
      );
      ctx.globalAlpha = rp;
      ctx.fillText(
        `${String(incomingIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`,
        cx,
        base + (1 - rp) * 30
      );
    } else {
      ctx.fillText(
        `${String(activeSlideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`,
        cx,
        base
      );
    }
    ctx.restore();

    // Broadcast live pulsing dot next to counter
    if (system.chromeStyle === 'broadcast') {
      const dotX = pillX + pillW + 22;
      const dotY = pillY + pillH / 2;
      const dotPulse = 0.45 + 0.55 * Math.sin(globalSec * 5.2);
      ctx.save();
      ctx.fillStyle = '#EF4444';
      ctx.globalAlpha = dotPulse;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 5. Anchored persistent footer bar
  const lineY = h - safeBottom - 56;
  ctx.save();
  ctx.strokeStyle = palette.surfaceBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, lineY);
  ctx.lineTo(w - pad, lineY);
  ctx.stroke();

  if (system.chromeStyle === 'broadcast') {
    // Live glowing ticker sweep on footer rail
    const tickX = w - pad - ((globalSec * 280) % (w - pad * 2));
    const tg = ctx.createLinearGradient(tickX - 80, lineY, tickX + 80, lineY);
    tg.addColorStop(0, 'transparent');
    tg.addColorStop(0.5, palette.accent);
    tg.addColorStop(1, 'transparent');
    ctx.strokeStyle = tg;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pad, lineY);
    ctx.lineTo(w - pad, lineY);
    ctx.stroke();
  }

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.accent;
  ctx.font = '700 18px "JetBrains Mono", monospace';
  const brandFoot = `${brand.unionCode} · ${brand.officialDomain}`;
  const bfw = ctx.measureText(brandFoot).width;
  ctx.fillText(brandFoot, pad, lineY + 34);

  const metaParts: string[] = [];
  if (activeSlide.show.date && activeSlide.dateLabel.trim()) metaParts.push(activeSlide.dateLabel.trim());
  if (activeSlide.show.location && activeSlide.locationLabel.trim()) metaParts.push(activeSlide.locationLabel.trim());
  const rawMeta = metaParts.join(' · ') || `${brand.institutionLabel} — ${brand.universityLabel}`;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.muted;
  ctx.font = `500 19px ${fonts.bodyFamily}`;
  ctx.fillText(fitLine(ctx, rawMeta, Math.max(160, w - pad * 2 - bfw - 40)), w - pad, lineY + 34);
  ctx.restore();

  return topY + markSize + (isWide ? 24 : 32);
}

// ============================================================================
// LAYER 2: INDEPENDENTLY CHOREOGRAPHED SLIDE ELEMENTS
// ============================================================================

interface SlideDrawContext {
  slide: CampaignSlide;
  slideIndex: number;
  mode: ElementLayerMode;
  phaseProgress: number;
  w: number;
  h: number;
  pad: number;
  bodyTop: number;
  bodyBottom: number;
  isWide: boolean;
  palette: CampaignStylePalette;
  fonts: CampaignFontMeta;
  brand: OfficialBrandMeta;
  system: MotionShowSystemMeta;
  assets: ChoreoAssetBundle;
  globalSec: number;
}

function getEl(dc: SlideDrawContext, order: number, totalOrders: number, dirX: 1 | -1 | 0 = 1, dirY?: 1 | -1 | 0) {
  return computeElementTransform({
    mode: dc.mode,
    phaseProgress: dc.phaseProgress,
    order,
    totalOrders,
    w: dc.w,
    h: dc.h,
    system: dc.system,
    dirX,
    dirY,
  });
}

function drawKicker(
  ctx: CanvasRenderingContext2D,
  dc: SlideDrawContext,
  x: number,
  y: number,
  align: 'right' | 'center',
  t: ElementTransform
): number {
  const clean = dc.slide.kicker.trim();
  if (!dc.slide.show.kicker || !clean) return y;
  ctx.save();
  ctx.font = `700 ${dc.isWide ? 22 : 24}px ${dc.fonts.displayFamily}`;
  const tw = Math.min(680, ctx.measureText(clean).width + 42);
  const ph = dc.isWide ? 42 : 46;
  const px = align === 'center' ? x - tw / 2 : x - tw;
  withElementTransform(ctx, t, px + tw / 2, y + ph / 2, () => {
    roundedRectPath(ctx, px, y, tw, ph, ph / 2);
    ctx.fillStyle = dc.palette.accent;
    ctx.fill();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = dc.palette.accentInk;
    ctx.fillText(clean, px + tw / 2, y + ph * 0.68);
  });
  ctx.restore();
  return y + ph + 20;
}

function drawCtaButton(
  ctx: CanvasRenderingContext2D,
  dc: SlideDrawContext,
  x: number,
  y: number,
  maxW: number,
  align: 'right' | 'center',
  t: ElementTransform
) {
  const clean = dc.slide.ctaLabel.trim();
  if (!dc.slide.show.cta || !clean) return;
  ctx.save();
  ctx.font = `800 ${dc.isWide ? 24 : 26}px ${dc.fonts.displayFamily}`;
  const bw = Math.min(maxW, Math.max(240, ctx.measureText(clean).width + 68));
  const bh = dc.isWide ? 60 : 66;
  const bx = align === 'center' ? x - bw / 2 : x - bw;
  withElementTransform(ctx, t, bx + bw / 2, y + bh / 2, () => {
    roundedRectPath(ctx, bx, y, bw, bh, 16);
    ctx.fillStyle = dc.palette.accent;
    ctx.shadowColor = `${dc.palette.accent}55`;
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = dc.palette.accentInk;
    ctx.fillText(clean, bx + bw / 2, y + bh * 0.64);
  });
  ctx.restore();
}

function drawQrCard(
  ctx: CanvasRenderingContext2D,
  qrImg: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  caption: string,
  fonts: CampaignFontMeta,
  t: ElementTransform
) {
  if (!qrImg) return;
  withElementTransform(ctx, t, x + size / 2, y + size / 2, () => {
    const th = size + 28;
    roundedRectPath(ctx, x, y, size, th, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.drawImage(qrImg, x + 10, y + 10, size - 20, size - 20);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 15px ${fonts.bodyFamily}`;
    ctx.fillText(caption, x + size / 2, y + size + 16);
  });
}

function drawSlideElements(ctx: CanvasRenderingContext2D, dc: SlideDrawContext) {
  const { w, h, pad, bodyTop, bodyBottom, isWide, slide, palette, fonts, brand, system, assets, globalSec } = dc;
  const contentW = w - pad * 2;
  const availableH = Math.max(240, bodyBottom - bodyTop);
  const layoutId: CampaignLayoutId = resolveSlideLayout(slide);
  const baseTitleSize = Math.round((isWide ? 56 : 58) * (slide.titleScale || 1));
  const alignCenter = slide.textAlign === 'center' && layoutId !== 'split_brand';
  const textX = alignCenter ? w / 2 : w - pad;
  const align: 'right' | 'center' = alignCenter ? 'center' : 'right';
  const bgImg = assets.slideImages.get(slide.id) ?? null;
  const qrImg = assets.qrImages.get(slide.id) ?? null;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'alphabetic';

  // ---------------- BENTO METRICS: Counting Numerals + Staggered Cards ----------------
  if (layoutId === 'bento_metrics') {
    const stats = slide.stats.slice(0, 4);
    const totalOrders = 4 + stats.length;
    let cy = bodyTop + 10;

    cy = drawKicker(ctx, dc, textX, cy, align, getEl(dc, 0, totalOrders, 1));

    ctx.font = `800 ${Math.round(baseTitleSize * 0.84)}px ${fonts.displayFamily}`;
    const tLines = wrapLines(ctx, slide.title, contentW, 2);
    tLines.forEach((line, i) => {
      drawMaskedLine(ctx, line, textX, cy + 44 + i * Math.round(baseTitleSize * 0.96), baseTitleSize * 0.84, getEl(dc, 1 + i, totalOrders, 1), align, palette.ink, system);
    });
    cy += 44 + tLines.length * Math.round(baseTitleSize * 0.96) + 28;

    const gap = 22;
    if (!isWide && stats.length > 0) {
      const hero = stats[0];
      const heroH = Math.min(255, availableH * 0.36);
      const heroT = getEl(dc, 3, totalOrders, 1);
      const countP = dc.mode === 'enter' && system.animateCounters ? heroT.drawProgress : 1;

      withElementTransform(ctx, heroT, w / 2, cy + heroH / 2, () => {
        roundedRectPath(ctx, pad, cy, contentW, heroH, 28);
        const hg = ctx.createLinearGradient(pad, cy, pad + contentW, cy + heroH);
        hg.addColorStop(0, palette.accent);
        hg.addColorStop(1, palette.secondary);
        ctx.fillStyle = hg;
        ctx.fill();

        ctx.textAlign = 'right';
        ctx.fillStyle = palette.accentInk;
        ctx.font = `700 30px ${fonts.displayFamily}`;
        ctx.fillText(hero.label, w - pad - 44, cy + 72);
        ctx.font = '800 102px "JetBrains Mono", monospace';
        ctx.fillText(interpolateStatValue(hero.value, countP), w - pad - 44, cy + heroH - 64);

        const prog = (Math.max(8, Math.min(100, hero.progress ?? 86)) / 100) * countP;
        roundedRectPath(ctx, pad + 44, cy + heroH - 36, contentW - 88, 12, 6);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fill();
        roundedRectPath(ctx, pad + 44 + (contentW - 88) * (1 - prog), cy + heroH - 36, (contentW - 88) * prog, 12, 6);
        ctx.fillStyle = palette.accentInk;
        ctx.fill();
      });

      cy += heroH + gap;
      const rest = stats.slice(1);
      const cols = rest.length >= 2 ? 2 : 1;
      const cellW = (contentW - gap * (cols - 1)) / cols;
      const cellH = Math.min(230, Math.max(170, bodyBottom - cy - 12));

      rest.forEach((st, idx) => {
        const col = idx % cols;
        const rx = w - pad - (col + 1) * cellW - col * gap;
        const ct = getEl(dc, 4 + idx, totalOrders, idx % 2 === 0 ? 1 : -1);
        const cp = dc.mode === 'enter' && system.animateCounters ? ct.drawProgress : 1;

        withElementTransform(ctx, ct, rx + cellW / 2, cy + cellH / 2, () => {
          roundedRectPath(ctx, rx, cy, cellW, cellH, 24);
          ctx.fillStyle = palette.surface;
          ctx.fill();
          ctx.strokeStyle = palette.surfaceBorder;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = idx % 2 === 0 ? palette.secondary : palette.accent;
          ctx.font = '800 76px "JetBrains Mono", monospace';
          ctx.fillText(interpolateStatValue(st.value, cp), rx + cellW / 2, cy + cellH * 0.48);
          ctx.fillStyle = palette.ink;
          ctx.font = `700 25px ${fonts.displayFamily}`;
          ctx.fillText(st.label, rx + cellW / 2, cy + cellH * 0.72);

          const pVal = (Math.max(12, Math.min(100, st.progress ?? 78)) / 100) * cp;
          roundedRectPath(ctx, rx + 30, cy + cellH - 28, cellW - 60, 10, 5);
          ctx.fillStyle = palette.surfaceAlt;
          ctx.fill();
          roundedRectPath(ctx, rx + 30, cy + cellH - 28, (cellW - 60) * pVal, 10, 5);
          ctx.fillStyle = idx % 2 === 0 ? palette.secondary : palette.accent;
          ctx.fill();
        });
      });
    } else {
      const cols = Math.max(1, stats.length);
      const cellW = (contentW - gap * (cols - 1)) / cols;
      const cellH = Math.min(300, bodyBottom - cy - 18);
      stats.forEach((st, idx) => {
        const cx = w - pad - (idx + 1) * cellW - idx * gap;
        const ct = getEl(dc, 3 + idx, totalOrders, idx % 2 === 0 ? 1 : -1);
        const cp = dc.mode === 'enter' && system.animateCounters ? ct.drawProgress : 1;

        withElementTransform(ctx, ct, cx + cellW / 2, cy + cellH / 2, () => {
          roundedRectPath(ctx, cx, cy, cellW, cellH, 26);
          ctx.fillStyle = idx === 0 ? palette.accent : palette.surface;
          ctx.fill();
          if (idx !== 0) {
            ctx.strokeStyle = palette.surfaceBorder;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          ctx.textAlign = 'center';
          ctx.fillStyle = idx === 0 ? palette.accentInk : palette.secondary;
          ctx.font = '800 84px "JetBrains Mono", monospace';
          ctx.fillText(interpolateStatValue(st.value, cp), cx + cellW / 2, cy + cellH * 0.48);
          ctx.fillStyle = idx === 0 ? palette.accentInk : palette.ink;
          ctx.font = `700 25px ${fonts.displayFamily}`;
          ctx.fillText(st.label, cx + cellW / 2, cy + cellH * 0.72);

          const pVal = (Math.max(12, Math.min(100, st.progress ?? 82)) / 100) * cp;
          roundedRectPath(ctx, cx + 32, cy + cellH - 34, cellW - 64, 10, 5);
          ctx.fillStyle = idx === 0 ? 'rgba(0,0,0,0.2)' : palette.surfaceAlt;
          ctx.fill();
          roundedRectPath(ctx, cx + 32, cy + cellH - 34, (cellW - 64) * pVal, 10, 5);
          ctx.fillStyle = idx === 0 ? palette.accentInk : palette.accent;
          ctx.fill();
        });
      });
    }
    ctx.restore();
    return;
  }

  // ---------------- TIMELINE FLOW: Self-Drawing Rail + Cascading Node Cards ----------------
  if (layoutId === 'timeline_flow') {
    const items = slide.bullets.filter((b) => b.trim()).slice(0, 5);
    const totalOrders = 3 + items.length;
    let cy = bodyTop + 10;

    cy = drawKicker(ctx, dc, textX, cy, align, getEl(dc, 0, totalOrders, 1));
    ctx.font = `800 ${Math.round(baseTitleSize * 0.82)}px ${fonts.displayFamily}`;
    const tLines = wrapLines(ctx, slide.title, contentW, 2);
    tLines.forEach((line, i) => {
      drawMaskedLine(ctx, line, textX, cy + 42 + i * Math.round(baseTitleSize * 0.96), baseTitleSize * 0.82, getEl(dc, 1 + i, totalOrders, 1), align, palette.ink, system);
    });
    cy += 42 + tLines.length * Math.round(baseTitleSize * 0.96) + 28;

    const gap = isWide ? 16 : 22;
    const itemH = Math.min(126, Math.floor((bodyBottom - cy - gap * Math.max(0, items.length - 1)) / Math.max(1, items.length)));
    const railX = w - pad - 32;

    if (items.length > 1) {
      const railT = getEl(dc, 2, totalOrders, 0);
      const yStart = cy + itemH / 2;
      const yFullEnd = cy + (items.length - 1) * (itemH + gap) + itemH / 2;
      const yCur = yStart + (yFullEnd - yStart) * railT.drawProgress;
      ctx.save();
      ctx.globalAlpha = railT.alpha;
      const tg = ctx.createLinearGradient(0, yStart, 0, yFullEnd);
      tg.addColorStop(0, palette.accent);
      tg.addColorStop(1, palette.secondary);
      ctx.strokeStyle = tg;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(railX, yStart);
      ctx.lineTo(railX, yCur);
      ctx.stroke();
      ctx.restore();
    }

    items.forEach((item, idx) => {
      const iy = cy + idx * (itemH + gap);
      const cardW = contentW - 84;
      const cardT = getEl(dc, 3 + idx, totalOrders, 1);

      withElementTransform(ctx, cardT, pad + cardW / 2, iy + itemH / 2, () => {
        roundedRectPath(ctx, pad, iy, cardW, itemH, 20);
        ctx.fillStyle = palette.surface;
        ctx.fill();
        ctx.strokeStyle = palette.surfaceBorder;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Highlight accent side notch
        roundedRectPath(ctx, pad + cardW - 7, iy + 14, 7, itemH - 28, 3);
        ctx.fillStyle = idx === 0 ? palette.accent : palette.secondary;
        ctx.fill();

        ctx.textAlign = 'right';
        ctx.fillStyle = palette.ink;
        ctx.font = `600 ${isWide ? 25 : 27}px ${fonts.bodyFamily}`;
        const lines = wrapLines(ctx, item, cardW - 58, 2);
        lines.forEach((line, li) => {
          ctx.fillText(line, pad + cardW - 28, iy + itemH / 2 + (lines.length === 1 ? 9 : -8 + li * 34));
        });
      });

      // Numbered circle pops in independently right after rail hits it
      withElementTransform(ctx, cardT, railX, iy + itemH / 2, () => {
        ctx.beginPath();
        ctx.arc(railX, iy + itemH / 2, 26, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 ? palette.accent : palette.secondary;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = palette.bgMid;
        ctx.stroke();
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.accentInk;
        ctx.font = '800 22px "JetBrains Mono", monospace';
        ctx.fillText(String(idx + 1).padStart(2, '0'), railX, iy + itemH / 2 + 8);
      });
    });

    ctx.restore();
    return;
  }

  // ---------------- TICKET EVENT: Stub slides from Left, Body from Right! ----------------
  if (layoutId === 'ticket_event') {
    const ticketY = bodyTop + (isWide ? 18 : 34);
    const ticketH = Math.min(availableH - 28, isWide ? 450 : 740);
    const stubW = isWide ? 300 : Math.round(contentW * 0.34);
    const bodyW = contentW - stubW;
    const totalOrders = 6;

    const stubT = getEl(dc, 0, totalOrders, -1); // Left side joins from LEFT!
    const mainT = getEl(dc, 1, totalOrders, 1);  // Right side joins from RIGHT!

    // Left stub
    withElementTransform(ctx, stubT, pad + stubW / 2, ticketY + ticketH / 2, () => {
      roundedRectPath(ctx, pad, ticketY, stubW, ticketH, 28);
      const sg = ctx.createLinearGradient(pad, ticketY, pad + stubW, ticketY + ticketH);
      sg.addColorStop(0, palette.accent);
      sg.addColorStop(1, palette.secondary);
      ctx.fillStyle = sg;
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = palette.accentInk;
      ctx.font = `800 ${isWide ? 108 : 118}px "JetBrains Mono", monospace`;
      ctx.fillText(slide.dateBig || '29', pad + stubW / 2, ticketY + (qrImg ? ticketH * 0.34 : ticketH * 0.48));
      ctx.font = `800 ${isWide ? 34 : 36}px ${fonts.displayFamily}`;
      ctx.fillText(slide.dateMonth || 'ديسمبر', pad + stubW / 2, ticketY + (qrImg ? ticketH * 0.45 : ticketH * 0.6));

      if (qrImg) {
        const qs = Math.min(stubW - 56, isWide ? 156 : 182);
        drawQrCard(ctx, qrImg, pad + (stubW - qs) / 2, ticketY + ticketH - qs - 52, qs, 'بطاقة التسجيل', fonts, getEl(dc, 4, totalOrders, -1));
      }
    });

    // Right ticket main body
    const mainX = pad + stubW + 10;
    const innerRight = mainX + bodyW - 44;
    const innerW = bodyW - 78;
    withElementTransform(ctx, mainT, mainX + bodyW / 2, ticketY + ticketH / 2, () => {
      roundedRectPath(ctx, mainX, ticketY, bodyW - 10, ticketH, 28);
      ctx.fillStyle = palette.surface;
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    });

    // Elements INSIDE the ticket body animate individually!
    let cy = ticketY + 50;
    cy = drawKicker(ctx, dc, innerRight, cy, 'right', getEl(dc, 2, totalOrders, 1));
    const tSize = Math.round(baseTitleSize * 0.84);
    ctx.font = `800 ${tSize}px ${fonts.displayFamily}`;
    const tLines = wrapLines(ctx, slide.title, innerW, 3);
    tLines.forEach((line, i) => {
      drawMaskedLine(ctx, line, innerRight, cy + 44 + i * (tSize + 12), tSize, getEl(dc, 2 + i, totalOrders, 1), 'right', palette.ink, system);
    });
    cy += 44 + tLines.length * (tSize + 12) + 16;

    if (slide.subtitle.trim()) {
      ctx.font = `500 ${isWide ? 24 : 26}px ${fonts.bodyFamily}`;
      wrapLines(ctx, slide.subtitle, innerW, 3).forEach((line, i) => {
        drawMaskedLine(ctx, line, innerRight, cy + i * 38, 25, getEl(dc, 4, totalOrders, 1), 'right', palette.muted, system);
      });
    }
    drawCtaButton(ctx, dc, innerRight, ticketY + ticketH - 100, innerW, 'right', getEl(dc, 5, totalOrders, 1));

    ctx.restore();
    return;
  }

  // ---------------- SPOTLIGHT SPEAKER: Orbiting Rings + Side Fly-In Text ----------------
  if (layoutId === 'spotlight_speaker') {
    const cx = isWide ? pad + 210 : w / 2;
    const cy = isWide ? bodyTop + availableH * 0.44 : bodyTop + 160;
    const r = isWide ? 140 : 130;
    const totalOrders = 6;

    const ringT = getEl(dc, 0, totalOrders, -1);
    withElementTransform(ctx, ringT, cx, cy, () => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(globalSec * 0.45);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-globalSec * 0.6);
      ctx.strokeStyle = palette.secondary;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 42, 0, Math.PI * 1.15);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      if (bgImg) {
        drawCover(ctx, bgImg, cx - r, cy - r, r * 2, r * 2, 1.04 + 0.04 * Math.sin(globalSec * 0.5));
      } else {
        const mg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        mg.addColorStop(0, '#0284C7');
        mg.addColorStop(1, '#10B981');
        ctx.fillStyle = mg;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        if (assets.markLight) ctx.drawImage(assets.markLight, cx - 64, cy - 64, 128, 128);
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.stroke();
    });

    const tx = isWide ? w - pad : w / 2;
    const tMaxW = isWide ? contentW - 440 : contentW - 40;
    const ta: 'right' | 'center' = isWide ? 'right' : 'center';
    let ty = isWide ? bodyTop + 42 : cy + r + 68;
    ty = drawKicker(ctx, dc, tx, ty, ta, getEl(dc, 1, totalOrders, 1));

    ctx.font = `800 34px ${fonts.displayFamily}`;
    drawMaskedLine(ctx, slide.speakerName, tx, ty + 34, 34, getEl(dc, 2, totalOrders, 1), ta, palette.accent, system);
    ctx.font = `500 22px ${fonts.bodyFamily}`;
    drawMaskedLine(ctx, slide.speakerRole, tx, ty + 68, 22, getEl(dc, 3, totalOrders, 1), ta, palette.muted, system);

    const ts = Math.round(baseTitleSize * 0.76);
    ctx.font = `800 ${ts}px ${fonts.displayFamily}`;
    wrapLines(ctx, slide.title, tMaxW, 3).forEach((line, i) => {
      drawMaskedLine(ctx, line, tx, ty + 140 + i * (ts + 14), ts, getEl(dc, 3 + i, totalOrders, 1), ta, palette.ink, system);
    });
    drawCtaButton(ctx, dc, tx, bodyBottom - 90, tMaxW, ta, getEl(dc, 5, totalOrders, 1));

    ctx.restore();
    return;
  }

  // ---------------- QUOTE IMPACT: Giant Marks Drift In + Rising Lines ----------------
  if (layoutId === 'quote_impact') {
    const midY = bodyTop + availableH * 0.44;
    const totalOrders = 6;
    const markRightT = getEl(dc, 0, totalOrders, 1);
    const markLeftT = getEl(dc, 0, totalOrders, -1);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `800 200px ${fonts.displayFamily}`;
    withElementTransform(ctx, markRightT, w - pad - 90, bodyTop + 110, () => {
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha *= 0.28;
      ctx.fillText('«', w - pad - 90, bodyTop + 135);
    });
    withElementTransform(ctx, markLeftT, pad + 90, bodyBottom - 60, () => {
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha *= 0.28;
      ctx.fillText('»', pad + 90, bodyBottom - 35);
    });
    ctx.restore();

    const qs = Math.round(baseTitleSize * 0.84);
    ctx.font = `800 ${qs}px ${fonts.displayFamily}`;
    const qLines = wrapLines(ctx, slide.title, contentW - 80, 4);
    const startY = midY - ((qLines.length - 1) * (qs + 18)) / 2;
    qLines.forEach((line, i) => {
      drawMaskedLine(ctx, line, w / 2, startY + i * (qs + 18), qs, getEl(dc, 1 + i, totalOrders, 1), 'center', palette.ink, system);
    });

    const ruleT = getEl(dc, 3, totalOrders, 0);
    const ruleW = 120 * ruleT.drawProgress;
    ctx.save();
    ctx.globalAlpha = ruleT.alpha;
    ctx.fillStyle = palette.accent;
    ctx.fillRect(w / 2 - ruleW / 2, startY + qLines.length * (qs + 16) + 12, ruleW, 6);
    ctx.restore();

    ctx.font = `700 26px ${fonts.bodyFamily}`;
    drawMaskedLine(ctx, slide.speakerName || brand.unionName, w / 2, startY + qLines.length * (qs + 16) + 64, 26, getEl(dc, 4, totalOrders, 1), 'center', palette.muted, system);

    ctx.restore();
    return;
  }

  // ---------------- SPLIT BRAND: Masked Photo Panel + Kinetic Text Column ----------------
  if (layoutId === 'split_brand') {
    const totalOrders = 6;
    const panelT = getEl(dc, 0, totalOrders, -1);

    if (isWide) {
      const splitX = Math.round(w * 0.42);
      withElementTransform(ctx, panelT, splitX / 2, h / 2, () => {
        const px = pad;
        const py = bodyTop + 10;
        const pw = splitX - pad - 18;
        const ph = bodyBottom - py - 10;
        roundedRectPath(ctx, px, py, pw, ph, 26);
        ctx.save();
        ctx.clip();
        if (bgImg) {
          drawCover(ctx, bgImg, px, py, pw, ph, 1.03 + 0.05 * Math.sin(globalSec * 0.45));
        } else {
          const pg = ctx.createLinearGradient(px, py, px + pw, py + ph);
          pg.addColorStop(0, '#0284C7');
          pg.addColorStop(1, '#10B981');
          ctx.fillStyle = pg;
          ctx.fillRect(px, py, pw, ph);
          if (assets.markLight) {
            ctx.globalAlpha *= 0.3;
            ctx.drawImage(assets.markLight, px + pw / 2 - 110, py + ph / 2 - 110, 220, 220);
          }
        }
        ctx.restore();
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 3;
        roundedRectPath(ctx, px, py, pw, ph, 26);
        ctx.stroke();
      });

      const rx = w - pad;
      const rw = w - splitX - pad - 24;
      let cy = bodyTop + 34;
      cy = drawKicker(ctx, dc, rx, cy, 'right', getEl(dc, 1, totalOrders, 1));
      const ts = Math.round(baseTitleSize * 0.92);
      ctx.font = `800 ${ts}px ${fonts.displayFamily}`;
      const tLines = wrapLines(ctx, slide.title, rw, 3);
      tLines.forEach((line, i) => {
        drawMaskedLine(ctx, line, rx, cy + 48 + i * (ts + 12), ts, getEl(dc, 2 + i, totalOrders, 1), 'right', palette.ink, system);
      });
      cy += 48 + tLines.length * (ts + 12) + 18;
      if (slide.subtitle.trim()) {
        ctx.font = `500 25px ${fonts.bodyFamily}`;
        wrapLines(ctx, slide.subtitle, rw, 3).forEach((line, i) => {
          drawMaskedLine(ctx, line, rx, cy + i * 38, 25, getEl(dc, 4, totalOrders, 1), 'right', palette.muted, system);
        });
      }
      drawCtaButton(ctx, dc, rx, bodyBottom - 84, rw, 'right', getEl(dc, 5, totalOrders, 1));
      ctx.restore();
      return;
    }

    // Portrait split
    const imgH = Math.round(availableH * 0.44);
    withElementTransform(ctx, panelT, w / 2, bodyTop + imgH / 2, () => {
      roundedRectPath(ctx, pad, bodyTop, contentW, imgH, 28);
      ctx.save();
      ctx.clip();
      if (bgImg) {
        drawCover(ctx, bgImg, pad, bodyTop, contentW, imgH, 1.03 + 0.05 * Math.sin(globalSec * 0.45));
      } else {
        const pg = ctx.createLinearGradient(pad, bodyTop, pad + contentW, bodyTop + imgH);
        pg.addColorStop(0, '#0C4A6E');
        pg.addColorStop(0.55, '#0284C7');
        pg.addColorStop(1, '#10B981');
        ctx.fillStyle = pg;
        ctx.fillRect(pad, bodyTop, contentW, imgH);
        if (assets.markLight) {
          ctx.globalAlpha *= 0.28;
          ctx.drawImage(assets.markLight, w / 2 - 110, bodyTop + imgH / 2 - 110, 220, 220);
        }
      }
      ctx.restore();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 3;
      roundedRectPath(ctx, pad, bodyTop, contentW, imgH, 28);
      ctx.stroke();
    });

    let cy = bodyTop + imgH + 40;
    cy = drawKicker(ctx, dc, w - pad, cy, 'right', getEl(dc, 1, totalOrders, 1));
    ctx.font = `800 ${baseTitleSize}px ${fonts.displayFamily}`;
    const tLines = wrapLines(ctx, slide.title, contentW, 3);
    tLines.forEach((line, i) => {
      drawMaskedLine(ctx, line, w - pad, cy + 44 + i * (baseTitleSize + 12), baseTitleSize, getEl(dc, 2 + i, totalOrders, 1), 'right', palette.ink, system);
    });
    cy += 44 + tLines.length * (baseTitleSize + 12) + 14;
    if (slide.subtitle.trim()) {
      ctx.font = `500 26px ${fonts.bodyFamily}`;
      wrapLines(ctx, slide.subtitle, contentW - (qrImg ? 180 : 0), 3).forEach((line, i) => {
        drawMaskedLine(ctx, line, w - pad, cy + i * 40, 26, getEl(dc, 4, totalOrders, 1), 'right', palette.muted, system);
      });
    }
    drawCtaButton(ctx, dc, w - pad, bodyBottom - 96, contentW - (qrImg ? 190 : 0), 'right', getEl(dc, 5, totalOrders, 1));
    drawQrCard(ctx, qrImg, pad, bodyBottom - 186, 152, 'امسح للتفاصيل', fonts, getEl(dc, 5, totalOrders, -1));
    ctx.restore();
    return;
  }

  // ---------------- OFFICIAL DECREE: Document Card Settles + Text Inside Animates ----------------
  if (layoutId === 'official_decree') {
    const innerPad = isWide ? 56 : 42;
    const boxY = bodyTop + 12;
    const boxH = Math.max(280, bodyBottom - boxY - 12);
    const totalOrders = 6;

    withElementTransform(ctx, getEl(dc, 0, totalOrders, 0), w / 2, boxY + boxH / 2, () => {
      roundedRectPath(ctx, pad, boxY, contentW, boxH, 24);
      ctx.fillStyle = palette.isLight ? 'rgba(255,255,255,0.92)' : palette.surface;
      ctx.fill();
      ctx.strokeStyle = palette.surfaceBorder;
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    if (slide.refCode) {
      withElementTransform(ctx, getEl(dc, 1, totalOrders, -1), pad + innerPad + 124, boxY + 50, () => {
        roundedRectPath(ctx, pad + innerPad, boxY + 28, 248, 42, 10);
        ctx.fillStyle = palette.surfaceAlt;
        ctx.fill();
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.ink;
        ctx.font = '700 17px "JetBrains Mono", monospace';
        ctx.fillText(slide.refCode!, pad + innerPad + 124, boxY + 56);
      });
    }

    ctx.font = `800 24px ${fonts.displayFamily}`;
    drawMaskedLine(ctx, slide.kicker || 'بيان رسمي', w - pad - innerPad, boxY + 58, 24, getEl(dc, 1, totalOrders, 1), 'right', palette.secondary, system);

    const ts = Math.round(baseTitleSize * 0.78);
    ctx.font = `800 ${ts}px ${fonts.displayFamily}`;
    const stLines = wrapLines(ctx, slide.title, contentW - innerPad * 2, 2);
    stLines.forEach((line, i) => {
      drawMaskedLine(ctx, line, w - pad - innerPad, boxY + 138 + i * (ts + 12), ts, getEl(dc, 2 + i, totalOrders, 1), 'right', palette.ink, system);
    });

    const ruleY = boxY + 162 + stLines.length * (ts + 8);
    const rt = getEl(dc, 3, totalOrders, 1);
    ctx.save();
    ctx.fillStyle = palette.secondary;
    ctx.fillRect(w - pad - innerPad - 130 * rt.drawProgress, ruleY, 130 * rt.drawProgress, 5);
    ctx.restore();

    const bodyText = slide.body.trim() || slide.subtitle.trim();
    ctx.font = `500 ${isWide ? 26 : 28}px ${fonts.bodyFamily}`;
    wrapLines(ctx, bodyText, contentW - innerPad * 2, 6).forEach((line, i) => {
      drawMaskedLine(ctx, line, w - pad - innerPad, ruleY + 56 + i * 44, 27, getEl(dc, 4, totalOrders, 1), 'right', palette.muted, system);
    });

    withElementTransform(ctx, getEl(dc, 5, totalOrders, 0), w / 2, boxY + boxH - 42, () => {
      ctx.direction = 'rtl';
      ctx.textAlign = 'left';
      ctx.fillStyle = palette.ink;
      ctx.font = `800 22px ${fonts.displayFamily}`;
      ctx.fillText(`المكتب التنفيذي — ${brand.unionCode}`, pad + innerPad, boxY + boxH - 40);
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.muted;
      ctx.font = `500 18px ${fonts.bodyFamily}`;
      ctx.fillText(`صدر في: \u2066${slide.dateLabel || ''}\u2069`, w - pad - innerPad, boxY + boxH - 40);
    });

    ctx.restore();
    return;
  }

  // ---------------- DEFAULT: EDITORIAL HERO / MINIMAL SWISS / POSTER FRAME ----------------
  const totalOrders = 7;
  // Optional subtle background photo card inside editorial hero (independent parallax)
  if (bgImg) {
    const imgT = getEl(dc, 0, totalOrders, 0);
    withElementTransform(ctx, imgT, w / 2, h / 2, () => {
      ctx.save();
      ctx.globalAlpha *= 0.24;
      drawCover(ctx, bgImg, 0, 0, w, h, 1.04 + 0.04 * Math.sin(globalSec * 0.4));
      ctx.restore();
    });
  }

  // Bold vertical Swiss bar on right edge for minimal_swiss
  if (layoutId === 'minimal_swiss') {
    const barT = getEl(dc, 0, totalOrders, 1);
    const barH = (availableH - 40) * barT.drawProgress;
    ctx.save();
    ctx.globalAlpha = barT.alpha;
    ctx.fillStyle = palette.accent;
    ctx.fillRect(w - pad - 18, bodyTop + 16, 18, barH);
    ctx.restore();
  }

  const contentRight = layoutId === 'minimal_swiss' ? w - pad - 44 : textX;
  const maxW = contentW - (layoutId === 'minimal_swiss' ? 56 : 0) - (qrImg && isWide ? 230 : 0);
  const effAlign: 'right' | 'center' = layoutId === 'poster_frame' ? 'center' : align;
  const anchorX = effAlign === 'center' ? w / 2 : contentRight;

  let cy = bodyTop + (isWide ? 46 : 86);
  cy = drawKicker(ctx, dc, anchorX, cy, effAlign, getEl(dc, 0, totalOrders, 1));
  cy += 14;

  const tSize = Math.round(baseTitleSize * (layoutId === 'minimal_swiss' ? 1.04 : 1.0));
  ctx.font = `800 ${tSize}px ${fonts.displayFamily}`;
  const tLines = wrapLines(ctx, slide.title, maxW, 3);
  tLines.forEach((line, i) => {
    drawMaskedLine(ctx, line, anchorX, cy + 52 + i * (tSize + 16), tSize, getEl(dc, 1 + i, totalOrders, 1), effAlign, palette.ink, system);
  });
  cy += 52 + tLines.length * (tSize + 16) + 12;

  // Drawing accent divider bar right beneath headline
  const ruleT = getEl(dc, 3, totalOrders, effAlign === 'center' ? 0 : 1);
  const ruleMaxW = Math.min(200, maxW * 0.35);
  const rw = ruleMaxW * ruleT.drawProgress;
  if (rw > 2) {
    ctx.save();
    ctx.globalAlpha = ruleT.alpha;
    ctx.fillStyle = palette.accent;
    const rx = effAlign === 'center' ? w / 2 - rw / 2 : anchorX - rw;
    ctx.fillRect(rx, cy - 10, rw, 6);
    ctx.restore();
  }
  cy += 22;

  const subText = (slide.subtitle || slide.body).trim();
  if (subText) {
    ctx.font = `500 ${isWide ? 28 : 30}px ${fonts.bodyFamily}`;
    wrapLines(ctx, subText, maxW, 3).forEach((line, i) => {
      drawMaskedLine(ctx, line, anchorX, cy + 28 + i * 44, 29, getEl(dc, 4, totalOrders, 1), effAlign, palette.muted, system);
    });
  }

  // Optional QR card (for poster_frame centered above CTA, else bottom-left)
  if (qrImg) {
    if (layoutId === 'poster_frame') {
      const qs = isWide ? 168 : 210;
      drawQrCard(ctx, qrImg, w / 2 - qs / 2, Math.min(bodyBottom - qs - 110, cy + 120), qs, 'امسح عبر كاميرا الهاتف', fonts, getEl(dc, 5, totalOrders, 0));
    } else {
      drawQrCard(ctx, qrImg, pad, bodyBottom - 208, 174, 'امسح للتفاصيل', fonts, getEl(dc, 5, totalOrders, -1));
    }
  }

  drawCtaButton(
    ctx,
    dc,
    anchorX,
    bodyBottom - (isWide ? 94 : 108),
    maxW,
    effAlign,
    getEl(dc, 6, totalOrders, 1)
  );

  ctx.restore();
}

// ============================================================================
// PUBLIC SINGLE-FRAME RENDERER (100% WYSIWYG: PREVIEW + PRESENTER + EXPORT)
// ============================================================================

export interface RenderChoreoFrameOptions {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  campaign: SocialCampaign;
  systemId?: MotionShowSystemId;
  brand: OfficialBrandMeta;
  assets: ChoreoAssetBundle;
  /** Exact timestamp in seconds along the choreography timeline */
  timeSec: number;
  /** Total clock time for continuous subtle ambient background motion */
  globalSec?: number;
  showStoryBar?: boolean;
  /** Precomputed timeline segments (optional fast path) */
  segments?: ReturnType<typeof buildChoreographyTimeline>['segments'];
}

export function renderChoreographedFrame(opts: RenderChoreoFrameOptions): {
  activeSlideIndex: number;
  isTransitioning: boolean;
} {
  const {
    ctx,
    w,
    h,
    campaign,
    brand,
    assets,
    timeSec,
    globalSec = timeSec,
    showStoryBar = true,
  } = opts;
  const system = getMotionShowSystem(opts.systemId ?? campaign.motionSystemId);
  const palette = getCampaignStylePalette(campaign.styleId, campaign.accentOverride);
  const fonts = getCampaignFontMeta(campaign.fontId);
  const isWide = w / h >= 1.45;
  const pad = isWide ? Math.round(w * 0.055) : Math.round(w * 0.068);
  const safeTop = isWide ? Math.round(h * 0.075) : Math.round(h * 0.082);
  const safeBottom = isWide ? Math.round(h * 0.045) : Math.round(h * 0.07);

  const durations = campaign.slides.map((s) => resolveSlideDurationSec(s, { defaultDurationSec: system.defaultHoldSec }));
  const segments = opts.segments ?? buildChoreographyTimeline(durations, system.transitionSec).segments;
  const moment = resolveChoreographyAtTime(timeSec, segments);

  // Layer 0: Living Background (continuous, never cuts like paper)
  ctx.clearRect(0, 0, w, h);
  drawLivingBackground(ctx, w, h, palette, system, globalSec);

  const primarySlide = campaign.slides[moment.primaryIndex] ?? campaign.slides[0];
  const incomingSlide = moment.incomingIndex !== null ? campaign.slides[moment.incomingIndex] : null;

  // Layer 1: Persistent Anchored Brand Chrome (authentic ITSU mark, union name, odometer, footer)
  const bodyTop = drawPersistentBrandChrome(
    ctx,
    w,
    h,
    pad,
    safeTop,
    safeBottom,
    isWide,
    brand,
    palette,
    fonts,
    assets,
    system,
    moment.primaryIndex,
    moment.incomingIndex,
    moment.transitionProgress,
    campaign.slides.length,
    incomingSlide && (moment.transitionProgress ?? 0) > 0.45 ? incomingSlide : primarySlide,
    moment.storyBarProgress,
    showStoryBar,
    globalSec
  );

  const bodyBottom = h - safeBottom - 76;

  // Layer 2A: Outgoing / Active Slide Elements (animate OUT individually during exit!)
  if (primarySlide) {
    drawSlideElements(ctx, {
      slide: primarySlide,
      slideIndex: moment.primaryIndex,
      mode: moment.primaryMode,
      phaseProgress: moment.primaryProgress,
      w,
      h,
      pad,
      bodyTop,
      bodyBottom,
      isWide,
      palette,
      fonts,
      brand,
      system,
      assets,
      globalSec,
    });
  }

  // Layer 2B: Incoming Slide Elements (simultaneously fly IN right behind outgoing elements!)
  if (incomingSlide && moment.incomingProgress > 0.005) {
    drawSlideElements(ctx, {
      slide: incomingSlide,
      slideIndex: moment.incomingIndex ?? 0,
      mode: 'enter',
      phaseProgress: moment.incomingProgress,
      w,
      h,
      pad,
      bodyTop,
      bodyBottom,
      isWide,
      palette,
      fonts,
      brand,
      system,
      assets,
      globalSec,
    });
  }

  return {
    activeSlideIndex:
      moment.incomingIndex !== null && (moment.transitionProgress ?? 0) > 0.4
        ? moment.incomingIndex
        : moment.primaryIndex,
    isTransitioning: moment.transitionProgress !== null,
  };
}

// ============================================================================
// HIGH-QUALITY CHOREOGRAPHED VIDEO EXPORTER (SYSTEM MUSIC + ELEMENT SFX)
// ============================================================================

export async function exportChoreographedMotionVideo(
  campaign: SocialCampaign,
  opts: {
    formatId?: CampaignFormatId;
    systemId?: MotionShowSystemId;
    brand?: Partial<OfficialBrandMeta>;
    audioFile?: File | null;
    musicId?: BuiltInMusicId;
    sfxEnabled?: boolean;
    audioVolume?: number;
    showStoryBar?: boolean;
    onProgress?: (label: string, percent?: number) => void;
  } = {}
): Promise<{ ok: boolean; message: string }> {
  const best = pickBestVideoMime();
  if (!best) {
    return {
      ok: false,
      message: 'متصفحك الحالي لا يدعم تصدير الفيديو المباشر؛ جرّب Chrome أو Edge أو نزّل عرض PowerPoint.',
    };
  }

  const system = getMotionShowSystem(opts.systemId ?? campaign.motionSystemId);
  const formatId: CampaignFormatId =
    opts.formatId ??
    (campaign.formatId === 'slides_16_9' || campaign.formatId === 'x_post_16_9'
      ? 'slides_16_9'
      : 'story_9_16');
  const meta = getCampaignFormatMeta(formatId);
  const scale = formatId === 'slides_16_9' ? 0.68 : 0.68;
  const w = Math.round(meta.width * scale);
  const h = Math.round(meta.height * scale);
  const brand: OfficialBrandMeta = { ...DEFAULT_OFFICIAL_BRAND, ...(opts.brand ?? {}) };

  opts.onProgress?.('تجهيز الخطوط والشعار الرسمي وعناصر الشرائح...', 8);
  const assets = await preloadChoreoAssets(campaign);
  const durations = campaign.slides.map((s) =>
    resolveSlideDurationSec(s, { defaultDurationSec: system.defaultHoldSec })
  );
  const { segments, totalSec } = buildChoreographyTimeline(durations, system.transitionSec);

  const stage = document.createElement('canvas');
  stage.width = w;
  stage.height = h;
  const ctx = stage.getContext('2d');
  if (!ctx) return { ok: false, message: 'تعذّر تهيئة محرك رسم الفيديو.' };

  const fps = 30;
  const videoStream = stage.captureStream(fps);
  const sfxEnabled = opts.sfxEnabled !== false;
  const musicVolume = Math.max(0, Math.min(1, opts.audioVolume ?? 0.7));
  const resolvedMusicId: BuiltInMusicId = opts.musicId ?? system.musicId;

  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  const tracks = [...videoStream.getVideoTracks()];
  const wantsMusic = Boolean(opts.audioFile) || resolvedMusicId !== 'none';

  if (wantsMusic || sfxEnabled) {
    try {
      audioCtx = new AudioContext();
      audioDest = audioCtx.createMediaStreamDestination();
      tracks.push(...audioDest.stream.getAudioTracks());

      if (opts.audioFile) {
        opts.onProgress?.('دمج ملف الصوت المرفوع...', 14);
        const buf = await opts.audioFile.arrayBuffer();
        const decoded = await audioCtx.decodeAudioData(buf);
        const gain = audioCtx.createGain();
        gain.gain.value = musicVolume;
        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = decoded;
        audioSource.loop = true;
        audioSource.connect(gain);
        gain.connect(audioDest);
      } else if (resolvedMusicId !== 'none') {
        opts.onProgress?.(`توليد موسيقى نظام «${system.shortName}»...`, 14);
        const musicBuf = await renderBuiltInMusicBuffer(resolvedMusicId, Math.max(16, Math.ceil(totalSec)));
        if (musicBuf) {
          const gain = audioCtx.createGain();
          gain.gain.value = musicVolume * 0.8;
          audioSource = audioCtx.createBufferSource();
          audioSource.buffer = musicBuf;
          audioSource.loop = true;
          audioSource.connect(gain);
          gain.connect(audioDest);
        }
      }
    } catch {
      opts.onProgress?.('سيُصدّر الفيديو مباشرة بدون مسار صوتي.', 16);
    }
  }

  const combined = new MediaStream(tracks);
  const recorder = new MediaRecorder(combined, {
    mimeType: best.mimeType,
    videoBitsPerSecond: 5_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };
  const donePromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: best.mimeType }));
  });

  recorder.start();
  if (audioSource && audioCtx) audioSource.start(audioCtx.currentTime);

  // Schedule element-level intro & transition SFX on the exact timeline timestamps!
  if (sfxEnabled && audioCtx && audioDest) {
    scheduleShowSystemHandOffSfx(audioCtx, audioDest, system.id, audioCtx.currentTime + 0.04, 0.7);
    for (let i = 0; i < segments.length - 1; i++) {
      scheduleShowSystemHandOffSfx(
        audioCtx,
        audioDest,
        system.id,
        audioCtx.currentTime + segments[i].endHoldSec,
        0.78
      );
    }
  }

  const frameMs = Math.round(1000 / fps);
  const totalFrames = Math.max(1, Math.round(totalSec * fps));
  for (let f = 0; f <= totalFrames; f++) {
    const t = Math.min(totalSec, f / fps);
    renderChoreographedFrame({
      ctx,
      w,
      h,
      campaign,
      systemId: system.id,
      brand,
      assets,
      timeSec: t,
      globalSec: t,
      showStoryBar: opts.showStoryBar !== false,
      segments,
    });
    if (f % 10 === 0) {
      const pct = Math.min(97, 18 + Math.round((f / totalFrames) * 79));
      opts.onProgress?.(`تسجيل العناصر المتحركة (${pct}%)...`, pct);
    }
    await new Promise((r) => setTimeout(r, frameMs));
  }

  recorder.stop();
  if (audioSource) {
    try {
      audioSource.stop();
    } catch {
      // ignore
    }
  }
  if (audioCtx) {
    try {
      await audioCtx.close();
    } catch {
      // ignore
    }
  }

  const blob = await donePromise;
  const safeName = (campaign.name || `ITSU-${system.id}`)
    .replace(/[^\u0600-\u06FFa-zA-Z0-9-_]+/g, '-')
    .slice(0, 38);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}-${system.id}.${best.ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  opts.onProgress?.('اكتمل التصدير بنجاح!', 100);
  return {
    ok: true,
    message: `تم تصدير فيديو «${system.name}» بحركة العناصر المستقلة والموسيقى الخاصة (${best.ext.toUpperCase()}).`,
  };
}
