/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: SocialMediaStudioSection
 */
import { FileText, Image as ImageIcon, QrCode } from 'lucide-react';
import type { RefObject } from 'react';
import { OFFICIAL_PORTAL_DISPLAY, OFFICIAL_PORTAL_URL } from '../../utils/media/cardVerification';
import {
  downloadSvgElementAsSvg,
  wrapSvgTextLines,
  type PrintFormatId,
} from '../../utils/media/printSystem';
import {
  SOCIAL_CAMPAIGN_PRESETS,
  SOCIAL_POST_LAYOUTS,
  SOCIAL_STORY_LAYOUTS,
  resolveSocialFeedDimensions,
  type BackdropTextureId,
  type FrameVariantId,
  type SocialFeedRatio,
  type SocialPostLayoutId,
  type SocialStoryLayoutId,
  type StudioThemePalette,
} from '../../utils/media/socialSlidesPresets';
import { EmbeddedDynamicQrSlot } from '../../core/ui/ItsuBrand';
import {
  EditorialBackdropDefs,
  StudioBackdropLayer,
  StudioLogoMarkSvg,
  rtl,
} from './StudioBackdropPrimitives';

interface SocialMediaStudioSectionProps {
  uid: string;
  readOnlyShowcase: boolean;
  theme: StudioThemePalette;
  backdropTex: BackdropTextureId;
  frameVariant: FrameVariantId;
  scaleDelta: number;
  activePresetId: string;
  // Feed state
  postLayout: SocialPostLayoutId;
  setPostLayout: (v: SocialPostLayoutId) => void;
  feedRatio: SocialFeedRatio;
  setFeedRatio: (v: SocialFeedRatio) => void;
  postTag: string;
  setPostTag: (v: string) => void;
  postDate: string;
  setPostDate: (v: string) => void;
  postTitle: string;
  setPostTitle: (v: string) => void;
  postDesc: string;
  setPostDesc: (v: string) => void;
  postFooter: string;
  setPostFooter: (v: string) => void;
  postSpeaker: string;
  setPostSpeaker: (v: string) => void;
  postSpeakerRole: string;
  setPostSpeakerRole: (v: string) => void;
  postStatNumber: string;
  setPostStatNumber: (v: string) => void;
  postStatLabel: string;
  setPostStatLabel: (v: string) => void;
  postAgenda: [string, string, string];
  postCountdownDays: string;
  setPostCountdownDays: (v: string) => void;
  postCountdownHours: string;
  setPostCountdownHours: (v: string) => void;
  postQrData: string;
  setPostQrData: (v: string) => void;
  // Story state
  storyLayout: SocialStoryLayoutId;
  setStoryLayout: (v: SocialStoryLayoutId) => void;
  storyTitle: string;
  setStoryTitle: (v: string) => void;
  storyMeta: string;
  setStoryMeta: (v: string) => void;
  storyCta: string;
  setStoryCta: (v: string) => void;
  includeStoryQr: boolean;
  setIncludeStoryQr: (v: boolean) => void;
  storyQrData: string;
  setStoryQrData: (v: string) => void;
  // Cover state
  coverTitle: string;
  setCoverTitle: (v: string) => void;
  coverSub: string;
  setCoverSub: (v: string) => void;
  coverBadge: string;
  setCoverBadge: (v: string) => void;
  coverQrData: string;
  setCoverQrData: (v: string) => void;
  // Refs & actions
  feedSvgRef: RefObject<SVGSVGElement | null>;
  feedPrintRef: RefObject<HTMLDivElement | null>;
  storySvgRef: RefObject<SVGSVGElement | null>;
  storyPrintRef: RefObject<HTMLDivElement | null>;
  coverSvgRef: RefObject<SVGSVGElement | null>;
  coverPrintRef: RefObject<HTMLDivElement | null>;
  onExportPng: (svgEl: SVGSVGElement | null, name: string, w: number, h: number) => Promise<void>;
  onPrint: (el: HTMLElement | null, format: PrintFormatId, title: string, message: string) => Promise<void>;
  hasPrintHandler: boolean;
}

export function SocialMediaStudioSection({
  uid,
  readOnlyShowcase,
  theme,
  backdropTex,
  frameVariant,
  scaleDelta,
  activePresetId,
  postLayout,
  setPostLayout,
  feedRatio,
  setFeedRatio,
  postTag,
  setPostTag,
  postDate,
  setPostDate,
  postTitle,
  setPostTitle,
  postDesc,
  setPostDesc,
  postFooter,
  setPostFooter,
  postSpeaker,
  setPostSpeaker,
  postSpeakerRole,
  setPostSpeakerRole,
  postStatNumber,
  setPostStatNumber,
  postStatLabel,
  setPostStatLabel,
  postAgenda,
  postCountdownDays,
  setPostCountdownDays,
  postCountdownHours,
  setPostCountdownHours,
  postQrData,
  setPostQrData,
  storyLayout,
  setStoryLayout,
  storyTitle,
  setStoryTitle,
  storyMeta,
  setStoryMeta,
  storyCta,
  setStoryCta,
  includeStoryQr,
  setIncludeStoryQr,
  storyQrData,
  setStoryQrData,
  coverTitle,
  setCoverTitle,
  coverSub,
  setCoverSub,
  coverBadge,
  setCoverBadge,
  coverQrData,
  setCoverQrData,
  feedSvgRef,
  feedPrintRef,
  storySvgRef,
  storyPrintRef,
  coverSvgRef,
  coverPrintRef,
  onExportPng,
  onPrint,
  hasPrintHandler,
}: SocialMediaStudioSectionProps) {
  const feedDim = resolveSocialFeedDimensions(feedRatio);
  const isFeedLandscape = feedRatio === '16:9';

  const postTitleLines = wrapSvgTextLines(
    postTitle,
    isFeedLandscape ? 26 : feedRatio === '1:1' ? 24 : 21,
    3
  );
  const postDescLines = wrapSvgTextLines(postDesc, isFeedLandscape ? 42 : 34, 3);
  const storyTitleLines = wrapSvgTextLines(storyTitle, 16, 3);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* 1. Social Feed Post */}
      <section className="xl:col-span-7 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              1. منشورات شبكات التواصل (7 قوالب × 3 مقاسات)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              تصدير <span className="font-mono-tabular font-semibold">{feedDim.label} px</span> · مع رمز QR تفاعلي داخل الموضع
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  void onExportPng(
                    feedSvgRef.current,
                    `ITSU-${postLayout}-${feedRatio.replace(':', 'x')}`,
                    feedDim.exportWidth,
                    feedDim.exportHeight
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG ({feedRatio})</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvgElementAsSvg(feedSvgRef.current, `ITSU-${postLayout}`)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#102238] transition-colors"
              >
                <span>SVG</span>
              </button>
              {hasPrintHandler && (
                <button
                  type="button"
                  onClick={() =>
                    void onPrint(
                      feedPrintRef.current,
                      'a4-portrait',
                      'طباعة / PDF بوستر التواصل الاجتماعي',
                      'طباعة وحفظ البوستر الرقمي على صفحة A4 معزولة.'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#102238] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* 7 Layout Switcher + Ratio Toggle (4:5 | 1:1 | 16:9) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 flex-1">
            {SOCIAL_POST_LAYOUTS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setPostLayout(l.id)}
                className={`px-2.5 py-1.5 rounded-lg border text-right transition-colors ${
                  postLayout === l.id
                    ? 'bg-[#F0F9FF] dark:bg-[#0284C7]/20 border-[#0284C7] text-[#0369A1] dark:text-[#38BDF8]'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <div className="text-[11px] font-bold">{l.label}</div>
                <div className="text-[9.5px] opacity-80 truncate">{l.summary}</div>
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#334155] overflow-hidden shrink-0 self-start">
            {(['4:5', '1:1', '16:9'] as SocialFeedRatio[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setFeedRatio(r)}
                className={`px-2.5 py-1.5 text-[11px] font-mono-tabular font-bold transition-colors ${
                  feedRatio === r
                    ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white'
                    : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#162D4C]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Editor Fields + Dedicated QR Field */}
        {!readOnlyShowcase && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-lg p-3">
            <input
              type="text"
              value={postTag}
              aria-label="تصنيف المنشور"
              onChange={(e) => setPostTag(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5 font-semibold"
            />
            <input
              type="text"
              value={postDate}
              aria-label="تاريخ المنشور"
              onChange={(e) => setPostDate(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5"
            />
            <input
              type="text"
              value={postTitle}
              aria-label="العنوان الرئيسي للمنشور"
              onChange={(e) => setPostTitle(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5 font-bold"
            />
            <input
              type="text"
              value={postDesc}
              aria-label="الوصف المختصر للمنشور"
              onChange={(e) => setPostDesc(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5"
            />
            {postLayout === 'speaker_spotlight' && (
              <>
                <input
                  type="text"
                  value={postSpeaker}
                  aria-label="اسم المتحدث"
                  onChange={(e) => setPostSpeaker(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5 font-semibold"
                />
                <input
                  type="text"
                  value={postSpeakerRole}
                  aria-label="صفة المتحدث"
                  onChange={(e) => setPostSpeakerRole(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5"
                />
              </>
            )}
            {(postLayout === 'kpi_spotlight' || postLayout === 'certificate_promo') && (
              <>
                <input
                  type="text"
                  value={postStatNumber}
                  aria-label="الرقم البارز"
                  onChange={(e) => setPostStatNumber(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5 font-mono-tabular font-bold"
                />
                <input
                  type="text"
                  value={postStatLabel}
                  aria-label="وصف المؤشر"
                  onChange={(e) => setPostStatLabel(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5"
                />
              </>
            )}
            {postLayout === 'countdown_launch' && (
              <>
                <input
                  type="text"
                  value={postCountdownDays}
                  aria-label="الأيام المتبقية"
                  onChange={(e) => setPostCountdownDays(e.target.value)}
                  placeholder="الأيام (مثال: 04)"
                  className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5 font-mono-tabular font-bold"
                />
                <input
                  type="text"
                  value={postCountdownHours}
                  aria-label="الساعات المتبقية"
                  onChange={(e) => setPostCountdownHours(e.target.value)}
                  placeholder="الساعات (مثال: 16)"
                  className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5 font-mono-tabular font-bold"
                />
              </>
            )}
            <input
              type="text"
              value={postFooter}
              aria-label="التوقيت أو المكان"
              onChange={(e) => setPostFooter(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5"
            />
            <div className="sm:col-span-2 flex flex-wrap items-center gap-2 pt-1 border-t border-[#E2E8F0] dark:border-[#203959]">
              <QrCode className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
              <input
                type="text"
                dir="ltr"
                value={postQrData}
                aria-label="بيانات رمز QR للمنشور"
                onChange={(e) => setPostQrData(e.target.value)}
                placeholder="أدخل رابط الفعالية أو النص ليُصنع رمز QR داخل القالب"
                className="flex-1 min-w-[180px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5 font-mono-tabular text-left"
              />
              <button
                type="button"
                onClick={() => {
                  const preset = SOCIAL_CAMPAIGN_PRESETS.find((p) => p.id === activePresetId);
                  setPostQrData(
                    preset?.suggestedQrData ??
                      `${OFFICIAL_PORTAL_URL}?event=${encodeURIComponent(postTitle)}`
                  );
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold whitespace-nowrap transition-colors"
              >
                توليد من الحملة
              </button>
              {postQrData && (
                <button
                  type="button"
                  onClick={() => setPostQrData('')}
                  className="px-2 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#475569] dark:text-[#CBD5E1]"
                >
                  تفريغ
                </button>
              )}
            </div>
          </div>
        )}

        {/* Feed SVG Artboard */}
        <div ref={feedPrintRef} className="flex justify-center">
          <div
            className={`w-full rounded-xl overflow-hidden border border-[#CBD5E1] dark:border-[#334155] shadow-sm ${
              isFeedLandscape ? 'max-w-[540px]' : feedRatio === '1:1' ? 'max-w-[410px]' : 'max-w-[390px]'
            }`}
          >
            <svg
              ref={feedSvgRef}
              viewBox={`0 0 ${feedDim.viewBoxWidth} ${feedDim.viewBoxHeight}`}
              direction="ltr"
              style={{ direction: 'ltr' }}
              className="w-full block"
              role="img"
              aria-label="معاينة منشور التواصل الاجتماعي"
            >
              <EditorialBackdropDefs uid={`feed-${uid}`} theme={theme} />
              <StudioBackdropLayer
                uid={`feed-${uid}`}
                width={feedDim.viewBoxWidth}
                height={feedDim.viewBoxHeight}
                theme={theme}
                texture={backdropTex}
                frame={frameVariant}
              />

              <StudioLogoMarkSvg
                appearance={theme.logoAppearance}
                x={feedDim.viewBoxWidth - (isFeedLandscape ? 68 : 62)}
                y={22}
                scale={isFeedLandscape ? 0.72 : 0.66}
              />
              <text
                x={feedDim.viewBoxWidth - (isFeedLandscape ? 78 : 70)}
                y="39"
                textAnchor="end"
                fill={theme.ink}
                fontSize={isFeedLandscape ? '12' : '10'}
                fontWeight="800"
                fontFamily="Cairo, sans-serif"
              >
                اتحاد طلبة تقنية المعلومات
              </text>
              <text
                x={feedDim.viewBoxWidth - (isFeedLandscape ? 78 : 70)}
                y="54"
                textAnchor="end"
                fill={theme.muted}
                fontSize={isFeedLandscape ? '9' : '8.2'}
                fontFamily="Cairo, sans-serif"
              >
                {rtl(`جامعة سبها · ${postDate}`)}
              </text>

              <rect
                x={22}
                y="26"
                width={isFeedLandscape ? 128 : 108}
                height="21"
                rx="4"
                fill={theme.surface}
                stroke={theme.surfaceBorder}
                strokeWidth="1"
              />
              <text
                x={isFeedLandscape ? 86 : 76}
                y="39.5"
                textAnchor="middle"
                fill={theme.accent}
                fontSize={isFeedLandscape ? '9' : '7.8'}
                fontWeight="700"
                fontFamily="Cairo, sans-serif"
              >
                {postTag.slice(0, isFeedLandscape ? 22 : 17)}
              </text>

              {postTitleLines.map((line, i) => (
                <text
                  key={`pt-${i}`}
                  x={feedDim.viewBoxWidth - 26}
                  y={(isFeedLandscape ? 98 : 114) + i * (isFeedLandscape ? 25 : 29)}
                  textAnchor="end"
                  fill={theme.ink}
                  fontSize={(isFeedLandscape ? 19 : 21) + scaleDelta}
                  fontWeight="800"
                  fontFamily="Cairo, sans-serif"
                >
                  {line}
                </text>
              ))}

              {postLayout === 'editorial_poster' && (
                <g>
                  {postDescLines.slice(0, isFeedLandscape ? 2 : 3).map((line, i) => (
                    <text
                      key={`pd-${i}`}
                      x={feedDim.viewBoxWidth - 26}
                      y={
                        (isFeedLandscape ? 108 : 128) +
                        postTitleLines.length * (isFeedLandscape ? 25 : 29) +
                        i * 18
                      }
                      textAnchor="end"
                      fill={theme.muted}
                      fontSize="11.5"
                      fontFamily="Cairo, sans-serif"
                    >
                      {line}
                    </text>
                  ))}
                </g>
              )}

              {postLayout === 'speaker_spotlight' && (
                <g>
                  <rect
                    x="26"
                    y={isFeedLandscape ? 140 : 210}
                    width={feedDim.viewBoxWidth - 52}
                    height={isFeedLandscape ? 60 : 88}
                    rx="12"
                    fill={theme.surface}
                    stroke={theme.accent}
                    strokeWidth="1.2"
                  />
                  <circle
                    cx={feedDim.viewBoxWidth - 62}
                    cy={isFeedLandscape ? 170 : 254}
                    r={isFeedLandscape ? 18 : 22}
                    fill={theme.accent}
                    fillOpacity="0.16"
                    stroke={theme.accent}
                    strokeWidth="1.4"
                  />
                  <text
                    x={feedDim.viewBoxWidth - 62}
                    y={isFeedLandscape ? 174 : 259}
                    textAnchor="middle"
                    fill={theme.accent}
                    fontSize="11"
                    fontWeight="800"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    ITSU
                  </text>
                  <text
                    x={feedDim.viewBoxWidth - 94}
                    y={isFeedLandscape ? 166 : 246}
                    textAnchor="end"
                    fill={theme.ink}
                    fontSize="14.5"
                    fontWeight="800"
                    fontFamily="Cairo, sans-serif"
                  >
                    {postSpeaker}
                  </text>
                  <text
                    x={feedDim.viewBoxWidth - 94}
                    y={isFeedLandscape ? 185 : 268}
                    textAnchor="end"
                    fill={theme.muted}
                    fontSize="10.5"
                    fontFamily="Cairo, sans-serif"
                  >
                    {postSpeakerRole}
                  </text>
                </g>
              )}

              {postLayout === 'kpi_spotlight' && (
                <g>
                  <rect
                    x="26"
                    y={isFeedLandscape ? 136 : 198}
                    width={feedDim.viewBoxWidth - 52}
                    height={isFeedLandscape ? 64 : 112}
                    rx="12"
                    fill={theme.surface}
                    stroke={theme.surfaceBorder}
                    strokeWidth="1.2"
                  />
                  <text
                    x={feedDim.viewBoxWidth - 46}
                    y={isFeedLandscape ? 178 : 252}
                    textAnchor="end"
                    fill={theme.accent}
                    fontSize={isFeedLandscape ? 32 : 42}
                    fontWeight="800"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {postStatNumber}
                  </text>
                  <text
                    x={isFeedLandscape ? 270 : feedDim.viewBoxWidth - 46}
                    y={isFeedLandscape ? 172 : 284}
                    textAnchor="end"
                    fill={theme.ink}
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="Cairo, sans-serif"
                  >
                    {postStatLabel}
                  </text>
                </g>
              )}

              {postLayout === 'split_agenda' && (
                <g>
                  {postAgenda.slice(0, isFeedLandscape ? 2 : 3).map((item, idx) => (
                    <g key={`pa-${idx}`}>
                      <rect
                        x="26"
                        y={(isFeedLandscape ? 136 : 202) + idx * (isFeedLandscape ? 32 : 42)}
                        width={feedDim.viewBoxWidth - 52}
                        height={isFeedLandscape ? 28 : 34}
                        rx="7"
                        fill={theme.surface}
                        stroke={theme.surfaceBorder}
                        strokeWidth="1"
                      />
                      <rect
                        x={feedDim.viewBoxWidth - 36}
                        y={(isFeedLandscape ? 142 : 208) + idx * (isFeedLandscape ? 32 : 42)}
                        width="4"
                        height={isFeedLandscape ? 16 : 22}
                        rx="2"
                        fill={idx === 1 ? theme.secondaryAccent : theme.accent}
                      />
                      <text
                        x={feedDim.viewBoxWidth - 48}
                        y={(isFeedLandscape ? 154 : 229) + idx * (isFeedLandscape ? 32 : 42)}
                        textAnchor="end"
                        fill={theme.ink}
                        fontSize="10.5"
                        fontWeight="700"
                        fontFamily="Cairo, sans-serif"
                      >
                        {rtl(item.slice(0, isFeedLandscape ? 46 : 36))}
                      </text>
                    </g>
                  ))}
                </g>
              )}

              {postLayout === 'certificate_promo' && (
                <g>
                  <rect
                    x="26"
                    y={isFeedLandscape ? 136 : 202}
                    width={feedDim.viewBoxWidth - 52}
                    height={isFeedLandscape ? 64 : 112}
                    rx="12"
                    fill={theme.surface}
                    stroke={theme.secondaryAccent}
                    strokeWidth="1.3"
                  />
                  <text
                    x={feedDim.viewBoxWidth - 44}
                    y={isFeedLandscape ? 162 : 236}
                    textAnchor="end"
                    fill={theme.secondaryAccent}
                    fontSize="12"
                    fontWeight="800"
                    fontFamily="Cairo, sans-serif"
                  >
                    ✓ شهادة حضور إلكترونية معتمدة (QR)
                  </text>
                  <text
                    x={feedDim.viewBoxWidth - 44}
                    y={isFeedLandscape ? 184 : 264}
                    textAnchor="end"
                    fill={theme.ink}
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="Cairo, sans-serif"
                  >
                    المقاعد المتاحة: {postStatNumber} · {postStatLabel}
                  </text>
                </g>
              )}

              {postLayout === 'urgent_statement' && (
                <g>
                  <rect
                    x="26"
                    y={isFeedLandscape ? 136 : 202}
                    width={feedDim.viewBoxWidth - 52}
                    height={isFeedLandscape ? 64 : 116}
                    rx="10"
                    fill={theme.surface}
                    stroke={theme.accent}
                    strokeWidth="1.4"
                  />
                  <rect
                    x={feedDim.viewBoxWidth - 40}
                    y={isFeedLandscape ? 148 : 214}
                    width="8"
                    height={isFeedLandscape ? 40 : 92}
                    rx="3"
                    fill={theme.accent}
                  />
                  {postDescLines.slice(0, isFeedLandscape ? 2 : 3).map((line, i) => (
                    <text
                      key={`us-${i}`}
                      x={feedDim.viewBoxWidth - 54}
                      y={(isFeedLandscape ? 164 : 238) + i * 21}
                      textAnchor="end"
                      fill={theme.ink}
                      fontSize="11.5"
                      fontWeight="600"
                      fontFamily="Cairo, sans-serif"
                    >
                      {line}
                    </text>
                  ))}
                </g>
              )}

              {postLayout === 'countdown_launch' && (() => {
                const boxW = isFeedLandscape ? 120 : feedRatio === '1:1' ? 106 : 94;
                const gap = isFeedLandscape ? 18 : 13;
                const rightEdge = feedDim.viewBoxWidth - 26;
                return (
                  <g>
                    {[
                      { label: 'يوم', val: postCountdownDays, x: rightEdge - boxW },
                      { label: 'ساعة', val: postCountdownHours, x: rightEdge - boxW * 2 - gap },
                      { label: 'مقعد', val: postStatNumber, x: rightEdge - boxW * 3 - gap * 2 },
                    ].map((box, idx) => (
                      <g key={`cd-${idx}`}>
                        <rect
                          x={box.x}
                          y={isFeedLandscape ? 136 : 210}
                          width={boxW}
                          height={isFeedLandscape ? 62 : 84}
                          rx="10"
                          fill={theme.surface}
                          stroke={idx === 0 ? theme.accent : theme.surfaceBorder}
                          strokeWidth="1.2"
                        />
                        <text
                          x={box.x + boxW / 2}
                          y={isFeedLandscape ? 170 : 254}
                          textAnchor="middle"
                          fill={idx === 0 ? theme.accent : theme.secondaryAccent}
                          fontSize={isFeedLandscape ? 24 : 28}
                          fontWeight="800"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {box.val}
                        </text>
                        <text
                          x={box.x + boxW / 2}
                          y={isFeedLandscape ? 189 : 280}
                          textAnchor="middle"
                          fill={theme.muted}
                          fontSize="10.5"
                          fontWeight="700"
                          fontFamily="Cairo, sans-serif"
                        >
                          {box.label}
                        </text>
                      </g>
                    ))}
                  </g>
                );
              })()}

              <rect
                x="0"
                y={feedDim.viewBoxHeight - (isFeedLandscape ? 62 : 76)}
                width={feedDim.viewBoxWidth}
                height={isFeedLandscape ? 62 : 76}
                fill={theme.surface}
              />
              <line
                x1="0"
                y1={feedDim.viewBoxHeight - (isFeedLandscape ? 62 : 76)}
                x2={feedDim.viewBoxWidth}
                y2={feedDim.viewBoxHeight - (isFeedLandscape ? 62 : 76)}
                stroke={theme.surfaceBorder}
                strokeWidth="1.2"
              />
              <EmbeddedDynamicQrSlot
                x={28}
                y={feedDim.viewBoxHeight - (isFeedLandscape ? 54 : 66)}
                size={isFeedLandscape ? 44 : 50}
                value={postQrData}
              />
              <text
                x={feedDim.viewBoxWidth - 26}
                y={feedDim.viewBoxHeight - (isFeedLandscape ? 36 : 44)}
                textAnchor="end"
                fill={theme.ink}
                fontSize="11.5"
                fontWeight="700"
                fontFamily="Cairo, sans-serif"
              >
                {rtl(postFooter)}
              </text>
              <text
                x={feedDim.viewBoxWidth - 26}
                y={feedDim.viewBoxHeight - (isFeedLandscape ? 19 : 24)}
                textAnchor="end"
                fill={theme.accent}
                fontSize="8.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {postQrData.trim() ? `SCAN QR · ${OFFICIAL_PORTAL_DISPLAY}` : 'موضع رمز QR — أدخل الرابط أو النص'}
              </text>
            </svg>
          </div>
        </div>
      </section>

      {/* 2. Vertical Story 9:16 (5 Layouts + Dynamic QR) */}
      <section className="xl:col-span-5 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              2. قصة التواصل العمودية (5 قوالب · 9:16)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              تصدير <span className="font-mono-tabular font-semibold">1080 × 1920</span> لقصص المنصات
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  void onExportPng(storySvgRef.current, `ITSU-Story-${storyLayout}`, 1080, 1920)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvgElementAsSvg(storySvgRef.current, `ITSU-Story-${storyLayout}`)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#102238] transition-colors"
              >
                <span>SVG</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SOCIAL_STORY_LAYOUTS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStoryLayout(st.id)}
              className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                storyLayout === st.id
                  ? 'bg-[#F0F9FF] dark:bg-[#0284C7]/20 border-[#0284C7] text-[#0369A1] dark:text-[#38BDF8]'
                  : 'bg-[#F8FAFC] dark:bg-[#102238] border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        {!readOnlyShowcase && (
          <div className="space-y-2 text-xs bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-lg p-3">
            <input
              type="text"
              value={storyTitle}
              aria-label="عنوان القصة"
              onChange={(e) => setStoryTitle(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5 font-bold"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={storyMeta}
                aria-label="وقت أو مكان القصة"
                onChange={(e) => setStoryMeta(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5"
              />
              <input
                type="text"
                value={storyCta}
                aria-label="دعوة الإجراء في القصة"
                onChange={(e) => setStoryCta(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5 font-semibold"
              />
            </div>
            <label className="inline-flex items-center gap-2 font-semibold text-[#0F172A] dark:text-[#E2E8F0] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={includeStoryQr}
                onChange={(e) => setIncludeStoryQr(e.target.checked)}
                className="rounded border-[#CBD5E1] dark:border-[#334155]"
              />
              <span>إدراج موضع رمز QR في أسفل القصة</span>
            </label>
            {includeStoryQr && (
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  dir="ltr"
                  value={storyQrData}
                  aria-label="بيانات رمز QR للقصة"
                  onChange={(e) => setStoryQrData(e.target.value)}
                  placeholder="أدخل رابط التسجيل لصناعة QR في القصة"
                  className="flex-1 min-w-[140px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 py-1.5 font-mono-tabular text-left"
                />
                <button
                  type="button"
                  onClick={() =>
                    setStoryQrData(
                      `${OFFICIAL_PORTAL_URL}?story=${encodeURIComponent(storyTitle)}`
                    )
                  }
                  className="px-2 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold transition-colors"
                >
                  توليد
                </button>
              </div>
            )}
          </div>
        )}

        <div ref={storyPrintRef} className="flex justify-center">
          <div className="w-60 sm:w-64 rounded-2xl overflow-hidden border border-[#CBD5E1] dark:border-[#334155] shadow-sm">
            <svg
              ref={storySvgRef}
              viewBox="0 0 270 480"
              direction="ltr"
              style={{ direction: 'ltr' }}
              className="w-full block"
              role="img"
              aria-label="معاينة قصة 9:16"
            >
              <EditorialBackdropDefs uid={`st-${uid}`} theme={theme} />
              <StudioBackdropLayer
                uid={`st-${uid}`}
                width={270}
                height={480}
                theme={theme}
                texture={backdropTex}
                frame={frameVariant}
              />

              <StudioLogoMarkSvg appearance={theme.logoAppearance} x={105} y={30} scale={0.94} />
              <text
                x="135"
                y="108"
                textAnchor="middle"
                fill={theme.muted}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="Cairo, sans-serif"
              >
                اتحاد الطلبة · كلية تقنية المعلومات
              </text>

              <rect
                x="22"
                y="128"
                width="226"
                height="208"
                rx="14"
                fill={theme.surface}
                stroke={theme.surfaceBorder}
                strokeWidth="1.2"
              />

              {storyTitleLines.map((line, i) => (
                <text
                  key={`st-${i}`}
                  x="135"
                  y={166 + i * 25}
                  textAnchor="middle"
                  fill={theme.ink}
                  fontSize={16.5 + scaleDelta}
                  fontWeight="800"
                  fontFamily="Cairo, sans-serif"
                >
                  {line}
                </text>
              ))}

              {storyLayout === 'story_steps' ? (
                <g>
                  {postAgenda.map((item, idx) => (
                    <text
                      key={`ss-${idx}`}
                      x="232"
                      y={248 + idx * 24}
                      textAnchor="end"
                      fill={theme.accent}
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="Cairo, sans-serif"
                    >
                      {rtl(item.slice(0, 26))}
                    </text>
                  ))}
                </g>
              ) : storyLayout === 'story_speaker' ? (
                <g>
                  <text
                    x="135"
                    y="264"
                    textAnchor="middle"
                    fill={theme.accent}
                    fontSize="13.5"
                    fontWeight="800"
                    fontFamily="Cairo, sans-serif"
                  >
                    {postSpeaker}
                  </text>
                  <text
                    x="135"
                    y="286"
                    textAnchor="middle"
                    fill={theme.muted}
                    fontSize="9.5"
                    fontFamily="Cairo, sans-serif"
                  >
                    {postSpeakerRole}
                  </text>
                </g>
              ) : storyLayout === 'story_countdown' ? (
                <g>
                  <rect x="65" y="246" width="60" height="44" rx="8" fill={theme.bg} stroke={theme.accent} />
                  <text x="95" y="272" textAnchor="middle" fill={theme.accent} fontSize="18" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    {postCountdownDays}
                  </text>
                  <text x="95" y="284" textAnchor="middle" fill={theme.muted} fontSize="8" fontFamily="Cairo, sans-serif">
                    أيام
                  </text>
                  <rect x="145" y="246" width="60" height="44" rx="8" fill={theme.bg} stroke={theme.secondaryAccent} />
                  <text x="175" y="272" textAnchor="middle" fill={theme.secondaryAccent} fontSize="18" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    {postCountdownHours}
                  </text>
                  <text x="175" y="284" textAnchor="middle" fill={theme.muted} fontSize="8" fontFamily="Cairo, sans-serif">
                    ساعات
                  </text>
                </g>
              ) : (
                <text
                  x="135"
                  y="264"
                  textAnchor="middle"
                  fill={theme.accent}
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="Cairo, sans-serif"
                >
                  {rtl(storyMeta)}
                </text>
              )}

              <rect x="44" y="298" width="182" height="24" rx="6" fill={theme.accent} />
              <text
                x="135"
                y="313.5"
                textAnchor="middle"
                fill={theme.accentInk}
                fontSize="10.5"
                fontWeight="800"
                fontFamily="Cairo, sans-serif"
              >
                {storyCta}
              </text>

              {includeStoryQr && <EmbeddedDynamicQrSlot x={110} y={356} size={50} value={storyQrData} />}
              <text
                x="135"
                y="456"
                textAnchor="middle"
                fill={theme.muted}
                fontSize="7.8"
                fontFamily="JetBrains Mono, monospace"
              >
                {OFFICIAL_PORTAL_DISPLAY}
              </text>
            </svg>
          </div>
        </div>
      </section>

      {/* 3. Wide Social Cover Banner 3:1 (with Dynamic QR) */}
      <section className="xl:col-span-12 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              3. غلاف الحسابات الرسمية والمنصة (Social Cover 3:1)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              تصدير <span className="font-mono-tabular font-semibold">1500 × 500 px</span> · مع رمز QR تفاعلي
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void onExportPng(coverSvgRef.current, 'ITSU-Social-Cover', 1500, 500)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG (1500×500)</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSvgElementAsSvg(coverSvgRef.current, 'ITSU-Social-Cover')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#102238] transition-colors"
              >
                <span>SVG</span>
              </button>
            </div>
          )}
        </div>

        {!readOnlyShowcase && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs">
            <input
              type="text"
              value={coverTitle}
              aria-label="عنوان الغلاف"
              onChange={(e) => setCoverTitle(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
            />
            <input
              type="text"
              value={coverSub}
              aria-label="وصف الغلاف"
              onChange={(e) => setCoverSub(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
            />
            <input
              type="text"
              value={coverBadge}
              aria-label="شارة الغلاف"
              onChange={(e) => setCoverBadge(e.target.value)}
              dir="ltr"
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                dir="ltr"
                value={coverQrData}
                aria-label="بيانات رمز QR للغلاف"
                onChange={(e) => setCoverQrData(e.target.value)}
                placeholder="رابط موقع الاتحاد لصناعة QR"
                className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular text-left"
              />
              <button
                type="button"
                onClick={() => setCoverQrData(OFFICIAL_PORTAL_URL)}
                className="px-2.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold transition-colors"
              >
                توليد
              </button>
            </div>
          </div>
        )}

        <div ref={coverPrintRef} className="rounded-xl overflow-hidden border border-[#CBD5E1] dark:border-[#334155]">
          <svg
            ref={coverSvgRef}
            viewBox="0 0 660 220"
            direction="ltr"
            style={{ direction: 'ltr' }}
            className="w-full block"
            role="img"
            aria-label="معاينة غلاف الحسابات الرسمية 3:1"
          >
            <EditorialBackdropDefs uid={`cov-${uid}`} theme={theme} />
            <StudioBackdropLayer
              uid={`cov-${uid}`}
              width={660}
              height={220}
              theme={theme}
              texture={backdropTex}
              frame={frameVariant}
            />

            <StudioLogoMarkSvg appearance={theme.logoAppearance} x={556} y={70} scale={1.18} />
            <rect
              x="266"
              y="44"
              width="268"
              height="22"
              rx="4"
              fill={theme.surface}
              stroke={theme.surfaceBorder}
              strokeWidth="1"
            />
            <text
              x="400"
              y="58.5"
              textAnchor="middle"
              fill={theme.accent}
              fontSize="10"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {coverBadge}
            </text>
            <text
              x="534"
              y="108"
              textAnchor="end"
              fill={theme.ink}
              fontSize={24 + scaleDelta}
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              {coverTitle}
            </text>
            <text
              x="534"
              y="140"
              textAnchor="end"
              fill={theme.muted}
              fontSize="12.5"
              fontFamily="Cairo, sans-serif"
            >
              {coverSub}
            </text>

            <EmbeddedDynamicQrSlot x={38} y={66} size={68} value={coverQrData} />
            <text
              x="72"
              y="156"
              textAnchor="middle"
              fill={theme.muted}
              fontSize="9"
              fontWeight="700"
              fontFamily="Cairo, sans-serif"
            >
              {coverQrData.trim() ? 'البوابة الرسمية' : 'موضع QR'}
            </text>
          </svg>
        </div>
      </section>
    </div>
  );
}
