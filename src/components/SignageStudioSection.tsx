import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Building2,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  Ruler,
} from 'lucide-react';
import { useId, useRef, useState, type ReactNode } from 'react';
import acrylicDoorWallImg from '../assets/images/signage_acrylic_door_wall_1796219101962.jpg';
import atriumRollupSceneImg from '../assets/images/signage_atrium_rollup_scene_1796219101630.jpg';
import stageHallMockupImg from '../assets/images/signage_stage_hall_mockup_1796219100990.jpg';
import {
  downloadSvgElementAsPng,
  downloadSvgElementAsSvg,
  OFFICIAL_PAPER_FORMATS,
  PRINT_FORMAT_SPECS,
  wrapSvgTextLines,
  type PrintFormatId,
} from '../utils/printSystem';
import { OFFICIAL_PORTAL_DISPLAY, OFFICIAL_PORTAL_URL } from '../utils/cardVerification';
import { calculateSignageExportPixels, formatCmDimensions } from '../utils/studioSpecs';
import { EmbeddedDynamicQrSlot, type ItsuMarkAppearance } from './ItsuBrand';

type SignageFilter = 'all' | 'stage_hall' | 'stands_wayfinding';
type SignageViewMode = 'staged' | 'press';
type ArrowDirection = 'right' | 'left' | 'up';

interface SignageStudioSectionProps {
  onPrintElement?: (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string
  ) => Promise<void>;
  readOnlyShowcase?: boolean;
}

function EmbeddedSignageLogoMark({
  x = 0,
  y = 0,
  scale = 1,
  appearance = 'color',
}: {
  x?: number;
  y?: number;
  scale?: number;
  appearance?: ItsuMarkAppearance;
}) {
  const isMonoLight = appearance === 'mono-light';
  const isMonoDark = appearance === 'mono-dark';

  const hexFill = isMonoLight ? '#0F172A' : '#FFFFFF';
  const hexStroke = isMonoLight ? '#FFFFFF' : '#0F172A';
  const nodeFill = isMonoLight ? '#FFFFFF' : isMonoDark ? '#0F172A' : '#0284C7';
  const circuitColor = isMonoLight ? '#FFFFFF' : '#0F172A';
  const chevronPrimary = isMonoLight ? '#FFFFFF' : isMonoDark ? '#0F172A' : '#10B981';
  const chevronBevel = isMonoLight ? '#E2E8F0' : isMonoDark ? '#0F172A' : '#059669';
  const chevronHalo = isMonoLight ? '#0F172A' : '#FFFFFF';

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <polygon
        points="32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2"
        fill={hexFill}
        stroke={hexStroke}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      <g
        stroke={circuitColor}
        strokeWidth="1.5"
        strokeDasharray="2.3 2.1"
        strokeLinecap="round"
        strokeOpacity={isMonoLight ? 0.9 : 0.82}
      >
        <line x1="32" y1="15.5" x2="20" y2="24.5" />
        <line x1="32" y1="15.5" x2="44" y2="24.5" />
        <line x1="20" y1="24.5" x2="12.5" y2="41" />
        <line x1="44" y1="24.5" x2="51.5" y2="41" />
        <line x1="20" y1="24.5" x2="32" y2="46.8" />
        <line x1="44" y1="24.5" x2="32" y2="46.8" />
        <line x1="32" y1="46.8" x2="14" y2="43.5" />
        <line x1="32" y1="46.8" x2="50" y2="43.5" />
      </g>
      <circle cx="32" cy="15.5" r="2.75" fill={nodeFill} />
      <circle cx="20" cy="24.5" r="2.75" fill={nodeFill} />
      <circle cx="44" cy="24.5" r="2.75" fill={nodeFill} />
      <circle cx="32" cy="46.8" r="2.75" fill={nodeFill} />
      <path
        d="M11 40.6 L32 22.8 L53 40.6 L53 47.4 L32 30.0 L11 47.4 Z"
        fill={chevronHalo}
        stroke={chevronHalo}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M11 40.6 L32 22.8 L53 40.6 L53 46.6 L32 29.4 L11 46.6 Z"
        fill={chevronPrimary}
        strokeLinejoin="round"
      />
      {!isMonoDark && !isMonoLight && (
        <path
          d="M11 44.3 L32 27.3 L53 44.3 L53 46.8 L32 29.9 L11 46.8 Z"
          fill={chevronBevel}
        />
      )}
    </g>
  );
}

function CropMarksOverlay({
  width,
  height,
  label,
  lightStroke = '#38BDF8',
}: {
  width: number;
  height: number;
  label: string;
  lightStroke?: string;
}) {
  const m = 12;
  const arm = 10;
  return (
    <g pointerEvents="none" opacity="0.88">
      <rect
        x={m}
        y={m}
        width={width - m * 2}
        height={height - m * 2}
        fill="none"
        stroke={lightStroke}
        strokeWidth="0.9"
        strokeDasharray="4 4"
        opacity="0.55"
      />
      <path d={`M${m - arm} ${m} H${m + 4} M${m} ${m - arm} V${m + 4}`} stroke={lightStroke} strokeWidth="1.2" />
      <path
        d={`M${width - m - 4} ${m} H${width - m + arm} M${width - m} ${m - arm} V${m + 4}`}
        stroke={lightStroke}
        strokeWidth="1.2"
      />
      <path
        d={`M${m - arm} ${height - m} H${m + 4} M${m} ${height - m - 4} V${height - m + arm}`}
        stroke={lightStroke}
        strokeWidth="1.2"
      />
      <path
        d={`M${width - m - 4} ${height - m} H${width - m + arm} M${width - m} ${height - m - 4} V${height - m + arm}`}
        stroke={lightStroke}
        strokeWidth="1.2"
      />
      <rect x={m + 6} y={m + 4} width={96} height={14} rx="3" fill="#0F172A" fillOpacity="0.82" />
      <text
        x={m + 54}
        y={m + 14}
        textAnchor="middle"
        fill="#E2E8F0"
        fontSize="8"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {label}
      </text>
    </g>
  );
}

/** Realistic environmental photo background with clean dark fallback */
function ArchitecturalSceneLayer({
  src,
  alt,
  tintClass,
}: {
  src: string;
  alt: string;
  tintClass: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#334155]" />
      )}
      <div className={`absolute inset-0 ${tintClass}`} aria-hidden="true" />
    </>
  );
}

/** Physical staging container wrapping raw print SVG for realistic campus visualization */
function ArchitecturalSignageStage({
  kind,
  staged,
  dimensionsText,
  children,
}: {
  kind: 'backdrop' | 'entrance' | 'podium' | 'desk' | 'door' | 'rollup' | 'wayfinding';
  staged: boolean;
  dimensionsText: string;
  children: ReactNode;
}) {
  if (!staged) {
    return <div className="w-full">{children}</div>;
  }

  if (kind === 'backdrop') {
    return (
      <div className="relative rounded-xl overflow-hidden border border-[#1E293B] bg-[#0B1120] p-4 sm:p-6">
        <ArchitecturalSceneLayer
          src={stageHallMockupImg}
          alt="خلفية قاعة المؤتمرات والمسرح المجهز بالإضاءة المعمارية"
          tintClass="bg-gradient-to-b from-[#070D19]/80 via-[#070D19]/55 to-[#070D19]/90"
        />
        <div className="relative z-10 flex flex-col items-center">
          {/* Overhead Box-Truss Rig + Triple Stage Spotlights */}
          <div className="w-full max-w-[92%] flex flex-col items-center">
            <div className="w-full h-3.5 rounded-sm bg-gradient-to-b from-[#CBD5E1] via-[#64748B] to-[#334155] border border-[#94A3B8]/50 flex items-center justify-around px-6 shadow-md">
              {[0, 1, 2].map((idx) => (
                <span
                  key={idx}
                  className="w-4 h-4 -mb-3 rounded-b-md bg-[#0F172A] border border-[#94A3B8] shadow-[0_8px_16px_rgba(56,189,248,0.4)]"
                />
              ))}
            </div>
            <div className="w-full h-3 bg-gradient-to-b from-[#38BDF8]/20 to-transparent pointer-events-none" />
          </div>

          {/* Tensioned Aluminum Frame Holding Canvas */}
          <div className="relative w-full max-w-[90%] rounded-lg p-1.5 bg-gradient-to-b from-[#475569] to-[#1E293B] shadow-[0_24px_45px_rgba(0,0,0,0.65)] ring-1 ring-white/15">
            <div className="relative overflow-hidden rounded">
              {children}
              {/* Subtle Stage Overhead Light Sheen */}
              <div
                className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/[0.04] to-white/[0.12]"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Physical Stage Floor Deck + Front Walnut Lectern Silhouette */}
          <div className="relative w-full max-w-[96%] mt-1 h-7 rounded-b-lg bg-gradient-to-b from-[#334155] via-[#1E293B] to-[#090E1A] border-t border-[#64748B]/40 flex items-center justify-between px-4 text-[10px] text-[#CBD5E1]">
            <span className="font-mono-tabular">خشبة المسرح · {dimensionsText}</span>
            <span>إضاءة علوية · تثبيت تروس ألمنيوم</span>
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'entrance') {
    return (
      <div className="relative rounded-xl overflow-hidden border border-[#CBD5E1] bg-[#E2E8F0] p-4 sm:p-6">
        <ArchitecturalSceneLayer
          src={atriumRollupSceneImg}
          alt="بهو ومدخل كلية تقنية المعلومات المعماري"
          tintClass="bg-gradient-to-b from-[#0F172A]/45 via-[#0F172A]/20 to-[#0F172A]/55"
        />
        <div className="relative z-10 flex flex-col items-center">
          {/* Architectural Steel Suspension Cables */}
          <div className="w-full max-w-[86%] flex justify-between px-10">
            <div className="w-0.5 h-6 bg-gradient-to-b from-[#CBD5E1] to-[#64748B] shadow" />
            <div className="w-0.5 h-6 bg-gradient-to-b from-[#CBD5E1] to-[#64748B] shadow" />
          </div>
          {/* Banner with Grommet Strip & Drop Shadow */}
          <div className="relative w-full max-w-[94%] rounded-md shadow-[0_20px_38px_rgba(15,23,42,0.48)] ring-2 ring-[#E2E8F0]/80 bg-white">
            {/* Brass Edge Eyelets */}
            <div className="flex justify-between px-4 py-1 bg-[#F1F5F9] border-b border-[#CBD5E1] rounded-t-md">
              {[0, 1, 2, 3, 4, 5].map((dot) => (
                <span
                  key={dot}
                  className="w-2 h-2 rounded-full bg-[#334155] ring-2 ring-[#CBD5E1]"
                />
              ))}
            </div>
            <div className="relative overflow-hidden">
              {children}
              <div
                className="absolute inset-0 pointer-events-none bg-gradient-to-br from-white/[0.1] via-transparent to-black/[0.08]"
                aria-hidden="true"
              />
            </div>
            <div className="flex justify-between items-center px-3 py-1 bg-[#0F172A] text-[10px] text-[#E2E8F0] rounded-b-md">
              <span className="font-mono-tabular">تعليق سقفي بكوابل فولاذية · {dimensionsText}</span>
              <span>حلقات تثبيت معدنية</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'podium') {
    return (
      <div className="relative rounded-xl overflow-hidden border border-[#334155] bg-[#0F172A] p-4 sm:p-6">
        <ArchitecturalSceneLayer
          src={stageHallMockupImg}
          alt="منصة المتحدثين والندوة العلمية"
          tintClass="bg-gradient-to-b from-[#090E1A]/85 via-[#090E1A]/70 to-[#090E1A]/95"
        />
        <div className="relative z-10 flex flex-col items-center">
          {/* Conference Gooseneck Microphones Silhouette */}
          <div className="flex items-end justify-center gap-16 h-6 text-[#94A3B8]">
            <div className="w-0.5 h-5 bg-gradient-to-t from-[#334155] to-[#CBD5E1] rounded-full -rotate-12" />
            <div className="w-16 h-3 rounded-t bg-[#F8FAFC]/85 border border-[#94A3B8] text-[7px] text-[#0F172A] font-bold flex items-center justify-center">
              المتحدث
            </div>
            <div className="w-0.5 h-5 bg-gradient-to-t from-[#334155] to-[#CBD5E1] rounded-full rotate-12" />
          </div>
          {/* Walnut Wooden Conference Tabletop Surface */}
          <div className="w-full max-w-[94%] h-4 rounded-t-md bg-gradient-to-r from-[#5C4033] via-[#7C5846] to-[#4A3228] border-b-2 border-[#2D1E18] shadow-md" />
          {/* Draped Fabric Podium Skirt with Vertical Textile Creases */}
          <div className="relative w-full max-w-[91%] shadow-[0_22px_36px_rgba(0,0,0,0.65)] overflow-hidden rounded-b-md">
            {children}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 14px, rgba(0,0,0,0.16) 15px, rgba(0,0,0,0.04) 36px)',
              }}
              aria-hidden="true"
            />
          </div>
          <div className="mt-2 px-3 py-1 rounded bg-[#0F172A]/90 border border-white/10 text-[10px] text-[#E2E8F0] font-mono-tabular">
            قماش ساتان معالج ضد التجعد · {dimensionsText} · طية أمامية مشدودة
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'desk') {
    return (
      <div className="relative rounded-xl overflow-hidden border border-[#CBD5E1] bg-[#F1F5F9] p-4 sm:p-6">
        <ArchitecturalSceneLayer
          src={atriumRollupSceneImg}
          alt="مكتب الاستقبال والتسجيل في بهو الكلية"
          tintClass="bg-gradient-to-b from-white/55 via-white/35 to-[#0F172A]/45"
        />
        <div className="relative z-10 flex flex-col items-center">
          {/* Foam Board Edge Thickness Bevel */}
          <div className="w-full max-w-[88%] rounded-t-lg p-1 bg-gradient-to-b from-white to-[#CBD5E1] shadow-[0_14px_28px_rgba(15,23,42,0.3)] border border-[#94A3B8]">
            <div className="overflow-hidden rounded">
              {children}
            </div>
          </div>
          {/* Brushed Aluminum Desk Slot Stand */}
          <div className="w-full max-w-[90%] h-3 rounded-b bg-gradient-to-r from-[#64748B] via-[#CBD5E1] to-[#475569] shadow-md" />
          <div className="w-full max-w-[96%] h-4 rounded-b-lg bg-gradient-to-b from-[#E2E8F0] to-[#94A3B8] border-t border-white flex items-center justify-between px-3 text-[10px] font-semibold text-[#334155]">
            <span className="font-mono-tabular">{dimensionsText} · فوركس صلب 5 مم</span>
            <span>حامل طاولة ألمنيوم</span>
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'door') {
    return (
      <div className="relative rounded-xl overflow-hidden border border-[#1E293B] bg-[#1E293B] p-6 sm:p-8">
        <ArchitecturalSceneLayer
          src={acrylicDoorWallImg}
          alt="جدار مدخل مكتب اتحاد الطلبة والأبواب الخشبية"
          tintClass="bg-[#0F172A]/25"
        />
        <div className="relative z-10 flex flex-col items-center justify-center py-2">
          {/* Extruded Acrylic Sheet Glare + Wall Cast Shadow */}
          <div className="relative w-full max-w-[92%] rounded-2xl p-[3px] bg-gradient-to-br from-white/75 via-white/25 to-white/60 shadow-[0_24px_45px_rgba(0,0,0,0.68)]">
            <div className="relative rounded-[13px] overflow-hidden">
              {children}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(122deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 36%, transparent 52%)',
                }}
                aria-hidden="true"
              />
            </div>
          </div>
          <div className="mt-3 px-3 py-1 rounded bg-[#0F172A]/85 text-[10px] text-[#E2E8F0] font-mono-tabular">
            أكريليك شفاف مزدوج 8 مم · مسامير ستانلس بارزة · {dimensionsText}
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'rollup') {
    return (
      <div className="relative rounded-xl overflow-hidden border border-[#CBD5E1] bg-[#E2E8F0] p-4 sm:p-6">
        <ArchitecturalSceneLayer
          src={atriumRollupSceneImg}
          alt="لافتة Roll-up واقفة في بهو الكلية المضيء"
          tintClass="bg-gradient-to-b from-white/35 via-white/20 to-[#0F172A]/35"
        />
        <div className="relative z-10 flex flex-col items-center">
          {/* Top Brushed Aluminum Snap Clamp Rail */}
          <div className="w-64 h-2.5 rounded-t bg-gradient-to-r from-[#64748B] via-[#E2E8F0] to-[#475569] border border-[#64748B] shadow" />
          {/* Vinyl Roll-up Graphic Body with Gloss Gradient */}
          <div className="relative w-64 shadow-[0_22px_36px_rgba(15,23,42,0.42)]">
            {children}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(105deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 28%, rgba(0,0,0,0.06) 100%)',
              }}
              aria-hidden="true"
            />
          </div>
          {/* Floor Contact Shadow */}
          <div className="w-72 h-3 -mt-1 rounded-full bg-[#0F172A]/35 blur-[4px]" aria-hidden="true" />
          <div className="mt-1 px-2.5 py-0.5 rounded bg-[#0F172A]/85 text-[10px] text-[#E2E8F0] font-mono-tabular">
            ستاند Roll-up ألمنيوم مؤكسد · {dimensionsText}
          </div>
        </div>
      </div>
    );
  }

  // kind === 'wayfinding'
  return (
    <div className="relative rounded-xl overflow-hidden border border-[#CBD5E1] bg-[#E2E8F0] p-4 sm:p-6">
      <ArchitecturalSceneLayer
        src={atriumRollupSceneImg}
        alt="ممر القاعات المعماري في كلية تقنية المعلومات"
        tintClass="bg-gradient-to-b from-[#0F172A]/20 via-transparent to-[#0F172A]/40"
      />
      <div className="relative z-10 flex flex-col items-center">
        {/* Matte Dark-Slate Twin-Rail Architectural Totem Frame */}
        <div className="p-2 rounded-2xl bg-gradient-to-b from-[#334155] via-[#1E293B] to-[#0F172A] shadow-[0_24px_40px_rgba(15,23,42,0.5)] border border-[#475569]">
          <div className="rounded-lg overflow-hidden">{children}</div>
        </div>
        {/* Heavy Weighted Steel Pedestal Base */}
        <div className="w-8 h-4 bg-gradient-to-r from-[#334155] via-[#64748B] to-[#1E293B]" />
        <div className="w-48 h-2.5 rounded-sm bg-gradient-to-r from-[#1E293B] via-[#475569] to-[#0F172A] shadow-md" />
        <div className="w-56 h-2.5 rounded-full bg-[#0F172A]/35 blur-[3px] -mt-0.5" aria-hidden="true" />
        <div className="mt-1.5 px-2.5 py-0.5 rounded bg-[#0F172A]/85 text-[10px] text-[#E2E8F0] font-mono-tabular">
          توتيم إرشاد معدني ثابت · {dimensionsText}
        </div>
      </div>
    </div>
  );
}

interface DimensionControlProps {
  widthCm: number;
  heightCm: number;
  onWidthChange: (val: number) => void;
  onHeightChange: (val: number) => void;
  presets: { label: string; w: number; h: number }[];
  pdfFormat: PrintFormatId;
  onPdfFormatChange: (fmt: PrintFormatId) => void;
}

function SignageDimensionToolbar({
  widthCm,
  heightCm,
  onWidthChange,
  onHeightChange,
  presets,
  pdfFormat,
  onPdfFormatChange,
}: DimensionControlProps) {
  const paperOptions = OFFICIAL_PAPER_FORMATS.filter((f) => f !== 'custom-mm');

  return (
    <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 space-y-2 text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
          <Ruler className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
          <span>تعديل أبعاد اللافتة (سم) ومقاس ورقة البروفة:</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {presets.map((p) => {
            const active = p.w === widthCm && p.h === heightCm;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  onWidthChange(p.w);
                  onHeightChange(p.h);
                }}
                className={`px-2 py-0.5 rounded border font-mono-tabular transition-colors ${
                  active
                    ? 'bg-[#0284C7] text-white border-[#0284C7]'
                    : 'bg-white text-[#475569] border-[#CBD5E1] hover:text-[#0F172A]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-[10px] font-semibold text-[#475569] mb-0.5">العرض (سم)</label>
          <input
            type="number"
            min={15}
            max={1000}
            value={widthCm}
            aria-label="عرض اللافتة بالسنتيمتر"
            onChange={(e) => onWidthChange(Math.max(15, Math.min(1000, Number(e.target.value) || 30)))}
            className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-1 font-mono-tabular text-center font-semibold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[#475569] mb-0.5">الارتفاع (سم)</label>
          <input
            type="number"
            min={10}
            max={1000}
            value={heightCm}
            aria-label="ارتفاع اللافتة بالسنتيمتر"
            onChange={(e) => onHeightChange(Math.max(10, Math.min(1000, Number(e.target.value) || 20)))}
            className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-1 font-mono-tabular text-center font-semibold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[#475569] mb-0.5">ورقة الطباعة (PDF)</label>
          <select
            value={pdfFormat}
            aria-label="مقاس ورقة البروفة للطباعة"
            onChange={(e) => onPdfFormatChange(e.target.value as PrintFormatId)}
            className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-1 font-semibold text-[#0F172A]"
          >
            {paperOptions.map((fmt) => (
              <option key={fmt} value={fmt}>
                {PRINT_FORMAT_SPECS[fmt].shortName} ({PRINT_FORMAT_SPECS[fmt].dimensionsLabel})
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export function SignageStudioSection({
  onPrintElement,
  readOnlyShowcase = false,
}: SignageStudioSectionProps) {
  const uid = useId().replace(/:/g, '');
  const [signageFilter, setSignageFilter] = useState<SignageFilter>('all');
  const [viewMode, setViewMode] = useState<SignageViewMode>('staged');
  const [showGuides, setShowGuides] = useState(!readOnlyShowcase);

  // 1. Stage Backdrop State
  const [backdropTitle, setBackdropTitle] = useState('المؤتمر الطلابي السنوي لتقنية المعلومات');
  const [backdropSub, setBackdropSub] = useState('نحو منظومة رقمية متكاملة · كلية تقنية المعلومات — جامعة سبها');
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

  // 5. Acrylic Door Plaque State
  const [doorRoom, setDoorRoom] = useState('مقر اتحاد الطلبة');
  const [doorSub, setDoorSub] = useState('مكتب الرئيس واللجان التنفيذية · الدور الأول');
  const [doorCode, setDoorCode] = useState('ROOM G-104');
  const [doorW, setDoorW] = useState(30);
  const [doorH, setDoorH] = useState(12);
  const [doorPdf, setDoorPdf] = useState<PrintFormatId>('a5-landscape');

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
  const [wayDetail, setWayDetail] = useState('الدور الثاني · الجناح الشرقي لعلوم الحاسوب');
  const [wayDistance, setWayDistance] = useState('25 م · يساراً');
  const [wayDir, setWayDir] = useState<ArrowDirection>('left');
  const [wayW, setWayW] = useState(60);
  const [wayH, setWayH] = useState(90);
  const [wayPdf, setWayPdf] = useState<PrintFormatId>('a4-portrait');

  const backdropSvgRef = useRef<SVGSVGElement>(null);
  const backdropPrintRef = useRef<HTMLDivElement>(null);
  const entranceSvgRef = useRef<SVGSVGElement>(null);
  const entrancePrintRef = useRef<HTMLDivElement>(null);
  const podiumSvgRef = useRef<SVGSVGElement>(null);
  const podiumPrintRef = useRef<HTMLDivElement>(null);
  const deskSvgRef = useRef<SVGSVGElement>(null);
  const deskPrintRef = useRef<HTMLDivElement>(null);
  const doorSvgRef = useRef<SVGSVGElement>(null);
  const doorPrintRef = useRef<HTMLDivElement>(null);
  const rollupSvgRef = useRef<SVGSVGElement>(null);
  const rollupPrintRef = useRef<HTMLDivElement>(null);
  const waySvgRef = useRef<SVGSVGElement>(null);
  const wayPrintRef = useRef<HTMLDivElement>(null);

  const backdropTitleLines = wrapSvgTextLines(backdropTitle, 28, 2);
  const entranceTitleLines = wrapSvgTextLines(entranceTitle, 20, 2);
  const rollupTitleLines = wrapSvgTextLines(rollupTitle, 17, 3);
  const rollupSubLines = wrapSvgTextLines(rollupSub, 28, 3);
  const wayTitleLines = wrapSvgTextLines(wayTitle, 22, 3);

  const isStaged = viewMode === 'staged';
  const showCropMarks = showGuides && !isStaged;

  const exportBannerPng = async (
    svgEl: SVGSVGElement | null,
    filePrefix: string,
    wCm: number,
    hCm: number,
    targetW = 2400
  ) => {
    const { widthPx, heightPx } = calculateSignageExportPixels(wCm, hCm, targetW);
    await downloadSvgElementAsPng(svgEl, `${filePrefix}-${wCm}x${hCm}cm`, widthPx, heightPx);
  };

  return (
    <div className="space-y-6">
      {/* Control & View Mode Header */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0369A1]">
              اللافتات المعمارية والبنرات المطبوعة · 7 قوالب ميدانية واقعية
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A]">
              منظومة اللافتات والمسرح والاستاندات والتوجيه الميداني
            </h2>
            <p className="text-xs text-[#475569]">
              معاينة تركيبية واقعية داخل قاعة المسرح وبهو الكلية على حوامل الألمنيوم والأكريليك، مع الحفاظ على ملف التصدير المطبعي الصافي بأبعاده الحقيقية.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto">
            <div className="flex flex-wrap sm:inline-flex items-center p-1 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] w-full sm:w-auto gap-1 sm:gap-0">
              <button
                type="button"
                onClick={() => setViewMode('staged')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  viewMode === 'staged'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>معاينة واقعية في الموقع</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('press')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  viewMode === 'press'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                <span>قالب الطباعة والقص</span>
              </button>
            </div>

            {!readOnlyShowcase && viewMode === 'press' && (
              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  showGuides
                    ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                    : 'bg-white text-[#475569] border-[#CBD5E1]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showGuides ? 'خطوط القص مفعلة' : 'خطوط القص والأمان'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
          {[
            { id: 'all' as SignageFilter, label: 'الكل (7 قوالب)' },
            { id: 'stage_hall' as SignageFilter, label: 'المسرح والقاعات والمداخل (4)' },
            { id: 'stands_wayfinding' as SignageFilter, label: 'الاستاندات والأبواب والتوجيه (3)' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSignageFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors ${
                signageFilter === f.id
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-white text-[#475569] border-[#CBD5E1] hover:text-[#0F172A]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className={signageFilter === 'stands_wayfinding' ? 'lg:col-span-6 space-y-6' : 'lg:col-span-7 space-y-6'}>
          {(signageFilter === 'all' || signageFilter === 'stage_hall') && (
            <>
              {/* 1. Stage Backdrop */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      1. خلفية المنصة والمسرح (Stage Backdrop)
                    </h3>
                    <p className="text-xs text-[#475569]">
                      مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(bdW, bdH)}</span> · منطقة أمان سفلية 70 سم خلف المتحدثين
                    </p>
                  </div>
                  {!readOnlyShowcase && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => void exportBannerPng(backdropSvgRef.current, 'ITSU-Backdrop', bdW, bdH, 2400)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                      >
                        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadSvgElementAsSvg(backdropSvgRef.current, `ITSU-Backdrop-${bdW}x${bdH}cm`)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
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
                        className="sm:col-span-2 rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                      />
                      <input
                        type="text"
                        value={backdropBadge}
                        aria-label="الشارة التعريفية أعلى المسرح"
                        onChange={(e) => setBackdropBadge(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular"
                        dir="ltr"
                      />
                      <input
                        type="text"
                        value={backdropSub}
                        aria-label="السطر الفرعي لخلفية المسرح"
                        onChange={(e) => setBackdropSub(e.target.value)}
                        className="sm:col-span-3 rounded-lg border border-[#CBD5E1] px-3 py-1.5"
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
                          <stop offset="0%" stopColor="#070D19" />
                          <stop offset="55%" stopColor="#0F172A" />
                          <stop offset="100%" stopColor="#072B47" />
                        </linearGradient>
                        <linearGradient id={`stageBeam-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#0284C7" stopOpacity="0" />
                          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                        </linearGradient>
                        <radialGradient id={`stageSpot-${uid}`} cx="50%" cy="22%" r="62%">
                          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.14" />
                          <stop offset="100%" stopColor="#070D19" stopOpacity="0" />
                        </radialGradient>
                        <pattern id={`stageDots-${uid}`} width="24" height="24" patternUnits="userSpaceOnUse">
                          <circle cx="2" cy="2" r="1.1" fill="#38BDF8" fillOpacity="0.18" />
                        </pattern>
                      </defs>

                      <rect width="600" height="440" fill={`url(#stageBg-${uid})`} />
                      <rect width="600" height="440" fill={`url(#stageDots-${uid})`} />
                      <rect width="600" height="440" fill={`url(#stageSpot-${uid})`} />
                      <polygon points="0,0 240,0 130,440 0,440" fill="#0B182E" fillOpacity="0.55" />
                      <polygon points="480,0 600,0 600,320 420,320" fill="#0284C7" fillOpacity="0.12" />
                      <rect x="0" y="96" width="600" height="2" fill={`url(#stageBeam-${uid})`} />

                      <EmbeddedSignageLogoMark appearance="mono-light" x={516} y={24} scale={0.88} />
                      <text x="502" y="48" textAnchor="end" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="Cairo, sans-serif">
                        اتحاد طلبة كلية تقنية المعلومات
                      </text>
                      <text x="502" y="66" textAnchor="end" fill="#CBD5E1" fontSize="11" fontFamily="Cairo, sans-serif">
                        جامعة سبها · الهيئة التنفيذية للأنشطة والمؤتمرات
                      </text>

                      <rect x="28" y="34" width="194" height="24" rx="5" fill="#0B243D" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1" />
                      <text x="125" y="49.5" textAnchor="middle" fill="#38BDF8" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        {backdropBadge}
                      </text>

                      <rect x="44" y="114" width="512" height="176" rx="12" fill="#0F172A" fillOpacity="0.58" stroke="#334155" strokeWidth="1.2" />
                      <rect x="256" y="128" width="88" height="4" rx="2" fill="#10B981" />

                      {backdropTitleLines.map((line, idx) => (
                        <text
                          key={`bd-${idx}`}
                          x="300"
                          y={176 + idx * 34}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="24"
                          fontWeight="800"
                          fontFamily="Cairo, sans-serif"
                        >
                          {line}
                        </text>
                      ))}
                      <text x="300" y={194 + backdropTitleLines.length * 34} textAnchor="middle" fill="#38BDF8" fontSize="12.5" fontWeight="600" fontFamily="Cairo, sans-serif">
                        {backdropSub}
                      </text>

                      <rect x="0" y="308" width="600" height="132" fill="#060B15" fillOpacity="0.9" />
                      <rect x="0" y="308" width="600" height="3" fill="#10B981" />
                      <text x="300" y="346" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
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
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      2. بانر مدخل القاعة الرئيسي (Entrance Wide Banner)
                    </h3>
                    <p className="text-xs text-[#475569]">
                      مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(entW, entH)}</span> · تصميم أفقي متباين لمداخل المدرجات والمعارض
                    </p>
                  </div>
                  {!readOnlyShowcase && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => void exportBannerPng(entranceSvgRef.current, 'ITSU-Entrance', entW, entH, 2400)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                      >
                        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadSvgElementAsSvg(entranceSvgRef.current, `ITSU-Entrance-${entW}x${entH}cm`)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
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
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                      />
                      <input
                        type="text"
                        value={entranceVenue}
                        aria-label="مكان وتفاصيل المدخل"
                        onChange={(e) => setEntranceVenue(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                      />
                      <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          value={entranceQrData}
                          aria-label="بيانات رمز QR لبانر المدخل"
                          onChange={(e) => setEntranceQrData(e.target.value)}
                          placeholder="أدخل رابط الفعالية أو النص ليُصنع رمز QR مباشرة داخل الموضع"
                          className="flex-1 min-w-[200px] rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular text-left"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEntranceQrData(
                              `${OFFICIAL_PORTAL_URL}?event=${encodeURIComponent(entranceTitle)}`
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-[#0284C7] bg-[#F0F9FF] text-[#0369A1] font-semibold whitespace-nowrap"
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

                      <rect width="640" height="240" fill="#F8FAFC" />
                      <rect width="640" height="240" fill={`url(#entGrid-${uid})`} />
                      <polygon points="455,0 640,0 640,240 420,240" fill={`url(#entSide-${uid})`} />
                      <polygon points="444,0 458,0 423,240 409,240" fill="#0284C7" />
                      <polygon points="436,0 444,0 409,240 401,240" fill="#10B981" />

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

                      <rect x="266" y="34" width="126" height="22" rx="4" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="1" />
                      <text x="329" y="48.5" textAnchor="middle" fill="#047857" fontSize="10.5" fontWeight="800" fontFamily="Cairo, sans-serif">
                        مدخل الفعالية الرئيسي
                      </text>

                      {entranceTitleLines.map((line, idx) => (
                        <text
                          key={`ent-${idx}`}
                          x="390"
                          y={94 + idx * 30}
                          textAnchor="end"
                          fill="#0F172A"
                          fontSize="20"
                          fontWeight="800"
                          fontFamily="Cairo, sans-serif"
                        >
                          {line}
                        </text>
                      ))}
                      <text x="390" y={114 + entranceTitleLines.length * 30} textAnchor="end" fill="#475569" fontSize="11.5" fontWeight="600" fontFamily="Cairo, sans-serif">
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
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      3. ستارة المنصة وطاولة المتحدثين (Podium Drape)
                    </h3>
                    <p className="text-xs text-[#475569]">
                      مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(podW, podH)}</span> · قماش مشدود بدرزات علوية وسفلية متوازنة
                    </p>
                  </div>
                  {!readOnlyShowcase && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => void exportBannerPng(podiumSvgRef.current, 'ITSU-Podium', podW, podH, 1800)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                      >
                        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadSvgElementAsSvg(podiumSvgRef.current, `ITSU-Podium-${podW}x${podH}cm`)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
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
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                      />
                      <input
                        type="text"
                        value={podiumMeta}
                        aria-label="تفاصيل طاولة المنصة"
                        onChange={(e) => setPodiumMeta(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5"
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
                          <stop offset="0%" stopColor="#17233B" />
                          <stop offset="50%" stopColor="#0F172A" />
                          <stop offset="100%" stopColor="#09101D" />
                        </linearGradient>
                      </defs>
                      <rect width="600" height="250" fill={`url(#podBg-${uid})`} />
                      <rect x="0" y="0" width="600" height="8" fill="#0284C7" />
                      <rect x="0" y="242" width="600" height="8" fill="#10B981" />
                      <rect x="18" y="18" width="564" height="214" rx="10" fill="none" stroke="#334155" strokeWidth="1" />

                      <line x1="70" y1="64" x2="246" y2="64" stroke="#38BDF8" strokeOpacity="0.4" strokeWidth="1.2" />
                      <line x1="354" y1="64" x2="530" y2="64" stroke="#38BDF8" strokeOpacity="0.4" strokeWidth="1.2" />
                      <EmbeddedSignageLogoMark appearance="mono-light" x={268} y={32} scale={1.0} />

                      <text x="300" y="138" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="800" fontFamily="Cairo, sans-serif">
                        {podiumTitle}
                      </text>
                      <rect x="145" y="156" width="310" height="28" rx="6" fill="#062925" stroke="#10B981" strokeOpacity="0.55" strokeWidth="1" />
                      <text x="300" y="174.5" textAnchor="middle" fill="#10B981" fontSize="13.5" fontWeight="700" fontFamily="Cairo, sans-serif">
                        {podiumMeta}
                      </text>
                      <text x="300" y="212" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="1.8">
                        ITSU · SEBHA UNIVERSITY · ACADEMIC SYMPOSIUMS
                      </text>
                      {showCropMarks && (
                        <CropMarksOverlay width={600} height={250} label={`${podW} × ${podH} CM`} />
                      )}
                    </svg>
                  </div>
                </ArchitecturalSignageStage>
              </section>

              {/* 4. Registration Desk Sign */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      4. لافتة مكتب الاستقبال والتسجيل (Counter Board)
                    </h3>
                    <p className="text-xs text-[#475569]">
                      مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(deskW, deskH)}</span> · عالية التباين لقراءة واضحة من مسافة
                    </p>
                  </div>
                  {!readOnlyShowcase && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => void exportBannerPng(deskSvgRef.current, 'ITSU-Desk', deskW, deskH, 1600)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                      >
                        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadSvgElementAsSvg(deskSvgRef.current, `ITSU-Desk-${deskW}x${deskH}cm`)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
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
                        className="sm:col-span-2 rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                      />
                      <input
                        type="text"
                        value={deskLane}
                        aria-label="رقم أو تصنيف مسار الاستقبال"
                        onChange={(e) => setDeskLane(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                      />
                      <input
                        type="text"
                        value={deskHint}
                        aria-label="تعليمات التسجيل على اللافتة"
                        onChange={(e) => setDeskHint(e.target.value)}
                        className="sm:col-span-3 rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                      />
                      <div className="sm:col-span-3 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          value={deskQrData}
                          aria-label="بيانات رمز QR لمكتب الاستقبال"
                          onChange={(e) => setDeskQrData(e.target.value)}
                          placeholder="أدخل رابط التسجيل أو كود الجلسة لتوليد رمز QR في الموضع المخصص"
                          className="flex-1 min-w-[200px] rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular text-left"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDeskQrData(
                              `${OFFICIAL_PORTAL_URL}?checkin=${encodeURIComponent(deskLane)}`
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-[#0284C7] bg-[#F0F9FF] text-[#0369A1] font-semibold whitespace-nowrap"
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
                      <rect width="600" height="300" fill="#FFFFFF" />
                      <rect x="0" y="0" width="600" height="68" fill="#0F172A" />
                      <EmbeddedSignageLogoMark appearance="mono-light" x={534} y={12} scale={0.72} />
                      <text x="520" y="34" textAnchor="end" fill="#FFFFFF" fontSize="14.5" fontWeight="800" fontFamily="Cairo, sans-serif">
                        اتحاد الطلبة · كلية تقنية المعلومات
                      </text>
                      <text x="520" y="51" textAnchor="end" fill="#CBD5E1" fontSize="10" fontFamily="Cairo, sans-serif">
                        جامعة سبها · خدمة الطلبة والمشاركين
                      </text>
                      <rect x="24" y="21" width="160" height="24" rx="5" fill="#047857" />
                      <text x="104" y="36.5" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Cairo, sans-serif">
                        {deskLane}
                      </text>

                      <rect x="192" y="94" width="380" height="162" rx="10" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.2" />
                      <rect x="564" y="112" width="8" height="126" rx="3" fill="#0284C7" />
                      <text x="546" y="148" textAnchor="end" fill="#0F172A" fontSize="21.5" fontWeight="800" fontFamily="Cairo, sans-serif">
                        {deskTitle}
                      </text>
                      <text x="546" y="184" textAnchor="end" fill="#475569" fontSize="13" fontWeight="600" fontFamily="Cairo, sans-serif">
                        {deskHint}
                      </text>
                      <text x="546" y="232" textAnchor="end" fill="#0369A1" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        CHECK-IN · BADGE PICKUP · HELP DESK
                      </text>

                      <rect x="28" y="94" width="144" height="162" rx="10" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
                      <EmbeddedDynamicQrSlot x={52} y={110} size={96} value={deskQrData} />
                      <text x="100" y="232" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="800" fontFamily="Cairo, sans-serif">
                        امسح الرمز لتسجيل الحضور
                      </text>

                      <rect x="0" y="286" width="600" height="14" fill="#0284C7" />
                      {showCropMarks && (
                        <CropMarksOverlay width={600} height={300} label={`${deskW} × ${deskH} CM`} lightStroke="#0284C7" />
                      )}
                    </svg>
                  </div>
                </ArchitecturalSignageStage>
              </section>
            </>
          )}

          {(signageFilter === 'all' || signageFilter === 'stands_wayfinding') && (
            /* 5. Acrylic Door Plate */
            <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    5. اللوحة البابية الأكريليك (Architectural Door Plaque)
                  </h3>
                  <p className="text-xs text-[#475569]">
                    مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(doorW, doorH)}</span> · لوحة أكريليك مزدوجة الطبقات مع مسامير ستانلس
                  </p>
                </div>
                {!readOnlyShowcase && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => void exportBannerPng(doorSvgRef.current, 'ITSU-Door', doorW, doorH, 1500)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                    >
                      <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadSvgElementAsSvg(doorSvgRef.current, `ITSU-Door-${doorW}x${doorH}cm`)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                    >
                      <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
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
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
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
                      className="sm:col-span-2 rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                    />
                    <input
                      type="text"
                      value={doorCode}
                      aria-label="رمز المكتب أو القاعة"
                      onChange={(e) => setDoorCode(e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular"
                      dir="ltr"
                    />
                    <input
                      type="text"
                      value={doorSub}
                      aria-label="الوصف الفرعي للوحة الباب"
                      onChange={(e) => setDoorSub(e.target.value)}
                      className="sm:col-span-3 rounded-lg border border-[#CBD5E1] px-3 py-1.5"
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
          )}
        </div>

        {/* Right Column: Roll-up & Wayfinding */}
        {(signageFilter === 'all' || signageFilter === 'stands_wayfinding') && (
          <div className={signageFilter === 'stands_wayfinding' ? 'lg:col-span-6 space-y-6' : 'lg:col-span-5 space-y-6'}>
            {/* 6. Roll-up Stand */}
            <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    6. لافتة الوقوف المعمارية (Roll-up Stand)
                  </h3>
                  <p className="text-xs text-[#475569]">
                    مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(ruW, ruH)}</span> · أمان سفلي 15 سم داخل البكرة
                  </p>
                </div>
                {!readOnlyShowcase && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => void exportBannerPng(rollupSvgRef.current, 'ITSU-Rollup', ruW, ruH, 1020)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                    >
                      <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadSvgElementAsSvg(rollupSvgRef.current, `ITSU-Rollup-${ruW}x${ruH}cm`)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                    >
                      <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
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
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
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
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                    />
                    <input
                      type="text"
                      value={rollupTitle}
                      aria-label="العنوان الرئيسي للافتة"
                      onChange={(e) => setRollupTitle(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                    />
                    <input
                      type="text"
                      value={rollupSub}
                      aria-label="السطر الفرعي للافتة"
                      onChange={(e) => setRollupSub(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={rollupQrData}
                        aria-label="بيانات رمز QR للافتة Roll-up"
                        onChange={(e) => setRollupQrData(e.target.value)}
                        placeholder="أدخل رابط التسجيل أو المبادرة ليظهر رمز QR في أسفل Roll-up"
                        className="flex-1 min-w-[180px] rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular text-left"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setRollupQrData(
                            `${OFFICIAL_PORTAL_URL}?initiative=${encodeURIComponent(rollupTitle)}`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[#0284C7] bg-[#F0F9FF] text-[#0369A1] font-semibold whitespace-nowrap"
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
            <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    7. لوحة التوجيه الميداني بالأسهم (Wayfinding Totem)
                  </h3>
                  <p className="text-xs text-[#475569]">
                    مقاس <span className="font-mono-tabular font-semibold">{formatCmDimensions(wayW, wayH)}</span> · إرشاد عالي الوضوح للقاعات والمسارات
                  </p>
                </div>
                {!readOnlyShowcase && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => void exportBannerPng(waySvgRef.current, 'ITSU-Wayfinding', wayW, wayH, 1200)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                    >
                      <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadSvgElementAsSvg(waySvgRef.current, `ITSU-Wayfinding-${wayW}x${wayH}cm`)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                    >
                      <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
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
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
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
                        className="sm:col-span-2 rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                      />
                      <input
                        type="text"
                        value={wayDistance}
                        aria-label="المسافة والاتجاه التقريبي"
                        onChange={(e) => setWayDistance(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                      />
                    </div>
                    <input
                      type="text"
                      value={wayDetail}
                      aria-label="تفاصيل الدور والجناح"
                      onChange={(e) => setWayDetail(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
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
                <span className="font-semibold text-[#0F172A]">اتجاه السهم:</span>
                {[
                  { id: 'left' as ArrowDirection, label: 'يسار', Icon: ArrowLeft },
                  { id: 'up' as ArrowDirection, label: 'أمام', Icon: ArrowUp },
                  { id: 'right' as ArrowDirection, label: 'يمين', Icon: ArrowRight },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setWayDir(id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-semibold ${
                      wayDir === id
                        ? 'bg-[#0284C7] text-white border-[#0284C7]'
                        : 'bg-white text-[#475569] border-[#CBD5E1]'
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
          </div>
        )}
      </div>
    </div>
  );
}
