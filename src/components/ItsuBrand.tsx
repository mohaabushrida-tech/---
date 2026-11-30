import { useId, useMemo } from 'react';
import { generateQrMatrix } from '../utils/metrics';

export type ItsuMarkAppearance = 'color' | 'mono-dark' | 'mono-light';

interface ItsuLogoProps {
  variant?: 'horizontal' | 'vertical' | 'icon';
  theme?: 'dark' | 'light';
  appearance?: ItsuMarkAppearance;
  committeeSubtitle?: string;
  className?: string;
  svgId?: string;
}

export function ItsuMark({
  theme = 'dark',
  appearance,
  size = 36,
  className = '',
  svgId,
}: {
  theme?: 'dark' | 'light';
  appearance?: ItsuMarkAppearance;
  size?: number;
  className?: string;
  svgId?: string;
}) {
  const resolvedAppearance: ItsuMarkAppearance =
    appearance ?? (theme === 'light' ? 'mono-light' : 'color');

  const isMonoLight = resolvedAppearance === 'mono-light';
  const isMonoDark = resolvedAppearance === 'mono-dark';

  const outerHexFill = isMonoLight ? '#0F172A' : '#FFFFFF';
  const outerHexStroke = isMonoLight ? '#FFFFFF' : '#0F172A';
  const nodeColor = isMonoLight ? '#FFFFFF' : isMonoDark ? '#0F172A' : '#0284C7';
  const circuitColor = isMonoLight ? '#FFFFFF' : '#0F172A';
  const chevronPrimary = isMonoLight ? '#FFFFFF' : isMonoDark ? '#0F172A' : '#10B981';
  const chevronBevel = isMonoLight ? '#E2E8F0' : isMonoDark ? '#0F172A' : '#047857';
  const chevronHalo = isMonoLight ? '#0F172A' : '#FFFFFF';

  return (
    <svg
      id={svgId}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Reference Institutional Hexagon Frame */}
      <polygon
        points="32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2"
        fill={outerHexFill}
        stroke={outerHexStroke}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      {!isMonoLight && !isMonoDark && (
        <polygon
          points="32,8.5 52.4,20.2 52.4,43.8 32,55.5 11.6,43.8 11.6,20.2"
          fill="none"
          stroke="#0369A1"
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}

      {/* Dashed Network Circuit Lines */}
      <g
        stroke={circuitColor}
        strokeWidth="1.5"
        strokeDasharray="2.4 2.1"
        strokeLinecap="round"
        strokeOpacity={isMonoLight ? 0.88 : 0.78}
      >
        <line x1="32" y1="15.5" x2="19.5" y2="24.5" />
        <line x1="32" y1="15.5" x2="44.5" y2="24.5" />
        <line x1="19.5" y1="24.5" x2="13.5" y2="39" />
        <line x1="44.5" y1="24.5" x2="50.5" y2="39" />
        <line x1="19.5" y1="24.5" x2="32" y2="46.5" />
        <line x1="44.5" y1="24.5" x2="32" y2="46.5" />
        <line x1="32" y1="46.5" x2="15" y2="43.5" />
        <line x1="32" y1="46.5" x2="49" y2="43.5" />
      </g>

      {/* 4 Precision Tech Network Nodes */}
      <circle cx="32" cy="15.5" r="2.75" fill={nodeColor} />
      <circle cx="19.5" cy="24.5" r="2.75" fill={nodeColor} />
      <circle cx="44.5" cy="24.5" r="2.75" fill={nodeColor} />
      <circle cx="32" cy="46.5" r="2.75" fill={nodeColor} />

      {/* Clean Knockout Halo Behind Upward Chevron */}
      <path
        d="M12.2 40.5 L32 23.2 L51.8 40.5 L51.8 47.2 L32 30.2 L12.2 47.2 Z"
        fill={chevronHalo}
        stroke={chevronHalo}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Upward Growth Chevron */}
      <path
        d="M12.2 40.5 L32 23.2 L51.8 40.5 L51.8 46.2 L32 29.4 L12.2 46.2 Z"
        fill={chevronPrimary}
        strokeLinejoin="round"
      />
      {!isMonoDark && !isMonoLight && (
        <path
          d="M12.2 44.3 L32 27.6 L51.8 44.3 L51.8 46.8 L32 30.1 L12.2 46.8 Z"
          fill={chevronBevel}
        />
      )}
    </svg>
  );
}

export function ItsuLogo({
  variant = 'horizontal',
  theme = 'dark',
  appearance,
  committeeSubtitle,
  className = '',
  svgId,
}: ItsuLogoProps) {
  const isLightText = theme === 'light' || appearance === 'mono-light';
  const isMonoDark = appearance === 'mono-dark';

  const titleColor = isLightText ? 'text-white' : 'text-[#0F172A]';
  const subColor = isLightText
    ? 'text-slate-200'
    : isMonoDark
      ? 'text-[#0F172A]'
      : 'text-[#475569]';
  const codeColor = isLightText
    ? 'text-white'
    : isMonoDark
      ? 'text-[#0F172A]'
      : 'text-[#0369A1]';

  if (variant === 'icon') {
    return <ItsuMark theme={theme} appearance={appearance} size={36} svgId={svgId} />;
  }

  if (variant === 'vertical') {
    return (
      <div className={`inline-flex flex-col items-center text-center gap-2.5 ${className}`}>
        <ItsuMark theme={theme} appearance={appearance} size={54} svgId={svgId} />
        <div>
          <div className={`font-display text-lg font-extrabold leading-tight ${titleColor}`}>
            اتحاد الطلبة
          </div>
          <div className={`text-xs font-medium ${subColor}`}>
            {committeeSubtitle || 'كلية تقنية المعلومات'}
          </div>
          <div className={`font-mono-tabular text-xs tracking-[0.22em] font-bold mt-0.5 ${codeColor}`}>
            ITSU
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <ItsuMark theme={theme} appearance={appearance} size={44} svgId={svgId} />
      <div className="leading-tight">
        <div className={`font-display text-base font-extrabold whitespace-nowrap ${titleColor}`}>
          اتحاد الطلبة
        </div>
        <div className={`text-[11px] font-medium whitespace-nowrap ${subColor}`}>
          {committeeSubtitle || 'كلية تقنية المعلومات'}
        </div>
        <div className={`font-mono-tabular text-[11px] tracking-[0.2em] font-bold ${codeColor}`}>
          ITSU
        </div>
      </div>
    </div>
  );
}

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
        <path id={topArcId} d="M 21,70 A 49,49 0 1,1 119,70" />
        <path id={bottomArcId} d="M 32,96 A 46,46 0 0,0 108,96" />
      </defs>

      <circle cx="70" cy="70" r="66" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
      <circle cx="70" cy="70" r="62" fill="none" stroke="#0F172A" strokeWidth="1" />
      <circle cx="70" cy="70" r="41" fill="none" stroke="#0F172A" strokeWidth="1.4" />

      <text
        fill="#0F172A"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="Cairo, IBM Plex Sans Arabic, sans-serif"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          اتحاد الطلبة - كلية تقنية المعلومات
        </textPath>
      </text>

      <text
        fill="#0F172A"
        fontSize="11"
        fontWeight="700"
        letterSpacing="3"
        fontFamily="JetBrains Mono, monospace"
      >
        <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
          ITSU
        </textPath>
      </text>

      {/* Left & Right Ornamental Stars */}
      <g fill="#0F172A" fontSize="6" textAnchor="middle">
        <text x="19.5" y="79">★</text>
        <text x="23" y="88.5">★</text>
        <text x="29" y="96.5">★</text>
        <text x="120.5" y="79">★</text>
        <text x="117" y="88.5">★</text>
        <text x="111" y="96.5">★</text>
      </g>

      {/* Inner Dark Monochrome Hexagon Mark */}
      <g transform="translate(38, 38)">
        <polygon
          points="32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <g
          stroke="#0F172A"
          strokeWidth="1.5"
          strokeDasharray="2.4 2.1"
          strokeLinecap="round"
          strokeOpacity="0.8"
        >
          <line x1="32" y1="15.5" x2="19.5" y2="24.5" />
          <line x1="32" y1="15.5" x2="44.5" y2="24.5" />
          <line x1="19.5" y1="24.5" x2="13.5" y2="39" />
          <line x1="44.5" y1="24.5" x2="50.5" y2="39" />
          <line x1="19.5" y1="24.5" x2="32" y2="46.5" />
          <line x1="44.5" y1="24.5" x2="32" y2="46.5" />
        </g>
        <circle cx="32" cy="15.5" r="2.7" fill="#0F172A" />
        <circle cx="19.5" cy="24.5" r="2.7" fill="#0F172A" />
        <circle cx="44.5" cy="24.5" r="2.7" fill="#0F172A" />
        <circle cx="32" cy="46.5" r="2.7" fill="#0F172A" />
        <path
          d="M12.2 40.5 L32 23.2 L51.8 40.5 L51.8 47.2 L32 30.2 L12.2 47.2 Z"
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M12.2 40.5 L32 23.2 L51.8 40.5 L51.8 46.2 L32 29.4 L12.2 46.2 Z"
          fill="#0F172A"
        />
      </g>
    </svg>
  );
}

export function QrCodeSvg({
  value,
  size = 76,
  className = '',
}: {
  value: string;
  size?: number;
  className?: string;
}) {
  const matrix = useMemo(() => generateQrMatrix(value, 21), [value]);
  const cell = 21;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cell} ${cell}`}
      className={`bg-white p-1.5 rounded-lg border border-[#E2E8F0] shrink-0 ${className}`}
      role="img"
      aria-label={`رمز التحقق الرقمي للبطاقة ${value}`}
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
