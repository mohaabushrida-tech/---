/**
 * المنطق المساعد · محركات الحركة والفيديو والصوت
 * أبرز الصادرات: preloadAuthenticMotionLogo، pickBestVideoMime، exportCapCutIntroVideo، exportCapCutOutroVideo، exportCapCutLowerThirdVideo
 */
import QRCode from 'qrcode';
import { OFFICIAL_PORTAL_URL } from '../media/cardVerification';
import { buildAuthenticItsuMarkSvgString } from '../media/printSystem';
import {
  DEFAULT_OFFICIAL_BRAND,
  getCampaignStylePalette,
  type OfficialBrandMeta,
  type SocialCampaign,
} from '../media/socialCampaign';

let cachedLogoLight: HTMLImageElement | null = null;
let cachedLogoPromise: Promise<HTMLImageElement | null> | null = null;

export async function preloadAuthenticMotionLogo(): Promise<HTMLImageElement | null> {
  if (cachedLogoLight) return cachedLogoLight;
  if (cachedLogoPromise) return cachedLogoPromise;
  cachedLogoPromise = loadImageFromSvg(buildAuthenticItsuMarkSvgString('light', 360))
    .then((img) => {
      cachedLogoLight = img;
      return img;
    })
    .catch(() => null);
  return cachedLogoPromise;
}

function drawHexagonPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rotation = -Math.PI / 2
) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = rotation + (i * Math.PI) / 3;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function pickBestVideoMime(): { mimeType: string; ext: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c.mimeType)) ?? null;
}

async function loadImageFromSvg(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('SVG load error'));
    };
    img.src = url;
  });
}

async function loadQrImage(data: string, size = 280): Promise<HTMLImageElement | null> {
  try {
    const url = await QRCode.toDataURL(data || OFFICIAL_PORTAL_URL, {
      margin: 1,
      width: size,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    });
    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  } catch {
    return null;
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ============================================================================
// CAPCUT / PREMIERE BRANDED VIDEO ASSETS FACTORY
// ============================================================================

async function recordCanvasAnimation(
  width: number,
  height: number,
  durationMs: number,
  drawFrame: (ctx: CanvasRenderingContext2D, progress: number) => void,
  fileNameBase: string,
  onProgress?: (label: string) => void
): Promise<{ ok: boolean; message: string }> {
  const best = pickBestVideoMime();
  if (!best) {
    return {
      ok: false,
      message: 'متصفحك لا يدعم تسجيل الفيديو؛ استخدم Chrome أو Edge.',
    };
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { ok: false, message: 'تعذّر تهيئة اللوحة.' };

  const fps = 30;
  const frameMs = Math.round(1000 / fps);
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType: best.mimeType,
    videoBitsPerSecond: 4_500_000,
  });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };
  const donePromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: best.mimeType }));
  });

  recorder.start();
  const totalFrames = Math.max(1, Math.round(durationMs / frameMs));
  for (let i = 0; i <= totalFrames; i++) {
    drawFrame(ctx, i / totalFrames);
    if (i % 10 === 0) {
      onProgress?.(`تسجيل الأصل... ${Math.round((i / totalFrames) * 100)}%`);
    }
    await new Promise((r) => setTimeout(r, frameMs));
  }
  recorder.stop();
  const blob = await donePromise;
  triggerDownload(blob, `${fileNameBase}.${best.ext}`);
  return {
    ok: true,
    message: `تم تنزيل ${fileNameBase}.${best.ext} جاهزاً للتركيب في CapCut أو Premiere.`,
  };
}

export async function exportCapCutIntroVideo(
  campaign: SocialCampaign,
  opts: {
    aspect: '9_16' | '16_9';
    brand?: Partial<OfficialBrandMeta>;
    onProgress?: (label: string) => void;
  }
): Promise<{ ok: boolean; message: string }> {
  const brand: OfficialBrandMeta = { ...DEFAULT_OFFICIAL_BRAND, ...(opts.brand ?? {}) };
  const palette = getCampaignStylePalette(campaign.styleId, campaign.accentOverride);
  const w = opts.aspect === '16_9' ? 1280 : 720;
  const h = opts.aspect === '16_9' ? 720 : 1280;
  const logo = await loadImageFromSvg(buildAuthenticItsuMarkSvgString('light', 360));
  const title = campaign.slides[0]?.title || campaign.name || brand.unionName;
  const subtitle = campaign.slides[0]?.dateLabel || `${brand.institutionLabel} — ${brand.universityLabel}`;

  return recordCanvasAnimation(
    w,
    h,
    3800,
    (ctx, rawP) => {
      // Deep ITSU animated gradient background
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#071120');
      bg.addColorStop(0.55, '#0F172A');
      bg.addColorStop(1, '#0C4A6E');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Animated subtle radial pulse
      const glow = ctx.createRadialGradient(w / 2, h * 0.44, 20, w / 2, h * 0.44, Math.max(w, h) * 0.55);
      glow.addColorStop(0, `${palette.accent}44`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Tricolor sweeping intro bars
      const barIn = easeOutCubic(Math.min(1, rawP / 0.25));
      ctx.fillStyle = palette.secondary;
      ctx.fillRect(0, 0, w * 0.34 * barIn, 8);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(w * 0.34, 0, w * 0.34 * barIn, 8);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(w * 0.68, 0, w * 0.32 * barIn, 8);

      // Authentic ITSU logo pop & orbit ring
      const logoIn = easeOutCubic(Math.min(1, Math.max(0, (rawP - 0.05) / 0.3)));
      const fadeOut = rawP > 0.85 ? 1 - (rawP - 0.85) / 0.15 : 1;
      const logoSize = Math.round(Math.min(w, h) * 0.26 * (0.65 + 0.35 * logoIn));

      ctx.save();
      ctx.globalAlpha = logoIn * fadeOut;
      ctx.translate(w / 2, h * 0.42);
      // Animated ring
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, logoSize * 0.68, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * easeOutCubic(Math.min(1, rawP / 0.5)));
      ctx.stroke();

      ctx.drawImage(logo, -logoSize / 2, -logoSize / 2, logoSize, logoSize);
      ctx.restore();

      // Union name & title rise
      const textIn = easeOutCubic(Math.min(1, Math.max(0, (rawP - 0.28) / 0.28)));
      ctx.save();
      ctx.globalAlpha = textIn * fadeOut;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38BDF8';
      ctx.font = `700 ${opts.aspect === '16_9' ? 22 : 24}px "Cairo", sans-serif`;
      ctx.fillText(brand.unionName, w / 2, h * 0.64 + (1 - textIn) * 28);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${opts.aspect === '16_9' ? 38 : 34}px "Cairo", sans-serif`;
      const trimmedTitle = title.length > 44 ? `${title.slice(0, 44)}…` : title;
      ctx.fillText(trimmedTitle, w / 2, h * 0.72 + (1 - textIn) * 34);

      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 ${opts.aspect === '16_9' ? 20 : 21}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillText(subtitle, w / 2, h * 0.79 + (1 - textIn) * 34);
      ctx.restore();
    },
    `ITSU-Intro-${opts.aspect}`,
    opts.onProgress
  );
}

export async function exportCapCutOutroVideo(
  campaign: SocialCampaign,
  opts: {
    aspect: '9_16' | '16_9';
    brand?: Partial<OfficialBrandMeta>;
    onProgress?: (label: string) => void;
  }
): Promise<{ ok: boolean; message: string }> {
  const brand: OfficialBrandMeta = { ...DEFAULT_OFFICIAL_BRAND, ...(opts.brand ?? {}) };
  const palette = getCampaignStylePalette(campaign.styleId, campaign.accentOverride);
  const w = opts.aspect === '16_9' ? 1280 : 720;
  const h = opts.aspect === '16_9' ? 720 : 1280;
  const logo = await loadImageFromSvg(buildAuthenticItsuMarkSvgString('light', 280));
  const qr = await loadQrImage(campaign.slides[0]?.qrData || OFFICIAL_PORTAL_URL, 260);

  return recordCanvasAnimation(
    w,
    h,
    3800,
    (ctx, rawP) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#071120');
      bg.addColorStop(1, '#0F1D32');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const fadeIn = easeOutCubic(Math.min(1, rawP / 0.25));
      const logoSize = opts.aspect === '16_9' ? 140 : 156;
      ctx.save();
      ctx.globalAlpha = fadeIn;
      ctx.drawImage(logo, w / 2 - logoSize / 2, h * 0.14, logoSize, logoSize);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${opts.aspect === '16_9' ? 30 : 28}px "Cairo", sans-serif`;
      ctx.fillText(brand.unionName, w / 2, h * 0.14 + logoSize + 48);

      ctx.fillStyle = '#38BDF8';
      ctx.font = `600 19px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillText(`${brand.institutionLabel} · ${brand.universityLabel}`, w / 2, h * 0.14 + logoSize + 84);

      if (qr) {
        const qs = opts.aspect === '16_9' ? 180 : 220;
        const qy = h * (opts.aspect === '16_9' ? 0.50 : 0.44);
        drawRoundedRectPath(ctx, w / 2 - qs / 2 - 14, qy - 14, qs + 28, qs + 28, 22);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.drawImage(qr, w / 2 - qs / 2, qy, qs, qs);
      }

      // Official CTA bar
      const pillW = Math.min(w - 80, 480);
      const pillY = h * (opts.aspect === '16_9' ? 0.82 : 0.72);
      drawRoundedRectPath(ctx, w / 2 - pillW / 2, pillY, pillW, 60, 30);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.fillStyle = palette.accentInk;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.direction = 'ltr';
      ctx.fillText(brand.officialDomain, w / 2, pillY + 37);
      ctx.direction = 'rtl';

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.direction = 'ltr';
      ctx.fillText(brand.officialEmail, w / 2, pillY + 96);
      ctx.direction = 'rtl';
      ctx.restore();
    },
    `ITSU-Outro-${opts.aspect}`,
    opts.onProgress
  );
}

export async function exportCapCutLowerThirdVideo(opts: {
  speakerName: string;
  speakerRole: string;
  aspect: '9_16' | '16_9';
  styleId: SocialCampaign['styleId'];
  accentOverride?: string;
  brand?: Partial<OfficialBrandMeta>;
  onProgress?: (label: string) => void;
}): Promise<{ ok: boolean; message: string }> {
  const brand: OfficialBrandMeta = { ...DEFAULT_OFFICIAL_BRAND, ...(opts.brand ?? {}) };
  const palette = getCampaignStylePalette(opts.styleId, opts.accentOverride);
  const w = opts.aspect === '16_9' ? 1280 : 720;
  const h = opts.aspect === '16_9' ? 720 : 1280;
  const logo = await loadImageFromSvg(buildAuthenticItsuMarkSvgString('light', 160));

  return recordCanvasAnimation(
    w,
    h,
    4600,
    (ctx, rawP) => {
      // Pure Chroma-Key Green background (#00FF00) for instant 1-click removal in CapCut / Premiere
      ctx.fillStyle = '#00FF00';
      ctx.fillRect(0, 0, w, h);

      const enter = easeOutCubic(Math.min(1, rawP / 0.18));
      const exit = rawP > 0.82 ? easeInOutCubic((rawP - 0.82) / 0.18) : 0;
      const slideFactor = enter * (1 - exit);

      const cardW = Math.min(w - 84, opts.aspect === '16_9' ? 660 : 590);
      const cardH = 118;
      const targetX = w - 42 - cardW;
      const cardX = targetX + (1 - slideFactor) * (cardW + 80);
      const cardY = h - (opts.aspect === '16_9' ? 168 : 290);

      // Navy body card
      drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 20);
      ctx.fillStyle = '#0F172A';
      ctx.fill();

      // Right emerald/sky accent strip
      drawRoundedRectPath(ctx, cardX + cardW - 10, cardY, 10, cardH, 5);
      ctx.fillStyle = palette.accent;
      ctx.fill();

      // Authentic logo inside card
      ctx.drawImage(logo, cardX + cardW - 92, cardY + 23, 72, 72);

      // Speaker Name + Role
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 28px "Cairo", sans-serif';
      ctx.fillText(opts.speakerName || brand.unionName, cardX + cardW - 108, cardY + 52);

      ctx.fillStyle = '#38BDF8';
      ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(opts.speakerRole || `${brand.institutionLabel} — ${brand.universityLabel}`, cardX + cardW - 108, cardY + 86);
    },
    `ITSU-LowerThird-Chroma-${opts.aspect}`,
    opts.onProgress
  );
}

export async function exportCapCutStingerVideo(opts: {
  aspect: '9_16' | '16_9';
  styleId: SocialCampaign['styleId'];
  accentOverride?: string;
  onProgress?: (label: string) => void;
}): Promise<{ ok: boolean; message: string }> {
  const palette = getCampaignStylePalette(opts.styleId, opts.accentOverride);
  const w = opts.aspect === '16_9' ? 1280 : 720;
  const h = opts.aspect === '16_9' ? 720 : 1280;
  const logo = await loadImageFromSvg(buildAuthenticItsuMarkSvgString('light', 320));

  return recordCanvasAnimation(
    w,
    h,
    1400,
    (ctx, rawP) => {
      // Pure Chroma-Key Green
      ctx.fillStyle = '#00FF00';
      ctx.fillRect(0, 0, w, h);

      const skew = w * 0.25;
      const inP = easeOutCubic(Math.min(1, rawP / 0.45));
      const outP = rawP > 0.55 ? easeInOutCubic((rawP - 0.55) / 0.45) : 0;
      const leftX = -skew + outP * (w + skew * 2);
      const rightX = -skew + inP * (w + skew * 2);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(leftX, 0);
      ctx.lineTo(rightX, 0);
      ctx.lineTo(rightX - skew, h);
      ctx.lineTo(leftX - skew, h);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(0.5, palette.accent);
      grad.addColorStop(1, palette.secondary);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();

      // Zooming authentic logo at midpoint
      const midAlpha = Math.max(0, 1 - Math.abs(rawP - 0.5) / 0.34);
      if (midAlpha > 0) {
        const size = Math.min(w, h) * 0.3 * (0.7 + 0.35 * midAlpha);
        ctx.save();
        ctx.globalAlpha = midAlpha;
        ctx.drawImage(logo, w / 2 - size / 2, h / 2 - size / 2, size, size);
        ctx.restore();
      }
    },
    `ITSU-Stinger-Chroma-${opts.aspect}`,
    opts.onProgress
  );
}

// ============================================================================
// QUICK MULTI-CLIP BRANDED VIDEO ASSEMBLER
// ============================================================================

export async function exportAssembledBrandedVideo(
  clips: File[],
  campaign: SocialCampaign,
  opts: {
    aspect: '9_16' | '16_9';
    includeIntro: boolean;
    includeOutro: boolean;
    includeWatermark: boolean;
    lowerThirdText?: string;
    lowerThirdRole?: string;
    audioFile?: File | null;
    audioVolume?: number;
    brand?: Partial<OfficialBrandMeta>;
    onProgress?: (label: string, pct?: number) => void;
  }
): Promise<{ ok: boolean; message: string }> {
  const best = pickBestVideoMime();
  if (!best) {
    return { ok: false, message: 'متصفحك لا يدعم دمج الفيديو المباشر؛ جرّب Chrome أو Edge.' };
  }
  if (clips.length === 0) {
    return { ok: false, message: 'أضف مقطع فيديو واحداً على الأقل للدمج.' };
  }

  const brand: OfficialBrandMeta = { ...DEFAULT_OFFICIAL_BRAND, ...(opts.brand ?? {}) };
  const palette = getCampaignStylePalette(campaign.styleId, campaign.accentOverride);
  const w = opts.aspect === '16_9' ? 1280 : 720;
  const h = opts.aspect === '16_9' ? 720 : 1280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { ok: false, message: 'تعذّر تهيئة محرك الدمج.' };

  const logo = await loadImageFromSvg(buildAuthenticItsuMarkSvgString('light', 240));
  const qr = await loadQrImage(campaign.slides[0]?.qrData || OFFICIAL_PORTAL_URL, 220);

  const videoStream = canvas.captureStream(30);
  const tracks = [...videoStream.getVideoTracks()];
  let audioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  if (opts.audioFile) {
    try {
      const buf = await opts.audioFile.arrayBuffer();
      audioCtx = new AudioContext();
      const decoded = await audioCtx.decodeAudioData(buf);
      const gain = audioCtx.createGain();
      gain.gain.value = Math.max(0, Math.min(1, opts.audioVolume ?? 0.55));
      const dest = audioCtx.createMediaStreamDestination();
      audioSource = audioCtx.createBufferSource();
      audioSource.buffer = decoded;
      audioSource.loop = true;
      audioSource.connect(gain);
      gain.connect(dest);
      tracks.push(...dest.stream.getAudioTracks());
    } catch {
      // proceed silent if audio cannot decode
    }
  }

  const recorder = new MediaRecorder(new MediaStream(tracks), {
    mimeType: best.mimeType,
    videoBitsPerSecond: 4_500_000,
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

  const fps = 30;
  const frameMs = Math.round(1000 / fps);

  // 1) Optional Intro (2.8s)
  if (opts.includeIntro) {
    opts.onProgress?.('تسجيل المقدمة الرسمية...', 10);
    const introFrames = Math.round(2800 / frameMs);
    for (let i = 0; i <= introFrames; i++) {
      const p = i / introFrames;
      ctx.fillStyle = '#071120';
      ctx.fillRect(0, 0, w, h);
      const s = 0.72 + 0.28 * easeOutCubic(Math.min(1, p / 0.45));
      const size = Math.min(w, h) * 0.24 * s;
      ctx.save();
      ctx.globalAlpha = easeOutCubic(Math.min(1, p / 0.35));
      ctx.drawImage(logo, w / 2 - size / 2, h * 0.36 - size / 2, size, size);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 32px "Cairo", sans-serif';
      ctx.fillText(campaign.slides[0]?.title?.slice(0, 40) || brand.unionName, w / 2, h * 0.58);
      ctx.fillStyle = '#38BDF8';
      ctx.font = '600 21px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(brand.unionName, w / 2, h * 0.65);
      ctx.restore();
      await new Promise((r) => setTimeout(r, frameMs));
    }
  }

  // 2) Play & record each uploaded clip with cover crop, watermark, and optional lower-third
  for (let cIdx = 0; cIdx < clips.length; cIdx++) {
    const file = clips[cIdx];
    opts.onProgress?.(`دمج المقطع ${cIdx + 1} من ${clips.length}...`, 20 + Math.round((cIdx / clips.length) * 62));
    const url = URL.createObjectURL(file);
    try {
      const video = document.createElement('video');
      video.src = url;
      video.muted = true;
      video.playsInline = true;
      await new Promise<void>((res, rej) => {
        video.onloadedmetadata = () => res();
        video.onerror = () => rej(new Error('bad video'));
      });
      await video.play();
      const maxDur = Math.min(video.duration || 12, 30); // Cap each clip safely at 30s in browser
      const startTime = performance.now();

      while (!video.ended && (performance.now() - startTime) / 1000 < maxDur) {
        const vw = video.videoWidth || w;
        const vh = video.videoHeight || h;
        const scale = Math.max(w / vw, h / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        ctx.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh);

        if (opts.includeWatermark) {
          ctx.save();
          ctx.globalAlpha = 0.85;
          ctx.drawImage(logo, w - 82, 26, 56, 56);
          ctx.restore();
        }

        // Animated Lower-Third on first clip (0.6s..4.6s)
        const sec = (performance.now() - startTime) / 1000;
        if (cIdx === 0 && opts.lowerThirdText && sec >= 0.6 && sec <= 4.6) {
          const ltAlpha = sec < 1.0 ? (sec - 0.6) / 0.4 : sec > 4.2 ? (4.6 - sec) / 0.4 : 1;
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, ltAlpha));
          const cardW = Math.min(w - 64, 520);
          drawRoundedRectPath(ctx, w - 32 - cardW, h - 180, cardW, 92, 16);
          ctx.fillStyle = 'rgba(15,23,42,0.88)';
          ctx.fill();
          ctx.fillStyle = palette.accent;
          ctx.fillRect(w - 32 - 8, h - 180, 8, 92);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 24px "Cairo", sans-serif';
          ctx.fillText(opts.lowerThirdText, w - 54, h - 140);
          if (opts.lowerThirdRole) {
            ctx.fillStyle = '#38BDF8';
            ctx.font = '600 17px "IBM Plex Sans Arabic", sans-serif';
            ctx.fillText(opts.lowerThirdRole, w - 54, h - 108);
          }
          ctx.restore();
        }

        await new Promise((r) => setTimeout(r, frameMs));
      }
      video.pause();
    } catch {
      opts.onProgress?.(`تم تجاوز المقطع ${cIdx + 1} (تعذرت قراءته).`);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // 3) Optional Outro (2.8s)
  if (opts.includeOutro) {
    opts.onProgress?.('تسجيل الخاتمة الرسمية...', 88);
    const outFrames = Math.round(2800 / frameMs);
    for (let i = 0; i <= outFrames; i++) {
      const p = easeOutCubic(Math.min(1, (i / outFrames) / 0.35));
      ctx.fillStyle = '#071120';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.drawImage(logo, w / 2 - 64, h * 0.2, 128, 128);
      if (qr) {
        const qs = 180;
        drawRoundedRectPath(ctx, w / 2 - qs / 2 - 12, h * 0.44 - 12, qs + 24, qs + 24, 18);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.drawImage(qr, w / 2 - qs / 2, h * 0.44, qs, qs);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38BDF8';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.direction = 'ltr';
      ctx.fillText(brand.officialDomain, w / 2, h * 0.78);
      ctx.direction = 'rtl';
      ctx.restore();
      await new Promise((r) => setTimeout(r, frameMs));
    }
  }

  recorder.stop();
  if (audioSource) {
    try { audioSource.stop(); } catch { /* ignore */ }
  }
  if (audioCtx) {
    try { await audioCtx.close(); } catch { /* ignore */ }
  }
  const blob = await donePromise;
  triggerDownload(blob, `ITSU-Assembled-Reel.${best.ext}`);
  opts.onProgress?.('تم دمج وتنزيل الفيديو!', 100);
  return {
    ok: true,
    message: `تم دمج ${clips.length} مقاطع مع الهوية الرسمية بنجاح (${best.ext.toUpperCase()}).`,
  };
}
