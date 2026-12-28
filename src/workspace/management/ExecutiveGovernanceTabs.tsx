/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: BudgetLedgerPanel، AuditLogsPanel، PrintableExecutiveReportButton
 */
import {
  ClipboardList,
  Droplets,
  ExternalLink,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { createBudgetEntry, deleteBudgetEntry } from '../../core/services/itsuService';
import { uploadStrictImageToStorage } from '../../core/services/storageService';
import type {
  AcademicEvent,
  AuditLogEntry,
  BudgetEntry,
  Committee,
  Initiative,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import {
  calculateBudgetLedger,
  validateBudgetEntryInput,
} from '../../utils/management/budget';
import type { MonthlyPerformanceReport } from '../../utils/management/metrics';
import { paginateTableRows } from '../../utils/media/documentPagination';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { PRINT_FORMAT_SPECS, triggerIsolatedPrint } from '../../utils/media/printSystem';
import { hasMinRole } from '../../utils/rbac/rbac';
import { budgetEntrySchema, getFirstZodErrorMessage } from '../../utils/core/schemas';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { DocumentPagesStack, FixedDocumentSheet } from '../templates-print/FixedDocumentSheet';
import { ItsuLogo } from '../../core/ui/ItsuBrand';
import { DocumentDimensionFrame, type PaperPresetState } from '../templates-print/TemplatePrintToolbar';

interface BudgetLedgerPanelProps {
  budgetEntries: BudgetEntry[];
  committees: Committee[];
  events?: AcademicEvent[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  onFeedback: (msg: string) => void;
}

export function BudgetLedgerPanel({
  budgetEntries,
  committees,
  events = [],
  userUid,
  userName,
  userRole,
  onFeedback,
}: BudgetLedgerPanelProps) {
  const confirm = useConfirm();
  const activeCommittees = useMemo(
    () => committees.filter((c) => c.isActive !== false).slice().sort((a, b) => a.order - b.order),
    [committees]
  );

  const [entryType, setEntryType] = useState<'allocation' | 'expense'>('expense');
  const [committeeId, setCommitteeId] = useState(activeCommittees[0]?.id ?? 'technical');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dateLabel, setDateLabel] = useState(() => new Date().toISOString().slice(0, 10));
  const [refNumber, setRefNumber] = useState('');
  const [linkedEventId, setLinkedEventId] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [filterCommittee, setFilterCommittee] = useState('all');
  const [filterType, setFilterType] = useState<'all' | 'allocation' | 'expense'>('all');

  const canManageBudget = hasMinRole(userRole, 'executive');
  const canDeleteBudget = userRole === 'super_admin';
  const ledger = useMemo(
    () => calculateBudgetLedger(budgetEntries, committees),
    [budgetEntries, committees]
  );

  const chartData = useMemo(
    () =>
      ledger.committeeSummaries.map((c) => ({
        name:
          c.committeeName.length > 20
            ? `${c.committeeName.replace(/^لجنة\s+/u, '').slice(0, 18)}…`
            : c.committeeName.replace(/^لجنة\s+/u, ''),
        allocated: c.allocated,
        spent: c.spent,
      })),
    [ledger.committeeSummaries]
  );

  const filteredEntries = useMemo(
    () =>
      budgetEntries.filter((entry) => {
        const matchComm = filterCommittee === 'all' || entry.committeeId === filterCommittee;
        const matchType = filterType === 'all' || entry.type === filterType;
        return matchComm && matchType;
      }),
    [budgetEntries, filterCommittee, filterType]
  );

  const handleReceiptFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canManageBudget) return;
    setFormError(null);
    setUploadingReceipt(true);
    try {
      const { url } = await uploadStrictImageToStorage(file, 'budget_receipts', {
        maxWidth: 1200,
        maxLength: 350000,
      });
      setReceiptUrl(url);
      onFeedback('تم رفع صورة الإيصال سحابياً وربطها بنموذج القيد.');
    } catch (uploadErr) {
      setFormError(formatFirestoreUiError(uploadErr, 'تعذر رفع صورة الإيصال إلى التخزين السحابي.'));
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!userUid || !canManageBudget) return;

    const numericAmount = Number(amount);
    const err = validateBudgetEntryInput({
      type: entryType,
      committeeId,
      title,
      amount: numericAmount,
      dateLabel,
      refNumber,
      receiptUrl,
    });
    if (err) {
      setFormError(err);
      return;
    }

    const zodResult = budgetEntrySchema.safeParse({
      type: entryType,
      committeeId,
      title,
      amount: numericAmount,
      dateLabel,
      refNumber: refNumber.trim() || undefined,
      linkedEventId: linkedEventId.trim() || undefined,
      receiptUrl: receiptUrl.trim() || undefined,
    });
    if (!zodResult.success) {
      setFormError(getFirstZodErrorMessage(zodResult.error));
      return;
    }

    const comm = activeCommittees.find((c) => c.id === committeeId) ?? committees[0];
    const linkedEvt = linkedEventId ? events.find((ev) => ev.id === linkedEventId) : undefined;
    const confirmed = await confirm({
      title: entryType === 'allocation' ? 'تأكيد اعتماد مخصص مالي' : 'تأكيد تسجيل مصروف',
      message: `هل تريد تسجيل ${
        entryType === 'allocation' ? 'مخصص مالي' : 'مصروف'
      } بقيمة ${numericAmount.toFixed(2)} د.ل لصالح «${comm?.name ?? committeeId}»${
        linkedEvt ? ` (مرتبط بفعالية: ${linkedEvt.title})` : ''
      }؟`,
      confirmLabel: 'اعتماد القيد المالي',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await createBudgetEntry({
        type: entryType,
        committeeId,
        committeeName: comm?.name ?? committeeId,
        title: title.trim(),
        amount: numericAmount,
        dateLabel: dateLabel.trim(),
        refNumber: refNumber.trim() || undefined,
        linkedEventId: linkedEvt?.id,
        linkedEventTitle: linkedEvt?.title,
        receiptUrl: receiptUrl.trim() || undefined,
        approvedByName: userName ?? undefined,
        authorUid: userUid,
        authorName: userName ?? undefined,
      });
      setTitle('');
      setAmount('');
      setRefNumber('');
      setLinkedEventId('');
      setReceiptUrl('');
      onFeedback('تم تسجيل القيد المالي وتحديث ميزانية اللجان بنجاح.');
    } catch (saveErr) {
      setFormError(formatFirestoreUiError(saveErr, 'تعذر تسجيل القيد المالي.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (entry: BudgetEntry) => {
    if (!userUid || !canManageBudget) return;
    const confirmed = await confirm({
      title: 'تأكيد حذف القيد المالي',
      message: `هل تريد حذف قيد «${entry.title}» (${entry.amount.toFixed(2)} د.ل) من سجل الميزانية؟`,
      confirmLabel: 'حذف القيد',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteBudgetEntry(entry.id, entry.title, userUid);
      onFeedback(`تم حذف القيد المالي «${entry.title}».`);
    } catch (delErr) {
      setFormError(formatFirestoreUiError(delErr, 'تعذر حذف القيد المالي.'));
    }
  };

  return (
    <div className="space-y-8">
      {/* Budget KPI Ledger */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#E2E8F0] dark:divide-[#203959]">
        <article className="p-6 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
            <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>إجمالي المخصصات المعتمدة</span>
          </div>
          <div className="font-mono-tabular text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {ledger.totalAllocated.toFixed(2)} <span className="text-sm font-semibold text-[#475569] dark:text-[#94A3B8]">د.ل</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">المبالغ المرصودة لمختلف لجان وأنشطة الاتحاد</p>
        </article>

        <article className="p-6 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
            <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>إجمالي المصروفات المنفذة</span>
          </div>
          <div className="font-mono-tabular text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {ledger.totalSpent.toFixed(2)} <span className="text-sm font-semibold text-[#475569] dark:text-[#94A3B8]">د.ل</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            نسبة الصرف الكلية:{' '}
            <strong className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">{ledger.utilizationPercent}%</strong>
          </p>
        </article>

        <article className="p-6 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
            <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>الرصيد المتبقي المتاح</span>
          </div>
          <div
            className={`font-mono-tabular text-3xl font-extrabold ${
              ledger.totalRemaining < 0 ? 'text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-[#047857] dark:text-[#34D399]'
            }`}
          >
            {ledger.totalRemaining.toFixed(2)} <span className="text-sm font-semibold text-[#475569] dark:text-[#94A3B8]">د.ل</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">الصافي القابل للتخصيص أو الصرف الميداني</p>
        </article>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Create Budget Entry Form */}
        {canManageBudget && (
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
              تسجيل مخصص أو مصروف جديد
            </h2>

            {formError && (
              <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bdg-type" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  نوع القيد
                </label>
                <select
                  id="bdg-type"
                  value={entryType}
                  onChange={(e) => setEntryType(e.target.value as 'allocation' | 'expense')}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-semibold"
                >
                  <option value="expense">مصروف تنفيذي (-)</option>
                  <option value="allocation">مخصص / دعم مالي (+)</option>
                </select>
              </div>
              <div>
                <label htmlFor="bdg-comm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  اللجنة
                </label>
                <select
                  id="bdg-comm"
                  value={committeeId}
                  onChange={(e) => setCommitteeId(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                >
                  {activeCommittees.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="bdg-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                بيان البند / الفاتورة
              </label>
              <input
                id="bdg-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: طباعة شهادات مشاركي ورشة الأمن السيبراني"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="bdg-amount" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  المبلغ (د.ل)
                </label>
                <input
                  id="bdg-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="250"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="bdg-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  التاريخ
                </label>
                <input
                  id="bdg-date"
                  type="text"
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="bdg-ref" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  رقم الإيصال (اختياري)
                </label>
                <input
                  id="bdg-ref"
                  type="text"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder="INV-104"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="bdg-event" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  ربط بفعالية أو نشاط (اختياري)
                </label>
                <select
                  id="bdg-event"
                  value={linkedEventId}
                  onChange={(e) => setLinkedEventId(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                >
                  <option value="">بدون ربط بفعالية محددة</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} ({ev.dateLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="bdg-receipt" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    مرفق الفاتورة / الإيصال السحابي (اختياري)
                  </label>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] cursor-pointer hover:border-[#0284C7]">
                    <Upload className="w-3 h-3" aria-hidden="true" />
                    <span>{uploadingReceipt ? 'جارٍ الرفع...' : 'رفع صورة إيصال'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingReceipt}
                      onChange={(e) => void handleReceiptFileUpload(e)}
                      className="sr-only"
                    />
                  </label>
                </div>
                <input
                  id="bdg-receipt"
                  type="url"
                  dir="ltr"
                  value={receiptUrl}
                  onChange={(e) => setReceiptUrl(e.target.value)}
                  placeholder="https://firebasestorage.googleapis.com/..."
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular text-left"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || uploadingReceipt}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'جارٍ الحفظ...' : 'إدراج في الدفتر المالي'}</span>
            </button>
          </form>
        )}

        {/* Grouped Recharts Chart: Allocated vs Spent */}
        <section className={`${canManageBudget ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4`}>
          <div className="border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              مقارنة المخصصات والمصروفات حسب اللجان
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
              توزيع الميزانية التشغيلية المرصودة مقابل الصرف الفعلي لكل لجنة
            </p>
          </div>
          {chartData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-xs text-[#475569] dark:text-[#94A3B8]">
              لا توجد لجان نشطة لعرضها في الرسم البياني.
            </div>
          ) : (
            <div dir="ltr" className="w-full h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.28} />
                  <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="allocated" name="المخصص (د.ل)" fill="#0284C7" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="spent" name="المصروف (د.ل)" fill="#047857" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Ledger Entries Table */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            سجل القيود والمصروفات المالية (<span className="font-mono-tabular">{filteredEntries.length}</span>)
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="تصفية القيود حسب اللجنة"
              value={filterCommittee}
              onChange={(e) => setFilterCommittee(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 text-xs"
            >
              <option value="all">جميع اللجان</option>
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label="تصفية حسب نوع القيد"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'all' | 'allocation' | 'expense')}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 text-xs"
            >
              <option value="all">جميع العمليات</option>
              <option value="allocation">المخصصات</option>
              <option value="expense">المصروفات</option>
            </select>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
            لا توجد قيود مالية مسجلة حتى الآن.
          </div>
        ) : (
          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#203959] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  <th className="py-3.5 px-4">البيان</th>
                  <th className="py-3.5 px-4">اللجنة</th>
                  <th className="py-3.5 px-4">النوع</th>
                  <th className="py-3.5 px-4">المبلغ</th>
                  <th className="py-3.5 px-4">التاريخ والمرجع</th>
                  {canDeleteBudget && <th className="py-3.5 px-4">الإجراء</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {filteredEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]">
                    <td className="py-3.5 px-4 space-y-1">
                      <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{entry.title}</div>
                      {(entry.linkedEventTitle || entry.approvedByName) && (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          {entry.linkedEventTitle && (
                            <span className="px-2 py-0.5 rounded bg-[#F0F9FF] dark:bg-[#0C263B] text-[#0369A1] dark:text-[#7DD3FC] font-medium">
                              فعالية: {entry.linkedEventTitle}
                            </span>
                          )}
                          {entry.approvedByName && (
                            <span>اعتماد: {entry.approvedByName}</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] dark:text-[#CBD5E1]">{entry.committeeName}</td>
                    <td className="py-3.5 px-4 font-semibold">
                      <span
                        className={
                          entry.type === 'allocation'
                            ? 'text-[#0369A1] dark:text-[#38BDF8]'
                            : 'text-[#B45309] dark:text-[#FBBF24]'
                        }
                      >
                        {entry.type === 'allocation' ? 'مخصص' : 'مصروف'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {entry.amount.toFixed(2)} د.ل
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-[#475569] dark:text-[#CBD5E1] space-y-1">
                      <div>
                        {entry.dateLabel}
                        {entry.refNumber ? ` · #${entry.refNumber}` : ''}
                      </div>
                      {entry.receiptUrl && (
                        <a
                          href={entry.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-sans font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          <span>عرض الإيصال</span>
                        </a>
                      )}
                    </td>
                    {canDeleteBudget && (
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => void handleDeleteEntry(entry)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>حذف</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function AuditLogsPanel({ auditLogs }: { auditLogs: AuditLogEntry[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(20);

  useEffect(() => {
    setVisibleLimit(20);
  }, [searchQuery]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (log) =>
        log.action.toLowerCase().includes(q) ||
        log.targetLabel.toLowerCase().includes(q) ||
        (log.actorName ?? log.actorUid).toLowerCase().includes(q) ||
        (log.details ?? '').toLowerCase().includes(q)
    );
  }, [auditLogs, searchQuery]);

  const displayedLogs = filteredLogs.slice(0, visibleLimit);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              سجل الرقابة والتدقيق الإداري غير القابل للتعديل
            </h2>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            توثيق آلي لكافة قرارات القبول والرفض، تغيير الأدوار والصلاحيات، الحذف، والعمليات المالية.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث في الإجراء أو المستهدف..."
            aria-label="بحث في سجل الرقابة"
            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] pr-9 pl-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
          />
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
          لا توجد سجلات تدقيق مسجلة أو مطابقة لبحثك حالياً.
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-x-auto">
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#203959] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-3.5 px-4">التاريخ والوقت</th>
                <th className="py-3.5 px-4">الإجراء التنفيذي</th>
                <th className="py-3.5 px-4">المنفذ</th>
                <th className="py-3.5 px-4">العنصر المستهدف</th>
                <th className="py-3.5 px-4">التفاصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
              {displayedLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]">
                  <td className="py-3.5 px-4 font-mono-tabular text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                    {log.createdAt.slice(0, 16).replace('T', ' ')}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{log.action}</td>
                  <td className="py-3.5 px-4 font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
                    {log.actorName || log.actorUid}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-[#0F172A] dark:text-[#F1F5F9]">{log.targetLabel}</td>
                  <td className="py-3.5 px-4 text-[#475569] dark:text-[#CBD5E1]">{log.details || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredLogs.length > visibleLimit && (
            <div className="p-4 bg-[#F8FAFC] dark:bg-[#102238] border-t border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-3 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">
                عرض {displayedLogs.length} من أصل {filteredLogs.length} سجل
              </span>
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 20)}
                className="px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
              >
                عرض المزيد (+20)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface PrintableExecutiveReportButtonProps {
  report: MonthlyPerformanceReport;
  committees: Committee[];
  initiatives: Initiative[];
  unionSettings: UnionSettings;
  budgetEntries: BudgetEntry[];
  allUsers: UserProfile[];
  activeMembersCount: number;
  openSupportCount: number;
  presidentName?: string;
}

export function PrintableExecutiveReportButton({
  report,
  committees,
  initiatives,
  unionSettings,
  budgetEntries,
  allUsers,
  activeMembersCount,
  openSupportCount,
  presidentName,
}: PrintableExecutiveReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [inkSaver, setInkSaver] = useState(false);
  const deanReportRef = useRef<HTMLDivElement>(null);

  const paperState: PaperPresetState = useMemo(
    () => ({
      format: 'a4-portrait',
      custom: {
        widthMm: PRINT_FORMAT_SPECS['a4-portrait'].widthMm,
        heightMm: PRINT_FORMAT_SPECS['a4-portrait'].heightMm,
        marginMm: PRINT_FORMAT_SPECS['a4-portrait'].defaultMarginMm,
        scalePercent: 100,
      },
    }),
    []
  );

  const budgetSummary = useMemo(
    () => calculateBudgetLedger(budgetEntries, committees),
    [budgetEntries, committees]
  );

  const activeTerm = unionSettings.activeTermLabel || 'خريف 2026';
  const pendingMembers = allUsers.filter((u) => u.membershipStatus === 'pending').length;
  const brand = unionSettings.brandIdentity;
  const resolvedUnionName = brand?.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const resolvedUnionCode = brand?.unionCode?.trim() || 'ITSU';
  const resolvedInstitution = brand?.institutionLabel?.trim() || 'كلية تقنية المعلومات';
  const resolvedUniversity = brand?.universityLabel?.trim() || 'جامعة سبها';
  void presidentName;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] transition-colors whitespace-nowrap"
      >
        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
        <span>تقرير عمادة الكلية (A4 للطباعة)</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dean-report-title"
        >
          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 sm:px-6 py-4 border-b border-[#E2E8F0] dark:border-[#203959] flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC] dark:bg-[#102238] print:hidden">
              <h2 id="dean-report-title" className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                معاينة التقرير التنفيذي المعتمد لعمادة الكلية (A4)
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInkSaver((prev) => !prev)}
                  aria-pressed={inkSaver}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                    inkSaver
                      ? 'bg-[#047857] text-white border-[#047857]'
                      : 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-[#475569] dark:text-[#CBD5E1]'
                  }`}
                >
                  <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>توفير الحبر</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (deanReportRef.current) {
                      triggerIsolatedPrint(deanReportRef.current, 'a4-portrait', paperState.custom, {
                        inkSaver,
                      });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>طباعة / حفظ PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] bg-white dark:bg-[#0E1C2F]"
                  aria-label="إغلاق التقرير"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-8 bg-[#F1F5F9] dark:bg-[#07111F] space-y-6">
              {(() => {
                const reportPages = paginateTableRows(report.committeeRows, 6, 12, {
                  lastPageReserveRows: 2,
                });
                const reportHeader = (
                  <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-3.5">
                    <ItsuLogo
                      variant="horizontal"
                      theme="dark"
                      brandName={resolvedUnionName}
                      institutionSubtitle={resolvedInstitution}
                      brandCode={resolvedUnionCode}
                      committeeSubtitle={`${resolvedUniversity} · تقرير العمادة التنفيذي`}
                    />
                    <div className="text-left text-xs space-y-0.5 text-[#475569] shrink-0">
                      <div className="font-bold text-[#0F172A]">مكتب رئاسة {resolvedUnionName} · {resolvedUniversity}</div>
                      <div>الفصل الدراسي: {activeTerm}</div>
                      <div className="font-mono-tabular">
                        تاريخ الإصدار: {new Date().toISOString().slice(0, 10)}
                      </div>
                    </div>
                  </div>
                );

                return (
                  <div className="max-w-3xl mx-auto">
                    <DocumentDimensionFrame
                      paperState={paperState}
                      pageCount={reportPages.length}
                      inkSaver={inkSaver}
                    >
                      <DocumentPagesStack stackRef={deanReportRef}>
                        {reportPages.map((page) => (
                          <FixedDocumentSheet
                            key={page.pageNumber}
                            paperState={paperState}
                            pageNumber={page.pageNumber}
                            totalPages={page.totalPages}
                            inkSaver={inkSaver}
                            showSealSlot
                            bottomLeftText={`${resolvedUnionName} · تقرير العمادة (${activeTerm})`}
                            bottomRightText={new Date().toISOString().slice(0, 10)}
                            header={reportHeader}
                            footer={
                              page.isLastPage ? (
                                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-[#E2E8F0] text-xs">
                                  <div className="space-y-1">
                                    <div className="font-bold text-[#0F172A]">توقيع رئيس اتحاد الطلبة</div>
                                    <div className="text-[#475569]">{resolvedUnionName}</div>
                                    <div className="h-8 border-b border-dashed border-[#CBD5E1] w-48" />
                                  </div>
                                  <div className="h-12" aria-hidden="true" />
                                </div>
                              ) : undefined
                            }
                          >
                            <div className="space-y-4">
                              {page.isFirstPage ? (
                                <>
                                  <div className="space-y-1">
                                    <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                                      ملخص الأداء التنفيذي والمالي المرفوع لعمادة {resolvedInstitution} — {resolvedUniversity}
                                    </h3>
                                    <p className="text-xs text-[#475569]">
                                      معتمد من: <strong className="text-[#0F172A]">رئاسة اتحاد الطلبة</strong>
                                    </p>
                                  </div>

                                  <div className="grid grid-cols-4 gap-2.5 text-xs">
                                    <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                                      <div className="text-[#475569]">نسبة الإنجاز الكلية</div>
                                      <div className="font-mono-tabular text-lg font-extrabold text-[#0F172A] mt-0.5">
                                        {report.activityAndCompletionRate}%
                                      </div>
                                    </div>
                                    <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                                      <div className="text-[#475569]">المستفيدون من الأنشطة</div>
                                      <div className="font-mono-tabular text-lg font-extrabold text-[#0F172A] mt-0.5">
                                        {report.totalBeneficiaries} طالب
                                      </div>
                                    </div>
                                    <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                                      <div className="text-[#475569]">الأعضاء المعتمدون</div>
                                      <div className="font-mono-tabular text-lg font-extrabold text-[#047857] mt-0.5">
                                        {activeMembersCount} (معلق: {pendingMembers})
                                      </div>
                                    </div>
                                    <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                                      <div className="text-[#475569]">الشكاوى المفتوحة</div>
                                      <div className="font-mono-tabular text-lg font-extrabold text-[#0369A1] mt-0.5">
                                        {openSupportCount}
                                      </div>
                                    </div>
                                  </div>
                                </>
                              ) : (
                                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-xs font-semibold text-[#0369A1]">
                                  تابع التقرير التنفيذي لعمادة {resolvedInstitution} ({activeTerm})
                                </div>
                              )}

                              <div className="space-y-1.5">
                                <h4 className="font-display text-sm font-bold text-[#0F172A]">
                                  1. إنجاز اللجان التنفيذية ({activeTerm}) {!page.isFirstPage ? '(تابع)' : ''}
                                </h4>
                                <table className="w-full text-right text-xs border border-[#E2E8F0] border-collapse">
                                  <thead className="bg-[#0F172A] text-white">
                                    <tr>
                                      <th className="py-2 px-3">اللجنة</th>
                                      <th className="py-2 px-3">الهدف</th>
                                      <th className="py-2 px-3">المهام المكتملة</th>
                                      <th className="py-2 px-3">الفعاليات</th>
                                      <th className="py-2 px-3">الإنجاز</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#E2E8F0]">
                                    {page.rows.map((row) => (
                                      <tr key={row.committeeId}>
                                        <td className="py-1.5 px-3 font-semibold">{row.committeeName}</td>
                                        <td className="py-1.5 px-3 font-mono-tabular">{row.plannedGoal}</td>
                                        <td className="py-1.5 px-3 font-mono-tabular">{row.completedTasks}</td>
                                        <td className="py-1.5 px-3 font-mono-tabular">{row.eventsCount}</td>
                                        <td className="py-1.5 px-3 font-mono-tabular font-bold">
                                          {row.completionRate}%
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>

                              {page.isLastPage && (
                                <div className="grid grid-cols-2 gap-4 text-xs pt-2 border-t border-[#E2E8F0]">
                                  <div className="space-y-1">
                                    <h4 className="font-display text-sm font-bold text-[#0F172A]">
                                      2. الموقف المالي الإجمالي
                                    </h4>
                                    <div>
                                      المخصصات المعتمدة:{' '}
                                      <strong className="font-mono-tabular">{budgetSummary.totalAllocated.toFixed(2)} د.ل</strong>
                                    </div>
                                    <div>
                                      المصروفات المنفذة:{' '}
                                      <strong className="font-mono-tabular">{budgetSummary.totalSpent.toFixed(2)} د.ل</strong>
                                    </div>
                                    <div>
                                      الرصيد المتبقي:{' '}
                                      <strong className="font-mono-tabular">{budgetSummary.totalRemaining.toFixed(2)} د.ل</strong>
                                    </div>
                                  </div>
                                  <div className="space-y-1">
                                    <h4 className="font-display text-sm font-bold text-[#0F172A]">
                                      3. المبادرات والرضا الطلابي
                                    </h4>
                                    <div>
                                      المبادرات المنشورة:{' '}
                                      <strong className="font-mono-tabular">{initiatives.length}</strong> (مفتوحة:{' '}
                                      {initiatives.filter((i) => i.status === 'open').length})
                                    </div>
                                    <div>
                                      متوسط رضا الطلبة:{' '}
                                      <strong className="font-mono-tabular" dir="ltr">
                                        {report.averageSatisfactionScore} / 5 ({report.satisfactionPercentage}%)
                                      </strong>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </FixedDocumentSheet>
                        ))}
                      </DocumentPagesStack>
                    </DocumentDimensionFrame>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
