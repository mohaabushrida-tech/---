/**
 * مساحة فريق الاتحاد · فريق لجنتي وإدارة اللجان
 * أبرز الصادرات: VolunteerRecordModal
 */
import { Award, Printer, X } from 'lucide-react';
import { useRef } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import type { VolunteerExperienceSummary } from '../../utils/committees/committeeTools';
import { getVolunteerTaskDateLabel } from '../../utils/management/memberOnboarding';
import { triggerIsolatedPrint } from '../../utils/media/printSystem';
import { ItsuLogo } from '../../core/ui/ItsuBrand';

interface VolunteerRecordModalProps {
  open: boolean;
  summary: VolunteerExperienceSummary | null;
  onClose: () => void;
}

export function VolunteerRecordModal({ open, summary, onClose }: VolunteerRecordModalProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useAccessibleDialog(open && Boolean(summary), dialogRef, onClose);

  if (!open || !summary) return null;

  const handlePrint = () => {
    const ok = triggerIsolatedPrint(sheetRef.current, 'a4-portrait');
    if (!ok) {
      window.print();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs print:p-0 print:bg-white"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="volunteer-record-title"
        className="bg-white dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#244166] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl print:max-h-none print:max-w-none print:border-0 print:shadow-none print:rounded-none"
      >
        <div className="sticky top-0 z-10 bg-white dark:bg-[#0E1C2F] border-b border-[#E2E8F0] dark:border-[#203959] px-5 py-3.5 flex items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <Award className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
            <span id="volunteer-record-title">سجل الخبرة والعمل التطوعي</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:bg-[#1E293B] dark:hover:bg-[#0369A1] text-white text-xs font-bold whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة / حفظ PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق سجل الخبرة"
              className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#162B45]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={sheetRef}
          dir="rtl"
          className="p-6 sm:p-8 space-y-6 text-right text-[#0F172A] dark:text-[#F1F5F9] bg-white dark:bg-[#0E1C2F] print:bg-white dark:print:bg-white print:text-[#0F172A] dark:print:text-[#0F172A] print:p-6"
        >
          <div className="flex items-center justify-between gap-4 border-b-2 border-[#047857] pb-4 break-inside-avoid">
            <div className="space-y-1">
              <div className="text-[11px] font-bold text-[#047857] dark:text-[#34D399] print:text-[#047857] dark:print:text-[#047857]">
                اتحاد طلبة كلية تقنية المعلومات — جامعة سبها
              </div>
              <h2 className="font-display text-xl font-extrabold">إفادة وسجل خبرة تطوعية</h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                العام/الفصل: {summary.termLabel} · تاريخ الإصدار: {summary.generatedAtLabel}
              </p>
            </div>
            <ItsuLogo variant="icon" className="w-12 h-12 shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs break-inside-avoid">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                الاسم الكامل
              </div>
              <div className="font-bold text-sm mt-0.5">{summary.memberName}</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                الصفة واللجنة
              </div>
              <div className="font-bold mt-0.5">
                {summary.roleLabel} — {summary.committeeName}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center text-xs break-inside-avoid">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] p-3">
              <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#047857] dark:text-[#34D399] print:text-[#047857] dark:print:text-[#047857]">
                {summary.completedTasks.length}
              </div>
              <div className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] mt-0.5">
                مهام منجزة ومعتمدة
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] p-3">
              <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0284C7] dark:text-[#38BDF8] print:text-[#0369A1] dark:print:text-[#0369A1]">
                {summary.coordinatedActivities.length}
              </div>
              <div className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] mt-0.5">
                أنشطة ومبادرات منسَّقة
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] p-3">
              <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] print:text-[#0F172A] dark:print:text-[#0F172A]">
                {summary.estimatedVolunteerHours}
              </div>
              <div className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] mt-0.5">
                ساعة خبرة تقديرية
              </div>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="text-sm font-bold">
              المهام المعتمدة ({summary.completedTasks.length})
            </h3>
            {summary.completedTasks.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#CBD5E1] dark:border-[#334155] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] px-4 py-3 text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                ستظهر هنا مهامك المعتمدة تلقائياً بمجرد إغلاق واعتماد أول مهمة باسمك.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1]">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] dark:bg-[#102238] print:bg-[#F1F5F9] dark:print:bg-[#F1F5F9] border-b border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] text-[#475569] dark:text-[#CBD5E1] print:text-[#334155] dark:print:text-[#334155]">
                      <th className="py-2 px-3 font-semibold">#</th>
                      <th className="py-2 px-3 font-semibold">عنوان المهمة</th>
                      <th className="py-2 px-3 font-semibold">اللجنة</th>
                      <th className="py-2 px-3 font-semibold whitespace-nowrap">تاريخ الاعتماد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959] print:divide-[#CBD5E1] dark:print:divide-[#CBD5E1]">
                    {summary.completedTasks.map((task, idx) => (
                      <tr key={task.id} className="break-inside-avoid">
                        <td className="py-2 px-3 font-mono-tabular text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3 font-semibold">{task.title}</td>
                        <td className="py-2 px-3 text-[#475569] dark:text-[#94A3B8] print:text-[#334155] dark:print:text-[#334155]">
                          {task.committeeName}
                        </td>
                        <td className="py-2 px-3 font-mono-tabular text-[#475569] dark:text-[#94A3B8] print:text-[#334155] dark:print:text-[#334155] whitespace-nowrap">
                          {getVolunteerTaskDateLabel(task)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {summary.coordinatedActivities.length > 0 && (
            <div className="space-y-2 text-xs break-inside-avoid">
              <h3 className="text-sm font-bold">
                الأنشطة والمبادرات التي شارك في قيادتها ({summary.coordinatedActivities.length})
              </h3>
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959] print:divide-[#CBD5E1] dark:print:divide-[#CBD5E1] rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1]">
                {summary.coordinatedActivities.map((act) => (
                  <li key={act.id} className="px-3.5 py-2 flex items-center justify-between gap-2 break-inside-avoid">
                    <span className="font-semibold">
                      {act.kind}: {act.title}
                    </span>
                    <span className="font-mono-tabular text-[#475569] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] shrink-0">
                      {act.dateLabel}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-8 pt-6 border-t border-[#CBD5E1] dark:border-[#244166] print:border-[#94A3B8] dark:print:border-[#94A3B8] text-xs break-inside-avoid">
            <div className="space-y-8">
              <div className="font-bold">توقيع رئيس اللجنة</div>
              <div className="border-b border-dashed border-[#94A3B8] pb-1 text-[#64748B] print:text-[#475569] dark:print:text-[#475569]">
                الاسم والتوقيع: ..................
              </div>
            </div>
            <div className="space-y-8">
              <div className="font-bold">اعتماد رئيس الاتحاد / الأمانة</div>
              <div className="border-b border-dashed border-[#94A3B8] pb-1 text-[#64748B] print:text-[#475569] dark:print:text-[#475569]">
                التوقيع والختم: ..................
              </div>
            </div>
          </div>
          <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] border-t border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] pt-3 break-inside-avoid">
            ملاحظة: تُحتسب الساعات التقديرية بمعدل 3 ساعات لكل مهمة معتمدة و6 ساعات لكل فعالية أو مبادرة منسَّقة. وثيقة مستخرجة من بوابة اتحاد طلبة كلية تقنية المعلومات.
          </p>
        </div>
      </div>
    </div>
  );
}
