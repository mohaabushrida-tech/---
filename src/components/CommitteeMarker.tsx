import {
  BookOpen,
  CalendarDays,
  Camera,
  Code2,
  Globe,
  Shield,
} from 'lucide-react';
import {
  resolveCommitteeVisualTheme,
  type CommitteeIconKey,
} from '../utils/committeeIdentity';

const ICON_MAP: Record<CommitteeIconKey, typeof Shield> = {
  shield: Shield,
  code: Code2,
  camera: Camera,
  book: BookOpen,
  calendar: CalendarDays,
  globe: Globe,
};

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
  const Icon = ICON_MAP[theme.iconKey];

  return (
    <span className="inline-flex items-center gap-1.5 min-w-0">
      <span
        className={`inline-flex items-center justify-center rounded-md border shrink-0 ${theme.softBgClass} ${theme.borderClass} ${theme.textClass} ${
          compact ? 'w-5 h-5' : 'w-6 h-6'
        }`}
        aria-hidden="true"
      >
        <Icon className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      </span>
      <span className={`font-semibold truncate ${theme.textClass}`}>{committeeName}</span>
    </span>
  );
}
