/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: AcrylicDoorPlatePanel، StandsWayfindingPanels
 */
import { ArrowLeft, ArrowRight, ArrowUp, Download, FileText, Image as ImageIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { OFFICIAL_PORTAL_DISPLAY, OFFICIAL_PORTAL_URL } from '../../utils/media/cardVerification';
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
  CropMarksOverlay,
  EmbeddedSignageLogoMark,
  exportSignageBannerPng,
  SignageDimensionToolbar,
} from './SignageStagePrimitives';

type ArrowDirection = 'right' | 'left' | 'up';

interface SignagePanelProps {
  uid: string;
  isStaged: boolean;
  showCropMarks: boolean;
  readOnlyShowcase: boolean;
  onPrintElement?: (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string
  ) => Promise<void>;
}

export function AcrylicDoorPlatePanel({
  uid,
  isStaged,
  showCropMarks,
  readOnlyShowcase,
  onPrintElement,
}: SignagePanelProps) {
  const [doorRoom, setDoorRoom] = useState('مقر اتحاد الطلبة');
  const [doorSub, setDoorSub] = useState('مكتب الرئيس واللجان التنفيذية · الدور الأول');
  const [doorCode, setDoorCode] = useState('ROOM G-104');
  const [doorW, setDoorW] = useState(30);
  const [doorH, setDoorH] = useState(12);
  const [doorPdf, setDoorPdf] = useState<PrintFormatId>('a5-landscape');

  const doorSvgRef = useRef<SVGSVGElement>(null);
  const doorPrintRef = useRef<HTMLDivElement>(null);

  return (
    <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            5. اللوحة البابية الأكريليك (Architectural Door Plaque)
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(doorW, doorH)}</span> · لوحة أكريليك مزدوجة الطبقات مع مسامير ستانلس
          </p>
        </div>
        {!readOnlyShowcase && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => void exportSignageBannerPng(doorSvgRef.current, 'ITSU-Door', doorW, doorH, 1500)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>PNG</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadSvgElementAsSvg(doorSvgRef.current, `ITSU-Door-${doorW}x${doorH}cm`)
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
                    doorPrintRef.current,
                    doorPdf,
                    `طباعة / PDF اللوحة البابية (${doorW}×${doorH} سم)`,
                    `طباعة بروفة اللوحة البابية الأكريليك بمقاس ${PRINT_FORMAT_SPECS[doorPdf].label}.`
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#102238] transition-colors"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PDF ({PRINT_FORMAT_SPECS[doorPdf].shortName})</span>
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
              value={doorRoom}
              aria-label="اسم المقر أو القاعة"
              onChange={(e) => setDoorRoom(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
            />
            <input
              type="text"
              value={doorCode}
              aria-label="رمز المكتب أو القاعة"
              onChange={(e) => setDoorCode(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular"
              dir="ltr"
            />
            <input
              type="text"
              value={doorSub}
              aria-label="الوصف الفرعي للوحة الباب"
              onChange={(e) => setDoorSub(e.target.value)}
              className="sm:col-span-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
            />
          </div>

          <SignageDimensionToolbar
            widthCm={doorW}
            heightCm={doorH}
            onWidthChange={setDoorW}
            onHeightChange={setDoorH}
            presets={[
              { label: '30×12', w: 30, h: 12 },
              { label: '35×15', w: 35, h: 15 },
              { label: '25×10', w: 25, h: 10 },
            ]}
            pdfFormat={doorPdf}
            onPdfFormatChange={setDoorPdf}
          />
        </>
      )}

      <ArchitecturalSignageStage
        kind="door"
        staged={isStaged}
        dimensionsText={formatCmDimensions(doorW, doorH)}
      >
        <div ref={doorPrintRef}>
          <svg
            ref={doorSvgRef}
            viewBox="0 0 600 240"
            direction="ltr"
            style={{ direction: 'ltr' }}
            className="w-full"
            role="img"
            aria-label="معاينة اللوحة البابية الأكريليك الرسمية"
          >
            <defs>
              <linearGradient id={`doorSlate-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0F172A" />
                <stop offset="50%" stopColor="#132138" />
                <stop offset="100%" stopColor="#09111F" />
              </linearGradient>
              <linearGradient id={`studGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="50%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#64748B" />
              </linearGradient>
            </defs>
            <rect width="600" height="240" rx="16" fill={`url(#doorSlate-${uid})`} />
            <rect x="8" y="8" width="584" height="224" rx="12" fill="none" stroke="#38BDF8" strokeOpacity="0.22" strokeWidth="1.2" />
            <rect x="0" y="0" width="14" height="240" fill="#0284C7" />
            <rect x="14" y="0" width="6" height="240" fill="#10B981" />

            {[
              [36, 26],
              [570, 26],
              [36, 214],
              [570, 214],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="7.5" fill="#09101E" />
                <circle cx={cx} cy={cy} r="5.8" fill={`url(#studGrad-${uid})`} stroke="#E2E8F0" strokeWidth="0.9" />
                <circle cx={cx - 1.5} cy={cy - 1.5} r="1.5" fill="#FFFFFF" opacity="0.85" />
              </g>
            ))}

            <EmbeddedSignageLogoMark appearance="mono-light" x={464} y={76} scale={1.38} />
            <rect x="52" y="42" width="108" height="22" rx="4" fill="#0B2239" stroke="#38BDF8" strokeOpacity="0.4" strokeWidth="1" />
            <text x="106" y="56.5" textAnchor="middle" fill="#38BDF8" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {doorCode}
            </text>

            <text x="444" y="114" textAnchor="end" fill="#FFFFFF" fontSize="29" fontWeight="800" fontFamily="Cairo, sans-serif">
              {doorRoom}
            </text>
            <text x="444" y="148" textAnchor="end" fill="#CBD5E1" fontSize="13.5" fontFamily="Cairo, sans-serif">
              {doorSub}
            </text>
            <line x1="200" y1="168" x2="444" y2="168" stroke="#334155" strokeWidth="1" />
            <text x="444" y="188" textAnchor="end" fill="#10B981" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              ITSU · FACULTY OF IT · SEBHA UNIVERSITY
            </text>
            {showCropMarks && (
              <CropMarksOverlay width={600} height={240} label={`${doorW} × ${doorH} CM`} />
            )}
          </svg>
        </div>
      </ArchitecturalSignageStage>
    </section>
  );
}

export function StandsWayfindingPanels({
  uid,
  isStaged,
  showCropMarks,
  readOnlyShowcase,
  onPrintElement,
}: SignagePanelProps) {
  // 6. Roll-up Stand State
  const [rollupTag, setRollupTag] = useState('فعاليات الموسم 2026');
  const [rollupTitle, setRollupTitle] = useState('ملتقى الابتكار والتحول الرقمي');
  const [rollupSub, setRollupSub] = useState('ورش عمل تخصصية · مسابقات برمجية · مشاريع تخرج طلابية');
  const [ruW, setRuW] = useState(85);
  const [ruH, setRuH] = useState(200);
  const [ruPdf, setRuPdf] = useState<PrintFormatId>('a4-portrait');
  const [rollupQrData, setRollupQrData] = useState(
    readOnlyShowcase ? `${OFFICIAL_PORTAL_URL}?section=initiatives` : ''
  );

  // 7. Directional Wayfinding Stand State
  const [wayTitle, setWayTitle] = useState('قاعة المناقشات والورش الرئيسية (A1)');
  const [wayDetail, setWayDetail] = useState('الدور الثاني · الجناح الشرقي لتقنية المعلومات');
  const [wayDistance, setWayDistance] = useState('25 م · يساراً');
  const [wayDir, setWayDir] = useState<ArrowDirection>('left');
  const [wayW, setWayW] = useState(60);
  const [wayH, setWayH] = useState(90);
  const [wayPdf, setWayPdf] = useState<PrintFormatId>('a4-portrait');

  const rollupSvgRef = useRef<SVGSVGElement>(null);
  const rollupPrintRef = useRef<HTMLDivElement>(null);
  const waySvgRef = useRef<SVGSVGElement>(null);
  const wayPrintRef = useRef<HTMLDivElement>(null);

  const rollupTitleLines = wrapSvgTextLines(rollupTitle, 17, 3);
  const rollupSubLines = wrapSvgTextLines(rollupSub, 28, 3);
  const wayTitleLines = wrapSvgTextLines(wayTitle, 22, 3);

  return (
    <>
      {/* 6. Roll-up Stand */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              6. لافتة الوقوف المعمارية (Roll-up Stand)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(ruW, ruH)}</span> · أمان سفلي 15 سم داخل البكرة
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void exportSignageBannerPng(rollupSvgRef.current, 'ITSU-Rollup', ruW, ruH, 1020)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvgElementAsSvg(rollupSvgRef.current, `ITSU-Rollup-${ruW}x${ruH}cm`)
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
                      rollupPrintRef.current,
                      ruPdf,
                      `طباعة / PDF لافتة Roll-up (${ruW}×${ruH} سم)`,
                      `طباعة بروفة لافتة Roll-up بمقاس ${PRINT_FORMAT_SPECS[ruPdf].label}.`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#102238] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF ({PRINT_FORMAT_SPECS[ruPdf].shortName})</span>
                </button>
              )}
            </div>
          )}
        </div>

        {!readOnlyShowcase && (
          <>
            <div className="space-y-2 text-xs">
              <input
                type="text"
                value={rollupTag}
                aria-label="شارة موسم اللافتة"
                onChange={(e) => setRollupTag(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
              <input
                type="text"
                value={rollupTitle}
                aria-label="العنوان الرئيسي للافتة"
                onChange={(e) => setRollupTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
              />
              <input
                type="text"
                value={rollupSub}
                aria-label="السطر الفرعي للافتة"
                onChange={(e) => setRollupSub(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={rollupQrData}
                  aria-label="بيانات رمز QR للافتة Roll-up"
                  onChange={(e) => setRollupQrData(e.target.value)}
                  placeholder="أدخل رابط التسجيل أو المبادرة ليظهر رمز QR في أسفل Roll-up"
                  className="flex-1 min-w-[180px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular text-left"
                />
                <button
                  type="button"
                  onClick={() =>
                    setRollupQrData(
                      `${OFFICIAL_PORTAL_URL}?initiative=${encodeURIComponent(rollupTitle)}`
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0284C7]/20 text-[#0369A1] dark:text-[#38BDF8] font-semibold whitespace-nowrap"
                >
                  توليد تلقائي للـ QR
                </button>
              </div>
            </div>

            <SignageDimensionToolbar
              widthCm={ruW}
              heightCm={ruH}
              onWidthChange={setRuW}
              onHeightChange={setRuH}
              presets={[
                { label: '85×200', w: 85, h: 200 },
                { label: '80×200', w: 80, h: 200 },
                { label: '100×200', w: 100, h: 200 },
              ]}
              pdfFormat={ruPdf}
              onPdfFormatChange={setRuPdf}
            />
          </>
        )}

        <ArchitecturalSignageStage
          kind="rollup"
          staged={isStaged}
          dimensionsText={formatCmDimensions(ruW, ruH)}
        >
          <div ref={rollupPrintRef} className="flex justify-center">
            <svg
              ref={rollupSvgRef}
              viewBox="0 0 255 585"
              direction="ltr"
              style={{ direction: 'ltr' }}
              className="w-64 bg-white"
              role="img"
              aria-label="معاينة لافتة الوقوف Roll-up"
            >
              <defs>
                <linearGradient id={`ruTop-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#09101E" />
                  <stop offset="65%" stopColor="#0F172A" />
                  <stop offset="100%" stopColor="#0369A1" />
                </linearGradient>
                <linearGradient id={`aluCassette-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#64748B" />
                  <stop offset="30%" stopColor="#E2E8F0" />
                  <stop offset="68%" stopColor="#CBD5E1" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>
                <pattern id={`ruDots-${uid}`} width="14" height="14" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="0.9" fill="#0284C7" fillOpacity="0.1" />
                </pattern>
              </defs>

              <rect width="255" height="555" fill="#F8FAFC" />
              <rect width="255" height="555" fill={`url(#ruDots-${uid})`} />
              <path d="M0 0 H255 V178 L127.5 198 L0 178 Z" fill={`url(#ruTop-${uid})`} />
              <path d="M0 178 L127.5 198 L255 178" fill="none" stroke="#10B981" strokeWidth="3.5" />

              <EmbeddedSignageLogoMark appearance="mono-light" x={96} y={24} scale={0.98} />
              <text x="127.5" y="108" textAnchor="middle" fill="#FFFFFF" fontSize="15.5" fontWeight="800" fontFamily="Cairo, sans-serif">
                اتحاد الطلبة
              </text>
              <text x="127.5" y="128" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="Cairo, sans-serif">
                كلية تقنية المعلومات · جامعة سبها
              </text>
              <text x="127.5" y="148" textAnchor="middle" fill="#38BDF8" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                ITSU · 2026
              </text>

              <rect x="46" y="218" width="163" height="24" rx="5" fill="#047857" />
              <text x="127.5" y="233.5" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="Cairo, sans-serif">
                {rollupTag}
              </text>

              <rect x="16" y="258" width="223" height="146" rx="10" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
              <rect x="112" y="270" width="31" height="3" rx="1.5" fill="#0284C7" />

              {rollupTitleLines.map((line, idx) => (
                <text
                  key={`rt-${idx}`}
                  x="127.5"
                  y={298 + idx * 24}
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize="17"
                  fontWeight="800"
                  fontFamily="Cairo, sans-serif"
                >
                  {line}
                </text>
              ))}
              {rollupSubLines.map((line, idx) => (
                <text
                  key={`rs-${idx}`}
                  x="127.5"
                  y={312 + rollupTitleLines.length * 24 + idx * 15}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="9.8"
                  fontFamily="IBM Plex Sans Arabic, Cairo, sans-serif"
                >
                  {line}
                </text>
              ))}

              <rect x="0" y="420" width="255" height="94" fill="#0F172A" />
              <rect x="0" y="420" width="255" height="2.5" fill="#0284C7" />
              <text x="176" y="460" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="700" fontFamily="Cairo, sans-serif">
                سجّل حضورك الإلكتروني
              </text>
              <text x="176" y="479" textAnchor="middle" fill="#10B981" fontSize="7.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {OFFICIAL_PORTAL_DISPLAY}
              </text>
              <EmbeddedDynamicQrSlot x={24} y={440} size={54} value={rollupQrData} />

              <rect x="0" y="514" width="255" height="41" fill="#E2E8F0" />
              <text x="127.5" y="538" textAnchor="middle" fill="#475569" fontSize="8.8" fontWeight="600" fontFamily="Cairo, sans-serif">
                منطقة أمان سفلية 15 سم داخل البكرة
              </text>

              <rect x="8" y="555" width="239" height="18" rx="4" fill={`url(#aluCassette-${uid})`} stroke="#64748B" strokeWidth="0.9" />
              <rect x="28" y="573" width="38" height="6" rx="2" fill="#334155" />
              <rect x="189" y="573" width="38" height="6" rx="2" fill="#334155" />

              {showCropMarks && (
                <CropMarksOverlay width={255} height={555} label={`${ruW} × ${ruH} CM`} />
              )}
            </svg>
          </div>
        </ArchitecturalSignageStage>
      </section>

      {/* 7. Directional Wayfinding Stand */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              7. لوحة التوجيه الميداني بالأسهم (Wayfinding Totem)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(wayW, wayH)}</span> · إرشاد عالي الوضوح للقاعات والمسارات
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void exportSignageBannerPng(waySvgRef.current, 'ITSU-Wayfinding', wayW, wayH, 1200)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvgElementAsSvg(waySvgRef.current, `ITSU-Wayfinding-${wayW}x${wayH}cm`)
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
                      wayPrintRef.current,
                      wayPdf,
                      `طباعة / PDF لوحة التوجيه (${wayW}×${wayH} سم)`,
                      `طباعة بروفة لوحة التوجيه الميداني بمقاس ${PRINT_FORMAT_SPECS[wayPdf].label}.`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#102238] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF ({PRINT_FORMAT_SPECS[wayPdf].shortName})</span>
                </button>
              )}
            </div>
          )}
        </div>

        {!readOnlyShowcase ? (
          <>
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={wayTitle}
                  aria-label="اسم القاعة أو الوجهة"
                  onChange={(e) => setWayTitle(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
                />
                <input
                  type="text"
                  value={wayDistance}
                  aria-label="المسافة والاتجاه التقريبي"
                  onChange={(e) => setWayDistance(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
                />
              </div>
              <input
                type="text"
                value={wayDetail}
                aria-label="تفاصيل الدور والجناح"
                onChange={(e) => setWayDetail(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
            </div>

            <SignageDimensionToolbar
              widthCm={wayW}
              heightCm={wayH}
              onWidthChange={setWayW}
              onHeightChange={setWayH}
              presets={[
                { label: '60×90', w: 60, h: 90 },
                { label: '70×120', w: 70, h: 120 },
                { label: '50×70', w: 50, h: 70 },
              ]}
              pdfFormat={wayPdf}
              onPdfFormatChange={setWayPdf}
            />
          </>
        ) : null}

        <div className="flex items-center gap-2 pt-1 text-xs">
          <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">اتجاه السهم:</span>
          {[
            { id: 'left' as ArrowDirection, label: 'يسار', Icon: ArrowLeft },
            { id: 'up' as ArrowDirection, label: 'أمام', Icon: ArrowUp },
            { id: 'right' as ArrowDirection, label: 'يمين', Icon: ArrowRight },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setWayDir(id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors ${
                wayDir === id
                  ? 'bg-[#0284C7] text-white border-[#0284C7]'
                  : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <ArchitecturalSignageStage
          kind="wayfinding"
          staged={isStaged}
          dimensionsText={formatCmDimensions(wayW, wayH)}
        >
          <div ref={wayPrintRef} className="flex justify-center">
            <svg
              ref={waySvgRef}
              viewBox="0 0 260 390"
              direction="ltr"
              style={{ direction: 'ltr' }}
              className="w-64"
              role="img"
              aria-label="معاينة لوحة التوجيه الميداني بالأسهم"
            >
              <defs>
                <linearGradient id={`wayBg-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#09101E" />
                  <stop offset="100%" stopColor="#0F172A" />
                </linearGradient>
              </defs>
              <rect width="260" height="390" fill={`url(#wayBg-${uid})`} />
              <rect x="0" y="0" width="260" height="6" fill="#0284C7" />
              <EmbeddedSignageLogoMark appearance="mono-light" x={196} y={24} scale={0.76} />
              <text x="184" y="47" textAnchor="end" fill="#FFFFFF" fontSize="13.5" fontWeight="800" fontFamily="Cairo, sans-serif">
                إرشاد الفعالية
              </text>
              <text x="184" y="63" textAnchor="end" fill="#10B981" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                ITSU WAYFINDING
              </text>

              <circle cx="130" cy="148" r="54" fill="#0B2239" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" />
              <circle cx="130" cy="148" r="42" fill="#0284C7" />
              {wayDir === 'left' && (
                <path
                  d="M148 148 H114 M127 134 L111 148 L127 162"
                  stroke="#FFFFFF"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              )}
              {wayDir === 'right' && (
                <path
                  d="M112 148 H146 M133 134 L149 148 L133 162"
                  stroke="#FFFFFF"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              )}
              {wayDir === 'up' && (
                <path
                  d="M130 166 V130 M116 144 L130 128 L144 144"
                  stroke="#FFFFFF"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              )}

              <rect x="74" y="212" width="112" height="22" rx="5" fill="#062925" stroke="#10B981" strokeOpacity="0.55" strokeWidth="1" />
              <text x="130" y="226.5" textAnchor="middle" direction="rtl" fill="#10B981" fontSize="10.5" fontWeight="800" fontFamily="Cairo, sans-serif">
                {wayDistance}
              </text>

              {wayTitleLines.map((line, idx) => (
                <text
                  key={`wt-${idx}`}
                  x="130"
                  y={260 + idx * 21}
                  textAnchor="middle"
                  direction="rtl"
                  fill="#FFFFFF"
                  fontSize="14.5"
                  fontWeight="800"
                  fontFamily="Cairo, sans-serif"
                >
                  {line}
                </text>
              ))}
              <text x="130" y={272 + wayTitleLines.length * 21} textAnchor="middle" direction="rtl" fill="#CBD5E1" fontSize="9.8" fontFamily="Cairo, sans-serif">
                {wayDetail}
              </text>

              <rect x="0" y="364" width="260" height="26" fill="#10B981" />
              <text x="130" y="381" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="800" fontFamily="Cairo, sans-serif">
                جامعة سبها · كلية تقنية المعلومات
              </text>
              {showCropMarks && (
                <CropMarksOverlay width={260} height={390} label={`${wayW} × ${wayH} CM`} />
              )}
            </svg>
          </div>
        </ArchitecturalSignageStage>
      </section>
    </>
  );
}
