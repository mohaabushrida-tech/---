/**
 * بوابة الطلبة العامة · حصاد الفصل الدراسي
 * أبرز الصادرات: SemesterComparisonCard
 */
import { BarChart3, TrendingDown, TrendingUp } from 'lucide-react';
import type {
  CommitteeContributionRow,
  SemesterComparisonRow,
  SemesterDelta,
} from '../../utils/activities/semesterHarvest';

interface SemesterComparisonCardProps {
  semesterRows: SemesterComparisonRow[];
  delta: SemesterDelta | null;
  committeeRows: CommitteeContributionRow[];
}

export function SemesterComparisonCard({
  semesterRows,
  delta,
  committeeRows,
}: SemesterComparisonCardProps) {
  const maxTotal = Math.max(1, ...semesterRows.map((r) => r.total));

  return (
    <section
      aria-label="مقارنة الفصول الدراسية وتوزيع المنجزات"
      className="space-y-5 break-inside-avoid"
    >
      {/* Semester Comparison Block */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white/90 dark:bg-[#0B1726]/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3
              className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0"
              aria-hidden="true"
            />
            <h3 className="font-display text-sm sm:text-base font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              مقارنة الأداء بين الفصول الدراسية
            </h3>
          </div>

          {delta ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              {delta.totalDelta > 0 ? (
                <span className="inline-flex items-center gap-1 font-bold text-[#047857] dark:text-[#34D399] font-mono-tabular">
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    +{delta.totalDelta}
                    {delta.percentChange !== null ? ` (+${delta.percentChange}%)` : ''}
                  </span>
                </span>
              ) : delta.totalDelta < 0 ? (
                <span className="inline-flex items-center gap-1 font-bold text-[#B45309] dark:text-[#FCD34D] font-mono-tabular">
                  <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {delta.totalDelta}
                    {delta.percentChange !== null ? ` (${delta.percentChange}%)` : ''}
                  </span>
                </span>
              ) : (
                <span className="font-bold text-[#475569] dark:text-[#CBD5E1] font-mono-tabular">
                  ثبات (0)
                </span>
              )}
              <span className="text-[#64748B] dark:text-[#94A3B8]">
                مقارنة {delta.currentLabel} بـ {delta.previousLabel}
              </span>
            </div>
          ) : (
            semesterRows.length === 1 && (
              <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                تظهر المقارنة الزمنية تلقائياً عند توثيق أكثر من فصل دراسي
              </span>
            )
          )}
        </div>

        {semesterRows.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            لا توجد سجلات موثّقة في العرض الحالي لبناء المقارنة الفصلية.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Clean Proportional Bars */}
            <div className="space-y-2.5">
              {semesterRows.slice(0, 6).map((row) => {
                const widthPct = Math.max(4, Math.round((row.total / maxTotal) * 100));
                return (
                  <div key={row.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {row.label}
                      </span>
                      <span className="font-mono-tabular text-[#475569] dark:text-[#CBD5E1]">
                        {row.total} منجز
                      </span>
                    </div>
                    <div
                      className="h-2.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden"
                      role="progressbar"
                      aria-label={`إجمالي منجزات ${row.label}: ${row.total}`}
                      aria-valuenow={row.total}
                      aria-valuemin={0}
                      aria-valuemax={maxTotal}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-[#0284C7] to-[#0F766E] dark:from-[#38BDF8] dark:to-[#2DD4BF] transition-all duration-300 print:bg-[#0F172A]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Structured Tabular Matrix (Print-Safe) */}
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead className="border-y border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0E1C2F] text-[#334155] dark:text-[#CBD5E1]">
                  <tr>
                    <th className="py-2 px-2.5 font-bold whitespace-nowrap">الفصل</th>
                    <th className="py-2 px-2 font-bold text-center whitespace-nowrap">فعاليات</th>
                    <th className="py-2 px-2 font-bold text-center whitespace-nowrap">مبادرات</th>
                    <th className="py-2 px-2 font-bold text-center whitespace-nowrap">مصادر</th>
                    <th className="py-2 px-2 font-bold text-center whitespace-nowrap">تقارير</th>
                    <th className="py-2 px-2 font-bold text-center whitespace-nowrap">تغطيات</th>
                    <th className="py-2 px-2.5 font-bold text-center whitespace-nowrap">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                  {semesterRows.map((row) => (
                    <tr key={row.key} className="break-inside-avoid">
                      <td className="py-2 px-2.5 font-bold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap">
                        {row.label}
                      </td>
                      <td className="py-2 px-2 text-center font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                        {row.events}
                      </td>
                      <td className="py-2 px-2 text-center font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                        {row.initiatives}
                      </td>
                      <td className="py-2 px-2 text-center font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                        {row.resources}
                      </td>
                      <td className="py-2 px-2 text-center font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                        {row.reports}
                      </td>
                      <td className="py-2 px-2 text-center font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                        {row.media}
                      </td>
                      <td className="py-2 px-2.5 text-center font-mono-tabular font-extrabold text-[#0369A1] dark:text-[#38BDF8]">
                        {row.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Committee Contribution Breakdown Table */}
      {committeeRows.length > 0 && (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white/90 dark:bg-[#0B1726]/80 p-4 sm:p-5 space-y-3 break-inside-avoid">
          <h3 className="font-display text-sm sm:text-base font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            توزيع المنجزات حسب اللجان
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead className="border-y border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0E1C2F] text-[#334155] dark:text-[#CBD5E1]">
                <tr>
                  <th className="py-2 px-2.5 font-bold whitespace-nowrap">اللجنة</th>
                  <th className="py-2 px-2 font-bold text-center whitespace-nowrap">فعاليات</th>
                  <th className="py-2 px-2 font-bold text-center whitespace-nowrap">مبادرات</th>
                  <th className="py-2 px-2 font-bold text-center whitespace-nowrap">مصادر</th>
                  <th className="py-2 px-2 font-bold text-center whitespace-nowrap">تقارير</th>
                  <th className="py-2 px-2 font-bold text-center whitespace-nowrap">تغطيات</th>
                  <th className="py-2 px-2.5 font-bold text-center whitespace-nowrap">الإجمالي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {committeeRows.map((c) => (
                  <tr key={c.committeeId} className="break-inside-avoid">
                    <td className="py-2 px-2.5 font-bold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap">
                      {c.committeeName}
                    </td>
                    <td className="py-2 px-2 text-center font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                      {c.events}
                    </td>
                    <td className="py-2 px-2 text-center font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                      {c.initiatives}
                    </td>
                    <td className="py-2 px-2 text-center font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                      {c.resources}
                    </td>
                    <td className="py-2 px-2 text-center font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                      {c.reports}
                    </td>
                    <td className="py-2 px-2 text-center font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                      {c.media}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono-tabular font-extrabold text-[#047857] dark:text-[#34D399]">
                      {c.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
