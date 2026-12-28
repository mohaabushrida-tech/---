/**
 * مساحة فريق الاتحاد · فريق لجنتي وإدارة اللجان
 * أبرز الصادرات: CommitteeHandoverModal
 */
import { CheckCircle2, ClipboardCheck, Printer, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import type { CommitteeHandoverSummary } from '../../utils/committees/committeeTools';
import { getResourceKindLabel } from '../../utils/committees/committeeTools';
import { buildHandoverChecklist } from '../../utils/management/memberOnboarding';
import { getTaskStatusLabel } from '../../utils/management/metrics';
import { triggerIsolatedPrint } from '../../utils/media/printSystem';
import { CommitteeEmblem } from '../../core/ui/CommitteeEmblem';

interface CommitteeHandoverModalProps {
  open: boolean;
  committeeId: string;
  activeTermLabel?: string;
  summary: CommitteeHandoverSummary | null;
  onClose: () => void;
}

export function CommitteeHandoverModal({
  open,
  committeeId,
  activeTermLabel = '2026 / 2027',
  summary,
  onClose,
}: CommitteeHandoverModalProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [termLabel, setTermLabel] = useState(activeTermLabel);

  useEffect(() => {
    if (open) {
      setTermLabel(activeTermLabel);
    }
  }, [open, activeTermLabel]);

  useAccessibleDialog(open && Boolean(summary), dialogRef, onClose);

  if (!open || !summary) return null;

  const checklist = buildHandoverChecklist(summary);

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
        aria-labelledby="handover-modal-title"
        className="bg-white dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#244166] rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl print:max-h-none print:max-w-none print:border-0 print:shadow-none print:rounded-none"
      >
        <div className="sticky top-0 z-10 bg-white dark:bg-[#0E1C2F] border-b border-[#E2E8F0] dark:border-[#203959] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div
            id="handover-modal-title"
            className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            ورقة تسليم واستلام — {summary.committeeName}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
              <span>الفصل:</span>
              <input
                type="text"
                value={termLabel}
                onChange={(e) => setTermLabel(e.target.value)}
                aria-label="الفصل الدراسي في ورقة التسليم"
                className="w-28 min-h-[34px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </label>
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-bold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة رسمية / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق ورقة التسليم"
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
          <div className="flex items-center justify-between gap-4 border-b-2 border-[#0F172A] dark:border-[#38BDF8] print:border-[#0F172A] dark:print:border-[#0F172A] pb-4 break-inside-avoid">
            <div className="flex items-center gap-3">
              <CommitteeEmblem
                committeeId={committeeId}
                committeeName={summary.committeeName}
                size={46}
              />
              <div>
                <h2 className="font-display text-lg font-extrabold">
                  وثيقة تسليم واستلام — {summary.committeeName}
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                  اتحاد طلبة كلية تقنية المعلومات — جامعة سبها · الفصل/العام: {termLabel} · تاريخ الإصدار: {summary.generatedAtLabel}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs break-inside-avoid">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                رئيس اللجنة
              </div>
              <div className="font-bold mt-0.5">{summary.headName}</div>
              {summary.deputyName && (
                <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] mt-0.5">
                  النائب: {summary.deputyName}
                </div>
              )}
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                الأعضاء النشطون
              </div>
              <div className="font-mono-tabular font-bold text-lg mt-0.5">{summary.activeMembersCount}</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                مهام منجزة
              </div>
              <div className="font-mono-tabular font-bold text-lg mt-0.5 text-[#047857] dark:text-[#34D399] print:text-[#047857] dark:print:text-[#047857]">
                {summary.completedTasksCount}
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                مهام مفتوحة للتسليم
              </div>
              <div className="font-mono-tabular font-bold text-lg mt-0.5 text-[#0284C7] dark:text-[#38BDF8] print:text-[#0369A1] dark:print:text-[#0369A1]">
                {summary.openTasks.length}
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs break-inside-avoid">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4 text-[#0284C7] print:text-[#0F172A] dark:print:text-[#0F172A]" aria-hidden="true" />
              <span>قائمة التحقق قبل التسليم</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {checklist.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] bg-[#F8FAFC] dark:bg-[#0B1728] print:bg-[#F8FAFC] dark:print:bg-[#F8FAFC] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span>{item.label}</span>
                    <span className="font-mono-tabular text-[#0284C7] dark:text-[#38BDF8] print:text-[#0F172A] dark:print:text-[#0F172A]">
                      {item.count}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] leading-relaxed">
                    {item.note}
                  </p>
                  <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#334155] dark:text-[#CBD5E1] print:text-[#334155] dark:print:text-[#334155] pt-0.5">
                    <CheckCircle2
                      className={`w-3 h-3 ${
                        item.ready
                          ? 'text-[#047857] print:text-[#047857]'
                          : 'text-[#B45309] print:text-[#B45309]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.ready ? 'مكتمل المراجعة' : 'يتطلب متابعة عند التسليم'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="text-sm font-bold">
              المهام المفتوحة المطلوب متابعتها ({summary.openTasks.length})
            </h3>
            {summary.openTasks.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#CBD5E1] dark:border-[#334155] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] px-4 py-3 text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                لا توجد مهام مفتوحة عالقة عند إعداد هذه الورقة.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1]">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] dark:bg-[#102238] print:bg-[#F1F5F9] dark:print:bg-[#F1F5F9] border-b border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] text-[#475569] dark:text-[#CBD5E1] print:text-[#334155] dark:print:text-[#334155]">
                      <th className="py-2 px-3 font-semibold">المهمة</th>
                      <th className="py-2 px-3 font-semibold">المسؤول</th>
                      <th className="py-2 px-3 font-semibold">الحالة</th>
                      <th className="py-2 px-3 font-semibold whitespace-nowrap">الموعد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959] print:divide-[#CBD5E1] dark:print:divide-[#CBD5E1]">
                    {summary.openTasks.map((t) => (
                      <tr key={t.id} className="break-inside-avoid">
                        <td className="py-2 px-3 font-semibold">{t.title}</td>
                        <td className="py-2 px-3 text-[#475569] dark:text-[#94A3B8] print:text-[#334155] dark:print:text-[#334155]">
                          {t.assigneeName}
                        </td>
                        <td className="py-2 px-3 text-[#475569] dark:text-[#94A3B8] print:text-[#334155] dark:print:text-[#334155]">
                          {getTaskStatusLabel(t.status)}
                        </td>
                        <td className="py-2 px-3 font-mono-tabular text-[#475569] dark:text-[#94A3B8] print:text-[#334155] dark:print:text-[#334155] whitespace-nowrap">
                          {t.dueDate}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs break-inside-avoid">
            <div className="space-y-2">
              <h3 className="text-sm font-bold">الفعاليات والمبادرات الجارية</h3>
              {summary.upcomingEvents.length === 0 && summary.activeInitiatives.length === 0 ? (
                <p className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                  لا توجد أنشطة جارية.
                </p>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959] print:divide-[#CBD5E1] dark:print:divide-[#CBD5E1] rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1]">
                  {summary.upcomingEvents.map((e) => (
                    <li key={e.id} className="px-3 py-2 flex items-center justify-between gap-2 break-inside-avoid">
                      <span className="font-semibold">فعالية: {e.title}</span>
                      <span className="font-mono-tabular text-[#475569] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] shrink-0">
                        {e.dateLabel}
                      </span>
                    </li>
                  ))}
                  {summary.activeInitiatives.map((i) => (
                    <li key={i.id} className="px-3 py-2 flex items-center justify-between gap-2 break-inside-avoid">
                      <span className="font-semibold">مبادرة: {i.title}</span>
                      <span className="font-mono-tabular text-[#475569] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] shrink-0">
                        {i.dateLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold">
                المصادر والروابط المسلَّمة ({summary.resources.length})
              </h3>
              {summary.resources.length === 0 ? (
                <p className="text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569]">
                  لا توجد روابط مسجلة في مساحة اللجنة.
                </p>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959] print:divide-[#CBD5E1] dark:print:divide-[#CBD5E1] rounded-lg border border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1]">
                  {summary.resources.map((r) => (
                    <li key={r.id} className="px-3 py-2 flex items-center justify-between gap-2 break-inside-avoid">
                      <span className="font-semibold truncate">{r.title}</span>
                      <span className="text-[#475569] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] shrink-0">
                        {getResourceKindLabel(r.kind)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-[#CBD5E1] dark:border-[#244166] print:border-[#94A3B8] dark:print:border-[#94A3B8] text-xs break-inside-avoid">
            <div className="space-y-8">
              <div className="font-bold">رئيس اللجنة المسلِّم</div>
              <div className="border-b border-dashed border-[#94A3B8] pb-1 text-[#64748B] print:text-[#475569] dark:print:text-[#475569]">
                {summary.headName}
              </div>
            </div>
            <div className="space-y-8">
              <div className="font-bold">رئيس اللجنة المستلِم</div>
              <div className="border-b border-dashed border-[#94A3B8] pb-1 text-[#64748B] print:text-[#475569] dark:print:text-[#475569]">
                الاسم والتوقيع: ..................
              </div>
            </div>
            <div className="space-y-8">
              <div className="font-bold">اعتماد رئيس اتحاد الطلبة</div>
              <div className="border-b border-dashed border-[#94A3B8] pb-1 text-[#64748B] print:text-[#475569] dark:print:text-[#475569]">
                التوقيع والختم: ..................
              </div>
            </div>
          </div>
          <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8] print:text-[#475569] dark:print:text-[#475569] border-t border-[#E2E8F0] dark:border-[#203959] print:border-[#CBD5E1] dark:print:border-[#CBD5E1] pt-3 break-inside-avoid">
            وثيقة تسليم واستلام رسمية مستخرجة من بوابة اتحاد طلبة كلية تقنية المعلومات. يُنصح بحفظ نسخة PDF موقعة في أرشيف اللجنة.
          </p>
        </div>
      </div>
    </div>
  );
}
