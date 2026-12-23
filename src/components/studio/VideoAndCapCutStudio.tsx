import {
  Clapperboard,
  Download,
  Film,
  Layers,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildAutoProTransitionSequence,
  formatDurationClock,
  getCampaignStylePalette,
  getTotalCampaignDurationSec,
  resolveSlideDurationSec,
  resolveSlideMotionPreset,
  resolveSlideTransition,
  SLIDE_MOTION_PRESETS,
  SLIDE_TRANSITIONS,
  type CampaignFormatId,
  type OfficialBrandMeta,
  type SlideMotionPresetId,
  type SlideTransitionId,
  type SocialCampaign,
} from '../../utils/socialCampaign';
import { exportCanvasSlideAsPng } from '../../utils/socialCanvasRenderer';
import {
  drawMotionTransitionFrame,
  drawSlideHoldFrame,
  exportAssembledBrandedVideo,
  exportCampaignMotionVideo,
  exportCapCutIntroVideo,
  exportCapCutLowerThirdVideo,
  exportCapCutOutroVideo,
  exportCapCutStingerVideo,
  prerenderCampaignSlides,
} from '../../utils/socialMotionEngine';
import {
  BUILT_IN_MUSIC_TRACKS,
  playLiveTransitionSfx,
  renderBuiltInMusicBuffer,
  type BuiltInMusicId,
} from '../../utils/transitionAudioEngine';

interface VideoAndCapCutStudioProps {
  campaign: SocialCampaign;
  brand: OfficialBrandMeta;
  onUpdateCampaign: (next: SocialCampaign) => void;
  onFeedback: (msg: string) => void;
}

type VideoSubTab = 'player' | 'capcut' | 'assembler';

export function VideoAndCapCutStudio({
  campaign,
  brand,
  onUpdateCampaign,
  onFeedback,
}: VideoAndCapCutStudioProps) {
  const [subTab, setSubTab] = useState<VideoSubTab>('player');
  const [aspect, setAspect] = useState<'9_16' | '16_9'>(
    campaign.formatId === 'slides_16_9' || campaign.formatId === 'x_post_16_9' ? '16_9' : '9_16'
  );
  const formatId: CampaignFormatId = aspect === '16_9' ? 'slides_16_9' : 'story_9_16';

  // Live Player State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderedRef = useRef<HTMLCanvasElement[]>([]);
  const dimsRef = useRef<{ w: number; h: number }>({ w: 720, h: 1280 });
  const rafRef = useRef<number | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const [slidesReady, setSlidesReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showStoryBar, setShowStoryBar] = useState(true);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [activeTimelineIdx, setActiveTimelineIdx] = useState(0);

  // Audio track shared across video export & assembler
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [builtInMusicId, setBuiltInMusicId] = useState<BuiltInMusicId>('tech_pulse');
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [audioVolume, setAudioVolume] = useState(0.7);
  const [samplingMusic, setSamplingMusic] = useState(false);
  const musicCtxRef = useRef<AudioContext | null>(null);
  const musicSrcRef = useRef<AudioBufferSourceNode | null>(null);

  // Export status
  const [busyLabel, setBusyLabel] = useState('');
  const [busyPct, setBusyPct] = useState<number | null>(null);

  // CapCut Asset Factory inputs
  const [lowerThirdName, setLowerThirdName] = useState(campaign.slides[0]?.speakerName || brand.unionName);
  const [lowerThirdRole, setLowerThirdRole] = useState(
    campaign.slides[0]?.speakerRole || `${brand.institutionLabel} — ${brand.universityLabel}`
  );

  // Multi-Clip Assembler State
  const [clips, setClips] = useState<File[]>([]);
  const [includeIntro, setIncludeIntro] = useState(true);
  const [includeOutro, setIncludeOutro] = useState(true);
  const [includeWatermark, setIncludeWatermark] = useState(true);

  const palette = useMemo(
    () => getCampaignStylePalette(campaign.styleId, campaign.accentOverride),
    [campaign.styleId, campaign.accentOverride]
  );

  const transitionDurationSec = 0.55;
  const timelineSegments = useMemo(() => {
    let cursor = 0;
    return campaign.slides.map((s, i) => {
      const dur = resolveSlideDurationSec(s, campaign);
      const start = cursor;
      cursor += dur;
      const transDur = i < campaign.slides.length - 1 ? transitionDurationSec : 0;
      const transStart = cursor;
      cursor += transDur;
      return { slide: s, idx: i, start, dur, transStart, transDur };
    });
  }, [campaign]);
  const totalSec = useMemo(
    () => timelineSegments[timelineSegments.length - 1]?.transStart + 0 || getTotalCampaignDurationSec(campaign),
    [timelineSegments, campaign]
  );
  const effectiveTotalSec = useMemo(() => {
    const last = timelineSegments[timelineSegments.length - 1];
    return last ? last.start + last.dur : 0;
  }, [timelineSegments]);

  // Pre-render campaign slides for live WYSIWYG canvas playback
  useEffect(() => {
    let cancelled = false;
    setSlidesReady(false);
    setIsPlaying(false);
    (async () => {
      const { canvases, width, height } = await prerenderCampaignSlides(
        campaign,
        formatId,
        brand,
        aspect === '16_9' ? 0.58 : 0.56
      );
      if (cancelled) return;
      renderedRef.current = canvases;
      dimsRef.current = { w: width, h: height };
      const c = canvasRef.current;
      if (c && canvases.length > 0) {
        c.width = width;
        c.height = height;
        const ctx = c.getContext('2d');
        if (ctx) {
          drawSlideHoldFrame(ctx, width, height, canvases[0], 0.2, 0, canvases.length, palette, showStoryBar);
        }
      }
      setPlayheadSec(0);
      setActiveTimelineIdx(0);
      setSlidesReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [campaign, formatId, aspect, brand, palette, showStoryBar]);

  // Manage audio preview object URL
  useEffect(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (audioFile) {
      const url = URL.createObjectURL(audioFile);
      audioUrlRef.current = url;
      if (audioPreviewRef.current) {
        audioPreviewRef.current.src = url;
        audioPreviewRef.current.volume = audioVolume;
      }
    }
    return () => {
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, [audioFile]);

  useEffect(() => {
    if (audioPreviewRef.current) audioPreviewRef.current.volume = audioVolume;
  }, [audioVolume]);

  // Draw frame for any playhead time
  const renderAtTime = (sec: number) => {
    const canvas = canvasRef.current;
    const slides = renderedRef.current;
    if (!canvas || slides.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { w, h } = dimsRef.current;

    for (let i = 0; i < timelineSegments.length; i++) {
      const seg = timelineSegments[i];
      if (sec <= seg.start + seg.dur || i === timelineSegments.length - 1) {
        const holdP = Math.max(0, Math.min(1, (sec - seg.start) / Math.max(0.1, seg.dur)));
        const preset = resolveSlideMotionPreset(campaign.slides[i], campaign);
        drawSlideHoldFrame(ctx, w, h, slides[i], holdP, i, slides.length, palette, showStoryBar, preset);
        if (activeTimelineIdx !== i) setActiveTimelineIdx(i);
        return;
      }
      if (i < timelineSegments.length - 1 && sec <= seg.transStart + seg.transDur) {
        const tp = Math.max(0, Math.min(1, (sec - seg.transStart) / Math.max(0.1, seg.transDur)));
        const transId = resolveSlideTransition(campaign.slides[i + 1], campaign);
        drawMotionTransitionFrame(ctx, w, h, slides[i], slides[i + 1], transId, tp, palette);
        if (activeTimelineIdx !== i + 1) setActiveTimelineIdx(i + 1);
        return;
      }
    }
  };

  // Real-time playback RAF loop
  useEffect(() => {
    if (!isPlaying || !slidesReady) {
      if (audioPreviewRef.current) audioPreviewRef.current.pause();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    const maxSec = Math.max(0.5, effectiveTotalSec || totalSec);
    const startWall = performance.now() - playheadSec * 1000;
    if (audioPreviewRef.current && audioFile) {
      audioPreviewRef.current.currentTime = playheadSec % (audioPreviewRef.current.duration || 30);
      audioPreviewRef.current.play().catch(() => {});
    }

    const tick = (now: number) => {
      const nextSec = (now - startWall) / 1000;
      if (nextSec >= maxSec) {
        renderAtTime(maxSec);
        setPlayheadSec(maxSec);
        setIsPlaying(false);
        return;
      }
      renderAtTime(nextSec);
      setPlayheadSec(nextSec);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, slidesReady, effectiveTotalSec, audioFile]);

  const handleTogglePlay = () => {
    if (!slidesReady) return;
    if (playheadSec >= effectiveTotalSec - 0.1) {
      setPlayheadSec(0);
      renderAtTime(0);
    }
    setIsPlaying((p) => !p);
  };

  const handleJumpToSlide = (idx: number) => {
    const seg = timelineSegments[idx];
    if (!seg) return;
    setIsPlaying(false);
    setPlayheadSec(seg.start + 0.15);
    setActiveTimelineIdx(idx);
    renderAtTime(seg.start + 0.15);
  };

  const updateSlideProp = (
    idx: number,
    patch: { transitionId?: SlideTransitionId; motionPreset?: SlideMotionPresetId; durationSec?: number }
  ) => {
    onUpdateCampaign({
      ...campaign,
      slides: campaign.slides.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
      updatedAt: new Date().toISOString(),
    });
  };

  const applyTransitionToAll = (t: SlideTransitionId) => {
    onUpdateCampaign({
      ...campaign,
      defaultTransition: t,
      slides: campaign.slides.map((s) => ({ ...s, transitionId: t })),
      updatedAt: new Date().toISOString(),
    });
    onFeedback(`تم تطبيق الانتقال على جميع الشرائح (${campaign.slides.length}).`);
  };

  const applyAutoProSequence = () => {
    const seq = buildAutoProTransitionSequence(campaign.slides.length);
    onUpdateCampaign({
      ...campaign,
      defaultTransition: 'itsu_morph',
      defaultMotionPreset: 'kinetic_entrance',
      slides: campaign.slides.map((s, i) => ({
        ...s,
        transitionId: seq[i],
        motionPreset: 'kinetic_entrance',
      })),
      updatedAt: new Date().toISOString(),
    });
    onFeedback('تم توزيع الانتقالات الاحترافية وحركات الدخول والخروج تلقائياً على جميع الشرائح.');
    previewTransitionNow('itsu_morph');
  };

  const previewTransitionNow = (transId: SlideTransitionId) => {
    const canvas = canvasRef.current;
    const slides = renderedRef.current;
    if (!canvas || slides.length < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setIsPlaying(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const fromIdx = activeTimelineIdx > 0 ? activeTimelineIdx - 1 : 0;
    const toIdx = activeTimelineIdx > 0 ? activeTimelineIdx : Math.min(1, slides.length - 1);
    const { w, h } = dimsRef.current;
    const duration = 880;
    const start = performance.now();

    if (sfxEnabled) playLiveTransitionSfx(transId, 0.72);
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      drawMotionTransitionFrame(ctx, w, h, slides[fromIdx], slides[toIdx], transId, p, palette);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        drawSlideHoldFrame(
          ctx,
          w,
          h,
          slides[toIdx],
          0.3,
          toIdx,
          slides.length,
          palette,
          showStoryBar,
          resolveSlideMotionPreset(campaign.slides[toIdx], campaign)
        );
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const stopMusicSample = () => {
    try { musicSrcRef.current?.stop(); } catch { /* ignore */ }
    musicSrcRef.current = null;
    if (musicCtxRef.current) {
      musicCtxRef.current.close().catch(() => {});
      musicCtxRef.current = null;
    }
    setSamplingMusic(false);
  };

  const toggleMusicSample = async () => {
    if (samplingMusic) {
      stopMusicSample();
      return;
    }
    if (builtInMusicId === 'none') return;
    setSamplingMusic(true);
    const buf = await renderBuiltInMusicBuffer(builtInMusicId, 10);
    if (!buf) {
      setSamplingMusic(false);
      return;
    }
    const ctx = new AudioContext();
    const gain = ctx.createGain();
    gain.gain.value = audioVolume * 0.75;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => setSamplingMusic(false);
    musicCtxRef.current = ctx;
    musicSrcRef.current = src;
    src.start();
  };

  useEffect(() => () => stopMusicSample(), []);

  const handleExportFullVideo = async () => {
    stopMusicSample();
    setIsPlaying(false);
    setBusyLabel('تجهيز محرك الفيديو...');
    setBusyPct(5);
    const res = await exportCampaignMotionVideo(campaign, {
      formatId,
      brand,
      audioFile,
      builtInMusicId,
      sfxEnabled,
      audioVolume,
      showStoryBar,
      onProgress: (label, pct) => {
        setBusyLabel(label);
        if (typeof pct === 'number') setBusyPct(pct);
      },
    });
    setBusyLabel('');
    setBusyPct(null);
    onFeedback(res.message);
  };

  const runAssetExport = async (task: () => Promise<{ ok: boolean; message: string }>) => {
    setBusyLabel('جارٍ توليد الأصل...');
    setBusyPct(null);
    const res = await task();
    setBusyLabel('');
    onFeedback(res.message);
  };

  const handleAddClips = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const picked = Array.from(files).filter((f) => f.type.startsWith('video/')).slice(0, 4 - clips.length);
    if (picked.length === 0) {
      onFeedback('اختر ملفات فيديو صالحة (MP4 أو WebM) بحد أقصى 4 مقاطع.');
      return;
    }
    setClips((prev) => [...prev, ...picked].slice(0, 4));
  };

  const handleAssemble = async () => {
    setBusyLabel('جارٍ دمج المقاطع...');
    setBusyPct(10);
    const res = await exportAssembledBrandedVideo(clips, campaign, {
      aspect,
      includeIntro,
      includeOutro,
      includeWatermark,
      lowerThirdText: lowerThirdName.trim(),
      lowerThirdRole: lowerThirdRole.trim(),
      audioFile,
      audioVolume,
      brand,
      onProgress: (label, pct) => {
        setBusyLabel(label);
        if (typeof pct === 'number') setBusyPct(pct);
      },
    });
    setBusyLabel('');
    setBusyPct(null);
    onFeedback(res.message);
  };

  const selectedSlide = campaign.slides[activeTimelineIdx] ?? campaign.slides[0];

  return (
    <div className="space-y-4">
      <audio ref={audioPreviewRef} className="hidden" loop />

      {/* Top Mode Sub-Tabs & Aspect Switch */}
      <div className="bg-white dark:bg-[#0F1B2E] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'player', label: 'مشغّل الحركة والانتقالات', icon: Play },
              { id: 'capcut', label: 'مصنع قوالب CapCut', icon: Sparkles },
              { id: 'assembler', label: 'دمج فيديوهات حية', icon: Scissors },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F172A] text-white dark:bg-[#0284C7]'
                    : 'bg-[#F1F5F9] dark:bg-[#0B1526] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E2E8F0] dark:hover:bg-[#16263F]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">المقاس:</span>
          <button
            type="button"
            onClick={() => setAspect('9_16')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              aspect === '9_16'
                ? 'bg-[#0284C7] text-white'
                : 'bg-[#F1F5F9] dark:bg-[#0B1526] text-[#475569] dark:text-[#CBD5E1]'
            }`}
          >
            9:16 ريلز
          </button>
          <button
            type="button"
            onClick={() => setAspect('16_9')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              aspect === '16_9'
                ? 'bg-[#0284C7] text-white'
                : 'bg-[#F1F5F9] dark:bg-[#0B1526] text-[#475569] dark:text-[#CBD5E1]'
            }`}
          >
            16:9 يوتيوب/عرض
          </button>
        </div>
      </div>

      {/* Busy Export Progress Banner */}
      {busyLabel && (
        <div className="rounded-xl bg-[#0F172A] text-white p-3.5 border border-[#0284C7]/40 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-2">
              <Clapperboard className="w-4 h-4 text-[#38BDF8] animate-pulse" />
              {busyLabel}
            </span>
            {busyPct !== null && <span className="font-mono-tabular text-[#34D399]">{busyPct}%</span>}
          </div>
          {busyPct !== null && (
            <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-[#10B981] to-[#38BDF8] transition-all duration-200"
                style={{ width: `${busyPct}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* ==================== SUB-TAB 1: LIVE MOTION PLAYER ==================== */}
      {subTab === 'player' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 bg-white dark:bg-[#0F1B2E] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-white flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-[#0284C7]" />
                <span>انتقال وتوقيت الشريحة ({activeTimelineIdx + 1})</span>
              </h3>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                شغّل المعاينة لمشاهدة الحركة الفعلية كما ستُصدّر في الفيديو تماماً.
              </p>
            </div>

            {/* Transition picker grouped into PRO & Classic */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#334155] dark:text-[#E2E8F0]">مكتبة الانتقالات (12 انتقالاً)</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={applyAutoProSequence}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-gradient-to-l from-[#10B981] to-[#0284C7] text-white text-[10px] font-extrabold cursor-pointer hover:brightness-110"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>توزيع احترافي تلقائي</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTransitionToAll(resolveSlideTransition(selectedSlide, campaign))}
                    className="text-[11px] font-bold text-[#0284C7] hover:underline cursor-pointer"
                  >
                    تطبيق على الكل
                  </button>
                </div>
              </div>

              {/* PRO Cinematic Choreography Transitions */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-[#059669] dark:text-[#34D399]">
                  <Sparkles className="w-3 h-3" />
                  <span>انتقالات احترافية سينمائية (PRO) — انقر للتجربة الفورية</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {SLIDE_TRANSITIONS.filter((t) => t.group === 'pro').map((tr) => {
                    const active = resolveSlideTransition(selectedSlide, campaign) === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          updateSlideProp(activeTimelineIdx, { transitionId: tr.id });
                          previewTransitionNow(tr.id);
                        }}
                        title={tr.hint}
                        className={`px-2.5 py-2 rounded-lg border text-right transition-all cursor-pointer ${
                          active
                            ? 'bg-gradient-to-l from-[#0F172A] to-[#0284C7] border-[#38BDF8] text-white shadow-sm'
                            : 'bg-[#F0F9FF]/60 dark:bg-[#0B1E36] border-[#BAE6FD] dark:border-[#1E3A5F] text-[#0F172A] dark:text-[#E2E8F0] hover:border-[#0284C7]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-extrabold truncate">{tr.label}</span>
                          <span className={`text-[8px] font-mono-tabular px-1 rounded shrink-0 ${active ? 'bg-[#34D399] text-[#05121D]' : 'bg-[#0284C7]/15 text-[#0284C7] dark:text-[#38BDF8]'}`}>
                            PRO
                          </span>
                        </div>
                        <div className={`text-[9px] truncate mt-0.5 ${active ? 'text-white/80' : 'text-[#64748B] dark:text-[#94A3B8]'}`}>
                          {tr.shortLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Classic Smooth Transitions */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                  انتقالات قياسية ناعمة
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {SLIDE_TRANSITIONS.filter((t) => t.group === 'classic').map((tr) => {
                    const active = resolveSlideTransition(selectedSlide, campaign) === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          updateSlideProp(activeTimelineIdx, { transitionId: tr.id });
                          previewTransitionNow(tr.id);
                        }}
                        title={tr.hint}
                        className={`px-2 py-1.5 rounded-lg border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0284C7] border-[#0284C7] text-white'
                            : 'bg-[#F8FAFC] dark:bg-[#0B1526] border-[#E2E8F0] dark:border-[#1E293B] text-[#0F172A] dark:text-[#E2E8F0]'
                        }`}
                      >
                        <div className="text-[11px] font-bold truncate">{tr.shortLabel}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Entrance & Exit Choreography Preset */}
              <div className="pt-1 space-y-1.5">
                <label className="block text-[11px] font-bold text-[#334155] dark:text-[#E2E8F0]">
                  حركة دخول وخروج القالب (Inside-Slide Motion)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {SLIDE_MOTION_PRESETS.map((mp) => {
                    const active = resolveSlideMotionPreset(selectedSlide, campaign) === mp.id;
                    return (
                      <button
                        key={mp.id}
                        type="button"
                        onClick={() => updateSlideProp(activeTimelineIdx, { motionPreset: mp.id })}
                        title={mp.hint}
                        className={`px-2.5 py-1.5 rounded-lg border text-right text-[11px] font-bold cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#0F172A] dark:bg-[#10B981] border-[#0F172A] dark:border-[#10B981] text-white dark:text-[#05121D]'
                            : 'bg-[#F8FAFC] dark:bg-[#0B1526] border-[#E2E8F0] dark:border-[#1E293B] text-[#334155] dark:text-[#CBD5E1]'
                        }`}
                      >
                        {mp.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Slide duration slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#334155] dark:text-[#E2E8F0]">مدة عرض الشريحة</span>
                <span className="font-mono-tabular font-bold text-[#0284C7]">
                  {resolveSlideDurationSec(selectedSlide, campaign).toFixed(1)} ثانية
                </span>
              </div>
              <input
                type="range"
                min={1.5}
                max={10}
                step={0.5}
                value={resolveSlideDurationSec(selectedSlide, campaign)}
                onChange={(e) => updateSlideProp(activeTimelineIdx, { durationSec: Number(e.target.value) })}
                className="w-full accent-[#0284C7]"
              />
            </div>

            {/* Built-in Pro Transition SFX & Music Bed Mixer */}
            <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0B1526] border border-[#E2E8F0] dark:border-[#1E293B] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A] dark:text-white inline-flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>موسيقى ومؤثرات الانتقالات الاحترافية</span>
                </span>
                {audioFile && (
                  <button
                    type="button"
                    onClick={() => setAudioFile(null)}
                    className="text-[11px] text-rose-500 font-bold cursor-pointer"
                  >
                    إزالة الملف
                  </button>
                )}
              </div>

              <label className="flex items-center gap-2 text-[11px] font-bold text-[#0369A1] dark:text-[#7DD3FC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sfxEnabled}
                  onChange={(e) => setSfxEnabled(e.target.checked)}
                  className="accent-[#0284C7]"
                />
                <span>تفعيل المؤثرات الصوتية الخاصة بكل انتقال احترافي (SFX)</span>
              </label>

              {/* Built-in Music Beds */}
              <div className="flex items-center gap-1.5">
                <select
                  value={builtInMusicId}
                  onChange={(e) => {
                    stopMusicSample();
                    setBuiltInMusicId(e.target.value as BuiltInMusicId);
                  }}
                  aria-label="اختيار موسيقى خلفية مدمجة"
                  className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F1B2E] px-2.5 py-2 text-xs font-bold text-[#0F172A] dark:text-white"
                >
                  {BUILT_IN_MUSIC_TRACKS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={builtInMusicId === 'none'}
                  onClick={() => void toggleMusicSample()}
                  className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-bold cursor-pointer shrink-0 disabled:opacity-40 ${
                    samplingMusic ? 'bg-rose-500 text-white' : 'bg-[#0284C7] text-white'
                  }`}
                >
                  {samplingMusic ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{samplingMusic ? 'إيقاف' : 'استماع'}</span>
                </button>
              </div>

              <label className="inline-flex items-center justify-center w-full gap-2 px-3 py-2 rounded-lg border border-dashed border-[#0284C7]/50 bg-white dark:bg-[#0F1B2E] text-xs font-bold text-[#0284C7] cursor-pointer hover:bg-[#F0F9FF] dark:hover:bg-[#13233B]">
                <Upload className="w-3.5 h-3.5" />
                <span className="truncate">{audioFile ? audioFile.name : 'أو ارفع ملف صوت خاص (MP3 / WAV / OGG)'}</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
                />
              </label>

              <div className="flex items-center gap-2 text-xs">
                <Volume2 className="w-3.5 h-3.5 text-[#64748B]" />
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={audioVolume}
                  onChange={(e) => setAudioVolume(Number(e.target.value))}
                  className="flex-1 accent-[#10B981]"
                />
                <span className="font-mono-tabular font-bold w-9 text-left">{Math.round(audioVolume * 100)}%</span>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={showStoryBar}
                onChange={(e) => setShowStoryBar(e.target.checked)}
                className="accent-[#0284C7]"
              />
              <span>إظهار شريط التقدّم العلوي (Story Progress Bar)</span>
            </label>

            <button
              type="button"
              disabled={Boolean(busyLabel)}
              onClick={handleExportFullVideo}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-l from-[#059669] to-[#0284C7] hover:brightness-110 disabled:opacity-50 text-white text-sm font-extrabold cursor-pointer shadow-sm"
            >
              <Film className="w-4 h-4" />
              <span>تصدير الفيديو الكامل بالانتقالات ({formatDurationClock(effectiveTotalSec)})</span>
            </button>
          </div>

          {/* Live Motion Canvas Stage + Timeline Strip */}
          <div className="lg:col-span-7 bg-[#091224] border border-[#1E293B] rounded-xl p-4 space-y-3 text-white">
            <div className="relative flex items-center justify-center min-h-[340px] max-h-[500px] rounded-lg bg-[#050A14] overflow-hidden p-3">
              {!slidesReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#050A14]/80 z-10 text-xs font-bold text-[#38BDF8]">
                  جارٍ تجهيز المعاينة الحية...
                </div>
              )}
              <canvas
                ref={canvasRef}
                className={`rounded-lg shadow-2xl ring-1 ring-white/15 ${
                  aspect === '16_9' ? 'w-full max-h-[440px] object-contain' : 'h-[420px] w-auto object-contain'
                }`}
              />
            </div>

            {/* Transport controls & scrubber */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'إيقاف' : 'تشغيل المعاينة'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setPlayheadSec(0);
                    renderAtTime(0);
                  }}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  title="إعادة من البداية"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, effectiveTotalSec)}
                  step={0.05}
                  value={Math.min(playheadSec, effectiveTotalSec)}
                  onChange={(e) => {
                    const sec = Number(e.target.value);
                    setIsPlaying(false);
                    setPlayheadSec(sec);
                    renderAtTime(sec);
                  }}
                  className="flex-1 accent-[#38BDF8]"
                />
                <span className="text-[11px] font-mono-tabular text-white/80 shrink-0">
                  {formatDurationClock(playheadSec)} / {formatDurationClock(effectiveTotalSec)}
                </span>
              </div>

              {/* Timeline Cards */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {campaign.slides.map((s, idx) => {
                  const active = idx === activeTimelineIdx;
                  const tr = SLIDE_TRANSITIONS.find((t) => t.id === resolveSlideTransition(s, campaign));
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleJumpToSlide(idx)}
                      className={`shrink-0 w-36 p-2 rounded-lg border text-right transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0284C7]/25 border-[#38BDF8] text-white'
                          : 'bg-white/5 border-white/10 text-white/75 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono-tabular mb-1">
                        <span className="font-bold text-[#38BDF8]">{String(idx + 1).padStart(2, '0')}</span>
                        <span>{resolveSlideDurationSec(s, campaign).toFixed(1)}s</span>
                      </div>
                      <div className="text-[11px] font-bold truncate">{s.title}</div>
                      <div className="text-[10px] text-[#34D399] mt-0.5 truncate">← {tr?.shortLabel}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB 2: CAPCUT / PREMIERE ASSETS FACTORY ==================== */}
      {subTab === 'capcut' && (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#F0F9FF] dark:bg-[#0B1E36] border border-[#BAE6FD] dark:border-[#1E3A5F] p-3.5 text-xs text-[#0C4A6E] dark:text-[#BAE6FD] leading-relaxed">
            <strong>كيف تستخدم قوالب CapCut في 3 ثوانٍ؟</strong> نزّل أي أصل بخلفية خضراء (<strong>Chroma Key</strong>) ثم في CapCut أو Premiere اختر طبقة الفيديو ← <em>إزالة الخلفية / Chroma Key</em> ← انقر على اللون الأخضر لإظهار الهوية الرسمية الصافية فوق أي تصوير حي!
          </div>

          {/* Lower-third customizer */}
          <div className="bg-white dark:bg-[#0F1B2E] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-bold text-[#334155] dark:text-[#E2E8F0]">الاسم داخل الشريط السفلي (Lower-Third)</span>
              <input
                type="text"
                value={lowerThirdName}
                onChange={(e) => setLowerThirdName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1526] text-[#0F172A] dark:text-white"
                placeholder="مثال: د. أحمد سالم"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-bold text-[#334155] dark:text-[#E2E8F0]">الصفة / عنوان الفقرة</span>
              <input
                type="text"
                value={lowerThirdRole}
                onChange={(e) => setLowerThirdRole(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1526] text-[#0F172A] dark:text-white"
                placeholder="مثال: رئيس اللجنة العلمية — ITSU"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              {
                title: 'مقدمة رسمية متحركة (Intro)',
                desc: 'فيديو 3.8 ثانية بشعار ITSU الأصلي وعنوان الحملة وتاريخها.',
                badge: aspect === '16_9' ? '16:9 HD' : '9:16 Reels',
                onClick: () => runAssetExport(() => exportCapCutIntroVideo(campaign, { aspect, brand, onProgress: setBusyLabel })),
              },
              {
                title: 'خاتمة رسمية بـ QR (Outro)',
                desc: 'فيديو 3.8 ثانية بالشعار الأصلي ورمز QR والرابط الرسمي.',
                badge: aspect === '16_9' ? '16:9 HD' : '9:16 Reels',
                onClick: () => runAssetExport(() => exportCapCutOutroVideo(campaign, { aspect, brand, onProgress: setBusyLabel })),
              },
              {
                title: 'شريط تعريف متحرك (Lower-Third)',
                desc: 'خلفية خضراء Chroma Key جاهزة لـ CapCut بالاسم والصفة أعلاه.',
                badge: 'Chroma Key',
                onClick: () =>
                  runAssetExport(() =>
                    exportCapCutLowerThirdVideo({
                      speakerName: lowerThirdName,
                      speakerRole: lowerThirdRole,
                      aspect,
                      styleId: campaign.styleId,
                      accentOverride: campaign.accentOverride,
                      brand,
                      onProgress: setBusyLabel,
                    })
                  ),
              },
              {
                title: 'فاصل انتقال بالشعار (Stinger)',
                desc: 'مسح قطري سينمائي بألوان الاتحاد وشعار ITSU لربط لقطتين.',
                badge: 'Chroma Key',
                onClick: () =>
                  runAssetExport(() =>
                    exportCapCutStingerVideo({
                      aspect,
                      styleId: campaign.styleId,
                      accentOverride: campaign.accentOverride,
                      onProgress: setBusyLabel,
                    })
                  ),
              },
              {
                title: 'إطار شفاف علوي/سفلي (PNG)',
                desc: 'طبقة PNG شفافة تركب مباشرة فوق أي فيديو في تلفونك.',
                badge: 'PNG شفاف',
                onClick: async () => {
                  const ok = await exportCanvasSlideAsPng(
                    campaign,
                    0,
                    `ITSU-Overlay-${aspect}`,
                    brand,
                    'video_overlay'
                  );
                  onFeedback(ok ? 'تم تنزيل الإطار الشفاف PNG بنجاح.' : 'تعذّر تنزيل الإطار الشفاف.');
                },
              },
            ].map((asset) => (
              <div
                key={asset.title}
                className="bg-white dark:bg-[#0F1B2E] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-extrabold text-[#0F172A] dark:text-white">{asset.title}</div>
                  <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded bg-[#0284C7]/15 text-[#0284C7] dark:text-[#38BDF8]">
                    {asset.badge}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed flex-1">{asset.desc}</p>
                <button
                  type="button"
                  disabled={Boolean(busyLabel)}
                  onClick={asset.onClick}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#0284C7] dark:hover:bg-[#0369A1] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>توليد وتنزيل</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB 3: QUICK MULTI-CLIP ASSEMBLER ==================== */}
      {subTab === 'assembler' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white dark:bg-[#0F1B2E] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#0284C7]" />
                <span>مقاطع الفيديو المراد دمجها ({clips.length} / 4)</span>
              </h3>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer">
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة مقاطع</span>
                <input
                  type="file"
                  accept="video/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleAddClips(e.target.files)}
                />
              </label>
            </div>

            {clips.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-[#CBD5E1] dark:border-[#334155] p-8 text-center space-y-2">
                <Film className="w-8 h-8 mx-auto text-[#94A3B8]" />
                <div className="text-sm font-bold text-[#334155] dark:text-[#E2E8F0]">
                  ارفع من 1 إلى 4 مقاطع فيديو قصيرة لدمجها بالهوية الرسمية
                </div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  مثالي لإعلانات الفعاليات والتغطيات السريعة (حتى 30 ثانية لكل مقطع). للتعديلات الاحترافية الطويلة استخدم تبويب <strong>مصنع قوالب CapCut</strong>.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {clips.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0B1526] border border-[#E2E8F0] dark:border-[#1E293B]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded bg-[#0284C7]/15 text-[#0284C7] text-xs font-mono-tabular font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0F172A] dark:text-white truncate">{file.name}</div>
                        <div className="text-[10px] text-[#64748B] font-mono-tabular">
                          {(file.size / (1024 * 1024)).toFixed(1)} MB
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setClips((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#0F1B2E] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-white">خيارات الإخراج التلقائي</h3>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={includeIntro} onChange={(e) => setIncludeIntro(e.target.checked)} className="accent-[#0284C7]" />
              <span>إضافة مقدمة رسمية متحركة (Intro)</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={includeWatermark} onChange={(e) => setIncludeWatermark(e.target.checked)} className="accent-[#0284C7]" />
              <span>إضافة شعار الاتحاد كعلامة مائية في الزاوية</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={includeOutro} onChange={(e) => setIncludeOutro(e.target.checked)} className="accent-[#0284C7]" />
              <span>إضافة خاتمة رسمية برمز QR (Outro)</span>
            </label>
            <label className="space-y-1 text-xs block pt-1">
              <span className="font-bold text-[#334155] dark:text-[#E2E8F0]">شريط اسم اختياري فوق المقطع الأول</span>
              <input
                type="text"
                value={lowerThirdName}
                onChange={(e) => setLowerThirdName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1526]"
                placeholder="اتركه فارغاً للإخفاء"
              />
            </label>
            <button
              type="button"
              disabled={clips.length === 0 || Boolean(busyLabel)}
              onClick={handleAssemble}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-l from-[#059669] to-[#0284C7] hover:brightness-110 disabled:opacity-50 text-white text-sm font-extrabold cursor-pointer"
            >
              <Clapperboard className="w-4 h-4" />
              <span>دمج وتنزيل فيديو واحد بالهوية</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
