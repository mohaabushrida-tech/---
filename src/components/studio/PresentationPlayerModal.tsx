import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FileDown,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  StickyNote,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  formatDurationClock,
  getCampaignStylePalette,
  resolveSlideDurationSec,
  resolveSlideMotionPreset,
  resolveSlideTransition,
  SLIDE_TRANSITIONS,
  type OfficialBrandMeta,
  type SlideTransitionId,
  type SocialCampaign,
} from '../../utils/socialCampaign';
import {
  drawMotionTransitionFrame,
  drawSlideHoldFrame,
  prerenderCampaignSlides,
} from '../../utils/socialMotionEngine';
import { playLiveTransitionSfx } from '../../utils/transitionAudioEngine';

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
  const slidesRef = useRef<HTMLCanvasElement[]>([]);
  const dimsRef = useRef<{ w: number; h: number }>({ w: 1280, h: 720 });
  const rafRef = useRef<number | null>(null);
  const animatingRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(initialSlideIndex);
  const [showNotes, setShowNotes] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [liveTransitionOverride, setLiveTransitionOverride] = useState<'auto' | SlideTransitionId>('auto');

  const palette = getCampaignStylePalette(campaign.styleId, campaign.accentOverride);
  const totalSlides = campaign.slides.length;
  const activeSlide = campaign.slides[index] ?? campaign.slides[0];
  const nextSlide = index < totalSlides - 1 ? campaign.slides[index + 1] : null;

  // Prerender crisp 16:9 slide canvases when opening
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setReady(false);
    setIndex(Math.min(initialSlideIndex, Math.max(0, totalSlides - 1)));
    setElapsedSec(0);
    setTimerPaused(false);
    setAutoPlay(false);

    (async () => {
      const { canvases, width, height } = await prerenderCampaignSlides(
        campaign,
        'slides_16_9',
        brand,
        0.8
      );
      if (cancelled) return;
      slidesRef.current = canvases;
      dimsRef.current = { w: width, h: height };
      const canvas = canvasRef.current;
      if (canvas && canvases.length > 0) {
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        const startIdx = Math.min(initialSlideIndex, canvases.length - 1);
        if (ctx) {
          drawSlideHoldFrame(ctx, width, height, canvases[startIdx], 0.5, startIdx, canvases.length, palette, false);
        }
      }
      setReady(true);
    })();

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [open, campaign, brand, initialSlideIndex, totalSlides, palette]);

  // Live presentation elapsed timer
  useEffect(() => {
    if (!open || timerPaused) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, timerPaused]);

  const animateToSlide = useCallback(
    (targetIdx: number) => {
      if (targetIdx < 0 || targetIdx >= totalSlides || targetIdx === index || animatingRef.current) return;
      const canvas = canvasRef.current;
      const fromC = slidesRef.current[index];
      const toC = slidesRef.current[targetIdx];
      if (!canvas || !fromC || !toC) {
        setIndex(targetIdx);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIndex(targetIdx);
        return;
      }

      const { w, h } = dimsRef.current;
      const transId =
        liveTransitionOverride === 'auto'
          ? resolveSlideTransition(campaign.slides[targetIdx], campaign)
          : liveTransitionOverride;
      const isPro = SLIDE_TRANSITIONS.find((t) => t.id === transId)?.group === 'pro';
      const motionPreset = resolveSlideMotionPreset(campaign.slides[targetIdx], campaign);
      if (sfxOn) playLiveTransitionSfx(transId, 0.72);
      const start = performance.now();
      const duration = isPro ? 860 : 580;
      animatingRef.current = true;
      setIndex(targetIdx);

      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        drawMotionTransitionFrame(ctx, w, h, fromC, toC, transId, p, palette);
        if (p < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          drawSlideHoldFrame(ctx, w, h, toC, 0.25, targetIdx, totalSlides, palette, false, motionPreset);
          animatingRef.current = false;
        }
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [index, totalSlides, campaign, palette, liveTransitionOverride, sfxOn]
  );

  // Auto-advance timer when autoPlay is enabled
  useEffect(() => {
    if (!open || !autoPlay || !ready) return;
    const holdMs = resolveSlideDurationSec(activeSlide, campaign) * 1000;
    const timer = window.setTimeout(() => {
      if (index < totalSlides - 1) {
        animateToSlide(index + 1);
      } else {
        setAutoPlay(false);
      }
    }, holdMs);
    return () => window.clearTimeout(timer);
  }, [open, autoPlay, ready, index, totalSlides, activeSlide, campaign, animateToSlide]);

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

  const activeTransMeta = SLIDE_TRANSITIONS.find(
    (t) => t.id === resolveSlideTransition(activeSlide, campaign)
  );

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
          {activeTransMeta && (
            <span className="hidden md:inline-block text-[11px] text-white/55 px-2 py-0.5 rounded bg-white/5">
              الانتقال: {activeTransMeta.label}
            </span>
          )}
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
            onClick={() => setSfxOn((p) => !p)}
            className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
              sfxOn ? 'bg-[#0284C7]/30 text-[#38BDF8]' : 'bg-white/5 text-white/45 hover:bg-white/10'
            }`}
            title={sfxOn ? 'كتم صوت الانتقالات' : 'تفعيل صوت الانتقالات'}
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
              جارٍ تجهيز الشرائح والانتقالات السينمائية...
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
                  انتقال: {SLIDE_TRANSITIONS.find((t) => t.id === resolveSlideTransition(nextSlide, campaign))?.label}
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

        {/* Slide quick jump pills */}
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
            value={liveTransitionOverride}
            onChange={(e) => setLiveTransitionOverride(e.target.value as 'auto' | SlideTransitionId)}
            aria-label="اختيار انتقال العرض المباشر"
            className="hidden sm:block rounded-lg bg-white/10 border border-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
          >
            <option value="auto" className="text-[#0F172A]">انتقال الشريحة التلقائي</option>
            <optgroup label="انتقالات احترافية (PRO)" className="text-[#0F172A]">
              {SLIDE_TRANSITIONS.filter((t) => t.group === 'pro').map((t) => (
                <option key={t.id} value={t.id}>★ {t.label}</option>
              ))}
            </optgroup>
            <optgroup label="انتقالات قياسية" className="text-[#0F172A]">
              {SLIDE_TRANSITIONS.filter((t) => t.group === 'classic').map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </optgroup>
          </select>
          <button
            type="button"
            onClick={() => setAutoPlay((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              autoPlay ? 'bg-[#10B981] text-[#050A14]' : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoPlay ? 'إيقاف التشغيل التلقائي' : 'تشغيل تلقائي بالانتقالات'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
