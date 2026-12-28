/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: PreviewFrameMode، CampaignPreviewStage
 */
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCheck,
  Copy,
  Download,
  Eye,
  Globe,
  Heart,
  LayoutGrid,
  MessageCircle,
  Play,
  Plus,
  Repeat2,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import {
  CAMPAIGN_KIT_FORMATS,
  CAMPAIGN_LAYOUTS,
  DEFAULT_OFFICIAL_BRAND,
  PREVIEW_PLATFORMS,
  getCampaignFormatMeta,
  resolveSlideLayout,
  type CampaignFormatId,
  type OfficialBrandMeta,
  type PreviewPlatformId,
  type SocialCampaign,
} from '../../utils/media/socialCampaign';
import {
  exportCanvasSlideAsPng,
  renderCampaignSlideToCanvas,
} from '../../utils/media/socialCanvasRenderer';
import { ItsuMark } from '../../core/ui/ItsuBrand';

export type PreviewFrameMode = 'clean' | 'platform' | 'kit';

interface CampaignPreviewStageProps {
  campaign: SocialCampaign;
  activeSlideIndex: number;
  previewMode: PreviewFrameMode;
  previewPlatform: PreviewPlatformId;
  showGuides: boolean;
  onSelectSlide: (index: number) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (index: number) => void;
  onDeleteSlide: (index: number) => void;
  onMoveSlide: (index: number, delta: -1 | 1) => void;
  onToggleGuides: () => void;
  onPreviewModeChange: (mode: PreviewFrameMode) => void;
  onPreviewPlatformChange: (platform: PreviewPlatformId) => void;
  onSelectFormat?: (formatId: CampaignFormatId) => void;
  brand?: Partial<OfficialBrandMeta>;
  unionName?: string;
}

function KitMiniCanvas({
  campaign,
  slideIndex,
  formatId,
  brand,
  onSelectFormat,
}: {
  campaign: SocialCampaign;
  slideIndex: number;
  formatId: CampaignFormatId;
  brand: OfficialBrandMeta;
  onSelectFormat?: (formatId: CampaignFormatId) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const meta = getCampaignFormatMeta(formatId);
  const slide = campaign.slides[slideIndex];

  useEffect(() => {
    if (!ref.current || !slide) return;
    void renderCampaignSlideToCanvas(ref.current, {
      slide,
      slideIndex,
      totalSlides: campaign.slides.length,
      campaign,
      formatId,
      showGuides: false,
      brand,
    });
  }, [campaign, slide, slideIndex, formatId, brand]);

  return (
    <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0B1728] p-2.5 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {meta.shortLabel}
          </div>
          <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8] truncate">
            {meta.width}×{meta.height}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onSelectFormat && (
            <button
              type="button"
              onClick={() => onSelectFormat(formatId)}
              className="px-2 py-1 rounded-md border border-[#CBD5E1] dark:border-[#334155] text-[10px] font-semibold text-[#334155] dark:text-[#CBD5E1] hover:border-[#0284C7]"
            >
              فتح
            </button>
          )}
          <button
            type="button"
            onClick={() => void exportCanvasSlideAsPng(campaign, slideIndex, 'ITSU-Kit', brand, formatId)}
            className="p-1.5 rounded-md bg-[#0F172A] dark:bg-[#0284C7] text-white hover:opacity-90"
            aria-label={`تحميل مقاس ${meta.shortLabel}`}
          >
            <Download className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="flex items-center justify-center rounded-lg bg-[#F1F5F9] dark:bg-[#07111F] p-2 min-h-[140px]">
        <canvas
          ref={ref}
          className="max-h-[190px] w-auto max-w-full rounded shadow-sm"
          aria-label={`معاينة ${meta.label}`}
        />
      </div>
    </div>
  );
}

export function CampaignPreviewStage({
  campaign,
  activeSlideIndex,
  previewMode,
  previewPlatform,
  showGuides,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
  onToggleGuides,
  onPreviewModeChange,
  onPreviewPlatformChange,
  onSelectFormat,
  brand,
  unionName,
}: CampaignPreviewStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const resolvedBrand: OfficialBrandMeta = {
    ...DEFAULT_OFFICIAL_BRAND,
    ...(brand ?? {}),
    ...(unionName ? { unionName } : {}),
  };

  const meta = getCampaignFormatMeta(campaign.formatId);
  const safeIndex = Math.min(activeSlideIndex, Math.max(0, campaign.slides.length - 1));
  const slide = campaign.slides[safeIndex];
  const platformMeta =
    PREVIEW_PLATFORMS.find((p) => p.id === previewPlatform) ?? PREVIEW_PLATFORMS[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !slide || previewMode === 'kit') return;
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      await renderCampaignSlideToCanvas(canvas, {
        slide,
        slideIndex: safeIndex,
        totalSlides: campaign.slides.length,
        campaign,
        showGuides,
        brand: resolvedBrand,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [campaign, slide, safeIndex, showGuides, previewMode, resolvedBrand.unionName, resolvedBrand.institutionLabel, resolvedBrand.universityLabel, resolvedBrand.unionCode, resolvedBrand.officialDomain]);

  const isPortrait = meta.height > meta.width;
  const maxWidthClass =
    campaign.formatId === 'cover_3_1' || campaign.formatId === 'fb_cover'
      ? 'max-w-[720px]'
      : campaign.formatId === 'slides_16_9' ||
          campaign.formatId === 'x_post_16_9' ||
          campaign.formatId === 'fb_link_1_91'
        ? 'max-w-[660px]'
        : isPortrait && meta.height / meta.width > 1.5
          ? 'max-w-[300px]'
          : 'max-w-[420px]';

  const firstCaptionLine = campaign.caption.split('\n')[0] || slide?.title || '';

  const renderPlatformMockup = () => {
    const canvasNode = (
      <div
        className={
          meta.isTransparent
            ? 'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:14px_14px] bg-[#E2E8F0]'
            : 'bg-[#081221]'
        }
      >
        <canvas
          ref={canvasRef}
          className="w-full h-auto block"
          aria-label="معاينة تصميم منشور التواصل"
        />
      </div>
    );

    if (previewPlatform === 'facebook') {
      return (
        <div className="bg-white dark:bg-[#1C1E21] border border-[#CBD5E1] dark:border-[#3A3B3C] rounded-xl overflow-hidden shadow-lg">
          <div className="px-3.5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center overflow-hidden p-1">
                <ItsuMark appearance="color" size={26} />
              </div>
              <div className="leading-tight">
                <div className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                  {resolvedBrand.unionName}
                </div>
                <div className="flex items-center gap-1 text-[10px] text-[#65676B] dark:text-[#B0B3B8]">
                  <span>الآن</span>
                  <span>·</span>
                  <Globe className="w-3 h-3" aria-hidden="true" />
                </div>
              </div>
            </div>
            <span className="text-[10px] font-semibold text-[#1877F2]">فيسبوك</span>
          </div>
          {firstCaptionLine && (
            <p className="px-3.5 pb-2.5 text-xs text-[#050505] dark:text-[#E4E6EB] line-clamp-2">
              {firstCaptionLine}
            </p>
          )}
          {canvasNode}
          <div className="px-3.5 py-2 grid grid-cols-3 gap-2 border-t border-[#E4E6EB] dark:border-[#3A3B3C] text-[11px] font-semibold text-[#65676B] dark:text-[#B0B3B8]">
            <div className="flex items-center justify-center gap-1.5 py-1">
              <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>أعجبني</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 py-1">
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تعليق</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 py-1">
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>مشاركة</span>
            </div>
          </div>
        </div>
      );
    }

    if (previewPlatform === 'x_twitter') {
      return (
        <div className="bg-white dark:bg-[#000000] border border-[#CFD9DE] dark:border-[#2F3336] rounded-2xl p-3.5 shadow-lg space-y-2.5">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0 p-1">
              <ItsuMark appearance="color" size={26} />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-bold text-[#0F1419] dark:text-[#E7E9EA] truncate">
                  {resolvedBrand.unionName}
                </span>
                <span className="text-[10px] font-mono-tabular text-[#536471] dark:text-[#71767B]" dir="ltr">
                  {platformMeta.handle} · 1m
                </span>
              </div>
              <p className="text-xs text-[#0F1419] dark:text-[#E7E9EA] line-clamp-2 leading-relaxed">
                {firstCaptionLine}
              </p>
              <div className="rounded-xl overflow-hidden border border-[#CFD9DE] dark:border-[#2F3336]">
                {canvasNode}
              </div>
              <div className="flex items-center justify-between text-[#536471] dark:text-[#71767B] pt-1 px-1">
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <Repeat2 className="w-3.5 h-3.5" aria-hidden="true" />
                <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (previewPlatform === 'linkedin') {
      return (
        <div className="bg-white dark:bg-[#1B1F23] border border-[#CBD5E1] dark:border-[#38434F] rounded-xl overflow-hidden shadow-lg">
          <div className="px-3.5 py-2.5 flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-md bg-white border border-[#E2E8F0] flex items-center justify-center p-1 shrink-0">
              <ItsuMark appearance="color" size={28} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#FFFFFF] truncate">
                {resolvedBrand.unionName}
              </div>
              <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8] truncate">
                {resolvedBrand.institutionLabel} · {resolvedBrand.universityLabel}
              </div>
            </div>
          </div>
          {firstCaptionLine && (
            <p className="px-3.5 pb-2.5 text-xs text-[#1E293B] dark:text-[#E2E8F0] line-clamp-2">
              {firstCaptionLine}
            </p>
          )}
          {canvasNode}
          <div className="px-3.5 py-2 grid grid-cols-4 gap-1 border-t border-[#E2E8F0] dark:border-[#38434F] text-[10px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
            <div className="flex items-center justify-center gap-1 py-1"><ThumbsUp className="w-3 h-3" /><span>إعجاب</span></div>
            <div className="flex items-center justify-center gap-1 py-1"><MessageCircle className="w-3 h-3" /><span>تعليق</span></div>
            <div className="flex items-center justify-center gap-1 py-1"><Repeat2 className="w-3 h-3" /><span>إعادة</span></div>
            <div className="flex items-center justify-center gap-1 py-1"><Send className="w-3 h-3" /><span>إرسال</span></div>
          </div>
        </div>
      );
    }

    if (previewPlatform === 'youtube') {
      return (
        <div className="bg-white dark:bg-[#0F0F0F] border border-[#CBD5E1] dark:border-[#272727] rounded-xl overflow-hidden shadow-lg">
          <div className="relative">
            {canvasNode}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-12 h-9 rounded-lg bg-[#DC2626]/90 text-white flex items-center justify-center shadow-lg">
                <Play className="w-5 h-5 fill-white" aria-hidden="true" />
              </div>
            </div>
            <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-mono-tabular">
              03:45
            </span>
          </div>
          <div className="p-3 flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0 p-1">
              <ItsuMark appearance="color" size={22} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] line-clamp-2">
                {slide?.title || firstCaptionLine}
              </div>
              <div className="text-[10px] text-[#64748B] dark:text-[#AAAAAA] mt-0.5">
                {resolvedBrand.unionName} · قناة الفيديو الرسمية
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (previewPlatform === 'whatsapp') {
      return (
        <div className="bg-[#EFEAE2] dark:bg-[#0B141A] border border-[#CBD5E1] dark:border-[#222E35] rounded-2xl p-3.5 shadow-lg">
          <div className="max-w-[92%] mr-auto bg-white dark:bg-[#005C4B] rounded-xl rounded-tr-sm p-2 shadow-sm space-y-2">
            <div className="flex items-center gap-2 px-1">
              <ItsuMark appearance="color" size={18} />
              <span className="text-[10px] font-bold text-[#0F172A] dark:text-white">
                {platformMeta.handle}
              </span>
            </div>
            <div className="rounded-lg overflow-hidden">{canvasNode}</div>
            <p className="px-1 text-[11px] text-[#111B21] dark:text-[#E9EDEF] line-clamp-3 leading-relaxed">
              {firstCaptionLine}
            </p>
            <div className="flex items-center justify-end gap-1 px-1 text-[9px] text-[#667781] dark:text-[#8696A0]">
              <span>12:04</span>
              <CheckCheck className="w-3 h-3 text-[#53BDEB]" aria-hidden="true" />
            </div>
          </div>
        </div>
      );
    }

    // Instagram default
    return (
      <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-xl overflow-hidden shadow-lg">
        <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center p-1 ring-2 ring-[#E1306C]/60">
              <ItsuMark appearance="color" size={22} />
            </div>
            <div className="leading-tight">
              <div className="text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {resolvedBrand.unionCode} · {platformMeta.handle}
              </div>
              <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                {resolvedBrand.institutionLabel}
              </div>
            </div>
          </div>
          <span className="text-[10px] font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
            {campaign.slides.length > 1 ? `${safeIndex + 1}/${campaign.slides.length}` : 'الآن'}
          </span>
        </div>

        {canvasNode}

        <div className="px-3.5 py-2.5 space-y-1.5 border-t border-[#E2E8F0] dark:border-[#1E293B]">
          <div className="flex items-center justify-between text-[#475569] dark:text-[#CBD5E1]">
            <div className="flex items-center gap-3">
              <Heart className="w-4 h-4" aria-hidden="true" />
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <Send className="w-4 h-4" aria-hidden="true" />
            </div>
            <Bookmark className="w-4 h-4" aria-hidden="true" />
          </div>
          {firstCaptionLine && (
            <p className="text-[11px] text-[#334155] dark:text-[#CBD5E1] line-clamp-2 leading-relaxed">
              <strong className="text-[#0F172A] dark:text-white ml-1">{platformMeta.handle}</strong>
              {firstCaptionLine}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 sm:p-5 space-y-4">
      {/* Stage Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
        <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{meta.shortLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {meta.width} × {meta.height}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F1F5F9] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            {(
              [
                { id: 'clean', label: 'تصميم صافي' },
                { id: 'platform', label: 'معاينة المنصات' },
                { id: 'kit', label: 'حزمة الحملة' },
              ] as { id: PreviewFrameMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onPreviewModeChange(m.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  previewMode === m.id
                    ? 'bg-white dark:bg-[#162D4C] text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-[#475569] dark:text-[#CBD5E1]'
                }`}
              >
                {m.id === 'kit' && <LayoutGrid className="w-3 h-3" aria-hidden="true" />}
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {meta.hasSafeZone && previewMode !== 'kit' && (
            <button
              type="button"
              onClick={onToggleGuides}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                showGuides
                  ? 'bg-[#FEF3C7] dark:bg-[#92400E]/30 text-[#92400E] dark:text-[#FCD34D] border-[#F59E0B]'
                  : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>حدود الأمان</span>
            </button>
          )}
        </div>
      </div>

      {/* Platform Switcher when inside Platform Mockup Mode */}
      {previewMode === 'platform' && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {PREVIEW_PLATFORMS.map((plat) => {
            const active = previewPlatform === plat.id;
            return (
              <button
                key={plat.id}
                type="button"
                onClick={() => onPreviewPlatformChange(plat.id)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959] hover:border-[#0284C7]'
                }`}
              >
                {plat.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Live Stage */}
      {previewMode === 'kit' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#F1F5F9] dark:bg-[#08111F] p-3 sm:p-4">
          {CAMPAIGN_KIT_FORMATS.map((fmtId) => (
            <KitMiniCanvas
              key={fmtId}
              campaign={campaign}
              slideIndex={safeIndex}
              formatId={fmtId}
              brand={resolvedBrand}
              onSelectFormat={onSelectFormat}
            />
          ))}
        </div>
      ) : (
        <div className="flex items-center justify-center rounded-xl bg-[#F1F5F9] dark:bg-[#08111F] p-4 sm:p-6 min-h-[360px]">
          <div className={`w-full ${maxWidthClass} mx-auto`}>
            {previewMode === 'platform' ? (
              renderPlatformMockup()
            ) : (
              <div
                className={`rounded-xl overflow-hidden shadow-xl border border-[#CBD5E1]/70 dark:border-[#334155] ${
                  meta.isTransparent
                    ? 'bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:16px_16px] bg-[#E2E8F0] dark:bg-[#1E293B]'
                    : ''
                }`}
              >
                <canvas
                  ref={canvasRef}
                  className="w-full h-auto block"
                  aria-label="معاينة تصميم منشور التواصل"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Unified Slide / Carousel Strip */}
      <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            الشرائح ({campaign.slides.length} / 8)
          </span>
          <div className="flex items-center gap-1.5">
            {campaign.slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => onMoveSlide(safeIndex, -1)}
                  disabled={safeIndex === 0}
                  className="p-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] disabled:opacity-35 hover:text-[#0F172A] dark:hover:text-white"
                  aria-label="تحريك الشريحة لليمين"
                >
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveSlide(safeIndex, 1)}
                  disabled={safeIndex === campaign.slides.length - 1}
                  className="p-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] disabled:opacity-35 hover:text-[#0F172A] dark:hover:text-white"
                  aria-label="تحريك الشريحة لليسار"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => onDuplicateSlide(safeIndex)}
              disabled={campaign.slides.length >= 8}
              className="p-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] disabled:opacity-35 hover:text-[#0F172A] dark:hover:text-white"
              aria-label="نسخ الشريحة الحالية"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteSlide(safeIndex)}
              disabled={campaign.slides.length <= 1}
              className="p-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#DC2626] disabled:opacity-35 hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/20"
              aria-label="حذف الشريحة الحالية"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onAddSlide}
              disabled={campaign.slides.length >= 8}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold disabled:opacity-40 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>شريحة</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {campaign.slides.map((s, idx) => {
            const active = idx === safeIndex;
            const layoutMeta = CAMPAIGN_LAYOUTS.find((l) => l.id === resolveSlideLayout(s));
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSlide(idx)}
                className={`shrink-0 w-32 text-right rounded-lg border px-2.5 py-2 transition-colors ${
                  active
                    ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] border-[#E2E8F0] dark:border-[#203959] hover:border-[#0284C7]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] opacity-80">
                  <span className="font-mono-tabular">#{idx + 1}</span>
                  <span className="truncate">{layoutMeta?.shortLabel ?? ''}</span>
                </div>
                <div className="text-xs font-semibold truncate mt-0.5">
                  {s.title || 'بدون عنوان'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
