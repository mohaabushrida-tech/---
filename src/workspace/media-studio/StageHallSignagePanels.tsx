/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: StageHallSignagePanels
 */
import { Download, FileText, Image as ImageIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { OFFICIAL_PORTAL_URL } from '../../utils/media/cardVerification';
import {
  downloadSvgElementAsSvg,
  PRINT_FORMAT_SPECS,
  wrapSvgTextLines,
  type PrintFormatId,
} from '../../utils/media/printSystem';
import { formatCmDimensions } from '../../utils/committees/studioSpecs';
import { EmbeddedDynamicQrSlot } from '../../core/ui/ItsuBrand';
import {
  ArchitecturalSignageStage,
  computeAutoFitFontSize,
  CropMarksOverlay,
  EmbeddedSignageLogoMark,
  exportSignageBannerPng,
  getSignageStylePalette,
  SignageDimensionToolbar,
  type SignageDesignStyle,
} from './SignageStagePrimitives';

interface StageHallSignagePanelsProps {
  uid: string;
  isStaged: boolean;
  showCropMarks: boolean;
  readOnlyShowcase: boolean;
  designStyle?: SignageDesignStyle;
  sponsorLogoUrl?: string;
  backdropPhotoUrl?: string;
  backdropOpacity?: number;
  onPrintElement?: (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string
  ) => Promise<void>;
}

export function StageHallSignagePanels({
  uid,
  isStaged,
  showCropMarks,
  readOnlyShowcase,
  designStyle = 'navy_formal',
  sponsorLogoUrl = '',
  backdropPhotoUrl = '',
  backdropOpacity = 62,
  onPrintElement,
}: StageHallSignagePanelsProps) {
  const palette = getSignageStylePalette(designStyle);
  const scrimAlpha = Math.max(0.2, Math.min(0.92, backdropOpacity / 100));
  // 1. Stage Backdrop State
  const [backdropTitle, setBackdropTitle] = useState('المؤتمر الطلابي السنوي لتقنية المعلومات');
  const [backdropSub, setBackdropSub] = useState('كلية تقنية المعلومات — جامعة سبها');
  const [backdropBadge, setBackdropBadge] = useState('ITSU ANNUAL SUMMIT · 2026');
  const [bdW, setBdW] = useState(300);
  const [bdH, setBdH] = useState(220);
  const [bdPdf, setBdPdf] = useState<PrintFormatId>('a4-landscape');

  // 2. Hall Entrance Wide Banner State
  const [entranceTitle, setEntranceTitle] = useState('أهلاً بكم في أسبوع الابتكار التقني 2026');
  const [entranceVenue, setEntranceVenue] = useState('المدرج الرئيسي · مبنى تقنية المعلومات · جامعة سبها');
  const [entW, setEntW] = useState(240);
  const [entH, setEntH] = useState(90);
  const [entPdf, setEntPdf] = useState<PrintFormatId>('a4-landscape');
  const [entranceQrData, setEntranceQrData] = useState(
    readOnlyShowcase ? `${OFFICIAL_PORTAL_URL}?section=events` : ''
  );

  // 3. Podium Skirt Banner State
  const [podiumTitle, setPodiumTitle] = useState('منصة المتحدثين واللجنة العلمية');
  const [podiumMeta, setPodiumMeta] = useState('اتحاد الطلبة — كلية تقنية المعلومات');
  const [podW, setPodW] = useState(180);
  const [podH, setPodH] = useState(75);
  const [podPdf, setPodPdf] = useState<PrintFormatId>('a4-landscape');

  // 4. Registration Desk Board State
  const [deskTitle, setDeskTitle] = useState('مكتب استقبال وتسجيل المشاركين');
  const [deskHint, setDeskHint] = useState('امسح رمز QR لتأكيد الحضور الإلكتروني واستلام البطاقة');
  const [deskLane, setDeskLane] = useState('مسار 01 · التسجيل السريع');
  const [deskW, setDeskW] = useState(80);
  const [deskH, setDeskH] = useState(40);
  const [deskPdf, setDeskPdf] = useState<PrintFormatId>('a4-landscape');
  const [deskQrData, setDeskQrData] = useState(
    readOnlyShowcase ? `${OFFICIAL_PORTAL_URL}?checkin=lane-01` : ''
  );

  const backdropSvgRef = useRef<SVGSVGElement>(null);
  const backdropPrintRef = useRef<HTMLDivElement>(null);
  const entranceSvgRef = useRef<SVGSVGElement>(null);
  const entrancePrintRef = useRef<HTMLDivElement>(null);
  const podiumSvgRef = useRef<SVGSVGElement>(null);
  const podiumPrintRef = useRef<HTMLDivElement>(null);
  const deskSvgRef = useRef<SVGSVGElement>(null);
  const deskPrintRef = useRef<HTMLDivElement>(null);

  const backdropTitleLines = wrapSvgTextLines(backdropTitle, 28, 2);
  const entranceTitleLines = wrapSvgTextLines(entranceTitle, 20, 2);

  return (
    <>
      {/* 1. Stage Backdrop */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              1. خلفية المنصة والمسرح (Stage Backdrop)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(bdW, bdH)}</span> · منطقة أمان سفلية 70 سم خلف المتحدثين
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void exportSignageBannerPng(backdropSvgRef.current, 'ITSU-Backdrop', bdW, bdH, 2400)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvgElementAsSvg(backdropSvgRef.current, `ITSU-Backdrop-${bdW}x${bdH}cm`)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#102238] transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              {onPrintElement && (
                <button
                  type="button"
                  onClick={() =>
                    void onPrintElement(
                      backdropPrintRef.current,
                      bdPdf,
                      `طباعة / PDF خلفية المنصة (${bdW}×${bdH} سم)`,
                      `طباعة بروفة خلفية المسرح بمقاس الورق ${PRINT_FORMAT_SPECS[bdPdf].label}.`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#102238] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF ({PRINT_FORMAT_SPECS[bdPdf].shortName})</span>
                </button>
              )}
            </div>
          )}
        </div>

        {!readOnlyShowcase && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <input
                type="text"
                value={backdropTitle}
                aria-label="عنوان خلفية المسرح"
                onChange={(e) => setBackdropTitle(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
              />
              <input
                type="text"
                value={backdropBadge}
                aria-label="الشارة التعريفية أعلى المسرح"
                onChange={(e) => setBackdropBadge(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular"
                dir="ltr"
              />
              <input
                type="text"
                value={backdropSub}
                aria-label="السطر الفرعي لخلفية المسرح"
                onChange={(e) => setBackdropSub(e.target.value)}
                className="sm:col-span-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
            </div>

            <SignageDimensionToolbar
              widthCm={bdW}
              heightCm={bdH}
              onWidthChange={setBdW}
              onHeightChange={setBdH}
              presets={[
                { label: '300×220', w: 300, h: 220 },
                { label: '400×250', w: 400, h: 250 },
                { label: '240×180', w: 240, h: 180 },
              ]}
              pdfFormat={bdPdf}
              onPdfFormatChange={setBdPdf}
            />
          </>
        )}

        <ArchitecturalSignageStage
          kind="backdrop"
          staged={isStaged}
          dimensionsText={formatCmDimensions(bdW, bdH)}
        >
          <div ref={backdropPrintRef}>
            <svg
              ref={backdropSvgRef}
              viewBox="0 0 600 440"
              direction="ltr"
              style={{ direction: 'ltr' }}
              className="w-full rounded-lg border border-[#1E293B]"
              role="img"
              aria-label="معاينة خلفية المنصة والمسرح"
            >
              <defs>
                <linearGradient id={`stageBg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={palette.bgStart} />
                  <stop offset="100%" stopColor={palette.bgEnd} />
                </linearGradient>
                <linearGradient id={`stageBeam-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={palette.accent} stopOpacity="0" />
                  <stop offset="50%" stopColor={palette.accent} stopOpacity="0.45" />
                  <stop offset="100%" stopColor={palette.secondary} stopOpacity="0" />
                </linearGradient>
                <radialGradient id={`stageSpot-${uid}`} cx="50%" cy="22%" r="62%">
                  <stop offset="0%" stopColor={palette.accent} stopOpacity="0.12" />
                  <stop offset="100%" stopColor={palette.bgStart} stopOpacity="0" />
                </radialGradient>
                <pattern id={`stageDots-${uid}`} width="24" height="24" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.1" fill={palette.accent} fillOpacity="0.18" />
                </pattern>
              </defs>

              <rect width="600" height="440" fill={`url(#stageBg-${uid})`} />
              {backdropPhotoUrl && (
                <>
                  <image
                    href={backdropPhotoUrl}
                    x="0"
                    y="0"
                    width="600"
                    height="440"
                    preserveAspectRatio="xMidYMid slice"
                  />
                  <rect
                    width="600"
                    height="440"
                    fill={palette.isLight ? '#FFFFFF' : '#0B172A'}
                    fillOpacity={scrimAlpha}
                  />
                </>
              )}
              <rect width="600" height="440" fill={`url(#stageDots-${uid})`} />
              <rect width="600" height="440" fill={`url(#stageSpot-${uid})`} />
              <rect x="0" y="96" width="600" height="2" fill={`url(#stageBeam-${uid})`} />

              <EmbeddedSignageLogoMark appearance={palette.logoAppearance} x={516} y={24} scale={0.88} />
              <text x="502" y="48" textAnchor="end" fill={palette.ink} fontSize="15" fontWeight="800" fontFamily="Cairo, sans-serif">
                اتحاد طلبة كلية تقنية المعلومات
              </text>
              <text x="502" y="66" textAnchor="end" fill={palette.muted} fontSize="11" fontFamily="Cairo, sans-serif">
                جامعة سبها · الهيئة التنفيذية للأنشطة والمؤتمرات
              </text>

              {sponsorLogoUrl ? (
                <g>
                  <rect x="28" y="28" width="94" height="44" rx="6" fill="#FFFFFF" fillOpacity="0.94" />
                  <image href={sponsorLogoUrl} x="34" y="34" width="82" height="32" preserveAspectRatio="xMidYMid meet" />
                </g>
              ) : (
                <>
                  <rect x="28" y="34" width="194" height="24" rx="5" fill={palette.surface} stroke={palette.accent} strokeOpacity="0.45" strokeWidth="1" />
                  <text x="125" y="49.5" textAnchor="middle" fill={palette.accent} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {backdropBadge}
                  </text>
                </>
              )}

              <rect x="44" y="114" width="512" height="176" rx="12" fill={palette.surface} fillOpacity={palette.isLight ? 0.88 : 0.62} stroke={palette.surfaceBorder} strokeWidth="1.2" />
              <rect x="256" y="128" width="88" height="4" rx="2" fill={palette.secondary} />

              {backdropTitleLines.map((line, idx) => (
                <text
                  key={`bd-${idx}`}
                  x="300"
                  y={176 + idx * 34}
                  textAnchor="middle"
                  fill={palette.ink}
                  fontSize={computeAutoFitFontSize(backdropTitle, 24, 28, 17)}
                  fontWeight="800"
                  fontFamily="Cairo, sans-serif"
                >
                  {line}
                </text>
              ))}
              <text x="300" y={194 + backdropTitleLines.length * 34} textAnchor="middle" fill={palette.accent} fontSize="12.5" fontWeight="600" fontFamily="Cairo, sans-serif">
                {backdropSub}
              </text>

              <rect x="0" y="308" width="600" height="132" fill={palette.isLight ? '#0F172A' : '#060B15'} fillOpacity="0.92" />
              <rect x="0" y="308" width="600" height="3" fill={palette.secondary} />
              <text x="300" y="346" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
                ITSU · SEBHA UNIVERSITY · FACULTY OF INFORMATION TECHNOLOGY
              </text>

              {showCropMarks && (
                <>
                  <path
                    d="M255 440 L264 366 L336 366 L345 440 Z M245 360 L355 360 L350 368 L250 368 Z"
                    fill="#1E293B"
                    fillOpacity="0.65"
                    stroke="#64748B"
                    strokeDasharray="3 2"
                    strokeWidth="1"
                  />
                  <text x="300" y="408" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="Cairo, sans-serif">
                    منطقة أمان سفلية 70 سم خلف المنصة
                  </text>
                  <CropMarksOverlay width={600} height={440} label={`${bdW} × ${bdH} CM`} />
                </>
              )}
            </svg>
          </div>
        </ArchitecturalSignageStage>
      </section>

      {/* 2. Hall Entrance Wide Banner */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              2. بانر مدخل القاعة الرئيسي (Entrance Wide Banner)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(entW, entH)}</span> · تصميم أفقي متباين لمداخل المدرجات والمعارض
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void exportSignageBannerPng(entranceSvgRef.current, 'ITSU-Entrance', entW, entH, 2400)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvgElementAsSvg(entranceSvgRef.current, `ITSU-Entrance-${entW}x${entH}cm`)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#102238] transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              {onPrintElement && (
                <button
                  type="button"
                  onClick={() =>
                    void onPrintElement(
                      entrancePrintRef.current,
                      entPdf,
                      `طباعة / PDF بانر المدخل (${entW}×${entH} سم)`,
                      `طباعة بروفة بانر مدخل القاعة بمقاس ${PRINT_FORMAT_SPECS[entPdf].label}.`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#102238] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF ({PRINT_FORMAT_SPECS[entPdf].shortName})</span>
                </button>
              )}
            </div>
          )}
        </div>

        {!readOnlyShowcase && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                value={entranceTitle}
                aria-label="عنوان بانر المدخل"
                onChange={(e) => setEntranceTitle(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
              />
              <input
                type="text"
                value={entranceVenue}
                aria-label="مكان وتفاصيل المدخل"
                onChange={(e) => setEntranceVenue(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
              <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={entranceQrData}
                  aria-label="بيانات رمز QR لبانر المدخل"
                  onChange={(e) => setEntranceQrData(e.target.value)}
                  placeholder="أدخل رابط الفعالية أو النص ليُصنع رمز QR مباشرة داخل الموضع"
                  className="flex-1 min-w-[200px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular text-left"
                />
                <button
                  type="button"
                  onClick={() =>
                    setEntranceQrData(
                      `${OFFICIAL_PORTAL_URL}?event=${encodeURIComponent(entranceTitle)}`
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0284C7]/20 text-[#0369A1] dark:text-[#38BDF8] font-semibold whitespace-nowrap"
                >
                  توليد تلقائي للـ QR
                </button>
              </div>
            </div>

            <SignageDimensionToolbar
              widthCm={entW}
              heightCm={entH}
              onWidthChange={setEntW}
              onHeightChange={setEntH}
              presets={[
                { label: '240×90', w: 240, h: 90 },
                { label: '300×100', w: 300, h: 100 },
                { label: '200×80', w: 200, h: 80 },
              ]}
              pdfFormat={entPdf}
              onPdfFormatChange={setEntPdf}
            />
          </>
        )}

        <ArchitecturalSignageStage
          kind="entrance"
          staged={isStaged}
          dimensionsText={formatCmDimensions(entW, entH)}
        >
          <div ref={entrancePrintRef}>
            <svg
              ref={entranceSvgRef}
              viewBox="0 0 640 240"
              direction="ltr"
              style={{ direction: 'ltr' }}
              className="w-full bg-white"
              role="img"
              aria-label="معاينة بانر مدخل القاعة الرئيسي"
            >
              <defs>
                <linearGradient id={`entSide-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0F172A" />
                  <stop offset="100%" stopColor="#08243E" />
                </linearGradient>
                <pattern id={`entGrid-${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1" fill="#0284C7" fillOpacity="0.12" />
                </pattern>
              </defs>

              <rect width="640" height="240" fill={palette.isLight ? '#FFFFFF' : palette.bgStart} />
              {backdropPhotoUrl && (
                <>
                  <image href={backdropPhotoUrl} x="0" y="0" width="640" height="240" preserveAspectRatio="xMidYMid slice" />
                  <rect width="640" height="240" fill={palette.isLight ? '#FFFFFF' : '#0B172A'} fillOpacity={scrimAlpha} />
                </>
              )}
              <rect width="640" height="240" fill={`url(#entGrid-${uid})`} />
              <polygon points="455,0 640,0 640,240 420,240" fill={`url(#entSide-${uid})`} />
              <polygon points="444,0 458,0 423,240 409,240" fill={palette.accent} />
              <polygon points="436,0 444,0 409,240 401,240" fill={palette.secondary} />

              <EmbeddedSignageLogoMark appearance="mono-light" x={508} y={56} scale={1.18} />
              <text x="546" y="156" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800" fontFamily="Cairo, sans-serif">
                اتحاد الطلبة
              </text>
              <text x="546" y="176" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="Cairo, sans-serif">
                كلية تقنية المعلومات
              </text>
              <text x="546" y="196" textAnchor="middle" fill="#10B981" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                ITSU · SEBHA
              </text>

              {sponsorLogoUrl && (
                <g>
                  <rect x="134" y="24" width="76" height="36" rx="5" fill="#FFFFFF" fillOpacity="0.95" />
                  <image href={sponsorLogoUrl} x="140" y="28" width="64" height="28" preserveAspectRatio="xMidYMid meet" />
                </g>
              )}

              <rect x="266" y="34" width="126" height="22" rx="4" fill={palette.isLight ? '#ECFDF5' : palette.surface} stroke={palette.secondary} strokeWidth="1" />
              <text x="329" y="48.5" textAnchor="middle" fill={palette.secondary} fontSize="10.5" fontWeight="800" fontFamily="Cairo, sans-serif">
                مدخل الفعالية الرئيسي
              </text>

              {entranceTitleLines.map((line, idx) => (
                <text
                  key={`ent-${idx}`}
                  x="390"
                  y={94 + idx * 30}
                  textAnchor="end"
                  fill={palette.ink}
                  fontSize={computeAutoFitFontSize(entranceTitle, 20, 24, 15)}
                  fontWeight="800"
                  fontFamily="Cairo, sans-serif"
                >
                  {line}
                </text>
              ))}
              <text x="390" y={114 + entranceTitleLines.length * 30} textAnchor="end" fill={palette.muted} fontSize="11.5" fontWeight="600" fontFamily="Cairo, sans-serif">
                {entranceVenue}
              </text>

              <rect x="24" y="48" width="96" height="144" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.4" />
              <EmbeddedDynamicQrSlot x={37} y={62} size={70} value={entranceQrData} />
              <text x="72" y="156" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="800" fontFamily="Cairo, sans-serif">
                بطاقة الدخول والجدول
              </text>
              <text x="72" y="172" textAnchor="middle" fill="#0369A1" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                SCAN TO CHECK-IN
              </text>

              {showCropMarks && (
                <CropMarksOverlay width={640} height={240} label={`${entW} × ${entH} CM`} lightStroke="#0284C7" />
              )}
            </svg>
          </div>
        </ArchitecturalSignageStage>
      </section>

      {/* 3. Podium Skirt Banner */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              3. ستارة المنصة وطاولة المتحدثين (Podium Drape)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(podW, podH)}</span> · قماش مشدود بدرزات علوية وسفلية متوازنة
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void exportSignageBannerPng(podiumSvgRef.current, 'ITSU-Podium', podW, podH, 1800)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvgElementAsSvg(podiumSvgRef.current, `ITSU-Podium-${podW}x${podH}cm`)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#102238] transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              {onPrintElement && (
                <button
                  type="button"
                  onClick={() =>
                    void onPrintElement(
                      podiumPrintRef.current,
                      podPdf,
                      `طباعة / PDF ستارة المنصة (${podW}×${podH} سم)`,
                      `طباعة بروفة ستارة طاولة المتحدثين بمقاس ${PRINT_FORMAT_SPECS[podPdf].label}.`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#102238] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF ({PRINT_FORMAT_SPECS[podPdf].shortName})</span>
                </button>
              )}
            </div>
          )}
        </div>

        {!readOnlyShowcase && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                value={podiumTitle}
                aria-label="عنوان طاولة المنصة"
                onChange={(e) => setPodiumTitle(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
              />
              <input
                type="text"
                value={podiumMeta}
                aria-label="تفاصيل طاولة المنصة"
                onChange={(e) => setPodiumMeta(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
            </div>

            <SignageDimensionToolbar
              widthCm={podW}
              heightCm={podH}
              onWidthChange={setPodW}
              onHeightChange={setPodH}
              presets={[
                { label: '180×75', w: 180, h: 75 },
                { label: '200×80', w: 200, h: 80 },
                { label: '150×70', w: 150, h: 70 },
              ]}
              pdfFormat={podPdf}
              onPdfFormatChange={setPodPdf}
            />
          </>
        )}

        <ArchitecturalSignageStage
          kind="podium"
          staged={isStaged}
          dimensionsText={formatCmDimensions(podW, podH)}
        >
          <div ref={podiumPrintRef}>
            <svg
              ref={podiumSvgRef}
              viewBox="0 0 600 250"
              direction="ltr"
              style={{ direction: 'ltr' }}
              className="w-full"
              role="img"
              aria-label="معاينة ستارة طاولة المتحدثين"
            >
              <defs>
                <linearGradient id={`podBg-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={palette.bgStart} />
                  <stop offset="100%" stopColor={palette.bgEnd} />
                </linearGradient>
              </defs>
              <rect width="600" height="250" fill={`url(#podBg-${uid})`} />
              {backdropPhotoUrl && (
                <>
                  <image href={backdropPhotoUrl} x="0" y="0" width="600" height="250" preserveAspectRatio="xMidYMid slice" />
                  <rect width="600" height="250" fill={palette.isLight ? '#FFFFFF' : '#0B172A'} fillOpacity={scrimAlpha} />
                </>
              )}
              <rect x="0" y="0" width="600" height="8" fill={palette.accent} />
              <rect x="0" y="242" width="600" height="8" fill={palette.secondary} />
              <rect x="18" y="18" width="564" height="214" rx="10" fill="none" stroke={palette.surfaceBorder} strokeWidth="1" />

              <line x1="70" y1="64" x2="246" y2="64" stroke={palette.accent} strokeOpacity="0.45" strokeWidth="1.2" />
              <line x1="354" y1="64" x2="530" y2="64" stroke={palette.accent} strokeOpacity="0.45" strokeWidth="1.2" />
              <EmbeddedSignageLogoMark appearance={palette.logoAppearance} x={268} y={32} scale={1.0} />

              <text x="300" y="138" textAnchor="middle" fill={palette.ink} fontSize={computeAutoFitFontSize(podiumTitle, 24, 24, 17)} fontWeight="800" fontFamily="Cairo, sans-serif">
                {podiumTitle}
              </text>
              <rect x="145" y="156" width="310" height="28" rx="6" fill={palette.surface} stroke={palette.secondary} strokeOpacity="0.55" strokeWidth="1" />
              <text x="300" y="174.5" textAnchor="middle" fill={palette.secondary} fontSize="13.5" fontWeight="700" fontFamily="Cairo, sans-serif">
                {podiumMeta}
              </text>
              <text x="300" y="212" textAnchor="middle" fill={palette.muted} fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="1.8">
                ITSU · SEBHA UNIVERSITY · ACADEMIC SYMPOSIUMS
              </text>
              {showCropMarks && (
                <CropMarksOverlay width={600} height={250} label={`${podW} × ${podH} CM`} lightStroke={palette.isLight ? '#0284C7' : '#38BDF8'} />
              )}
            </svg>
          </div>
        </ArchitecturalSignageStage>
      </section>

      {/* 4. Registration Desk Sign */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              4. لافتة مكتب الاستقبال والتسجيل (Counter Board)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(deskW, deskH)}</span> · عالية التباين لقراءة واضحة من مسافة
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void exportSignageBannerPng(deskSvgRef.current, 'ITSU-Desk', deskW, deskH, 1600)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvgElementAsSvg(deskSvgRef.current, `ITSU-Desk-${deskW}x${deskH}cm`)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#102238] transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              {onPrintElement && (
                <button
                  type="button"
                  onClick={() =>
                    void onPrintElement(
                      deskPrintRef.current,
                      deskPdf,
                      `طباعة / PDF لافتة الاستقبال (${deskW}×${deskH} سم)`,
                      `طباعة بروفة لافتة مكتب التسجيل بمقاس ${PRINT_FORMAT_SPECS[deskPdf].label}.`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#102238] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF ({PRINT_FORMAT_SPECS[deskPdf].shortName})</span>
                </button>
              )}
            </div>
          )}
        </div>

        {!readOnlyShowcase && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <input
                type="text"
                value={deskTitle}
                aria-label="عنوان مكتب الاستقبال"
                onChange={(e) => setDeskTitle(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
              />
              <input
                type="text"
                value={deskLane}
                aria-label="رقم أو تصنيف مسار الاستقبال"
                onChange={(e) => setDeskLane(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
              <input
                type="text"
                value={deskHint}
                aria-label="تعليمات التسجيل على اللافتة"
                onChange={(e) => setDeskHint(e.target.value)}
                className="sm:col-span-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
              <div className="sm:col-span-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={deskQrData}
                  aria-label="بيانات رمز QR لمكتب الاستقبال"
                  onChange={(e) => setDeskQrData(e.target.value)}
                  placeholder="أدخل رابط التسجيل أو كود الجلسة لتوليد رمز QR في الموضع المخصص"
                  className="flex-1 min-w-[200px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular text-left"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDeskQrData(
                      `${OFFICIAL_PORTAL_URL}?checkin=${encodeURIComponent(deskLane)}`
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0284C7]/20 text-[#0369A1] dark:text-[#38BDF8] font-semibold whitespace-nowrap"
                >
                  توليد تلقائي للـ QR
                </button>
              </div>
            </div>

            <SignageDimensionToolbar
              widthCm={deskW}
              heightCm={deskH}
              onWidthChange={setDeskW}
              onHeightChange={setDeskH}
              presets={[
                { label: '80×40', w: 80, h: 40 },
                { label: '100×50', w: 100, h: 50 },
                { label: '60×30', w: 60, h: 30 },
              ]}
              pdfFormat={deskPdf}
              onPdfFormatChange={setDeskPdf}
            />
          </>
        )}

        <ArchitecturalSignageStage
          kind="desk"
          staged={isStaged}
          dimensionsText={formatCmDimensions(deskW, deskH)}
        >
          <div ref={deskPrintRef}>
            <svg
              ref={deskSvgRef}
              viewBox="0 0 600 300"
              direction="ltr"
              style={{ direction: 'ltr' }}
              className="w-full bg-white"
              role="img"
              aria-label="معاينة لافتة مكتب الاستقبال والتسجيل"
            >
              <rect width="600" height="300" fill={palette.isLight ? '#FFFFFF' : palette.bgStart} />
              <rect x="0" y="0" width="600" height="68" fill={palette.isLight ? '#0F172A' : palette.surface} />
              <EmbeddedSignageLogoMark appearance="mono-light" x={534} y={12} scale={0.72} />
              <text x="520" y="34" textAnchor="end" fill="#FFFFFF" fontSize="14.5" fontWeight="800" fontFamily="Cairo, sans-serif">
                اتحاد الطلبة · كلية تقنية المعلومات
              </text>
              <text x="520" y="51" textAnchor="end" fill="#CBD5E1" fontSize="10" fontFamily="Cairo, sans-serif">
                جامعة سبها · خدمة الطلبة والمشاركين
              </text>
              <rect x="24" y="21" width="160" height="24" rx="5" fill={palette.secondary} />
              <text x="104" y="36.5" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Cairo, sans-serif">
                {deskLane}
              </text>

              <rect x="192" y="94" width="380" height="162" rx="10" fill={palette.isLight ? '#F8FAFC' : palette.surface} stroke={palette.surfaceBorder} strokeWidth="1.2" />
              <rect x="564" y="112" width="8" height="126" rx="3" fill={palette.accent} />
              <text x="546" y="148" textAnchor="end" fill={palette.ink} fontSize={computeAutoFitFontSize(deskTitle, 21.5, 22, 16)} fontWeight="800" fontFamily="Cairo, sans-serif">
                {deskTitle}
              </text>
              <text x="546" y="184" textAnchor="end" fill={palette.muted} fontSize="13" fontWeight="600" fontFamily="Cairo, sans-serif">
                {deskHint}
              </text>
              <text x="546" y="232" textAnchor="end" fill={palette.accent} fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                CHECK-IN · BADGE PICKUP · HELP DESK
              </text>

              <rect x="28" y="94" width="144" height="162" rx="10" fill="#FFFFFF" stroke={palette.surfaceBorder} strokeWidth="1.6" />
              <EmbeddedDynamicQrSlot x={52} y={110} size={96} value={deskQrData} />
              <text x="100" y="232" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="800" fontFamily="Cairo, sans-serif">
                امسح الرمز لتسجيل الحضور
              </text>

              <rect x="0" y="286" width="600" height="14" fill={palette.accent} />
              {showCropMarks && (
                <CropMarksOverlay width={600} height={300} label={`${deskW} × ${deskH} CM`} lightStroke={palette.isLight ? '#0284C7' : '#38BDF8'} />
              )}
            </svg>
          </div>
        </ArchitecturalSignageStage>
      </section>
    </>
  );
}
