/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: CommitteeMarker
 */
import { resolveCommitteeVisualTheme } from '../../utils/committees/committeeIdentity';
import { CommitteeEmblem } from './CommitteeEmblem';

interface CommitteeMarkerProps {
  committeeId?: string;
  committeeName: string;
  compact?: boolean;
}

export function CommitteeMarker({
  committeeId,
  committeeName,
  compact = false,
}: CommitteeMarkerProps) {
  const theme = resolveCommitteeVisualTheme(committeeId, committeeName);

  return (
    <span className="inline-flex items-center gap-1.5 min-w-0">
      <CommitteeEmblem
        committeeId={committeeId}
        committeeName={committeeName}
        size={compact ? 22 : 26}
      />
      <span className={`font-semibold truncate ${theme.textClass}`}>{committeeName}</span>
    </span>
  );
}
