/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: ExtraSignagePanels
 */
import { Download, FileText, Image as ImageIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { OFFICIAL_PORTAL_URL } from '../../utils/media/cardVerification';
import {
  downloadSvgElementAsSvg,
  PRINT_FORMAT_SPECS,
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

interface ExtraSignagePanelsProps {
  uid: string;
  isStaged: boolean;
  showCropMarks: boolean;
  readOnlyShowcase: boolean;
  designStyle: SignageDesignStyle;
  sponsorLogoUrl: string;
  backdropPhotoUrl: string;
  backdropOpacity: number;
  onPrintElement?: (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string
  ) => Promise<void>;
}

type CrewBadgeRole = 'organizer' | 'press' | 'speaker' | 'volunteer';

const BADGE_ROLE_META: Record<CrewBadgeRole, { label: string; en: string; color: string }> = {
  organizer: { label: 'لجنة التنظيم', en: 'ORGANIZER', color: '#0284C7' },
  press: { label: 'فريق الإعلام والصحافة', en: 'MEDIA & PRESS', color: '#059669' },
  speaker: { label: 'ضيف ومتحدث رسمي', en: 'SPEAKER', color: '#0F172A' },
  volunteer: { label: 'إرشاد وتطوع', en: 'VOLUNTEER', color: '#0369A1' },
};

export function ExtraSignagePanels({
  uid,
  isStaged,
  showCropMarks,
  readOnlyShowcase,
  designStyle,
  sponsorLogoUrl,
  backdropPhotoUrl,
  backdropOpacity,
  onPrintElement,
}: ExtraSignagePanelsProps) {
  const palette = getSignageStylePalette(designStyle);
  const scrimAlpha = Math.max(0.2, Math.min(0.92, backdropOpacity / 100));

  // 8. Speaker Table Tent Card
  const [speakerName, setSpeakerName] = useState('د. عبد الله محمد الفيتوري');
  const [speakerRole, setSpeakerRole] = useState('أستاذ هندسة البرمجيات · متحدث رئيسي');
  const [tentEvent, setTentEvent] = useState('المؤتمر الطلابي لتقنية المعلومات 2026');
  const [tentW, setTentW] = useState(20);
  const [tentH, setTentH] = useState(10);
  const [tentPdf, setTentPdf] = useState<PrintFormatId>('a5-landscape');
  const tentSvgRef = useRef<SVGSVGElement>(null);
  const tentPrintRef = useRef<HTMLDivElement>(null);

  // 9. Press / Organizer Crew Badge
  const [badgeRole, setBadgeRole] = useState<CrewBadgeRole>('press');
  const [badgeName, setBadgeName] = useState('سالم عمر التباوي');
  const [badgeCommittee, setBadgeCommittee] = useState('لجنة الإعلام والهوية البصرية');
  const [badgeCode, setBadgeCode] = useState('PRESS-04');
  const [badgeQr, setBadgeQr] = useState(readOnlyShowcase ? OFFICIAL_PORTAL_URL : '');
  const [badgeW, setBadgeW] = useState(9);
  const [badgeH, setBadgeH] = useState(13);
  const [badgePdf, setBadgePdf] = useState<PrintFormatId>('a5-portrait');
  const badgeSvgRef = useRef<SVGSVGElement>(null);
  const badgePrintRef = useRef<HTMLDivElement>(null);

  const roleInfo = BADGE_ROLE_META[badgeRole];
  const speakerNameSize = computeAutoFitFontSize(speakerName, 26, 24, 17);
  const badgeNameSize = computeAutoFitFontSize(badgeName, 22, 18, 15);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* 8. Speaker Table Tent */}
      <section className="lg:col-span-7 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              8. بطاقة طاولة متحدث / لجنة (Table Tent)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(tentW, tentH)}</span> · قابلة للطي على طاولات المنصة والندوات
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  void exportSignageBannerPng(tentSvgRef.current, 'ITSU-TableTent', tentW, tentH, 1800)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvgElementAsSvg(tentSvgRef.current, `ITSU-TableTent-${tentW}x${tentH}cm`)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#102238]"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              {onPrintElement && (
                <button
                  type="button"
                  onClick={() =>
                    void onPrintElement(
                      tentPrintRef.current,
                      tentPdf,
                      `طباعة / PDF بطاقة طاولة (${tentW}×${tentH} سم)`,
                      `طباعة بروفة بطاقة الطاولة بمقاس ${PRINT_FORMAT_SPECS[tentPdf].label}.`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#102238]"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF ({PRINT_FORMAT_SPECS[tentPdf].shortName})</span>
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
                value={speakerName}
                aria-label="اسم المتحدث أو العضو"
                onChange={(e) => setSpeakerName(e.target.value)}
                placeholder="اسم المتحدث"
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
              />
              <input
                type="text"
                value={speakerRole}
                aria-label="الصفة أو المنصب"
                onChange={(e) => setSpeakerRole(e.target.value)}
                placeholder="الصفة / المنصب"
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
              <input
                type="text"
                value={tentEvent}
                aria-label="اسم الفعالية"
                onChange={(e) => setTentEvent(e.target.value)}
                placeholder="اسم الفعالية"
                className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
            </div>

            <SignageDimensionToolbar
              widthCm={tentW}
              heightCm={tentH}
              onWidthChange={setTentW}
              onHeightChange={setTentH}
              presets={[
                { label: '20×10', w: 20, h: 10 },
                { label: '24×12', w: 24, h: 12 },
                { label: '18×9', w: 18, h: 9 },
              ]}
              pdfFormat={tentPdf}
              onPdfFormatChange={setTentPdf}
            />
          </>
        )}

        <ArchitecturalSignageStage
          kind="table_tent"
          staged={isStaged}
          dimensionsText={formatCmDimensions(tentW, tentH)}
        >
          <div ref={tentPrintRef} className="w-full">
            <svg
              ref={tentSvgRef}
              viewBox="0 0 600 300"
              className="w-full h-auto block select-none"
              role="img"
              aria-label={`بطاقة طاولة للمتحدث ${speakerName}`}
            >
              <defs>
                <linearGradient id={`tentBg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={palette.bgStart} />
                  <stop offset="100%" stopColor={palette.bgEnd} />
                </linearGradient>
              </defs>

              <rect width="600" height="300" fill={`url(#tentBg-${uid})`} />
              {backdropPhotoUrl && (
                <>
                  <image
                    href={backdropPhotoUrl}
                    x="0"
                    y="0"
                    width="600"
                    height="300"
                    preserveAspectRatio="xMidYMid slice"
                  />
                  <rect
                    width="600"
                    height="300"
                    fill={palette.isLight ? '#FFFFFF' : '#0B172A'}
                    fillOpacity={scrimAlpha}
                  />
                </>
              )}

              <rect x="0" y="0" width="600" height="10" fill={palette.accent} />
              <rect x="0" y="290" width="600" height="10" fill={palette.secondary} />

              <EmbeddedSignageLogoMark
                x={516}
                y={28}
                scale={0.86}
                appearance={palette.logoAppearance}
              />
              {sponsorLogoUrl && (
                <g>
                  <rect
                    x="28"
                    y="28"
                    width="82"
                    height="42"
                    rx="6"
                    fill="#FFFFFF"
                    fillOpacity={palette.isLight ? 0.96 : 0.92}
                  />
                  <image
                    href={sponsorLogoUrl}
                    x="34"
                    y="33"
                    width="70"
                    height="32"
                    preserveAspectRatio="xMidYMid meet"
                  />
                </g>
              )}

              <text
                x="502"
                y="49"
                textAnchor="end"
                fill={palette.ink}
                fontSize="13"
                fontWeight="800"
                fontFamily="Cairo, sans-serif"
              >
                اتحاد طلبة كلية تقنية المعلومات
              </text>
              <text
                x="502"
                y="67"
                textAnchor="end"
                fill={palette.muted}
                fontSize="10.5"
                fontFamily="Cairo, sans-serif"
              >
                جامعة سبها · ITSU
              </text>

              <line
                x1="36"
                y1="92"
                x2="564"
                y2="92"
                stroke={palette.surfaceBorder}
                strokeWidth="1"
              />

              <text
                x="300"
                y="162"
                textAnchor="middle"
                fill={palette.ink}
                fontSize={speakerNameSize}
                fontWeight="800"
                fontFamily="Cairo, sans-serif"
              >
                {speakerName}
              </text>
              <text
                x="300"
                y="198"
                textAnchor="middle"
                fill={palette.secondary}
                fontSize="14.5"
                fontWeight="700"
                fontFamily="Cairo, sans-serif"
              >
                {speakerRole}
              </text>
              <text
                x="300"
                y="256"
                textAnchor="middle"
                fill={palette.muted}
                fontSize="11.5"
                fontWeight="600"
                fontFamily="Cairo, sans-serif"
              >
                {tentEvent}
              </text>

              {showCropMarks && (
                <CropMarksOverlay
                  width={600}
                  height={300}
                  label={formatCmDimensions(tentW, tentH)}
                  lightStroke={palette.isLight ? '#0284C7' : '#38BDF8'}
                />
              )}
            </svg>
          </div>
        </ArchitecturalSignageStage>
      </section>

      {/* 9. Press / Organizer Badge */}
      <section className="lg:col-span-5 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              9. شارة صحافة ومنظمين (Event Badge)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(badgeW, badgeH)}</span> · جاهزة لحوامل البطاقات
            </p>
          </div>
          {!readOnlyShowcase && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  void exportSignageBannerPng(badgeSvgRef.current, 'ITSU-Badge', badgeW, badgeH, 1200)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvgElementAsSvg(badgeSvgRef.current, `ITSU-Badge-${badgeRole}`)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              {onPrintElement && (
                <button
                  type="button"
                  onClick={() =>
                    void onPrintElement(
                      badgePrintRef.current,
                      badgePdf,
                      `طباعة / PDF شارة ${roleInfo.label}`,
                      `طباعة بروفة الشارة بمقاس ${PRINT_FORMAT_SPECS[badgePdf].label}.`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF</span>
                </button>
              )}
            </div>
          )}
        </div>

        {!readOnlyShowcase && (
          <div className="space-y-2.5 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(BADGE_ROLE_META) as CrewBadgeRole[]).map((roleKey) => (
                <button
                  key={roleKey}
                  type="button"
                  onClick={() => setBadgeRole(roleKey)}
                  className={`px-2.5 py-1 rounded-lg border font-semibold whitespace-nowrap ${
                    badgeRole === roleKey
                      ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                      : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                  }`}
                >
                  {BADGE_ROLE_META[roleKey].label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={badgeName}
                aria-label="الاسم على الشارة"
                onChange={(e) => setBadgeName(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-semibold"
              />
              <input
                type="text"
                value={badgeCode}
                aria-label="رمز الشارة"
                dir="ltr"
                onChange={(e) => setBadgeCode(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular"
              />
              <input
                type="text"
                value={badgeCommittee}
                aria-label="اللجنة أو الجهة"
                onChange={(e) => setBadgeCommittee(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5"
              />
              <input
                type="text"
                value={badgeQr}
                aria-label="رابط التحقق لرمز QR"
                dir="ltr"
                onChange={(e) => setBadgeQr(e.target.value)}
                placeholder="رابط رمز QR (اختياري)"
                className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular"
              />
            </div>

            <SignageDimensionToolbar
              widthCm={badgeW}
              heightCm={badgeH}
              onWidthChange={setBadgeW}
              onHeightChange={setBadgeH}
              presets={[
                { label: '9×13', w: 9, h: 13 },
                { label: '10×14', w: 10, h: 14 },
              ]}
              pdfFormat={badgePdf}
              onPdfFormatChange={setBadgePdf}
            />
          </div>
        )}

        <ArchitecturalSignageStage
          kind="badge"
          staged={isStaged}
          dimensionsText={formatCmDimensions(badgeW, badgeH)}
        >
          <div ref={badgePrintRef} className="w-full">
            <svg
              ref={badgeSvgRef}
              viewBox="0 0 270 390"
              className="w-full h-auto block select-none"
              role="img"
              aria-label={`شارة ${roleInfo.label} باسم ${badgeName}`}
            >
              <defs>
                <linearGradient id={`badgeBg-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={palette.bgStart} />
                  <stop offset="100%" stopColor={palette.bgEnd} />
                </linearGradient>
              </defs>

              <rect width="270" height="390" fill={`url(#badgeBg-${uid})`} />
              {backdropPhotoUrl && (
                <>
                  <image
                    href={backdropPhotoUrl}
                    x="0"
                    y="0"
                    width="270"
                    height="390"
                    preserveAspectRatio="xMidYMid slice"
                  />
                  <rect
                    width="270"
                    height="390"
                    fill={palette.isLight ? '#FFFFFF' : '#0B172A'}
                    fillOpacity={scrimAlpha}
                  />
                </>
              )}

              {/* Top slot punch */}
              <rect x="108" y="14" width="54" height="10" rx="5" fill="#94A3B8" fillOpacity="0.45" />

              {/* Role band */}
              <rect x="0" y="38" width="270" height="44" fill={roleInfo.color} />
              <text
                x="135"
                y="65"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="13.5"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="1.6"
              >
                {roleInfo.en}
              </text>

              <EmbeddedSignageLogoMark
                x={108}
                y={102}
                scale={0.85}
                appearance={palette.logoAppearance}
              />

              <text
                x="135"
                y="194"
                textAnchor="middle"
                fill={palette.ink}
                fontSize={badgeNameSize}
                fontWeight="800"
                fontFamily="Cairo, sans-serif"
              >
                {badgeName}
              </text>
              <text
                x="135"
                y="218"
                textAnchor="middle"
                fill={palette.secondary}
                fontSize="11.5"
                fontWeight="700"
                fontFamily="Cairo, sans-serif"
              >
                {roleInfo.label}
              </text>
              <text
                x="135"
                y="239"
                textAnchor="middle"
                fill={palette.muted}
                fontSize="10.5"
                fontFamily="Cairo, sans-serif"
              >
                {badgeCommittee}
              </text>

              {badgeQr.trim() && (
                <EmbeddedDynamicQrSlot
                  value={badgeQr.trim()}
                  x={98}
                  y={258}
                  size={74}
                />
              )}

              {sponsorLogoUrl && (
                <g>
                  <rect
                    x="18"
                    y="338"
                    width="64"
                    height="32"
                    rx="5"
                    fill="#FFFFFF"
                    fillOpacity="0.94"
                  />
                  <image
                    href={sponsorLogoUrl}
                    x="22"
                    y="342"
                    width="56"
                    height="24"
                    preserveAspectRatio="xMidYMid meet"
                  />
                </g>
              )}

              <text
                x={sponsorLogoUrl ? 252 : 135}
                y="358"
                textAnchor={sponsorLogoUrl ? 'end' : 'middle'}
                fill={palette.muted}
                fontSize="10"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {badgeCode}
              </text>

              {showCropMarks && (
                <CropMarksOverlay
                  width={270}
                  height={390}
                  label={formatCmDimensions(badgeW, badgeH)}
                  lightStroke={palette.isLight ? '#0284C7' : '#38BDF8'}
                />
              )}
            </svg>
          </div>
        </ArchitecturalSignageStage>
      </section>
    </div>
  );
}
