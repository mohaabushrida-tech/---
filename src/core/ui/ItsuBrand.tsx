/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: ItsuMarkAppearance، ItsuMarkSvgNodes، ItsuMark، ItsuLogo، ItsuOfficialSeal
 */
import { useId, useMemo } from 'react';
import { generateQrMatrix } from '../../utils/management/metrics';

export type ItsuMarkAppearance = 'color' | 'mono-dark' | 'mono-light';

interface ItsuLogoProps {
  variant?: 'horizontal' | 'vertical' | 'icon';
  theme?: 'dark' | 'light';
  appearance?: ItsuMarkAppearance;
  committeeSubtitle?: string;
  brandName?: string;
  institutionSubtitle?: string;
  brandCode?: string;
  compact?: boolean;
  className?: string;
  svgId?: string;
}

/**
 * Reusable pure-SVG inner mark geometry (`64x64` coordinate space).
 * Preserves the exact institutional hexagon, 4 network nodes, dashed circuit connectors,
 * and upward emerald chevron across every display, navigation, seal, and print size.
 */
export function ItsuMarkSvgNodes({
  appearance = 'color',
  useExplicitHex = false,
}: {
  appearance?: ItsuMarkAppearance;
  micro?: boolean;
  useExplicitHex?: boolean;
}) {
  const isMonoLight = appearance === 'mono-light';
  const isMonoDark = appearance === 'mono-dark';

  const primaryTone = useExplicitHex ? '#0F172A' : 'var(--itsu-brand-navy, #0F172A)';
  const interactiveTone = '#0284C7';

  const outerHexFill = isMonoLight ? primaryTone : '#FFFFFF';
  const outerHexStroke = isMonoLight ? '#FFFFFF' : primaryTone;
  const nodeColor = isMonoLight
    ? '#FFFFFF'
    : isMonoDark
      ? '#0F172A'
      : interactiveTone;
  const circuitColor = isMonoLight ? '#FFFFFF' : primaryTone;
  const chevronPrimary = isMonoLight ? '#FFFFFF' : isMonoDark ? '#0F172A' : '#10B981';
  const chevronBevel = isMonoLight ? '#E2E8F0' : isMonoDark ? '#0F172A' : '#059669';
  const chevronHalo = isMonoLight ? primaryTone : '#FFFFFF';

  const nodeRadius = 2.75;

  return (
    <>
      {/* Institutional Hexagon Containment */}
      <polygon
        points="32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2"
        fill={outerHexFill}
        stroke={outerHexStroke}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />

      {/* Precision Network Connectors */}
      <g
        stroke={circuitColor}
        strokeWidth="1.5"
        strokeDasharray="2.4 2.0"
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

      {/* Precision Tech Network Nodes */}
      <circle cx="32" cy="15.5" r={nodeRadius} fill={nodeColor} />
      <circle cx="20" cy="24.5" r={nodeRadius} fill={nodeColor} />
      <circle cx="44" cy="24.5" r={nodeRadius} fill={nodeColor} />
      <circle cx="32" cy="46.8" r={nodeRadius} fill={nodeColor} />

      {/* Clean Knockout Halo Behind Upward Growth Chevron */}
      <path
        d="M11 40.6 L32 22.8 L53 40.6 L53 47.4 L32 30.0 L11 47.4 Z"
        fill={chevronHalo}
        stroke={chevronHalo}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Upward Growth Chevron */}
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
    </>
  );
}

export function ItsuMark({
  theme = 'dark',
  appearance,
  size = 36,
  className = '',
  svgId,
  useExplicitHex,
}: {
  theme?: 'dark' | 'light';
  appearance?: ItsuMarkAppearance;
  size?: number;
  className?: string;
  svgId?: string;
  useExplicitHex?: boolean;
}) {
  const resolvedAppearance: ItsuMarkAppearance =
    appearance ?? (theme === 'light' ? 'mono-light' : 'color');

  return (
    <svg
      id={svgId}
      data-mark="1"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <ItsuMarkSvgNodes
        appearance={resolvedAppearance}
        useExplicitHex={useExplicitHex ?? Boolean(svgId)}
      />
    </svg>
  );
}

export function ItsuLogo({
  variant = 'horizontal',
  theme = 'dark',
  appearance,
  committeeSubtitle,
  brandName = 'اتحاد طلبة تقنية المعلومات',
  institutionSubtitle = 'كلية تقنية المعلومات',
  brandCode = 'ITSU',
  compact = false,
  className = '',
  svgId,
}: ItsuLogoProps) {
  const isLightText = theme === 'light' || appearance === 'mono-light';
  const isMonoDark = appearance === 'mono-dark';

  const resolvedBrandName =
    brandName.trim() === 'اتحاد الطلبة' ? 'اتحاد طلبة تقنية المعلومات' : brandName;
  const resolvedSubtitle = committeeSubtitle || institutionSubtitle;
  const titleColor = isLightText ? 'text-white' : 'itsu-primary-text';
  const subColor = isLightText
    ? 'text-slate-200'
    : isMonoDark
      ? 'text-[#0F172A]'
      : 'itsu-neutral-text';
  const codeColor = isLightText
    ? 'text-white'
    : isMonoDark
      ? 'text-[#0F172A]'
      : 'itsu-accent-text';

  if (variant === 'icon') {
    return <ItsuMark theme={theme} appearance={appearance} size={compact ? 28 : 36} svgId={svgId} />;
  }

  if (variant === 'vertical') {
    return (
      <div className={`inline-flex flex-col items-center text-center gap-2.5 ${className}`}>
        <ItsuMark theme={theme} appearance={appearance} size={compact ? 42 : 54} svgId={svgId} />
        <div>
          <div className={`font-display ${compact ? 'text-sm' : 'text-lg'} font-extrabold leading-tight ${titleColor}`}>
            {resolvedBrandName}
          </div>
          <div className={`${compact ? 'text-[10px]' : 'text-xs'} font-medium ${subColor}`}>
            {resolvedSubtitle}
          </div>
          <div className={`font-mono-tabular ${compact ? 'text-[10px]' : 'text-xs'} tracking-[0.22em] font-bold mt-0.5 ${codeColor}`}>
            {brandCode}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center ${compact ? 'gap-2' : 'gap-3'} ${className}`}>
      <ItsuMark theme={theme} appearance={appearance} size={compact ? 30 : 44} svgId={svgId} />
      <div className="leading-tight min-w-0">
        <div
          className={`font-display ${
            compact ? 'text-[12.5px]' : 'text-base'
          } font-extrabold whitespace-nowrap ${titleColor}`}
        >
          {resolvedBrandName}
        </div>
        <div
          className={`${
            compact ? 'text-[9.5px]' : 'text-[11px]'
          } font-medium whitespace-nowrap ${subColor}`}
        >
          {resolvedSubtitle}
        </div>
        <div
          className={`font-mono-tabular ${
            compact ? 'text-[9.5px]' : 'text-[11px]'
          } tracking-[0.2em] font-bold ${codeColor}`}
        >
          {brandCode}
        </div>
      </div>
    </div>
  );
}

function buildSealStarPoints(cx: number, cy: number, outerR = 3.9, innerR = 1.65): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = (-Math.PI / 2) + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + r * Math.cos(angle);
    const py = cy + r * Math.sin(angle);
    pts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
  }
  return pts.join(' ');
}

const OFFICIAL_SEAL_STARS = [
  buildSealStarPoints(22.8, 92.2),
  buildSealStarPoints(36.2, 109.6),
  buildSealStarPoints(117.2, 92.2),
  buildSealStarPoints(103.8, 109.6),
];

export function ItsuOfficialSeal({
  size = 110,
  className = '',
  svgId,
}: {
  size?: number;
  className?: string;
  svgId?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const topArcId = `itsu-seal-top-${uid}`;
  const bottomArcId = `itsu-seal-bottom-${uid}`;

  return (
    <svg
      id={svgId}
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="الختم الرسمي لاتحاد طلبة كلية تقنية المعلومات ITSU"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <path id={topArcId} d="M 21,72 A 49,49 0 1,1 119,72" />
        <path id={bottomArcId} d="M 24,92 A 51.5,51.5 0 0,0 116,92" />
      </defs>

      <circle cx="70" cy="70" r="66" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.8" />
      <circle cx="70" cy="70" r="62.2" fill="none" stroke="#0F172A" strokeWidth="1" strokeOpacity="0.9" />
      <circle cx="70" cy="70" r="41" fill="none" stroke="#0F172A" strokeWidth="1.7" />
      <circle cx="70" cy="70" r="38.2" fill="none" stroke="#0F172A" strokeWidth="0.7" strokeOpacity="0.45" />

      <text
        fill="#0F172A"
        fontSize="8.5"
        fontWeight="800"
        fontFamily="Cairo, IBM Plex Sans Arabic, sans-serif"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          اتحاد الطلبة - كلية تقنية المعلومات
        </textPath>
      </text>

      <text
        fill="#0F172A"
        fontSize="11"
        fontWeight="800"
        letterSpacing="3.2"
        fontFamily="JetBrains Mono, monospace"
      >
        <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
          ITSU
        </textPath>
      </text>

      {/* Symmetric 5-Pointed Official Seal Stars */}
      <g fill="#0F172A">
        {OFFICIAL_SEAL_STARS.map((points, idx) => (
          <polygon key={idx} points={points} />
        ))}
      </g>

      {/* Full Monochrome Inner Hexagon Mark */}
      <g transform="translate(38, 38)">
        <ItsuMarkSvgNodes appearance="mono-dark" useExplicitHex />
      </g>
    </svg>
  );
}

export function QrCodeSvg({
  value,
  size = 76,
  className = '',
  emptyLabel = 'موضع QR',
}: {
  value: string;
  size?: number;
  className?: string;
  emptyLabel?: string;
}) {
  const trimmed = value.trim();
  const matrix = useMemo(
    () => (trimmed ? generateQrMatrix(trimmed, 21) : null),
    [trimmed]
  );

  if (!matrix) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        className={`bg-[#F8FAFC] rounded-lg border border-dashed border-[#94A3B8] shrink-0 ${className}`}
        role="img"
        aria-label="موضع رمز QR مخصص — أدخل البيانات لتوليده"
      >
        <rect x="2" y="2" width="60" height="60" rx="6" fill="#F8FAFC" />
        <path d="M10 18 V10 H18 M46 10 H54 V18 M10 46 V54 H18 M46 54 H54 V46" fill="none" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="20" y="20" width="24" height="24" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="3 2" />
        <text x="32" y="34" textAnchor="middle" fill="#0F172A" fontSize="8.5" fontWeight="800" fontFamily="Cairo, sans-serif">
          {emptyLabel}
        </text>
        <text x="32" y="50" textAnchor="middle" fill="#475569" fontSize="6" fontWeight="600" fontFamily="Cairo, sans-serif">
          أدخل البيانات
        </text>
      </svg>
    );
  }

  const sizeModules = matrix.length || 21;

  return (
    <svg
      data-qr="1"
      width={size}
      height={size}
      viewBox={`0 0 ${sizeModules} ${sizeModules}`}
      className={`bg-white p-1.5 rounded-lg border border-[#E2E8F0] shrink-0 ${className}`}
      role="img"
      aria-label={`رمز التحقق الرقمي للبطاقة ${trimmed}`}
    >
      {matrix.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width={1}
              height={1}
              fill="#0F172A"
            />
          ) : null
        )
      )}
    </svg>
  );
}

/**
 * Pure-SVG QR slot for signage banners, social posts, and presentation slides.
 * Shows an architectural waiting slot when `value` is empty, and dynamically renders
 * an ISO QR matrix once data/URL/code is entered.
 */
export function EmbeddedDynamicQrSlot({
  x,
  y,
  size = 54,
  value,
  darkColor = '#0F172A',
  frameBg = '#FFFFFF',
  emptyLabel = 'موضع QR',
}: {
  x: number;
  y: number;
  size?: number;
  value: string;
  darkColor?: string;
  frameBg?: string;
  emptyLabel?: string;
}) {
  const trimmed = value.trim();
  const matrix = useMemo(
    () => (trimmed ? generateQrMatrix(trimmed, 21) : null),
    [trimmed]
  );

  if (!matrix) {
    const arm = Math.max(6, Math.round(size * 0.2));
    return (
      <g transform={`translate(${x}, ${y})`}>
        <rect
          x={-4}
          y={-4}
          width={size + 8}
          height={size + 8}
          rx="5"
          fill={frameBg}
          stroke="#94A3B8"
          strokeWidth="1"
          strokeDasharray="3 2.5"
        />
        <rect
          x={0}
          y={0}
          width={size}
          height={size}
          rx="3"
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth="0.9"
          strokeDasharray="3 2"
        />
        <path
          d={`M2 ${arm} V2 H${arm} M${size - arm} 2 H${size - 2} V${arm} M2 ${size - arm} V${size - 2} H${arm} M${size - arm} ${size - 2} H${size - 2} V${size - arm}`}
          fill="none"
          stroke="#0284C7"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <text
          x={size / 2}
          y={size * 0.48}
          textAnchor="middle"
          fill="#0F172A"
          fontSize={Math.max(7.2, Math.min(11, size * 0.16))}
          fontWeight="800"
          fontFamily="Cairo, sans-serif"
        >
          {emptyLabel}
        </text>
        <text
          x={size / 2}
          y={size * 0.69}
          textAnchor="middle"
          fill="#475569"
          fontSize={Math.max(5.4, Math.min(8, size * 0.115))}
          fontWeight="600"
          fontFamily="Cairo, sans-serif"
        >
          أدخل البيانات
        </text>
      </g>
    );
  }

  const modules = matrix.length || 21;
  const cell = size / modules;

  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x={-4} y={-4} width={size + 8} height={size + 8} rx="5" fill={frameBg} />
      <rect x={0} y={0} width={size} height={size} fill="#FFFFFF" />
      {matrix.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c * cell}
              y={r * cell}
              width={cell + 0.04}
              height={cell + 0.04}
              fill={darkColor}
            />
          ) : null
        )
      )}
    </g>
  );
}
