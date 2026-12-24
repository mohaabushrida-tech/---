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
  if (system.chromeStyle === 'matrix' || system.chromeStyle === 'magic') {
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
  } else if (system.chromeStyle === 'swiss') {
    // Crisp Swiss architectural grid slowly breathing
    ctx.strokeStyle = palette.isLight ? 'rgba(15, 23, 42, 0.055)' : 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    const step = Math.round(Math.min(w, h) / 10);
    const drift = (globalSec * 5 * s) % step;
    for (let gx = drift; gx < w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = (globalSec * 3 * s) % step; gy < h; gy += step) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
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
// LAYER 0.5: DEPTH PARTICLES, GHOST WATERMARK, MORPHING ANCHOR, CROSSHAIRS
//            & MORPHING VISUAL FRAME (Video 1 & Video 2 Choreography!)
// ============================================================================

/**
 * Starry bokeh depth particles + slow-rotating faint luminous hex outlines
 * for Magic Morph / Tech Matrix / Ceremony atmospheric depth.
 */
function drawDepthParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: CampaignStylePalette,
  system: MotionShowSystemMeta,
  globalSec: number,
  anchor: MorphAnchorState
) {
  if (!system.showDepthParticles) return;
  ctx.save();
  const s = system.ambientSpeed;

  // 28 deterministic starry parallax specks
  for (let i = 0; i < 28; i++) {
    const seed = (i + 1) * 1.6180339;
    const baseX = (Math.sin(seed * 12.9898) * 43758.5453) % 1;
    const baseY = (Math.cos(seed * 78.233) * 12345.6789) % 1;
    const px = (((Math.abs(baseX) + (anchor.ghostX - 0.5) * 0.08 * ((i % 3) + 1) + globalSec * 0.006 * s * (i % 2 === 0 ? 1 : -1)) % 1) + 1) % 1;
    const py = (((Math.abs(baseY) - globalSec * 0.008 * s * (0.4 + (i % 3) * 0.25)) % 1) + 1) % 1;
    const twinkle = 0.2 + 0.65 * Math.abs(Math.sin(globalSec * (0.8 + (i % 4) * 0.35) + seed * 5));
    const radius = 1.4 + (i % 3) * 1.1;

    ctx.fillStyle = i % 3 === 0 ? palette.accent : i % 3 === 1 ? palette.secondary : '#FFFFFF';
    ctx.globalAlpha = palette.isLight ? twinkle * 0.18 : twinkle * 0.42;
    ctx.beginPath();
    ctx.arc(px * w, py * h, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two large slow-rotating luminous geometric hex outlines floating in deep parallax
  const cx = w * (0.5 + (anchor.x - 0.5) * 0.22);
  const cy = h * (0.5 + (anchor.y - 0.5) * 0.18);
  const baseR = Math.min(w, h) * 0.46;

  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = palette.isLight ? 0.09 : 0.16;
  hexPath(ctx, cx, cy, baseR, globalSec * 0.08 * s + anchor.rotation * 0.3);
  ctx.stroke();

  ctx.strokeStyle = palette.secondary;
  ctx.lineWidth = 1;
  ctx.globalAlpha = palette.isLight ? 0.07 : 0.12;
  ctx.setLineDash([12, 16]);
  hexPath(ctx, cx, cy, baseR * 1.18, -globalSec * 0.06 * s - anchor.rotation * 0.2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

/**
 * Giant faint rotated ghost watermark text drifting in parallax behind content
 * (inspired by Video 1's giant vertical/rotated editorial typography!).
 */
function drawGhostWatermark(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brand: OfficialBrandMeta,
  palette: CampaignStylePalette,
  fonts: CampaignFontMeta,
  system: MotionShowSystemMeta,
  activeSlide: CampaignSlide,
  anchor: MorphAnchorState
) {
  if (!system.showGhostType) return;
  const effLayout = activeSlide.layoutId || 'editorial_hero';
  const ghostText = (
    (effLayout === 'ticket_event' ? activeSlide.dateBig : '') ||
    activeSlide.refCode ||
    brand.unionCode ||
    'ITSU'
  )
    .trim()
    .slice(0, 14);
  if (!ghostText) return;

  const gx = w * anchor.ghostX;
  const gy = h * 0.52;
  const fontSize = Math.round(Math.min(w, h) * (ghostText.length <= 4 ? 0.46 : 0.26));

  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(system.chromeStyle === 'swiss' ? -Math.PI / 2 : -0.14);
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${fontSize}px ${fonts.displayFamily}`;
  ctx.fillStyle = palette.accent;
  ctx.globalAlpha = palette.isLight ? 0.055 : 0.065;
  ctx.fillText(ghostText, 0, 0);
  // Crisp outer ghost stroke for documentary architectural depth
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = palette.isLight ? 0.05 : 0.07;
  ctx.strokeText(ghostText, 0, 0);
  ctx.restore();
}

/**
 * Persistent geometric morphing anchor shape (circle / hexagon / diamond_hex).
 * NEVER vanishes across slide boundaries — physically glides, scales, arcs,
 * and rotates smoothly from Slide A's destination slot to Slide B's slot!
 */
function drawMorphingHeroAnchor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: CampaignStylePalette,
  system: MotionShowSystemMeta,
  anchor: MorphAnchorState,
  transitionProgress: number | null,
  globalSec: number
) {
  const cx = w * anchor.x;
  const cy = h * anchor.y;
  const r = Math.min(w, h) * anchor.r;
  const transPulse =
    transitionProgress !== null ? Math.sin(clamp01(transitionProgress) * Math.PI) : 0;

  ctx.save();
  // Soft ambient halo behind the morphing anchor
  const halo = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 1.45);
  halo.addColorStop(0, `${palette.accent}${palette.isLight ? '1E' : '32'}`);
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  const fillAlpha = anchor.opacity * (palette.isLight ? 0.2 : 0.24) + transPulse * 0.08;
  const strokeAlpha = anchor.opacity * (palette.isLight ? 0.45 : 0.58) + transPulse * 0.18;

  const traceShape = (radius: number, rot: number) => {
    if (system.anchorShape === 'circle') {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    } else if (system.anchorShape === 'diamond_hex') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - radius * 1.05);
      ctx.lineTo(cx + radius * 0.92, cy - radius * 0.35);
      ctx.lineTo(cx + radius * 0.92, cy + radius * 0.35);
      ctx.lineTo(cx, cy + radius * 1.05);
      ctx.lineTo(cx - radius * 0.92, cy + radius * 0.35);
      ctx.lineTo(cx - radius * 0.92, cy - radius * 0.35);
      ctx.closePath();
    } else {
      hexPath(ctx, cx, cy, radius, rot);
    }
  };

  // Primary bold morphing fill (Video 1's iconic bold traveling shape!)
  const fg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  fg.addColorStop(0, palette.accent);
  fg.addColorStop(1, palette.secondary);
  ctx.fillStyle = fg;
  ctx.globalAlpha = Math.min(0.42, fillAlpha);
  traceShape(r, anchor.rotation + globalSec * 0.04);
  ctx.fill();

  // Sharp vector rim + outer echo ring that expands during mid-morph
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.4 + transPulse * 1.6;
  ctx.globalAlpha = Math.min(0.85, strokeAlpha);
  traceShape(r, anchor.rotation + globalSec * 0.04);
  ctx.stroke();

  if (transPulse > 0.04 || system.anchorShape === 'circle') {
    ctx.strokeStyle = palette.secondary;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = Math.min(0.55, 0.2 + transPulse * 0.35);
    traceShape(r * (1.09 + transPulse * 0.09), anchor.rotation - globalSec * 0.06);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Razor-thin architectural crosshair lines sliding continuously to frame the
 * active anchor slot (signature look of Video 1 `@madar_team`!).
 */
function drawSlidingCrosshairs(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: CampaignStylePalette,
  system: MotionShowSystemMeta,
  anchor: MorphAnchorState
) {
  if (!system.showCrosshairs) return;
  const cx = w * anchor.crossX;
  const cy = h * anchor.crossY;

  ctx.save();
  ctx.strokeStyle = palette.isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.1;

  // Full-bleed vertical hairline
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.stroke();

  // Full-bleed horizontal hairline
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.lineTo(w, cy);
  ctx.stroke();

  // Crisp glowing intersection reticle + tiny tick marks
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.2;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy);
  ctx.lineTo(cx + 12, cy);
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx, cy + 12);
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Persistent morphing visual frame outline that smoothly glides & resizes across
 * slides and cross-wipes between outgoing/incoming slide photography!
 */
function drawMorphingVisualFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: CampaignStylePalette,
  assets: ChoreoAssetBundle,
  primarySlide: CampaignSlide,
  incomingSlide: CampaignSlide | null,
  transitionProgress: number | null,
  anchor: MorphAnchorState,
  globalSec: number
) {
  const fx = anchor.frameX * w;
  const fy = anchor.frameY * h;
  const fw = Math.max(8, anchor.frameW * w);
  const fh = Math.max(8, anchor.frameH * h);
  const fr = anchor.frameRadius;
  const tp = transitionProgress ?? 0;
  const imgA = assets.slideImages.get(primarySlide.id) ?? null;
  const imgB = incomingSlide ? assets.slideImages.get(incomingSlide.id) ?? null : null;

  ctx.save();
  // Cross-wipe only when actively morphing between two slides that have photos
  if (transitionProgress !== null && (imgA || imgB) && fw > 60 && fh > 60) {
    roundedRectPath(ctx, fx, fy, fw, fh, fr);
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = 0.22;
    if (imgA) {
      drawCover(ctx, imgA, fx, fy, fw, fh, 1.04 + tp * 0.06);
    }
    if (imgB) {
      // Wipe reveal from right to left inside the morphing frame!
      const wipeW = fw * easeInOutQuart(clamp01(tp));
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx + fw - wipeW, fy, wipeW, fh);
      ctx.clip();
      ctx.globalAlpha = 0.34;
      drawCover(ctx, imgB, fx, fy, fw, fh, 1.08 - tp * 0.05);
      ctx.restore();
    }
    ctx.restore();
  }

  // Subtle architectural frame border echoing the morphing destination slot
  const frameAlpha =
    transitionProgress !== null
      ? 0.22 + Math.sin(clamp01(tp) * Math.PI) * 0.38
      : 0.08 + 0.03 * Math.sin(globalSec * 1.4);
  if (fw > 40 && fh > 40) {
    roundedRectPath(ctx, fx, fy, fw, fh, fr);
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = transitionProgress !== null ? 2 : 1.1;
    ctx.globalAlpha = palette.isLight ? frameAlpha * 0.7 : frameAlpha;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Mechanical spinning vertical odometer reel renderer (inspired directly by
 * Video 1's `0000 -> 1905 -> 1975` spinning digit counter!).
 */
function drawOdometerText(
  ctx: CanvasRenderingContext2D,
  targetStr: string,
  centerX: number,
  baselineY: number,
  fontSize: number,
  color: string,
  progress: number,
  align: 'center' | 'right' | 'left' = 'center',
  fontFamily = '"JetBrains Mono", monospace'
) {
  const clean = targetStr || '';
  if (!clean) return;
  const reels = computeOdometerReels(clean, progress);

  ctx.save();
  ctx.direction = 'ltr';
  ctx.font = `800 ${fontSize}px ${fontFamily}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const digitAdvance = Math.max(fontSize * 0.62, ctx.measureText('8').width * 1.04);
  const widths = reels.map((r) => (r.isDigit ? digitAdvance : ctx.measureText(r.char).width + 2));
  const totalW = widths.reduce((sum, item) => sum + item, 0);
  let cursorX =
    align === 'center' ? centerX - totalW / 2 : align === 'right' ? centerX - totalW : centerX;

  const lineH = Math.ceil(fontSize * 1.08);
  const clipTop = baselineY - Math.ceil(fontSize * 0.88);
  const clipH = Math.ceil(fontSize * 1.12);

  const baseAlpha = ctx.globalAlpha;
  reels.forEach((reel, idx) => {
    const cw = widths[idx];
    const cx = cursorX + cw / 2;
    cursorX += cw;

    if (!reel.isDigit) {
      ctx.globalAlpha = baseAlpha;
      ctx.fillText(reel.char, cx, baselineY);
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - cw * 0.56, clipTop, cw * 1.12, clipH);
    ctx.clip();

    if (reel.frac <= 0.001) {
      ctx.globalAlpha = baseAlpha;
      ctx.fillText(String(reel.floorDigit), cx, baselineY);
    } else {
      const yOut = baselineY - reel.frac * lineH;
      const yIn = baselineY + (1 - reel.frac) * lineH;
      ctx.globalAlpha = baseAlpha * (1 - reel.frac * 0.35);
      ctx.fillText(String(reel.floorDigit), cx, yOut);
      ctx.globalAlpha = baseAlpha;
      ctx.fillText(String(reel.nextDigit), cx, yIn);
    }
    ctx.restore();
  });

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
  globalSec: number,
  anchor: MorphAnchorState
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

  // 3. Anchored corner reticle ticks (matrix/magic subtle elegance)
  if (system.chromeStyle === 'matrix' || system.chromeStyle === 'magic') {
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

  // 4. Authentic ITSU logo mark — Magic-Move GLIDE when system.morphHeroLogo is true!
  const baseMarkSize = isWide ? 66 : 72;
  const topY = safeTop;
  const pulse =
    transitionProgress !== null
      ? Math.sin(clamp01(transitionProgress) * Math.PI)
      : 0;

  let bodyTop = topY + baseMarkSize + (isWide ? 24 : 32);

  if (system.morphHeroLogo) {
    // Glides smoothly from large hero prominence (Slide 0 & Closing Slide)
    // to sleek compact top-center dock (Content Slides)!
    const markCx = anchor.logoX * w;
    const markCy = anchor.logoY * h;
    const drawSize = baseMarkSize * anchor.logoScale;
    const heroFactor = clamp01((anchor.logoScale - 0.96) / 0.52);

    // Expanding luminous hex halo during morph glide or hero prominence
    if (pulse > 0.02 || heroFactor > 0.1) {
      ctx.save();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = Math.max(pulse * 0.65, heroFactor * 0.3);
      hexPath(
        ctx,
        markCx,
        markCy,
        drawSize * (0.62 + pulse * 0.22 + 0.03 * Math.sin(globalSec * 2)),
        pulse * 0.45 + globalSec * 0.12
      );
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    if (pulse > 0) {
      ctx.translate(markCx, markCy);
      ctx.scale(1 + pulse * 0.06, 1 + pulse * 0.06);
      ctx.translate(-markCx, -markCy);
    }
    if (mark) {
      ctx.drawImage(mark, markCx - drawSize / 2, markCy - drawSize / 2, drawSize, drawSize);
    } else {
      hexPath(ctx, markCx, markCy, drawSize * 0.42, -Math.PI / 2);
      ctx.strokeStyle = palette.ink;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    ctx.restore();

    // Centered Union Name beneath the gliding logo
    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${Math.round((isWide ? 18 : 20) + heroFactor * 5)}px ${fonts.displayFamily}`;
    const labelY = markCy + drawSize / 2 + Math.round(20 + heroFactor * 6);
    ctx.fillText(brand.unionName, markCx, labelY);
    if (heroFactor > 0.25) {
      ctx.globalAlpha = heroFactor * 0.85;
      ctx.fillStyle = palette.muted;
      ctx.font = `500 ${isWide ? 14 : 16}px ${fonts.bodyFamily}`;
      ctx.fillText(
        `${brand.institutionLabel} · ${brand.universityLabel} · \u2066${brand.unionCode}\u2069`,
        markCx,
        labelY + 21
      );
    }
    ctx.restore();

    // Small pinned union code chip on top-right so header stays balanced
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.accent;
    ctx.font = '800 18px "JetBrains Mono", monospace';
    ctx.fillText(brand.unionCode, w - pad, topY + 28);
    ctx.restore();

    // Ensure slide headlines start cleanly BELOW the gliding hero logo & caption!
    const clearance = labelY + (heroFactor > 0.25 ? 36 : 16);
    bodyTop = Math.max(bodyTop, clearance);
  } else {
    // Classic anchored top-right lockup (Swiss Editorial / Broadcast News)
    const markSize = baseMarkSize;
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
  }

  // Convenience alias for counter vertical alignment below
  const markSize = baseMarkSize;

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
  if (
    activeSlide.show.date &&
    activeSlide.dateLabel.trim() &&
    activeSlide.layoutId !== 'official_decree'
  ) {
    metaParts.push(activeSlide.dateLabel.trim());
  }
  if (activeSlide.show.location && activeSlide.locationLabel.trim()) metaParts.push(activeSlide.locationLabel.trim());
  const rawMeta = metaParts.join(' · ') || `${brand.institutionLabel} — ${brand.universityLabel}`;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.muted;
  ctx.font = `500 19px ${fonts.bodyFamily}`;
  ctx.fillText(fitLine(ctx, rawMeta, Math.max(160, w - pad * 2 - bfw - 40)), w - pad, lineY + 34);
  ctx.restore();

  return bodyTop;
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
        ctx.save();
        ctx.direction = 'ltr';
        ctx.textAlign = 'right';
        ctx.fillStyle = palette.accentInk;
        if (dc.mode === 'enter' && system.animateCounters) {
          drawOdometerText(ctx, hero.value, w - pad - 44, cy + heroH - 64, 102, palette.accentInk, countP, 'right');
        } else {
          ctx.font = '800 102px "JetBrains Mono", monospace';
          ctx.fillText(interpolateStatValue(hero.value, countP), w - pad - 44, cy + heroH - 64);
        }
        ctx.restore();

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
      const rows = Math.max(1, Math.ceil(rest.length / cols));
      const cellW = (contentW - gap * (cols - 1)) / cols;
      const availGridH = Math.max(180, bodyBottom - cy - 12);
      const cellH = Math.min(220, Math.max(130, (availGridH - gap * (rows - 1)) / rows));

      rest.forEach((st, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const rx = w - pad - (col + 1) * cellW - col * gap;
        const ry = cy + row * (cellH + gap);
        const ct = getEl(dc, 4 + idx, totalOrders, idx % 2 === 0 ? 1 : -1);
        const cp = dc.mode === 'enter' && system.animateCounters ? ct.drawProgress : 1;
        const valLen = Math.max(2, (st.value || '').length);
        const valFont = Math.max(44, Math.min(72, Math.floor((cellW - 44) / (valLen * 0.62)), Math.floor(cellH * 0.42)));

        withElementTransform(ctx, ct, rx + cellW / 2, ry + cellH / 2, () => {
          roundedRectPath(ctx, rx, ry, cellW, cellH, 24);
          ctx.fillStyle = palette.surface;
          ctx.fill();
          ctx.strokeStyle = palette.surfaceBorder;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.save();
          ctx.direction = 'ltr';
          ctx.textAlign = 'center';
          ctx.fillStyle = idx % 2 === 0 ? palette.secondary : palette.accent;
          if (dc.mode === 'enter' && system.animateCounters) {
            drawOdometerText(
              ctx,
              st.value,
              rx + cellW / 2,
              ry + cellH * 0.46,
              valFont,
              idx % 2 === 0 ? palette.secondary : palette.accent,
              cp,
              'center'
            );
          } else {
            ctx.font = `800 ${valFont}px "JetBrains Mono", monospace`;
            ctx.fillText(interpolateStatValue(st.value, cp), rx + cellW / 2, ry + cellH * 0.46);
          }
          ctx.restore();
          ctx.textAlign = 'center';
          ctx.fillStyle = palette.ink;
          ctx.font = `700 ${Math.max(19, Math.min(24, Math.floor(cellH * 0.14)))}px ${fonts.displayFamily}`;
          ctx.fillText(fitLine(ctx, st.label, cellW - 36), rx + cellW / 2, ry + cellH * 0.72);

          const pVal = (Math.max(12, Math.min(100, st.progress ?? 78)) / 100) * cp;
          roundedRectPath(ctx, rx + 30, ry + cellH - 24, cellW - 60, 9, 5);
          ctx.fillStyle = palette.surfaceAlt;
          ctx.fill();
          roundedRectPath(ctx, rx + 30, ry + cellH - 24, (cellW - 60) * pVal, 9, 5);
          ctx.fillStyle = idx % 2 === 0 ? palette.secondary : palette.accent;
          ctx.fill();
        });
      });
    } else {
      const cols = Math.max(1, stats.length);
      const cellW = (contentW - gap * (cols - 1)) / cols;
      const cellH = Math.min(280, Math.max(160, bodyBottom - cy - 16));
      stats.forEach((st, idx) => {
        const cx = w - pad - (idx + 1) * cellW - idx * gap;
        const ct = getEl(dc, 3 + idx, totalOrders, idx % 2 === 0 ? 1 : -1);
        const cp = dc.mode === 'enter' && system.animateCounters ? ct.drawProgress : 1;
        const valLen = Math.max(2, (st.value || '').length);
        const valFont = Math.max(38, Math.min(72, Math.floor((cellW - 36) / (valLen * 0.64)), Math.floor(cellH * 0.34)));

        withElementTransform(ctx, ct, cx + cellW / 2, cy + cellH / 2, () => {
          roundedRectPath(ctx, cx, cy, cellW, cellH, 24);
          ctx.fillStyle = idx === 0 ? palette.accent : palette.surface;
          ctx.fill();
          if (idx !== 0) {
            ctx.strokeStyle = palette.surfaceBorder;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          ctx.save();
          ctx.direction = 'ltr';
          ctx.textAlign = 'center';
          ctx.fillStyle = idx === 0 ? palette.accentInk : palette.secondary;
          if (dc.mode === 'enter' && system.animateCounters) {
            drawOdometerText(
              ctx,
              st.value,
              cx + cellW / 2,
              cy + cellH * 0.46,
              valFont,
              idx === 0 ? palette.accentInk : palette.secondary,
              cp,
              'center'
            );
          } else {
            ctx.font = `800 ${valFont}px "JetBrains Mono", monospace`;
            ctx.fillText(interpolateStatValue(st.value, cp), cx + cellW / 2, cy + cellH * 0.46);
          }
          ctx.restore();
          ctx.textAlign = 'center';
          ctx.fillStyle = idx === 0 ? palette.accentInk : palette.ink;
          const lblFont = Math.max(17, Math.min(23, Math.floor(cellW * 0.088)));
          ctx.font = `700 ${lblFont}px ${fonts.displayFamily}`;
          ctx.fillText(fitLine(ctx, st.label, cellW - 28), cx + cellW / 2, cy + cellH * 0.71);

          const pVal = (Math.max(12, Math.min(100, st.progress ?? 82)) / 100) * cp;
          roundedRectPath(ctx, cx + 26, cy + cellH - 30, cellW - 52, 9, 5);
          ctx.fillStyle = idx === 0 ? 'rgba(0,0,0,0.2)' : palette.surfaceAlt;
          ctx.fill();
          roundedRectPath(ctx, cx + 26, cy + cellH - 30, (cellW - 52) * pVal, 9, 5);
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

    const gap = isWide ? (items.length >= 4 ? 12 : 16) : 20;
    const availListH = Math.max(120, bodyBottom - cy - 10);
    const itemH = Math.min(
      isWide ? 94 : 126,
      Math.max(46, Math.floor((availListH - gap * Math.max(0, items.length - 1)) / Math.max(1, items.length)))
    );
    const railX = w - pad - 30;
    const nodeR = Math.max(18, Math.min(25, Math.floor(itemH * 0.36)));
    const itemFont = isWide ? (itemH < 64 ? 20 : 23) : 26;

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
      const cardW = contentW - 78;
      const cardT = getEl(dc, 3 + idx, totalOrders, 1);

      withElementTransform(ctx, cardT, pad + cardW / 2, iy + itemH / 2, () => {
        roundedRectPath(ctx, pad, iy, cardW, itemH, Math.min(18, itemH * 0.3));
        ctx.fillStyle = palette.surface;
        ctx.fill();
        ctx.strokeStyle = palette.surfaceBorder;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Highlight accent side notch
        const notchPad = Math.min(14, Math.floor(itemH * 0.2));
        roundedRectPath(ctx, pad + cardW - 7, iy + notchPad, 7, itemH - notchPad * 2, 3);
        ctx.fillStyle = idx === 0 ? palette.accent : palette.secondary;
        ctx.fill();

        ctx.textAlign = 'right';
        ctx.fillStyle = palette.ink;
        ctx.font = `600 ${itemFont}px ${fonts.bodyFamily}`;
        const maxLines = itemH >= 74 ? 2 : 1;
        const lines = wrapLines(ctx, item, cardW - 54, maxLines);
        const lh = itemFont + 8;
        lines.forEach((line, li) => {
          const base =
            lines.length === 1
              ? iy + itemH / 2 + Math.round(itemFont * 0.34)
              : iy + itemH / 2 - Math.round(lh * 0.22) + li * lh;
          ctx.fillText(line, pad + cardW - 26, base);
        });
      });

      // Numbered circle pops in independently right after rail hits it
      withElementTransform(ctx, cardT, railX, iy + itemH / 2, () => {
        ctx.beginPath();
        ctx.arc(railX, iy + itemH / 2, nodeR, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 ? palette.accent : palette.secondary;
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = palette.bgMid;
        ctx.stroke();
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.accentInk;
        ctx.font = `800 ${Math.max(15, Math.min(21, Math.round(nodeR * 0.88)))}px "JetBrains Mono", monospace`;
        ctx.fillText(String(idx + 1).padStart(2, '0'), railX, iy + itemH / 2 + Math.round(nodeR * 0.32));
      });
    });

    ctx.restore();
    return;
  }

  // ---------------- TICKET EVENT: Stub slides from Left, Body from Right! ----------------
  if (layoutId === 'ticket_event') {
    const ticketY = bodyTop + (isWide ? 10 : 28);
    const ticketH = Math.min(availableH - (isWide ? 18 : 28), isWide ? 420 : 740);
    const stubW = isWide ? 300 : Math.round(contentW * 0.34);
    const bodyW = contentW - stubW;
    const totalOrders = 6;
    const compactTicket = ticketH < 395;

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

      const qs = qrImg ? Math.min(stubW - 64, compactTicket ? 122 : isWide ? 142 : 182) : 0;
      const qrY = qrImg ? ticketY + ticketH - qs - (compactTicket ? 42 : 48) : 0;
      const dateNum = slide.dateBig || '29';
      const dateProg = dc.mode === 'enter' ? stubT.drawProgress : 1;
      const dateSize = compactTicket ? 86 : isWide ? 100 : 118;
      const dateY = qrImg ? ticketY + Math.max(dateSize * 0.92, (qrY - ticketY) * 0.56) : ticketY + ticketH * 0.48;

      drawOdometerText(
        ctx,
        dateNum,
        pad + stubW / 2,
        dateY,
        dateSize,
        palette.accentInk,
        dateProg,
        'center'
      );
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.accentInk;
      ctx.font = `800 ${compactTicket ? 28 : isWide ? 32 : 36}px ${fonts.displayFamily}`;
      ctx.fillText(slide.dateMonth || 'ديسمبر', pad + stubW / 2, dateY + (compactTicket ? 36 : 44));

      if (qrImg) {
        drawQrCard(ctx, qrImg, pad + (stubW - qs) / 2, qrY, qs, 'بطاقة التسجيل', fonts, getEl(dc, 4, totalOrders, -1));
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

    // Elements INSIDE the ticket body animate individually with safe vertical fit!
    const ctaTopY = ticketY + ticketH - (compactTicket ? 82 : 96);
    let cy = ticketY + (compactTicket ? 28 : 44);
    cy = drawKicker(ctx, dc, innerRight, cy, 'right', getEl(dc, 2, totalOrders, 1));
    const tSize = Math.round(baseTitleSize * (compactTicket ? 0.7 : isWide ? 0.78 : 0.64));
    ctx.font = `800 ${tSize}px ${fonts.displayFamily}`;
    const tLines = wrapLines(ctx, slide.title, innerW, isWide ? 2 : 4);
    tLines.forEach((line, i) => {
      drawMaskedLine(ctx, line, innerRight, cy + tSize * 0.82 + i * (tSize + 10), tSize, getEl(dc, 2 + i, totalOrders, 1), 'right', palette.ink, system);
    });
    cy += tSize * 0.82 + tLines.length * (tSize + 10) + 12;

    if (slide.subtitle.trim() && cy < ctaTopY - 22) {
      const subFont = compactTicket ? 21 : isWide ? 23 : 25;
      const maxSubLines = Math.max(1, Math.min(isWide ? 2 : 3, Math.floor((ctaTopY - cy - 12) / (subFont + 12))));
      ctx.font = `500 ${subFont}px ${fonts.bodyFamily}`;
      wrapLines(ctx, slide.subtitle, innerW, maxSubLines).forEach((line, i) => {
        drawMaskedLine(ctx, line, innerRight, cy + i * (subFont + 12), subFont, getEl(dc, 4, totalOrders, 1), 'right', palette.muted, system);
      });
    }
    drawCtaButton(ctx, dc, innerRight, ctaTopY, innerW, 'right', getEl(dc, 5, totalOrders, 1));

    ctx.restore();
    return;
  }

  // ---------------- SPOTLIGHT SPEAKER: Orbiting Rings + Side Fly-In Text ----------------
  if (layoutId === 'spotlight_speaker') {
    const r = isWide ? Math.min(138, Math.max(96, Math.floor(availableH * 0.3))) : 126;
    const cx = isWide ? pad + r + 52 : w / 2;
    const cy = isWide ? bodyTop + availableH * 0.48 : bodyTop + r + 42;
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
      ctx.arc(0, 0, r + 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-globalSec * 0.6);
      ctx.strokeStyle = palette.secondary;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 38, 0, Math.PI * 1.15);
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
        const mk = Math.round(r * 0.9);
        if (assets.markLight) ctx.drawImage(assets.markLight, cx - mk / 2, cy - mk / 2, mk, mk);
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.stroke();
    });

    const tx = isWide ? w - pad : w / 2;
    const tMaxW = isWide ? contentW - (r * 2 + 135) : contentW - 40;
    const ta: 'right' | 'center' = isWide ? 'right' : 'center';
    const ctaY = bodyBottom - (isWide ? 72 : 92);
    let ty = isWide ? bodyTop + 18 : cy + r + 72;
    ty = drawKicker(ctx, dc, tx, ty, ta, getEl(dc, 1, totalOrders, 1));

    ctx.font = `800 32px ${fonts.displayFamily}`;
    drawMaskedLine(ctx, slide.speakerName, tx, ty + 34, 32, getEl(dc, 2, totalOrders, 1), ta, palette.accent, system);
    ctx.font = `500 20px ${fonts.bodyFamily}`;
    drawMaskedLine(ctx, slide.speakerRole, tx, ty + 68, 20, getEl(dc, 3, totalOrders, 1), ta, palette.muted, system);

    const headlineTop = ty + 132;
    const maxHeadlineLines = isWide ? 2 : 3;
    const availForTitle = Math.max(80, ctaY - headlineTop - 22);
    const ts = Math.max(28, Math.min(Math.round(baseTitleSize * 0.72), Math.floor(availForTitle / (maxHeadlineLines * 1.28))));
    ctx.font = `800 ${ts}px ${fonts.displayFamily}`;
    wrapLines(ctx, slide.title, tMaxW, maxHeadlineLines).forEach((line, i) => {
      drawMaskedLine(ctx, line, tx, headlineTop + i * (ts + 14), ts, getEl(dc, 3 + i, totalOrders, 1), ta, palette.ink, system);
    });
    drawCtaButton(ctx, dc, tx, ctaY, tMaxW, ta, getEl(dc, 5, totalOrders, 1));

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

    const rawQuoteAuthor = (slide.speakerName || '').trim();
    const quoteAuthor =
      rawQuoteAuthor && rawQuoteAuthor !== 'د. اسم المتحدث'
        ? rawQuoteAuthor
        : slide.subtitle.trim() || brand.unionName;
    ctx.font = `700 25px ${fonts.bodyFamily}`;
    drawMaskedLine(ctx, fitLine(ctx, quoteAuthor, contentW - 80), w / 2, startY + qLines.length * (qs + 16) + 64, 25, getEl(dc, 4, totalOrders, 1), 'center', palette.muted, system);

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
      const ctaY = bodyBottom - 72;
      let cy = bodyTop + 18;
      cy = drawKicker(ctx, dc, rx, cy, 'right', getEl(dc, 1, totalOrders, 1));
      const ts = Math.round(baseTitleSize * 0.84);
      ctx.font = `800 ${ts}px ${fonts.displayFamily}`;
      const tLines = wrapLines(ctx, slide.title, rw, 2);
      tLines.forEach((line, i) => {
        drawMaskedLine(ctx, line, rx, cy + Math.round(ts * 0.84) + i * (ts + 12), ts, getEl(dc, 2 + i, totalOrders, 1), 'right', palette.ink, system);
      });
      cy += Math.round(ts * 0.84) + tLines.length * (ts + 12) + 12;
      if (slide.subtitle.trim() && cy < ctaY - 22) {
        const subFont = 23;
        const subLH = 34;
        const maxSubLines = Math.max(1, Math.min(3, Math.floor((ctaY - cy - 12) / subLH)));
        ctx.font = `500 ${subFont}px ${fonts.bodyFamily}`;
        wrapLines(ctx, slide.subtitle, rw, maxSubLines).forEach((line, i) => {
          drawMaskedLine(ctx, line, rx, cy + i * subLH, subFont, getEl(dc, 4, totalOrders, 1), 'right', palette.muted, system);
        });
      }
      drawCtaButton(ctx, dc, rx, ctaY, rw, 'right', getEl(dc, 5, totalOrders, 1));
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

    const footerY = boxY + boxH - 36;
    const ruleY = boxY + 132 + stLines.length * (ts + 8);
    const rt = getEl(dc, 3, totalOrders, 1);
    ctx.save();
    ctx.fillStyle = palette.secondary;
    ctx.fillRect(w - pad - innerPad - 130 * rt.drawProgress, ruleY, 130 * rt.drawProgress, 5);
    ctx.restore();

    const bodyText = slide.body.trim() || slide.subtitle.trim();
    const bFont = isWide ? 22 : 26;
    const bLH = isWide ? 36 : 42;
    const bodyStartY = ruleY + 46;
    const maxBodyLines = Math.max(1, Math.min(isWide ? 4 : 6, Math.floor((footerY - 30 - bodyStartY) / bLH)));
    ctx.font = `500 ${bFont}px ${fonts.bodyFamily}`;
    if (bodyStartY < footerY - 26) {
      wrapLines(ctx, bodyText, contentW - innerPad * 2, maxBodyLines).forEach((line, i) => {
        drawMaskedLine(ctx, line, w - pad - innerPad, bodyStartY + i * bLH, bFont, getEl(dc, 4, totalOrders, 1), 'right', palette.muted, system);
      });
    }

    withElementTransform(ctx, getEl(dc, 5, totalOrders, 0), w / 2, footerY, () => {
      ctx.save();
      ctx.strokeStyle = palette.surfaceBorder;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad + innerPad, footerY - 26);
      ctx.lineTo(w - pad - innerPad, footerY - 26);
      ctx.stroke();
      ctx.restore();
      ctx.direction = 'rtl';
      ctx.textAlign = 'left';
      ctx.fillStyle = palette.ink;
      ctx.font = `800 ${isWide ? 20 : 22}px ${fonts.displayFamily}`;
      ctx.fillText(`المكتب التنفيذي — ${brand.unionCode}`, pad + innerPad, footerY + 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.muted;
      ctx.font = `500 17px ${fonts.bodyFamily}`;
      ctx.fillText(`صدر في: \u2066${slide.dateLabel || ''}\u2069`, w - pad - innerPad, footerY + 2);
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

  // Special clean layout for poster_frame (zero overlap between title, QR & CTA!)
  if (layoutId === 'poster_frame') {
    const ctaY = bodyBottom - (isWide ? 72 : 104);
    let py = bodyTop + (isWide ? 10 : 42);
    py = drawKicker(ctx, dc, w / 2, py, 'center', getEl(dc, 0, totalOrders, 1));
    const ts = Math.round(baseTitleSize * (isWide ? 0.78 : 0.9));
    ctx.font = `800 ${ts}px ${fonts.displayFamily}`;
    const ptLines = wrapLines(ctx, slide.title, contentW - 60, isWide ? 2 : 3);
    ptLines.forEach((line, i) => {
      drawMaskedLine(ctx, line, w / 2, py + Math.round(ts * 0.84) + i * (ts + 12), ts, getEl(dc, 1 + i, totalOrders, 1), 'center', palette.ink, system);
    });
    py += Math.round(ts * 0.84) + ptLines.length * (ts + 12) + 8;

    const subText = (slide.subtitle || slide.body).trim();
    if (subText) {
      const sf = isWide ? 22 : 26;
      ctx.font = `500 ${sf}px ${fonts.bodyFamily}`;
      wrapLines(ctx, subText, contentW - 100, isWide ? 1 : 2).forEach((line, i) => {
        drawMaskedLine(ctx, line, w / 2, py + sf * 0.6 + i * (sf + 12), sf, getEl(dc, 3, totalOrders, 1), 'center', palette.muted, system);
      });
      py += (isWide ? 1 : 2) * (sf + 12) + 10;
    }

    if (qrImg) {
      const spaceForQr = Math.max(88, ctaY - py - 42);
      const qs = Math.min(isWide ? 168 : 220, spaceForQr);
      const qy = py + Math.max(0, (ctaY - py - (qs + 28)) / 2);
      drawQrCard(ctx, qrImg, w / 2 - qs / 2, qy, qs, 'امسح عبر كاميرا الهاتف', fonts, getEl(dc, 5, totalOrders, 0));
    }

    drawCtaButton(ctx, dc, w / 2, ctaY, contentW - 80, 'center', getEl(dc, 6, totalOrders, 1));
    ctx.restore();
    return;
  }

  const contentRight = layoutId === 'minimal_swiss' ? w - pad - 44 : textX;
  const maxW = contentW - (layoutId === 'minimal_swiss' ? 56 : 0) - (qrImg && isWide ? 230 : 0);
  const effAlign: 'right' | 'center' = align;
  const anchorX = effAlign === 'center' ? w / 2 : contentRight;

  const compactHero = isWide && availableH < 430;
  let cy = bodyTop + (compactHero ? 10 : isWide ? 34 : 78);
  cy = drawKicker(ctx, dc, anchorX, cy, effAlign, getEl(dc, 0, totalOrders, 1));
  cy += compactHero ? 4 : 12;

  const tSize = Math.round(baseTitleSize * (compactHero ? 0.82 : layoutId === 'minimal_swiss' ? 1.04 : 0.96));
  const lineStep = tSize + (compactHero ? 10 : 14);
  ctx.font = `800 ${tSize}px ${fonts.displayFamily}`;
  const tLines = wrapLines(ctx, slide.title, maxW, compactHero ? 2 : 3);
  tLines.forEach((line, i) => {
    drawMaskedLine(ctx, line, anchorX, cy + Math.round(tSize * 0.84) + i * lineStep, tSize, getEl(dc, 1 + i, totalOrders, 1), effAlign, palette.ink, system);
  });
  cy += Math.round(tSize * 0.84) + tLines.length * lineStep + (compactHero ? 4 : 10);

  // Drawing accent divider bar right beneath headline
  const ruleT = getEl(dc, 3, totalOrders, effAlign === 'center' ? 0 : 1);
  const ruleMaxW = Math.min(200, maxW * 0.35);
  const rw = ruleMaxW * ruleT.drawProgress;
  if (rw > 2) {
    ctx.save();
    ctx.globalAlpha = ruleT.alpha;
    ctx.fillStyle = palette.accent;
    const rx = effAlign === 'center' ? w / 2 - rw / 2 : anchorX - rw;
    ctx.fillRect(rx, cy - 8, rw, 5);
    ctx.restore();
  }
  cy += compactHero ? 12 : 20;

  const ctaY = bodyBottom - (isWide ? 74 : 108);
  const subText = (slide.subtitle || slide.body).trim();
  if (subText && cy < ctaY - 18) {
    const subFont = compactHero ? 23 : isWide ? 26 : 30;
    const subLineH = subFont + 12;
    const maxSubLines = Math.max(1, Math.min(3, Math.floor((ctaY - cy - 12) / subLineH)));
    ctx.font = `500 ${subFont}px ${fonts.bodyFamily}`;
    wrapLines(ctx, subText, maxW, maxSubLines).forEach((line, i) => {
      drawMaskedLine(ctx, line, anchorX, cy + subFont + i * subLineH, subFont, getEl(dc, 4, totalOrders, 1), effAlign, palette.muted, system);
    });
  }

  // Optional QR card (bottom-left)
  if (qrImg) {
    const qs = compactHero ? 148 : 172;
    drawQrCard(ctx, qrImg, pad, bodyBottom - qs - 34, qs, 'امسح للتفاصيل', fonts, getEl(dc, 5, totalOrders, -1));
  }

  drawCtaButton(
    ctx,
    dc,
    anchorX,
    ctaY,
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
  /**
   * Optional direct transition override between ANY two real deck slide indices.
   * Preserves authentic deck counter (e.g. 03 / 10 -> 04 / 10) and real hero logo
   * first/last state during manual presenter jumps!
   */
  transitionPair?: {
    fromIndex: number;
    toIndex: number;
    progress: number; // 0..1
  };
}

export function renderChoreographedFrame(opts: RenderChoreoFrameOptions): {
  activeSlideIndex: number;
  isTransitioning: boolean;
} {
  const {
    ctx,
    w: rawW,
    h: rawH,
    campaign,
    brand,
    assets,
    timeSec,
    globalSec = timeSec,
    showStoryBar = true,
    transitionPair,
  } = opts;
  const system = getMotionShowSystem(opts.systemId ?? campaign.motionSystemId);
  const palette = getCampaignStylePalette(campaign.styleId, campaign.accentOverride);
  const fonts = getCampaignFontMeta(campaign.fontId);

  // Virtual coordinate space scaling guarantees IDENTICAL typography, spacing,
  // and zero clipping across EVERY resolution (thumbnails, live stage, presenter, HD export)!
  const isWide = rawW / Math.max(1, rawH) >= 1.45;
  const w = isWide ? 1280 : 720;
  const h = Math.max(360, Math.round(w * (rawH / Math.max(1, rawW))));
  const scaleX = rawW / w;
  const scaleY = rawH / h;

  const pad = isWide ? Math.round(w * 0.055) : Math.round(w * 0.068);
  const safeTop = isWide ? Math.round(h * 0.072) : Math.round(h * 0.08);
  const safeBottom = isWide ? Math.round(h * 0.042) : Math.round(h * 0.066);

  const durations = campaign.slides.map((s) => resolveSlideDurationSec(s, { defaultDurationSec: system.defaultHoldSec }));
  const segments = opts.segments ?? buildChoreographyTimeline(durations, system.transitionSec).segments;
  const moment = transitionPair
    ? {
        primaryIndex: Math.max(0, Math.min(campaign.slides.length - 1, transitionPair.fromIndex)),
        primaryMode: 'exit' as const,
        primaryProgress: clamp01(transitionPair.progress / 0.58),
        incomingIndex: Math.max(0, Math.min(campaign.slides.length - 1, transitionPair.toIndex)),
        incomingProgress:
          transitionPair.progress >= 0.22
            ? clamp01((transitionPair.progress - 0.22) / 0.78)
            : 0,
        transitionProgress: clamp01(transitionPair.progress),
        storyBarProgress: 1,
      }
    : resolveChoreographyAtTime(timeSec, segments);

  ctx.save();
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  // Layer 0: Living Background (continuous, never cuts like paper)
  ctx.clearRect(0, 0, w, h);
  drawLivingBackground(ctx, w, h, palette, system, globalSec);

  const primarySlide = campaign.slides[moment.primaryIndex] ?? campaign.slides[0];
  const incomingSlide = moment.incomingIndex !== null ? campaign.slides[moment.incomingIndex] : null;
  const totalSlides = campaign.slides.length;

  // Compute persistent Morph/Magic-Move anchor interpolated smoothly across slide transitions!
  const anchorA = computeAnchorStateForLayout(
    resolveSlideLayout(primarySlide),
    moment.primaryIndex,
    totalSlides,
    isWide,
    system.morphHeroLogo
  );
  const anchorB = incomingSlide
    ? computeAnchorStateForLayout(
        resolveSlideLayout(incomingSlide),
        moment.incomingIndex ?? moment.primaryIndex,
        totalSlides,
        isWide,
        system.morphHeroLogo
      )
    : anchorA;
  const activeAnchor =
    moment.transitionProgress !== null
      ? lerpAnchorState(anchorA, anchorB, moment.transitionProgress)
      : anchorA;

  // Layer 0.5: Living depth particles, ghost watermark, morphing anchor shape,
  // sliding architectural crosshairs & morphing image frame (Video 1 & Video 2!)
  drawDepthParticles(ctx, w, h, palette, system, globalSec, activeAnchor);
  drawGhostWatermark(
    ctx,
    w,
    h,
    brand,
    palette,
    fonts,
    system,
    incomingSlide && (moment.transitionProgress ?? 0) > 0.45 ? incomingSlide : primarySlide,
    activeAnchor
  );
  drawMorphingHeroAnchor(ctx, w, h, palette, system, activeAnchor, moment.transitionProgress, globalSec);
  drawMorphingVisualFrame(
    ctx,
    w,
    h,
    palette,
    assets,
    primarySlide,
    incomingSlide,
    moment.transitionProgress,
    activeAnchor,
    globalSec
  );
  drawSlidingCrosshairs(ctx, w, h, palette, system, activeAnchor);

  // Layer 1: Persistent Brand Chrome (authentic ITSU mark with optional Magic-Move glide, union name, odometer, footer)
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
    totalSlides,
    incomingSlide && (moment.transitionProgress ?? 0) > 0.45 ? incomingSlide : primarySlide,
    moment.storyBarProgress,
    showStoryBar,
    globalSec,
    activeAnchor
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

  ctx.restore();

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
