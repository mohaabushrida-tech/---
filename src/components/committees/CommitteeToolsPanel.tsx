import {
  BookMarked,
  CalendarPlus,
  CheckSquare,
  Code2,
  ExternalLink,
  FileText,
  Handshake,
  Link2,
  Palette,
  Plus,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Square,
  Trash2,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  createCommitteeResource,
  createPrPartner,
  deleteCommitteeResource,
  deletePrPartner,
  fetchCommitteeResources,
  fetchPrPartners,
  updateCommitteeResourceStatus,
  updatePrPartnerStatus,
} from '../../services/domain/committeeWorkspaceService';
import type {
  AcademicResourceType,
  Committee,
  CommitteeResourceItem,
  CommitteeResourceKind,
  CommitteeResourceStatus,
  MediaStudioPrefill,
  MediaStudioTab,
  NavSection,
  NewsDraftPrefill,
  PrPartnerRecord,
  PrPartnerStatus,
  UserRole,
} from '../../types/itsu';
import {
  ACADEMIC_RESOURCE_TYPES,
  ACADEMIC_SEMESTERS,
  getAcademicResourceTypeLabel,
  getPrPartnerStatusLabel,
  getResourceKindLabel,
  getResourceStatusLabel,
  getSemesterLabel,
  isValidHttpsUrl,
  resolveCommitteeToolMode,
  validateCommitteeResourceInput,
  validatePrPartnerInput,
} from '../../utils/committeeTools';
import { formatFirestoreUiError } from '../../utils/errorMessages';
import { hasMinRole } from '../../utils/rbac';
import { useConfirm } from '../ConfirmDialog';
import { useToast } from '../ToastProvider';

interface CommitteeToolsPanelProps {
  committee: Committee;
  userUid: string;
  userName: string;
  userRole: UserRole;
  userCommitteeId?: string;
  onNavigate: (section: NavSection) => void;
  onOpenNewsDraft?: (prefill: NewsDraftPrefill) => void;
  onSelectMediaStudioTab?: (tab: MediaStudioTab, prefill?: MediaStudioPrefill) => void;
  onOpenMediaRequest?: () => void;
  onResourcesLoaded?: (items: CommitteeResourceItem[]) => void;
  onPartnersLoaded?: (items: PrPartnerRecord[]) => void;
}

const ACT_CHECKLIST_ITEMS = [
  { id: 'hall', label: 'حجز القاعة' },
  { id: 'audio', label: 'الصوتيات والعرض' },
  { id: 'media', label: 'التصوير والتوثيق' },
  { id: 'hospitality', label: 'الضيافة والتنظيم' },
  { id: 'qr', label: 'تجهيز ماسح الحضور QR' },
  { id: 'report', label: 'نشر تقرير الإنجاز' },
] as const;

export function CommitteeToolsPanel({
  committee,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  onNavigate,
  onOpenNewsDraft,
  onSelectMediaStudioTab,
  onOpenMediaRequest,
  onResourcesLoaded,
  onPartnersLoaded,
}: CommitteeToolsPanelProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const toolMode = resolveCommitteeToolMode(committee.id, committee.name);

  const isExecutiveOrAbove = hasMinRole(userRole, 'executive');
  const isCommitteeLeader =
    isExecutiveOrAbove ||
    (hasMinRole(userRole, 'committee_deputy') &&
      (!userCommitteeId ||
        userCommitteeId === committee.id ||
        committee.headUid === userUid ||
        committee.deputyHeadUid === userUid));
  const canAccessPrDirectory =
    toolMode === 'pr' &&
    (isExecutiveOrAbove ||
      (hasMinRole(userRole, 'committee_deputy') && userCommitteeId === 'pr'));

  const defaultKind: CommitteeResourceKind =
    toolMode === 'tech'
      ? 'tech_project'
      : toolMode === 'academic'
        ? 'academic_resource'
        : 'general_link';

  const [resources, setResources] = useState<CommitteeResourceItem[]>([]);
  const [partners, setPartners] = useState<PrPartnerRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Shared resource form (plus structured academic fields)
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resTag, setResTag] = useState('');
  const [resSemester, setResSemester] = useState('general');
  const [resType, setResType] = useState<AcademicResourceType>('summary');
  const [resNotes, setResNotes] = useState('');

  // PR Partner 4-field form
  const [orgName, setOrgName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [partnerNotes, setPartnerNotes] = useState('');

  // Instant QR generator for TECH committee
  const [qrInput, setQrInput] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);

  // ACT pre-event checklist (localStorage-only to avoid extra Firestore writes)
  const checklistStorageKey = `itsu_act_checklist_${committee.id}`;
  const [actChecklist, setActChecklist] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (toolMode !== 'activities') return;
    try {
      const raw = window.localStorage.getItem(checklistStorageKey);
      setActChecklist(raw ? (JSON.parse(raw) as Record<string, boolean>) : {});
    } catch {
      setActChecklist({});
    }
  }, [toolMode, checklistStorageKey]);

  const toggleChecklistItem = (id: string) => {
    setActChecklist((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(checklistStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const resetChecklist = () => {
    setActChecklist({});
    try {
      window.localStorage.removeItem(checklistStorageKey);
    } catch {
      // ignore storage errors
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const items = await fetchCommitteeResources(committee.id);
      setResources(items);
      onResourcesLoaded?.(items);
      if (canAccessPrDirectory) {
        const prList = await fetchPrPartners();
        setPartners(prList);
        onPartnersLoaded?.(prList);
      } else {
        setPartners([]);
        onPartnersLoaded?.([]);
      }
    } catch (err) {
      toast.error('تعذر تحميل أدوات اللجنة', formatFirestoreUiError(err, 'تعذر تحميل بيانات اللجنة حالياً.'));
    } finally {
      setLoading(false);
    }
  }, [committee.id, canAccessPrDirectory, onResourcesLoaded, onPartnersLoaded, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGenerateQr = async (e: FormEvent) => {
    e.preventDefault();
    setQrError(null);
    if (!isValidHttpsUrl(qrInput)) {
      setQrError('أدخل رابطاً آمناً يبدأ بـ https:// لتوليد رمز QR.');
      setQrDataUrl(null);
      return;
    }
    try {
      const url = await QRCode.toDataURL(qrInput.trim(), {
        width: 280,
        margin: 2,
        color: { dark: '#0F172A', light: '#FFFFFF' },
      });
      setQrDataUrl(url);
    } catch {
      setQrError('تعذر توليد رمز QR حالياً.');
    }
  };

  const handleAddResource = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateCommitteeResourceInput({
      title: resTitle,
      url: resUrl,
      categoryTag: resTag || (toolMode === 'academic' ? 'علوم الحاسوب' : 'عام'),
      notes: resNotes,
    });
    if (!check.valid) {
      toast.error('تحقق من الحقول', check.error ?? 'بيانات غير مكتملة.');
      return;
    }
    setSubmitting(true);
    try {
      await createCommitteeResource({
        committeeId: committee.id,
        committeeName: committee.name,
        kind: defaultKind,
        title: resTitle,
        url: check.cleanUrl,
        categoryTag: resTag.trim() || (toolMode === 'academic' ? 'الاتجاه العام' : 'عام'),
        semester: toolMode === 'academic' ? resSemester : undefined,
        resourceType: toolMode === 'academic' ? resType : undefined,
        status: defaultKind === 'academic_resource' ? 'published' : 'active',
        notes: resNotes,
        authorUid: userUid,
        authorName: userName || 'عضو اللجنة',
      });
      setResTitle('');
      setResUrl('');
      setResTag('');
      setResSemester('general');
      setResType('summary');
      setResNotes('');
      setShowAddForm(false);
      toast.success(
        'تم الحفظ',
        defaultKind === 'academic_resource'
          ? 'ظهر المصدر الآن في بنك المقررات والمصادر للطلبة.'
          : 'أُضيف السجل إلى مساحة اللجنة.'
      );
      await loadData();
    } catch (err) {
      toast.error('تعذر الإضافة', formatFirestoreUiError(err, 'تعذر حفظ السجل الجديد حالياً.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddPartner = async (e: FormEvent) => {
    e.preventDefault();
    const check = validatePrPartnerInput({
      orgName,
      contactName,
      contactInfo,
      notes: partnerNotes,
    });
    if (!check.valid) {
      toast.error('تحقق من الحقول', check.error ?? 'بيانات غير مكتملة.');
      return;
    }
    setSubmitting(true);
    try {
      await createPrPartner({
        orgName,
        contactName,
        contactInfo,
        status: 'new',
        notes: partnerNotes,
        authorUid: userUid,
        authorName: userName || 'فريق العلاقات',
      });
      setOrgName('');
      setContactName('');
      setContactInfo('');
      setPartnerNotes('');
      setShowAddForm(false);
      toast.success('تم حفظ الشريك', 'البيانات محفوظة بسرية لقيادة العلاقات العامة والرئاسة فقط.');
      await loadData();
    } catch (err) {
      toast.error('تعذر الحفظ', formatFirestoreUiError(err, 'تعذر حفظ جهة التواصل حالياً.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteResource = async (item: CommitteeResourceItem) => {
    const ok = await confirm({
      title: 'حذف السجل',
      message: `هل تريد حذف «${item.title}» من مساحة اللجنة؟`,
      confirmLabel: 'حذف',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteCommitteeResource(item.id);
      toast.success('تم الحذف');
      await loadData();
    } catch (err) {
      toast.error('تعذر الحذف', formatFirestoreUiError(err, 'تعذر حذف السجل حالياً.'));
    }
  };

  const handleDeletePartner = async (partner: PrPartnerRecord) => {
    const ok = await confirm({
      title: 'حذف جهة التواصل',
      message: `هل تريد حذف «${partner.orgName}» من دليل الشركاء السري؟`,
      confirmLabel: 'حذف',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deletePrPartner(partner.id);
      toast.success('تم الحذف');
      await loadData();
    } catch (err) {
      toast.error('تعذر الحذف', formatFirestoreUiError(err, 'تعذر حذف جهة التواصل حالياً.'));
    }
  };

  const heading =
    toolMode === 'tech'
      ? 'مشاريع اللجنة التقنية وأدواتها'
      : toolMode === 'academic'
        ? 'مصادر ومقررات اللجنة الأكاديمية'
        : toolMode === 'pr'
          ? 'دليل الشركاء والرعاة (سري)'
          : toolMode === 'activities'
            ? 'مركز تنظيم الأنشطة والمصادر'
            : toolMode === 'media'
              ? 'روابط وأدوات استوديو الإعلام'
              : 'موارد وروابط اللجنة';

  return (
    <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
        <div className="flex items-center gap-2.5">
          {toolMode === 'tech' && <Code2 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />}
          {toolMode === 'academic' && <BookMarked className="w-4 h-4 text-[#047857] dark:text-[#34D399]" />}
          {toolMode === 'pr' && <Handshake className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />}
          {toolMode === 'activities' && <CalendarPlus className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" />}
          {toolMode === 'media' && <Palette className="w-4 h-4 text-[#7C3AED] dark:text-[#C4B5FD]" />}
          {['presidency', 'general'].includes(toolMode) && (
            <Link2 className="w-4 h-4 text-[#0369A1] dark:text-[#38BDF8]" />
          )}
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {heading}
            </h2>
            {toolMode === 'academic' && (
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                تظهر المصادر المنشورة تلقائياً لجميع طلبة الكلية في قسم «مكتبة المصادر».
              </p>
            )}
            {toolMode === 'pr' && (
              <p className="text-[11px] text-[#0F766E] dark:text-[#2DD4BF]">
                بيانات التواصل معزولة ولا تظهر إلا لقيادة العلاقات العامة ورئاسة الاتحاد.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>

          {toolMode === 'academic' && (
            <button
              type="button"
              onClick={() => onNavigate('resources')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#047857]/35 bg-[#ECFDF5] dark:bg-[#064E3B]/30 text-[#047857] dark:text-[#34D399] text-xs font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>فتح بنك المقررات</span>
            </button>
          )}

          {toolMode === 'media' && onSelectMediaStudioTab && (
            <button
              type="button"
              onClick={() => onSelectMediaStudioTab('gallery')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#7C3AED] text-white text-xs font-bold hover:bg-[#6D28D9]"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>فتح استوديو الإعلام</span>
            </button>
          )}

          {toolMode === 'pr' && (
            <button
              type="button"
              onClick={() => onNavigate('official_templates')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#0F766E]/35 bg-[#F0FDFA] dark:bg-[#0A2B2A] text-[#0F766E] dark:text-[#2DD4BF] text-xs font-bold"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>قوالب الدعوات الرسمية</span>
            </button>
          )}

          {toolMode === 'activities' && onOpenMediaRequest && (
            <button
              type="button"
              onClick={onOpenMediaRequest}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#DDD6FE] dark:border-[#4C1D95] bg-[#F5F3FF] dark:bg-[#231942] text-[#6D28D9] dark:text-[#C4B5FD] text-xs font-bold"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>طلب تصميم من الإعلام</span>
            </button>
          )}

          {toolMode === 'activities' && onOpenNewsDraft && (
            <button
              type="button"
              onClick={() =>
                onOpenNewsDraft({
                  title: 'تقرير إنجاز فعالية جديدة',
                  summary: 'ملخص أبرز المخرجات ومشاركة طلبة الكلية.',
                  body: 'نفذت لجنة الأنشطة والفعاليات فعالية جديدة ضمن خطة الفصل الدراسي.\n\nأبرز النتائج:\n- ',
                  category: 'تقرير إنجاز',
                  committeeId: committee.id,
                })
              }
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#B45309]/35 bg-[#FFFBEB] dark:bg-[#2E210A] text-[#B45309] dark:text-[#FBBF24] text-xs font-bold"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>مسودة تقرير إنجاز</span>
            </button>
          )}

          {(toolMode === 'pr' ? canAccessPrDirectory : isCommitteeLeader) && (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-bold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {showAddForm
                  ? 'إغلاق النموذج'
                  : toolMode === 'pr'
                    ? 'إضافة شريك'
                    : toolMode === 'tech'
                      ? 'إضافة مشروع'
                      : toolMode === 'academic'
                        ? 'إضافة مصدر'
                        : 'إضافة رابط'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Add Form (strictly 3-4 lean fields) */}
      {showAddForm && toolMode === 'pr' && canAccessPrDirectory && (
        <form
          onSubmit={(e) => void handleAddPartner(e)}
          className="rounded-xl border border-[#99F6E4] dark:border-[#165753] bg-[#F0FDFA]/70 dark:bg-[#0A2B2A]/40 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <input
            type="text"
            required
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="اسم الجهة أو الشركة *"
            className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="اسم مسؤول التواصل *"
            className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <input
            type="text"
            required
            value={contactInfo}
            onChange={(e) => setContactInfo(e.target.value)}
            placeholder="رقم الهاتف أو البريد الرسمي *"
            className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <input
            type="text"
            value={partnerNotes}
            onChange={(e) => setPartnerNotes(e.target.value)}
            placeholder="ملاحظة مختصرة (اختياري)"
            className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] px-5 rounded-lg bg-[#0F766E] text-white text-xs font-bold hover:bg-[#115E59] disabled:opacity-50"
            >
              {submitting ? 'جارٍ الحفظ...' : 'حفظ جهة التواصل'}
            </button>
          </div>
        </form>
      )}

      {showAddForm && toolMode !== 'pr' && isCommitteeLeader && (
        <form
          onSubmit={(e) => void handleAddResource(e)}
          className="rounded-xl border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#102238] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <input
            type="text"
            required
            value={resTitle}
            onChange={(e) => setResTitle(e.target.value)}
            placeholder={
              toolMode === 'tech'
                ? 'اسم المشروع أو الأداة *'
                : toolMode === 'academic'
                  ? 'اسم المقرر أو الملخص *'
                  : 'عنوان الرابط أو المرجع *'
            }
            className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <input
            type="text"
            required
            value={resTag}
            onChange={(e) => setResTag(e.target.value)}
            placeholder={
              toolMode === 'academic'
                ? 'القسم / الفصل (مثال: علوم الحاسوب - ف4) *'
                : 'التصنيف المختصر (مثال: ويب، إرشاد) *'
            }
            className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <input
            type="url"
            dir="ltr"
            value={resUrl}
            onChange={(e) => setResUrl(e.target.value)}
            placeholder="https://... (رابط آمن اختياري)"
            className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <input
            type="text"
            value={resNotes}
            onChange={(e) => setResNotes(e.target.value)}
            placeholder="وصف مختصر (اختياري)"
            className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          {toolMode === 'academic' && (
            <>
              <select
                aria-label="الفصل الدراسي"
                value={resSemester}
                onChange={(e) => setResSemester(e.target.value)}
                className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {ACADEMIC_SEMESTERS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="نوع المصدر"
                value={resType}
                onChange={(e) => setResType(e.target.value as AcademicResourceType)}
                className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {ACADEMIC_RESOURCE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </>
          )}
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] px-5 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46] disabled:opacity-50"
            >
              {submitting ? 'جارٍ الحفظ...' : 'حفظ في مساحة اللجنة'}
            </button>
          </div>
        </form>
      )}

      {/* PR Partners Isolated View */}
      {toolMode === 'pr' ? (
        !canAccessPrDirectory ? (
          <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] p-5 flex items-start gap-3 text-xs text-[#475569] dark:text-[#CBD5E1]">
            <ShieldAlert className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
            <span>
              دليل الشركاء وجهات الاتصال محصور لقيادة لجنة العلاقات العامة ورئاسة الاتحاد لحماية بيانات الشركاء.
            </span>
          </div>
        ) : partners.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
            {loading ? 'جارٍ تحميل دليل الشركاء...' : 'لا توجد جهات اتصال مسجلة بعد. ابدأ بإضافة أول شريك أو راعٍ محتمل.'}
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
            {partners.map((partner) => (
              <div
                key={partner.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {partner.orgName}
                    <span className="mr-2 font-normal text-[#475569] dark:text-[#94A3B8]">
                      · {partner.contactName}
                    </span>
                  </div>
                  <div className="font-mono-tabular text-[11px] text-[#0F766E] dark:text-[#2DD4BF]">
                    {partner.contactInfo}
                  </div>
                  {partner.notes && (
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{partner.notes}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label="حالة التواصل مع الشريك"
                    value={partner.status}
                    onChange={(e) => {
                      const next = e.target.value as PrPartnerStatus;
                      void updatePrPartnerStatus(partner.id, next)
                        .then(() => loadData())
                        .catch((err) => toast.error('تعذر التحديث', formatFirestoreUiError(err, 'تعذر تحديث حالة الشريك.')));
                    }}
                    className="min-h-[34px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-2 text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    {(['new', 'in_contact', 'confirmed'] as PrPartnerStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {getPrPartnerStatusLabel(st)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleDeletePartner(partner)}
                    aria-label={`حذف ${partner.orgName}`}
                    className="p-2 rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Shared Committee Resources List */
        resources.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
            {loading
              ? 'جارٍ التحميل...'
              : 'لا توجد سجلات مضافة بعد في مساحة هذه اللجنة. أضف أول رابط أو مورد مفيد للفريق.'}
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
            {resources.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    <span className="font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                      {item.categoryTag}
                    </span>
                    {item.semester && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{getSemesterLabel(item.semester)}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.resourceType
                        ? getAcademicResourceTypeLabel(item.resourceType)
                        : getResourceKindLabel(item.kind)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{getResourceStatusLabel(item.status)}</span>
                  </div>
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {item.title}
                  </div>
                  {item.notes && (
                    <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">{item.notes}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#133254]"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>فتح</span>
                    </a>
                  )}
                  {isCommitteeLeader && (
                    <>
                      <select
                        aria-label="تحديث حالة السجل"
                        value={item.status}
                        onChange={(e) => {
                          const next = e.target.value as CommitteeResourceStatus;
                          void updateCommitteeResourceStatus(item.id, next)
                            .then(() => loadData())
                            .catch((err) => toast.error('تعذر التحديث', formatFirestoreUiError(err, 'تعذر تحديث حالة السجل.')));
                        }}
                        className="min-h-[34px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-2 text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                      >
                        {(['planning', 'active', 'published'] as CommitteeResourceStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {getResourceStatusLabel(st)}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleDeleteResource(item)}
                        aria-label={`حذف ${item.title}`}
                        className="p-2 rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* TECH Instant PNG QR Generator */}
      {toolMode === 'tech' && (
        <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#203959] space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <QrCode className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>مولد رمز QR فوري للروابط (بدون تخزين على الخادم)</span>
          </div>
          <form onSubmit={(e) => void handleGenerateQr(e)} className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              dir="ltr"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="https://..."
              className="flex-1 min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-lg bg-[#0284C7] text-white text-xs font-bold hover:bg-[#0369A1] whitespace-nowrap"
            >
              توليد QR
            </button>
          </form>
          {qrError && (
            <p className="text-[11px] font-medium text-[#B91C1C] dark:text-[#FCA5A5]">{qrError}</p>
          )}
          {qrDataUrl && (
            <div className="flex items-center gap-4 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] p-3">
              <img src={qrDataUrl} alt="رمز QR للرابط" className="w-24 h-24 rounded-md bg-white p-1" />
              <div className="space-y-2 text-xs">
                <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">الرمز جاهز للطباعة أو النشر</div>
                <a
                  href={qrDataUrl}
                  download={`itsu-qr-${committee.id}.png`}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-[#0F172A] dark:bg-[#047857] text-white text-[11px] font-bold"
                >
                  تنزيل PNG
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ACT Committee Pre-Event Local Checklist */}
      {toolMode === 'activities' && (
        <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#203959] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <CheckSquare className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
              <span>قائمة التحقق السريعة قبل الفعالية</span>
              <span className="font-mono-tabular text-[11px] text-[#B45309] dark:text-[#FBBF24]">
                ({ACT_CHECKLIST_ITEMS.filter((i) => actChecklist[i.id]).length}/{ACT_CHECKLIST_ITEMS.length})
              </span>
            </div>
            <button
              type="button"
              onClick={resetChecklist}
              className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
            >
              تصفير القائمة
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ACT_CHECKLIST_ITEMS.map((item) => {
              const checked = Boolean(actChecklist[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleChecklistItem(item.id)}
                  aria-pressed={checked}
                  className={`min-h-[40px] flex items-center gap-2 px-3 rounded-lg border text-right text-xs font-semibold transition-colors ${
                    checked
                      ? 'border-[#A7F3D0] dark:border-[#155E4B] bg-[#ECFDF5] dark:bg-[#0B2922] text-[#047857] dark:text-[#34D399]'
                      : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[#334155] dark:text-[#CBD5E1] hover:border-[#B45309]/50'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Square className="w-4 h-4 shrink-0 opacity-60" aria-hidden="true" />
                  )}
                  <span className={checked ? 'line-through decoration-1' : ''}>{item.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            تُحفظ العلامات محلياً على جهازك لمتابعة جاهزية الفعالية القادمة بدون إثقال قاعدة البيانات.
          </p>
        </div>
      )}
    </section>
  );
}
