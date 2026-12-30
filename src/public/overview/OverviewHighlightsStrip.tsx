/**
 * بوابة الطلبة العامة · الصفحة الرئيسية والترحيب
 * أبرز الصادرات: OverviewHighlightsStrip
 */
import { ArrowLeft, BookOpen, Calendar, Megaphone } from 'lucide-react';
import type { NavSection } from '../../types/itsu';
import type { OverviewHighlightsResult } from '../../utils/portal/overviewHighlights';

interface OverviewHighlightsStripProps {
  highlights: OverviewHighlightsResult;
  radiusClass: string;
  onNavigate: (section: NavSection) => void;
}

export function OverviewHighlightsStrip({
  highlights,
  radiusClass,
  onNavigate,
}: OverviewHighlightsStripProps) {
  if (!highlights.hasAny) {
    return null;
  }

  const cards = [
    highlights.nextEvent
      ? {
          id: 'next-event',
          label: highlights.nextEvent.status === 'ongoing' ? 'فعالية جارية الآن' : 'أقرب فعالية',
          title: highlights.nextEvent.title,
          metaParts: [
            highlights.nextEvent.dateLabel
              ? { text: highlights.nextEvent.dateLabel, ltr: true }
              : null,
            highlights.nextEvent.location
              ? { text: highlights.nextEvent.location, ltr: false }
              : null,
          ].filter((p): p is { text: string; ltr: boolean } => p !== null),
          actionLabel: 'تفاصيل الفعالية',
          target: 'events' as NavSection,
          Icon: Calendar,
          accentClass: 'text-[#0284C7] dark:text-[#38BDF8]',
        }
      : null,
    highlights.nextInitiative
      ? {
          id: 'next-initiative',
          label: 'مبادرة متاحة الآن',
          title: highlights.nextInitiative.title,
          metaParts: [
            highlights.nextInitiative.dateLabel
              ? { text: highlights.nextInitiative.dateLabel, ltr: true }
              : null,
            highlights.nextInitiative.committeeName
              ? { text: highlights.nextInitiative.committeeName, ltr: false }
              : null,
          ].filter((p): p is { text: string; ltr: boolean } => p !== null),
          actionLabel: 'التسجيل برقم القيد',
          target: 'initiatives' as NavSection,
          Icon: BookOpen,
          accentClass: 'text-[#047857] dark:text-[#34D399]',
        }
      : null,
    highlights.latestStatement
      ? {
          id: 'latest-statement',
          label:
            highlights.latestStatement.category === 'بيان رسمي'
              ? 'أحدث بيان رسمي'
              : 'أحدث إعلان',
          title: highlights.latestStatement.title,
          metaParts: [
            highlights.latestStatement.category
              ? { text: highlights.latestStatement.category, ltr: false }
              : null,
            highlights.latestStatement.createdAt
              ? { text: (highlights.latestStatement.createdAt || '').slice(0, 10), ltr: true }
              : null,
          ].filter((p): p is { text: string; ltr: boolean } => p !== null),
          actionLabel: 'قراءة الخبر',
          target: 'news' as NavSection,
          Icon: Megaphone,
          accentClass: 'text-[#0F172A] dark:text-[#E2E8F0]',
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  if (cards.length === 0) {
    return null;
  }

  const gridColsClass =
    cards.length === 3
      ? 'md:grid-cols-3'
      : cards.length === 2
        ? 'md:grid-cols-2'
        : 'md:grid-cols-1';

  return (
    <section aria-label="الأهم الآن" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="inline-flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] shrink-0"
            aria-hidden="true"
          />
          <h2 className="font-display text-sm sm:text-base font-extrabold itsu-primary-text">
            الأهم الآن
          </h2>
        </div>
        <span className="text-xs itsu-neutral-text font-mono-tabular">
          تحديث مباشر من البوابة
        </span>
      </div>

      <div
        className={`itsu-surface-card border border-t-[3px] border-t-[#0284C7] dark:border-t-[#38BDF8] ${radiusClass} overflow-hidden grid grid-cols-1 ${gridColsClass} divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[var(--itsu-border,#E2E8F0)]`}
      >
        {cards.map((item) => {
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.target)}
              className="group p-4 sm:p-5 text-right flex flex-col justify-between gap-3 hover:bg-[var(--itsu-primary-soft,#F8FAFC)] transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0284C7]"
            >
              <div className="space-y-1.5 min-w-0">
                <div className={`inline-flex items-center gap-1.5 text-xs font-bold ${item.accentClass}`}>
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </div>
                <div className="font-display text-sm sm:text-[15px] font-bold itsu-primary-text leading-snug line-clamp-2">
                  {item.title}
                </div>
                {item.metaParts.length > 0 && (
                  <p className="text-xs itsu-neutral-text truncate flex items-center gap-1.5">
                    {item.metaParts.map((part, idx) => (
                      <span key={`${part.text}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        {part.ltr ? (
                          <span dir="ltr" className="font-mono-tabular shrink-0">
                            {part.text}
                          </span>
                        ) : (
                          <span className="truncate">{part.text}</span>
                        )}
                      </span>
                    ))}
                  </p>
                )}
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs font-semibold itsu-accent-text">
                <span>{item.actionLabel}</span>
                <ArrowLeft
                  className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
