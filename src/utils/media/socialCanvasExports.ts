/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: تصدير الشرائح كصور PNG أو حزم منصات أو فيديو متحرك.
 * أبرز الصادرات: exportCanvasSlideAsPng، exportAllCarouselSlidesAsPng، exportCampaignPlatformKit، extractFrameFromVideoFile، exportCampaignAnimatedVideo
 */
import {
  CAMPAIGN_KIT_FORMATS,
  getCampaignFormatMeta,
  getCampaignStylePalette,
  type CampaignFormatId,
  type CampaignSlide,
  type OfficialBrandMeta,
  type SocialCampaign,
} from "./socialCampaign";
import {
  renderCampaignSlideToCanvas,
  type RenderSlideOptions,
} from "./socialCanvasCore";
import { drawRoundedRect } from "./socialCanvasPrimitives";

export async function exportCanvasSlideAsPng(
  campaign: SocialCampaign,
  slideIndex: number,
  filePrefix = 'ITSU-Post',
  brand?: Partial<OfficialBrandMeta>,
  overrideFormatId?: CampaignFormatId
): Promise<boolean> {
  const slide = campaign.slides[slideIndex];
  if (!slide) return false;
  const formatId = overrideFormatId ?? campaign.formatId;
  const offscreen = document.createElement('canvas');
  await renderCampaignSlideToCanvas(offscreen, {
    slide,
    slideIndex,
    totalSlides: campaign.slides.length,
    campaign,
    formatId,
    showGuides: false,
    brand,
  });

  const dataUrl = offscreen.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${filePrefix}-${formatId}-${String(slideIndex + 1).padStart(2, '0')}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}

export async function exportAllCarouselSlidesAsPng(
  campaign: SocialCampaign,
  onProgress?: (current: number, total: number) => void,
  brand?: Partial<OfficialBrandMeta>
): Promise<number> {
  let count = 0;
  for (let i = 0; i < campaign.slides.length; i++) {
    onProgress?.(i + 1, campaign.slides.length);
    const ok = await exportCanvasSlideAsPng(campaign, i, 'ITSU-Carousel', brand);
    if (ok) count++;
    await new Promise((r) => window.setTimeout(r, 220));
  }
  return count;
}

export async function exportCampaignPlatformKit(
  campaign: SocialCampaign,
  slideIndex: number,
  brand?: Partial<OfficialBrandMeta>,
  onProgress?: (current: number, total: number, formatLabel: string) => void
): Promise<number> {
  let count = 0;
  for (let i = 0; i < CAMPAIGN_KIT_FORMATS.length; i++) {
    const fmtId = CAMPAIGN_KIT_FORMATS[i];
    const fmt = getCampaignFormatMeta(fmtId);
    onProgress?.(i + 1, CAMPAIGN_KIT_FORMATS.length, fmt.shortLabel);
    const ok = await exportCanvasSlideAsPng(campaign, slideIndex, 'ITSU-Kit', brand, fmtId);
    if (ok) count++;
    await new Promise((r) => window.setTimeout(r, 240));
  }
  return count;
}

export function extractFrameFromVideoFile(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
    };

    video.onloadedmetadata = () => {
      const targetTime = Math.min(1, Math.max(0, video.duration * 0.2));
      video.currentTime = targetTime;
    };

    video.onseeked = () => {
      try {
        const w = Math.min(1280, video.videoWidth || 1080);
        const h = Math.round((w * (video.videoHeight || 1920)) / Math.max(1, video.videoWidth || 1080));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup();
          resolve(null);
          return;
        }
        ctx.drawImage(video, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        cleanup();
        resolve(dataUrl);
      } catch {
        cleanup();
        resolve(null);
      }
    };

    video.onerror = () => {
      cleanup();
      resolve(null);
    };
  });
}

export async function exportCampaignAnimatedVideo(
  campaign: SocialCampaign,
  onProgress?: (label: string) => void,
  brand?: Partial<OfficialBrandMeta>
): Promise<{ ok: boolean; message: string }> {
  if (typeof MediaRecorder === 'undefined') {
    return {
      ok: false,
      message: 'متصفحك الحالي لا يدعم تصدير الفيديو المباشر؛ استخدم تصدير الصور أو طبقة PNG الشفافة.',
    };
  }

  const formatId: CampaignFormatId =
    campaign.formatId === 'slides_16_9' || campaign.formatId === 'x_post_16_9'
      ? 'slides_16_9'
      : 'story_9_16';
  const meta = getCampaignFormatMeta(formatId);
  const w = Math.round(meta.width * 0.66);
  const h = Math.round(meta.height * 0.66);

  const stageCanvas = document.createElement('canvas');
  stageCanvas.width = w;
  stageCanvas.height = h;
  const stageCtx = stageCanvas.getContext('2d');
  if (!stageCtx) {
    return { ok: false, message: 'تعذّر تهيئة محرك رسم الفيديو.' };
  }

  const slideCanvases: HTMLCanvasElement[] = [];
  for (let i = 0; i < campaign.slides.length; i++) {
    onProgress?.(`تجهيز الشريحة ${i + 1} من ${campaign.slides.length}...`);
    const c = document.createElement('canvas');
    await renderCampaignSlideToCanvas(c, {
      slide: campaign.slides[i],
      slideIndex: i,
      totalSlides: campaign.slides.length,
      campaign,
      formatId,
      showGuides: false,
      brand,
    });
    slideCanvases.push(c);
  }

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  const supportedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
  if (!supportedMime) {
    return {
      ok: false,
      message: 'صيغة الفيديو غير مدعومة في هذا المتصفح؛ جرّب متصفح Chrome أو Edge.',
    };
  }

  const palette = getCampaignStylePalette(campaign.styleId, campaign.accentOverride);
  const stream = stageCanvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType: supportedMime,
    videoBitsPerSecond: 4_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: supportedMime }));
  });

  recorder.start();
  onProgress?.('جارٍ تسجيل مقطع الفيديو المتحرك...');

  const slideHoldMs = 2800;
  const transitionMs = 450;
  const frameMs = 33;

  for (let i = 0; i < slideCanvases.length; i++) {
    const current = slideCanvases[i];
    const next = i < slideCanvases.length - 1 ? slideCanvases[i + 1] : null;
    const holdFrames = Math.round(slideHoldMs / frameMs);

    for (let f = 0; f < holdFrames; f++) {
      const progress = f / holdFrames;
      // Smooth ease-out kinetic zoom
      const ease = 1 - Math.pow(1 - progress, 2);
      const zoom = 1 + ease * 0.04;
      const dw = w * zoom;
      const dh = h * zoom;
      stageCtx.clearRect(0, 0, w, h);
      stageCtx.drawImage(current, (w - dw) / 2, (h - dh) / 2, dw, dh);

      // Animated story progress bar along top edge
      const barPad = 18;
      const segGap = 8;
      const totalBarW = w - barPad * 2;
      const segW = (totalBarW - segGap * (slideCanvases.length - 1)) / slideCanvases.length;
      for (let s = 0; s < slideCanvases.length; s++) {
        const bx = w - barPad - (s + 1) * segW - s * segGap;
        stageCtx.fillStyle = 'rgba(255,255,255,0.28)';
        drawRoundedRect(stageCtx, bx, 14, segW, 5, 3);
        stageCtx.fill();
        if (s < i) {
          stageCtx.fillStyle = palette.accent;
          drawRoundedRect(stageCtx, bx, 14, segW, 5, 3);
          stageCtx.fill();
        } else if (s === i) {
          stageCtx.fillStyle = palette.accent;
          drawRoundedRect(stageCtx, bx + segW * (1 - progress), 14, segW * progress, 5, 3);
          stageCtx.fill();
        }
      }

      await new Promise((r) => window.setTimeout(r, frameMs));
    }

    if (next) {
      const tFrames = Math.round(transitionMs / frameMs);
      for (let f = 0; f < tFrames; f++) {
        const alpha = f / tFrames;
        stageCtx.clearRect(0, 0, w, h);
        stageCtx.globalAlpha = 1;
        stageCtx.drawImage(current, 0, 0, w, h);
        stageCtx.globalAlpha = alpha;
        stageCtx.drawImage(next, 0, 0, w, h);
        stageCtx.globalAlpha = 1;
        await new Promise((r) => window.setTimeout(r, frameMs));
      }
    }
  }

  recorder.stop();
  const blob = await donePromise;
  const ext = supportedMime.includes('mp4') ? 'mp4' : 'webm';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ITSU-Reels-${Date.now().toString(36)}.${ext}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  return {
    ok: true,
    message: `تم تصدير مقطع الفيديو بنجاح (${ext.toUpperCase()}) مع شريط التقدم والانتقالات.`,
  };
}
