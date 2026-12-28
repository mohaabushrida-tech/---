/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: محرك تركيب ورسم شريحة الحملة الكاملة على Canvas.
 * أبرز الصادرات: RenderSlideOptions، renderCampaignSlideToCanvas
 */
import {
  DEFAULT_OFFICIAL_BRAND,
  getCampaignFontMeta,
  getCampaignFormatMeta,
  getCampaignStylePalette,
  resolveSlideLayout,
  type CampaignFormatId,
  type CampaignFrameId,
  type CampaignLayoutId,
  type CampaignLockupId,
  type CampaignPatternId,
  type CampaignSlide,
  type OfficialBrandMeta,
  type SocialCampaign,
} from "./socialCampaign";
import {
  drawAuthenticLogoImage,
  drawBackgroundBase,
  drawBrandLockup,
  drawCoverImage,
  drawCtaPill,
  drawFooterBar,
  drawFrameDecoration,
  drawKickerPill,
  drawQrBadge,
  drawRoundedRect,
  drawWatermarkMark,
  ensureFontsReady,
  generateQrImage,
  loadAuthenticItsuMark,
  loadImage,
  wrapCanvasText,
} from "./socialCanvasPrimitives";

export interface RenderSlideOptions {
  slide: CampaignSlide;
  slideIndex: number;
  totalSlides: number;
  campaign: SocialCampaign;
  formatId?: CampaignFormatId;
  showGuides?: boolean;
  brand?: Partial<OfficialBrandMeta>;
  unionName?: string;
}

function resolveBrandMeta(opts: RenderSlideOptions): OfficialBrandMeta {
  return {
    ...DEFAULT_OFFICIAL_BRAND,
    ...(opts.brand ?? {}),
    ...(opts.unionName ? { unionName: opts.unionName } : {}),
  };
}

export async function renderCampaignSlideToCanvas(
  canvas: HTMLCanvasElement,
  opts: RenderSlideOptions
): Promise<void> {
  await ensureFontsReady();

  const {
    slide,
    slideIndex,
    totalSlides,
    campaign,
    formatId = campaign.formatId,
    showGuides = false,
  } = opts;

  const brand = resolveBrandMeta(opts);
  const meta = getCampaignFormatMeta(formatId);
  const palette = getCampaignStylePalette(campaign.styleId, campaign.accentOverride);
  const fonts = getCampaignFontMeta(campaign.fontId);
  const pattern: CampaignPatternId = campaign.patternId ?? 'hex_circuit';
  const lockupId: CampaignLockupId = campaign.lockupId ?? 'horizontal_full';
  const frameId: CampaignFrameId = campaign.frameId ?? 'corner_ticks';
  const layoutId: CampaignLayoutId = resolveSlideLayout(slide);
  const { width: w, height: h } = meta;

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // Load real authentic logo mark + optional media in parallel
  const markTheme: 'light' | 'color' = palette.isLight ? 'color' : 'light';
  const [markImg, bgImg, sponsorImg, qrImg] = await Promise.all([
    loadAuthenticItsuMark(markTheme, 280),
    !meta.isTransparent && slide.imageUrl ? loadImage(slide.imageUrl) : Promise.resolve(null),
    slide.show.sponsorLogo && campaign.sponsorLogoUrl
      ? loadImage(campaign.sponsorLogoUrl)
      : Promise.resolve(null),
    slide.show.qr && slide.qrData.trim()
      ? generateQrImage(slide.qrData, Math.round(Math.min(w, h) * 0.24))
      : Promise.resolve(null),
  ]);

  const isWide = w / h >= 1.45;
  const isBanner = formatId === 'cover_3_1' || formatId === 'fb_cover';
  const isStory = formatId === 'story_9_16' || formatId === 'video_cover';
  const isOverlay = formatId === 'video_overlay';
  const pad = isBanner ? 58 : isWide ? 82 : Math.round(w * 0.07);
  const safeTop = isStory ? 184 : pad;
  const safeBottom = isStory ? 226 : pad;
  const contentW = w - pad * 2;
  const alignCenter = slide.textAlign === 'center' && !isBanner && layoutId !== 'split_brand';
  const textX = alignCenter ? w / 2 : w - pad;

  ctx.direction = 'rtl';
  ctx.textBaseline = 'alphabetic';

  // ==================== 1. TRANSPARENT VIDEO OVERLAY ====================
  if (isOverlay) {
    // Top glassmorphic official bar
    const topBarY = 128;
    drawRoundedRect(ctx, pad, topBarY, contentW, 126, 26);
    ctx.fillStyle = 'rgba(8, 18, 33, 0.84)';
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    drawAuthenticLogoImage(ctx, await loadAuthenticItsuMark('light', 180), w - pad - 102, topBarY + 21, 84, palette);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 30px ${fonts.displayFamily}`;
    ctx.fillText(brand.unionName, w - pad - 122, topBarY + 56);
    ctx.fillStyle = palette.accent;
    ctx.font = `600 22px ${fonts.bodyFamily}`;
    ctx.fillText(slide.kicker || `${brand.institutionLabel} · ${brand.unionCode}`, w - pad - 122, topBarY + 92);

    if (sponsorImg) {
      drawRoundedRect(ctx, pad + 20, topBarY + 26, 124, 72, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.96)';
      ctx.fill();
      ctx.drawImage(sponsorImg, pad + 28, topBarY + 34, 108, 56);
    }

    // Bottom lower-third kinetic card
    const barY = h - 420;
    drawRoundedRect(ctx, pad, barY, contentW, 224, 28);
    ctx.fillStyle = 'rgba(8, 18, 33, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Accent dual bar
    const barGrad = ctx.createLinearGradient(0, barY + 28, 0, barY + 196);
    barGrad.addColorStop(0, palette.accent);
    barGrad.addColorStop(1, palette.secondary);
    ctx.fillStyle = barGrad;
    drawRoundedRect(ctx, w - pad - 20, barY + 28, 10, 168, 5);
    ctx.fill();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(48 * slide.titleScale)}px ${fonts.displayFamily}`;
    wrapCanvasText(ctx, slide.title, contentW - 88, 2).forEach((line, i) => {
      ctx.fillText(line, w - pad - 44, barY + 86 + i * 58);
    });
    const subText = [slide.subtitle, slide.show.date ? slide.dateLabel : '']
      .filter(Boolean)
      .join(' · ');
    if (subText) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `500 26px ${fonts.bodyFamily}`;
      ctx.fillText(subText.slice(0, 56), w - pad - 44, barY + 190);
    }
    return;
  }

  // ==================== 2. BACKGROUND & OPTIONAL PHOTO ====================
  drawBackgroundBase(ctx, w, h, palette, pattern);

  // Split Brand draws photo strictly in its dedicated split panel instead of full-bleed
  const useFullBleedPhoto = Boolean(bgImg && layoutId !== 'split_brand');
  if (useFullBleedPhoto && bgImg) {
    drawCoverImage(ctx, bgImg, 0, 0, w, h, slide.imageOffsetX, slide.imageOffsetY, slide.imageZoom);
    const alpha = Math.max(0.22, Math.min(0.94, slide.overlayOpacity / 100));
    const scrim = ctx.createLinearGradient(0, 0, 0, h);
    if (palette.isLight) {
      scrim.addColorStop(0, `rgba(255,255,255,${Math.min(0.96, alpha * 0.88)})`);
      scrim.addColorStop(1, `rgba(241,245,249,${Math.min(0.97, alpha + 0.14)})`);
    } else {
      scrim.addColorStop(0, `rgba(8,18,33,${Math.min(0.9, alpha * 0.72)})`);
      scrim.addColorStop(0.5, `rgba(8,18,33,${alpha})`);
      scrim.addColorStop(1, `rgba(6,13,26,${Math.min(0.96, alpha + 0.2)})`);
    }
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);
  }

  // Top signature tricolor brand ribbon (ITSU Emerald → Sky → Navy)
  const ribbonGrad = ctx.createLinearGradient(0, 0, w, 0);
  ribbonGrad.addColorStop(0, '#10B981');
  ribbonGrad.addColorStop(0.45, '#0284C7');
  ribbonGrad.addColorStop(1, palette.accent);
  ctx.fillStyle = ribbonGrad;
  ctx.fillRect(0, 0, w, isBanner ? 10 : 12);

  // ==================== 3. BANNERS & COVERS (FB Cover / X Header) ====================
  if (isBanner) {
    drawWatermarkMark(ctx, markImg, pad + 180, h / 2, h * 0.92, palette.isLight ? 0.06 : 0.09);
    drawFrameDecoration(ctx, w, h, palette, frameId);

    // Architectural diagonal slash
    ctx.save();
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.34, 0);
    ctx.lineTo(w * 0.22, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const afterHeaderY = drawBrandLockup(ctx, {
      w,
      pad,
      topY: formatId === 'fb_cover' ? 54 : 38,
      lockupId: 'horizontal_full',
      brand,
      palette,
      fonts,
      markImg,
      sponsorImg,
      slideIndex,
      totalSlides,
      showSlideNumber: false,
      isBanner: true,
    });

    ctx.textAlign = 'right';
    ctx.fillStyle = palette.ink;
    const bannerSize = Math.round((formatId === 'fb_cover' ? 68 : 56) * slide.titleScale);
    ctx.font = `800 ${bannerSize}px ${fonts.displayFamily}`;
    const bLines = wrapCanvasText(ctx, slide.title, contentW - (qrImg ? 260 : 140), 2);
    bLines.forEach((line, i) => {
      ctx.fillText(line, w - pad, afterHeaderY + 94 + i * (bannerSize + 10));
    });

    if (slide.subtitle.trim()) {
      ctx.fillStyle = palette.muted;
      ctx.font = `500 ${formatId === 'fb_cover' ? 30 : 26}px ${fonts.bodyFamily}`;
      ctx.fillText(
        slide.subtitle.trim().slice(0, 68),
        w - pad,
        afterHeaderY + 132 + bLines.length * (bannerSize + 4)
      );
    }

    if (slide.show.date && slide.dateLabel.trim()) {
      ctx.fillStyle = palette.accent;
      ctx.font = `700 22px ${fonts.displayFamily}`;
      ctx.fillText(slide.dateLabel.trim(), w - pad, h - 42);
    }

    if (qrImg) {
      drawQrBadge(ctx, qrImg, pad, h / 2 - 96, 176, 'امسح للتفاصيل', fonts);
    }
    return;
  }

  // ==================== 4. SPLIT BRAND LAYOUT (Dedicated Visual Half) ====================
  if (layoutId === 'split_brand') {
    drawFrameDecoration(ctx, w, h, palette, frameId);
    if (isWide) {
      // Side-by-side split: Left = visual/photo/graphic, Right = brand content
      const splitX = Math.round(w * 0.44);
      if (bgImg) {
        drawCoverImage(ctx, bgImg, 0, 0, splitX, h, slide.imageOffsetX, slide.imageOffsetY, slide.imageZoom);
        const ov = ctx.createLinearGradient(0, 0, splitX, 0);
        ov.addColorStop(0, 'rgba(8,18,33,0.1)');
        ov.addColorStop(1, 'rgba(8,18,33,0.52)');
        ctx.fillStyle = ov;
        ctx.fillRect(0, 0, splitX, h);
      } else {
        const panelGrad = ctx.createLinearGradient(0, 0, splitX, h);
        panelGrad.addColorStop(0, '#0284C7');
        panelGrad.addColorStop(1, '#059669');
        ctx.fillStyle = panelGrad;
        ctx.fillRect(0, 0, splitX, h);
        drawWatermarkMark(ctx, await loadAuthenticItsuMark('light', 360), splitX / 2, h / 2, Math.min(splitX, h) * 0.62, 0.24);
      }

      // Diagonal seam bar
      ctx.fillStyle = palette.accent;
      ctx.fillRect(splitX - 6, 0, 12, h);

      const rightPad = 68;
      const rightW = w - splitX - rightPad * 2;
      const headerBottom = drawBrandLockup(ctx, {
        w: w - splitX,
        pad: rightPad,
        topY: safeTop,
        lockupId: 'pill_badge',
        brand,
        palette,
        fonts,
        markImg,
        sponsorImg,
        slideIndex,
        totalSlides,
        showSlideNumber: slide.show.slideNumber,
      });
      // Translate header carefully? Better: draw text directly in right zone
      void headerBottom;
      ctx.save();
      // Clean over right area using dedicated panel coordinates
      ctx.fillStyle = palette.bgStart;
      ctx.fillRect(splitX + 6, 0, w - splitX - 6, h);
      drawBackgroundBase(ctx, w, h, palette, 'dot_matrix');
      // Re-draw left visual
      if (bgImg) {
        drawCoverImage(ctx, bgImg, 0, 0, splitX, h, slide.imageOffsetX, slide.imageOffsetY, slide.imageZoom);
      } else {
        const panelGrad = ctx.createLinearGradient(0, 0, splitX, h);
        panelGrad.addColorStop(0, '#0284C7');
        panelGrad.addColorStop(1, '#059669');
        ctx.fillStyle = panelGrad;
        ctx.fillRect(0, 0, splitX, h);
        drawWatermarkMark(ctx, await loadAuthenticItsuMark('light', 360), splitX / 2, h / 2, Math.min(splitX, h) * 0.64, 0.28);
      }
      ctx.fillStyle = palette.accent;
      ctx.fillRect(splitX - 5, 0, 10, h);
      ctx.restore();

      const rx = w - rightPad;
      drawAuthenticLogoImage(ctx, markImg, rx - 72, safeTop, 72, palette);
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.ink;
      ctx.font = `800 24px ${fonts.displayFamily}`;
      ctx.fillText(brand.unionName, rx - 88, safeTop + 32);
      ctx.fillStyle = palette.muted;
      ctx.font = `500 18px ${fonts.bodyFamily}`;
      ctx.fillText(brand.universityLabel, rx - 88, safeTop + 60);

      let cy = safeTop + 128;
      if (slide.show.kicker && slide.kicker.trim()) {
        cy = drawKickerPill(ctx, slide.kicker, rx, cy, 'right', palette, fonts);
      }
      const tSize = Math.round(58 * slide.titleScale);
      ctx.fillStyle = palette.ink;
      ctx.font = `800 ${tSize}px ${fonts.displayFamily}`;
      wrapCanvasText(ctx, slide.title, rightW, 3).forEach((line, i) => {
        ctx.fillText(line, rx, cy + 48 + i * (tSize + 14));
      });
      cy += 48 + Math.min(3, wrapCanvasText(ctx, slide.title, rightW, 3).length) * (tSize + 14) + 18;
      if (slide.subtitle.trim()) {
        ctx.fillStyle = palette.muted;
        ctx.font = `500 27px ${fonts.bodyFamily}`;
        wrapCanvasText(ctx, slide.subtitle, rightW, 3).forEach((line, i) => {
          ctx.fillText(line, rx, cy + i * 42);
        });
      }
      if (slide.show.cta && slide.ctaLabel.trim()) {
        drawCtaPill(ctx, slide.ctaLabel, rx, h - safeBottom - 150, rightW, 'right', palette, fonts);
      }
      if (qrImg) {
        drawQrBadge(ctx, qrImg, 44, h - 220, 172, 'امسح للتفاصيل', fonts);
      }
      drawFooterBar(ctx, w, h, rightPad, safeBottom, slide, brand, palette, fonts);
      return;
    }

    // Portrait split: Top 46% visual panel, bottom 54% content card
    const topH = Math.round(h * 0.45);
    if (bgImg) {
      drawCoverImage(ctx, bgImg, 0, 0, w, topH, slide.imageOffsetX, slide.imageOffsetY, slide.imageZoom);
      const topOv = ctx.createLinearGradient(0, 0, 0, topH);
      topOv.addColorStop(0, 'rgba(8,18,33,0.48)');
      topOv.addColorStop(1, 'rgba(8,18,33,0.18)');
      ctx.fillStyle = topOv;
      ctx.fillRect(0, 0, w, topH);
    } else {
      const topGrad = ctx.createLinearGradient(0, 0, w, topH);
      topGrad.addColorStop(0, '#0C4A6E');
      topGrad.addColorStop(0.55, '#0284C7');
      topGrad.addColorStop(1, '#10B981');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, topH);
      drawWatermarkMark(ctx, await loadAuthenticItsuMark('light', 360), w / 2, topH * 0.54, Math.min(w, topH) * 0.52, 0.25);
    }

    // Floating official logo chip on top-right (sized dynamically for full official name)
    ctx.font = `800 21px ${fonts.displayFamily}`;
    const chipNameW = ctx.measureText(brand.unionName).width;
    ctx.font = `600 16px ${fonts.bodyFamily}`;
    const chipSubText = `${brand.universityLabel} · \u2066${brand.unionCode}\u2069`;
    const chipSubW = ctx.measureText(chipSubText).width;
    const chipW = Math.min(contentW, Math.max(430, Math.ceil(Math.max(chipNameW, chipSubW) + 116)));
    drawRoundedRect(ctx, w - pad - chipW, safeTop, chipW, 74, 37);
    ctx.fillStyle = 'rgba(8, 18, 33, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawAuthenticLogoImage(ctx, await loadAuthenticItsuMark('light', 140), w - pad - 66, safeTop + 9, 56, palette);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 21px ${fonts.displayFamily}`;
    ctx.fillText(brand.unionName, w - pad - 82, safeTop + 34);
    ctx.fillStyle = '#38BDF8';
    ctx.font = `600 16px ${fonts.bodyFamily}`;
    ctx.fillText(chipSubText, w - pad - 82, safeTop + 58);

    // Diagonal curved bridge wave
    ctx.save();
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.moveTo(0, topH - 28);
    ctx.lineTo(w, topH + 14);
    ctx.lineTo(w, topH + 34);
    ctx.lineTo(0, topH - 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    let cy = topH + 62;
    if (slide.show.kicker && slide.kicker.trim()) {
      cy = drawKickerPill(ctx, slide.kicker, w - pad, cy, 'right', palette, fonts);
    }
    const tSize = Math.round(58 * slide.titleScale);
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${tSize}px ${fonts.displayFamily}`;
    const tLines = wrapCanvasText(ctx, slide.title, contentW - (qrImg ? 200 : 0), 3);
    tLines.forEach((line, i) => {
      ctx.fillText(line, w - pad, cy + 44 + i * (tSize + 14));
    });
    cy += 44 + tLines.length * (tSize + 14) + 12;

    if (slide.subtitle.trim()) {
      ctx.fillStyle = palette.muted;
      ctx.font = `500 28px ${fonts.bodyFamily}`;
      wrapCanvasText(ctx, slide.subtitle, contentW - (qrImg ? 200 : 0), 3).forEach((line, i) => {
        ctx.fillText(line, w - pad, cy + i * 42);
      });
    }
    if (slide.show.cta && slide.ctaLabel.trim()) {
      drawCtaPill(ctx, slide.ctaLabel, w - pad, h - safeBottom - 166, contentW - (qrImg ? 210 : 0), 'right', palette, fonts);
    }
    if (qrImg) {
      drawQrBadge(ctx, qrImg, pad, h - safeBottom - 266, 174, 'امسح للتفاصيل', fonts);
    }
    drawFooterBar(ctx, w, h, pad, safeBottom, slide, brand, palette, fonts);
    return;
  }

  // ==================== 5. SHARED HEADER FOR ALL OTHER LAYOUTS ====================
  drawFrameDecoration(ctx, w, h, palette, frameId);

  // Subtle decorative brand watermark mark (unique per layout)
  if (layoutId === 'editorial_hero' || layoutId === 'minimal_swiss') {
    drawWatermarkMark(ctx, markImg, pad + 180, h * 0.62, Math.min(w, h) * 0.62, palette.isLight ? 0.045 : 0.075);
  } else if (layoutId === 'official_decree') {
    drawWatermarkMark(ctx, markImg, w / 2, h * 0.56, Math.min(w, h) * 0.44, palette.isLight ? 0.055 : 0.08);
  } else if (layoutId === 'poster_frame') {
    drawWatermarkMark(ctx, markImg, w / 2, h * 0.5, Math.min(w, h) * 0.72, palette.isLight ? 0.035 : 0.055);
  }

  const effectiveLockup: CampaignLockupId =
    layoutId === 'official_decree'
      ? 'letterhead_bar'
      : layoutId === 'poster_frame' || layoutId === 'quote_impact'
        ? 'stacked_center'
        : lockupId;

  const headerBottom = drawBrandLockup(ctx, {
    w,
    pad,
    topY: safeTop,
    lockupId: effectiveLockup,
    brand,
    palette,
    fonts,
    markImg,
    sponsorImg,
    slideIndex,
    totalSlides,
    showSlideNumber: slide.show.slideNumber,
  });

  const bodyTop = headerBottom + (isWide ? 24 : 36);
  const bodyBottom = h - safeBottom - 86;
  const availableH = Math.max(260, bodyBottom - bodyTop);
  const baseTitleSize = Math.round((isWide ? 60 : formatId === 'feed_1_1' ? 56 : 64) * slide.titleScale);

  // ==================== 6. DISTINCT CREATIVE LAYOUTS ====================

  if (layoutId === 'ticket_event') {
    const ticketY = bodyTop + (isWide ? 10 : 30);
    const ticketH = Math.min(availableH - 20, isWide ? 470 : 760);
    const stubW = isWide ? 310 : Math.round(contentW * 0.34);

    // Ticket body
    drawRoundedRect(ctx, pad, ticketY, contentW, ticketH, 32);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Date stub side (left side in RTL flow) — flat straight seam edge facing main ticket body
    const stubX = pad;
    ctx.save();
    drawRoundedRect(ctx, stubX, ticketY, stubW + 24, ticketH, 32);
    ctx.clip();
    const stubGrad = ctx.createLinearGradient(stubX, ticketY, stubX + stubW, ticketY + ticketH);
    stubGrad.addColorStop(0, palette.accent);
    stubGrad.addColorStop(1, palette.secondary);
    ctx.fillStyle = stubGrad;
    ctx.fillRect(stubX, ticketY, stubW, ticketH);
    ctx.restore();

    // Semicircular perforation notches
    const notchX = stubX + stubW;
    ctx.fillStyle = palette.bgMid;
    ctx.beginPath();
    ctx.arc(notchX, ticketY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(notchX, ticketY + ticketH, 22, 0, Math.PI * 2);
    ctx.fill();

    // Dashed tear line
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(notchX, ticketY + 32);
    ctx.lineTo(notchX, ticketY + ticketH - 32);
    ctx.stroke();
    ctx.restore();

    // Giant Date Numeral inside Stub
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.accentInk;
    ctx.font = `800 ${isWide ? 116 : 124}px "JetBrains Mono", monospace`;
    ctx.fillText(slide.dateBig || '29', stubX + stubW / 2, ticketY + (qrImg ? ticketH * 0.34 : ticketH * 0.48));
    ctx.font = `800 ${isWide ? 36 : 38}px ${fonts.displayFamily}`;
    ctx.fillText(slide.dateMonth || 'ديسمبر', stubX + stubW / 2, ticketY + (qrImg ? ticketH * 0.44 : ticketH * 0.59));

    if (qrImg) {
      const qs = Math.min(stubW - 60, isWide ? 168 : 192);
      drawQrBadge(ctx, qrImg, stubX + (stubW - qs) / 2, ticketY + ticketH - qs - 56, qs, 'بطاقة التسجيل', fonts);
    }

    // Main Right Content Zone inside Ticket
    const innerRight = w - pad - 48;
    const innerW = contentW - stubW - 92;
    let cy = ticketY + 54;
    if (slide.show.kicker && slide.kicker.trim()) {
      cy = drawKickerPill(ctx, slide.kicker, innerRight, cy, 'right', palette, fonts);
    }
    const tSize = Math.round(baseTitleSize * 0.86);
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${tSize}px ${fonts.displayFamily}`;
    const tLines = wrapCanvasText(ctx, slide.title, innerW, 3);
    tLines.forEach((line, i) => {
      ctx.fillText(line, innerRight, cy + 46 + i * (tSize + 12));
    });
    cy += 46 + tLines.length * (tSize + 12) + 18;
    if (slide.subtitle.trim()) {
      ctx.fillStyle = palette.muted;
      ctx.font = `500 26px ${fonts.bodyFamily}`;
      wrapCanvasText(ctx, slide.subtitle, innerW, 3).forEach((line, i) => {
        ctx.fillText(line, innerRight, cy + i * 40);
      });
    }
    if (slide.show.cta && slide.ctaLabel.trim()) {
      drawCtaPill(ctx, slide.ctaLabel, innerRight, ticketY + ticketH - 108, innerW, 'right', palette, fonts);
    }
  } else if (layoutId === 'bento_metrics') {
    let cy = bodyTop;
    if (slide.show.kicker && slide.kicker.trim()) {
      cy = drawKickerPill(ctx, slide.kicker, textX, cy, alignCenter ? 'center' : 'right', palette, fonts);
    }
    ctx.textAlign = alignCenter ? 'center' : 'right';
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${Math.round(baseTitleSize * 0.84)}px ${fonts.displayFamily}`;
    const tLines = wrapCanvasText(ctx, slide.title, contentW, 2);
    tLines.forEach((line, i) => {
      ctx.fillText(line, textX, cy + 42 + i * Math.round(baseTitleSize * 0.98));
    });
    cy += 42 + tLines.length * Math.round(baseTitleSize * 0.98) + 28;

    const stats = slide.stats.slice(0, 4);
    const gap = 24;

    if (stats.length > 0 && !isWide) {
      // Bento Hero Top Card
      const hero = stats[0];
      const heroH = Math.min(270, availableH * 0.36);
      drawRoundedRect(ctx, pad, cy, contentW, heroH, 30);
      const hGrad = ctx.createLinearGradient(pad, cy, pad + contentW, cy + heroH);
      hGrad.addColorStop(0, palette.accent);
      hGrad.addColorStop(1, palette.secondary);
      ctx.fillStyle = hGrad;
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = palette.accentInk;
      ctx.font = `700 32px ${fonts.displayFamily}`;
      ctx.fillText(hero.label, w - pad - 48, cy + 78);
      ctx.font = '800 112px "JetBrains Mono", monospace';
      ctx.fillText(hero.value, w - pad - 48, cy + heroH - 68);

      const prog = Math.max(8, Math.min(100, hero.progress ?? 86));
      drawRoundedRect(ctx, pad + 48, cy + heroH - 38, contentW - 96, 12, 6);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fill();
      drawRoundedRect(ctx, pad + 48 + (contentW - 96) * (1 - prog / 100), cy + heroH - 38, (contentW - 96) * (prog / 100), 12, 6);
      ctx.fillStyle = palette.accentInk;
      ctx.fill();

      cy += heroH + gap;

      // Secondary Sub Cards Grid
      const rest = stats.slice(1);
      const cols = rest.length >= 2 ? 2 : 1;
      const cellW = (contentW - gap * (cols - 1)) / cols;
      const cellH = Math.min(240, Math.max(175, bodyBottom - cy - 16));
      rest.forEach((st, idx) => {
        const col = idx % cols;
        const rx = w - pad - (col + 1) * cellW - col * gap;
        drawRoundedRect(ctx, rx, cy, cellW, cellH, 26);
        ctx.fillStyle = palette.surface;
        ctx.fill();
        ctx.strokeStyle = palette.surfaceBorder;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = idx % 2 === 0 ? palette.secondary : palette.accent;
        ctx.font = '800 84px "JetBrains Mono", monospace';
        ctx.fillText(st.value, rx + cellW / 2, cy + cellH * 0.48);
        ctx.fillStyle = palette.ink;
        ctx.font = `700 28px ${fonts.displayFamily}`;
        ctx.fillText(st.label, rx + cellW / 2, cy + cellH * 0.72);

        const pVal = Math.max(12, Math.min(100, st.progress ?? 75));
        drawRoundedRect(ctx, rx + 36, cy + cellH - 32, cellW - 72, 10, 5);
        ctx.fillStyle = palette.surfaceAlt;
        ctx.fill();
        drawRoundedRect(ctx, rx + 36, cy + cellH - 32, (cellW - 72) * (pVal / 100), 10, 5);
        ctx.fillStyle = idx % 2 === 0 ? palette.secondary : palette.accent;
        ctx.fill();
      });
    } else {
      // Wide landscape row of KPI cards
      const cols = Math.max(1, stats.length);
      const cellW = (contentW - gap * (cols - 1)) / cols;
      const cellH = Math.min(310, bodyBottom - cy - 20);
      stats.forEach((st, idx) => {
        const cx = w - pad - (idx + 1) * cellW - idx * gap;
        drawRoundedRect(ctx, cx, cy, cellW, cellH, 28);
        ctx.fillStyle = idx === 0 ? palette.accent : palette.surface;
        ctx.fill();
        if (idx !== 0) {
          ctx.strokeStyle = palette.surfaceBorder;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = idx === 0 ? palette.accentInk : palette.secondary;
        ctx.font = '800 88px "JetBrains Mono", monospace';
        ctx.fillText(st.value, cx + cellW / 2, cy + cellH * 0.5);
        ctx.fillStyle = idx === 0 ? palette.accentInk : palette.ink;
        ctx.font = `700 28px ${fonts.displayFamily}`;
        ctx.fillText(st.label, cx + cellW / 2, cy + cellH * 0.74);
      });
    }
  } else if (layoutId === 'timeline_flow') {
    let cy = bodyTop;
    if (slide.show.kicker && slide.kicker.trim()) {
      cy = drawKickerPill(ctx, slide.kicker, textX, cy, alignCenter ? 'center' : 'right', palette, fonts);
    }
    ctx.textAlign = alignCenter ? 'center' : 'right';
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${Math.round(baseTitleSize * 0.85)}px ${fonts.displayFamily}`;
    const tLines = wrapCanvasText(ctx, slide.title, contentW, 2);
    tLines.forEach((line, i) => {
      ctx.fillText(line, textX, cy + 44 + i * Math.round(baseTitleSize * 1.0));
    });
    cy += 44 + tLines.length * Math.round(baseTitleSize * 1.0) + 34;

    const items = slide.bullets.filter((b) => b.trim()).slice(0, 5);
    const gap = 22;
    const itemH = Math.min(138, Math.floor((bodyBottom - cy - gap * Math.max(0, items.length - 1)) / Math.max(1, items.length)));
    const railX = w - pad - 34;

    // Connecting glowing track line
    if (items.length > 1) {
      const trackGrad = ctx.createLinearGradient(0, cy + itemH / 2, 0, cy + (items.length - 1) * (itemH + gap) + itemH / 2);
      trackGrad.addColorStop(0, palette.accent);
      trackGrad.addColorStop(1, palette.secondary);
      ctx.strokeStyle = trackGrad;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(railX, cy + itemH / 2);
      ctx.lineTo(railX, cy + (items.length - 1) * (itemH + gap) + itemH / 2);
      ctx.stroke();
    }

    items.forEach((item, idx) => {
      const iy = cy + idx * (itemH + gap);
      const cardW = contentW - 88;
      drawRoundedRect(ctx, pad, iy, cardW, itemH, 22);
      ctx.fillStyle = palette.surface;
      ctx.fill();
      ctx.strokeStyle = palette.surfaceBorder;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Numbered node circle
      ctx.beginPath();
      ctx.arc(railX, iy + itemH / 2, 28, 0, Math.PI * 2);
      ctx.fillStyle = idx === 0 ? palette.accent : palette.secondary;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = palette.bgMid;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.accentInk;
      ctx.font = '800 24px "JetBrains Mono", monospace';
      ctx.fillText(String(idx + 1).padStart(2, '0'), railX, iy + itemH / 2 + 8);

      ctx.textAlign = 'right';
      ctx.fillStyle = palette.ink;
      ctx.font = `600 29px ${fonts.bodyFamily}`;
      const lines = wrapCanvasText(ctx, item, cardW - 60, 2);
      lines.forEach((line, li) => {
        ctx.fillText(line, pad + cardW - 30, iy + itemH / 2 + (lines.length === 1 ? 10 : -8 + li * 38));
      });
    });
  } else if (layoutId === 'spotlight_speaker') {
    const cx = isWide ? pad + 210 : w / 2;
    const cy = isWide ? bodyTop + availableH * 0.44 : bodyTop + 170;
    const r = isWide ? 148 : 138;

    // Orbiting rings
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, r + 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = palette.secondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 42, -Math.PI * 0.2, Math.PI * 0.75);
    ctx.stroke();
    ctx.restore();

    // Circular portrait/monogram frame
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    if (bgImg) {
      drawCoverImage(ctx, bgImg, cx - r, cy - r, r * 2, r * 2, slide.imageOffsetX, slide.imageOffsetY, slide.imageZoom);
    } else {
      const mGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      mGrad.addColorStop(0, '#0284C7');
      mGrad.addColorStop(1, '#10B981');
      ctx.fillStyle = mGrad;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      drawAuthenticLogoImage(ctx, await loadAuthenticItsuMark('light', 220), cx - 68, cy - 68, 136, palette);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.stroke();

    const textAnchorX = isWide ? w - pad : w / 2;
    const textMaxW = isWide ? contentW - 440 : contentW - 40;
    const align: 'right' | 'center' = isWide ? 'right' : 'center';
    let ty = isWide ? bodyTop + 40 : cy + r + 76;

    if (slide.show.kicker && slide.kicker.trim()) {
      ty = drawKickerPill(ctx, slide.kicker, textAnchorX, ty, align, palette, fonts);
    }
    ctx.textAlign = align;
    ctx.fillStyle = palette.accent;
    ctx.font = `800 36px ${fonts.displayFamily}`;
    ctx.fillText(slide.speakerName, textAnchorX, ty + 34);
    ctx.fillStyle = palette.muted;
    ctx.font = `500 24px ${fonts.bodyFamily}`;
    ctx.fillText(slide.speakerRole, textAnchorX, ty + 70);

    const tSize = Math.round(baseTitleSize * 0.78);
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${tSize}px ${fonts.displayFamily}`;
    wrapCanvasText(ctx, slide.title, textMaxW, 3).forEach((line, i) => {
      ctx.fillText(line, textAnchorX, ty + 148 + i * (tSize + 14));
    });

    if (slide.show.cta && slide.ctaLabel.trim()) {
      drawCtaPill(ctx, slide.ctaLabel, textAnchorX, bodyBottom - 90, textMaxW, align, palette, fonts);
    }
  } else if (layoutId === 'official_decree') {
    const innerPad = isWide ? 64 : 46;
    const boxY = bodyTop + 14;
    const boxH = Math.max(300, bodyBottom - boxY - 12);
    drawRoundedRect(ctx, pad, boxY, contentW, boxH, 22);
    ctx.fillStyle = palette.isLight ? 'rgba(255,255,255,0.88)' : palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.surfaceBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Reference code pill
    if (slide.refCode) {
      drawRoundedRect(ctx, pad + innerPad, boxY + 32, 268, 44, 10);
      ctx.fillStyle = palette.surfaceAlt;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.ink;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.save();
      ctx.direction = 'ltr';
      ctx.fillText(slide.refCode, pad + innerPad + 134, boxY + 60);
      ctx.restore();
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = palette.secondary;
    ctx.font = `800 26px ${fonts.displayFamily}`;
    ctx.fillText(slide.kicker || 'بيان رسمي', w - pad - innerPad, boxY + 62);

    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${Math.round(baseTitleSize * 0.8)}px ${fonts.displayFamily}`;
    const stLines = wrapCanvasText(ctx, slide.title, contentW - innerPad * 2, 2);
    stLines.forEach((line, i) => {
      ctx.fillText(line, w - pad - innerPad, boxY + 146 + i * Math.round(baseTitleSize * 0.94));
    });

    const ruleY = boxY + 174 + stLines.length * Math.round(baseTitleSize * 0.88);
    ctx.fillStyle = palette.secondary;
    ctx.fillRect(w - pad - innerPad - 120, ruleY, 120, 5);

    ctx.fillStyle = palette.muted;
    ctx.font = `500 30px ${fonts.bodyFamily}`;
    const bodyText = slide.body.trim() || slide.subtitle.trim();
    wrapCanvasText(ctx, bodyText, contentW - innerPad * 2, 7).forEach((line, i) => {
      ctx.fillText(line, w - pad - innerPad, ruleY + 60 + i * 50);
    });

    // Bottom executive signature bar
    ctx.textAlign = 'left';
    ctx.fillStyle = palette.ink;
    ctx.font = `800 24px ${fonts.displayFamily}`;
    ctx.fillText(`المكتب التنفيذي — ${brand.unionCode}`, pad + innerPad, boxY + boxH - 42);
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.muted;
    ctx.font = `500 20px ${fonts.bodyFamily}`;
    const issueDate = slide.dateLabel || new Date().toISOString().slice(0, 10);
    ctx.fillText(`صدر في: \u2066${issueDate}\u2069`, w - pad - innerPad, boxY + boxH - 42);
  } else if (layoutId === 'quote_impact') {
    const midY = bodyTop + availableH * 0.44;
    // Giant decorative Arabic quotation mark
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.24;
    ctx.font = `800 220px ${fonts.displayFamily}`;
    ctx.fillText('«', w - pad - 100, bodyTop + 140);
    ctx.fillText('»', pad + 100, bodyBottom - 40);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = palette.ink;
    const qSize = Math.round(baseTitleSize * 0.86);
    ctx.font = `800 ${qSize}px ${fonts.displayFamily}`;
    const qLines = wrapCanvasText(ctx, slide.title, contentW - 80, 4);
    const startY = midY - ((qLines.length - 1) * (qSize + 20)) / 2;
    qLines.forEach((line, i) => {
      ctx.fillText(line, w / 2, startY + i * (qSize + 20));
    });

    ctx.fillStyle = palette.accent;
    ctx.fillRect(w / 2 - 58, startY + qLines.length * (qSize + 18) + 12, 116, 6);

    ctx.fillStyle = palette.muted;
    ctx.font = `700 26px ${fonts.bodyFamily}`;
    ctx.fillText(slide.speakerName || brand.unionName, w / 2, startY + qLines.length * (qSize + 18) + 64);
    if (slide.speakerRole) {
      ctx.font = `500 21px ${fonts.bodyFamily}`;
      ctx.fillText(slide.speakerRole, w / 2, startY + qLines.length * (qSize + 18) + 98);
    }
  } else if (layoutId === 'poster_frame') {
    const centerY = bodyTop + (isWide ? 40 : 60);
    let cy = centerY;
    if (slide.show.kicker && slide.kicker.trim()) {
      cy = drawKickerPill(ctx, slide.kicker, w / 2, cy, 'center', palette, fonts);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${Math.round(baseTitleSize * 0.94)}px ${fonts.displayFamily}`;
    const tLines = wrapCanvasText(ctx, slide.title, contentW - 40, 3);
    tLines.forEach((line, i) => {
      ctx.fillText(line, w / 2, cy + 54 + i * Math.round(baseTitleSize * 1.1));
    });
    cy += 54 + tLines.length * Math.round(baseTitleSize * 1.1) + 18;

    if (slide.subtitle.trim()) {
      ctx.fillStyle = palette.muted;
      ctx.font = `500 29px ${fonts.bodyFamily}`;
      wrapCanvasText(ctx, slide.subtitle, contentW - 80, 2).forEach((line, i) => {
        ctx.fillText(line, w / 2, cy + i * 44);
      });
      cy += 98;
    }

    if (qrImg) {
      const qrSize = isWide ? 186 : 230;
      drawQrBadge(ctx, qrImg, w / 2 - qrSize / 2, Math.min(bodyBottom - qrSize - 110, cy + 16), qrSize, 'امسح عبر كاميرا الهاتف', fonts);
    }
    if (slide.show.cta && slide.ctaLabel.trim()) {
      drawCtaPill(ctx, slide.ctaLabel, w / 2, bodyBottom - 86, contentW - 100, 'center', palette, fonts);
    }
  } else if (layoutId === 'minimal_swiss') {
    // Bold vertical accent bar on the right edge
    const barW = 24;
    ctx.fillStyle = palette.accent;
    ctx.fillRect(w - pad - barW, bodyTop + 10, barW, availableH - 40);

    const sx = w - pad - barW - 42;
    const sw = contentW - barW - 64;
    let cy = bodyTop + 26;
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.accent;
    ctx.font = '800 24px "JetBrains Mono", monospace';
    ctx.fillText(`${brand.unionCode} // ${String(slideIndex + 1).padStart(2, '0')}`, sx, cy + 20);
    cy += 54;

    if (slide.show.kicker && slide.kicker.trim()) {
      ctx.fillStyle = palette.secondary;
      ctx.font = `800 28px ${fonts.displayFamily}`;
      ctx.fillText(slide.kicker, sx, cy + 20);
      cy += 56;
    }

    const tSize = Math.round(baseTitleSize * 1.08);
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${tSize}px ${fonts.displayFamily}`;
    const tLines = wrapCanvasText(ctx, slide.title, sw, 3);
    tLines.forEach((line, i) => {
      ctx.fillText(line, sx, cy + 66 + i * (tSize + 14));
    });
    cy += 66 + tLines.length * (tSize + 14) + 28;

    ctx.fillStyle = palette.surfaceBorder;
    ctx.fillRect(pad, cy - 12, sw, 3);

    if (slide.subtitle.trim()) {
      ctx.fillStyle = palette.muted;
      ctx.font = `500 31px ${fonts.bodyFamily}`;
      wrapCanvasText(ctx, slide.subtitle, sw - (qrImg ? 200 : 0), 3).forEach((line, i) => {
        ctx.fillText(line, sx, cy + 40 + i * 46);
      });
    }
    if (qrImg) {
      drawQrBadge(ctx, qrImg, pad, bodyBottom - 208, 178, 'تفاصيل أكثر', fonts);
    }
    if (slide.show.cta && slide.ctaLabel.trim()) {
      drawCtaPill(ctx, slide.ctaLabel, sx, bodyBottom - 92, sw - (qrImg ? 210 : 0), 'right', palette, fonts);
    }
  } else {
    // Default: editorial_hero — dramatic magazine cover composition
    // Decorative diagonal accent slab behind bottom corner
    ctx.save();
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = palette.isLight ? 0.12 : 0.18;
    ctx.beginPath();
    ctx.moveTo(0, h - 220);
    ctx.lineTo(w * 0.65, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    let cy = bodyTop + (isWide ? 24 : 74);
    if (slide.show.kicker && slide.kicker.trim()) {
      cy = drawKickerPill(ctx, slide.kicker, textX, cy, alignCenter ? 'center' : 'right', palette, fonts);
      cy += 18;
    }

    const tSize = Math.round(baseTitleSize * 1.04);
    ctx.textAlign = alignCenter ? 'center' : 'right';
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${tSize}px ${fonts.displayFamily}`;
    const tLines = wrapCanvasText(ctx, slide.title, contentW - (qrImg && isWide ? 250 : 0), 3);
    tLines.forEach((line, i) => {
      ctx.fillText(line, textX, cy + 56 + i * (tSize + 18));
    });
    cy += 56 + tLines.length * (tSize + 18) + 22;

    const subText = (slide.subtitle || slide.body).trim();
    if (subText) {
      ctx.fillStyle = palette.muted;
      ctx.font = `500 ${isWide ? 30 : 32}px ${fonts.bodyFamily}`;
      wrapCanvasText(ctx, subText, contentW - (qrImg && isWide ? 250 : 0), 3).forEach((line, i) => {
        ctx.fillText(line, textX, cy + i * 48);
      });
    }

    if (slide.show.cta && slide.ctaLabel.trim()) {
      drawCtaPill(
        ctx,
        slide.ctaLabel,
        textX,
        bodyBottom - 104,
        contentW - (qrImg ? 230 : 0),
        alignCenter ? 'center' : 'right',
        palette,
        fonts
      );
    }

    if (qrImg) {
      drawQrBadge(ctx, qrImg, pad, bodyBottom - 236, 194, 'امسح للتسجيل', fonts);
    }
  }

  // ==================== 7. FOOTER ====================
  drawFooterBar(ctx, w, h, pad, safeBottom, slide, brand, palette, fonts);

  // ==================== 8. SAFE-ZONE GUIDES (PREVIEW ONLY) ====================
  if (showGuides && meta.hasSafeZone) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.88)';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 12]);
    if (formatId === 'video_cover') {
      const sq = w;
      const topY = (h - sq) / 2;
      ctx.strokeRect(12, topY, sq - 24, sq);
    } else {
      ctx.strokeRect(48, safeTop - 14, w - 96, h - safeTop - safeBottom + 28);
    }
    ctx.restore();
  }
}
