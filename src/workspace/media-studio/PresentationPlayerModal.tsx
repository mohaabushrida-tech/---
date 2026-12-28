/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: PresentationPlayerModal
 */
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FileDown,
  Maximize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  RefreshCw,
  StickyNote,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  preloadChoreoAssets,
  renderChoreographedFrame,
  type ChoreoAssetBundle,
} from '../../utils/motion/elementMotionEngine';
import {
  buildChoreographyTimeline,
  getMotionShowSystem,
  MOTION_SHOW_SYSTEMS,
  type MotionShowSystemId,
} from '../../utils/motion/motionChoreography';
import {
  formatDurationClock,
  resolveSlideDurationSec,
  type OfficialBrandMeta,
  type SocialCampaign,
} from '../../utils/media/socialCampaign';
import {
  playLiveShowHandOffSfx,
  renderBuiltInMusicBuffer,
} from '../../utils/motion/transitionAudioEngine';

interface PresentationPlayerModalProps {
  open: boolean;
  onClose: () => void;
  campaign: SocialCampaign;
  brand: OfficialBrandMeta;
  initialSlideIndex?: number;
  onExportPptx?: () => void;
}

export function PresentationPlayerModal({
  open,
  onClose,
  campaign,
  brand,
  initialSlideIndex = 0,
  onExportPptx,
}: PresentationPlayerModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<ChoreoAssetBundle | null>(null);
  const rafRef = useRef<number | null>(null);
  const animatingRef = useRef(false);
  const musicCtxRef = useRef<AudioContext | null>(null);
  const musicSrcRef = useRef<AudioBufferSourceNode | null>(null);

  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(initialSlideIndex);
  const [showNotes, setShowNotes] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [musicOn, setMusicOn] = useState(false);
  const [autoPlayProgress, setAutoPlayProgress] = useState(0);
  const [systemId, setSystemId] = useState<MotionShowSystemId>(
    campaign.motionSystemId ?? 'magic_morph'
  );

  const activeSystem = useMemo(() => getMotionShowSystem(systemId), [systemId]);
  const totalSlides = campaign.slides.length;
  const activeSlide = campaign.slides[index] ?? campaign.slides[0];
  const nextSlide = index < totalSlides - 1 ? campaign.slides[index + 1] : null;

  const { segments } = useMemo(() => {
    const durations = campaign.slides.map((s) =>
      resolveSlideDurationSec(s, { defaultDurationSec: activeSystem.defaultHoldSec })
    );
    return buildChoreographyTimeline(durations, activeSystem.transitionSec);
  }, [campaign.slides, activeSystem.defaultHoldSec, activeSystem.transitionSec]);

  const stopMusic = useCallback(() => {
    try {
      musicSrcRef.current?.stop();
    } catch {
      // ignore
    }
    musicSrcRef.current = null;
    if (musicCtxRef.current) {
      musicCtxRef.current.close().catch(() => {});
      musicCtxRef.current = null;
    }
  }, []);

  // Load real authentic logo & media assets when opened
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setReady(false);
    const initialSysId: MotionShowSystemId = campaign.motionSystemId ?? 'magic_morph';
    setSystemId(initialSysId);
    const startIdx = Math.min(initialSlideIndex, Math.max(0, totalSlides - 1));
    setIndex(startIdx);
    setElapsedSec(0);
    setTimerPaused(false);
    setAutoPlay(false);

    (async () => {
      const assets = await preloadChoreoAssets(campaign);
      if (cancelled) return;
      assetsRef.current = assets;
      const sys = getMotionShowSystem(initialSysId);
      const initSegs = buildChoreographyTimeline(
        campaign.slides.map((s) =>
          resolveSlideDurationSec(s, { defaultDurationSec: sys.defaultHoldSec })
        ),
        sys.transitionSec
      ).segments;
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const seg = initSegs[startIdx];
          renderChoreographedFrame({
            ctx,
            w: 1280,
            h: 720,
            campaign,
            systemId: sys.id,
            brand,
            assets,
            timeSec: seg ? seg.startSec + Math.min(1.0, seg.holdSec * 0.45) : 0.9,
            globalSec: 0.9,
            showStoryBar: false,
            segments: initSegs,
          });
        }
      }
      setReady(true);
    })();

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopMusic();
    };
  }, [open, campaign, brand, initialSlideIndex, totalSlides, stopMusic]);

  // Immediately re-render live stage whenever the presenter switches the Show System!
  useEffect(() => {
    if (!open || !ready || animatingRef.current) return;
    const canvas = canvasRef.current;
    const assets = assetsRef.current;
    if (!canvas || !assets) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const seg = segments[index];
    renderChoreographedFrame({
      ctx,
      w: 1280,
      h: 720,
      campaign,
      systemId: activeSystem.id,
      brand,
      assets,
      timeSec: seg ? seg.startSec + Math.min(1.0, seg.holdSec * 0.45) : 0.9,
      globalSec: seg ? seg.startSec + 0.9 : 0.9,
      showStoryBar: false,
      segments,
    });
  }, [open, ready, activeSystem.id, segments, index, campaign, brand]);

  // Toggle dedicated Show System soundtrack inside Presenter Mode
  useEffect(() => {
    if (!open || !musicOn) {
      stopMusic();
      return;
    }
    let cancelled = false;
    (async () => {
      stopMusic();
      const buf = await renderBuiltInMusicBuffer(activeSystem.musicId, 18);
      if (cancelled || !buf) return;
      const ctx = new AudioContext();
      const gain = ctx.createGain();
      gain.gain.value = 0.42;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(gain);
      gain.connect(ctx.destination);
      musicCtxRef.current = ctx;
      musicSrcRef.current = src;
      src.start();
    })();
    return () => {
      cancelled = true;
      stopMusic();
    };
  }, [open, musicOn, activeSystem.musicId, stopMusic]);

  // Elapsed presenter timer
  useEffect(() => {
    if (!open || timerPaused) return;
    const id = window.setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, [open, timerPaused]);

  // True element-by-element animated hand-off between slides!
  const animateToSlide = useCallback(
    (targetIdx: number) => {
      if (targetIdx < 0 || targetIdx >= totalSlides || targetIdx === index || animatingRef.current) {
        return;
      }
      const canvas = canvasRef.current;
      const assets = assetsRef.current;
      if (!canvas || !assets) {
        setIndex(targetIdx);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIndex(targetIdx);
        return;
      }

      if (sfxOn) playLiveShowHandOffSfx(activeSystem.id, 0.72);
      animatingRef.current = true;
      const fromIndex = index;
      const fromSeg = segments[fromIndex];
      const toSeg = segments[targetIdx];
      setIndex(targetIdx);

      const durationMs = activeSystem.transitionSec * 1000;
      const startWall = performance.now();
      const baseClock = fromSeg?.endHoldSec ?? 0;

      const step = (now: number) => {
        const dt = Math.min(durationMs, now - startWall);
        const progress = Math.min(1, dt / Math.max(1, durationMs));
        renderChoreographedFrame({
          ctx,
          w: 1280,
          h: 720,
          campaign,
          systemId: activeSystem.id,
          brand,
          assets,
          timeSec: baseClock + dt / 1000,
          globalSec: baseClock + dt / 1000,
          showStoryBar: false,
          segments,
          transitionPair: {
            fromIndex,
            toIndex: targetIdx,
            progress,
          },
        });
        if (dt < durationMs) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          // Snap cleanly onto true full-deck hold frame
          renderChoreographedFrame({
            ctx,
            w: 1280,
            h: 720,
            campaign,
            systemId: activeSystem.id,
            brand,
            assets,
            timeSec: toSeg ? toSeg.startSec + Math.min(1.0, toSeg.holdSec * 0.45) : 0.9,
            globalSec: (toSeg?.startSec ?? 0) + 0.9,
            showStoryBar: false,
            segments,
          });
          animatingRef.current = false;
        }
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [index, totalSlides, campaign, activeSystem, brand, sfxOn, segments]
  );

  // Replay current slide entrance motion on demand (button or R key)
  const replayCurrentSlide = useCallback(() => {
    if (!ready || animatingRef.current) return;
    const canvas = canvasRef.current;
    const assets = assetsRef.current;
    if (!canvas || !assets) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const seg = segments[index];
    if (!seg) return;
    if (sfxOn) playLiveShowHandOffSfx(activeSystem.id, 0.55);
    animatingRef.current = true;
    const durationMs = Math.max(700, Math.min(1600, activeSystem.transitionSec * 1000 + 350));
    const startWall = performance.now();

    const step = (now: number) => {
      const dt = Math.min(durationMs, now - startWall);
      const p = Math.min(1, dt / durationMs);
      const localSec = p * Math.min(1.1, seg.holdSec * 0.55);
      renderChoreographedFrame({
        ctx,
        w: 1280,
        h: 720,
        campaign,
        systemId: activeSystem.id,
        brand,
        assets,
        timeSec: seg.startSec + localSec,
        globalSec: seg.startSec + localSec,
        showStoryBar: false,
        segments,
      });
      if (dt < durationMs) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        animatingRef.current = false;
      }
    };
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(step);
  }, [ready, segments, index, sfxOn, activeSystem.id, activeSystem.transitionSec, campaign, brand]);

  // Auto-advance timer + smooth progress bar when autoPlay is enabled
  useEffect(() => {
    if (!open || !autoPlay || !ready) {
      setAutoPlayProgress(0);
      return;
    }
    const holdMs =
      resolveSlideDurationSec(activeSlide, { defaultDurationSec: activeSystem.defaultHoldSec }) * 1000;
    const startWall = performance.now();
    let progressRaf = 0;
    const tick = (now: number) => {
      const pct = Math.min(100, ((now - startWall) / Math.max(1, holdMs)) * 100);
      setAutoPlayProgress(pct);
      if (pct < 100) {
        progressRaf = requestAnimationFrame(tick);
      }
    };
    progressRaf = requestAnimationFrame(tick);

    const timer = window.setTimeout(() => {
      if (index < totalSlides - 1) animateToSlide(index + 1);
      else setAutoPlay(false);
    }, holdMs);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(progressRaf);
    };
  }, [open, autoPlay, ready, index, totalSlides, activeSlide, activeSystem.defaultHoldSec, animateToSlide]);

  // Keyboard navigation (RTL: ArrowLeft = Next, ArrowRight = Prev)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'SELECT' || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') onClose();
        return;
      }
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') animateToSlide(Math.min(totalSlides - 1, index + 1));
      else if (e.key === 'ArrowRight') animateToSlide(Math.max(0, index - 1));
      else if (e.key === ' ') {
        e.preventDefault();
        setAutoPlay((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        replayCurrentSlide();
      } else if (e.key === 'n' || e.key === 'N') {
        setShowNotes((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, index, totalSlides, animateToSlide, replayCurrentSlide, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#050A14] text-white flex flex-col select-none"
      role="dialog"
      aria-modal="true"
      aria-label="وضع العرض التقديمي المباشر"
      dir="rtl"
    >
      {/* Top Presenter Bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#091224]/95">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0284C7]/20 border border-[#38BDF8]/30 text-[#38BDF8] text-xs font-bold shrink-0">
            <Maximize2 className="w-3.5 h-3.5" />
            <span>وضع العرض المباشر</span>
          </span>
          <span className="text-sm font-bold truncate text-white/90">{campaign.name}</span>
          <span className="hidden md:inline-block text-[11px] text-[#34D399] px-2 py-0.5 rounded bg-white/5">
            {activeSystem.name}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTimerPaused((p) => !p)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-mono-tabular text-white/90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            aria-label={timerPaused ? 'استئناف المؤقّت' : 'إيقاف المؤقّت مؤقتاً'}
            title="إيقاف/استئناف المؤقّت"
          >
            <Clock className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
            <span>{formatDurationClock(elapsedSec)}</span>
          </button>
          <button
            type="button"
            onClick={() => setMusicOn((p) => !p)}
            className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
              musicOn ? 'bg-[#10B981]/30 text-[#6EE7B7]' : 'bg-white/5 text-white/70 hover:bg-white/10'
            }`}
            aria-label={musicOn ? 'إيقاف موسيقى النظام' : 'تشغيل موسيقى النظام'}
            title="تشغيل موسيقى النظام الخاصة"
          >
            <Music className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{musicOn ? 'الموسيقى تعمل' : 'موسيقى'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSfxOn((p) => !p)}
            className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
              sfxOn ? 'bg-[#0284C7]/30 text-[#38BDF8]' : 'bg-white/5 text-white/55 hover:bg-white/10'
            }`}
            aria-label={sfxOn ? 'كتم صوت حركة العناصر' : 'تفعيل صوت حركة العناصر'}
            title={sfxOn ? 'كتم صوت حركة العناصر' : 'تفعيل صوت حركة العناصر'}
          >
            {sfxOn ? <Volume2 className="w-4 h-4" aria-hidden="true" /> : <VolumeX className="w-4 h-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => setElapsedSec(0)}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-white/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            aria-label="تصفير المؤقّت"
            title="تصفير المؤقّت"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setShowNotes((p) => !p)}
            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
              showNotes ? 'bg-[#10B981]/25 text-[#6EE7B7] border border-[#10B981]/40' : 'bg-white/5 text-white/75 hover:bg-white/10'
            }`}
            aria-label={showNotes ? 'إخفاء ملاحظات المتحدث' : 'إظهار ملاحظات المتحدث'}
          >
            <StickyNote className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">ملاحظات المتحدث</span>
          </button>
          {onExportPptx && (
            <button
              type="button"
              onClick={onExportPptx}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>PPTX</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-rose-500/80 text-white cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            aria-label="إغلاق العرض"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Stage + Optional Speaker Notes Drawer */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <div className="flex-1 flex items-center justify-center p-4 sm:p-6 relative min-h-0">
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#050A14]/85 z-10 text-sm text-[#38BDF8] font-bold">
              جارٍ تجهيز نظام العرض وحركة العناصر...
            </div>
          )}
          <div className="w-full h-full flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-full aspect-video rounded-xl shadow-[0_24px_80px_rgba(0,0,0,0.65)] ring-1 ring-white/15 bg-[#091224]"
            />
          </div>
        </div>

        {showNotes && (
          <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-r border-white/10 bg-[#091224] p-4 flex flex-col gap-3 shrink-0 max-h-56 lg:max-h-none overflow-y-auto">
            <div>
              <div className="text-[11px] font-bold text-[#38BDF8] mb-1">
                ملاحظات المتحدث — شريحة {index + 1}
              </div>
              <p className="text-sm leading-relaxed text-white/85 whitespace-pre-wrap">
                {activeSlide.speakerNotes?.trim() ||
                  activeSlide.body?.trim() ||
                  'لا توجد ملاحظات إضافية لهذه الشريحة. يمكنك كتابتها في تبويب «المحتوى» قبل العرض.'}
              </p>
            </div>
            {nextSlide && (
              <div className="mt-auto pt-3 border-t border-white/10">
                <div className="text-[10px] font-bold text-white/50 mb-1">الشريحة التالية</div>
                <div className="text-xs font-bold text-white/85 line-clamp-2">{nextSlide.title}</div>
                <div className="text-[10px] text-[#34D399] mt-1">
                  النظام: {activeSystem.name}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Controls with Auto-Play Timeline Progress Rail */}
      <div className="relative border-t border-white/10 bg-[#091224]/95">
        {autoPlay && (
          <div className="h-1 w-full bg-white/10 overflow-hidden" role="progressbar" aria-valuenow={Math.round(autoPlayProgress)} aria-valuemin={0} aria-valuemax={100} aria-label="الوقت المتبقي للانتقال للشريحة التالية">
            <div
              className="h-full bg-[#38BDF8] transition-[width] duration-75 ease-linear"
              style={{ width: `${autoPlayProgress}%` }}
            />
          </div>
        )}
        <div className="px-3 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => animateToSlide(index - 1)}
              className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
              <span>السابقة</span>
            </button>
            <span className="px-2 text-xs font-mono-tabular font-bold text-white/85" aria-live="polite">
              {String(index + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
            </span>
            <button
              type="button"
              disabled={index >= totalSlides - 1}
              onClick={() => animateToSlide(index + 1)}
              className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-35 text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <span>التالية</span>
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!ready}
              onClick={replayCurrentSlide}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
              aria-label="إعادة حركة الشريحة الحالية"
              title="إعادة حركة الشريحة الحالية (R)"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span className="hidden xl:inline">إعادة الحركة</span>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-1.5 overflow-x-auto max-w-md" role="tablist" aria-label="الانتقال السريع بين الشرائح">
            {campaign.slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === index}
                aria-current={idx === index ? 'true' : undefined}
                aria-label={`الانتقال إلى الشريحة ${idx + 1}: ${s.title}`}
                onClick={() => animateToSlide(idx)}
                className={`h-2.5 rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                  idx === index ? 'w-8 bg-[#38BDF8]' : 'w-2.5 bg-white/30 hover:bg-white/60'
                }`}
                title={`شريحة ${idx + 1}: ${s.title}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={systemId}
              onChange={(e) => setSystemId(e.target.value as MotionShowSystemId)}
              aria-label="اختيار نظام العرض الثابت"
              className="min-h-[40px] rounded-lg bg-white/10 border border-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] max-w-[165px]"
            >
              {MOTION_SHOW_SYSTEMS.map((sys) => (
                <option key={sys.id} value={sys.id} className="text-[#0F172A]">
                  {sys.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setAutoPlay((p) => !p)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                autoPlay ? 'bg-[#10B981] text-[#050A14]' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {autoPlay ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>
                {autoPlay
                  ? 'إيقاف التشغيل التلقائي'
                  : musicOn || sfxOn
                    ? 'تشغيل تلقائي بالصوت'
                    : 'تشغيل تلقائي (صامت)'}
              </span>
            </button>
          </div>
        </div>
        <div className="hidden lg:flex items-center justify-center gap-4 px-4 pb-2 text-[11px] text-white/55 font-mono-tabular">
          <span>←/→ للتنقل</span>
          <span>Space للتشغيل التلقائي</span>
          <span>R إعادة الحركة</span>
          <span>N الملاحظات</span>
          <span>Esc إغلاق</span>
        </div>
      </div>
    </div>
  );
}
