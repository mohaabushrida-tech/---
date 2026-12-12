import { FileText, Image as ImageIcon, Layers } from 'lucide-react';
import type { RefObject } from 'react';
import { OFFICIAL_PORTAL_URL } from '../../utils/cardVerification';
import {
  downloadSvgElementAsSvg,
  wrapSvgTextLines,
  type PrintFormatId,
} from '../../utils/printSystem';
import {
  SLIDE_LAYOUT_TEMPLATES,
  type BackdropTextureId,
  type FrameVariantId,
  type SlideLayoutId,
  type StudioThemePalette,
} from '../../utils/socialSlidesPresets';
import { SlideDeckSvgRenderer } from './SlideDeckSvgRenderer';

interface PresentationDeckSectionProps {
  uid: string;
  readOnlyShowcase: boolean;
  theme: StudioThemePalette;
  backdropTex: BackdropTextureId;
  frameVariant: FrameVariantId;
  scaleDelta: number;
  activeSlideId: SlideLayoutId;
  setActiveSlideId: (v: SlideLayoutId) => void;
  slideKicker: string;
  setSlideKicker: (v: string) => void;
  slideTitle: string;
  setSlideTitle: (v: string) => void;
  slideSub: string;
  setSlideSub: (v: string) => void;
  slideBullets: [string, string, string, string];
  setSlideBullets: (v: [string, string, string, string]) => void;
  slideStat1Val: string;
  setSlideStat1Val: (v: string) => void;
  slideStat1Lbl: string;
  setSlideStat1Lbl: (v: string) => void;
  slideStat2Val: string;
  setSlideStat2Val: (v: string) => void;
  slideStat2Lbl: string;
  setSlideStat2Lbl: (v: string) => void;
  slideStat3Val: string;
  setSlideStat3LblVal: (v: string) => void;
  slideStat3Lbl: string;
  setSlideStat3Lbl: (v: string) => void;
  slideTrackALabel: string;
  setSlideTrackALabel: (v: string) => void;
  slideTrackADesc: string;
  setSlideTrackADesc: (v: string) => void;
  slideTrackBLabel: string;
  setSlideTrackBLabel: (v: string) => void;
  slideTrackBDesc: string;
  setSlideTrackBDesc: (v: string) => void;
  postSpeaker: string;
  slideQuoteText: string;
  setSlideQuoteText: (v: string) => void;
  slideClosingUrl: string;
  setSlideClosingUrl: (v: string) => void;
  slideQrData: string;
  setSlideQrData: (v: string) => void;
  slideSvgRef: RefObject<SVGSVGElement | null>;
  slidePrintRef: RefObject<HTMLDivElement | null>;
  fullDeckPrintRef: RefObject<HTMLDivElement | null>;
  onExportPng: (svgEl: SVGSVGElement | null, name: string, w: number, h: number) => Promise<void>;
  onPrint: (el: HTMLElement | null, format: PrintFormatId, title: string, message: string) => Promise<void>;
  hasPrintHandler: boolean;
}

export function PresentationDeckSection({
  uid,
  readOnlyShowcase,
  theme,
  backdropTex,
  frameVariant,
  scaleDelta,
  activeSlideId,
  setActiveSlideId,
  slideKicker,
  setSlideKicker,
  slideTitle,
  setSlideTitle,
  slideSub,
  setSlideSub,
  slideBullets,
  setSlideBullets,
  slideStat1Val,
  setSlideStat1Val,
  slideStat1Lbl,
  setSlideStat1Lbl,
  slideStat2Val,
  setSlideStat2Val,
  slideStat2Lbl,
  setSlideStat2Lbl,
  slideStat3Val,
  setSlideStat3LblVal,
  slideStat3Lbl,
  setSlideStat3Lbl,
  slideTrackALabel,
  setSlideTrackALabel,
  slideTrackADesc,
  setSlideTrackADesc,
  slideTrackBLabel,
  setSlideTrackBLabel,
  slideTrackBDesc,
  setSlideTrackBDesc,
  postSpeaker,
  slideQuoteText,
  setSlideQuoteText,
  slideClosingUrl,
  setSlideClosingUrl,
  slideQrData,
  setSlideQrData,
  slideSvgRef,
  slidePrintRef,
  fullDeckPrintRef,
  onExportPng,
  onPrint,
  hasPrintHandler,
}: PresentationDeckSectionProps) {
  const slideTitleLines = wrapSvgTextLines(slideTitle, 30, 2);
  const slideQuoteLines = wrapSvgTextLines(slideQuoteText, 38, 3);

  const sharedSlideProps = {
    theme,
    backdropTex,
    frameVariant,
    scaleDelta,
    slideKicker,
    slideTitleLines,
    slideSub,
    slideBullets,
    slideStat1Val,
    slideStat1Lbl,
    slideStat2Val,
    slideStat2Lbl,
    slideStat3Val,
    slideStat3Lbl,
    slideTrackALabel,
    slideTrackADesc,
    slideTrackBLabel,
    slideTrackBDesc,
    postSpeaker,
    slideQuoteLines,
    slideClosingUrl,
    slideQrData,
  };

  return (
    <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>العروض التقديمية المعتمدة (16:9 Widescreen · 8 شرائح مترابطة)</span>
          </div>
          <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            مجموعة شرائح العرض الرسمي — تقارير اللجان والندوات والختام التفاعلي
          </h3>
        </div>

        {!readOnlyShowcase && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                void onExportPng(slideSvgRef.current, `ITSU-${activeSlideId}`, 1920, 1080)
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تصدير الشريحة (1920×1080)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadSvgElementAsSvg(slideSvgRef.current, `ITSU-${activeSlideId}`)
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#102238] transition-colors"
            >
              <span>SVG</span>
            </button>
            {hasPrintHandler && (
              <button
                type="button"
                onClick={() =>
                  void onPrint(
                    fullDeckPrintRef.current,
                    'a4-landscape',
                    'تصدير كامل العرض التقديمي (8 شرائح PDF)',
                    'سيتم تجهيز الشرائح الثماني بتنسيق عرضي كامل لحفظها كعرض تقديمي PDF موحد.'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0369A1] hover:bg-[#0284C7] text-white text-xs font-semibold transition-colors"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>حفظ العرض الكامل (8 شرائح PDF)</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 8-Slide Navigation Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {SLIDE_LAYOUT_TEMPLATES.map((s) => {
          const active = s.id === activeSlideId;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSlideId(s.id)}
              className={`p-2.5 rounded-xl border text-right transition-colors ${
                active
                  ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                  : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] border-[#E2E8F0] dark:border-[#203959] hover:border-[#94A3B8] dark:hover:border-[#475569]'
              }`}
            >
              <div className={`font-mono-tabular text-[11px] font-bold ${active ? 'text-[#38BDF8] dark:text-[#E0F2FE]' : 'text-[#0284C7] dark:text-[#38BDF8]'}`}>
                {s.indexLabel}
              </div>
              <div className="text-xs font-bold mt-0.5 truncate">{s.label}</div>
            </button>
          );
        })}
      </div>

      {/* Contextual Editor Inputs for Active Slide */}
      {!readOnlyShowcase && (
        <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label htmlFor="slide-kicker" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              الشريط العلوي للشرائح
            </label>
            <input
              id="slide-kicker"
              type="text"
              value={slideKicker}
              onChange={(e) => setSlideKicker(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
            />
          </div>
          <div>
            <label htmlFor="slide-title" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              العنوان الرئيسي للعرض
            </label>
            <input
              id="slide-title"
              type="text"
              value={slideTitle}
              onChange={(e) => setSlideTitle(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
            />
          </div>

          {(activeSlideId === 'slide_cover' || activeSlideId === 'slide_team') && (
            <div className="md:col-span-2">
              <label htmlFor="slide-sub" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                العنوان الفرعي والجهة المنظمة
              </label>
              <input
                id="slide-sub"
                type="text"
                value={slideSub}
                onChange={(e) => setSlideSub(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
            </div>
          )}

          {(activeSlideId === 'slide_agenda' || activeSlideId === 'slide_timeline') &&
            slideBullets.map((b, i) => (
              <div key={`sb-${i}`}>
                <label className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  البند 0{i + 1}
                </label>
                <input
                  type="text"
                  value={b}
                  onChange={(e) => {
                    const next: [string, string, string, string] = [...slideBullets];
                    next[i] = e.target.value;
                    setSlideBullets(next);
                  }}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
                />
              </div>
            ))}

          {activeSlideId === 'slide_metrics' && (
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <input
                  type="text"
                  value={slideStat1Val}
                  aria-label="المؤشر الأول"
                  onChange={(e) => setSlideStat1Val(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular font-bold"
                />
                <input
                  type="text"
                  value={slideStat1Lbl}
                  aria-label="تسمية المؤشر الأول"
                  onChange={(e) => setSlideStat1Lbl(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
                />
              </div>
              <div className="space-y-1">
                <input
                  type="text"
                  value={slideStat2Val}
                  aria-label="المؤشر الثاني"
                  onChange={(e) => setSlideStat2Val(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular font-bold"
                />
                <input
                  type="text"
                  value={slideStat2Lbl}
                  aria-label="تسمية المؤشر الثاني"
                  onChange={(e) => setSlideStat2Lbl(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
                />
              </div>
              <div className="space-y-1">
                <input
                  type="text"
                  value={slideStat3Val}
                  aria-label="المؤشر الثالث"
                  onChange={(e) => setSlideStat3LblVal(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular font-bold"
                />
                <input
                  type="text"
                  value={slideStat3Lbl}
                  aria-label="تسمية المؤشر الثالث"
                  onChange={(e) => setSlideStat3Lbl(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
                />
              </div>
            </div>
          )}

          {activeSlideId === 'slide_comparison' && (
            <>
              <div className="space-y-1">
                <input
                  type="text"
                  value={slideTrackALabel}
                  aria-label="عنوان المسار الأول"
                  onChange={(e) => setSlideTrackALabel(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-bold"
                />
                <input
                  type="text"
                  value={slideTrackADesc}
                  aria-label="وصف المسار الأول"
                  onChange={(e) => setSlideTrackADesc(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
                />
              </div>
              <div className="space-y-1">
                <input
                  type="text"
                  value={slideTrackBLabel}
                  aria-label="عنوان المسار الثاني"
                  onChange={(e) => setSlideTrackBLabel(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-bold"
                />
                <input
                  type="text"
                  value={slideTrackBDesc}
                  aria-label="وصف المسار الثاني"
                  onChange={(e) => setSlideTrackBDesc(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
                />
              </div>
            </>
          )}

          {activeSlideId === 'slide_quote' && (
            <div className="md:col-span-2">
              <label htmlFor="slide-quote" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                نص الاقتباس أو الرسالة الرئيسية
              </label>
              <input
                id="slide-quote"
                type="text"
                value={slideQuoteText}
                onChange={(e) => setSlideQuoteText(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
              />
            </div>
          )}

          {activeSlideId === 'slide_closing' && (
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="slide-closing-url" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  بيانات التواصل الظاهرة بالشريحة
                </label>
                <input
                  id="slide-closing-url"
                  type="text"
                  dir="ltr"
                  value={slideClosingUrl}
                  onChange={(e) => setSlideClosingUrl(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular text-left"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="slide-qr-data" className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    بيانات رمز QR الخاص بشريحة الختام
                  </label>
                  <button
                    type="button"
                    onClick={() => setSlideQrData(OFFICIAL_PORTAL_URL)}
                    className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
                  >
                    توليد رابط البوابة
                  </button>
                </div>
                <input
                  id="slide-qr-data"
                  type="text"
                  dir="ltr"
                  value={slideQrData}
                  onChange={(e) => setSlideQrData(e.target.value)}
                  placeholder="أدخل الرابط أو النص ليصنع موضع QR الرمز تلقائياً"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular text-left"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Interactive 16:9 Slide Stage */}
      <div ref={slidePrintRef} className="rounded-xl overflow-hidden border border-[#CBD5E1] dark:border-[#334155] shadow-sm">
        <SlideDeckSvgRenderer
          slideId={activeSlideId}
          slideUid={`slide-active-${uid}`}
          svgRef={slideSvgRef}
          {...sharedSlideProps}
        />
      </div>

      {/* Thumbnail Strip for Quick Inspection of All 8 Slides */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
        {SLIDE_LAYOUT_TEMPLATES.map((meta) => (
          <button
            key={`thumb-${meta.id}`}
            type="button"
            onClick={() => setActiveSlideId(meta.id)}
            className={`group rounded-lg overflow-hidden border text-right transition-all ${
              activeSlideId === meta.id
                ? 'border-[#0284C7] ring-2 ring-[#0284C7]/25'
                : 'border-[#E2E8F0] dark:border-[#203959] hover:border-[#94A3B8] dark:hover:border-[#475569]'
            }`}
          >
            <div className="pointer-events-none">
              <SlideDeckSvgRenderer
                slideId={meta.id}
                slideUid={`thumb-${meta.id}-${uid}`}
                compactLabel={meta.label}
                {...sharedSlideProps}
              />
            </div>
            <div className="px-2.5 py-1.5 bg-[#F8FAFC] dark:bg-[#102238] border-t border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between text-[10.5px]">
              <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">{meta.label}</span>
              <span className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">{meta.indexLabel}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Hidden Clean 8-Slide Printable PDF Deck */}
      {!readOnlyShowcase && (
        <div className="sr-only" aria-hidden="true">
          <div ref={fullDeckPrintRef} className="itsu-keep-light space-y-6 bg-white p-4">
            {SLIDE_LAYOUT_TEMPLATES.map((meta) => (
              <div
                key={`print-slide-${meta.id}`}
                className="border border-[#E2E8F0] rounded-lg overflow-hidden break-after-page"
              >
                <SlideDeckSvgRenderer
                  slideId={meta.id}
                  slideUid={`print-${meta.id}-${uid}`}
                  compactLabel={meta.label}
                  {...sharedSlideProps}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
