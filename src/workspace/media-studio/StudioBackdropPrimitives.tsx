/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: rtl، StudioLogoMarkSvg، EditorialBackdropDefs، StudioBackdropLayer
 */
import type {
  BackdropTextureId,
  FrameVariantId,
  StudioThemePalette,
} from '../../utils/media/socialSlidesPresets';
import { ItsuMarkSvgNodes, type ItsuMarkAppearance } from '../../core/ui/ItsuBrand';

export const rtl = (txt: string) => `\u2067${txt}\u2069`;

export function StudioLogoMarkSvg({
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
      <ItsuMarkSvgNodes appearance={appearance} useExplicitHex />
    </g>
  );
}

/** Supports 6 distinct geometric architectural textures + subtle spotlight glow */
export function EditorialBackdropDefs({
  uid,
  theme,
}: {
  uid: string;
  theme: StudioThemePalette;
}) {
  const strokeOp = theme.isDark ? 0.55 : 0.72;
  return (
    <defs>
      <pattern id={`tex-grid-${uid}`} width="24" height="24" patternUnits="userSpaceOnUse">
        <path
          d="M 24 0 L 0 0 0 24"
          fill="none"
          stroke={theme.gridColor}
          strokeWidth="0.65"
          strokeOpacity={strokeOp}
        />
      </pattern>
      <pattern id={`tex-dots-${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.15" fill={theme.accent} fillOpacity={theme.isDark ? 0.22 : 0.18} />
      </pattern>
      <pattern id={`tex-hex-${uid}`} width="36" height="31.2" patternUnits="userSpaceOnUse">
        <polygon
          points="18,1 34,10 34,21 18,30 2,21 2,10"
          fill="none"
          stroke={theme.gridColor}
          strokeWidth="0.7"
          strokeOpacity={strokeOp}
        />
      </pattern>
      <pattern
        id={`tex-diag-${uid}`}
        width="16"
        height="16"
        patternTransform="rotate(35)"
        patternUnits="userSpaceOnUse"
      >
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="16"
          stroke={theme.gridColor}
          strokeWidth="1.2"
          strokeOpacity={strokeOp}
        />
      </pattern>
      <radialGradient id={`glow-${uid}`} cx="18%" cy="14%" r="72%">
        <stop offset="0%" stopColor={theme.accent} stopOpacity={theme.isDark ? 0.18 : 0.09} />
        <stop offset="65%" stopColor={theme.secondaryAccent} stopOpacity={theme.isDark ? 0.08 : 0.03} />
        <stop offset="100%" stopColor={theme.bg} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

export function StudioBackdropLayer({
  uid,
  width,
  height,
  theme,
  texture,
  frame,
}: {
  uid: string;
  width: number;
  height: number;
  theme: StudioThemePalette;
  texture: BackdropTextureId;
  frame: FrameVariantId;
}) {
  const patternUrl =
    texture === 'grid'
      ? `url(#tex-grid-${uid})`
      : texture === 'dots'
        ? `url(#tex-dots-${uid})`
        : texture === 'hex_mesh'
          ? `url(#tex-hex-${uid})`
          : texture === 'diagonal'
            ? `url(#tex-diag-${uid})`
            : null;

  return (
    <g pointerEvents="none">
      <rect width={width} height={height} fill={theme.bg} />
      {patternUrl && <rect width={width} height={height} fill={patternUrl} />}
      {texture === 'rings' && (
        <g fill="none" stroke={theme.accent} strokeOpacity={theme.isDark ? 0.16 : 0.12}>
          <circle cx={width * 0.16} cy={height * 0.84} r={Math.min(width, height) * 0.24} strokeWidth="1" />
          <circle cx={width * 0.16} cy={height * 0.84} r={Math.min(width, height) * 0.42} strokeWidth="0.9" strokeDasharray="5 4" />
          <circle cx={width * 0.86} cy={height * 0.18} r={Math.min(width, height) * 0.28} strokeWidth="0.9" />
        </g>
      )}
      <rect width={width} height={height} fill={`url(#glow-${uid})`} />

      <g opacity={theme.isDark ? 0.14 : 0.09}>
        <polygon
          points="32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2"
          transform={`translate(${width - 115}, ${height - 115}) scale(1.85)`}
          fill="none"
          stroke={theme.accent}
          strokeWidth="1.5"
        />
      </g>

      {frame === 'top_bar' && (
        <>
          <rect x="0" y="0" width={width} height="6" fill={theme.accent} />
          <rect x="0" y="0" width={Math.round(width * 0.36)} height="6" fill={theme.secondaryAccent} />
          <rect
            x="10"
            y="10"
            width={width - 20}
            height={height - 20}
            rx="12"
            fill="none"
            stroke={theme.surfaceBorder}
            strokeOpacity="0.65"
            strokeWidth="1"
          />
        </>
      )}
      {frame === 'side_rail' && (
        <>
          <rect x={width - 10} y="0" width="10" height={height} fill={theme.accent} />
          <rect x={width - 10} y={Math.round(height * 0.58)} width="10" height={Math.round(height * 0.42)} fill={theme.secondaryAccent} />
          <rect
            x="12"
            y="12"
            width={width - 30}
            height={height - 24}
            rx="10"
            fill="none"
            stroke={theme.surfaceBorder}
            strokeOpacity="0.65"
            strokeWidth="1"
          />
        </>
      )}
      {frame === 'double_border' && (
        <>
          <rect
            x="10"
            y="10"
            width={width - 20}
            height={height - 20}
            rx="10"
            fill="none"
            stroke={theme.accent}
            strokeWidth="1.5"
          />
          <rect
            x="16"
            y="16"
            width={width - 32}
            height={height - 32}
            rx="7"
            fill="none"
            stroke={theme.secondaryAccent}
            strokeOpacity="0.65"
            strokeWidth="0.9"
          />
        </>
      )}
      {frame === 'minimal' && (
        <line
          x1="24"
          y1={height - 14}
          x2={width - 24}
          y2={height - 14}
          stroke={theme.surfaceBorder}
          strokeWidth="1"
        />
      )}
    </g>
  );
}
