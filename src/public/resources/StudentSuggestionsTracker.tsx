/**
 * بوابة الطلبة العامة · مكتبة المصادر والمقررات
 * أبرز الصادرات: StudentSuggestionsTracker
 */
import { BadgeCheck, ChevronDown, ChevronUp, Clock, ExternalLink, MessageSquareWarning } from 'lucide-react';
import { useState } from 'react';
import type { CommitteeResourceItem } from '../../types/itsu';
import {
  formatResourceDateAr,
  getSemesterLabel,
  getStudentSuggestionStatusMeta,
} from '../../utils/committees/committeeTools';

interface StudentSuggestionsTrackerProps {
  suggestions: CommitteeResourceItem[];
}

export function StudentSuggestionsTracker({ suggestions }: StudentSuggestionsTrackerProps) {
  const [expanded, setExpanded] = useState(
    suggestions.some((s) => s.status === 'planning' || s.status === 'revision')
  );

  if (suggestions.length === 0) return null;

  const pendingCount = suggestions.filter((s) => s.status === 'planning').length;
  const revisionCount = suggestions.filter((s) => s.status === 'revision').length;

  return (
    <section
      aria-label="متابعة مقترحاتي في بنك المقررات"
      className="rounded-xl border border-[#BFDBFE] dark:border-[#1E3A5F] bg-[#EFF6FF]/70 dark:bg-[#0D1E34] overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-right hover:bg-[#DBEAFE]/50 dark:hover:bg-[#132945] transition-colors"
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          <span className="font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
            متابعة مقترحاتي ({suggestions.length})
          </span>
          {pendingCount > 0 && (
            <>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span className="font-semibold text-[#B45309] dark:text-[#FCD34D]">
                {pendingCount} قيد المراجعة
              </span>
            </>
          )}
          {revisionCount > 0 && (
            <>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span className="font-semibold text-[#BE123C] dark:text-[#FDA4AF]">
                {revisionCount} يحتاج تعديل
              </span>
            </>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-[#1E3A8A] dark:text-[#93C5FD] shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#1E3A8A] dark:text-[#93C5FD] shrink-0" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <ul className="divide-y divide-[#BFDBFE]/70 dark:divide-[#1E3A5F] border-t border-[#BFDBFE] dark:border-[#1E3A5F] bg-white dark:bg-[#0E1C2F]">
          {suggestions.map((item) => {
            const meta = getStudentSuggestionStatusMeta(item.status);
            const dateLabel = formatResourceDateAr(item.reviewedAt || item.updatedAt);
            const toneClass =
              meta.tone === 'emerald'
                ? 'text-[#047857] dark:text-[#34D399]'
                : meta.tone === 'rose'
                  ? 'text-[#BE123C] dark:text-[#FDA4AF]'
                  : meta.tone === 'amber'
                    ? 'text-[#B45309] dark:text-[#FCD34D]'
                    : 'text-[#475569] dark:text-[#CBD5E1]';

            return (
              <li
                key={item.id}
                className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {item.title}
                    {item.courseCode &&
                      !item.title
                        .toUpperCase()
                        .includes(item.courseCode.trim().toUpperCase()) && (
                        <span className="mr-2 font-mono-tabular text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                          ({item.courseCode})
                        </span>
                      )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    <span className={`inline-flex items-center gap-1 font-bold ${toneClass}`}>
                      {meta.tone === 'emerald' ? (
                        <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : meta.tone === 'rose' ? (
                        <MessageSquareWarning className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{meta.label}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.categoryTag}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getSemesterLabel(item.semester)}</span>
                    {dateLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">آخر تحديث: {dateLabel}</span>
                      </>
                    )}
                  </div>
                  {item.reviewNote ? (
                    <p className="text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                      ملاحظة المشرف العلمي: {item.reviewNote}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {meta.description}
                    </p>
                  )}
                </div>

                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] shrink-0 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F8FAFC] dark:hover:bg-[#16273D]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>فتح الرابط</span>
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
