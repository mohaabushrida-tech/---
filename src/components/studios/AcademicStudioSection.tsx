import {
  BookMarked,
  Calendar,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileText,
  GraduationCap,
  Lightbulb,
  Plus,
  RefreshCw,
  ThumbsUp,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createCommitteeResource,
  deleteCommitteeResource,
  fetchCommitteeResources,
} from '../../services/domain/committeeWorkspaceService';
import {
  createStudioRecord,
  deleteStudioRecord,
  fetchStudioRecords,
  reviewCommitteeResource,
  upvoteStudioRecord,
} from '../../services/domain/studiosService';
import type {
  AcademicEvent,
  AcademicResourceType,
  CommitteeResourceItem,
  CommitteeResourceStatus,
  NavSection,
  StudioRecord,
  StudioRecordType,
  UserRole,
} from '../../types/itsu';
import {
  ACADEMIC_RESOURCE_TYPES,
  ACADEMIC_SEMESTERS,
  getAcademicResourceTypeLabel,
  getResourceStatusLabel,
  getSemesterLabel,
  isValidHttpsUrl,
} from '../../utils/committeeTools';
import { formatFirestoreUiError } from '../../utils/errorMessages';
import { canUseAdvancedStudioTools } from '../../utils/studioCore';
import { getVisibleStudioSubTools } from '../../utils/studioNav';
import { CommitteeEmblem } from '../CommitteeEmblem';
import { SectionVisualBanner } from '../SectionVisualBanner';
import { useToast } from '../ToastProvider';
import { StudioCrossRequestModal } from './StudioCrossRequestModal';
import { StudioPrintExportBar } from './StudioPrintExportBar';

type AcademicTab = 'courses' | 'past_exams' | 'sessions' | 'review_queue';

interface AcademicStudioSectionProps {
  events: AcademicEvent[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  memberToolAccess?: Record<string, string[]>;
  requestedTab?: string;
  onNavigate: (section: NavSection) => void;
  onRequireAuth: () => void;
}

export function AcademicStudioSection({
  events,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  memberToolAccess,
  requestedTab,
  onNavigate,
  onRequireAuth,
}: AcademicStudioSectionProps) {
  const toast = useToast();
  const isAdvanced = canUseAdvancedStudioTools({
    studioId: 'academic',
    role: userRole,
    userCommitteeId,
  });

  const allowedToolIds = useMemo(
    () =>
      new Set(
        getVisibleStudioSubTools({
          studioId: 'academic',
          isAdvanced,
          memberUid: userUid,
          memberToolAccess,
        }).map((item) => item.id)
      ),
    [isAdvanced, userUid, memberToolAccess]
  );

  const [activeTab, setActiveTab] = useState<AcademicTab>('courses');
  useEffect(() => {
    const valid: AcademicTab[] = ['courses', 'past_exams', 'sessions', 'review_queue'];
    if (requestedTab && valid.includes(requestedTab as AcademicTab) && allowedToolIds.has(requestedTab)) {
      setActiveTab(requestedTab as AcademicTab);
    }
  }, [requestedTab, allowedToolIds]);

  useEffect(() => {
    if (allowedToolIds.size === 0) return;
    if (!allowedToolIds.has(activeTab)) {
      const firstAllowed = (['courses', 'past_exams', 'sessions', 'review_queue'] as AcademicTab[]).find((id) =>
        allowedToolIds.has(id)
      );
      if (firstAllowed) setActiveTab(firstAllowed);
    }
  }, [allowedToolIds, activeTab]);
  const [resources, setResources] = useState<CommitteeResourceItem[]>([]);
  const [records, setRecords] = useState<StudioRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Add form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [semester, setSemester] = useState('general');
  const [resType, setResType] = useState<AcademicResourceType>('summary');
  const [subtitle, setSubtitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [details, setDetails] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!userUid) return;
    setLoading(true);
    try {
      const [res, recs] = await Promise.all([
        fetchCommitteeResources('academic'),
        fetchStudioRecords('academic'),
      ]);
      setResources(res);
      setRecords(recs);
    } catch (err) {
      toast.error('تعذر تحميل الاستوديو العلمي', formatFirestoreUiError(err, 'حاول لاحقاً.'));
    } finally {
      setLoading(false);
    }
  }, [userUid, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const tabRecordMap: Partial<Record<AcademicTab, StudioRecordType>> = {
    past_exams: 'past_exam',
    sessions: 'review_session',
  };

  const pendingReviewItems = useMemo(
    () => resources.filter((r) => r.status === 'planning' || r.status === 'revision'),
    [resources]
  );

  const filteredResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resources.filter((r) => {
      if (semesterFilter !== 'all' && r.semester !== semesterFilter) return false;
      if (q && !`${r.title} ${r.categoryTag} ${r.courseCode ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [resources, searchQuery, semesterFilter]);

  const activeRecordType = tabRecordMap[activeTab];
  const filteredRecords = useMemo(() => {
    if (!activeRecordType) return [];
    const q = searchQuery.trim().toLowerCase();
    return records
      .filter((r) => r.recordType === activeRecordType)
      .filter((r) => !q || `${r.title} ${r.category ?? ''} ${r.subtitle ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) =>
        activeRecordType === 'topic_demand'
          ? (b.voteCount ?? 0) - (a.voteCount ?? 0)
          : b.createdAt.localeCompare(a.createdAt)
      );
  }, [records, activeRecordType, searchQuery]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid) return;
    if (title.trim().length < 3) {
      toast.error('أدخل عنواناً واضحاً', 'يجب أن لا يقل العنوان عن 3 أحرف.');
      return;
    }
    if (linkUrl.trim() && !isValidHttpsUrl(linkUrl)) {
      toast.error('رابط غير صالح', 'يجب أن يبدأ الرابط بـ https://');
      return;
    }
    setSaving(true);
    try {
      if (activeTab === 'courses') {
        await createCommitteeResource({
          committeeId: 'academic',
          committeeName: 'اللجنة العلمية والأكاديمية',
          kind: 'academic_resource',
          title,
          categoryTag: category.trim() || 'الاتجاه العام',
          semester,
          resourceType: resType,
          url: linkUrl.trim() || undefined,
          notes: details.trim() || undefined,
          status: isAdvanced ? 'published' : 'planning',
          authorUid: userUid,
          authorName: userName || 'عضو اللجنة العلمية',
        });
      } else if (activeRecordType) {
        await createStudioRecord({
          studioId: 'academic',
          recordType: activeRecordType,
          title,
          category: category.trim() || undefined,
          subtitle: subtitle.trim() || undefined,
          eventDate: eventDate.trim() || undefined,
          linkUrl: linkUrl.trim() || undefined,
          details: details.trim() || undefined,
          voteCount: activeRecordType === 'topic_demand' ? 1 : undefined,
          status: 'active',
          authorUid: userUid,
          authorName: userName || 'عضو اللجنة العلمية',
        });
      }
      setTitle('');
      setCategory('');
      setSubtitle('');
      setEventDate('');
      setLinkUrl('');
      setDetails('');
      setShowForm(false);
      toast.success(
        activeTab === 'courses' && !isAdvanced
          ? 'تم إرسال الملخص للمراجعة'
          : 'تم الحفظ في الاستوديو العلمي'
      );
      await load();
    } catch (err) {
      toast.error('تعذر الحفظ', formatFirestoreUiError(err, 'تحقق من البيانات والصلاحيات.'));
    } finally {
      setSaving(false);
    }
  };

  const handleReviewDecision = async (item: CommitteeResourceItem, nextStatus: CommitteeResourceStatus) => {
    try {
      await reviewCommitteeResource(item.id, nextStatus, reviewNotes[item.id]);
      toast.success('تم تحديث حالة المراجعة', getResourceStatusLabel(nextStatus));
      await load();
    } catch (err) {
      toast.error('تعذر الاعتماد', formatFirestoreUiError(err, 'تأكد من صلاحيات القيادة.'));
    }
  };

  if (!userUid) {
    return (
      <div className="space-y-6">
        <SectionVisualBanner section="studio_academic" icon={BookMarked} />
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center space-y-4">
          <div className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            سجّل دخولك للوصول إلى الاستوديو العلمي والأكاديمي
          </div>
          <button
            type="button"
            onClick={onRequireAuth}
            className="min-h-[44px] px-5 rounded-lg bg-[#047857] text-white text-sm font-bold"
          >
            تسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  const tabs: { id: AcademicTab; label: string; Icon: typeof BookMarked; advancedOnly?: boolean }[] = [
    { id: 'courses', label: 'بنك المقررات', Icon: BookMarked },
    { id: 'past_exams', label: 'الامتحانات السابقة', Icon: FileText },
    { id: 'sessions', label: 'جلسات المراجعة', Icon: Calendar },
    { id: 'review_queue', label: `اعتماد المحتوى (${pendingReviewItems.length})`, Icon: CheckCircle2, advancedOnly: true },
  ];

  const visibleTabs = tabs.filter((t) => (!t.advancedOnly || isAdvanced) && allowedToolIds.has(t.id));

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="studio_academic"
        icon={BookMarked}
        rightSlot={
          <StudioPrintExportBar
            documentTitle="دليل وتقرير الاستوديو العلمي والأكاديمي"
            committeeLabel="اللجنة العلمية والأكاديمية · ITSU"
            accentHex="#047857"
            sections={[
              {
                heading: 'بنك المقررات والملخصات',
                table: {
                  headers: ['المقرر / العنوان', 'القسم', 'الفصل', 'النوع', 'الحالة'],
                  rows: resources.map((r) => [
                    r.title,
                    r.categoryTag,
                    getSemesterLabel(r.semester),
                    getAcademicResourceTypeLabel(r.resourceType),
                    getResourceStatusLabel(r.status),
                  ]),
                },
              },
            ]}
            csvFilename="itsu-academic-studio"
            csvHeaders={['العنوان', 'التصنيف', 'الفصل', 'الحالة', 'الرابط']}
            csvRows={resources.map((r) => [
              r.title,
              r.categoryTag,
              getSemesterLabel(r.semester),
              getResourceStatusLabel(r.status),
              r.url ?? '',
            ])}
            onOpenRequest={() => setReqModalOpen(true)}
            requestLabel="طلب تصميم إعلان مراجعة"
          />
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-white/90">
          <div className="flex items-center gap-2.5">
            <CommitteeEmblem committeeId="academic" committeeName="اللجنة العلمية" size={30} />
            <span className="font-semibold">
              {resources.length} مصدر مقرّر · {pendingReviewItems.length} بانتظار المراجعة · {records.length} سجل إرشادي
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('resources')}
            className="min-h-[34px] inline-flex items-center gap-1 px-3 rounded-lg bg-white text-[#047857] text-xs font-bold whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>معاينة مكتبة الطلبة</span>
          </button>
        </div>
      </SectionVisualBanner>

      {/* Calm Emerald Library Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#A7F3D0] dark:border-[#165948]">
        <div className="flex flex-wrap items-center gap-1.5">
          {visibleTabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setShowForm(false);
              }}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === id
                  ? 'bg-[#047857] text-white'
                  : 'bg-[#ECFDF5] dark:bg-[#0A2922] text-[#064E3B] dark:text-[#A7F3D0] border border-[#A7F3D0] dark:border-[#165948] hover:border-[#047857]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث بالمقرر أو القسم أو العنوان..."
          className="min-h-[38px] w-full lg:w-64 rounded-lg border border-[#A7F3D0] dark:border-[#165948] bg-white dark:bg-[#0A2922] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
        />
      </div>

      {visibleTabs.length === 0 ? (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#A7F3D0] dark:border-[#165948] rounded-xl p-8 text-center space-y-2">
          <div className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            لا توجد أدوات مفتوحة لحسابك حالياً
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            يمكن لرئيس اللجنة العلمية فتح الأدوات المطلوبة لحسابك من صفحة «فريق لجنتي».
          </p>
        </div>
      ) : activeTab === 'review_queue' && isAdvanced ? (
        <section className="bg-white dark:bg-[#0E1C2F] border border-[#A7F3D0] dark:border-[#165948] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              طابور مراجعة واعتماد الملخصات والمصادر
            </h2>
            <button
              type="button"
              onClick={() => void load()}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>
          </div>
          {pendingReviewItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
              لا توجد مصادر أو مقترحات بانتظار المراجعة حالياً.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
              {pendingReviewItems.map((item) => (
                <article key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-[#047857] dark:text-[#34D399] font-semibold">
                      {item.categoryTag} · {getSemesterLabel(item.semester)} · {getResourceStatusLabel(item.status)}
                    </div>
                    <span className="text-[11px] text-[#64748B]">بواسطة: {item.authorName}</span>
                  </div>
                  <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">{item.title}</div>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>معاينة الملف قبل الاعتماد</span>
                    </a>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={reviewNotes[item.id] ?? item.reviewNote ?? ''}
                      onChange={(e) => setReviewNotes((p) => ({ ...p, [item.id]: e.target.value }))}
                      placeholder="ملاحظة المراجع للطالب أو الكاتب..."
                      className="flex-1 min-w-[180px] min-h-[36px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleReviewDecision(item, 'published')}
                      className="min-h-[36px] px-3.5 rounded-lg bg-[#047857] text-white font-bold"
                    >
                      اعتماد ونشر
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReviewDecision(item, 'revision')}
                      className="min-h-[36px] px-3.5 rounded-lg border border-[#F59E0B]/50 bg-[#FFFBEB] dark:bg-[#2B1F0A] text-[#B45309] dark:text-[#FBBF24] font-bold"
                    >
                      طلب تعديل
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#165948] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {activeTab === 'courses' && (
                <select
                  aria-label="تصفية حسب الفصل"
                  value={semesterFilter}
                  onChange={(e) => setSemesterFilter(e.target.value)}
                  className="min-h-[38px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2.5 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  <option value="all">كل الفصول</option>
                  {ACADEMIC_SEMESTERS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => setShowForm((p) => !p)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showForm ? 'إغلاق' : 'إضافة جديد'}</span>
              </button>
            </div>
          </div>

          {showForm && (
            <form
              onSubmit={(e) => void handleSave(e)}
              className="rounded-lg bg-[#ECFDF5]/70 dark:bg-[#0A2922] border border-[#A7F3D0] dark:border-[#165948] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
            >
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  activeTab === 'past_exams'
                    ? 'اسم المقرر والسنة (مثال: هياكل البيانات 2025) *'
                    : 'العنوان *'
                }
                className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="القسم أو التخصص (مثال: علوم الحاسوب)"
                className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
              />
              {activeTab === 'courses' ? (
                <>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    {ACADEMIC_SEMESTERS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={resType}
                    onChange={(e) => setResType(e.target.value as AcademicResourceType)}
                    className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    {ACADEMIC_RESOURCE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder={
                      activeTab === 'past_exams'
                        ? 'اسم أستاذ المقرر'
                        : activeTab === 'sessions'
                          ? 'الميسّر / القاعة'
                          : 'وسم مساعد أو مرحلة'
                    }
                    className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </>
              )}
              <input
                type="url"
                dir="ltr"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://... (رابط الملف أو المرجع)"
                className="sm:col-span-2 min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <textarea
                rows={2}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="تفاصيل إضافية أو نصائح عملية..."
                className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 py-2 text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] px-5 rounded-lg bg-[#047857] text-white font-bold disabled:opacity-50"
                >
                  {saving ? 'جارٍ الحفظ...' : 'حفظ'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'courses' ? (
            filteredResources.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                لا توجد مقررات أو ملخصات مطابقة حالياً.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {filteredResources.map((r) => (
                  <article
                    key={r.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex flex-wrap gap-x-2">
                        <span className="font-semibold text-[#047857] dark:text-[#34D399]">{r.categoryTag}</span>
                        <span aria-hidden="true">·</span>
                        <span>{getSemesterLabel(r.semester)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{getAcademicResourceTypeLabel(r.resourceType)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{getResourceStatusLabel(r.status)}</span>
                      </div>
                      <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">{r.title}</div>
                      {r.reviewNote && (
                        <div className="text-[11px] text-[#B45309] dark:text-[#FBBF24]">
                          ملاحظة المراجعة: {r.reviewNote}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {r.url && (
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#047857] dark:text-[#34D399]"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>فتح</span>
                        </a>
                      )}
                      {isAdvanced && (
                        <button
                          type="button"
                          onClick={() => void deleteCommitteeResource(r.id).then(load)}
                          aria-label={`حذف ${r.title}`}
                          className="p-2 rounded text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : filteredRecords.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
              لا توجد عناصر مضافة في هذا القسم بعد.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
              {filteredRecords.map((rec) => (
                <article
                  key={rec.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {rec.category && (
                        <span className="font-semibold text-[#047857] dark:text-[#34D399]">{rec.category}</span>
                      )}
                      {rec.subtitle && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{rec.subtitle}</span>
                        </>
                      )}
                      {rec.eventDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{rec.eventDate}</span>
                        </>
                      )}
                    </div>
                    <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">{rec.title}</div>
                    {rec.details && <p className="text-[#475569] dark:text-[#CBD5E1]">{rec.details}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {rec.linkUrl && (
                      <a
                        href={rec.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#047857] dark:text-[#34D399]"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>فتح</span>
                      </a>
                    )}
                    {(isAdvanced || rec.authorUid === userUid) && (
                      <button
                        type="button"
                        onClick={() => void deleteStudioRecord(rec.id).then(load)}
                        aria-label={`حذف ${rec.title}`}
                        className="p-2 rounded text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <StudioCrossRequestModal
        open={reqModalOpen}
        fromCommitteeId="academic"
        fromCommitteeName="اللجنة العلمية والأكاديمية"
        defaultType="design_request"
        events={events}
        userUid={userUid}
        userName={userName || 'عضو اللجنة العلمية'}
        onClose={() => setReqModalOpen(false)}
      />
    </div>
  );
}
