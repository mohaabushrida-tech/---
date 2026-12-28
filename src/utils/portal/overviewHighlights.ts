/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: OverviewHighlightsResult، sortUpcomingEventsByNearestDate، pickNextOpenInitiative، pickLatestOfficialStatement، buildOverviewHighlights
 */
import type { AcademicEvent, Initiative, NewsPost } from '../../types/itsu';
import { parseFlexibleActivityDate, toDateKey } from '../activities/portalCalendar';

export interface OverviewHighlightsResult {
  nextEvent: AcademicEvent | null;
  nextInitiative: Initiative | null;
  latestStatement: NewsPost | null;
  hasAny: boolean;
}

/**
 * Sorts upcoming/ongoing events chronologically:
 * - Events with a parseable date today or in the future come first (nearest date first).
 * - Ongoing or unparseable-date events follow.
 * - Past parseable-date events still marked non-completed come after future ones.
 * - Tie-breaks by newest createdAt.
 */
export function sortUpcomingEventsByNearestDate(
  events: AcademicEvent[],
  now: Date = new Date()
): AcademicEvent[] {
  const todayKey = toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  return events
    .filter((ev) => ev.status !== 'completed')
    .slice()
    .sort((a, b) => {
      const aOngoing = a.status === 'ongoing' ? 0 : 1;
      const bOngoing = b.status === 'ongoing' ? 0 : 1;
      if (aOngoing !== bOngoing) return aOngoing - bOngoing;

      const aKey = parseFlexibleActivityDate(a.dateLabel);
      const bKey = parseFlexibleActivityDate(b.dateLabel);
      const aFuture = aKey !== null && aKey >= todayKey;
      const bFuture = bKey !== null && bKey >= todayKey;

      if (aFuture && bFuture) {
        if (aKey !== bKey) return aKey.localeCompare(bKey);
      } else if (aFuture !== bFuture) {
        return aFuture ? -1 : 1;
      } else if (aKey !== null && bKey !== null && aKey !== bKey) {
        // Both past parseable dates: most recent first
        return bKey.localeCompare(aKey);
      } else if (aKey !== null || bKey !== null) {
        // Prefer parseable date over free-text label
        return aKey !== null ? -1 : 1;
      }

      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
}

/**
 * Picks the single most relevant open initiative (nearest upcoming date first, then newest).
 */
export function pickNextOpenInitiative(
  initiatives: Initiative[],
  now: Date = new Date()
): Initiative | null {
  const todayKey = toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  const open = initiatives.filter((item) => item.status === 'open');
  if (open.length === 0) return null;

  return (
    open.slice().sort((a, b) => {
      const aKey = parseFlexibleActivityDate(a.dateLabel);
      const bKey = parseFlexibleActivityDate(b.dateLabel);
      const aFuture = aKey !== null && aKey >= todayKey;
      const bFuture = bKey !== null && bKey >= todayKey;

      if (aFuture && bFuture) {
        if (aKey !== bKey) return aKey.localeCompare(bKey);
      } else if (aFuture !== bFuture) {
        return aFuture ? -1 : 1;
      } else if (aKey !== null || bKey !== null) {
        return aKey !== null ? -1 : 1;
      }

      return (b.createdAt || '').localeCompare(a.createdAt || '');
    })[0] ?? null
  );
}

/**
 * Picks the latest official statement (category 'بيان رسمي' or pinned),
 * falling back to the most recent news post. Returns null when no real posts exist.
 */
export function pickLatestOfficialStatement(newsPosts: NewsPost[]): NewsPost | null {
  if (newsPosts.length === 0) return null;

  const sortedByRecency = (items: NewsPost[]) =>
    items
      .slice()
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const pinnedOfficial = sortedByRecency(
    newsPosts.filter((p) => p.category === 'بيان رسمي' && p.isPinned)
  );
  if (pinnedOfficial[0]) return pinnedOfficial[0];

  const official = sortedByRecency(newsPosts.filter((p) => p.category === 'بيان رسمي'));
  if (official[0]) return official[0];

  const pinned = sortedByRecency(newsPosts.filter((p) => p.isPinned));
  if (pinned[0]) return pinned[0];

  return sortedByRecency(newsPosts)[0] ?? null;
}

/**
 * Builds the calm "الأهم الآن" trio strictly from real database records — never fabricates placeholders.
 */
export function buildOverviewHighlights(params: {
  events: AcademicEvent[];
  initiatives: Initiative[];
  newsPosts: NewsPost[];
  now?: Date;
}): OverviewHighlightsResult {
  const now = params.now ?? new Date();
  const nextEvent = sortUpcomingEventsByNearestDate(params.events, now)[0] ?? null;
  const nextInitiative = pickNextOpenInitiative(params.initiatives, now);
  const latestStatement = pickLatestOfficialStatement(params.newsPosts);

  return {
    nextEvent,
    nextInitiative,
    latestStatement,
    hasAny: Boolean(nextEvent || nextInitiative || latestStatement),
  };
}
