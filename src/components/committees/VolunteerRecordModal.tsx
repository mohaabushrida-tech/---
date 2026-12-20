import { Award, Printer, X } from 'lucide-react';
import { useRef } from 'react';
import type { VolunteerExperienceSummary } from '../../utils/committeeTools';
import { triggerIsolatedPrint } from '../../utils/printSystem';
import { ItsuLogo } from '../ItsuBrand';

interface VolunteerRecordModalProps {
  open: boolean;
  summary: VolunteerExperienceSummary | null;
  onClose: () => void;
}

export function VolunteerRecordModal({ open, summary, onClose }: VolunteerRecordModalProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);

  if (!open || !summary) return null;

  const handlePrint = () => {
    const ok = triggerIsolatedPrint(sheetRef.current, 'a4-portrait');
    if (!ok) {
      window.print();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="سجل الخبرة والعمل التطوعي"
    >
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#244166] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white dark:bg-[#0E1C2F] border-b border-[#E2E8F0] dark:border-[#203959] px-5 py-3.5 flex items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <Award className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
            <span>سجل الخبرة والعمل التطوعي</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-bold"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة / حفظ PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق سجل الخبرة"
              className="p-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={sheetRef}
          dir="rtl"
          className="p-6 sm:p-8 space-y-6 text-right text-[#0F172A] dark:text-[#F1F5F9] bg-white dark:bg-[#0E1C2F]"
        >
          <div className="flex items-center justify-between gap-4 border-b-2 border-[#047857] pb-4">
            <div className="space-y-1">
              <div className="text-[11px] font-bold text-[#047857] dark:text-[#34D399]">
                اتحاد طلبة كلية تقنية المعلومات — جامعة سبها
              </div>
              <h2 className="font-display text-xl font-extrabold">إفادة وسجل خبرة تطوعية</h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                العام/الفصل: {summary.termLabel} · تاريخ الإصدار: {summary.generatedAtLabel}
              </p>
            </div>
            <ItsuLogo variant="icon" className="w-12 h-12 shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8]">الاسم الكامل</div>
              <div className="font-bold text-sm mt-0.5">{summary.memberName}</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8]">الصفة واللجنة</div>
              <div className="font-bold mt-0.5">
                {summary.roleLabel} — {summary.committeeName}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center text-xs">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3">
              <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#047857] dark:text-[#34D399]">
                {summary.completedTasks.length}
              </div>
              <div className="text-[#64748B] dark:text-[#94A3B8] mt-0.5">مهام منجزة ومعتمدة</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3">
              <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0284C7] dark:text-[#38BDF8]">
                {summary.coordinatedActivities.length}
              </div>
              <div className="text-[#64748B] dark:text-[#94A3B8] mt-0.5">أنشطة ومبادرات منسَّقة</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3">
              <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                {summary.estimatedVolunteerHours}
              </div>
              <div className="text-[#64748B] dark:text-[#94A3B8] mt-0.5">ساعة خبرة تقديرية</div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="text-sm font-bold">المهام المعتمدة ({summary.completedTasks.length})</h3>
            {summary.completedTasks.length === 0 ? (
              <p className="text-[#64748B] dark:text-[#94A3B8]">
                ستظهر هنا مهامك المعتمدة تلقائياً بمجرد إغلاق واعتماد أول مهمة باسمك.
              </p>
            ) : (
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959] border border-[#E2E8F0] dark:border-[#203959] rounded-lg">
                {summary.completedTasks.slice(0, 15).map((task) => (
                  <li key={task.id} className="px-3.5 py-2 flex items-center justify-between gap-2">
                    <span className="font-semibold">{task.title}</span>
                    <span className="text-[#64748B] dark:text-[#94A3B8] font-mono-tabular shrink-0">
                      {task.committeeName}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {summary.coordinatedActivities.length > 0 && (
            <div className="space-y-2 text-xs">
              <h3 className="text-sm font-bold">
                الأنشطة والمبادرات التي شارك في قيادتها ({summary.coordinatedActivities.length})
              </h3>
              <ul className="list-disc pr-4 space-y-1">
                {summary.coordinatedActivities.map((act) => (
                  <li key={act.id}>
                    {act.kind}: {act.title} ({act.dateLabel})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-8 pt-6 border-t border-[#CBD5E1] dark:border-[#244166] text-xs">
            <div className="space-y-7">
              <div className="font-bold">توقيع رئيس اللجنة</div>
              <div className="border-b border-dashed border-[#94A3B8] pb-1 text-[#64748B]">
                ...........................
              </div>
            </div>
            <div className="space-y-7">
              <div className="font-bold">اعتماد رئيس الاتحاد / الأمانة</div>
              <div className="border-b border-dashed border-[#94A3B8] pb-1 text-[#64748B]">
                التوقيع والختم: ...........
              </div>
            </div>
          </div>
          <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
            ملاحظة: تُحتسب الساعات التقديرية بمعدل 3 ساعات لكل مهمة معتمدة و6 ساعات لكل فعالية أو مبادرة منسَّقة.
          </p>
        </div>
      </div>
    </div>
  );
}
