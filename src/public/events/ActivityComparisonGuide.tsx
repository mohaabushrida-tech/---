/**
 * بوابة الطلبة العامة · الفعاليات المفتوحة
 * أبرز الصادرات: ActivityComparisonGuide
 */
import { BookOpen, Calendar, ChevronDown, HelpCircle } from 'lucide-react';
import { useState } from 'react';
import { ACTIVITY_DIFFERENCE_GUIDE } from '../../utils/activities/activityGovernance';

interface ActivityComparisonGuideProps {
  currentKind: 'event' | 'initiative';
}

export function ActivityComparisonGuide({ currentKind }: ActivityComparisonGuideProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-[#C8DFEF] dark:border-[#203959] bg-white/85 dark:bg-[#0E1C2F]/90 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-right hover:bg-[#F8FAFC] dark:hover:bg-[#132944] transition-colors"
      >
        <div className="flex items-center gap-2.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          <HelpCircle className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
          <span>ما الفرق بين الفعالية والمبادرة؟ ومتى نستخدم كل قسم؟</span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[#475569] dark:text-[#94A3B8] transition-transform shrink-0 ${
            expanded ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {expanded && (
        <div className="p-4 pt-2 border-t border-[#E2E8F0] dark:border-[#203959] grid grid-cols-1 md:grid-cols-2 gap-4">
          {ACTIVITY_DIFFERENCE_GUIDE.map((item) => {
            const isCurrent = item.kind === currentKind;
            const Icon = item.kind === 'event' ? Calendar : BookOpen;
            return (
              <div
                key={item.kind}
                className={`rounded-lg border p-4 space-y-2.5 ${
                  isCurrent
                    ? 'border-[#0284C7] dark:border-[#38BDF8] bg-[#F0F9FF]/70 dark:bg-[#0C263B]/60'
                    : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.kind === 'event'
                          ? 'text-[#0284C7] dark:text-[#38BDF8]'
                          : 'text-[#047857] dark:text-[#34D399]'
                      }`}
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {item.title}
                    </h3>
                  </div>
                  {isCurrent && (
                    <span className="px-2 py-0.5 rounded bg-[#0284C7] text-white text-[10px] font-bold">
                      القسم الحالي
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  {item.subtitle}
                </p>
                <ul className="space-y-1 text-[11px] text-[#475569] dark:text-[#94A3B8] list-disc pr-4">
                  {item.whenToUse.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#244166] space-y-1">
                  {item.features.map((feat) => (
                    <div key={feat} className="text-[11px] font-medium text-[#047857] dark:text-[#6EE7B7]">
                      ✓ {feat}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
