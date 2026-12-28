/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: CommitteeEmblem
 */
import { resolveCommitteeVisualTheme } from '../../utils/committees/committeeIdentity';

interface CommitteeEmblemProps {
  committeeId?: string;
  committeeName?: string;
  size?: number;
  className?: string;
}

/**
 * Custom hexagonal geometric SVG emblems derived from ITSU's primary hexagonal shield.
 * Supports the 6 core committees (EXEC, TECH, MEDIA, ACAD, ACT, PR) plus a clean generic shield fallback.
 */
export function CommitteeEmblem({
  committeeId,
  committeeName,
  size = 32,
  className = '',
}: CommitteeEmblemProps) {
  const theme = resolveCommitteeVisualTheme(committeeId, committeeName);
  const accent = theme.accentHex;
  const code = theme.shortCode;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Unified ITSU outer hexagonal shield */}
      <path
        d="M20 2.5L35 11.2V28.8L20 37.5L5 28.8V11.2L20 2.5Z"
        fill={accent}
        fillOpacity="0.11"
        stroke={accent}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M20 6.5L31.4 13.1V26.9L20 33.5L8.6 26.9V13.1L20 6.5Z"
        stroke={accent}
        strokeOpacity="0.32"
        strokeWidth="1"
        strokeLinejoin="round"
      />

      {code === 'EXEC' && (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12.5 23.5L15 15.5L20 20L25 15.5L27.5 23.5H12.5Z" />
          <path d="M13.5 27H26.5" />
          <circle cx="20" cy="12.5" r="1.3" fill={accent} stroke="none" />
        </g>
      )}

      {code === 'TECH' && (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15.5 16L11.5 20L15.5 24" />
          <path d="M24.5 16L28.5 20L24.5 24" />
          <path d="M21.5 14.5L18.5 25.5" />
        </g>
      )}

      {code === 'MEDIA' && (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="12" y="14.5" width="16" height="11.5" rx="2.5" />
          <circle cx="20" cy="20.25" r="3.2" />
          <path d="M16.5 14.5L18 12.2H22L23.5 14.5" />
        </g>
      )}

      {code === 'ACAD' && (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 14.5C18 13.4 15.4 13.4 13 14.5V26C15.4 24.9 18 24.9 20 26C22 24.9 24.6 24.9 27 26V14.5C24.6 13.4 22 13.4 20 14.5Z" />
          <path d="M20 14.5V26" />
        </g>
      )}

      {code === 'ACT' && (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 11.5L22.1 17L28 17.4L23.4 21.1L24.9 26.8L20 23.6L15.1 26.8L16.6 21.1L12 17.4L17.9 17L20 11.5Z" />
        </g>
      )}

      {code === 'PR' && (
        <g stroke={accent} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="20" cy="20" r="7.2" />
          <ellipse cx="20" cy="20" rx="3.4" ry="7.2" />
          <path d="M13 18H27" />
          <path d="M13 22H27" />
        </g>
      )}

      {!['EXEC', 'TECH', 'MEDIA', 'ACAD', 'ACT', 'PR'].includes(code) && (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 12.5L26.5 15.5V20.5C26.5 24 23.8 26.8 20 28C16.2 26.8 13.5 24 13.5 20.5V15.5L20 12.5Z" />
        </g>
      )}
    </svg>
  );
}
