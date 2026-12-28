/**
 * True Element-Level Motion Graphics Choreography Engine for ITSU.
 *
 * Orchestrates modular layers:
 * - elementMotionPrimitives.ts (asset loaders & canvas drawing primitives)
 * - elementMotionLayers.ts (living background, depth particles, morphing layers, odometer)
 * - elementMotionChrome.ts (persistent brand header, footer & progress bar)
 * - elementMotionSlides.ts (independent slide element renderers)
 */

import {
  buildChoreographyTimeline,
  clamp01,
  computeAnchorStateForLayout,
  getMotionShowSystem,
  lerpAnchorState,
  resolveChoreographyAtTime,
  type MotionShowSystemId,
} from "./motionChoreography";
import {
  DEFAULT_OFFICIAL_BRAND,
  getCampaignFontMeta,
  getCampaignFormatMeta,
  getCampaignStylePalette,
  resolveSlideDurationSec,
  resolveSlideLayout,
  type CampaignFormatId,
  type OfficialBrandMeta,
  type SocialCampaign,
} from "../media/socialCampaign";
import { pickBestVideoMime } from "./socialMotionEngine";
import {
  renderBuiltInMusicBuffer,
  scheduleShowSystemHandOffSfx,
  type BuiltInMusicId,
} from "./transitionAudioEngine";
import { drawPersistentBrandChrome } from "./elementMotionChrome";
import {
  drawDepthParticles,
  drawGhostWatermark,
  drawLivingBackground,
  drawMorphingHeroAnchor,
  drawMorphingVisualFrame,
  drawSlidingCrosshairs,
} from "./elementMotionLayers";
import {
  preloadChoreoAssets,
  type ChoreoAssetBundle,
} from "./elementMotionPrimitives";
import { drawSlideElements } from "./elementMotionSlides";

export { preloadChoreoAssets, type ChoreoAssetBundle };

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

