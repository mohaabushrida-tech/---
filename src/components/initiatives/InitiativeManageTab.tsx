import { CheckCircle2, ClipboardCheck, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import type { FormEvent } from 'react';
import type {
  Committee,
  Initiative,
  InitiativeApplication,
  InitiativeApplicationStatus,
  InitiativeCategory,
  InitiativeFieldType,
  InitiativeFormField,
  InitiativeStatus,
} from '../../types/itsu';
import { getInitiativeApplicationActions } from '../../utils/actionStates';
import { QrAttendanceScanner, type QrScanOutcome } from '../QrAttendanceScanner';
import { getInitiativeStatusLabel, getInitiativeStatusStyle } from './initiativeHelpers';

interface InitiativeManageTabProps {
  adminError: string | null;
  adminSuccess: string | null;
  editingInitiative: Initiative | null;
  resetBuilderForm: () => void;
  newTitle: string;
  setNewTitle: (v: string) => void;
  newCategory: InitiativeCategory;
  setNewCategory: (v: InitiativeCategory) => void;
  newCommitteeId: string;
  setNewCommitteeId: (v: string) => void;
  scopedCommitteeId: string | null;
  committees: Committee[];
  newDateLabel: string;
  setNewDateLabel: (v: string) => void;
  newLocation: string;
  setNewLocation: (v: string) => void;
  newCapacity: string;
  setNewCapacity: (v: string) => void;
  newEditStatus: InitiativeStatus;
  setNewEditStatus: (v: InitiativeStatus) => void;
  newDesc: string;
  setNewDesc: (v: string) => void;
  newFields: InitiativeFormField[];
  setNewFields: (fn: (prev: InitiativeFormField[]) => InitiativeFormField[]) => void;
  draftFieldLabel: string;
  setDraftFieldLabel: (v: string) => void;
  draftFieldType: InitiativeFieldType;
  setDraftFieldType: (v: InitiativeFieldType) => void;
  draftFieldOptions: string;
  setDraftFieldOptions: (v: string) => void;
  draftFieldRequired: boolean;
  setDraftFieldRequired: (v: boolean) => void;
  onAddBuilderField: () => void;
  onSaveInitiative: (e: FormEvent) => void;
  submitting: boolean;
  manageableInitiatives: Initiative[];
  initiatives: Initiative[];
  getLiveAcceptedCount: (ini: Initiative) => number;
  onStartEditInitiative: (ini: Initiative) => void;
  onUpdateInitiativeStatus: (ini: Initiative, nextStatus: InitiativeStatus) => void;
  onDeleteInitiative: (ini: Initiative) => void;
  canDeleteInitiative: boolean;
  filteredApplications: InitiativeApplication[];
  appSearchQuery: string;
  setAppSearchQuery: (v: string) => void;
  appInitiativeFilter: string;
  setAppInitiativeFilter: (v: string) => void;
  appStatusFilter: 'all' | InitiativeApplicationStatus;
  setAppStatusFilter: (v: 'all' | InitiativeApplicationStatus) => void;
  onQrAttendanceScan: (rawPayload: string) => Promise<QrScanOutcome>;
  onReviewApplication: (app: InitiativeApplication, status: 'active' | 'rejected') => void;
  onToggleAttendance: (app: InitiativeApplication) => void;
  onDeleteApplication: (app: InitiativeApplication) => void;
}

export function InitiativeManageTab({
  adminError,
  adminSuccess,
  editingInitiative,
  resetBuilderForm,
  newTitle,
  setNewTitle,
  newCategory,
  setNewCategory,
  newCommitteeId,
  setNewCommitteeId,
  scopedCommitteeId,
  committees,
  newDateLabel,
  setNewDateLabel,
  newLocation,
  setNewLocation,
  newCapacity,
  setNewCapacity,
  newEditStatus,
  setNewEditStatus,
  newDesc,
  setNewDesc,
  newFields,
  setNewFields,
  draftFieldLabel,
  setDraftFieldLabel,
  draftFieldType,
  setDraftFieldType,
  draftFieldOptions,
  setDraftFieldOptions,
  draftFieldRequired,
  setDraftFieldRequired,
  onAddBuilderField,
  onSaveInitiative,
  submitting,
  manageableInitiatives,
  initiatives,
  getLiveAcceptedCount,
  onStartEditInitiative,
  onUpdateInitiativeStatus,
  onDeleteInitiative,
  canDeleteInitiative,
  filteredApplications,
  appSearchQuery,
  setAppSearchQuery,
  appInitiativeFilter,
  setAppInitiativeFilter,
  appStatusFilter,
  setAppStatusFilter,
  onQrAttendanceScan,
  onReviewApplication,
  onToggleAttendance,
  onDeleteApplication,
}: InitiativeManageTabProps) {
  return (
    <div className="space-y-10">
      {adminError && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
          {adminError}
        </div>
      )}
      {adminSuccess && (
        <div role="status" className="p-3.5 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs text-[#047857] dark:text-[#6EE7B7]">
          {adminSuccess}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={onSaveInitiative}
          className="lg:col-span-7 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {editingInitiative
                ? `تعديل مبادرة: ${editingInitiative.title}`
                : 'إنشاء مبادرة / دورة جديدة باستمارة تقديم مرنة'}
            </h2>
            {editingInitiative && (
              <button
                type="button"
                onClick={resetBuilderForm}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إلغاء التعديل</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="new-ini-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                عنوان المبادرة أو الدورة أو الورشة
              </label>
              <input
                id="new-ini-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="مثال: دورة تطوير واجهات الويب"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="new-ini-cat" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                النوع
              </label>
              <select
                id="new-ini-cat"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as InitiativeCategory)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-sm bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <option value="دورة تدريبية">دورة تدريبية</option>
                <option value="ورشة عمل">ورشة عمل</option>
                <option value="معسكر تقني">معسكر تقني</option>
                <option value="مبادرة طلابية">مبادرة طلابية</option>
              </select>
            </div>

            <div>
              <label htmlFor="new-ini-comm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                اللجنة المنظمة
              </label>
              <select
                id="new-ini-comm"
                value={scopedCommitteeId ?? newCommitteeId}
                disabled={Boolean(scopedCommitteeId)}
                onChange={(e) => setNewCommitteeId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-sm bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] disabled:bg-[#F8FAFC] dark:disabled:bg-[#13253E]"
              >
                {committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-ini-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                الموعد / المدة
              </label>
              <input
                id="new-ini-date"
                type="text"
                value={newDateLabel}
                onChange={(e) => setNewDateLabel(e.target.value)}
                placeholder="10 – 20 ديسمبر 2026"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-ini-loc" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  المكان
                </label>
                <input
                  id="new-ini-loc"
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="معمل الشبكات"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="new-ini-cap" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  السعة
                </label>
                <input
                  id="new-ini-cap"
                  type="number"
                  min={1}
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
            </div>

            {editingInitiative && (
              <div className="sm:col-span-2">
                <label htmlFor="new-ini-status" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  حالة التسجيل
                </label>
                <select
                  id="new-ini-status"
                  value={newEditStatus}
                  onChange={(e) => setNewEditStatus(e.target.value as InitiativeStatus)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-sm bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  <option value="open">التسجيل مفتوح</option>
                  <option value="registration_closed">التسجيل مغلق</option>
                  <option value="ended">منتهية</option>
                </select>
              </div>
            )}

            <div className="sm:col-span-2">
              <label htmlFor="new-ini-desc" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                الوصف والأهداف
              </label>
              <textarea
                id="new-ini-desc"
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#203959] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                الحقول المخصصة لهذه المبادرة ({newFields.length})
              </span>
            </div>

            <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959] border border-[#E2E8F0] dark:border-[#203959] rounded-lg">
              {newFields.map((f, idx) => (
                <div key={f.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {idx + 1}. {f.label}
                    </span>
                    <span className="text-[#475569] dark:text-[#94A3B8] mr-2">
                      ({f.type === 'select' ? 'اختيار من متعدد' : f.type === 'textarea' ? 'نص طويل' : f.type === 'number' ? 'رقم' : 'نص قصير'}
                      {f.required ? ' · مطلوب' : ''})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setNewFields((prev) => prev.filter((item) => item.id !== f.id))
                    }
                    className="text-[#B91C1C] dark:text-[#F87171] hover:opacity-80"
                    aria-label={`حذف حقل ${f.label}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
              <input
                type="text"
                value={draftFieldLabel}
                onChange={(e) => setDraftFieldLabel(e.target.value)}
                placeholder="عنوان الحقل الجديد..."
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
              <select
                value={draftFieldType}
                onChange={(e) => setDraftFieldType(e.target.value as InitiativeFieldType)}
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-xs bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <option value="text">نص قصير</option>
                <option value="textarea">نص طويل</option>
                <option value="select">قائمة خيارات</option>
                <option value="number">رقم</option>
              </select>
              <button
                type="button"
                onClick={onAddBuilderField}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-[#0F172A] dark:bg-[#1E3A5F] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#254773]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إضافة حقل</span>
              </button>
            </div>

            {draftFieldType === 'select' && (
              <input
                type="text"
                value={draftFieldOptions}
                onChange={(e) => setDraftFieldOptions(e.target.value)}
                placeholder="الخيارات مفصولة بفاصلة: مبتدئ، متوسط، متقدم"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            )}

            <label className="inline-flex items-center gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={draftFieldRequired}
                onChange={(e) => setDraftFieldRequired(e.target.checked)}
                className="rounded border-[#CBD5E1] dark:border-[#334155]"
              />
              <span>حقل إلزامي في الاستمارة</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46]"
          >
            {submitting
              ? 'جارٍ الحفظ...'
              : editingInitiative
                ? 'حفظ تعديلات المبادرة'
                : 'نشر المبادرة وفتح التسجيل'}
          </button>
        </form>

        <div className="lg:col-span-5 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#203959]">
          <div className="p-5">
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              التحكم بدورة حياة المبادرات والسعة
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">
              يمكنك تعديل تفاصيل وسعة أي مبادرة أو إغلاقها أو إنهائها لإيقاف بطاقاتها وإشعاراتها.
            </p>
          </div>
          {manageableInitiatives.map((ini) => {
            const accepted = getLiveAcceptedCount(ini);
            return (
              <div key={ini.id} className="p-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0369A1] dark:text-[#38BDF8]">{ini.category}</span>
                  <span className={`font-semibold ${getInitiativeStatusStyle(ini.status)}`}>
                    {getInitiativeStatusLabel(ini.status)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{ini.title}</div>
                  <span className="font-mono-tabular text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    {accepted} / {ini.capacity}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartEditInitiative(ini)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#244062] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                  >
                    <Edit3 className="w-3 h-3" aria-hidden="true" />
                    <span>تعديل</span>
                  </button>
                  {ini.status !== 'open' && (
                    <button
                      type="button"
                      onClick={() => onUpdateInitiativeStatus(ini, 'open')}
                      className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#155E4B] text-xs font-semibold text-[#047857] dark:text-[#34D399] hover:bg-[#ECFDF5] dark:hover:bg-[#0B2922]"
                    >
                      فتح التسجيل
                    </button>
                  )}
                  {ini.status === 'open' && (
                    <button
                      type="button"
                      onClick={() => onUpdateInitiativeStatus(ini, 'registration_closed')}
                      className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#78350F] text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] hover:bg-[#FFFBEB] dark:hover:bg-[#2E210A]"
                    >
                      إغلاق التسجيل
                    </button>
                  )}
                  {ini.status !== 'ended' && (
                    <button
                      type="button"
                      onClick={() => onUpdateInitiativeStatus(ini, 'ended')}
                      className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#7F1D1D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                    >
                      إنهاء وإيقاف البطاقات
                    </button>
                  )}
                  {canDeleteInitiative && (
                    <button
                      type="button"
                      onClick={() => onDeleteInitiative(ini)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      <span>حذف</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            مراجعة طلبات المشاركة وإصدار بطاقات المشاركين ({filteredApplications.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#475569] dark:text-[#94A3B8] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={appSearchQuery}
                onChange={(e) => setAppSearchQuery(e.target.value)}
                placeholder="بحث بالاسم أو القيد..."
                aria-label="بحث في طلبات المبادرات"
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] pr-8 pl-2.5 py-1.5 text-xs"
              />
            </div>

            <select
              aria-label="تصفية حسب المبادرة"
              value={appInitiativeFilter}
              onChange={(e) => setAppInitiativeFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 text-xs font-medium"
            >
              <option value="all">جميع المبادرات</option>
              {manageableInitiatives.map((ini) => (
                <option key={ini.id} value={ini.id}>
                  {ini.title}
                </option>
              ))}
            </select>

            <select
              aria-label="تصفية حسب حالة الطلب"
              value={appStatusFilter}
              onChange={(e) =>
                setAppStatusFilter(e.target.value as 'all' | InitiativeApplicationStatus)
              }
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 text-xs font-medium"
            >
              <option value="all">جميع الحالات</option>
              <option value="pending">قيد المراجعة</option>
              <option value="active">مقبول (نشط)</option>
              <option value="rejected">مرفوض</option>
            </select>
          </div>
        </div>

        <QrAttendanceScanner
          title="مسح QR لكشف حضور المبادرات والدورات"
          subtitle="وجّه الكاميرا نحو رمز QR في بطاقة المشارك (ITSU-INI) أو أدخل رقم القيد لتحضيره فوراً."
          placeholder="ITSU-INI:... أو رقم القيد الجامعي"
          onScanCode={onQrAttendanceScan}
        />

        {filteredApplications.length === 0 ? (
          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-8 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
            لا توجد طلبات مشاركة مطابقة للتصفية الحالية.
          </div>
        ) : (
          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#203959] font-semibold text-[#475569] dark:text-[#94A3B8]">
                  <th className="py-3.5 px-4">المشارك وبيانات التواصل</th>
                  <th className="py-3.5 px-4">المبادرة</th>
                  <th className="py-3.5 px-4">إجابات الاستمارة</th>
                  <th className="py-3.5 px-4">بطاقة المشارك</th>
                  <th className="py-3.5 px-4">الحالة</th>
                  <th className="py-3.5 px-4">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {filteredApplications.map((app) => {
                  const ini = initiatives.find((i) => i.id === app.initiativeId);
                  const ended = ini?.status === 'ended';
                  const appActions = getInitiativeApplicationActions(app.status, {
                    initiativeEnded: ended,
                    canDeleteInitiative,
                  });
                  const hasAnyAppButton =
                    appActions.showApprove ||
                    appActions.showReject ||
                    appActions.showAttendanceToggle ||
                    appActions.showDelete;
                  return (
                    <tr key={app.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{app.applicantName}</div>
                        <div className="font-mono-tabular text-[#475569] dark:text-[#94A3B8]">
                          قيد: {app.studentId} · هاتف: {app.phone || '—'}
                        </div>
                        {app.applicantEmail && (
                          <div dir="ltr" className="font-mono-tabular text-[11px] text-[#0369A1] dark:text-[#38BDF8] text-right">
                            {app.applicantEmail}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {app.initiativeTitle}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] dark:text-[#CBD5E1] max-w-xs">
                        {Object.entries(app.responses)
                          .slice(0, 3)
                          .map(([, v]) => v)
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
                        {app.participantCardNumber === 'PENDING-INI'
                          ? 'بانتظار الاعتماد'
                          : app.participantCardNumber}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                        {ended
                          ? 'منتهية بانتهاء المبادرة'
                          : app.status === 'active'
                            ? 'مقبول (بطاقة نشطة)'
                            : app.status === 'rejected'
                              ? 'مرفوض'
                              : 'قيد المراجعة'}
                      </td>
                      <td className="py-3.5 px-4">
                        {hasAnyAppButton ? (
                          <div className="flex flex-wrap items-center gap-2">
                            {appActions.showApprove && (
                              <button
                                type="button"
                                onClick={() => onReviewApplication(app, 'active')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#047857] text-white font-semibold hover:bg-[#065F46] whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>قبول وإصدار البطاقة</span>
                              </button>
                            )}
                            {appActions.showReject && (
                              <button
                                type="button"
                                onClick={() => onReviewApplication(app, 'rejected')}
                                className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5] font-medium hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                              >
                                رفض
                              </button>
                            )}
                            {appActions.showAttendanceToggle && (
                              <button
                                type="button"
                                onClick={() => onToggleAttendance(app)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-semibold whitespace-nowrap ${
                                  app.attended
                                    ? 'bg-[#F0F9FF] dark:bg-[#0C263B] text-[#0369A1] dark:text-[#7DD3FC] border-[#BAE6FD] dark:border-[#1E496D]'
                                    : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#244062] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                                }`}
                              >
                                <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{app.attended ? 'تم التحضير' : 'تحضير'}</span>
                              </button>
                            )}
                            {appActions.showDelete && (
                              <button
                                type="button"
                                onClick={() => onDeleteApplication(app)}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5] font-medium hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                                aria-label={`حذف طلب ${app.applicantName}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                            {ended ? 'منتهية' : 'تمت المراجعة'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
