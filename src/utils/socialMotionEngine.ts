import QRCode from 'qrcode';
import { OFFICIAL_PORTAL_URL } from './cardVerification';
import { buildAuthenticItsuMarkSvgString } from './printSystem';
import {
  DEFAULT_OFFICIAL_BRAND,
  getCampaignFormatMeta,
  getCampaignStylePalette,
  resolveSlideDurationSec,
  resolveSlideMotionPreset,
  resolveSlideTransition,
  type CampaignFormatId,
  type CampaignStylePalette,
  type OfficialBrandMeta,
  type SlideMotionPresetId,
  type SlideTransitionId,
  type SocialCampaign,
} from './socialCampaign';
import { renderCampaignSlideToCanvas } from './socialCanvasRenderer';
import {
  renderBuiltInMusicBuffer,
  scheduleTransitionSfxOnContext,
  type BuiltInMusicId,
} from './transitionAudioEngine';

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

/**
 * Draws a single frame of a real motion transition between two rendered slide canvases.
 * Shared identically by the Live Preview Player and the Video Recorder (100% WYSIWYG).
 */
export function drawMotionTransitionFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fromCanvas: HTMLCanvasElement,
  toCanvas: HTMLCanvasElement,
  transitionId: SlideTransitionId,
  rawProgress: number,
  palette: CampaignStylePalette
) {
  const p = easeInOutCubic(rawProgress);
  ctx.clearRect(0, 0, w, h);

  if (transitionId === 'itsu_morph') {
    // Authentic ITSU hexagonal logo flies from header lockup → center expanding aperture → returns to lockup
    const p = easeInOutCubic(rawProgress);
    const maxR = Math.hypot(w, h) * 0.62;
    const apertureP = easeInOutCubic(Math.max(0, Math.min(1, (rawProgress - 0.14) / 0.72)));

    // Outgoing slide gently dims & recedes
    ctx.save();
    const outScale = 1 - 0.05 * p;
    ctx.translate(w / 2, h / 2);
    ctx.scale(outScale, outScale);
    ctx.drawImage(fromCanvas, -w / 2, -h / 2, w, h);
    ctx.fillStyle = `rgba(5, 11, 22, ${0.42 * Math.sin(p * Math.PI)})`;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();

    // Incoming slide revealed cleanly inside expanding rotating hexagon
    ctx.save();
    drawHexagonPath(ctx, w / 2, h / 2, maxR * apertureP, -Math.PI / 2 + (1 - apertureP) * 0.65);
    ctx.clip();
    const inScale = 1.08 - 0.08 * apertureP;
    ctx.translate(w / 2, h / 2);
    ctx.scale(inScale, inScale);
    ctx.drawImage(toCanvas, -w / 2, -h / 2, w, h);
    ctx.restore();

    // Glowing hexagonal aperture rim
    const rimAlpha = Math.sin(p * Math.PI);
    ctx.save();
    ctx.globalAlpha = rimAlpha * 0.92;
    drawHexagonPath(ctx, w / 2, h / 2, maxR * apertureP, -Math.PI / 2 + (1 - apertureP) * 0.65);
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = Math.max(5, w * 0.008);
    ctx.stroke();
    drawHexagonPath(ctx, w / 2, h / 2, Math.max(2, maxR * apertureP - 10), -Math.PI / 2 + (1 - apertureP) * 0.65);
    ctx.strokeStyle = palette.secondary;
    ctx.lineWidth = Math.max(2, w * 0.004);
    ctx.stroke();
    ctx.restore();

    // Flying authentic ITSU emblem morphing from top-right lockup → center → back
    const arcT = Math.sin(p * Math.PI); // 0 → 1 → 0
    const homeX = w * 0.89;
    const homeY = h * 0.10;
    const logoX = homeX + (w / 2 - homeX) * easeOutCubic(arcT);
    const logoY = homeY + (h / 2 - homeY) * easeOutCubic(arcT);
    const baseSize = Math.min(w, h) * 0.11;
    const logoSize = baseSize * (1 + 2.35 * arcT);

    ctx.save();
    ctx.globalAlpha = Math.min(1, rimAlpha * 1.4);
    ctx.translate(logoX, logoY);

    // Orbital energy halo around flying emblem
    const haloGrad = ctx.createRadialGradient(0, 0, logoSize * 0.15, 0, 0, logoSize * 0.95);
    haloGrad.addColorStop(0, `${palette.accent}88`);
    haloGrad.addColorStop(0.55, `${palette.secondary}33`);
    haloGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(0, 0, logoSize * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Rotating accent hex cage around the flying emblem
    ctx.save();
    ctx.rotate(rawProgress * Math.PI * 1.2);
    drawHexagonPath(ctx, 0, 0, logoSize * 0.64);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.7 * arcT;
    ctx.stroke();
    ctx.restore();

    if (cachedLogoLight) {
      ctx.rotate((1 - p) * 0.25 * Math.sin(p * Math.PI * 2));
      ctx.drawImage(cachedLogoLight, -logoSize / 2, -logoSize / 2, logoSize, logoSize);
    } else {
      drawHexagonPath(ctx, 0, 0, logoSize * 0.45);
      ctx.fillStyle = palette.accent;
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (transitionId === 'hex_mosaic') {
    // Honeycomb hex matrix rippling diagonally across the canvas
    ctx.drawImage(fromCanvas, 0, 0, w, h);
    const cols = w > h ? 9 : 6;
    const hexR = (w / cols) * 0.78;
    const stepX = hexR * 1.5;
    const stepY = hexR * Math.sqrt(3);
    const rows = Math.ceil(h / stepY) + 2;

    for (let col = -1; col <= Math.ceil(w / stepX) + 1; col++) {
      for (let row = -1; row <= rows; row++) {
        const cx = col * stepX;
        const cy = row * stepY + (col % 2 === 0 ? 0 : stepY / 2);
        // Diagonal wave radiating right-to-left (RTL natural flow)
        const normX = 1 - Math.max(0, Math.min(1, cx / w));
        const normY = Math.max(0, Math.min(1, cy / h));
        const delay = (normX * 0.55 + normY * 0.45) * 0.55;
        const localP = Math.max(0, Math.min(1, (rawProgress - delay) / 0.45));
        if (localP <= 0) continue;

        const scale = easeOutCubic(localP);
        ctx.save();
        drawHexagonPath(ctx, cx, cy, hexR * 1.06 * scale, 0);
        ctx.clip();
        ctx.drawImage(toCanvas, 0, 0, w, h);
        ctx.restore();

        if (localP < 0.92) {
          ctx.save();
          drawHexagonPath(ctx, cx, cy, hexR * 1.03 * scale, 0);
          ctx.strokeStyle = (row + col) % 2 === 0 ? palette.accent : palette.secondary;
          ctx.globalAlpha = (1 - localP) * 0.92;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    return;
  }

  if (transitionId === 'cube_3d') {
    // True perspective vertical-strip 3D cube rotation (RTL)
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, Math.max(w, h) * 0.75);
    bgGrad.addColorStop(0, '#0C1A30');
    bgGrad.addColorStop(1, '#040811');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const p = easeInOutCubic(rawProgress);
    const angle = p * (Math.PI / 2);
    const depth = 0.22; // Perspective foreshortening strength
    const strips = 42;

    const drawPerspectiveFace = (
      src: HTMLCanvasElement,
      xLeft: number,
      xRight: number,
      yScaleLeft: number,
      yScaleRight: number,
      shade: number
    ) => {
      const faceW = xRight - xLeft;
      if (faceW <= 1) return;
      const srcStripW = src.width / strips;
      for (let i = 0; i < strips; i++) {
        const u0 = i / strips;
        const u1 = (i + 1) / strips;
        const sx = u0 * src.width;
        const dx = xLeft + u0 * faceW;
        const dw = Math.max(1.2, (u1 - u0) * faceW + 0.6);
        const yS = yScaleLeft + (yScaleRight - yScaleLeft) * u0;
        const dh = h * yS;
        const dy = (h - dh) / 2;
        ctx.drawImage(src, sx, 0, srcStripW + 0.5, src.height, dx, dy, dw, dh);
      }
      // Realistic directional shading overlay
      if (shade > 0.01) {
        const shGrad = ctx.createLinearGradient(xLeft, 0, xRight, 0);
        shGrad.addColorStop(0, `rgba(2,6,14,${shade * 0.85})`);
        shGrad.addColorStop(1, `rgba(2,6,14,${shade * 0.35})`);
        ctx.fillStyle = shGrad;
        ctx.fillRect(xLeft, 0, faceW, h);
      }
    };

    const hingeX = w * Math.cos(angle);
    const outLeftScale = 1 - depth * Math.sin(angle);
    const inRightScale = 1 - depth * Math.cos(angle);

    // Outgoing face turning away toward right
    drawPerspectiveFace(fromCanvas, w - hingeX, w, outLeftScale, 1, Math.sin(angle) * 0.68);
    // Incoming face swinging in from left
    drawPerspectiveFace(toCanvas, 0, w - hingeX, 1, inRightScale, Math.cos(angle) * 0.62);

    // Crisp luminous cube corner seam
    ctx.save();
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
    ctx.fillRect(w - hingeX - 2.5, 0, 5, h);
    ctx.restore();
    return;
  }

  if (transitionId === 'parallax_curtain') {
    // 3 interlocking horizontal architectural bands sliding in opposing parallax speeds
    const p = easeInOutCubic(rawProgress);
    const inScale = 1.07 - 0.07 * p;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(inScale, inScale);
    ctx.globalAlpha = 0.25 + 0.75 * p;
    ctx.drawImage(toCanvas, -w / 2, -h / 2, w, h);
    ctx.restore();

    const bands = [
      { y: 0, bh: h * 0.33, dir: 1, speed: 1.05 },
      { y: h * 0.33, bh: h * 0.34, dir: -1, speed: 1.25 },
      { y: h * 0.67, bh: h * 0.33 + 2, dir: 1, speed: 0.92 },
    ];

    bands.forEach((b, idx) => {
      const bp = easeInOutCubic(Math.min(1, Math.max(0, (rawProgress - idx * 0.05) / 0.9)));
      const offsetX = b.dir * w * bp * b.speed;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, b.y, w, b.bh);
      ctx.clip();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 24;
      ctx.drawImage(fromCanvas, offsetX, 0, w, h);
      // Glowing brand trim on each departing curtain edge
      const trimX = b.dir > 0 ? offsetX - 6 : offsetX + w;
      ctx.fillStyle = idx === 1 ? palette.secondary : palette.accent;
      ctx.fillRect(trimX, b.y, 8, b.bh);
      ctx.restore();
    });
    return;
  }

  if (transitionId === 'iris_prism') {
    // Multi-layered counter-rotating hexagonal prism rings revealing incoming slide
    ctx.drawImage(fromCanvas, 0, 0, w, h);
    const p = easeInOutCubic(rawProgress);
    const maxR = Math.hypot(w, h) * 0.65;

    const layers = [
      { delay: 0.0, rotDir: 1, color: '#0F172A' },
      { delay: 0.07, rotDir: -1, color: palette.accent },
      { delay: 0.14, rotDir: 1, color: palette.secondary },
    ];

    for (const l of layers) {
      const lp = easeOutCubic(Math.max(0, Math.min(1, (rawProgress - l.delay) / 0.72)));
      if (lp <= 0) continue;
      ctx.save();
      drawHexagonPath(ctx, w / 2, h / 2, maxR * lp, -Math.PI / 2 + l.rotDir * (1 - lp) * 0.95);
      ctx.fillStyle = l.color;
      ctx.fill();
      ctx.restore();
    }

    const coreP = easeOutCubic(Math.max(0, Math.min(1, (rawProgress - 0.21) / 0.79)));
    if (coreP > 0) {
      ctx.save();
      drawHexagonPath(ctx, w / 2, h / 2, maxR * coreP, -Math.PI / 2 - (1 - coreP) * 0.45);
      ctx.clip();
      const s = 1.09 - 0.09 * coreP;
      ctx.translate(w / 2, h / 2);
      ctx.scale(s, s);
      ctx.drawImage(toCanvas, -w / 2, -h / 2, w, h);
      ctx.restore();
    }

    // Crisp inner glint ring
    ctx.save();
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.8;
    drawHexagonPath(ctx, w / 2, h / 2, maxR * coreP, -Math.PI / 2 - (1 - coreP) * 0.45);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (transitionId === 'ribbon_sweep') {
    // 5 staggered diagonal ITSU broadcast ribbons whipping across with flying logo at midpoint
    const switchP = easeInOutCubic(rawProgress);
    ctx.drawImage(switchP < 0.5 ? fromCanvas : toCanvas, 0, 0, w, h);

    const skew = w * 0.28;
    const ribbonSpecs = [
      { delay: 0.0, width: w * 0.30, color: '#0F172A' },
      { delay: 0.06, width: w * 0.24, color: palette.accent },
      { delay: 0.12, width: w * 0.16, color: '#38BDF8' },
      { delay: 0.17, width: w * 0.22, color: palette.secondary },
      { delay: 0.22, width: w * 0.08, color: '#FFFFFF' },
    ];

    for (const r of ribbonSpecs) {
      const rp = easeInOutCubic(Math.max(0, Math.min(1, (rawProgress - r.delay) / 0.72)));
      const headX = w + skew + r.width - rp * (w + skew * 2 + r.width * 2.2);
      ctx.save();
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.moveTo(headX, 0);
      ctx.lineTo(headX - r.width, 0);
      ctx.lineTo(headX - r.width - skew, h);
      ctx.lineTo(headX - skew, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Flying authentic ITSU mark carried across midpoint
    const midAlpha = Math.max(0, 1 - Math.abs(rawProgress - 0.5) / 0.28);
    if (midAlpha > 0 && cachedLogoLight) {
      const size = Math.min(w, h) * 0.22 * (0.75 + 0.3 * midAlpha);
      ctx.save();
      ctx.globalAlpha = midAlpha;
      const lx = w * 0.72 - rawProgress * w * 0.44;
      ctx.drawImage(cachedLogoLight, lx - size / 2, h / 2 - size / 2, size, size);
      ctx.restore();
    }
    return;
  }

  if (transitionId === 'slide_rtl') {
    const shift = w * p;
    ctx.drawImage(fromCanvas, shift, 0, w, h);
    ctx.drawImage(toCanvas, -w + shift, 0, w, h);
    // Subtle luminous leading edge seam
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.65 * Math.sin(p * Math.PI);
    ctx.fillRect(shift - 6, 0, 12, h);
    ctx.globalAlpha = 1;
    return;
  }

  if (transitionId === 'zoom_brand') {
    const outScale = 1 + 0.14 * p;
    ctx.save();
    ctx.globalAlpha = 1 - p;
    ctx.translate(w / 2, h / 2);
    ctx.scale(outScale, outScale);
    ctx.drawImage(fromCanvas, -w / 2, -h / 2, w, h);
    ctx.restore();

    const inScale = 0.88 + 0.12 * p;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(w / 2, h / 2);
    ctx.scale(inScale, inScale);
    ctx.drawImage(toCanvas, -w / 2, -h / 2, w, h);
    ctx.restore();
    return;
  }

  if (transitionId === 'circle_reveal') {
    ctx.drawImage(fromCanvas, 0, 0, w, h);
    const maxR = Math.hypot(w, h) * 0.56;
    const r = maxR * p;
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(toCanvas, 0, 0, w, h);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = Math.max(4, w * 0.008);
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (transitionId === 'wipe_diagonal') {
    ctx.drawImage(fromCanvas, 0, 0, w, h);
    const skew = w * 0.28;
    const edge = (w + skew * 2) * p - skew;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w + skew, 0);
    ctx.lineTo(w - edge, 0);
    ctx.lineTo(w - edge - skew, h);
    ctx.lineTo(w + skew, h);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(toCanvas, 0, 0, w, h);
    ctx.restore();

    // Signature ITSU tricolor diagonal brand band
    ctx.save();
    const bandW = Math.max(12, w * 0.022);
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.95;
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.moveTo(w - edge + bandW, 0);
    ctx.lineTo(w - edge, 0);
    ctx.lineTo(w - edge - skew, h);
    ctx.lineTo(w - edge - skew + bandW, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.secondary;
    ctx.beginPath();
    ctx.moveTo(w - edge, 0);
    ctx.lineTo(w - edge - bandW * 0.65, 0);
    ctx.lineTo(w - edge - skew - bandW * 0.65, h);
    ctx.lineTo(w - edge - skew, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (transitionId === 'blur_lift') {
    const lift = h * 0.06;
    ctx.save();
    ctx.globalAlpha = 1 - p;
    ctx.translate(0, -lift * p);
    ctx.drawImage(fromCanvas, 0, 0, w, h);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(0, lift * (1 - p));
    ctx.drawImage(toCanvas, 0, 0, w, h);
    ctx.restore();
    return;
  }

  // Default: smooth fade
  ctx.drawImage(fromCanvas, 0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = p;
  ctx.drawImage(toCanvas, 0, 0, w, h);
  ctx.restore();
}

export function drawSlideHoldFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  slideCanvas: HTMLCanvasElement,
  holdProgress: number,
  slideIndex: number,
  totalSlides: number,
  palette: CampaignStylePalette,
  showStoryBar = true,
  motionPreset: SlideMotionPresetId = 'kinetic_entrance'
) {
  ctx.clearRect(0, 0, w, h);
  const clamped = Math.max(0, Math.min(1, holdProgress));
  const enterP = easeOutCubic(Math.min(1, clamped / 0.2));
  const exitP = clamped > 0.88 ? easeInOutCubic((clamped - 0.88) / 0.12) : 0;

  let zoom = 1;
  let offsetY = 0;

  if (motionPreset === 'kinetic_entrance') {
    zoom = 1 + 0.028 * easeOutCubic(clamped) - 0.015 * exitP;
    offsetY = (1 - enterP) * (h * 0.016) - exitP * (h * 0.01);
  } else if (motionPreset === 'pulse_showcase') {
    zoom = 1 + 0.048 * easeOutCubic(clamped);
    offsetY = Math.sin(clamped * Math.PI) * -4;
  } else if (motionPreset === 'ken_burns') {
    zoom = 1 + 0.036 * easeOutCubic(clamped);
  } else {
    zoom = 1 + 0.008 * clamped;
  }

  const dw = w * zoom;
  const dh = h * zoom;
  const dx = -(dw - w) / 2;
  const dy = -(dh - h) / 2 + offsetY;
  ctx.drawImage(slideCanvas, dx, dy, dw, dh);

  // Live choreographed vector overlays for kinetic_entrance & pulse_showcase
  if (motionPreset === 'kinetic_entrance' || motionPreset === 'pulse_showcase') {
    // 1. Progressive tricolor top accent draw-in
    const barDraw = enterP * (1 - exitP * 0.5);
    const barH = Math.max(4, Math.round(h * 0.006));
    ctx.fillStyle = palette.secondary;
    ctx.fillRect(0, 0, w * 0.34 * barDraw, barH);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(w * 0.34, 0, w * 0.34 * barDraw, barH);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(w * 0.68, 0, w * 0.32 * barDraw, barH);

    // 2. Diagonal glossy light sheen sweep across the slide
    if (clamped >= 0.22 && clamped <= 0.62) {
      const sp = (clamped - 0.22) / 0.4;
      const sx = -w * 0.35 + sp * (w * 1.7);
      const sheenW = w * 0.22;
      const sheenGrad = ctx.createLinearGradient(sx, 0, sx + sheenW, h * 0.2);
      sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
      sheenGrad.addColorStop(0.5, motionPreset === 'pulse_showcase' ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.07)');
      sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.fillStyle = sheenGrad;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + sheenW, 0);
      ctx.lineTo(sx + sheenW - w * 0.24, h);
      ctx.lineTo(sx - w * 0.24, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. Self-drawing glowing corner brackets on entrance
    const tickLen = Math.round(Math.min(w, h) * 0.045 * enterP);
    const pad = Math.round(Math.min(w, h) * 0.025);
    if (tickLen > 3) {
      ctx.save();
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = 0.65 * (1 - exitP);
      ctx.lineWidth = Math.max(2, Math.round(w * 0.003));
      // Top-right & Bottom-left dynamic ticks
      ctx.beginPath();
      ctx.moveTo(w - pad - tickLen, pad);
      ctx.lineTo(w - pad, pad);
      ctx.lineTo(w - pad, pad + tickLen);
      ctx.moveTo(pad + tickLen, h - pad);
      ctx.lineTo(pad, h - pad);
      ctx.lineTo(pad, h - pad - tickLen);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Subtle arrival pulse halo on authentic logo position (top-right)
    if (clamped < 0.36) {
      const pulseP = clamped / 0.36;
      ctx.save();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = (1 - pulseP) * 0.55;
      ctx.beginPath();
      ctx.arc(w * 0.9, h * 0.09, Math.min(w, h) * (0.04 + 0.07 * pulseP), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (showStoryBar && totalSlides > 1) {
    const barPad = Math.max(12, Math.round(w * 0.028));
    const barTop = Math.max(10, Math.round(h * 0.018));
    const gap = Math.max(5, Math.round(w * 0.008));
    const segW = (w - barPad * 2 - gap * (totalSlides - 1)) / totalSlides;
    const segH = Math.max(4, Math.round(h * 0.005));
    for (let s = 0; s < totalSlides; s++) {
      const sx = w - barPad - segW - s * (segW + gap);
      drawRoundedRectPath(ctx, sx, barTop, segW, segH, segH / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fill();
      const fillRatio = s < slideIndex ? 1 : s === slideIndex ? clamped : 0;
      if (fillRatio > 0) {
        const fw = segW * fillRatio;
        drawRoundedRectPath(ctx, sx + (segW - fw), barTop, fw, segH, segH / 2);
        ctx.fillStyle = palette.accent;
        ctx.fill();
      }
    }
  }
}

export async function prerenderCampaignSlides(
  campaign: SocialCampaign,
  formatId: CampaignFormatId,
  brand?: Partial<OfficialBrandMeta>,
  scale = 0.66,
  onProgress?: (label: string) => void
): Promise<{ canvases: HTMLCanvasElement[]; width: number; height: number }> {
  await preloadAuthenticMotionLogo();
  const meta = getCampaignFormatMeta(formatId);
  const width = Math.round(meta.width * scale);
  const height = Math.round(meta.height * scale);
  const canvases: HTMLCanvasElement[] = [];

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
    canvases.push(c);
  }
  return { canvases, width, height };
}

/**
 * Full motion video exporter with per-slide transitions, durations, and optional audio mixing!
 */
export async function exportCampaignMotionVideo(
  campaign: SocialCampaign,
  opts: {
    formatId?: CampaignFormatId;
    brand?: Partial<OfficialBrandMeta>;
    audioFile?: File | null;
    builtInMusicId?: BuiltInMusicId;
    sfxEnabled?: boolean;
    audioVolume?: number; // 0..1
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

  const formatId: CampaignFormatId =
    opts.formatId ??
    (campaign.formatId === 'slides_16_9' || campaign.formatId === 'x_post_16_9'
      ? 'slides_16_9'
      : 'story_9_16');

  const { canvases, width, height } = await prerenderCampaignSlides(
    campaign,
    formatId,
    opts.brand,
    formatId === 'slides_16_9' ? 0.68 : 0.66,
    (msg) => opts.onProgress?.(msg, 8)
  );
  if (canvases.length === 0) {
    return { ok: false, message: 'لا توجد شرائح لتصديرها.' };
  }

  const stage = document.createElement('canvas');
  stage.width = width;
  stage.height = height;
  const ctx = stage.getContext('2d');
  if (!ctx) return { ok: false, message: 'تعذّر تهيئة محرك رسم الفيديو.' };

  const palette = getCampaignStylePalette(campaign.styleId, campaign.accentOverride);
  const fps = 30;
  const videoStream = stage.captureStream(fps);
  const sfxEnabled = opts.sfxEnabled !== false;
  const musicVolume = Math.max(0, Math.min(1, opts.audioVolume ?? 0.65));

  // Audio mixing via Web Audio API (uploaded MP3 OR built-in synthesized ITSU music bed + per-transition SFX)
  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  const tracks = [...videoStream.getVideoTracks()];
  const wantsMusic = Boolean(opts.audioFile) || (opts.builtInMusicId && opts.builtInMusicId !== 'none');

  if (wantsMusic || sfxEnabled) {
    try {
      audioCtx = new AudioContext();
      audioDest = audioCtx.createMediaStreamDestination();
      tracks.push(...audioDest.stream.getAudioTracks());

      if (opts.audioFile) {
        opts.onProgress?.('تجهيز مسار الصوت المرفوع...', 14);
        const buf = await opts.audioFile.arrayBuffer();
        const decoded = await audioCtx.decodeAudioData(buf);
        const gain = audioCtx.createGain();
        gain.gain.value = musicVolume;
        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = decoded;
        audioSource.loop = true;
        audioSource.connect(gain);
        gain.connect(audioDest);
      } else if (opts.builtInMusicId && opts.builtInMusicId !== 'none') {
        opts.onProgress?.('توليد الموسيقى المدمجة للانتقالات...', 14);
        const musicBuf = await renderBuiltInMusicBuffer(opts.builtInMusicId, 16);
        if (musicBuf) {
          const gain = audioCtx.createGain();
          gain.gain.value = musicVolume * 0.78;
          audioSource = audioCtx.createBufferSource();
          audioSource.buffer = musicBuf;
          audioSource.loop = true;
          audioSource.connect(gain);
          gain.connect(audioDest);
        }
      }
    } catch {
      opts.onProgress?.('تم تجاوز الصوت لعدم دعم المتصفح — سيُصدّر الفيديو مباشرة.', 16);
    }
  }

  const combined = new MediaStream(tracks);
  const recorder = new MediaRecorder(combined, {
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

  const proSet = new Set(['itsu_morph', 'hex_mosaic', 'cube_3d', 'parallax_curtain', 'iris_prism', 'ribbon_sweep']);
  const frameMs = Math.round(1000 / fps);
  const totalSlides = canvases.length;
  const totalExpectedMs = campaign.slides.reduce((acc, s, idx) => {
    const tId = idx < totalSlides - 1 ? resolveSlideTransition(campaign.slides[idx + 1], campaign) : 'fade';
    const tMs = idx < totalSlides - 1 ? (proSet.has(tId) ? 840 : 560) : 0;
    return acc + resolveSlideDurationSec(s, campaign) * 1000 + tMs;
  }, 0);
  let elapsedMs = 0;

  for (let i = 0; i < totalSlides; i++) {
    const motionPreset = resolveSlideMotionPreset(campaign.slides[i], campaign);
    const holdMs = resolveSlideDurationSec(campaign.slides[i], campaign) * 1000;
    const steps = Math.max(1, Math.round(holdMs / frameMs));
    for (let f = 0; f < steps; f++) {
      drawSlideHoldFrame(
        ctx,
        width,
        height,
        canvases[i],
        f / steps,
        i,
        totalSlides,
        palette,
        opts.showStoryBar !== false,
        motionPreset
      );
      elapsedMs += frameMs;
      if (f % 8 === 0) {
        const pct = Math.min(96, 18 + Math.round((elapsedMs / Math.max(1, totalExpectedMs)) * 78));
        opts.onProgress?.(`تسجيل الشريحة ${i + 1} من ${totalSlides}...`, pct);
      }
      await new Promise((r) => setTimeout(r, frameMs));
    }

    if (i < totalSlides - 1) {
      const transId = resolveSlideTransition(campaign.slides[i + 1], campaign);
      const transitionMs = proSet.has(transId) ? 840 : 560;
      if (sfxEnabled && audioCtx && audioDest) {
        scheduleTransitionSfxOnContext(audioCtx, audioDest, transId, audioCtx.currentTime, 0.78);
      }
      const tSteps = Math.max(1, Math.round(transitionMs / frameMs));
      for (let tf = 0; tf <= tSteps; tf++) {
        drawMotionTransitionFrame(
          ctx,
          width,
          height,
          canvases[i],
          canvases[i + 1],
          transId,
          tf / tSteps,
          palette
        );
        elapsedMs += frameMs;
        await new Promise((r) => setTimeout(r, frameMs));
      }
    }
  }

  recorder.stop();
  if (audioSource) {
    try {
      audioSource.stop();
    } catch {
      // ignore already stopped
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
  const safeName = (campaign.name || 'ITSU-Motion-Video').replace(/[^\u0600-\u06FFa-zA-Z0-9-_]+/g, '-').slice(0, 38);
  triggerDownload(blob, `${safeName}.${best.ext}`);
  opts.onProgress?.('اكتمل التصدير!', 100);
  return {
    ok: true,
    message: `تم تصدير الفيديو المتحرك بالانتقالات بنجاح (${best.ext.toUpperCase()}).`,
  };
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
