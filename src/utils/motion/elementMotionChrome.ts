/**
 * المنطق المساعد · محركات الحركة والفيديو والصوت
 * أبرز الصادرات: drawPersistentBrandChrome
 */
import {
  clamp01,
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
import { drawOdometerText } from "./elementMotionLayers";
import {
  fitLine,
  hexPath,
  roundedRectPath,
  type ChoreoAssetBundle,
} from "./elementMotionPrimitives";

// ============================================================================
// LAYER 1: PERSISTENT ANCHORED ITSU BRAND CHROME (NEVER MOVES LIKE PAPER!)
// ============================================================================

export function drawPersistentBrandChrome(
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

