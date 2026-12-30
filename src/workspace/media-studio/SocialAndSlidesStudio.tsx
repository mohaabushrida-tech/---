/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: SocialAndSlidesStudioProps، SocialAndSlidesStudio
 */
import {
  Bookmark,
  Check,
  Clapperboard,
  Copy,
  Download,
  FileDown,
  Film,
  ImagePlus,
  LayoutGrid,
  LayoutTemplate,
  Newspaper,
  Palette,
  Play,
  Plus,
  Presentation,
  Printer,
  RotateCcw,
  Trash2,
  Type,
  Video,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AcademicEvent, Initiative, NewsPost } from '../../types/itsu';
import { OFFICIAL_PORTAL_URL } from '../../utils/media/cardVerification';
import type { PrintFormatId } from '../../utils/media/printSystem';
import {
  buildCampaignFromEvent,
  buildCampaignFromInitiative,
  buildCampaignFromMetrics,
  buildCampaignFromNews,
  CAMPAIGN_FONTS,
  CAMPAIGN_FORMATS,
  CAMPAIGN_FRAMES,
  CAMPAIGN_LAYOUTS,
  CAMPAIGN_LOCKUPS,
  CAMPAIGN_PATTERNS,
  CAMPAIGN_STYLES,
  createDefaultSlide,
  createStarterCampaign,
  DEFAULT_OFFICIAL_BRAND,
  deleteCampaignDraft,
  getCampaignFormatMeta,
  loadCampaignDrafts,
  PREVIEW_PLATFORMS,
  resolveSlideLayout,
  resolveSlideTransition,
  saveCampaignDraft,
  SLIDE_TRANSITIONS,
  type CampaignLayoutId,
  type CampaignSlide,
  type CampaignSlideVisibility,
  type OfficialBrandMeta,
  type PortalMetricsSnapshot,
  type PreviewPlatformId,
  type SocialCampaign,
  type StarterCampaignKind,
  type StudioModeId,
} from '../../utils/media/socialCampaign';
import { exportCampaignAsPptx } from '../../utils/media/pptxExporter';
import {
  exportAllCarouselSlidesAsPng,
  exportCampaignPlatformKit,
  exportCanvasSlideAsPng,
  extractFrameFromVideoFile,
  renderCampaignSlideToCanvas,
} from '../../utils/media/socialCanvasRenderer';
import { exportChoreographedMotionVideo } from '../../utils/motion/elementMotionEngine';
import {
  CampaignPreviewStage,
  type PreviewFrameMode,
} from './CampaignPreviewStage';
import { PresentationPlayerModal } from './PresentationPlayerModal';
import { VideoAndCapCutStudio } from './VideoAndCapCutStudio';

export interface SocialAndSlidesStudioProps {
  onPrintElement?: (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string
  ) => Promise<void> | void;
  onFeedback?: (msg: string) => void;
  readOnlyShowcase?: boolean;
  newsPosts?: NewsPost[];
  events?: AcademicEvent[];
  initiatives?: Initiative[];
  metricsSnapshot?: PortalMetricsSnapshot;
  unionName?: string;
  brandMeta?: Partial<OfficialBrandMeta>;
}

type EditorTabId = 'import' | 'template' | 'content' | 'media' | 'export';

const EDITOR_TABS: { id: EditorTabId; label: string; icon: typeof Type }[] = [
  { id: 'import', label: 'استيراد', icon: Newspaper },
  { id: 'template', label: 'القالب', icon: LayoutTemplate },
  { id: 'content', label: 'المحتوى', icon: Type },
  { id: 'media', label: 'الصورة', icon: ImagePlus },
  { id: 'export', label: 'التصدير', icon: Download },
];

function LayoutWireframe({ id, active }: { id: CampaignLayoutId; active: boolean }) {
  const fg = active ? 'bg-white/90' : 'bg-[#0F172A]/75 dark:bg-white/75';
  const dim = active ? 'bg-white/35' : 'bg-[#94A3B8]/40 dark:bg-white/20';
  const acc = active ? 'bg-[#34D399]' : 'bg-[#0284C7]';

  if (id === 'split_brand') {
    return (
      <div className="w-full h-11 rounded overflow-hidden border border-current/15 flex flex-col">
        <div className={`h-5 ${acc} opacity-80`} />
        <div className="flex-1 p-1 space-y-1">
          <div className={`h-1.5 w-3/4 rounded-full ${fg} ml-auto`} />
          <div className={`h-1 w-1/2 rounded-full ${dim} ml-auto`} />
        </div>
      </div>
    );
  }
  if (id === 'ticket_event') {
    return (
      <div className="w-full h-11 rounded overflow-hidden border border-current/20 flex">
        <div className={`w-1/3 ${acc} flex items-center justify-center text-[8px] font-mono-tabular font-bold text-[#0F172A]`}>29</div>
        <div className="flex-1 p-1.5 flex flex-col justify-center gap-1 border-r border-dashed border-current/30">
          <div className={`h-1.5 w-4/5 rounded-full ${fg} ml-auto`} />
          <div className={`h-1 w-3/5 rounded-full ${dim} ml-auto`} />
        </div>
      </div>
    );
  }
  if (id === 'bento_metrics') {
    return (
      <div className="w-full h-11 rounded overflow-hidden border border-current/15 p-1 flex flex-col gap-1">
        <div className={`h-4 rounded ${acc} opacity-90`} />
        <div className="flex-1 grid grid-cols-2 gap-1">
          <div className={`rounded ${dim}`} />
          <div className={`rounded ${dim}`} />
        </div>
      </div>
    );
  }
  if (id === 'timeline_flow') {
    return (
      <div className="w-full h-11 rounded overflow-hidden border border-current/15 p-1.5 flex gap-1.5 items-center justify-end">
        <div className="flex-1 space-y-1">
          <div className={`h-1.5 w-full rounded ${dim}`} />
          <div className={`h-1.5 w-4/5 rounded ${dim} ml-auto`} />
          <div className={`h-1.5 w-5/6 rounded ${dim} ml-auto`} />
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className={`w-1.5 h-1.5 rounded-full ${acc}`} />
          <div className={`w-1.5 h-1.5 rounded-full ${acc}`} />
          <div className={`w-1.5 h-1.5 rounded-full ${acc}`} />
        </div>
      </div>
    );
  }
  if (id === 'spotlight_speaker') {
    return (
      <div className="w-full h-11 rounded overflow-hidden border border-current/15 p-1 flex flex-col items-center justify-center gap-1">
        <div className={`w-5 h-5 rounded-full border-2 border-dashed ${active ? 'border-white' : 'border-[#0284C7]'}`} />
        <div className={`h-1 w-10 rounded-full ${fg}`} />
      </div>
    );
  }
  if (id === 'official_decree') {
    return (
      <div className="w-full h-11 rounded overflow-hidden border-2 border-double border-current/35 p-1.5 space-y-1">
        <div className={`h-1 w-1/3 rounded ${acc} mx-auto`} />
        <div className={`h-1 w-full rounded ${dim}`} />
        <div className={`h-1 w-5/6 rounded ${dim} ml-auto`} />
        <div className={`h-1 w-1/2 rounded ${fg} ml-auto`} />
      </div>
    );
  }
  if (id === 'quote_impact') {
    return (
      <div className="w-full h-11 rounded overflow-hidden border border-current/15 p-1 flex flex-col items-center justify-center gap-1">
        <span className={`text-xs font-extrabold leading-none ${active ? 'text-[#34D399]' : 'text-[#0284C7]'}`}>«»</span>
        <div className={`h-1.5 w-3/4 rounded-full ${fg}`} />
        <div className={`h-1 w-1/3 rounded-full ${dim}`} />
      </div>
    );
  }
  if (id === 'poster_frame') {
    return (
      <div className="w-full h-11 rounded overflow-hidden border border-current/25 p-1.5 flex flex-col items-center justify-center gap-1">
        <div className={`h-1.5 w-2/3 rounded-full ${fg}`} />
        <div className={`w-3.5 h-3.5 rounded ${acc} opacity-80`} />
      </div>
    );
  }
  if (id === 'minimal_swiss') {
    return (
      <div className="w-full h-11 rounded overflow-hidden border border-current/15 flex p-1.5 gap-1.5">
        <div className="flex-1 flex flex-col justify-center gap-1">
          <div className={`h-2 w-full rounded-sm ${fg}`} />
          <div className={`h-1 w-2/3 rounded-sm ${dim} ml-auto`} />
        </div>
        <div className={`w-1.5 rounded-sm ${acc}`} />
      </div>
    );
  }
  // editorial_hero
  return (
    <div className="w-full h-11 rounded overflow-hidden border border-current/15 p-1.5 flex flex-col justify-between relative">
      <div className={`h-1.5 w-6 rounded-full ${acc} ml-auto`} />
      <div className="space-y-1">
        <div className={`h-2 w-5/6 rounded-sm ${fg} ml-auto`} />
        <div className={`h-1 w-3/5 rounded-sm ${dim} ml-auto`} />
      </div>
    </div>
  );
}

export function SocialAndSlidesStudio({
  onPrintElement,
  onFeedback,
  readOnlyShowcase = false,
  newsPosts = [],
  events = [],
  initiatives = [],
  metricsSnapshot,
  unionName,
  brandMeta,
}: SocialAndSlidesStudioProps) {
  const resolvedBrand: OfficialBrandMeta = {
    ...DEFAULT_OFFICIAL_BRAND,
    ...(brandMeta ?? {}),
    ...(unionName ? { unionName } : {}),
  };

  const [campaign, setCampaign] = useState<SocialCampaign>(() =>
    createStarterCampaign('event', OFFICIAL_PORTAL_URL, resolvedBrand)
  );
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [studioMode, setStudioMode] = useState<StudioModeId>('posts');
  const [presenterOpen, setPresenterOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorTabId>('template');
  const [previewMode, setPreviewMode] = useState<PreviewFrameMode>('clean');
  const [previewPlatform, setPreviewPlatform] = useState<PreviewPlatformId>('instagram');
  const [formatFilter, setFormatFilter] = useState<'all' | PreviewPlatformId>('all');
  const [showGuides, setShowGuides] = useState(true);
  const [drafts, setDrafts] = useState<SocialCampaign[]>(() => loadCampaignDrafts());
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [printImageUrl, setPrintImageUrl] = useState('');
  const printSheetRef = useRef<HTMLDivElement>(null);

  const safeIndex = Math.min(activeSlideIndex, Math.max(0, campaign.slides.length - 1));
  const activeSlide = campaign.slides[safeIndex] ?? campaign.slides[0];
  const activeLayout = activeSlide ? resolveSlideLayout(activeSlide) : 'editorial_hero';
  const formatMeta = getCampaignFormatMeta(campaign.formatId);

  const notify = (msg: string) => onFeedback?.(msg);

  const updateSlide = (patch: Partial<CampaignSlide>) => {
    setCampaign((prev) => ({
      ...prev,
      slides: prev.slides.map((s, idx) => (idx === safeIndex ? { ...s, ...patch } : s)),
    }));
  };

  const updateVisibility = (key: keyof CampaignSlideVisibility, value: boolean) => {
    setCampaign((prev) => ({
      ...prev,
      slides: prev.slides.map((s, idx) =>
        idx === safeIndex ? { ...s, show: { ...s.show, [key]: value } } : s
      ),
    }));
  };

  const applyCampaign = (next: SocialCampaign, label: string) => {
    setCampaign(next);
    setActiveSlideIndex(0);
    setEditorTab('content');
    notify(label);
  };

  const handleAddSlide = () => {
    if (campaign.slides.length >= 8) return;
    const nextSlide = createDefaultSlide({
      kind: 'bullets',
      layoutId: 'timeline_flow',
      kicker: activeSlide?.kicker || 'تفاصيل إضافية',
      title: `شريحة جديدة ${campaign.slides.length + 1}`,
      subtitle: '',
      qrData: activeSlide?.qrData || OFFICIAL_PORTAL_URL,
      show: { qr: false, cta: false },
    });
    setCampaign((prev) => ({ ...prev, slides: [...prev.slides, nextSlide] }));
    setActiveSlideIndex(campaign.slides.length);
  };

  const handleDuplicateSlide = (index: number) => {
    if (campaign.slides.length >= 8) return;
    const src = campaign.slides[index];
    if (!src) return;
    const copy: CampaignSlide = {
      ...src,
      id: `slide_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      title: `${src.title} (نسخة)`,
      bullets: [...src.bullets],
      stats: src.stats.map((st) => ({ ...st })),
      show: { ...src.show },
    };
    const nextSlides = [...campaign.slides];
    nextSlides.splice(index + 1, 0, copy);
    setCampaign((prev) => ({ ...prev, slides: nextSlides }));
    setActiveSlideIndex(index + 1);
  };

  const handleDeleteSlide = (index: number) => {
    if (campaign.slides.length <= 1) return;
    const nextSlides = campaign.slides.filter((_, idx) => idx !== index);
    setCampaign((prev) => ({ ...prev, slides: nextSlides }));
    setActiveSlideIndex((prevIdx) => Math.max(0, Math.min(prevIdx, nextSlides.length - 1)));
  };

  const handleMoveSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= campaign.slides.length) return;
    const nextSlides = [...campaign.slides];
    const [moved] = nextSlides.splice(index, 1);
    nextSlides.splice(target, 0, moved);
    setCampaign((prev) => ({ ...prev, slides: nextSlides }));
    setActiveSlideIndex(target);
  };

  const handleUploadSlideImage = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateSlide({
          imageUrl: reader.result,
          overlayOpacity: activeLayout === 'split_brand' ? 0 : 54,
          imageZoom: 1,
          imageOffsetX: 0,
          imageOffsetY: 0,
        });
        notify('تم رفع الصورة ودمجها داخل التصميم.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSponsorLogo = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCampaign((prev) => ({ ...prev, sponsorLogoUrl: reader.result as string }));
        notify('تمت إضافة شعار الجهة الداعمة إلى جميع الشرائح.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExtractVideoFrame = async (file: File | undefined) => {
    if (!file) return;
    setBusyMessage('جارٍ استخراج لقطة واضحة من الفيديو...');
    const frameUrl = await extractFrameFromVideoFile(file);
    setBusyMessage(null);
    if (!frameUrl) {
      notify('تعذّر قراءة الفيديو. جرّب ملف MP4 أو WebM قياسي.');
      return;
    }
    updateSlide({ imageUrl: frameUrl, overlayOpacity: 50, imageZoom: 1 });
    notify('تم استخراج لقطة الغلاف من الفيديو بنجاح.');
  };

  const handleSaveDraft = () => {
    const res = saveCampaignDraft(campaign);
    setDrafts(res.drafts);
    notify(res.error || (res.saved ? 'تم حفظ المسودة على هذا الجهاز.' : 'تعذّر الحفظ.'));
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts(deleteCampaignDraft(id));
    notify('تم حذف المسودة.');
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(campaign.caption);
      setCopiedCaption(true);
      notify('تم نسخ النص والوسوم الجاهزة للنشر.');
      window.setTimeout(() => setCopiedCaption(false), 2000);
    } catch {
      notify('تعذّر النسخ التلقائي — يمكنك نسخ النص يدوياً من المربع.');
    }
  };

  const handleExportSinglePng = async () => {
    setBusyMessage('جارٍ تجهيز الصورة بدقة عالية...');
    const ok = await exportCanvasSlideAsPng(campaign, safeIndex, 'ITSU-Post', resolvedBrand);
    setBusyMessage(null);
    if (ok) notify(`تم تحميل ${formatMeta.shortLabel} بالشعار الرسمي الدقيق.`);
  };

  const handleExportCarouselPngs = async () => {
    setBusyMessage('جارٍ تجهيز جميع الشرائح...');
    const count = await exportAllCarouselSlidesAsPng(
      campaign,
      (curr, total) => setBusyMessage(`تصدير الشريحة ${curr} من ${total}...`),
      resolvedBrand
    );
    setBusyMessage(null);
    notify(`تم تنزيل ${count} شريحة بصيغة PNG عالية الدقة.`);
  };

  const handleExportPlatformKit = async () => {
    setBusyMessage('جارٍ تجهيز حزمة المنصات...');
    const count = await exportCampaignPlatformKit(
      campaign,
      safeIndex,
      resolvedBrand,
      (curr, total, label) => setBusyMessage(`تصدير ${label} (${curr}/${total})...`)
    );
    setBusyMessage(null);
    notify(`تم تنزيل حزمة الحملة كاملة (${count} مقاسات لجميع المنصات).`);
  };

  const handleSwitchStudioMode = (mode: StudioModeId) => {
    setStudioMode(mode);
    if (mode === 'presentations' && campaign.formatId !== 'slides_16_9') {
      setCampaign((prev) => ({ ...prev, formatId: 'slides_16_9' }));
      setPreviewMode('clean');
    }
  };

  const handleExportPptx = async () => {
    setBusyMessage('جارٍ تجهيز ملف PowerPoint (.pptx)...');
    const res = await exportCampaignAsPptx(campaign, resolvedBrand, (msg) => setBusyMessage(msg));
    setBusyMessage(null);
    notify(res.message);
  };

  const handleExportVideo = async () => {
    setBusyMessage('جارٍ تجهيز فيديو حركة العناصر المستقلة والموسيقى...');
    const res = await exportChoreographedMotionVideo(campaign, {
      brand: resolvedBrand,
      onProgress: (label) => setBusyMessage(label),
    });
    setBusyMessage(null);
    notify(res.message);
  };

  const handlePrintCurrentSlide = async () => {
    if (!onPrintElement || !activeSlide) return;
    const offscreen = document.createElement('canvas');
    await renderCampaignSlideToCanvas(offscreen, {
      slide: activeSlide,
      slideIndex: safeIndex,
      totalSlides: campaign.slides.length,
      campaign,
      showGuides: false,
      brand: resolvedBrand,
    });
    const dataUrl = offscreen.toDataURL('image/png');
    setPrintImageUrl(dataUrl);
    window.setTimeout(() => {
      const isWide = formatMeta.width > formatMeta.height;
      void onPrintElement(
        printSheetRef.current,
        isWide ? 'a4-landscape' : 'a4-portrait',
        'طباعة منشور / شريحة العرض',
        'سيتم فتح نافذة الطباعة وحفظ PDF للشريحة الحالية بجودة عالية.'
      );
    }, 120);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && draftsOpen) setDraftsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [draftsOpen]);

  const visibleFormats =
    formatFilter === 'all'
      ? CAMPAIGN_FORMATS
      : CAMPAIGN_FORMATS.filter((f) => f.primaryPlatform === formatFilter);

  return (
    <div className="space-y-5">
      {/* Studio Top Bar */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
            <span>{resolvedBrand.unionName}</span>
            <span aria-hidden="true">·</span>
            <span>10 قوالب إبداعية</span>
            <span aria-hidden="true">·</span>
            <span>6 منصات تواصل</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            استوديو الحملات ومنشورات التواصل والشرائح
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] max-w-2xl">
            يعتمد الشعار الرسمي الأصلي والهوية المعتمدة تلقائياً في كل منشور وشريحة، مع 10 تصاميم مختلفة وحزمة نشر كاملة لإنستغرام وفيسبوك وإكس ولينكدإن ويوتيوب وواتساب.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!readOnlyShowcase && (
            <>
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap"
              >
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                <span>حفظ مسودة</span>
              </button>
              <button
                type="button"
                onClick={() => setDraftsOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90 whitespace-nowrap"
              >
                <LayoutTemplate className="w-3.5 h-3.5" aria-hidden="true" />
                <span>المسودات ({drafts.length})</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Dedicated 3-Mode Studio Architecture Switcher */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2 grid grid-cols-1 md:grid-cols-3 gap-2">
        {(
          [
            {
              id: 'posts' as StudioModeId,
              title: 'منشورات وحملات التواصل',
              subtitle: '10 قوالب · 6 منصات · حزمة كاملة PNG',
              icon: LayoutGrid,
            },
            {
              id: 'presentations' as StudioModeId,
              title: 'العروض التقديمية الحية',
              subtitle: 'عرض مباشر بالانتقالات · ملاحظات · تصدير PPTX',
              icon: Presentation,
            },
            {
              id: 'video' as StudioModeId,
              title: 'استوديو الفيديو وقوالب CapCut',
              subtitle: 'معاينة حركة · صوت · Chroma Key · دمج مقاطع',
              icon: Clapperboard,
            },
          ]
        ).map((m) => {
          const Icon = m.icon;
          const active = studioMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => handleSwitchStudioMode(m.id)}
              className={`flex items-center gap-3 p-3 rounded-lg border text-right transition-all cursor-pointer ${
                active
                  ? 'bg-[#0F172A] dark:bg-[#0284C7] border-[#0F172A] dark:border-[#0284C7] text-white shadow-sm'
                  : 'bg-[#F8FAFC] dark:bg-[#0B1526] border-transparent hover:border-[#0284C7]/40 text-[#0F172A] dark:text-[#E2E8F0]'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  active ? 'bg-white/15 text-[#38BDF8] dark:text-white' : 'bg-[#0284C7]/12 text-[#0284C7] dark:text-[#38BDF8]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold truncate">{m.title}</div>
                <div className={`text-[11px] truncate ${active ? 'text-white/75' : 'text-[#64748B] dark:text-[#94A3B8]'}`}>
                  {m.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Presentation Mode Quick Action Bar */}
      {studioMode === 'presentations' && (
        <div className="bg-gradient-to-l from-[#0F172A] to-[#0C4A6E] text-white rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-extrabold flex items-center gap-1.5">
              <Presentation className="w-4 h-4 text-[#34D399]" />
              <span>وضع العروض التقديمية (16:9 PowerPoint)</span>
            </div>
            <p className="text-[11px] text-white/75">
              عدّل الشرائح أو أضف ملاحظات المتحدث ثم اعرضها بملء الشاشة أو نزّلها كملف PowerPoint قابل للتعديل.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPresenterOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#05121D] text-xs font-extrabold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>تشغيل العرض المباشر</span>
            </button>
            <button
              type="button"
              disabled={Boolean(busyMessage)}
              onClick={() => void handleExportPptx()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>تصدير PowerPoint (.pptx)</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchStudioMode('video')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span>تحويل لفيديو بالانتقالات</span>
            </button>
          </div>
        </div>
      )}

      {/* Drafts Drawer */}
      {draftsOpen && (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#0284C7]/40 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              المسودات المحفوظة على جهازك
            </h3>
            <button
              type="button"
              onClick={() => setDraftsOpen(false)}
              className="p-1.5 rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#162D4C]"
              aria-label="إغلاق المسودات"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          {drafts.length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              لا توجد مسودات محفوظة بعد. اضغط «حفظ مسودة» لحفظ حملتك الحالية.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {drafts.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCampaign(d);
                      setActiveSlideIndex(0);
                      setDraftsOpen(false);
                      notify(`تم فتح المسودة: ${d.name}`);
                    }}
                    className="text-right min-w-0 flex-1"
                  >
                    <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {d.name}
                    </div>
                    <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                      {d.slides.length} شرائح · {getCampaignFormatMeta(d.formatId).shortLabel}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDraft(d.id)}
                    className="p-1.5 rounded text-[#DC2626] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/20"
                    aria-label="حذف المسودة"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Busy Progress Notice */}
      {busyMessage && (
        <div
          role="status"
          className="rounded-xl border border-[#0284C7]/40 bg-[#E0F2FE] dark:bg-[#0C4A6E]/35 px-4 py-2.5 text-xs font-semibold text-[#0369A1] dark:text-[#7DD3FC]"
        >
          {busyMessage}
        </div>
      )}

      {/* Dedicated Video, Live Motion Transitions & CapCut Assets Factory */}
      {studioMode === 'video' ? (
        <VideoAndCapCutStudio
          campaign={campaign}
          brand={resolvedBrand}
          onUpdateCampaign={setCampaign}
          onFeedback={notify}
        />
      ) : (
      /* Main Two-Column Studio Workspace */
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Live Preview Stage */}
        <div className="xl:col-span-7 xl:sticky xl:top-20 order-1">
          <CampaignPreviewStage
            campaign={campaign}
            activeSlideIndex={safeIndex}
            previewMode={previewMode}
            previewPlatform={previewPlatform}
            showGuides={showGuides}
            onSelectSlide={setActiveSlideIndex}
            onAddSlide={handleAddSlide}
            onDuplicateSlide={handleDuplicateSlide}
            onDeleteSlide={handleDeleteSlide}
            onMoveSlide={handleMoveSlide}
            onToggleGuides={() => setShowGuides((g) => !g)}
            onPreviewModeChange={setPreviewMode}
            onPreviewPlatformChange={setPreviewPlatform}
            onSelectFormat={(fmt) => {
              setCampaign((prev) => ({ ...prev, formatId: fmt }));
              setPreviewMode('clean');
            }}
            brand={resolvedBrand}
          />
        </div>

        {/* Right Tabbed Creative Controls Panel */}
        <div className="xl:col-span-5 order-2 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-hidden">
          <div className="grid grid-cols-5 border-b border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238]">
            {EDITOR_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = editorTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditorTab(tab.id)}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-3 px-1 text-[11px] font-semibold transition-colors border-b-2 ${
                    active
                      ? 'border-[#0284C7] text-[#0369A1] dark:text-[#38BDF8] bg-white dark:bg-[#0E1C2F]'
                      : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 sm:p-5 space-y-5 max-h-[72vh] overflow-y-auto">
            {/* TAB 1: IMPORT */}
            {editorTab === 'import' && (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    حملات جاهزة بتصاميم متنوعة
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'event', label: 'تذكرة فعالية / ورشة' },
                        { id: 'statement', label: 'بيان رسمي معتمد' },
                        { id: 'speaker', label: 'بورتريه ضيف / متحدث' },
                        { id: 'quote', label: 'اقتباس / رسالة الاتحاد' },
                        { id: 'metrics', label: 'حصاد مؤشرات الأداء' },
                      ] as { id: StarterCampaignKind; label: string }[]
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          applyCampaign(
                            createStarterCampaign(st.id, OFFICIAL_PORTAL_URL, resolvedBrand),
                            `تم فتح قالب: ${st.label}`
                          )
                        }
                        className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] px-3 py-2.5 text-right text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] transition-colors"
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {metricsSnapshot && (
                  <div className="rounded-xl border border-[#10B981]/40 bg-[#ECFDF5] dark:bg-[#064E3B]/25 p-3.5 space-y-2">
                    <div className="text-xs font-bold text-[#065F46] dark:text-[#6EE7B7]">
                      مؤشرات البوابة الحية ({metricsSnapshot.periodLabel})
                    </div>
                    <p className="text-[11px] text-[#047857] dark:text-[#A7F3D0]">
                      {metricsSnapshot.eventsCount} فعالية · {metricsSnapshot.initiativesCount} مبادرة · {metricsSnapshot.completedTasks} مهمة مكتملة ({metricsSnapshot.completionRatePercent}%)
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        applyCampaign(
                          buildCampaignFromMetrics(metricsSnapshot, OFFICIAL_PORTAL_URL, resolvedBrand),
                          'تم توليد حملة حصاد الأداء من الأرقام الحية.'
                        )
                      }
                      className="px-3 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
                    >
                      توليد شرائح الحصاد من الأرقام الفعلية
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    أخبار الاتحاد المنشورة ({newsPosts.length})
                  </h3>
                  {newsPosts.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      لا توجد أخبار منشورة حالياً للاستيراد.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {newsPosts.slice(0, 6).map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() =>
                            applyCampaign(
                              buildCampaignFromNews(post, OFFICIAL_PORTAL_URL, resolvedBrand),
                              `تم استيراد الخبر: ${post.title}`
                            )
                          }
                          className="w-full text-right rounded-lg border border-[#E2E8F0] dark:border-[#203959] px-3 py-2 hover:border-[#0284C7] transition-colors"
                        >
                          <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {post.title}
                          </div>
                          <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                            {post.category} · يستورد الصورة والملخص والنص
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    الفعاليات ({events.length}) والمبادرات ({initiatives.length})
                  </h3>
                  {events.length === 0 && initiatives.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      لا توجد فعاليات أو مبادرات مسجلة حالياً للاستيراد.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {events.slice(0, 5).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() =>
                            applyCampaign(
                              buildCampaignFromEvent(ev, OFFICIAL_PORTAL_URL, resolvedBrand),
                              `تم استيراد الفعالية: ${ev.title}`
                            )
                          }
                          className="w-full text-right rounded-lg border border-[#E2E8F0] dark:border-[#203959] px-3 py-2 hover:border-[#0284C7] transition-colors"
                        >
                          <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {ev.title}
                          </div>
                          <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                            فعالية · {ev.dateLabel || 'موعد يحدد لاحقاً'}
                          </div>
                        </button>
                      ))}
                      {initiatives.slice(0, 5).map((init) => (
                        <button
                          key={init.id}
                          type="button"
                          onClick={() =>
                            applyCampaign(
                              buildCampaignFromInitiative(init, OFFICIAL_PORTAL_URL, resolvedBrand),
                              `تم استيراد المبادرة: ${init.title}`
                            )
                          }
                          className="w-full text-right rounded-lg border border-[#E2E8F0] dark:border-[#203959] px-3 py-2 hover:border-[#10B981] transition-colors"
                        >
                          <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {init.title}
                          </div>
                          <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                            مبادرة · {init.category || 'مبادرة طلابية'}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: CREATIVE TEMPLATE GALLERY & BRAND IDENTITY */}
            {editorTab === 'template' && (
              <div className="space-y-5">
                {/* 10 Visual Layout Templates */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      قالب وتخطيط الشريحة الحالية (10 تصاميم)
                    </span>
                    <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                      شريحة {safeIndex + 1}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {CAMPAIGN_LAYOUTS.map((layout) => {
                      const active = activeLayout === layout.id;
                      return (
                        <button
                          key={layout.id}
                          type="button"
                          onClick={() =>
                            updateSlide({
                              layoutId: layout.id,
                              kind: layout.defaultKind,
                            })
                          }
                          className={`rounded-xl border p-2.5 text-right space-y-1.5 transition-colors ${
                            active
                              ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                              : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] border-[#E2E8F0] dark:border-[#203959] hover:border-[#0284C7]'
                          }`}
                        >
                          <LayoutWireframe id={layout.id} active={active} />
                          <div className="text-[11px] font-bold leading-tight">
                            {layout.shortLabel}
                          </div>
                          <div className="text-[9.5px] opacity-75 leading-tight line-clamp-1">
                            {layout.bestFor}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 7 Brand Color Systems */}
                <div className="space-y-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959]">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    نظام ألوان الهوية البصرية (7 لوحات)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {CAMPAIGN_STYLES.map((st) => {
                      const active = campaign.styleId === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() =>
                            setCampaign((prev) => ({
                              ...prev,
                              styleId: st.id,
                              accentOverride: '',
                            }))
                          }
                          className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-right transition-colors ${
                            active
                              ? 'border-[#0284C7] ring-2 ring-[#0284C7]/25 bg-[#F0F9FF] dark:bg-[#0C2A44]'
                              : 'border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102238]'
                          }`}
                        >
                          <span
                            className="w-7 h-7 rounded-md border border-[#94A3B8]/40 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${st.bgStart} 0%, ${st.accent} 100%)`,
                            }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                              {st.label}
                            </div>
                            <div className="text-[9.5px] text-[#64748B] dark:text-[#94A3B8] truncate">
                              {st.hint}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Accent Color Override */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <label className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                      <span>لون تمييز مخصص:</span>
                      <input
                        type="color"
                        value={campaign.accentOverride || '#10B981'}
                        onChange={(e) =>
                          setCampaign((prev) => ({ ...prev, accentOverride: e.target.value }))
                        }
                        className="w-9 h-9 rounded cursor-pointer border border-[#CBD5E1] bg-transparent"
                      />
                    </label>
                    {campaign.accentOverride && (
                      <button
                        type="button"
                        onClick={() => setCampaign((prev) => ({ ...prev, accentOverride: '' }))}
                        className="inline-flex items-center gap-1 min-h-[34px] px-1.5 text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>إعادة الافتراضي</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Pattern + Lockup + Frame + Fonts */}
                <div className="space-y-3 pt-3 border-t border-[#E2E8F0] dark:border-[#203959]">
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      نقش الخلفية
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {CAMPAIGN_PATTERNS.map((pt) => (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => setCampaign((prev) => ({ ...prev, patternId: pt.id }))}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${
                            (campaign.patternId ?? 'hex_circuit') === pt.id
                              ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                              : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                          }`}
                        >
                          {pt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      توضّع الشعار الرسمي والاسم
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CAMPAIGN_LOCKUPS.map((lk) => (
                        <button
                          key={lk.id}
                          type="button"
                          onClick={() => setCampaign((prev) => ({ ...prev, lockupId: lk.id }))}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${
                            (campaign.lockupId ?? 'horizontal_full') === lk.id
                              ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                              : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                          }`}
                        >
                          {lk.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      أسلوب الإطار والخط
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {CAMPAIGN_FRAMES.map((fr) => (
                        <button
                          key={fr.id}
                          type="button"
                          onClick={() => setCampaign((prev) => ({ ...prev, frameId: fr.id }))}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${
                            (campaign.frameId ?? 'corner_ticks') === fr.id
                              ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                              : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                          }`}
                        >
                          {fr.label}
                        </button>
                      ))}
                    </div>
                    <select
                      value={campaign.fontId ?? 'cairo_plex'}
                      onChange={(e) =>
                        setCampaign((prev) => ({
                          ...prev,
                          fontId: e.target.value as SocialCampaign['fontId'],
                        }))
                      }
                      className="w-full mt-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                      aria-label="خط الهوية البصرية"
                    >
                      {CAMPAIGN_FONTS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CONTENT */}
            {editorTab === 'content' && activeSlide && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                      الوسم العلوي (Kicker)
                    </span>
                    <input
                      type="text"
                      value={activeSlide.kicker}
                      onChange={(e) => updateSlide({ kicker: e.target.value })}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                      المحاذاة
                    </span>
                    <select
                      value={activeSlide.textAlign}
                      onChange={(e) =>
                        updateSlide({ textAlign: e.target.value as 'right' | 'center' })
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    >
                      <option value="right">محاذاة لليمين</option>
                      <option value="center">توسيط</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                    العنوان الرئيسي
                  </span>
                  <textarea
                    rows={2}
                    value={activeSlide.title}
                    onChange={(e) => updateSlide({ title: e.target.value })}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <div className="flex items-center justify-between text-[#475569] dark:text-[#94A3B8]">
                    <span className="font-semibold">حجم العنوان</span>
                    <span className="font-mono-tabular">
                      {Math.round(activeSlide.titleScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.25}
                    step={0.05}
                    value={activeSlide.titleScale}
                    onChange={(e) => updateSlide({ titleScale: Number(e.target.value) })}
                    className="w-full accent-[#0284C7]"
                  />
                </label>

                {activeLayout === 'ticket_event' && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block space-y-1 text-xs">
                      <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                        اليوم البارز
                      </span>
                      <input
                        type="text"
                        value={activeSlide.dateBig ?? '29'}
                        onChange={(e) => updateSlide({ dateBig: e.target.value })}
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]"
                      />
                    </label>
                    <label className="block space-y-1 text-xs">
                      <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                        الشهر
                      </span>
                      <input
                        type="text"
                        value={activeSlide.dateMonth ?? 'ديسمبر'}
                        onChange={(e) => updateSlide({ dateMonth: e.target.value })}
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                      />
                    </label>
                  </div>
                )}

                {activeLayout === 'official_decree' && (
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                      الرقم الإشاري للبيان
                    </span>
                    <input
                      type="text"
                      value={activeSlide.refCode ?? 'ITSU-2026-014'}
                      onChange={(e) => updateSlide({ refCode: e.target.value })}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </label>
                )}

                {(activeLayout === 'official_decree' || activeSlide.kind === 'statement') && (
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                      نص البيان
                    </span>
                    <textarea
                      rows={4}
                      value={activeSlide.body}
                      onChange={(e) => updateSlide({ body: e.target.value })}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </label>
                )}

                {activeLayout !== 'official_decree' && (
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                      الوصف المختصر
                    </span>
                    <textarea
                      rows={2}
                      value={activeSlide.subtitle}
                      onChange={(e) => updateSlide({ subtitle: e.target.value })}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </label>
                )}

                {(activeLayout === 'spotlight_speaker' || activeLayout === 'quote_impact') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="block space-y-1 text-xs">
                      <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                        {activeLayout === 'quote_impact' ? 'القائل / الجهة' : 'اسم المتحدث'}
                      </span>
                      <input
                        type="text"
                        value={activeSlide.speakerName}
                        onChange={(e) => updateSlide({ speakerName: e.target.value })}
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                      />
                    </label>
                    <label className="block space-y-1 text-xs">
                      <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                        الصفة / الدورة
                      </span>
                      <input
                        type="text"
                        value={activeSlide.speakerRole}
                        onChange={(e) => updateSlide({ speakerRole: e.target.value })}
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                      />
                    </label>
                  </div>
                )}

                {/* Presentation Transition & Speaker Notes (available in Presentations & Content) */}
                <div className="rounded-lg border border-[#BAE6FD] dark:border-[#1E3A5F] bg-[#F0F9FF]/70 dark:bg-[#0B1E36]/60 p-3 space-y-2.5">
                  <div className="text-[11px] font-bold text-[#0369A1] dark:text-[#7DD3FC]">
                    الانتقال وملاحظات المتحدث (للعرض المباشر وPowerPoint والفيديو)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1 text-[11px]">
                      <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">حركة دخول الشريحة</span>
                      <select
                        value={resolveSlideTransition(activeSlide, campaign)}
                        onChange={(e) => updateSlide({ transitionId: e.target.value as typeof activeSlide.transitionId })}
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                      >
                        {SLIDE_TRANSITIONS.map((t) => (
                          <option key={t.id} value={t.id}>{t.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1 text-[11px]">
                      <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">المدة في الفيديو (ثانية)</span>
                      <input
                        type="number"
                        min={1.5}
                        max={12}
                        step={0.5}
                        value={activeSlide.durationSec ?? campaign.defaultDurationSec ?? 3.4}
                        onChange={(e) => updateSlide({ durationSec: Number(e.target.value) })}
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-2.5 py-1.5 text-xs font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]"
                      />
                    </label>
                  </div>
                  <label className="block space-y-1 text-[11px]">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">ملاحظات المتحدث (Speaker Notes)</span>
                    <textarea
                      rows={2}
                      value={activeSlide.speakerNotes ?? ''}
                      onChange={(e) => updateSlide({ speakerNotes: e.target.value })}
                      placeholder="اكتب نقاط الحديث الخاصة بهذه الشريحة — ستظهر في وضع العرض المباشر وداخل PowerPoint..."
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </label>
                </div>

                {activeLayout === 'timeline_flow' && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                      النقاط والمحاور (حتى 5)
                    </span>
                    {activeSlide.bullets.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) => {
                            const next = [...activeSlide.bullets];
                            next[idx] = e.target.value;
                            updateSlide({ bullets: next });
                          }}
                          className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                        />
                        {activeSlide.bullets.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateSlide({
                                bullets: activeSlide.bullets.filter((_, i) => i !== idx),
                              })
                            }
                            className="p-1.5 rounded text-[#DC2626] hover:bg-[#FEF2F2]"
                            aria-label="حذف النقطة"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                    {activeSlide.bullets.length < 5 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSlide({ bullets: [...activeSlide.bullets, 'محور إضافي'] })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>إضافة محور</span>
                      </button>
                    )}
                  </div>
                )}

                {activeLayout === 'bento_metrics' && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                      الأرقام والمؤشرات (حتى 4)
                    </span>
                    {activeSlide.stats.map((st, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5">
                        <input
                          type="text"
                          value={st.value}
                          onChange={(e) => {
                            const next = [...activeSlide.stats];
                            next[idx] = { ...next[idx], value: e.target.value };
                            updateSlide({ stats: next });
                          }}
                          placeholder="الرقم"
                          className="col-span-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-2.5 py-1.5 text-xs font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]"
                        />
                        <input
                          type="text"
                          value={st.label}
                          onChange={(e) => {
                            const next = [...activeSlide.stats];
                            next[idx] = { ...next[idx], label: e.target.value };
                            updateSlide({ stats: next });
                          }}
                          placeholder="الوصف"
                          className="col-span-6 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={st.progress ?? 80}
                          onChange={(e) => {
                            const next = [...activeSlide.stats];
                            next[idx] = { ...next[idx], progress: Number(e.target.value) };
                            updateSlide({ stats: next });
                          }}
                          title="نسبة شريط التقدم"
                          className="col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-2 py-1.5 text-xs font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">الموعد</span>
                    <input
                      type="text"
                      value={activeSlide.dateLabel}
                      onChange={(e) => updateSlide({ dateLabel: e.target.value })}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">المكان</span>
                    <input
                      type="text"
                      value={activeSlide.locationLabel}
                      onChange={(e) => updateSlide({ locationLabel: e.target.value })}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                      نص زر الدعوة (CTA)
                    </span>
                    <input
                      type="text"
                      value={activeSlide.ctaLabel}
                      onChange={(e) => updateSlide({ ctaLabel: e.target.value })}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                      رابط رمز QR
                    </span>
                    <input
                      type="text"
                      value={activeSlide.qrData}
                      onChange={(e) =>
                        updateSlide({
                          qrData: e.target.value,
                          show: { ...activeSlide.show, qr: Boolean(e.target.value.trim()) },
                        })
                      }
                      placeholder={OFFICIAL_PORTAL_URL}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </label>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    إظهار / إخفاء العناصر
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {(
                      [
                        ['kicker', 'الوسم العلوي'],
                        ['date', 'الموعد'],
                        ['location', 'المكان'],
                        ['cta', 'زر الدعوة'],
                        ['qr', 'رمز QR'],
                        ['sponsorLogo', 'شعار الداعم'],
                        ['slideNumber', 'رقم الشريحة'],
                        ['footer', 'الشريط السفلي'],
                      ] as [keyof CampaignSlideVisibility, string][]
                    ).map(([k, label]) => (
                      <label
                        key={k}
                        className="flex items-center gap-2 text-[#334155] dark:text-[#CBD5E1] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={activeSlide.show[k]}
                          onChange={(e) => updateVisibility(k, e.target.checked)}
                          className="accent-[#0284C7] rounded"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      النص والوسوم للنشر
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyCaption()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]"
                    >
                      {copiedCaption ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedCaption ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={campaign.caption}
                    onChange={(e) => setCampaign((prev) => ({ ...prev, caption: e.target.value }))}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed"
                  />
                </div>
              </div>
            )}

            {/* TAB 4: MEDIA */}
            {editorTab === 'media' && activeSlide && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    صورة الشريحة (تظهر كاملة في «تقسيم مزدوج» أو كخلفية / بورتريه)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90">
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>رفع صورة</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          handleUploadSlideImage(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7]">
                      <Video className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>استخراج لقطة من فيديو</span>
                      <input
                        type="file"
                        accept="video/*"
                        className="sr-only"
                        onChange={(e) => {
                          void handleExtractVideoFrame(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {activeSlide.imageUrl && (
                      <button
                        type="button"
                        onClick={() => updateSlide({ imageUrl: '' })}
                        className="px-3 py-2 rounded-lg border border-[#FCA5A5] text-xs font-semibold text-[#DC2626]"
                      >
                        إزالة
                      </button>
                    )}
                  </div>
                </div>

                {activeSlide.imageUrl && (
                  <div className="space-y-3 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] p-3.5">
                    <label className="block space-y-1 text-xs">
                      <div className="flex justify-between text-[#475569] dark:text-[#CBD5E1]">
                        <span>التكبير (Zoom)</span>
                        <span className="font-mono-tabular">{activeSlide.imageZoom.toFixed(1)}×</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={2}
                        step={0.05}
                        value={activeSlide.imageZoom}
                        onChange={(e) => updateSlide({ imageZoom: Number(e.target.value) })}
                        className="w-full accent-[#0284C7]"
                      />
                    </label>
                    <label className="block space-y-1 text-xs">
                      <div className="flex justify-between text-[#475569] dark:text-[#CBD5E1]">
                        <span>تحريك أفقي</span>
                        <span className="font-mono-tabular">{activeSlide.imageOffsetX}</span>
                      </div>
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        value={activeSlide.imageOffsetX}
                        onChange={(e) => updateSlide({ imageOffsetX: Number(e.target.value) })}
                        className="w-full accent-[#0284C7]"
                      />
                    </label>
                    <label className="block space-y-1 text-xs">
                      <div className="flex justify-between text-[#475569] dark:text-[#CBD5E1]">
                        <span>تحريك رأسي</span>
                        <span className="font-mono-tabular">{activeSlide.imageOffsetY}</span>
                      </div>
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        value={activeSlide.imageOffsetY}
                        onChange={(e) => updateSlide({ imageOffsetY: Number(e.target.value) })}
                        className="w-full accent-[#0284C7]"
                      />
                    </label>
                    <label className="block space-y-1 text-xs">
                      <div className="flex justify-between text-[#475569] dark:text-[#CBD5E1]">
                        <span>تعتيم الخلفية لوضوح النص</span>
                        <span className="font-mono-tabular">{activeSlide.overlayOpacity}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={92}
                        value={activeSlide.overlayOpacity}
                        onChange={(e) => updateSlide({ overlayOpacity: Number(e.target.value) })}
                        className="w-full accent-[#0284C7]"
                      />
                    </label>
                  </div>
                )}

                <div className="space-y-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959]">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    شعار جهة راعية / شريك (اختياري)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>رفع شعار داعم</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          handleUploadSponsorLogo(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {campaign.sponsorLogoUrl && (
                      <button
                        type="button"
                        onClick={() => setCampaign((prev) => ({ ...prev, sponsorLogoUrl: '' }))}
                        className="px-3 py-2 rounded-lg border border-[#FCA5A5] text-xs font-semibold text-[#DC2626]"
                      >
                        إزالة
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: MULTI-PLATFORM EXPORT */}
            {editorTab === 'export' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    اختر المنصة والمقاس
                  </span>
                  <div className="flex items-center gap-1 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => setFormatFilter('all')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap ${
                        formatFilter === 'all'
                          ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white'
                          : 'bg-[#F1F5F9] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1]'
                      }`}
                    >
                      الكل ({CAMPAIGN_FORMATS.length})
                    </button>
                    {PREVIEW_PLATFORMS.map((plat) => (
                      <button
                        key={plat.id}
                        type="button"
                        onClick={() => {
                          setFormatFilter(plat.id);
                          setPreviewPlatform(plat.id);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap ${
                          formatFilter === plat.id
                            ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white'
                            : 'bg-[#F1F5F9] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1]'
                        }`}
                      >
                        {plat.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {visibleFormats.map((fmt) => {
                      const active = campaign.formatId === fmt.id;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => {
                            setCampaign((prev) => ({ ...prev, formatId: fmt.id }));
                            setPreviewPlatform(fmt.primaryPlatform);
                          }}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-right transition-colors ${
                            active
                              ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                              : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] border-[#E2E8F0] dark:border-[#203959] hover:border-[#0284C7]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{fmt.label}</div>
                            <div className="text-[10px] opacity-75 truncate">{fmt.platforms}</div>
                          </div>
                          <span className="text-[10px] font-mono-tabular shrink-0 opacity-85">
                            {fmt.width}×{fmt.height}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959]">
                  <button
                    type="button"
                    onClick={() => void handleExportPlatformKit()}
                    disabled={Boolean(busyMessage)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-l from-[#0F172A] via-[#0369A1] to-[#059669] text-white text-xs font-bold hover:opacity-95 disabled:opacity-50"
                  >
                    <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                    <span>تصدير حزمة المنصات كاملة (6 مقاسات دفعة واحدة)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleExportSinglePng()}
                    disabled={Boolean(busyMessage)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {formatMeta.isTransparent
                        ? 'تحميل إطار الفيديو الشفاف (PNG)'
                        : `تحميل المقاس الحالي (${formatMeta.shortLabel})`}
                    </span>
                  </button>

                  {campaign.slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => void handleExportCarouselPngs()}
                      disabled={Boolean(busyMessage)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#0284C7] text-[#0369A1] dark:text-[#38BDF8] text-xs font-semibold hover:bg-[#F0F9FF] dark:hover:bg-[#0C4A6E]/25 disabled:opacity-50"
                    >
                      <Palette className="w-4 h-4" aria-hidden="true" />
                      <span>تحميل جميع الشرائح ({campaign.slides.length} PNG)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleExportPptx()}
                    disabled={Boolean(busyMessage)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] disabled:opacity-50"
                  >
                    <FileDown className="w-4 h-4" aria-hidden="true" />
                    <span>تصدير عرض PowerPoint قابل للتعديل (.pptx)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleExportVideo()}
                    disabled={Boolean(busyMessage)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                  >
                    <Film className="w-4 h-4" aria-hidden="true" />
                    <span>تصدير فيديو كامل بالانتقالات</span>
                  </button>

                  {onPrintElement && (
                    <button
                      type="button"
                      onClick={() => void handlePrintCurrentSlide()}
                      disabled={Boolean(busyMessage)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#102238]"
                    >
                      <Printer className="w-4 h-4" aria-hidden="true" />
                      <span>طباعة أو حفظ PDF</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Full-Screen Live Presentation Player Modal */}
      <PresentationPlayerModal
        open={presenterOpen}
        onClose={() => setPresenterOpen(false)}
        campaign={campaign}
        brand={resolvedBrand}
        initialSlideIndex={safeIndex}
        onExportPptx={() => void handleExportPptx()}
      />

      {/* Offscreen Print Sheet */}
      <div className="hidden print:block" ref={printSheetRef}>
        {printImageUrl && (
          <img
            src={printImageUrl}
            alt="شريحة جاهزة للطباعة"
            className="w-full h-auto max-h-[260mm] object-contain mx-auto"
          />
        )}
      </div>
    </div>
  );
}
