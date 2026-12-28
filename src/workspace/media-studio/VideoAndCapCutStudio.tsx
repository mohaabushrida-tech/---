/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: VideoAndCapCutStudio
 */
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
  exportChoreographedMotionVideo,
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
  getCampaignFormatMeta,
  resolveSlideDurationSec,
  type CampaignFormatId,
  type OfficialBrandMeta,
  type SocialCampaign,
} from '../../utils/media/socialCampaign';
import { exportCanvasSlideAsPng } from '../../utils/media/socialCanvasRenderer';
import {
  exportAssembledBrandedVideo,
  exportCapCutIntroVideo,
  exportCapCutLowerThirdVideo,
  exportCapCutOutroVideo,
  exportCapCutStingerVideo,
} from '../../utils/motion/socialMotionEngine';
import {
  BUILT_IN_MUSIC_TRACKS,
  playLiveShowHandOffSfx,
  renderBuiltInMusicBuffer,
  type BuiltInMusicId,
} from '../../utils/motion/transitionAudioEngine';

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
  const formatMeta = getCampaignFormatMeta(formatId);

  const activeSystemId: MotionShowSystemId = campaign.motionSystemId ?? 'magic_morph';
  const activeSystem = useMemo(() => getMotionShowSystem(activeSystemId), [activeSystemId]);

  // Live Choreography Stage Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<ChoreoAssetBundle | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFiredTransIdxRef = useRef<number>(-1);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const musicCtxRef = useRef<AudioContext | null>(null);
  const musicSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const playbackMusicCtxRef = useRef<AudioContext | null>(null);
  const playbackMusicSrcRef = useRef<AudioBufferSourceNode | null>(null);

  const [assetsReady, setAssetsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showStoryBar, setShowStoryBar] = useState(true);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [activeTimelineIdx, setActiveTimelineIdx] = useState(0);

  // Music & SFX state (defaults to the active Show System's dedicated soundtrack!)
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [musicId, setMusicId] = useState<BuiltInMusicId>(activeSystem.musicId);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [audioVolume, setAudioVolume] = useState(0.72);
  const [samplingMusic, setSamplingMusic] = useState(false);

  // Sync music selector when user switches show system (unless custom uploaded audio exists)
  useEffect(() => {
    setMusicId(activeSystem.musicId);
  }, [activeSystem.musicId]);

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

  const stageScale = aspect === '16_9' ? 0.56 : 0.56;
  const stageW = Math.round(formatMeta.width * stageScale);
  const stageH = Math.round(formatMeta.height * stageScale);

  const { segments, totalSec } = useMemo(() => {
    const durations = campaign.slides.map((s) =>
      resolveSlideDurationSec(s, { defaultDurationSec: activeSystem.defaultHoldSec })
    );
    return buildChoreographyTimeline(durations, activeSystem.transitionSec);
  }, [campaign.slides, activeSystem.defaultHoldSec, activeSystem.transitionSec]);

  // Draw any exact timestamp frame via the TRUE element-level choreography engine
  const drawAtTime = (sec: number, globalSec = sec) => {
    const canvas = canvasRef.current;
    const assets = assetsRef.current;
    if (!canvas || !assets) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (canvas.width !== stageW || canvas.height !== stageH) {
      canvas.width = stageW;
      canvas.height = stageH;
    }
    const res = renderChoreographedFrame({
      ctx,
      w: stageW,
      h: stageH,
      campaign,
      systemId: activeSystem.id,
      brand,
      assets,
      timeSec: sec,
      globalSec,
      showStoryBar,
      segments,
    });
    if (res.activeSlideIndex !== activeTimelineIdx) {
      setActiveTimelineIdx(res.activeSlideIndex);
    }
  };

  // Preload official authentic logo SVG, slide images, QR codes & fonts
  useEffect(() => {
    let cancelled = false;
    setAssetsReady(false);
    setIsPlaying(false);
    (async () => {
      const bundle = await preloadChoreoAssets(campaign);
      if (cancelled) return;
      assetsRef.current = bundle;
      setAssetsReady(true);
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = stageW;
        canvas.height = stageH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderChoreographedFrame({
            ctx,
            w: stageW,
            h: stageH,
            campaign,
            systemId: activeSystem.id,
            brand,
            assets: bundle,
            timeSec: Math.min(0.65, playheadSec || 0.65),
            globalSec: 0.65,
            showStoryBar,
            segments,
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [campaign, formatId, aspect, brand, activeSystem.id]);

  // Clamp activeTimelineIdx if slides count shrinks
  useEffect(() => {
    if (activeTimelineIdx >= campaign.slides.length) {
      setActiveTimelineIdx(Math.max(0, campaign.slides.length - 1));
    }
  }, [campaign.slides.length, activeTimelineIdx]);

  // Redraw when visual options or slide durations change while paused
  useEffect(() => {
    if (!assetsReady || isPlaying) return;
    drawAtTime(playheadSec || 0.9, playheadSec || 0.9);
  }, [showStoryBar, activeSystem.id, stageW, stageH, assetsReady, segments]);

  // Manage uploaded audio object URL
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

  const stopPlaybackMusic = () => {
    try {
      playbackMusicSrcRef.current?.stop();
    } catch {
      // ignore
    }
    playbackMusicSrcRef.current = null;
    if (playbackMusicCtxRef.current) {
      playbackMusicCtxRef.current.close().catch(() => {});
      playbackMusicCtxRef.current = null;
    }
  };

  const stopMusicSample = () => {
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
    setSamplingMusic(false);
  };

  // Real-time 60fps element-choreography playback loop WITH synced music & hand-off SFX
  useEffect(() => {
    if (!isPlaying || !assetsReady) {
      if (audioPreviewRef.current) audioPreviewRef.current.pause();
      stopPlaybackMusic();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    stopMusicSample();
    const maxSec = Math.max(0.5, totalSec);
    const startWall = performance.now() - playheadSec * 1000;
    lastFiredTransIdxRef.current = -1;

    // Start uploaded audio OR built-in dedicated system music bed
    if (audioFile && audioPreviewRef.current) {
      audioPreviewRef.current.currentTime = playheadSec % (audioPreviewRef.current.duration || 30);
      audioPreviewRef.current.play().catch(() => {});
    } else if (musicId !== 'none') {
      (async () => {
        const buf = await renderBuiltInMusicBuffer(musicId, Math.max(14, Math.ceil(totalSec)));
        if (!buf) return;
        const ctx = new AudioContext();
        const gain = ctx.createGain();
        gain.gain.value = audioVolume * 0.65;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(gain);
        gain.connect(ctx.destination);
        playbackMusicCtxRef.current = ctx;
        playbackMusicSrcRef.current = src;
        src.start(0, playheadSec % buf.duration);
      })();
    }

    if (sfxEnabled && playheadSec < 0.3) {
      playLiveShowHandOffSfx(activeSystem.id, 0.58);
    }

    const tick = (now: number) => {
      const nextSec = (now - startWall) / 1000;

      // Trigger synchronized element hand-off SFX right at each boundary exit!
      if (sfxEnabled) {
        for (let i = 0; i < segments.length - 1; i++) {
          const bStart = segments[i].endHoldSec;
          if (nextSec >= bStart && nextSec < bStart + 0.12 && lastFiredTransIdxRef.current !== i) {
            lastFiredTransIdxRef.current = i;
            playLiveShowHandOffSfx(activeSystem.id, 0.68);
          }
        }
      }

      if (nextSec >= maxSec) {
        drawAtTime(maxSec, maxSec);
        setPlayheadSec(maxSec);
        setIsPlaying(false);
        return;
      }
      drawAtTime(nextSec, nextSec);
      setPlayheadSec(nextSec);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopPlaybackMusic();
    };
  }, [isPlaying, assetsReady, totalSec, activeSystem.id, musicId, audioFile, sfxEnabled]);

  useEffect(() => {
    return () => {
      stopMusicSample();
      stopPlaybackMusic();
    };
  }, []);

  const handleSelectShowSystem = (sysId: MotionShowSystemId, applyRecommendedPalette = false) => {
    const sys = getMotionShowSystem(sysId);
    stopMusicSample();
    setMusicId(sys.musicId);
    onUpdateCampaign({
      ...campaign,
      motionSystemId: sys.id,
      ...(applyRecommendedPalette ? { styleId: sys.recommendedStyleId } : {}),
      updatedAt: new Date().toISOString(),
    });
    // Build fresh segments for the NEW system so timing/morph matches instantly!
    const sysDurations = campaign.slides.map((s) =>
      resolveSlideDurationSec(s, { defaultDurationSec: sys.defaultHoldSec })
    );
    const sysSegments = buildChoreographyTimeline(sysDurations, sys.transitionSec).segments;

    // Jump immediately into a live preview of the overlapping element hand-off!
    if (assetsRef.current && canvasRef.current) {
      setIsPlaying(false);
      if (sfxEnabled) playLiveShowHandOffSfx(sys.id, 0.68);
      const startTime = sysSegments.length > 1 ? Math.max(0, sysSegments[0].endHoldSec - 0.1) : 0;
      const demoSpan = sysSegments.length > 1 ? sys.transitionSec + 0.65 : 1.0;
      const wallStart = performance.now();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      const step = (now: number) => {
        const dt = (now - wallStart) / 1000;
        const simSec = startTime + Math.min(demoSpan, dt);
        const canvas = canvasRef.current;
        const assets = assetsRef.current;
        if (canvas && assets) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            renderChoreographedFrame({
              ctx,
              w: stageW,
              h: stageH,
              campaign: {
                ...campaign,
                motionSystemId: sys.id,
                ...(applyRecommendedPalette ? { styleId: sys.recommendedStyleId } : {}),
              },
              systemId: sys.id,
              brand,
              assets,
              timeSec: simSec,
              globalSec: simSec,
              showStoryBar,
              segments: sysSegments,
            });
          }
        }
        setPlayheadSec(simSec);
        if (dt < demoSpan) {
          rafRef.current = requestAnimationFrame(step);
        }
      };
      rafRef.current = requestAnimationFrame(step);
    }
    onFeedback(`تم تفعيل نظام «${sys.name}» مع موسيقاه الخاصة وحركة العناصر المستقلة.`);
  };

  const handleTogglePlay = () => {
    if (!assetsReady) return;
    if (playheadSec >= totalSec - 0.12) {
      setPlayheadSec(0);
      drawAtTime(0, 0);
    }
    setIsPlaying((p) => !p);
  };

  const handleJumpToSlide = (idx: number) => {
    const seg = segments[idx];
    if (!seg) return;
    setIsPlaying(false);
    const targetSec = idx === 0 ? 0.65 : seg.startSec + 0.4;
    setPlayheadSec(targetSec);
    setActiveTimelineIdx(idx);
    drawAtTime(targetSec, targetSec);
  };

  const handlePreviewHandOff = () => {
    if (!assetsReady || segments.length === 0) return;
    handleSelectShowSystem(activeSystem.id, false);
  };

  const toggleMusicSample = async () => {
    if (samplingMusic) {
      stopMusicSample();
      return;
    }
    if (musicId === 'none') return;
    setIsPlaying(false);
    setSamplingMusic(true);
    const buf = await renderBuiltInMusicBuffer(musicId, 12);
    if (!buf) {
      setSamplingMusic(false);
      return;
    }
    const ctx = new AudioContext();
    const gain = ctx.createGain();
    gain.gain.value = audioVolume * 0.72;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => setSamplingMusic(false);
    musicCtxRef.current = ctx;
    musicSrcRef.current = src;
    src.start();
  };

  const updateSlideDuration = (idx: number, durationSec: number) => {
    onUpdateCampaign({
      ...campaign,
      slides: campaign.slides.map((s, i) => (i === idx ? { ...s, durationSec } : s)),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleExportFullVideo = async () => {
    stopMusicSample();
    setIsPlaying(false);
    setBusyLabel(`تجهيز فيديو «${activeSystem.name}»...`);
    setBusyPct(5);
    const res = await exportChoreographedMotionVideo(campaign, {
      formatId,
      systemId: activeSystem.id,
      brand,
      audioFile,
      musicId,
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
    const picked = Array.from(files)
      .filter((f) => f.type.startsWith('video/'))
      .slice(0, 4 - clips.length);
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
              { id: 'player', label: 'أنظمة العرض المتحرك (5)', icon: Sparkles },
              { id: 'capcut', label: 'مصنع قوالب CapCut', icon: Wand2 },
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

      {/* ==================== SUB-TAB 1: 5 FIXED PRO SHOW SYSTEMS & LIVE CHOREOGRAPHY ==================== */}
      {subTab === 'player' && (
        <div className="space-y-4">
          {/* Fixed 5 Pro Show Systems Bar */}
          <div className="bg-white dark:bg-[#0F1B2E] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-white">
                  اختر نظام العرض الثابت — حركة عناصر مستقلة وموسيقى خاصة
                </h3>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  يبقى الشعار والهوية والخلفية ثابتين ومتحركين بنعومة، بينما العناوين والبطاقات والأرقام تدخل وتخرج من الجانب واحدة تلو الأخرى.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePreviewHandOff}
                disabled={!assetsReady}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:brightness-110 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#34D399] dark:text-white" />
                <span>تجربة تبديل العناصر الآن</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {MOTION_SHOW_SYSTEMS.map((sys) => {
                const active = sys.id === activeSystem.id;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => handleSelectShowSystem(sys.id, false)}
                    className={`rounded-xl p-3 border text-right transition-all cursor-pointer flex flex-col gap-1.5 ${
                      active
                        ? 'bg-[#0F172A] border-[#38BDF8] text-white shadow-md ring-1 ring-[#38BDF8]/40'
                        : 'bg-[#F8FAFC] dark:bg-[#0B1526] border-[#E2E8F0] dark:border-[#1E293B] text-[#0F172A] dark:text-[#E2E8F0] hover:border-[#0284C7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: sys.accentHex }}
                      />
                      <span
                        className={`text-[10px] font-mono-tabular font-bold px-1.5 py-0.5 rounded ${
                          active
                            ? 'bg-[#34D399]/20 text-[#34D399]'
                            : 'bg-[#0284C7]/10 text-[#0284C7] dark:text-[#38BDF8]'
                        }`}
                      >
                        {sys.shortName}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold leading-snug">{sys.name}</div>
                    <div
                      className={`text-[10px] leading-relaxed ${
                        active ? 'text-white/75' : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      {sys.tagline}
                    </div>
                    <div
                      className={`mt-auto pt-1.5 border-t flex items-center gap-1 text-[10px] font-bold ${
                        active
                          ? 'border-white/10 text-[#7DD3FC]'
                          : 'border-[#E2E8F0] dark:border-[#1E293B] text-[#059669] dark:text-[#34D399]'
                      }`}
                    >
                      <Music className="w-3 h-3 shrink-0" />
                      <span className="truncate">{sys.musicLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Controls Column */}
            <div className="lg:col-span-5 bg-white dark:bg-[#0F1B2E] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#0F172A] dark:text-white">
                    إعدادات النظام النشط: {activeSystem.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectShowSystem(activeSystem.id, true)}
                    className="text-[11px] font-bold text-[#0284C7] hover:underline cursor-pointer"
                  >
                    تطبيق الألوان المقترحة
                  </button>
                </div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  الأفضل لـ: {activeSystem.bestFor}
                </p>
              </div>

              {/* Slide duration slider */}
              <div className="space-y-1.5 pt-1 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#334155] dark:text-[#E2E8F0]">
                    مدة عرض الشريحة ({activeTimelineIdx + 1})
                  </span>
                  <span className="font-mono-tabular font-bold text-[#0284C7]">
                    {resolveSlideDurationSec(selectedSlide, { defaultDurationSec: activeSystem.defaultHoldSec }).toFixed(1)} ثانية
                  </span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={10}
                  step={0.5}
                  value={resolveSlideDurationSec(selectedSlide, { defaultDurationSec: activeSystem.defaultHoldSec })}
                  onChange={(e) => updateSlideDuration(activeTimelineIdx, Number(e.target.value))}
                  className="w-full accent-[#0284C7]"
                />
              </div>

              {/* Dedicated System Music & Element SFX Mixer */}
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0B1526] border border-[#E2E8F0] dark:border-[#1E293B] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-white inline-flex items-center gap-1.5">
                    <Music className="w-3.5 h-3.5 text-[#10B981]" />
                    <span>الموسيقى الخاصة والمؤثرات الصوتية</span>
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
                  <span>تفعيل أصوات دخول وخروج العناصر تلقائياً (SFX)</span>
                </label>

                <div className="flex items-center gap-1.5">
                  <select
                    value={musicId}
                    onChange={(e) => {
                      stopMusicSample();
                      setMusicId(e.target.value as BuiltInMusicId);
                    }}
                    aria-label="اختيار موسيقى نظام العرض"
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
                    disabled={musicId === 'none'}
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
                  <span className="truncate">
                    {audioFile ? audioFile.name : 'أو ارفع موسيقى خاصة (MP3 / WAV / OGG)'}
                  </span>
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
                  <span className="font-mono-tabular font-bold w-9 text-left">
                    {Math.round(audioVolume * 100)}%
                  </span>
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
                <span>تصدير الفيديو بحركة العناصر ({formatDurationClock(totalSec)})</span>
              </button>
            </div>

            {/* Live Choreography Stage + Timeline */}
            <div className="lg:col-span-7 bg-[#091224] border border-[#1E293B] rounded-xl p-4 space-y-3 text-white">
              <div className="relative flex items-center justify-center min-h-[340px] max-h-[500px] rounded-lg bg-[#050A14] overflow-hidden p-3">
                {!assetsReady && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#050A14]/80 z-10 text-xs font-bold text-[#38BDF8]">
                    جارٍ تجهيز الشعار الأصلي وعناصر الحركة...
                  </div>
                )}
                <canvas
                  ref={canvasRef}
                  data-testid="motion-stage-canvas"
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
                    <span>{isPlaying ? 'إيقاف' : 'تشغيل بالصوت والحركة'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setPlayheadSec(0);
                      drawAtTime(0, 0);
                    }}
                    className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    aria-label="إعادة التشغيل من البداية"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, totalSec)}
                    step={0.04}
                    value={Math.min(playheadSec, totalSec)}
                    aria-label="شريط تقديم المعاينة الزمنية"
                    onChange={(e) => {
                      const sec = Number(e.target.value);
                      setIsPlaying(false);
                      setPlayheadSec(sec);
                      drawAtTime(sec, sec);
                    }}
                    className="flex-1 accent-[#38BDF8]"
                  />
                  <span className="text-[11px] font-mono-tabular text-white/80 shrink-0">
                    {formatDurationClock(playheadSec)} / {formatDurationClock(totalSec)}
                  </span>
                </div>

                {/* Timeline Cards */}
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {campaign.slides.map((s, idx) => {
                    const active = idx === activeTimelineIdx;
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
                          <span>
                            {resolveSlideDurationSec(s, { defaultDurationSec: activeSystem.defaultHoldSec }).toFixed(1)}s
                          </span>
                        </div>
                        <div className="text-[11px] font-bold truncate">{s.title}</div>
                        <div className="text-[10px] text-[#34D399] mt-0.5 truncate">
                          {activeSystem.shortName}
                        </div>
                      </button>
                    );
                  })}
                </div>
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
                      aria-label={`حذف المقطع ${file.name}`}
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
