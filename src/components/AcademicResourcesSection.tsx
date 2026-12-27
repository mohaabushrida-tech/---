import {
  AlertTriangle,
  BookMarked,
  Check,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { SAMPLE_EVAL_RESOURCES } from '../data/sampleEvalData';
import {
  createCommitteeResource,
  deleteCommitteeResource,
  fetchPendingAcademicResources,
  fetchPublicAcademicResources,
  updateCommitteeResourceStatus,
} from '../services/domain/committeeWorkspaceService';
import { createNotificationBroadcast } from '../services/operationsService';
import type {
  AcademicResourceType,
  Committee,
  CommitteeResourceItem,
  NavSection,
  UserRole,
} from '../types/itsu';
import { matchesArabicSearch } from '../utils/arabicSearch';
import {
  ACADEMIC_RESOURCE_TYPES,
  ACADEMIC_SEMESTERS,
  getAcademicResourceTypeLabel,
  getSemesterLabel,
  validateCommitteeResourceInput,
} from '../utils/committeeTools';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { hasMinRole } from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';
import { SectionVisualBanner } from './SectionVisualBanner';
import { useToast } from './ToastProvider';

interface AcademicResourcesSectionProps {
  departments: string[];
  committees: Committee[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  onNavigate: (section: NavSection) => void;
  onRequireAuth: () => void;
}

export function AcademicResourcesSection({
  departments,
  committees,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  onNavigate: _onNavigate,
  onRequireAuth,
}: AcademicResourcesSectionProps) {
  const toast = useToast();
  const confirm = useConfirm();

  const [items, setItems] = useState<CommitteeResourceItem[]>([]);
  const [pendingItems, setPendingItems] = useState<CommitteeResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Structured Course Bank Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedSemester, setSelectedSemester] = useState('all');
  const [selectedType, setSelectedType] = useState<'all' | AcademicResourceType>('all');

  // Direct Add / Student Suggestion Modal Form
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [categoryTag, setCategoryTag] = useState(departments[0] ?? 'الاتجاه العام');
  const [semester, setSemester] = useState('general');
  const [courseCode, setCourseCode] = useState('');
  const [resourceType, setResourceType] = useState<AcademicResourceType>('summary');
  const [notes, setNotes] = useState('');

  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});

  const canManageResources =
    hasMinRole(userRole, 'executive') ||
    (hasMinRole(userRole, 'committee_deputy') && userCommitteeId === 'academic');

  const academicCommittee = useMemo(
    () => committees.find((c) => c.id === 'academic') ?? null,
    [committees]
  );

  const loadResources = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublicAcademicResources();
      setItems(data.length > 0 ? data : SAMPLE_EVAL_RESOURCES);
      if (canManageResources) {
        const drafts = await fetchPendingAcademicResources();
        setPendingItems(drafts);
      } else {
        setPendingItems([]);
      }
    } catch {
      setError('تعذر تحميل مصادر بنك المقررات حالياً. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }, [canManageResources]);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  const availableDepts = useMemo(() => {
    const tagSet = new Set<string>(departments);
    for (const item of items) {
      if (item.categoryTag.trim()) tagSet.add(item.categoryTag.trim());
    }
    return Array.from(tagSet);
  }, [departments, items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchDept =
        selectedDept === 'all' ||
        item.categoryTag.includes(selectedDept) ||
        selectedDept.includes(item.categoryTag);
      const matchSemester =
        selectedSemester === 'all' ||
        (item.semester ?? 'general') === selectedSemester;
      const matchType =
        selectedType === 'all' ||
        (item.resourceType ?? 'reference') === selectedType;
      const matchSearch = matchesArabicSearch(
        [
          item.title,
          item.categoryTag,
          item.courseCode ?? '',
          item.notes ?? '',
          item.contributorName ?? '',
        ],
        searchQuery
      );
      return matchDept && matchSemester && matchType && matchSearch;
    });
  }, [items, selectedDept, selectedSemester, selectedType, searchQuery]);

  const resetForm = () => {
    setTitle('');
    setUrl('');
    setCategoryTag(departments[0] ?? 'الاتجاه العام');
    setSemester('general');
    setCourseCode('');
    setResourceType('summary');
    setNotes('');
  };

  const handleOpenAddForm = () => {
    if (!userUid) {
      onRequireAuth();
      return;
    }
    setFormOpen((prev) => !prev);
  };

  const handleSubmitResource = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid) {
      onRequireAuth();
      return;
    }
    const isSuggestion = !canManageResources;
    const check = validateCommitteeResourceInput({
      title,
      url,
      categoryTag,
      courseCode,
      notes,
      requireUrl: isSuggestion,
    });
    if (!check.valid) {
      toast.error('تحقق من الحقول', check.error ?? 'بيانات غير مكتملة.');
      return;
    }

    setSubmitting(true);
    try {
      const authorLabel = userName?.trim() || 'طالب بالكلية';
      await createCommitteeResource({
        committeeId: 'academic',
        committeeName: academicCommittee?.name ?? 'اللجنة العلمية والأكاديمية',
        kind: 'academic_resource',
        title,
        url: check.cleanUrl,
        categoryTag,
        semester,
        courseCode,
        resourceType,
        contributorName: authorLabel,
        isStudentSuggestion: isSuggestion,
        status: canManageResources ? 'published' : 'planning',
        notes,
        authorUid: userUid,
        authorName: authorLabel,
      });
      resetForm();
      setFormOpen(false);
      toast.success(
        canManageResources ? 'تم نشر المصدر' : 'تم إرسال مقترحك للمراجعة',
        canManageResources
          ? 'ظهر المصدر الآن لجميع طلبة الكلية داخل بنك المقررات.'
          : 'سيظهر مقترحك للطلبة باسمك فور اعتماده من اللجنة العلمية.'
      );
      await loadResources();
    } catch (err) {
      toast.error(
        'تعذر حفظ المصدر',
        formatFirestoreUiError(err, 'تعذر إرسال المصدر حالياً. تأكد من الرابط وحاول مجدداً.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveSuggestion = async (item: CommitteeResourceItem) => {
    try {
      await updateCommitteeResourceStatus(item.id, 'published');
      toast.success('تم اعتماد ونشر المصدر', `أصبح «${item.title}» متاحاً الآن لجميع الطلبة.`);
      await loadResources();
    } catch (err) {
      toast.error('تعذر الاعتماد', formatFirestoreUiError(err, 'تعذر نشر هذا المقترح حالياً.'));
    }
  };

  const handleDeleteItem = async (item: CommitteeResourceItem) => {
    const ok = await confirm({
      title: 'حذف المصدر',
      message: `هل تريد حذف «${item.title}» نهائياً من بنك المقررات؟`,
      confirmLabel: 'حذف',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteCommitteeResource(item.id);
      toast.success('تم حذف المصدر');
      await loadResources();
    } catch (err) {
      toast.error('تعذر الحذف', formatFirestoreUiError(err, 'تعذر حذف المصدر حالياً.'));
    }
  };

  const handleReportBrokenLink = async (item: CommitteeResourceItem) => {
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (reportedIds[item.id]) return;
    try {
      await createNotificationBroadcast({
        title: `بلاغ رابط يحتاج تحديثاً: ${item.title.slice(0, 60)}`,
        body: `أبلغ أحد الطلبة عن مشكلة محتملة في رابط المصدر «${item.title}» (${item.categoryTag} · ${getSemesterLabel(item.semester)}).`,
        category: 'تنبيه أكاديمي',
        targetAudience: 'committee_members',
        committeeId: 'academic',
        committeeName: academicCommittee?.name ?? 'اللجنة العلمية والأكاديمية',
        authorUid: userUid,
        authorName: userName?.trim() || 'طالب بالكلية',
        isUrgent: false,
      });
      setReportedIds((prev) => ({ ...prev, [item.id]: true }));
      toast.success('وصل البلاغ للجنة العلمية', 'شكراً لمساعدتنا في إبقاء المصادر محدّثة.');
    } catch (err) {
      toast.error('تعذر إرسال البلاغ', formatFirestoreUiError(err, 'حاول مرة أخرى لاحقاً.'));
    }
  };

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="resources"
        icon={BookMarked}
        titleOverride="بنك المقررات والمصادر الأكاديمية"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadResources()}
              disabled={loading}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white/90 dark:bg-[#0E1C2F] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddForm}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46] whitespace-nowrap"
            >
              {formOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{formOpen ? 'إغلاق النموذج' : canManageResources ? 'إضافة مصدر مباشرة' : 'اقترح مصدراً'}</span>
            </button>
          </div>
        }
      />

      {/* Direct Add / Student Suggestion Form */}
      {formOpen && (
        <form
          onSubmit={(e) => void handleSubmitResource(e)}
          className="bg-white dark:bg-[#0E1C2F] border border-[#A7F3D0] dark:border-[#155E4B] rounded-xl p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {canManageResources
                  ? 'نشر مصدر أكاديمي جديد في بنك المقررات'
                  : 'اقتراح ملخص أو مرجع جديد للطلبة'}
              </h2>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                {canManageResources
                  ? 'سيُنشر المصدر مباشرة لجميع طلبة الكلية مصنفاً حسب القسم والفصل الدراسي.'
                  : 'سيصل مقترحك لقائمة مراجعة اللجنة العلمية، ويُنشر باسمك فور اعتماده.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">عنوان المصدر *</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: ملخص هياكل البيانات — الفصل الأول"
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">القسم العلمي *</span>
              <select
                value={categoryTag}
                onChange={(e) => setCategoryTag(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="عام / مشترك">عام / مشترك</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">الفصل الدراسي *</span>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {ACADEMIC_SEMESTERS.map((sem) => (
                  <option key={sem.value} value={sem.value}>
                    {sem.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">نوع المحتوى *</span>
              <select
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as AcademicResourceType)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {ACADEMIC_RESOURCE_TYPES.map((rt) => (
                  <option key={rt.value} value={rt.value}>
                    {rt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">رمز المقرر (اختياري)</span>
              <input
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="مثال: CS204"
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">
                رابط المصدر (https://) {canManageResources ? '(اختياري)' : '*'}
              </span>
              <input
                type="url"
                dir="ltr"
                required={!canManageResources}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">وصف مختصر (اختياري)</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="يشمل حلول تمارين أو محاضرات من الأسبوع 1 إلى 6..."
              className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] px-5 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46] disabled:opacity-50"
            >
              {submitting
                ? 'جارٍ الحفظ...'
                : canManageResources
                  ? 'نشر في بنك المقررات'
                  : 'إرسال المقترح للمراجعة'}
            </button>
          </div>
        </form>
      )}

      {/* Academic Committee Review Queue for Pending Suggestions */}
      {canManageResources && pendingItems.length > 0 && (
        <section className="rounded-xl border border-[#FDE68A] dark:border-[#6B4811] bg-[#FFFBEB]/80 dark:bg-[#2E210A]/40 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#92400E] dark:text-[#FCD34D]">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مساهمات ومسودات بانتظار اعتماد اللجنة العلمية ({pendingItems.length})</span>
          </div>
          <ul className="divide-y divide-[#FDE68A]/70 dark:divide-[#6B4811]/70 rounded-lg border border-[#FDE68A] dark:border-[#6B4811] bg-white dark:bg-[#0E1C2F]">
            {pendingItems.map((draft) => (
              <li
                key={draft.id}
                className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{draft.title}</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {draft.categoryTag} · {getSemesterLabel(draft.semester)} · {getAcademicResourceTypeLabel(draft.resourceType)}
                    {draft.contributorName ? ` · مقترَح من: ${draft.contributorName}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {draft.url && (
                    <a
                      href={draft.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>معاينة</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleApproveSuggestion(draft)}
                    className="min-h-[34px] inline-flex items-center gap-1 px-3 rounded-lg bg-[#047857] text-white text-[11px] font-bold hover:bg-[#065F46]"
                  >
                    <Check className="w-3 h-3" />
                    <span>اعتماد ونشر</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteItem(draft)}
                    aria-label={`حذف مقترح ${draft.title}`}
                    className="p-2 rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Structured Filters */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالمقرر أو الرمز أو الملخص..."
            aria-label="بحث في بنك المقررات"
            className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0B1120] pr-9 pl-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
        </div>
        <select
          aria-label="تصفية حسب القسم"
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
        >
          <option value="all">جميع الأقسام</option>
          {availableDepts.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
        <select
          aria-label="تصفية حسب الفصل الدراسي"
          value={selectedSemester}
          onChange={(e) => setSelectedSemester(e.target.value)}
          className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
        >
          <option value="all">كل الفصول الدراسية</option>
          {ACADEMIC_SEMESTERS.map((sem) => (
            <option key={sem.value} value={sem.value}>
              {sem.label}
            </option>
          ))}
        </select>
        <select
          aria-label="تصفية حسب نوع المحتوى"
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value as 'all' | AcademicResourceType)}
          className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
        >
          <option value="all">كل أنواع المصادر</option>
          {ACADEMIC_RESOURCE_TYPES.map((rt) => (
            <option key={rt.value} value={rt.value}>
              {rt.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#3A1219] p-4 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] animate-pulse"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center space-y-3">
          <BookMarked className="w-8 h-8 mx-auto text-[#0369A1] dark:text-[#38BDF8] opacity-75" />
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {items.length === 0
              ? 'بنك المقررات جاهز لأول مساهمة'
              : 'لا توجد مصادر مطابقة للتصفية الحالية'}
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto leading-relaxed">
            {items.length === 0
              ? 'يمكن لأي طالب اقتراح ملخص أو أسئلة امتحانات سابقة لتعتمدها اللجنة العلمية وتصبح متاحة للجميع مجاناً.'
              : 'جرّب مسح كلمات البحث أو تغيير القسم والفصل الدراسي.'}
          </p>
          {items.length === 0 && (
            <button
              type="button"
              onClick={handleOpenAddForm}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{canManageResources ? 'إضافة أول مصدر' : 'اقترح أول مصدر'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  <span className="font-bold text-[#0369A1] dark:text-[#38BDF8]">
                    {item.categoryTag}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{getSemesterLabel(item.semester)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{getAcademicResourceTypeLabel(item.resourceType)}</span>
                </div>
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                  {item.title}
                  {item.courseCode && (
                    <span className="mr-2 font-mono-tabular text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      ({item.courseCode})
                    </span>
                  )}
                </h2>
                {item.notes && (
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    {item.notes}
                  </p>
                )}
                {item.contributorName && (
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    مساهمة: {item.contributorName}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959] text-[11px]">
                <div className="flex items-center gap-2">
                  {item.url && !reportedIds[item.id] && (
                    <button
                      type="button"
                      onClick={() => void handleReportBrokenLink(item)}
                      className="inline-flex items-center gap-1 text-[#64748B] dark:text-[#94A3B8] hover:text-[#B45309] dark:hover:text-[#FBBF24]"
                    >
                      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                      <span>إبلاغ عن رابط</span>
                    </button>
                  )}
                  {reportedIds[item.id] && (
                    <span className="text-[#047857] dark:text-[#34D399] font-semibold">
                      تم الإبلاغ
                    </span>
                  )}
                  {canManageResources && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteItem(item)}
                      aria-label={`حذف ${item.title}`}
                      className="p-1.5 rounded text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white font-bold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] whitespace-nowrap"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>فتح المصدر</span>
                  </a>
                ) : (
                  <span className="text-[#64748B]">مرجع بدون رابط</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
