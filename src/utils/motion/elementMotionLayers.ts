/**
 * المنطق المساعد · محركات الحركة والفيديو والصوت
 * أبرز الصادرات: drawLivingBackground، drawDepthParticles، drawGhostWatermark، drawMorphingHeroAnchor، drawSlidingCrosshairs
 */
import {
  clamp01,
  computeOdometerReels,
  easeInOutQuart,
  easeOutCubic,
  easeOutExpo,
  type MorphAnchorState,
  type MotionShowSystemMeta,
} from "./motionChoreography";
import type {
  CampaignFontMeta,
  CampaignSlide,
  CampaignStylePalette,
  OfficialBrandMeta,
} from "../media/socialCampaign";
import {
  drawCover,
  hexPath,
  roundedRectPath,
  type ChoreoAssetBundle,
} from "./elementMotionPrimitives";

// ============================================================================
// LAYER 0: PERSISTENT LIVING BACKGROUND (NEVER CUTS LIKE PAPER)
// ============================================================================

export function drawLivingBackground(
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
export function drawDepthParticles(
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
export function drawGhostWatermark(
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
export function drawMorphingHeroAnchor(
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
export function drawSlidingCrosshairs(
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
export function drawMorphingVisualFrame(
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
export function drawOdometerText(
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

