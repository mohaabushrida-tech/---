/**
 * بوابة الطلبة العامة · مكتبة المصادر والمقررات
 * أبرز الصادرات: AcademicResourcesSection
 */
import {
  AlertTriangle,
  BadgeCheck,
  BookMarked,
  ExternalLink,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createCommitteeResource,
  deleteCommitteeResource,
  dismissAcademicResourceBrokenLink,
  fetchAcademicTriageResources,
  fetchMyAcademicSuggestions,
  fetchPublicAcademicResources,
  reportAcademicResourceBrokenLink,
  resolveAcademicResourceBrokenLink,
  reviewAcademicResourceItem,
} from '../../core/services/domain/committeeWorkspaceService';
import { createNotificationBroadcast } from '../../core/services/operationsService';
import type {
  AcademicResourceType,
  Committee,
  CommitteeResourceItem,
  NavSection,
  UserRole,
} from '../../types/itsu';
import { matchesArabicSearch } from '../../utils/portal/arabicSearch';
import {
  ACADEMIC_RESOURCE_TYPES,
  ACADEMIC_SEMESTERS,
  extractUniqueCourses,
  extractUniqueInstructors,
  getAcademicResourceTypeLabel,
  getAcademicVerificationMeta,
  getSemesterLabel,
  splitAcademicTriageQueues,
  validateCommitteeResourceInput,
} from '../../utils/committees/committeeTools';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { hasMinRole } from '../../utils/rbac/rbac';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { AcademicTriagePanel } from './AcademicTriagePanel';
import { StudentSuggestionsTracker } from './StudentSuggestionsTracker';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';
import { useToast } from '../../core/ui/ToastProvider';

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
  const [triagePool, setTriagePool] = useState<CommitteeResourceItem[]>([]);
  const [mySuggestions, setMySuggestions] = useState<CommitteeResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Structured Course Bank Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedSemester, setSelectedSemester] = useState('all');
  const [selectedType, setSelectedType] = useState<'all' | AcademicResourceType>('all');
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [selectedInstructor, setSelectedInstructor] = useState('all');

  // Direct Add / Student Suggestion Form
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [categoryTag, setCategoryTag] = useState(departments[0] ?? 'الاتجاه العام');
  const [semester, setSemester] = useState('general');
  const [courseCode, setCourseCode] = useState('');
  const [instructorName, setInstructorName] = useState('');
  const [resourceType, setResourceType] = useState<AcademicResourceType>('summary');
  const [notes, setNotes] = useState('');
  const [markVerified, setMarkVerified] = useState(true);

  // Inline broken-link reporter state
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportNote, setReportNote] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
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
      const publicData = await fetchPublicAcademicResources();
      setItems(publicData);

      if (canManageResources) {
        const allAcademic = await fetchAcademicTriageResources();
        setTriagePool(allAcademic);
        setMySuggestions([]);
      } else if (userUid) {
        setTriagePool([]);
        try {
          const mine = await fetchMyAcademicSuggestions(userUid);
          setMySuggestions(mine);
        } catch {
          setMySuggestions([]);
        }
      } else {
        setTriagePool([]);
        setMySuggestions([]);
      }
    } catch {
      setError('تعذر تحميل مصادر بنك المقررات حالياً. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }, [canManageResources, userUid]);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  const triageQueues = useMemo(
    () => splitAcademicTriageQueues(triagePool),
    [triagePool]
  );

  const availableDepts = useMemo(() => {
    const tagSet = new Set<string>(departments);
    for (const item of items) {
      if (item.categoryTag.trim()) tagSet.add(item.categoryTag.trim());
    }
    return Array.from(tagSet);
  }, [departments, items]);

  const availableCourses = useMemo(() => extractUniqueCourses(items), [items]);
  const availableInstructors = useMemo(() => extractUniqueInstructors(items), [items]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedDept !== 'all' ||
    selectedSemester !== 'all' ||
    selectedType !== 'all' ||
    selectedCourse !== 'all' ||
    selectedInstructor !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedDept('all');
    setSelectedSemester('all');
    setSelectedType('all');
    setSelectedCourse('all');
    setSelectedInstructor('all');
  };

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
      const matchCourse =
        selectedCourse === 'all' ||
        (item.courseCode ?? '').trim().toUpperCase() === selectedCourse;
      const matchInstructor =
        selectedInstructor === 'all' ||
        (item.instructorName ?? '').trim() === selectedInstructor;
      const matchSearch = matchesArabicSearch(
        [
          item.title,
          item.categoryTag,
          item.courseCode ?? '',
          item.instructorName ?? '',
          item.notes ?? '',
          item.contributorName ?? '',
        ],
        searchQuery
      );
      return (
        matchDept &&
        matchSemester &&
        matchType &&
        matchCourse &&
        matchInstructor &&
        matchSearch
      );
    });
  }, [
    items,
    selectedDept,
    selectedSemester,
    selectedType,
    selectedCourse,
    selectedInstructor,
    searchQuery,
  ]);

  const resetForm = () => {
    setTitle('');
    setUrl('');
    setCategoryTag(departments[0] ?? 'الاتجاه العام');
    setSemester('general');
    setCourseCode('');
    setInstructorName('');
    setResourceType('summary');
    setNotes('');
    setMarkVerified(true);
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
      const shouldVerify = canManageResources && markVerified;
      await createCommitteeResource({
        committeeId: 'academic',
        committeeName: academicCommittee?.name ?? 'اللجنة العلمية والأكاديمية',
        kind: 'academic_resource',
        title,
        url: check.cleanUrl,
        categoryTag,
        semester,
        courseCode,
        instructorName,
        resourceType,
        contributorName: authorLabel,
        isStudentSuggestion: isSuggestion,
        status: canManageResources ? 'published' : 'planning',
        notes,
        academicallyReviewed: shouldVerify,
        reviewedByName: shouldVerify ? authorLabel : undefined,
        reviewedAt: shouldVerify ? new Date().toISOString() : undefined,
        authorUid: userUid,
        authorName: authorLabel,
      });
      resetForm();
      setFormOpen(false);
      toast.success(
        canManageResources ? 'تم نشر المصدر' : 'تم إرسال مقترحك للمراجعة',
        canManageResources
          ? 'ظهر المصدر الآن لجميع طلبة الكلية داخل بنك المقررات.'
          : 'يمكنك متابعة حالة مقترحك وملاحظات اللجنة العلمية من هذه الصفحة.'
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

  const reviewerLabel = userName?.trim() || 'اللجنة العلمية والأكاديمية';

  const handleApproveSuggestion = async (item: CommitteeResourceItem, note: string) => {
    try {
      await reviewAcademicResourceItem(item.id, {
        status: 'published',
        reviewNote: note,
        academicallyReviewed: true,
        reviewedByName: reviewerLabel,
      });
      toast.success('تم اعتماد وتوثيق المصدر', `أصبح «${item.title}» منشوراً ومراجعاً أكاديمياً.`);
      await loadResources();
    } catch (err) {
      toast.error('تعذر الاعتماد', formatFirestoreUiError(err, 'تعذر نشر هذا المقترح حالياً.'));
    }
  };

  const handleRequestRevision = async (item: CommitteeResourceItem, note: string) => {
    try {
      await reviewAcademicResourceItem(item.id, {
        status: 'revision',
        reviewNote:
          note.trim() || 'يرجى التحقق من اكتمال الملف أو وضوح عنوان المقرر وإعادة الإرسال.',
        academicallyReviewed: false,
        reviewedByName: reviewerLabel,
      });
      toast.success('تم إرسال طلب التعديل', 'ستظهر الملاحظة للطالب ضمن متابعة مقترحاته.');
      await loadResources();
    } catch (err) {
      toast.error('تعذر تحديث الحالة', formatFirestoreUiError(err, 'حاول مجدداً لاحقاً.'));
    }
  };

  const handleVerifyPublished = async (item: CommitteeResourceItem) => {
    try {
      await reviewAcademicResourceItem(item.id, {
        status: 'published',
        reviewNote: item.reviewNote,
        academicallyReviewed: true,
        reviewedByName: reviewerLabel,
      });
      toast.success('تم التوثيق الأكاديمي', `تم توثيق «${item.title}» كمصدر مراجَع أكاديمياً.`);
      await loadResources();
    } catch (err) {
      toast.error('تعذر التوثيق', formatFirestoreUiError(err, 'حاول مجدداً لاحقاً.'));
    }
  };

  const handleResolveBrokenLink = async (item: CommitteeResourceItem, newUrl: string) => {
    try {
      await resolveAcademicResourceBrokenLink(item.id, {
        newUrl,
        reviewedByName: reviewerLabel,
      });
      toast.success('تم تحديث الرابط وإغلاق البلاغ', `أصبح رابط «${item.title}» محدّثاً للطلبة.`);
      await loadResources();
    } catch (err) {
      toast.error('تعذر إصلاح الرابط', formatFirestoreUiError(err, 'تحقق من الرابط وحاول مجدداً.'));
    }
  };

  const handleDismissBrokenLink = async (item: CommitteeResourceItem) => {
    try {
      await dismissAcademicResourceBrokenLink(item.id, {
        reviewedByName: reviewerLabel,
      });
      toast.success('تم إغلاق البلاغ', 'تم التأكيد بأن الرابط الحالي يعمل بشكل سليم.');
      await loadResources();
    } catch (err) {
      toast.error('تعذر إغلاق البلاغ', formatFirestoreUiError(err, 'حاول مجدداً لاحقاً.'));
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

  const handleOpenReportBroken = (item: CommitteeResourceItem) => {
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (reportedIds[item.id] || item.brokenLinkFlag) return;
    setReportingId((prev) => (prev === item.id ? null : item.id));
    setReportNote('');
  };

  const handleSubmitBrokenReport = async (item: CommitteeResourceItem) => {
    if (!userUid) {
      onRequireAuth();
      return;
    }
    setReportBusy(true);
    try {
      await reportAcademicResourceBrokenLink(item.id, {
        note: reportNote,
        reporterUid: userUid,
      });
      // Notify academic committee non-blockingly so supervisors see the alert immediately.
      void createNotificationBroadcast({
        title: `بلاغ رابط يحتاج تحديثاً: ${item.title.slice(0, 60)}`,
        body: `أبلغ أحد الطلبة عن مشكلة في رابط المصدر «${item.title}» (${item.categoryTag} · ${getSemesterLabel(item.semester)})${reportNote.trim() ? `: ${reportNote.trim()}` : '.'}`,
        category: 'تنبيه أكاديمي',
        targetAudience: 'committee_members',
        committeeId: 'academic',
        committeeName: academicCommittee?.name ?? 'اللجنة العلمية والأكاديمية',
        authorUid: userUid,
        authorName: userName?.trim() || 'طالب بالكلية',
        isUrgent: false,
      }).catch(() => undefined);

      setReportedIds((prev) => ({ ...prev, [item.id]: true }));
      setReportingId(null);
      setReportNote('');
      toast.success('وصل البلاغ للجنة العلمية', 'سيظهر البلاغ في لوحة الفرز لتحديث الرابط بسرعة.');
      await loadResources();
    } catch (err) {
      toast.error('تعذر إرسال البلاغ', formatFirestoreUiError(err, 'حاول مرة أخرى لاحقاً.'));
    } finally {
      setReportBusy(false);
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
              <span>
                {formOpen
                  ? 'إغلاق النموذج'
                  : canManageResources
                    ? 'إضافة مصدر مباشرة'
                    : 'اقترح مصدراً'}
              </span>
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
                  ? 'سيُنشر المصدر مباشرة لجميع طلبة الكلية مصنفاً حسب القسم والفصل والمقرر وأستاذ المادة.'
                  : 'سيصل مقترحك لقائمة فرز اللجنة العلمية، ويمكنك متابعة حالته وملاحظاتها مباشرة من هذه الصفحة.'}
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
              <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">أستاذ المادة (اختياري)</span>
              <input
                type="text"
                maxLength={100}
                value={instructorName}
                onChange={(e) => setInstructorName(e.target.value)}
                placeholder="مثال: د. محمد علي"
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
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

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">وصف مختصر (اختياري)</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="يشمل حلول تمارين أو محاضرات من الأسبوع 1 إلى 6..."
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </label>
          </div>

          {canManageResources && (
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#047857] dark:text-[#34D399] cursor-pointer">
              <input
                type="checkbox"
                checked={markVerified}
                onChange={(e) => setMarkVerified(e.target.checked)}
                className="w-4 h-4 rounded border-[#CBD5E1] accent-[#047857]"
              />
              <span>توثيق كمصدر مراجَع أكاديمياً عند النشر</span>
            </label>
          )}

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

      {/* Academic Supervisor Quick Triage Panel (Suggestions + Broken Links) */}
      {canManageResources && (
        <AcademicTriagePanel
          pendingSuggestions={triageQueues.pendingSuggestions}
          brokenLinks={triageQueues.brokenLinks}
          onApprove={handleApproveSuggestion}
          onRequestRevision={handleRequestRevision}
          onDelete={handleDeleteItem}
          onResolveBrokenLink={handleResolveBrokenLink}
          onDismissBrokenLink={handleDismissBrokenLink}
          onValidationError={(t, m) => toast.error(t, m)}
        />
      )}

      {/* Student Personal Suggestion Follow-Up Loop */}
      {!canManageResources && userUid && mySuggestions.length > 0 && (
        <StudentSuggestionsTracker suggestions={mySuggestions} />
      )}

      {/* Structured Filters: Search, Dept, Semester, Type, Course Code, Instructor */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-3.5 sm:p-4 space-y-3">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          <div className="relative col-span-2 lg:col-span-1">
            <Search
              className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالمقرر أو الأستاذ أو الملخص..."
              aria-label="بحث في بنك المقررات"
              className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0B1120] pr-9 pl-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </div>
          <select
            aria-label="تصفية حسب القسم"
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="min-h-[42px] w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0B1120] px-2.5 sm:px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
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
            className="min-h-[42px] w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0B1120] px-2.5 sm:px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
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
            className="min-h-[42px] w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0B1120] px-2.5 sm:px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="all">كل أنواع المصادر</option>
            {ACADEMIC_RESOURCE_TYPES.map((rt) => (
              <option key={rt.value} value={rt.value}>
                {rt.label}
              </option>
            ))}
          </select>
          <select
            aria-label="تصفية حسب المادة أو رمز المقرر"
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="min-h-[42px] w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0B1120] px-2.5 sm:px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="all">كل المقررات</option>
            {availableCourses.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <select
            aria-label="تصفية حسب أستاذ المادة"
            value={selectedInstructor}
            onChange={(e) => setSelectedInstructor(e.target.value)}
            className="col-span-2 lg:col-span-1 min-h-[42px] w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0B1120] px-2.5 sm:px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="all">كل الأساتذة</option>
            {availableInstructors.map((inst) => (
              <option key={inst} value={inst}>
                {inst}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959] text-xs">
            <span className="text-[#475569] dark:text-[#94A3B8]">
              النتائج المطابقة:{' '}
              <strong className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">
                {filteredItems.length}
              </strong>{' '}
              من {items.length}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg text-[#0369A1] dark:text-[#38BDF8] font-bold hover:bg-[#F0F9FF] dark:hover:bg-[#132945]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>مسح الفلاتر</span>
            </button>
          </div>
        )}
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
              className="h-40 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] animate-pulse"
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
              : 'جرّب مسح كلمات البحث أو تغيير القسم والفصل والمقرر وأستاذ المادة.'}
          </p>
          {items.length === 0 ? (
            <button
              type="button"
              onClick={handleOpenAddForm}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{canManageResources ? 'إضافة أول مصدر' : 'اقترح أول مصدر'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط الفلاتر</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const verification = getAcademicVerificationMeta(item);
            const isBroken = item.brokenLinkFlag === true;
            const isReporting = reportingId === item.id;
            const alreadyReported = Boolean(reportedIds[item.id] || isBroken);

            return (
              <article
                key={item.id}
                className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors"
              >
                <div className="space-y-2">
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
                    {item.courseCode &&
                      !item.title.toUpperCase().includes(item.courseCode.trim().toUpperCase()) && (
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

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {item.instructorName && (
                      <>
                        <span>أستاذ المادة: {item.instructorName}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    {item.contributorName && (
                      <>
                        <span>مساهمة: {item.contributorName}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    {verification.isVerified ? (
                      <span
                        className="inline-flex items-center gap-1 font-bold text-[#047857] dark:text-[#34D399]"
                        title={
                          verification.reviewerName
                            ? `تمت المراجعة بواسطة: ${verification.reviewerName}`
                            : 'تمت مراجعته أكاديمياً من اللجنة العلمية'
                        }
                      >
                        <BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>مراجَع أكاديمياً</span>
                      </span>
                    ) : (
                      <span>{verification.label}</span>
                    )}
                    {verification.dateLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {verification.isVerified ? 'آخر مراجعة' : 'آخر تحديث'}:{' '}
                          {verification.dateLabel}
                        </span>
                      </>
                    )}
                  </div>

                  {isBroken && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>تم الإبلاغ عن الرابط وهو قيد المراجعة والتحديث.</span>
                    </div>
                  )}

                  {isReporting && (
                    <div className="pt-2 space-y-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                      <input
                        type="text"
                        maxLength={240}
                        value={reportNote}
                        onChange={(e) => setReportNote(e.target.value)}
                        placeholder="وصف المشكلة (اختياري): رابط يطلب إذن دخول، خطأ 404..."
                        aria-label={`ملاحظة البلاغ للمصدر ${item.title}`}
                        className="w-full min-h-[38px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-2.5 text-[11px] text-[#0F172A] dark:text-[#F1F5F9]"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setReportingId(null);
                            setReportNote('');
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]"
                        >
                          إلغاء
                        </button>
                        <button
                          type="button"
                          disabled={reportBusy}
                          onClick={() => void handleSubmitBrokenReport(item)}
                          className="min-h-[34px] px-3 rounded-lg bg-[#B45309] text-white text-[11px] font-bold hover:bg-[#92400E] disabled:opacity-50"
                        >
                          {reportBusy ? 'جارٍ الإرسال...' : 'تأكيد البلاغ'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959] text-[11px]">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.url && !alreadyReported && (
                      <button
                        type="button"
                        onClick={() => handleOpenReportBroken(item)}
                        className="min-h-[34px] inline-flex items-center gap-1 text-[#64748B] dark:text-[#94A3B8] hover:text-[#B45309] dark:hover:text-[#FBBF24]"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>إبلاغ عن رابط</span>
                      </button>
                    )}
                    {alreadyReported && (
                      <span className="text-[#047857] dark:text-[#34D399] font-semibold">
                        قيد المعالجة
                      </span>
                    )}
                    {canManageResources && !verification.isVerified && (
                      <button
                        type="button"
                        onClick={() => void handleVerifyPublished(item)}
                        className="min-h-[34px] inline-flex items-center gap-1 text-[#047857] dark:text-[#34D399] font-bold hover:underline"
                      >
                        <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>توثيق</span>
                      </button>
                    )}
                    {canManageResources && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteItem(item)}
                        aria-label={`حذف ${item.title}`}
                        className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white font-bold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>فتح المصدر</span>
                    </a>
                  ) : (
                    <span className="text-[#64748B]">مرجع بدون رابط</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
