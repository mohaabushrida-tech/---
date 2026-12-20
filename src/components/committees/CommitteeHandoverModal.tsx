import { Printer, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { CommitteeHandoverSummary } from '../../utils/committeeTools';
import { getResourceKindLabel } from '../../utils/committeeTools';
import { triggerIsolatedPrint } from '../../utils/printSystem';
import { CommitteeEmblem } from '../CommitteeEmblem';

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
  const [termLabel, setTermLabel] = useState(activeTermLabel);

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
      aria-label="ورقة تسليم واستلام اللجنة"
    >
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#244166] rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white dark:bg-[#0E1C2F] border-b border-[#E2E8F0] dark:border-[#203959] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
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
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-bold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة رسمية / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق ورقة التسليم"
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
          <div className="flex items-center justify-between gap-4 border-b-2 border-[#0F172A] dark:border-[#38BDF8] pb-4">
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
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  اتحاد طلبة كلية تقنية المعلومات — جامعة سبها · الفصل/العام: {termLabel} · تاريخ الإصدار: {summary.generatedAtLabel}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8]">رئيس اللجنة</div>
              <div className="font-bold mt-0.5">{summary.headName}</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8]">الأعضاء النشطون</div>
              <div className="font-mono-tabular font-bold mt-0.5">{summary.activeMembersCount}</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8]">مهام منجزة</div>
              <div className="font-mono-tabular font-bold mt-0.5 text-[#047857] dark:text-[#34D399]">
                {summary.completedTasksCount}
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3">
              <div className="text-[#64748B] dark:text-[#94A3B8]">مهام مفتوحة للتسليم</div>
              <div className="font-mono-tabular font-bold mt-0.5 text-[#0284C7] dark:text-[#38BDF8]">
                {summary.openTasks.length}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold">
              المهام المفتوحة المطلوب متابعتها ({summary.openTasks.length})
            </h3>
            {summary.openTasks.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                لا توجد مهام مفتوحة عالقة عند إعداد هذه الورقة.
              </p>
            ) : (
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959] border border-[#E2E8F0] dark:border-[#203959] rounded-lg text-xs">
                {summary.openTasks.map((t) => (
                  <li key={t.id} className="px-3.5 py-2 flex items-center justify-between gap-2">
                    <span className="font-semibold">{t.title}</span>
                    <span className="text-[#64748B] dark:text-[#94A3B8] font-mono-tabular shrink-0">
                      {t.assigneeName} · {t.dueDate}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <h3 className="text-sm font-bold">الفعاليات والمبادرات الجارية</h3>
              {summary.upcomingEvents.length === 0 && summary.activeInitiatives.length === 0 ? (
                <p className="text-[#64748B] dark:text-[#94A3B8]">لا توجد أنشطة جارية.</p>
              ) : (
                <ul className="space-y-1.5 list-disc pr-4">
                  {summary.upcomingEvents.map((e) => (
                    <li key={e.id}>
                      فعالية: {e.title} ({e.dateLabel})
                    </li>
                  ))}
                  {summary.activeInitiatives.map((i) => (
                    <li key={i.id}>
                      مبادرة: {i.title} ({i.dateLabel})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold">
                المصادر والروابط المسلمة ({summary.resources.length})
              </h3>
              {summary.resources.length === 0 ? (
                <p className="text-[#64748B] dark:text-[#94A3B8]">
                  لا توجد روابط مسجلة في مساحة اللجنة.
                </p>
              ) : (
                <ul className="space-y-1.5 list-disc pr-4">
                  {summary.resources.map((r) => (
                    <li key={r.id}>
                      {r.title} ({getResourceKindLabel(r.kind)})
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-[#CBD5E1] dark:border-[#244166] text-xs">
            <div className="space-y-7">
              <div className="font-bold">رئيس اللجنة المسلِّم</div>
              <div className="border-b border-dashed border-[#94A3B8] pb-1 text-[#64748B]">
                {summary.headName}
              </div>
            </div>
            <div className="space-y-7">
              <div className="font-bold">رئيس اللجنة المستلِم</div>
              <div className="border-b border-dashed border-[#94A3B8] pb-1 text-[#64748B]">
                الاسم والتوقيع: ..................
              </div>
            </div>
            <div className="space-y-7">
              <div className="font-bold">اعتماد رئيس اتحاد الطلبة</div>
              <div className="border-b border-dashed border-[#94A3B8] pb-1 text-[#64748B]">
                التوقيع والختم: ..................
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
