import {
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  IdCard,
  Printer,
  QrCode,
  Search,
  ShieldAlert,
  Shirt,
  Signpost,
  Users,
} from 'lucide-react';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  verifyInitiativePassDirect,
  verifyMembershipCard,
} from '../services/itsuService';
import type {
  BrandIdentityConfig,
  CardVerification,
  Committee,
  CouncilProfile,
  CouncilTask,
  Initiative,
  InitiativePass,
  MemberDirectoryEntry,
  NavSection,
  RoleAssignment,
} from '../types/itsu';
import { triggerIsolatedPrint } from '../utils/printSystem';
import {
  getRoleLabel,
  normalizeStudentId,
  UNION_BYLAWS_ITEMS,
  VOLUNTEER_PROGRESSION_STEPS,
} from '../utils/rbac';
import { ApparelShowcase } from './ApparelShowcase';
import { CommitteeMarker } from './CommitteeMarker';
import { EmptyState } from './EmptyState';
import { ItsuLogo } from './ItsuBrand';
import { SignageStudioSection } from './SignageStudioSection';

interface UnionGuideSectionProps {
  committees: Committee[];
  councilProfiles: CouncilProfile[];
  tasks?: CouncilTask[];
  allRoles?: RoleAssignment[];
  memberDirectory?: MemberDirectoryEntry[];
  brandIdentity?: BrandIdentityConfig;
  departments: string[];
  initiatives: Initiative[];
  onNavigate: (section: NavSection) => void;
}

type GuideTab = 'directory' | 'bylaws' | 'visual_identity' | 'verifier';
type ShowcaseKind = 'apparel' | 'signage';

export function UnionGuideSection({
  committees,
  councilProfiles,
  tasks = [],
  allRoles = [],
  memberDirectory = [],
  brandIdentity,
  departments,
  initiatives,
  onNavigate,
}: UnionGuideSectionProps) {
  const bylawsPrintRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<GuideTab>('directory');
  const [showcaseKind, setShowcaseKind] = useState<ShowcaseKind>('apparel');
  const [searchQuery, setSearchQuery] = useState('');
  const [committeeFilter, setCommitteeFilter] = useState<string>('all');

  // Membership Card Verification State
  const [cardInput, setCardInput] = useState('');
  const [cardLoading, setCardLoading] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [cardResult, setCardResult] = useState<CardVerification | null | undefined>(undefined);

  // Initiative Pass Verification State
  const [passInitiativeId, setPassInitiativeId] = useState(initiatives[0]?.id ?? '');
  const [passStudentId, setPassStudentId] = useState('');
  const [passLoading, setPassLoading] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passResult, setPassResult] = useState<InitiativePass | null | undefined>(undefined);

  const activeCommittees = useMemo(
    () => committees.filter((c) => c.isActive !== false).slice().sort((a, b) => a.order - b.order),
    [committees]
  );

  const unifiedProfiles = useMemo(() => {
    const completedByUid = new Map<string, number>();
    const completedByName = new Map<string, number>();
    for (const t of tasks) {
      if (t.status !== 'completed') continue;
      if (t.assigneeUid) {
        completedByUid.set(t.assigneeUid, (completedByUid.get(t.assigneeUid) ?? 0) + 1);
      }
      const normalizedName = t.assigneeName.trim().toLowerCase();
      if (normalizedName) {
        completedByName.set(normalizedName, (completedByName.get(normalizedName) ?? 0) + 1);
      }
    }

    const resolveCompletedCount = (uid?: string, name?: string, fallback = 0) => {
      const byUid = uid ? completedByUid.get(uid) ?? 0 : 0;
      const byName = name ? completedByName.get(name.trim().toLowerCase()) ?? 0 : 0;
      return Math.max(fallback, byUid, byName);
    };

    const result: CouncilProfile[] = [];
    const seenKeys = new Set<string>();

    const registerKey = (uid?: string, name?: string) => {
      if (uid) seenKeys.add(`uid:${uid}`);
      if (name?.trim()) seenKeys.add(`name:${name.trim().toLowerCase()}`);
    };
    const isSeen = (uid?: string, name?: string) =>
      (uid ? seenKeys.has(`uid:${uid}`) : false) ||
      (name?.trim() ? seenKeys.has(`name:${name.trim().toLowerCase()}`) : false);

    // 1. Explicit council_profiles enriched with live completed task count
    for (const p of councilProfiles) {
      const matchedRole = allRoles.find(
        (r) => r.displayName?.trim().toLowerCase() === p.name.trim().toLowerCase()
      );
      registerKey(matchedRole?.uid, p.name);
      result.push({
        ...p,
        tasksCompleted: resolveCompletedCount(matchedRole?.uid, p.name, p.tasksCompleted),
      });
    }

    // 2. Active member directory entries with leadership roles or committee assignments
    const roleMap = new Map(allRoles.map((r) => [r.uid, r]));
    for (const m of memberDirectory) {
      if (m.membershipStatus !== 'active') continue;
      const effectiveRole = roleMap.get(m.uid)?.role ?? m.role;
      const isCouncilOrAssigned =
        effectiveRole !== 'student' || Boolean(m.committeeInterest?.trim());
      if (!isCouncilOrAssigned || isSeen(m.uid, m.fullName)) continue;

      const matchedComm =
        activeCommittees.find(
          (c) => c.id === m.committeeInterest || c.name === m.committeeInterest
        ) ?? activeCommittees[0];
      registerKey(m.uid, m.fullName);
      result.push({
        id: `dir-${m.uid}`,
        name: m.fullName,
        roleTitle: getRoleLabel(effectiveRole),
        committeeId: matchedComm?.id ?? 'executive',
        committeeName: matchedComm?.name ?? m.committeeInterest ?? 'المكتب التنفيذي',
        specialization: m.department || 'تقنية المعلومات',
        officeHours: 'حسب جدول المكتب والمراسلات',
        bio:
          effectiveRole === 'super_admin'
            ? 'رئيس اتحاد الطلبة والمشرف العام على اللجان والمبادرات.'
            : effectiveRole === 'executive'
              ? 'عضو المكتب التنفيذي ومتابعة خطط اللجان المعتمدة.'
              : 'عضو فعال ومنسق مهام ضمن لجان الاتحاد الطلابي.',
        tasksCompleted: resolveCompletedCount(m.uid, m.fullName, 0),
      });
    }

    // 3. Committee heads declared in active committees
    for (const c of activeCommittees) {
      const head = c.headName?.trim();
      if (!head || head === 'بانتظار التكليف' || isSeen(undefined, head)) continue;
      registerKey(undefined, head);
      result.push({
        id: `head-${c.id}`,
        name: head,
        roleTitle: 'منسق لجنة',
        committeeId: c.id,
        committeeName: c.name,
        specialization: c.englishName || 'عضو مجلس',
        officeHours: 'بالتنسيق المباشر مع مقر اللجنة',
        bio: c.description,
        tasksCompleted: resolveCompletedCount(undefined, head, 0),
      });
    }

    return result;
  }, [councilProfiles, memberDirectory, allRoles, activeCommittees, tasks]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedProfiles.filter((p) => {
      const matchComm = committeeFilter === 'all' || p.committeeId === committeeFilter;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.roleTitle.toLowerCase().includes(q) ||
        p.committeeName.toLowerCase().includes(q) ||
        p.specialization.toLowerCase().includes(q);
      return matchComm && matchQuery;
    });
  }, [unifiedProfiles, searchQuery, committeeFilter]);

  const handleVerifyCard = async (e: FormEvent) => {
    e.preventDefault();
    setCardError(null);
    setCardResult(undefined);
    const cleaned = cardInput.trim();
    if (cleaned.length < 4) {
      setCardError('يرجى إدخال رمز البطاقة أو مسح رمز QR (مثال: ITSU-2026-0001).');
      return;
    }
    setCardLoading(true);
    try {
      const res = await verifyMembershipCard(cleaned);
      setCardResult(res);
    } catch (err) {
      setCardError(err instanceof Error ? err.message : 'تعذر التحقق من رمز البطاقة.');
    } finally {
      setCardLoading(false);
    }
  };

  const handleVerifyPass = async (e: FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassResult(undefined);
    const selectedIniId = passInitiativeId || initiatives[0]?.id || '';
    const normSid = normalizeStudentId(passStudentId);
    if (!selectedIniId) {
      setPassError('لا توجد مبادرات متاحة للتحقق منها حالياً.');
      return;
    }
    if (normSid.length < 4) {
      setPassError('يرجى إدخال رقم القيد الجامعي للمشارك (4 خانات على الأقل).');
      return;
    }
    setPassLoading(true);
    try {
      const res = await verifyInitiativePassDirect(selectedIniId, normSid);
      setPassResult(res);
    } catch (err) {
      setPassError(err instanceof Error ? err.message : 'تعذر التحقق من بطاقة المشارك.');
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Section Header */}
      <div className="border-b border-[#E2E8F0] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#0369A1]">
            بوابة الشفافية والإرشاد الطلابي · ITSU
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#0F172A]">
            دليل الاتحاد واللوائح والتحقق من البطاقات
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            تعرّف على أعضاء مجلس الاتحاد وساعاتهم المكتبية، واطّلع على ضوابط الانتساب واللجان، أو تحقّق فوراً من صلاحية بطاقات العضوية والمبادرات.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('membership')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] transition-colors whitespace-nowrap"
          >
            <IdCard className="w-3.5 h-3.5" aria-hidden="true" />
            <span>التقديم للعضوية</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('initiatives')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
            <span>استعراض المبادرات</span>
          </button>
        </div>
      </div>

      {/* Underline Sub-Navigation */}
      <div className="border-b border-[#E2E8F0] flex flex-wrap items-center gap-x-6 gap-y-1">
        <button
          type="button"
          onClick={() => setActiveTab('directory')}
          className={`inline-flex items-center gap-2 py-3 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
            activeTab === 'directory'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Users className="w-4 h-4" aria-hidden="true" />
          <span>دليل المجلس والساعات المكتبية ({unifiedProfiles.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bylaws')}
          className={`inline-flex items-center gap-2 py-3 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
            activeTab === 'bylaws'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Building2 className="w-4 h-4" aria-hidden="true" />
          <span>شروط الانتساب واللجان ({activeCommittees.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('verifier')}
          className={`inline-flex items-center gap-2 py-3 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
            activeTab === 'verifier'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <QrCode className="w-4 h-4" aria-hidden="true" />
          <span>التحقق من البطاقات (QR / الرمز)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('visual_identity')}
          className={`inline-flex items-center gap-2 py-3 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
            activeTab === 'visual_identity'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Shirt className="w-4 h-4" aria-hidden="true" />
          <span>معرض الأزياء واللافتات</span>
        </button>
      </div>

      {/* TAB 1: Council Directory & Office Hours */}
      {activeTab === 'directory' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                className="w-4 h-4 text-[#475569] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالاسم أو الصفة أو التخصص..."
                aria-label="بحث في دليل مجلس الاتحاد"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white pr-9 pl-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <select
              aria-label="تصفية دليل المجلس حسب اللجنة"
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
            >
              <option value="all">جميع اللجان والمكاتب</option>
              {activeCommittees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {filteredProfiles.length === 0 ? (
            <EmptyState
              icon={Users}
              title={
                unifiedProfiles.length === 0
                  ? 'دليل أعضاء المجلس بانتظار التحديث من الرئاسة'
                  : 'لا توجد نتائج مطابقة لعبارة البحث الحالية'
              }
              description={
                unifiedProfiles.length === 0
                  ? 'فور اعتماد وتوزيع مهام المجلس من رئيس الاتحاد ستظهر هنا بطاقات الأعضاء وتخصصاتهم وساعاتهم المكتبية لسهولة التواصل.'
                  : 'جرّب تغيير كلمات البحث أو اختيار «جميع اللجان والمكاتب».'
              }
              actionLabel="عرض شروط الانتساب واللجان"
              onAction={() => setActiveTab('bylaws')}
              secondaryActionLabel="استمارة العضوية"
              onSecondaryAction={() => onNavigate('membership')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProfiles.map((profile) => (
                <article
                  key={profile.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <CommitteeMarker
                        committeeId={profile.committeeId}
                        committeeName={profile.committeeName}
                        compact
                      />
                      <span className="font-mono-tabular text-xs text-[#475569] shrink-0">
                        {profile.tasksCompleted} مهمة
                      </span>
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0F172A]">
                        {profile.name}
                      </h2>
                      <div className="text-[13px] font-semibold text-[#047857] mt-0.5">
                        {profile.roleTitle}
                      </div>
                    </div>
                    <p className="text-[13px] text-[#475569] leading-relaxed">{profile.bio}</p>
                  </div>

                  <div className="pt-4 border-t border-[#E2E8F0] space-y-2 text-[13px] text-[#475569]">
                    <div className="flex items-center justify-between gap-2">
                      <span>التخصص:</span>
                      <span className="font-semibold text-[#0F172A]">{profile.specialization}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                        <span>الساعات المكتبية:</span>
                      </span>
                      <span className="font-semibold text-[#0F172A]">{profile.officeHours}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Bylaws, Volunteer Progression & Active Committees */}
      {activeTab === 'bylaws' && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-5 py-4 print:hidden">
            <div className="text-xs text-[#475569]">
              دليل شامل لضوابط الانتساب والعمل التطوعي ضمن لجان الاتحاد المعتمدة (بدون ترشيح أو آليات انتخابية).
            </div>
            <button
              type="button"
              onClick={() => {
                if (bylawsPrintRef.current) {
                  triggerIsolatedPrint(bylawsPrintRef.current, 'a4-portrait');
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors shrink-0"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة اللائحة ومسار التطوع (A4)</span>
            </button>
          </div>

          <div ref={bylawsPrintRef} className="space-y-8 bg-white rounded-xl sm:p-2">
            {/* Print-Only Header */}
            <div className="hidden print:flex items-center justify-between border-b border-[#CBD5E1] pb-4 mb-4">
              <ItsuLogo
                variant="horizontal"
                theme="dark"
                brandName={brandIdentity?.unionName || 'اتحاد الطلبة'}
                institutionSubtitle={brandIdentity?.institutionLabel || 'كلية تقنية المعلومات'}
                brandCode={brandIdentity?.unionCode || 'ITSU'}
              />
              <div className="text-left text-xs text-[#475569]">
                <div className="font-bold text-[#0F172A]">اللائحة التنظيمية ومسار الانتساب التطوعي</div>
                <div className="font-mono-tabular">{new Date().toISOString().slice(0, 10)}</div>
              </div>
            </div>

            {/* 4-Step Volunteer Progression Roadmap */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#047857]">خارطة الانتساب والتطوع</div>
                  <h2 className="font-display text-xl font-bold text-[#0F172A]">
                    مسار الانضمام والتدرج التطوعي داخل اللجان
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('membership')}
                  className="print:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
                >
                  <IdCard className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>قدّم طلب الانتساب الآن</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {VOLUNTEER_PROGRESSION_STEPS.map((item) => (
                  <article
                    key={item.step}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular font-bold text-[#0369A1]">
                        المرحلة {item.step}
                      </span>
                      <span className="font-semibold text-[#047857]">تدرج تطوعي</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed">{item.description}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                اللائحة التنظيمية وضوابط الانتساب والمشاركة
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {UNION_BYLAWS_ITEMS.map((item, idx) => (
                  <article
                    key={item.title}
                    className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-2"
                  >
                    <div className="font-mono-tabular text-xs font-bold text-[#0369A1]">
                      البند 0{idx + 1}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                      {item.details}
                    </p>
                  </article>
                ))}
              </div>
            </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                هيكل اللجان التطوعية الفعّالة
              </h2>
              <span className="font-mono-tabular text-xs text-[#475569]">
                {activeCommittees.length} لجان
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {activeCommittees.map((comm) => (
                <article
                  key={comm.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                    <span className="font-mono-tabular font-semibold text-[#475569]">
                      {comm.englishName}
                    </span>
                    <span className="font-mono-tabular">الهدف: {comm.plannedGoal}</span>
                  </div>
                  <div className="font-display text-base font-bold text-[#0F172A]">
                    <CommitteeMarker committeeId={comm.id} committeeName={comm.name} />
                  </div>
                  <p className="text-[13px] text-[#475569] leading-relaxed">{comm.description}</p>
                  <div className="pt-3 border-t border-[#E2E8F0] text-xs text-[#475569]">
                    المنسق / المسؤول:{' '}
                    <strong className="text-[#0F172A]">{comm.headName}</strong>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              الأقسام والتخصصات العلمية المعتمدة في استمارات الاتحاد
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {departments.map((dept, i) => (
                <div
                  key={dept}
                  className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-2 font-semibold text-[#0F172A]"
                >
                  <span className="font-mono-tabular text-[#0369A1]">0{i + 1}</span>
                  <span>{dept}</span>
                </div>
              ))}
            </div>
          </section>
          </div>
        </div>
      )}

      {/* TAB 3: Public QR / Code Verification Desk */}
      {activeTab === 'verifier' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Membership Card Lookup */}
          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-7 space-y-5">
            <div className="space-y-1 border-b border-[#E2E8F0] pb-4">
              <div className="text-xs font-semibold text-[#0369A1]">التحقق الفوري من العضوية</div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                فحص صلاحية بطاقة عضو الاتحاد
              </h2>
              <p className="text-xs text-[#475569]">
                أدخل رقم البطاقة المطبوع أو النص المقروء من رمز QR للتحقق من سريان عضوية حامله.
              </p>
            </div>

            <form onSubmit={handleVerifyCard} className="space-y-3" noValidate>
              <label htmlFor="verify-card-code" className="block text-xs font-semibold text-[#0F172A]">
                رقم البطاقة أو رمز التحقق
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="verify-card-code"
                  type="text"
                  dir="ltr"
                  value={cardInput}
                  onChange={(e) => setCardInput(e.target.value)}
                  placeholder="ITSU-2026-0001"
                  className="flex-1 rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
                <button
                  type="submit"
                  disabled={cardLoading}
                  className="px-5 py-2 rounded-lg bg-[#0284C7] text-white text-[13px] font-semibold hover:bg-[#0369A1] disabled:opacity-50 whitespace-nowrap"
                >
                  {cardLoading ? 'جارٍ الفحص...' : 'تحقق من البطاقة'}
                </button>
              </div>
            </form>

            {cardError && (
              <div role="alert" className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {cardError}
              </div>
            )}

            {cardResult === null && (
              <div role="status" className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2.5 text-xs text-[#B91C1C]">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-bold">لم يُعثر على بطاقة مطابقة لهذا الرمز</div>
                  <p className="mt-0.5">تأكد من كتابة الرمز كاملاً بدون فراغات إضافية.</p>
                </div>
              </div>
            )}

            {cardResult && (
              <div
                role="status"
                className={`p-4 rounded-xl border space-y-2.5 text-xs ${
                  cardResult.status === 'active'
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    {cardResult.status === 'active' ? (
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>
                      {cardResult.status === 'active'
                        ? 'بطاقة عضوية سارية ومعتمدة'
                        : cardResult.status === 'suspended'
                          ? 'بطاقة موقوفة مؤقتاً'
                          : 'بطاقة غير مفعّلة / ملغاة'}
                    </span>
                  </span>
                  <span className="font-mono-tabular">{cardResult.cardNumber}</span>
                </div>
                <div className="pt-2 border-t border-current/15 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#0F172A]">
                  <div>
                    <span className="text-[#475569]">حامل البطاقة: </span>
                    <strong>{cardResult.holderName}</strong>
                  </div>
                  <div>
                    <span className="text-[#475569]">الصفة: </span>
                    <strong>{cardResult.roleTitle}</strong>
                  </div>
                  <div>
                    <span className="text-[#475569]">القسم العلمي: </span>
                    <strong>{cardResult.department}</strong>
                  </div>
                  <div>
                    <span className="text-[#475569]">العام: </span>
                    <strong className="font-mono-tabular">{cardResult.issuedYear}</strong>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Initiative Participant Pass Lookup */}
          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-7 space-y-5">
            <div className="space-y-1 border-b border-[#E2E8F0] pb-4">
              <div className="text-xs font-semibold text-[#047857]">التحقق من حضور الدورات والمبادرات</div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                فحص بطاقة مشارك في مبادرة
              </h2>
              <p className="text-xs text-[#475569]">
                اختر المبادرة وأدخل رقم القيد الجامعي للتحقق من قبول المشارك وسريان بطاقته.
              </p>
            </div>

            <form onSubmit={handleVerifyPass} className="space-y-3" noValidate>
              <div>
                <label htmlFor="verify-pass-ini" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  المبادرة أو الدورة
                </label>
                <select
                  id="verify-pass-ini"
                  value={passInitiativeId}
                  onChange={(e) => setPassInitiativeId(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium"
                >
                  {initiatives.length === 0 ? (
                    <option value="">لا توجد مبادرات منشورة حالياً</option>
                  ) : (
                    initiatives.map((ini) => (
                      <option key={ini.id} value={ini.id}>
                        {ini.title}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="verify-pass-sid" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  رقم القيد الأكاديمي
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="verify-pass-sid"
                    type="text"
                    dir="ltr"
                    value={passStudentId}
                    onChange={(e) => setPassStudentId(e.target.value)}
                    placeholder="20241088"
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#047857] focus:outline-2 focus:outline-[#047857]/20"
                  />
                  <button
                    type="submit"
                    disabled={passLoading || initiatives.length === 0}
                    className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                  >
                    {passLoading ? 'جارٍ الفحص...' : 'تحقق من المشارك'}
                  </button>
                </div>
              </div>
            </form>

            {passError && (
              <div role="alert" className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {passError}
              </div>
            )}

            {passResult === null && (
              <div role="status" className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2.5 text-xs text-[#B91C1C]">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-bold">لا توجد بطاقة مشارك مسجلة لهذا الرقم في المبادرة المحددة</div>
                  <p className="mt-0.5">تحقق من اختيار المبادرة الصحيحة ورقم القيد المدخل.</p>
                </div>
              </div>
            )}

            {passResult && (
              <div
                role="status"
                className={`p-4 rounded-xl border space-y-2.5 text-xs ${
                  passResult.status === 'active'
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                    : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span>
                    {passResult.status === 'active'
                      ? 'بطاقة مشارك مفعّلة ومعتمدة'
                      : passResult.status === 'pending'
                        ? 'الطلب قيد المراجعة'
                        : 'البطاقة غير مفعّلة'}
                  </span>
                  <span className="font-mono-tabular">{passResult.participantCardNumber}</span>
                </div>
                <div className="pt-2 border-t border-current/15 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#0F172A]">
                  <div>
                    <span className="text-[#475569]">المشارك: </span>
                    <strong>{passResult.applicantName}</strong>
                  </div>
                  <div>
                    <span className="text-[#475569]">رقم القيد: </span>
                    <strong className="font-mono-tabular">{passResult.studentId}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[#475569]">المبادرة: </span>
                    <strong>{passResult.initiativeTitle}</strong>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: Public Read-Only Realistic Apparel & Campus Signage Showcase */}
      {activeTab === 'visual_identity' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#0369A1]">
                دليل التعرف الميداني للطلبة والمنظمين
              </div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                الأزياء الرسمية للفرق الطلابية ولافتات القاعات والفعاليات
              </h2>
            </div>
            <div className="inline-flex items-center p-1 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] shrink-0">
              <button
                type="button"
                onClick={() => setShowcaseKind('apparel')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  showcaseKind === 'apparel'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Shirt className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>الأزياء والمستلزمات (16)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowcaseKind('signage')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  showcaseKind === 'signage'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Signpost className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                <span>اللافتات الميدانية (7)</span>
              </button>
            </div>
          </div>

          {showcaseKind === 'apparel' ? (
            <ApparelShowcase readOnlyCatalog />
          ) : (
            <SignageStudioSection readOnlyShowcase />
          )}
        </div>
      )}
    </div>
  );
}
