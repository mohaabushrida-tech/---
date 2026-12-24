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
} from '../../utils/elementMotionEngine';
import {
  buildChoreographyTimeline,
  getMotionShowSystem,
  MOTION_SHOW_SYSTEMS,
  type MotionShowSystemId,
} from '../../utils/motionChoreography';
import {
  formatDurationClock,
  resolveSlideDurationSec,
  type OfficialBrandMeta,
  type SocialCampaign,
} from '../../utils/socialCampaign';
import {
  playLiveShowHandOffSfx,
  renderBuiltInMusicBuffer,
} from '../../utils/transitionAudioEngine';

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

  // Auto-advance timer when autoPlay is enabled
  useEffect(() => {
    if (!open || !autoPlay || !ready) return;
    const holdMs =
      resolveSlideDurationSec(activeSlide, { defaultDurationSec: activeSystem.defaultHoldSec }) * 1000;
    const timer = window.setTimeout(() => {
      if (index < totalSlides - 1) animateToSlide(index + 1);
      else setAutoPlay(false);
    }, holdMs);
    return () => window.clearTimeout(timer);
  }, [open, autoPlay, ready, index, totalSlides, activeSlide, activeSystem.defaultHoldSec, animateToSlide]);

  // Keyboard navigation (RTL: ArrowLeft = Next, ArrowRight = Prev)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') animateToSlide(Math.min(totalSlides - 1, index + 1));
      else if (e.key === 'ArrowRight') animateToSlide(Math.max(0, index - 1));
      else if (e.key === ' ') {
        e.preventDefault();
        setAutoPlay((p) => !p);
      } else if (e.key === 'n' || e.key === 'N') {
        setShowNotes((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, index, totalSlides, animateToSlide, onClose]);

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

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTimerPaused((p) => !p)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-mono-tabular text-white/90 cursor-pointer"
            title="إيقاف/استئناف المؤقّت"
          >
            <Clock className="w-3.5 h-3.5 text-[#34D399]" />
            <span>{formatDurationClock(elapsedSec)}</span>
          </button>
          <button
            type="button"
            onClick={() => setMusicOn((p) => !p)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              musicOn ? 'bg-[#10B981]/30 text-[#6EE7B7]' : 'bg-white/5 text-white/60 hover:bg-white/10'
            }`}
            title="تشغيل موسيقى النظام الخاصة"
          >
            <Music className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{musicOn ? 'الموسيقى تعمل' : 'موسيقى'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSfxOn((p) => !p)}
            className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
              sfxOn ? 'bg-[#0284C7]/30 text-[#38BDF8]' : 'bg-white/5 text-white/45 hover:bg-white/10'
            }`}
            title={sfxOn ? 'كتم صوت حركة العناصر' : 'تفعيل صوت حركة العناصر'}
          >
            {sfxOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setElapsedSec(0)}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/75 cursor-pointer"
            title="تصفير المؤقّت"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowNotes((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              showNotes ? 'bg-[#10B981]/25 text-[#6EE7B7] border border-[#10B981]/40' : 'bg-white/5 text-white/75 hover:bg-white/10'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ملاحظات المتحدث</span>
          </button>
          {onExportPptx && (
            <button
              type="button"
              onClick={onExportPptx}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>PPTX</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-500/80 text-white cursor-pointer transition-colors"
            aria-label="إغلاق العرض"
          >
            <X className="w-4 h-4" />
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

      {/* Bottom Controls */}
      <div className="px-4 py-3 border-t border-white/10 bg-[#091224]/95 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => animateToSlide(index - 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-xs font-bold cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>السابقة</span>
          </button>
          <span className="px-2.5 text-xs font-mono-tabular font-bold text-white/85">
            {String(index + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
          </span>
          <button
            type="button"
            disabled={index >= totalSlides - 1}
            onClick={() => animateToSlide(index + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-35 text-xs font-bold cursor-pointer"
          >
            <span>التالية</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden md:flex items-center gap-1.5 overflow-x-auto max-w-md">
          {campaign.slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => animateToSlide(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === index ? 'w-8 bg-[#38BDF8]' : 'w-2 bg-white/25 hover:bg-white/50'
              }`}
              title={`شريحة ${idx + 1}: ${s.title}`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={systemId}
            onChange={(e) => setSystemId(e.target.value as MotionShowSystemId)}
            aria-label="اختيار نظام العرض الثابت"
            className="hidden sm:block rounded-lg bg-white/10 border border-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              autoPlay ? 'bg-[#10B981] text-[#050A14]' : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoPlay ? 'إيقاف التشغيل التلقائي' : 'تشغيل تلقائي بالصوت'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
