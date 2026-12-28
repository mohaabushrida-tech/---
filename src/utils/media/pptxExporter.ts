/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * أبرز الصادرات: exportCampaignAsPptx
 */
import PptxGenJS from 'pptxgenjs';
import { buildAuthenticItsuMarkSvgString } from './printSystem';
import {
  DEFAULT_OFFICIAL_BRAND,
  getCampaignStylePalette,
  resolveSlideLayout,
  type OfficialBrandMeta,
  type SocialCampaign,
} from './socialCampaign';

function stripHash(hex: string, fallback = '0F172A'): string {
  const clean = (hex || '').replace('#', '').trim();
  return /^[0-9a-fA-F]{6}$/.test(clean) ? clean.toUpperCase() : fallback;
}

async function svgToPngDataUrl(svg: string, sizePx: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = sizePx;
      canvas.height = sizePx;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('No 2D context'));
        return;
      }
      ctx.drawImage(img, 0, 0, sizePx, sizePx);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load SVG mark'));
    };
    img.src = url;
  });
}

async function imageUrlToDataUrl(src: string): Promise<string | null> {
  if (!src) return null;
  if (src.startsWith('data:image/')) return src;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 800;
        canvas.height = img.naturalHeight || 600;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function exportCampaignAsPptx(
  campaign: SocialCampaign,
  brandOverrides?: Partial<OfficialBrandMeta>,
  onProgress?: (msg: string) => void
): Promise<{ ok: boolean; message: string; fileName?: string }> {
  try {
    const brand: OfficialBrandMeta = {
      ...DEFAULT_OFFICIAL_BRAND,
      ...(brandOverrides ?? {}),
    };
    const palette = getCampaignStylePalette(campaign.styleId, campaign.accentOverride);
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 inches
    pptx.rtlMode = true;
    pptx.author = brand.unionName;
    pptx.company = `${brand.institutionLabel} — ${brand.universityLabel}`;
    pptx.subject = campaign.name || 'عرض تقديمي رسمي';
    pptx.title = campaign.name || brand.unionName;

    onProgress?.('تجهيز شعار الاتحاد والهوية...');
    const logoTheme = palette.isLight ? 'color' : 'light';
    const logoData = await svgToPngDataUrl(buildAuthenticItsuMarkSvgString(logoTheme, 256), 256);

    const bgHex = stripHash(palette.bgMid, palette.isLight ? 'F8FAFC' : '0B1628');
    const inkHex = stripHash(palette.ink, palette.isLight ? '0F172A' : 'F8FAFC');
    const mutedHex = stripHash(palette.muted, palette.isLight ? '475569' : '94A3B8');
    const accentHex = stripHash(palette.accent, '0284C7');
    const secondaryHex = stripHash(palette.secondary, '10B981');
    const surfaceHex = palette.isLight ? 'FFFFFF' : stripHash(palette.bgStart, '0F1D32');
    const borderHex = palette.isLight ? 'CBD5E1' : '1E3A5F';
    const accentInkHex = stripHash(palette.accentInk, 'FFFFFF');

    const fontFace = 'Cairo';
    const monoFace = 'Consolas';

    for (let i = 0; i < campaign.slides.length; i++) {
      const s = campaign.slides[i];
      const layout = resolveSlideLayout(s);
      onProgress?.(`إنشاء الشريحة ${i + 1} من ${campaign.slides.length}...`);

      const slide = pptx.addSlide();
      slide.background = { color: bgHex };

      // Top signature tricolor brand ribbon (Emerald -> Sky -> Navy/Accent)
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 4.44, h: 0.11, fill: { color: secondaryHex }, line: { type: 'none' } });
      slide.addShape(pptx.ShapeType.rect, { x: 4.44, y: 0, w: 4.45, h: 0.11, fill: { color: accentHex }, line: { type: 'none' } });
      slide.addShape(pptx.ShapeType.rect, { x: 8.89, y: 0, w: 4.45, h: 0.11, fill: { color: palette.isLight ? '0F172A' : '38BDF8' }, line: { type: 'none' } });

      // Header lockup (top-right RTL)
      slide.addImage({ data: logoData, x: 11.95, y: 0.34, w: 0.72, h: 0.72 });
      slide.addText(brand.unionName, {
        x: 6.1,
        y: 0.36,
        w: 5.7,
        h: 0.38,
        fontFace,
        fontSize: 16,
        bold: true,
        color: inkHex,
        align: 'right',
        rtlMode: true,
      });
      slide.addText(`${brand.institutionLabel} · ${brand.universityLabel} · ${brand.unionCode}`, {
        x: 6.1,
        y: 0.72,
        w: 5.7,
        h: 0.28,
        fontFace,
        fontSize: 10,
        color: mutedHex,
        align: 'right',
        rtlMode: true,
      });

      // Slide counter pill (top-left)
      if (s.show.slideNumber) {
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: 0.45,
          w: 1.25,
          h: 0.44,
          rectRadius: 0.22,
          fill: { color: surfaceHex },
          line: { color: borderHex, pt: 1 },
        });
        slide.addText(`${String(i + 1).padStart(2, '0')} / ${String(campaign.slides.length).padStart(2, '0')}`, {
          x: 0.65,
          y: 0.45,
          w: 1.25,
          h: 0.44,
          fontFace: monoFace,
          fontSize: 11,
          bold: true,
          color: accentHex,
          align: 'center',
          valign: 'middle',
        });
      }

      // Optional embedded slide photo (right side or left half when available)
      const slideImgData = s.imageUrl ? await imageUrlToDataUrl(s.imageUrl) : null;

      // Layout-specific slide composition
      if (layout === 'bento_metrics' && s.stats.length > 0) {
        if (s.show.kicker && s.kicker) {
          slide.addText(s.kicker, { x: 0.65, y: 1.28, w: 12.0, h: 0.34, fontFace, fontSize: 13, bold: true, color: accentHex, align: 'right', rtlMode: true });
        }
        slide.addText(s.title, { x: 0.65, y: 1.62, w: 12.0, h: 0.85, fontFace, fontSize: 30, bold: true, color: inkHex, align: 'right', rtlMode: true });

        const stats = s.stats.slice(0, 4);
        const cols = stats.length <= 2 ? stats.length : stats.length === 3 ? 3 : 2;
        const rows = Math.ceil(stats.length / cols);
        const gapX = 0.3;
        const gapY = 0.28;
        const gridW = 12.0;
        const startY = 2.7;
        const cardW = (gridW - gapX * (cols - 1)) / cols;
        const cardH = rows === 1 ? 2.8 : 1.78;

        stats.forEach((st, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const cx = 0.65 + (cols - 1 - col) * (cardW + gapX); // RTL order
          const cy = startY + row * (cardH + gapY);
          const isLead = idx === 0;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: cx,
            y: cy,
            w: cardW,
            h: cardH,
            rectRadius: 0.14,
            fill: { color: isLead ? accentHex : surfaceHex },
            line: { color: isLead ? accentHex : borderHex, pt: 1.2 },
          });
          slide.addText(st.value || '0', {
            x: cx + 0.25,
            y: cy + (rows === 1 ? 0.55 : 0.25),
            w: cardW - 0.5,
            h: 0.8,
            fontFace: monoFace,
            fontSize: rows === 1 ? 44 : 34,
            bold: true,
            color: isLead ? accentInkHex : accentHex,
            align: 'center',
          });
          slide.addText(st.label || '', {
            x: cx + 0.25,
            y: cy + (rows === 1 ? 1.55 : 1.05),
            w: cardW - 0.5,
            h: 0.55,
            fontFace,
            fontSize: 14,
            bold: true,
            color: isLead ? accentInkHex : inkHex,
            align: 'center',
            rtlMode: true,
          });
        });
      } else if (layout === 'timeline_flow' && s.bullets.length > 0) {
        if (s.show.kicker && s.kicker) {
          slide.addText(s.kicker, { x: 0.65, y: 1.28, w: 12.0, h: 0.34, fontFace, fontSize: 13, bold: true, color: accentHex, align: 'right', rtlMode: true });
        }
        slide.addText(s.title, { x: 0.65, y: 1.62, w: 12.0, h: 0.82, fontFace, fontSize: 30, bold: true, color: inkHex, align: 'right', rtlMode: true });

        const items = s.bullets.filter((b) => b.trim()).slice(0, 5);
        const startY = 2.68;
        const rowStep = Math.min(0.84, 3.6 / Math.max(1, items.length));
        items.forEach((txt, idx) => {
          const ry = startY + idx * rowStep;
          slide.addShape(pptx.ShapeType.ellipse, {
            x: 12.05,
            y: ry + 0.08,
            w: 0.52,
            h: 0.52,
            fill: { color: idx % 2 === 0 ? accentHex : secondaryHex },
            line: { type: 'none' },
          });
          slide.addText(String(idx + 1).padStart(2, '0'), {
            x: 12.05,
            y: ry + 0.08,
            w: 0.52,
            h: 0.52,
            fontFace: monoFace,
            fontSize: 12,
            bold: true,
            color: accentInkHex,
            align: 'center',
            valign: 'middle',
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 0.65,
            y: ry,
            w: 11.18,
            h: 0.68,
            rectRadius: 0.1,
            fill: { color: surfaceHex },
            line: { color: borderHex, pt: 0.8 },
          });
          slide.addText(txt, {
            x: 0.9,
            y: ry + 0.04,
            w: 10.68,
            h: 0.6,
            fontFace,
            fontSize: 16,
            bold: true,
            color: inkHex,
            align: 'right',
            valign: 'middle',
            rtlMode: true,
          });
        });
      } else if (layout === 'ticket_event') {
        // Ticket card
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: 1.55,
          w: 12.0,
          h: 4.8,
          rectRadius: 0.22,
          fill: { color: surfaceHex },
          line: { color: accentHex, pt: 2 },
        });
        // Gradient-style solid date stub (left)
        slide.addShape(pptx.ShapeType.rect, {
          x: 0.65,
          y: 1.55,
          w: 3.45,
          h: 4.8,
          fill: { color: accentHex },
          line: { type: 'none' },
        });
        slide.addText(s.dateBig || '28', {
          x: 0.7,
          y: 2.55,
          w: 3.35,
          h: 1.4,
          fontFace: monoFace,
          fontSize: 72,
          bold: true,
          color: accentInkHex,
          align: 'center',
        });
        slide.addText(s.dateMonth || s.dateLabel || '', {
          x: 0.7,
          y: 4.0,
          w: 3.35,
          h: 0.6,
          fontFace,
          fontSize: 22,
          bold: true,
          color: accentInkHex,
          align: 'center',
          rtlMode: true,
        });
        if (s.show.kicker && s.kicker) {
          slide.addText(s.kicker, { x: 4.55, y: 2.0, w: 7.6, h: 0.4, fontFace, fontSize: 14, bold: true, color: accentHex, align: 'right', rtlMode: true });
        }
        slide.addText(s.title, { x: 4.55, y: 2.5, w: 7.6, h: 1.55, fontFace, fontSize: 32, bold: true, color: inkHex, align: 'right', rtlMode: true });
        if (s.subtitle) {
          slide.addText(s.subtitle, { x: 4.55, y: 4.15, w: 7.6, h: 1.1, fontFace, fontSize: 16, color: mutedHex, align: 'right', rtlMode: true });
        }
        if (s.show.cta && s.ctaLabel) {
          slide.addShape(pptx.ShapeType.roundRect, { x: 9.45, y: 5.4, w: 2.7, h: 0.58, rectRadius: 0.28, fill: { color: secondaryHex }, line: { type: 'none' } });
          slide.addText(s.ctaLabel, { x: 9.45, y: 5.4, w: 2.7, h: 0.58, fontFace, fontSize: 14, bold: true, color: '0F172A', align: 'center', valign: 'middle', rtlMode: true });
        }
      } else if (layout === 'official_decree') {
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: 1.4,
          w: 12.0,
          h: 5.05,
          rectRadius: 0.16,
          fill: { color: surfaceHex },
          line: { color: borderHex, pt: 1.6 },
        });
        if (s.refCode) {
          slide.addShape(pptx.ShapeType.roundRect, { x: 1.1, y: 1.75, w: 2.5, h: 0.44, rectRadius: 0.08, fill: { color: bgHex }, line: { color: borderHex, pt: 1 } });
          slide.addText(s.refCode, { x: 1.1, y: 1.75, w: 2.5, h: 0.44, fontFace: monoFace, fontSize: 11, bold: true, color: inkHex, align: 'center', valign: 'middle' });
        }
        slide.addText(s.kicker || 'بيان رسمي', { x: 4.0, y: 1.75, w: 8.2, h: 0.42, fontFace, fontSize: 16, bold: true, color: secondaryHex, align: 'right', rtlMode: true });
        slide.addText(s.title, { x: 1.1, y: 2.4, w: 11.1, h: 1.0, fontFace, fontSize: 28, bold: true, color: inkHex, align: 'right', rtlMode: true });
        slide.addShape(pptx.ShapeType.rect, { x: 10.6, y: 3.45, w: 1.6, h: 0.07, fill: { color: secondaryHex }, line: { type: 'none' } });
        slide.addText(s.body || s.subtitle || '', { x: 1.1, y: 3.72, w: 11.1, h: 1.9, fontFace, fontSize: 16, color: mutedHex, align: 'right', valign: 'top', rtlMode: true });
        slide.addText(`المكتب التنفيذي — ${brand.unionCode}`, { x: 1.1, y: 5.82, w: 5.0, h: 0.4, fontFace, fontSize: 13, bold: true, color: inkHex, align: 'left' });
        slide.addText(`صدر في: ${s.dateLabel || new Date().toISOString().slice(0, 10)}`, { x: 6.5, y: 5.82, w: 5.7, h: 0.4, fontFace, fontSize: 12, color: mutedHex, align: 'right', rtlMode: true });
      } else if (layout === 'quote_impact') {
        slide.addText('«', { x: 10.8, y: 1.5, w: 1.5, h: 1.5, fontFace, fontSize: 96, bold: true, color: accentHex, align: 'center' });
        slide.addText('»', { x: 1.0, y: 4.3, w: 1.5, h: 1.5, fontFace, fontSize: 96, bold: true, color: accentHex, align: 'center' });
        slide.addText(s.title, { x: 1.6, y: 2.3, w: 10.1, h: 2.4, fontFace, fontSize: 32, bold: true, color: inkHex, align: 'center', valign: 'middle', rtlMode: true });
        slide.addShape(pptx.ShapeType.rect, { x: 5.65, y: 4.95, w: 2.0, h: 0.08, fill: { color: secondaryHex }, line: { type: 'none' } });
        slide.addText(s.speakerName || brand.unionName, { x: 2.0, y: 5.2, w: 9.3, h: 0.45, fontFace, fontSize: 16, bold: true, color: accentHex, align: 'center', rtlMode: true });
        if (s.speakerRole) {
          slide.addText(s.speakerRole, { x: 2.0, y: 5.65, w: 9.3, h: 0.35, fontFace, fontSize: 13, color: mutedHex, align: 'center', rtlMode: true });
        }
      } else {
        // Default editorial hero / split / speaker / swiss
        const hasImg = Boolean(slideImgData);
        const textW = hasImg ? 6.8 : 12.0;
        const textX = hasImg ? 5.85 : 0.65;
        if (hasImg && slideImgData) {
          slide.addImage({
            data: slideImgData,
            x: 0.65,
            y: 1.5,
            w: 4.7,
            h: 4.65,
            sizing: { type: 'cover', w: 4.7, h: 4.65 },
            rounding: true,
          });
        }
        if (s.show.kicker && s.kicker) {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: textX + textW - 2.6,
            y: 1.75,
            w: 2.6,
            h: 0.42,
            rectRadius: 0.21,
            fill: { color: accentHex },
            line: { type: 'none' },
          });
          slide.addText(s.kicker, {
            x: textX + textW - 2.6,
            y: 1.75,
            w: 2.6,
            h: 0.42,
            fontFace,
            fontSize: 12,
            bold: true,
            color: accentInkHex,
            align: 'center',
            valign: 'middle',
            rtlMode: true,
          });
        }
        slide.addText(s.title, {
          x: textX,
          y: 2.38,
          w: textW,
          h: 1.75,
          fontFace,
          fontSize: Math.round(34 * s.titleScale),
          bold: true,
          color: inkHex,
          align: s.textAlign === 'center' ? 'center' : 'right',
          rtlMode: true,
        });
        if (s.subtitle) {
          slide.addText(s.subtitle, {
            x: textX,
            y: 4.2,
            w: textW,
            h: 0.95,
            fontFace,
            fontSize: 17,
            color: mutedHex,
            align: s.textAlign === 'center' ? 'center' : 'right',
            rtlMode: true,
          });
        }
        if (s.body) {
          slide.addText(s.body, {
            x: textX,
            y: 5.0,
            w: textW,
            h: 0.85,
            fontFace,
            fontSize: 14,
            color: mutedHex,
            align: s.textAlign === 'center' ? 'center' : 'right',
            rtlMode: true,
          });
        }
        if (s.show.cta && s.ctaLabel) {
          const ctaX = s.textAlign === 'center' ? textX + (textW - 2.8) / 2 : textX + textW - 2.8;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: ctaX,
            y: 5.75,
            w: 2.8,
            h: 0.56,
            rectRadius: 0.28,
            fill: { color: secondaryHex },
            line: { type: 'none' },
          });
          slide.addText(s.ctaLabel, {
            x: ctaX,
            y: 5.75,
            w: 2.8,
            h: 0.56,
            fontFace,
            fontSize: 14,
            bold: true,
            color: '0F172A',
            align: 'center',
            valign: 'middle',
            rtlMode: true,
          });
        }
      }

      // Footer bar
      if (s.show.footer) {
        slide.addShape(pptx.ShapeType.line, { x: 0.65, y: 6.72, w: 12.0, h: 0, line: { color: borderHex, pt: 1 } });
        slide.addText(`${brand.unionCode} · ${brand.officialDomain}`, {
          x: 0.65,
          y: 6.84,
          w: 4.5,
          h: 0.35,
          fontFace: monoFace,
          fontSize: 10,
          bold: true,
          color: accentHex,
          align: 'left',
        });
        const meta = [s.show.date ? s.dateLabel : '', s.show.location ? s.locationLabel : ''].filter(Boolean).join(' · ');
        if (meta) {
          slide.addText(meta, {
            x: 5.4,
            y: 6.84,
            w: 7.25,
            h: 0.35,
            fontFace,
            fontSize: 10,
            color: mutedHex,
            align: 'right',
            rtlMode: true,
          });
        }
      }

      // Attach real Speaker Notes so presenters see them in PowerPoint Presenter View
      if (s.speakerNotes?.trim()) {
        slide.addNotes(s.speakerNotes.trim());
      } else if (s.body?.trim()) {
        slide.addNotes(s.body.trim());
      }
    }

    const safeName = (campaign.name || 'ITSU-Presentation').replace(/[^\u0600-\u06FFa-zA-Z0-9-_]+/g, '-').slice(0, 42);
    const fileName = `${safeName}.pptx`;
    onProgress?.('جارٍ حفظ ملف PowerPoint...');
    await pptx.writeFile({ fileName });
    return {
      ok: true,
      fileName,
      message: `تم تصدير عرض PowerPoint القابل للتعديل (${campaign.slides.length} شريحة) بنجاح.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `تعذّر تصدير ملف PowerPoint: ${err instanceof Error ? err.message : 'خطأ غير متوقع'}`,
    };
  }
}
