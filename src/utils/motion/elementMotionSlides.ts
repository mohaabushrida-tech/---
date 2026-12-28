/**
 * المنطق المساعد · محركات الحركة والفيديو والصوت
 * أبرز الصادرات: SlideDrawContext، drawSlideElements
 */
import {
  clamp01,
  computeElementTransform,
  easeOutCubic,
  easeOutExpo,
  interpolateStatValue,
  type ElementLayerMode,
  type ElementTransform,
  type MotionShowSystemMeta,
} from "./motionChoreography";
import {
  resolveSlideLayout,
  type CampaignFontMeta,
  type CampaignLayoutId,
  type CampaignSlide,
  type CampaignStylePalette,
  type OfficialBrandMeta,
} from "../media/socialCampaign";
import { drawOdometerText } from "./elementMotionLayers";
import {
  drawCover,
  drawMaskedLine,
  fitLine,
  hexPath,
  roundedRectPath,
  withElementTransform,
  wrapLines,
  type ChoreoAssetBundle,
} from "./elementMotionPrimitives";

// ============================================================================
// LAYER 2: INDEPENDENTLY CHOREOGRAPHED SLIDE ELEMENTS
// ============================================================================

export interface SlideDrawContext {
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

export function drawSlideElements(ctx: CanvasRenderingContext2D, dc: SlideDrawContext) {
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

