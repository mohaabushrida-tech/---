/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: SignageDesignStyle، SignageStylePalette، SIGNAGE_STYLE_PRESETS، getSignageStylePalette، computeAutoFitFontSize
 */
import { ImagePlus, Ruler, X } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import acrylicDoorWallImg from '../../assets/images/signage_acrylic_door_wall.webp';
import atriumRollupSceneImg from '../../assets/images/signage_atrium_rollup_scene.webp';
import stageHallMockupImg from '../../assets/images/signage_stage_hall_mockup.webp';
import {
  downloadSvgElementAsPng,
  OFFICIAL_PAPER_FORMATS,
  PRINT_FORMAT_SPECS,
  type PrintFormatId,
} from '../../utils/media/printSystem';
import { calculateSignageExportPixels } from '../../utils/committees/studioSpecs';
import { ItsuMarkSvgNodes, type ItsuMarkAppearance } from '../../core/ui/ItsuBrand';

export type SignageDesignStyle = 'navy_formal' | 'academic_light' | 'tech_gradient';

export interface SignageStylePalette {
  id: SignageDesignStyle;
  label: string;
  bgStart: string;
  bgEnd: string;
  surface: string;
  surfaceBorder: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  secondary: string;
  logoAppearance: ItsuMarkAppearance;
  isLight: boolean;
}

export const SIGNAGE_STYLE_PRESETS: SignageStylePalette[] = [
  {
    id: 'navy_formal',
    label: 'داكن رسمي',
    bgStart: '#0B172A',
    bgEnd: '#0F2544',
    surface: '#0F172A',
    surfaceBorder: '#334155',
    ink: '#FFFFFF',
    muted: '#CBD5E1',
    accent: '#0284C7',
    accentInk: '#FFFFFF',
    secondary: '#10B981',
    logoAppearance: 'mono-light',
    isLight: false,
  },
  {
    id: 'academic_light',
    label: 'فاتح جامعي',
    bgStart: '#FFFFFF',
    bgEnd: '#F1F5F9',
    surface: '#FFFFFF',
    surfaceBorder: '#CBD5E1',
    ink: '#0F172A',
    muted: '#475569',
    accent: '#0F172A',
    accentInk: '#FFFFFF',
    secondary: '#047857',
    logoAppearance: 'color',
    isLight: true,
  },
  {
    id: 'tech_gradient',
    label: 'تقني متدرج',
    bgStart: '#082F49',
    bgEnd: '#064E3B',
    surface: '#0B243D',
    surfaceBorder: '#38BDF8',
    ink: '#F8FAFC',
    muted: '#BAE6FD',
    accent: '#38BDF8',
    accentInk: '#082F49',
    secondary: '#34D399',
    logoAppearance: 'mono-light',
    isLight: false,
  },
];

export function getSignageStylePalette(id: SignageDesignStyle): SignageStylePalette {
  return SIGNAGE_STYLE_PRESETS.find((s) => s.id === id) ?? SIGNAGE_STYLE_PRESETS[0];
}

export function computeAutoFitFontSize(
  text: string,
  baseSize: number,
  maxCharsBeforeShrink: number,
  minSize = 11
): number {
  const len = text.trim().length;
  if (len <= maxCharsBeforeShrink || len === 0) return baseSize;
  const ratio = maxCharsBeforeShrink / len;
  return Math.max(minSize, Math.round(baseSize * Math.max(0.62, ratio)));
}

export async function exportSignageBannerPng(
  svgEl: SVGSVGElement | null,
  filePrefix: string,
  wCm: number,
  hCm: number,
  targetW = 2400
): Promise<void> {
  const { widthPx, heightPx } = calculateSignageExportPixels(wCm, hCm, targetW);
  await downloadSvgElementAsPng(svgEl, `${filePrefix}-${wCm}x${hCm}cm`, widthPx, heightPx);
}

export function EmbeddedSignageLogoMark({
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
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <ItsuMarkSvgNodes appearance={appearance} micro={scale <= 0.5} useExplicitHex />
    </g>
  );
}

export function CropMarksOverlay({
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
  const bleed = 6;
  const m = 14;
  const arm = 9;
  return (
    <g pointerEvents="none" opacity="0.9">
      {/* Outer bleed guide */}
      <rect
        x={bleed}
        y={bleed}
        width={width - bleed * 2}
        height={height - bleed * 2}
        fill="none"
        stroke="#F43F5E"
        strokeWidth="0.7"
        strokeDasharray="3 3"
        opacity="0.55"
      />
      {/* Inner safe zone */}
      <rect
        x={m}
        y={m}
        width={width - m * 2}
        height={height - m * 2}
        fill="none"
        stroke={lightStroke}
        strokeWidth="0.9"
        strokeDasharray="4 4"
        opacity="0.65"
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
      <rect x={m + 6} y={m + 4} width={118} height={14} rx="3" fill="#0F172A" fillOpacity="0.86" />
      <text
        x={m + 65}
        y={m + 13.5}
        textAnchor="middle"
        fill="#E2E8F0"
        fontSize="7.4"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {label} · SAFE
      </text>
    </g>
  );
}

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
export function ArchitecturalSignageStage({
  kind,
  staged,
  dimensionsText,
  children,
}: {
  kind:
    | 'backdrop'
    | 'entrance'
    | 'podium'
    | 'desk'
    | 'door'
    | 'rollup'
    | 'wayfinding'
    | 'table_tent'
    | 'badge';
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

          <div className="relative w-full max-w-[90%] rounded-lg p-1.5 bg-gradient-to-b from-[#475569] to-[#1E293B] shadow-[0_24px_45px_rgba(0,0,0,0.65)] ring-1 ring-white/15">
            <div className="relative overflow-hidden rounded">
              {children}
              <div
                className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/[0.04] to-white/[0.12]"
                aria-hidden="true"
              />
            </div>
          </div>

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
          <div className="w-full max-w-[86%] flex justify-between px-10">
            <div className="w-0.5 h-6 bg-gradient-to-b from-[#CBD5E1] to-[#64748B] shadow" />
            <div className="w-0.5 h-6 bg-gradient-to-b from-[#CBD5E1] to-[#64748B] shadow" />
          </div>
          <div className="relative w-full max-w-[94%] rounded-md shadow-[0_20px_38px_rgba(15,23,42,0.48)] ring-2 ring-[#E2E8F0]/80 bg-white">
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
          <div className="flex items-end justify-center gap-16 h-6 text-[#94A3B8]">
            <div className="w-0.5 h-5 bg-gradient-to-t from-[#334155] to-[#CBD5E1] rounded-full -rotate-12" />
            <div className="w-16 h-3 rounded-t bg-[#F8FAFC]/85 border border-[#94A3B8] text-[7px] text-[#0F172A] font-bold flex items-center justify-center">
              المتحدث
            </div>
            <div className="w-0.5 h-5 bg-gradient-to-t from-[#334155] to-[#CBD5E1] rounded-full rotate-12" />
          </div>
          <div className="w-full max-w-[94%] h-4 rounded-t-md bg-gradient-to-r from-[#5C4033] via-[#7C5846] to-[#4A3228] border-b-2 border-[#2D1E18] shadow-md" />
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
          <div className="w-full max-w-[88%] rounded-t-lg p-1 bg-gradient-to-b from-white to-[#CBD5E1] shadow-[0_14px_28px_rgba(15,23,42,0.3)] border border-[#94A3B8]">
            <div className="overflow-hidden rounded">
              {children}
            </div>
          </div>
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
          <div className="w-64 h-2.5 rounded-t bg-gradient-to-r from-[#64748B] via-[#E2E8F0] to-[#475569] border border-[#64748B] shadow" />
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
          <div className="w-72 h-3 -mt-1 rounded-full bg-[#0F172A]/35 blur-[4px]" aria-hidden="true" />
          <div className="mt-1 px-2.5 py-0.5 rounded bg-[#0F172A]/85 text-[10px] text-[#E2E8F0] font-mono-tabular">
            ستاند Roll-up ألمنيوم مؤكسد · {dimensionsText}
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'table_tent') {
    return (
      <div className="relative rounded-xl overflow-hidden border border-[#CBD5E1] dark:border-[#334155] bg-[#E2E8F0] dark:bg-[#102238] p-5 sm:p-7">
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[92%] h-2 rounded-t bg-gradient-to-b from-[#94A3B8] to-[#CBD5E1] opacity-70" />
          <div className="w-full max-w-[94%] shadow-[0_22px_34px_rgba(15,23,42,0.28)] rounded-b-lg overflow-hidden border border-white/50">
            {children}
          </div>
          <div className="w-[96%] h-3 rounded-full bg-[#0F172A]/20 blur-[4px] -mt-0.5" aria-hidden="true" />
          <div className="mt-2 text-[10px] font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
            بطاقة طاولة مطوية بوجهين · ورق مقوى 350 جم · {dimensionsText}
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'badge') {
    return (
      <div className="relative rounded-xl overflow-hidden border border-[#CBD5E1] dark:border-[#334155] bg-[#E2E8F0] dark:bg-[#102238] p-5 sm:p-6">
        <div className="flex flex-col items-center">
          <div className="w-10 h-4 rounded-t-sm bg-gradient-to-r from-[#0F172A] via-[#0284C7] to-[#0F172A]" />
          <div className="w-6 h-3 rounded-b bg-[#94A3B8] border border-[#475569]" />
          <div className="w-full max-w-[260px] rounded-xl p-1.5 bg-white/70 dark:bg-white/10 ring-1 ring-[#94A3B8]/50 shadow-[0_20px_36px_rgba(15,23,42,0.32)]">
            <div className="rounded-lg overflow-hidden">{children}</div>
          </div>
          <div className="mt-2.5 text-[10px] font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
            بطاقة تنظيم وصحافة · حامل شفاف · {dimensionsText}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative rounded-xl overflow-hidden border border-[#CBD5E1] bg-[#E2E8F0] p-4 sm:p-6">
      <ArchitecturalSceneLayer
        src={atriumRollupSceneImg}
        alt="ممر القاعات المعماري في كلية تقنية المعلومات"
        tintClass="bg-gradient-to-b from-[#0F172A]/20 via-transparent to-[#0F172A]/40"
      />
      <div className="relative z-10 flex flex-col items-center">
        <div className="p-2 rounded-2xl bg-gradient-to-b from-[#334155] via-[#1E293B] to-[#0F172A] shadow-[0_24px_40px_rgba(15,23,42,0.5)] border border-[#475569]">
          <div className="rounded-lg overflow-hidden">{children}</div>
        </div>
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

export function SignageOptionalMediaControls({
  sponsorLogoUrl,
  onSponsorLogoChange,
  backdropPhotoUrl,
  onBackdropPhotoChange,
  backdropOpacity,
  onBackdropOpacityChange,
}: {
  sponsorLogoUrl: string;
  onSponsorLogoChange: (url: string) => void;
  backdropPhotoUrl: string;
  onBackdropPhotoChange: (url: string) => void;
  backdropOpacity: number;
  onBackdropOpacityChange: (val: number) => void;
}) {
  const sponsorInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const readFileAsDataUrl = (file: File | undefined, cb: (url: string) => void) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#203959] text-xs">
      <div className="flex items-center gap-1.5">
        <input
          ref={sponsorInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => readFileAsDataUrl(e.target.files?.[0], onSponsorLogoChange)}
        />
        <button
          type="button"
          onClick={() => sponsorInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] font-semibold hover:border-[#0284C7] whitespace-nowrap"
        >
          <ImagePlus className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
          <span>{sponsorLogoUrl ? 'تغيير شعار الشريك/الراعي' : 'إضافة شعار راعٍ/شريك'}</span>
        </button>
        {sponsorLogoUrl && (
          <button
            type="button"
            onClick={() => onSponsorLogoChange('')}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/20"
            aria-label="إزالة شعار الراعي"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <input
          ref={bgInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => readFileAsDataUrl(e.target.files?.[0], onBackdropPhotoChange)}
        />
        <button
          type="button"
          onClick={() => bgInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] font-semibold hover:border-[#0284C7] whitespace-nowrap"
        >
          <ImagePlus className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
          <span>{backdropPhotoUrl ? 'تغيير صورة الخلفية' : 'صورة خلفية اختيارية'}</span>
        </button>
        {backdropPhotoUrl && (
          <>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[#475569] dark:text-[#CBD5E1] whitespace-nowrap">
              <span>تعتيم</span>
              <input
                type="range"
                min={20}
                max={90}
                value={backdropOpacity}
                onChange={(e) => onBackdropOpacityChange(Number(e.target.value))}
                className="w-20 accent-[#0284C7]"
              />
            </label>
            <button
              type="button"
              onClick={() => onBackdropPhotoChange('')}
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/20"
              aria-label="إزالة صورة الخلفية"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </>
        )}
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

export function SignageDimensionToolbar({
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
    <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-lg p-3 space-y-2 text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          <Ruler className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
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
                    : 'bg-white dark:bg-[#0E1C2F] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155] hover:text-[#0F172A] dark:hover:text-white'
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
          <label className="block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8] mb-0.5">العرض (سم)</label>
          <input
            type="number"
            min={15}
            max={1000}
            value={widthCm}
            aria-label="عرض اللافتة بالسنتيمتر"
            onChange={(e) => onWidthChange(Math.max(15, Math.min(1000, Number(e.target.value) || 30)))}
            className="w-full rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2 py-1 font-mono-tabular text-center font-semibold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8] mb-0.5">الارتفاع (سم)</label>
          <input
            type="number"
            min={10}
            max={1000}
            value={heightCm}
            aria-label="ارتفاع اللافتة بالسنتيمتر"
            onChange={(e) => onHeightChange(Math.max(10, Math.min(1000, Number(e.target.value) || 20)))}
            className="w-full rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2 py-1 font-mono-tabular text-center font-semibold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8] mb-0.5">ورقة الطباعة (PDF)</label>
          <select
            value={pdfFormat}
            aria-label="مقاس ورقة البروفة للطباعة"
            onChange={(e) => onPdfFormatChange(e.target.value as PrintFormatId)}
            className="w-full rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-2 py-1 font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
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
