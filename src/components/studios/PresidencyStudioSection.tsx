import {
  ArrowLeft,
  BarChart3,
  BookOpenCheck,
  FileText,
  FolderSync,
  Inbox,
  RefreshCw,
  ShieldAlert,
  Target,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createStudioRecord,
  deleteStudioRecord,
  fetchStudioRecords,
  updateStudioRecord,
} from '../../services/domain/studiosService';
import type {
  AcademicEvent,
  Committee,
  CouncilTask,
  Initiative,
  NavSection,
  StudioRecord,
  StudioRecordType,
  UserRole,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/errorMessages';
import {
  canAccessStudio,
  clearStudioDraft,
  loadStudioDraft,
  saveStudioDraft,
  STUDIO_REGISTRY,
} from '../../utils/studioCore';
import { CommitteeEmblem } from '../CommitteeEmblem';
import { SectionVisualBanner } from '../SectionVisualBanner';
import { useToast } from '../ToastProvider';
import { StudioCrossInbox } from './StudioCrossInbox';
import { StudioPrintExportBar } from './StudioPrintExportBar';

type PresidencyTab = 'dashboard' | 'minutes' | 'goals' | 'decrees' | 'handover' | 'approvals';

interface PresidencyStudioSectionProps {
  committees: Committee[];
  tasks: CouncilTask[];
  events: AcademicEvent[];
  initiatives: Initiative[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  requestedTab?: string;
  canOpenOfficialTemplates?: boolean;
  onNavigate: (section: NavSection) => void;
}

export function PresidencyStudioSection({
  committees,
  tasks,
  events,
  initiatives,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  requestedTab,
  canOpenOfficialTemplates = false,
  onNavigate,
}: PresidencyStudioSectionProps) {
  const toast = useToast();
  const allowed = canAccessStudio({
    studioId: 'presidency',
    role: userRole,
    userCommitteeId,
  });

  const [tab, setTab] = useState<PresidencyTab>('dashboard');
  useEffect(() => {
    const valid: PresidencyTab[] = ['dashboard', 'goals', 'handover', 'approvals'];
    if (requestedTab && valid.includes(requestedTab as PresidencyTab)) {
      setTab(requestedTab as PresidencyTab);
    }
  }, [requestedTab]);
  const [records, setRecords] = useState<StudioRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [amount, setAmount] = useState('0');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const draftKey = `presidency_${tab}`;

  const loadData = useCallback(async () => {
    if (!allowed) return;
    setLoading(true);
    try {
      const list = await fetchStudioRecords('presidency');
      setRecords(list);
    } catch (err) {
      toast.error('تعذر تحميل سجلات الرئاسة', formatFirestoreUiError(err, 'حاول مجدداً.'));
    } finally {
      setLoading(false);
    }
  }, [allowed, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (tab !== 'minutes' && tab !== 'goals' && tab !== 'decrees') return;
    const saved = loadStudioDraft<{ title: string; subtitle: string; eventDate: string; details: string }>(draftKey);
    if (saved?.data) {
      setTitle(saved.data.title ?? '');
      setSubtitle(saved.data.subtitle ?? '');
      setEventDate(saved.data.eventDate ?? '');
      setDetails(saved.data.details ?? '');
    }
  }, [tab, draftKey]);

  useEffect(() => {
    if (tab !== 'minutes' && tab !== 'goals' && tab !== 'decrees') return;
    if (!title.trim() && !details.trim()) return;
    saveStudioDraft(draftKey, { title, subtitle, eventDate, details });
  }, [draftKey, tab, title, subtitle, eventDate, details]);

  const committeeMetrics = useMemo(() => {
    return committees.map((c) => {
      const cTasks = tasks.filter((t) => t.committeeId === c.id || t.committeeName === c.name);
      const completed = cTasks.filter((t) => t.status === 'completed').length;
      const inProgress = cTasks.filter((t) => t.status === 'in_progress' || t.status === 'submitted_review').length;
      const completionRate = cTasks.length > 0 ? Math.round((completed / cTasks.length) * 100) : 0;
      const cEvents = events.filter((e) => e.category && c.name.includes(e.category.split(' ')[0])).length;
      return {
        id: c.id,
        name: c.name,
        headName: c.headName || 'غير معيّن',
        totalTasks: cTasks.length,
        completed,
        inProgress,
        completionRate,
        cEvents,
      };
    });
  }, [committees, tasks, events]);

  const tabRecordTypeMap: Partial<Record<PresidencyTab, StudioRecordType>> = {
    minutes: 'meeting_minute',
    goals: 'term_goal',
    decrees: 'governance_decree',
  };

  const currentType = tabRecordTypeMap[tab];
  const filteredRecords = useMemo(() => {
    if (!currentType) return [];
    return records.filter((r) => r.recordType === currentType);
  }, [records, currentType]);

  if (!allowed) {
    return (
      <div className="rounded-xl border border-[#CBD5E1] dark:border-[#2B3F5E] bg-[#F8FAFC] dark:bg-[#101C30] p-8 text-center space-y-3">
        <ShieldAlert className="w-8 h-8 text-[#0F172A] dark:text-[#FBBF24] mx-auto" aria-hidden="true" />
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          استوديو الرئاسة مخصّص للمكتب التنفيذي
        </h2>
        <p className="text-xs text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto">
          محاضر الاجتماعات، اللوائح والقرارات، ومؤشرات أداء اللجان متاحة حصرياً لرئاسة الاتحاد وأعضاء المكتب التنفيذي.
        </p>
      </div>
    );
  }

  const handleAddRecord = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !currentType) return;
    if (title.trim().length < 2) {
      toast.error('العنوان مطلوب');
      return;
    }
    setSubmitting(true);
    try {
      const pct = Math.min(100, Math.max(0, Number(amount) || 0));
      await createStudioRecord({
        studioId: 'presidency',
        recordType: currentType,
        title: title.trim(),
        status: tab === 'goals' ? (pct >= 100 ? 'completed' : 'active') : 'approved',
        subtitle: subtitle.trim() || undefined,
        eventDate: eventDate || undefined,
        amount: tab === 'goals' ? pct : undefined,
        details: details.trim() || undefined,
        authorUid: userUid,
        authorName: userName || 'رئاسة الاتحاد',
      });
      setTitle('');
      setSubtitle('');
      setEventDate('');
      setAmount('0');
      setDetails('');
      clearStudioDraft(draftKey);
      toast.success('تم الحفظ', 'وثّق السجل بنجاح في استوديو الرئاسة.');
      await loadData();
    } catch (err) {
      toast.error('تعذر الحفظ', formatFirestoreUiError(err, 'تحقق من صلاحياتك.'));
    } finally {
      setSubmitting(false);
    }
  };

  const TABS: { id: PresidencyTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'dashboard', label: 'مقارنة أداء اللجان', icon: BarChart3 },
    { id: 'goals', label: 'الأهداف الفصلية', icon: Target },
    { id: 'handover', label: 'التسليم والاستلام', icon: FolderSync },
    { id: 'approvals', label: 'الاعتمادات', icon: Inbox },
  ];

  const printSections =
    tab === 'handover'
      ? [
          {
            heading: 'ملخص جاهزية التسليم والاستلام بين الدورات',
            paragraphs: [
              `عدد اللجان النشطة: ${committees.length}`,
              `إجمالي المهام المنجزة: ${tasks.filter((t) => t.status === 'completed').length} من أصل ${tasks.length}`,
              `إجمالي الفعاليات المسجلة: ${events.length}`,
              `إجمالي المبادرات الطلابية: ${initiatives.length}`,
              `عدد القرارات واللوائح المؤرشفة: ${records.filter((r) => r.recordType === 'governance_decree').length}`,
              `عدد محاضر الاجتماعات المؤرشفة: ${records.filter((r) => r.recordType === 'meeting_minute').length}`,
            ],
          },
          {
            heading: 'ملخص أداء اللجان',
            table: {
              headers: ['اللجنة', 'رئيس اللجنة', 'المهام', 'المنجز', 'نسبة الإنجاز'],
              rows: committeeMetrics.map((m) => [
                m.name,
                m.headName,
                m.totalTasks,
                m.completed,
                `${m.completionRate}%`,
              ]),
            },
          },
        ]
      : tab === 'dashboard'
        ? [
            {
              heading: 'مقارنة مؤشرات أداء اللجان',
              table: {
                headers: ['اللجنة', 'رئيس اللجنة', 'إجمالي المهام', 'المنجزة', 'قيد التنفيذ', 'النسبة'],
                rows: committeeMetrics.map((m) => [
                  m.name,
                  m.headName,
                  m.totalTasks,
                  m.completed,
                  m.inProgress,
                  `${m.completionRate}%`,
                ]),
              },
            },
          ]
        : [
            {
              heading:
                tab === 'minutes'
                  ? 'محاضر الاجتماعات والقرارات الرسمية'
                  : tab === 'goals'
                    ? 'الأهداف الفصلية ونسب الإنجاز'
                    : 'أرشيف اللوائح والتكليفات والقرارات المعتمدة',
              table: {
                headers: ['العنوان', 'الرقم / المرجع', 'التاريخ', 'التفاصيل'],
                rows: filteredRecords.map((r) => [
                  r.title,
                  r.subtitle ?? (typeof r.amount === 'number' ? `${r.amount}%` : ''),
                  r.eventDate ?? '',
                  r.details ?? '',
                ]),
              },
            },
          ];

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="studio_presidency"
        icon={BarChart3}
        kickerOverride="المتابعة والإشراف · المكتب التنفيذي"
        titleOverride="متابعة الرئاسة واللجان"
        subtitleOverride="نظرة قيادية مباشرة على أداء اللجان الستة والأهداف الفصلية وجاهزية التسليم، بينما تُصدر جميع المحاضر والقرارات الرسمية من قسم «القوالب الإدارية»."
      />

      {/* Sovereign Switcher to ALL 6 Committees */}
      <section className="rounded-xl border border-[#CBD5E1] dark:border-[#2B3F5E] bg-white dark:bg-[#0E1C2F] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            دخول مباشر إلى أدوات اللجان
          </h3>
          {canOpenOfficialTemplates && (
            <button
              type="button"
              onClick={() => onNavigate('official_templates')}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#BAE6FD] dark:border-[#1E466C] bg-[#F0F9FF] dark:bg-[#0B2238] text-[#0369A1] dark:text-[#38BDF8] text-[11px] font-bold hover:bg-[#E0F2FE] dark:hover:bg-[#133254] transition-colors"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>فتح القوالب الإدارية الرسمية</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {STUDIO_REGISTRY.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onNavigate(st.section)}
              className={`min-h-[54px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-right transition-colors ${st.surfaceTintClass} ${st.borderAccentClass}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <CommitteeEmblem committeeId={st.id} size={26} />
                <span className={`text-xs font-bold truncate ${st.textAccentClass}`}>{st.shortLabel}</span>
              </div>
              <ArrowLeft className={`w-3.5 h-3.5 shrink-0 ${st.textAccentClass}`} aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      {/* Tabs & Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0F172A] dark:bg-[#B45309] text-white'
                    : 'bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-[#334155] dark:text-[#CBD5E1]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <StudioPrintExportBar
          onOpenOfficialTemplates={
            canOpenOfficialTemplates ? () => onNavigate('official_templates') : undefined
          }
          csvFilename={`presidency-${tab}`}
          csvHeaders={
            tab === 'dashboard' || tab === 'handover'
              ? ['اللجنة', 'رئيس اللجنة', 'إجمالي المهام', 'المنجز', 'قيد التنفيذ', 'نسبة الإنجاز']
              : ['العنوان', 'المرجع / النسبة', 'التاريخ', 'التفاصيل']
          }
          csvRows={
            tab === 'dashboard' || tab === 'handover'
              ? committeeMetrics.map((m) => [m.name, m.headName, m.totalTasks, m.completed, m.inProgress, `${m.completionRate}%`])
              : filteredRecords.map((r) => [r.title, r.subtitle ?? r.amount ?? '', r.eventDate ?? '', r.details ?? ''])
          }
        />
      </div>

      {/* Dashboard Comparison Tab */}
      {tab === 'dashboard' && (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-5 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-center">
            <div className="rounded-lg bg-[#F1F5F9] dark:bg-[#101C30] p-3">
              <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">إجمالي المهام</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#0F172A] dark:text-white">{tasks.length}</div>
            </div>
            <div className="rounded-lg bg-[#ECFDF5] dark:bg-[#0A2922] p-3">
              <div className="text-[11px] text-[#047857] dark:text-[#34D399]">المهام المنجزة</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#047857] dark:text-[#34D399]">
                {tasks.filter((t) => t.status === 'completed').length}
              </div>
            </div>
            <div className="rounded-lg bg-[#F0F9FF] dark:bg-[#0B2238] p-3">
              <div className="text-[11px] text-[#0369A1] dark:text-[#38BDF8]">الفعاليات المنفذة/القادمة</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#0369A1] dark:text-[#38BDF8]">{events.length}</div>
            </div>
            <div className="rounded-lg bg-[#FFFBEB] dark:bg-[#2B1F0A] p-3">
              <div className="text-[11px] text-[#B45309] dark:text-[#FBBF24]">المبادرات الطلابية</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#B45309] dark:text-[#FBBF24]">
                {initiatives.length}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#CBD5E1] dark:border-[#203959] text-[#475569] dark:text-[#94A3B8]">
                  <th className="py-2.5 px-3 text-right font-semibold">اللجنة</th>
                  <th className="py-2.5 px-3 text-right font-semibold">رئيس اللجنة</th>
                  <th className="py-2.5 px-3 text-right font-semibold">المهام</th>
                  <th className="py-2.5 px-3 text-right font-semibold">المنجز</th>
                  <th className="py-2.5 px-3 text-right font-semibold">نسبة الإنجاز</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {committeeMetrics.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 px-3 font-bold text-[#0F172A] dark:text-[#F1F5F9]">{m.name}</td>
                    <td className="py-3 px-3 text-[#475569] dark:text-[#CBD5E1]">{m.headName}</td>
                    <td className="py-3 px-3 font-mono-tabular">{m.totalTasks}</td>
                    <td className="py-3 px-3 font-mono-tabular text-[#047857] dark:text-[#34D399] font-semibold">
                      {m.completed}
                    </td>
                    <td className="py-3 px-3 w-48">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                          <div
                            className="h-full bg-[#0F172A] dark:bg-[#FBBF24]"
                            style={{ width: `${m.completionRate}%` }}
                          />
                        </div>
                        <span className="font-mono-tabular font-bold w-10 text-left">{m.completionRate}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Handover Summary Tab */}
      {tab === 'handover' && (
        <div className="rounded-xl border border-[#CBD5E1] dark:border-[#2B3F5E] bg-white dark:bg-[#0E1C2F] p-5 space-y-4 text-xs">
          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            ملخص جاهزية التسليم والاستلام بين الدورات
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-4 space-y-1">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">الوثائق والحوكمة</div>
              <div className="font-mono-tabular text-lg font-bold">
                {records.filter((r) => r.recordType === 'governance_decree').length} قرار ولائحة
              </div>
              <div className="text-[#64748B] dark:text-[#94A3B8]">
                {records.filter((r) => r.recordType === 'meeting_minute').length} محضر اجتماع مؤرشف
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-4 space-y-1">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">الأهداف الفصلية</div>
              <div className="font-mono-tabular text-lg font-bold">
                {records.filter((r) => r.recordType === 'term_goal' && (r.amount ?? 0) >= 100).length}/
                {records.filter((r) => r.recordType === 'term_goal').length} هدف مكتمل
              </div>
              <div className="text-[#64748B] dark:text-[#94A3B8]">جاهز للمراجعة والتصدير</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-4 space-y-1">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">سجل الفعاليات والمبادرات</div>
              <div className="font-mono-tabular text-lg font-bold">
                {events.length} فعالية · {initiatives.length} مبادرة
              </div>
              <div className="text-[#64748B] dark:text-[#94A3B8]">متاح للتصدير كجدول Excel</div>
            </div>
          </div>
          <p className="text-[#475569] dark:text-[#CBD5E1]">
            لإصدار محاضر الاجتماعات والقرارات والخطابات الرسمية بورق الاتحاد المعتمد، استخدم زر «القوالب الإدارية».
          </p>
        </div>
      )}

      {/* Approvals Inbox */}
      {tab === 'approvals' && (
        <StudioCrossInbox
          studioId="presidency"
          title="طلبات اعتماد الوثائق والقرارات الواردة من اللجان"
          canManage={true}
          userUid={userUid ?? ''}
        />
      )}

      {/* Minutes, Goals, Decrees */}
      {currentType && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={(e) => void handleAddRecord(e)}
            className="lg:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-5 space-y-3 text-xs h-fit"
          >
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
              {tab === 'minutes' && 'تحرير محضر اجتماع رسمي'}
              {tab === 'goals' && 'إضافة هدف فصلي جديد'}
              {tab === 'decrees' && 'توثيق قرار / لائحة معتمدة'}
            </h3>
            <label className="block space-y-1">
              <span className="font-semibold">العنوان *</span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">
                {tab === 'goals' ? 'اللجنة المعنية' : 'رقم المرجع / الاجتماع'}
              </span>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">التاريخ</span>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            {tab === 'goals' && (
              <label className="block space-y-1">
                <span className="font-semibold">نسبة الإنجاز الحالية (%)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 font-mono-tabular"
                />
              </label>
            )}
            <label className="block space-y-1">
              <span className="font-semibold">
                {tab === 'minutes' ? 'أبرز القرارات والمخرجات' : 'النص والتفاصيل'}
              </span>
              <textarea
                rows={4}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 py-2 leading-relaxed"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] w-full rounded-lg bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#B45309] dark:hover:bg-[#92400E] text-white font-bold disabled:opacity-50"
            >
              {submitting ? 'جارٍ التوثيق...' : 'حفظ واعتماد'}
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                الأرشيف الرسمي <span className="font-mono-tabular text-xs font-normal text-[#64748B]">({filteredRecords.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => void loadData()}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>تحديث</span>
              </button>
            </div>
            {filteredRecords.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#64748B]">لا توجد وثائق مسجلة هنا بعد.</div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {filteredRecords.map((rec) => (
                  <article key={rec.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">{rec.title}</div>
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {rec.subtitle && <span>{rec.subtitle}</span>}
                          {rec.eventDate && <span className="font-mono-tabular">{rec.eventDate}</span>}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteStudioRecord(rec.id).then(() => loadData())}
                        aria-label={`حذف ${rec.title}`}
                        className="p-2 rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    {tab === 'goals' && (
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          aria-label={`نسبة إنجاز ${rec.title}`}
                          value={rec.amount ?? 0}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setRecords((prev) =>
                              prev.map((x) => (x.id === rec.id ? { ...x, amount: val } : x))
                            );
                            void updateStudioRecord(rec.id, {
                              amount: val,
                              status: val >= 100 ? 'completed' : 'active',
                            });
                          }}
                          className="flex-1 accent-[#0F172A] dark:accent-[#FBBF24]"
                        />
                        <span className="font-mono-tabular font-bold w-12 text-left">{rec.amount ?? 0}%</span>
                      </div>
                    )}
                    {rec.details && (
                      <p className="text-[#475569] dark:text-[#CBD5E1] whitespace-pre-line leading-relaxed">
                        {rec.details}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
