/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: DashboardAnalyticsTab
 */
import {
  Activity,
  Award,
  CalendarRange,
  ChevronDown,
  Download,
  Plus,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  purgeLegacyDemoSeedData,
  updateUnionPublicMetricsConfig,
  updateUnionTermSettings,
  type AccurateDashboardCounts,
} from '../../core/services/itsuService';
import type {
  BudgetEntry,
  Committee,
  Initiative,
  PublicMetricsMode,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { resolveCommitteeVisualTheme } from '../../utils/committees/committeeIdentity';
import { downloadCommitteeMetricsCsv } from '../../utils/management/dashboardWorkflow';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import {
  buildCommitteeChartData,
  type CommitteeChartPoint,
  type MonthlyPerformanceReport,
} from '../../utils/management/metrics';
import { hasMinRole, resolveAvailableTerms } from '../../utils/rbac/rbac';
import { CommitteeMarker } from '../../core/ui/CommitteeMarker';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { PrintableExecutiveReportButton } from './ExecutiveGovernanceTabs';

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: CommitteeChartPoint }>;
}

function CompletionRateTooltip({ active, payload }: ChartTooltipProps) {
  const point = active && payload && payload[0] ? payload[0].payload : undefined;
  if (!point) return null;
  return (
    <div
      dir="rtl"
      className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] px-3.5 py-2.5 text-xs shadow-lg space-y-1 text-right"
    >
      <div className="font-display font-bold text-[#0F172A] dark:text-[#F1F5F9]">{point.committeeName}</div>
      <div className="text-[#047857] dark:text-[#34D399] font-semibold">
        نسبة الإنجاز: <span className="font-mono-tabular">{point.completionRate}%</span>
      </div>
      <div className="text-[#475569] dark:text-[#CBD5E1]">
        المهام المكتملة: <span className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">{point.completedTasks}</span> من{' '}
        <span className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">{point.totalTasks}</span>
      </div>
      <div className="text-[#475569] dark:text-[#CBD5E1]">
        الفعاليات: <span className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">{point.eventsCount}</span> · الهدف المخطط:{' '}
        <span className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">{point.plannedGoal}</span>
      </div>
    </div>
  );
}

function TaskStatusBreakdownTooltip({ active, payload }: ChartTooltipProps) {
  const point = active && payload && payload[0] ? payload[0].payload : undefined;
  if (!point) return null;
  return (
    <div
      dir="rtl"
      className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] px-3.5 py-2.5 text-xs shadow-lg space-y-1 text-right"
    >
      <div className="font-display font-bold text-[#0F172A] dark:text-[#F1F5F9]">{point.committeeName}</div>
      <div className="text-[#047857] dark:text-[#34D399]">
        مكتملة: <span className="font-mono-tabular font-bold">{point.completedTasks}</span>
      </div>
      <div className="text-[#0369A1] dark:text-[#38BDF8]">
        قيد التنفيذ: <span className="font-mono-tabular font-bold">{point.inProgressTasks}</span>
      </div>
      <div className="text-[#B45309] dark:text-[#FBBF24]">
        قيد الإعداد / متأخرة: <span className="font-mono-tabular font-bold">{point.pendingTasks}</span>
      </div>
    </div>
  );
}

interface DashboardAnalyticsTabProps {
  report: MonthlyPerformanceReport;
  userUid: string | null;
  userRole: UserRole;
  committees: Committee[];
  initiatives: Initiative[];
  unionSettings: UnionSettings;
  budgetEntries: BudgetEntry[];
  allUsers: UserProfile[];
  openSupportCount: number;
  newsPostsCount?: number;
  serverCounts?: AccurateDashboardCounts | null;
  presidentName?: string;
  onFeedback: (msg: string) => void;
}

export function DashboardAnalyticsTab({
  report,
  userUid,
  userRole,
  committees,
  initiatives,
  unionSettings,
  budgetEntries,
  allUsers,
  openSupportCount,
  newsPostsCount = 0,
  serverCounts = null,
  presidentName,
  onFeedback,
}: DashboardAnalyticsTabProps) {
  const confirm = useConfirm();
  const [newTermInput, setNewTermInput] = useState('');
  const [termSaving, setTermSaving] = useState(false);
  const [purgingDemo, setPurgingDemo] = useState(false);

  const [metricsMode, setMetricsMode] = useState<PublicMetricsMode>(
    unionSettings.publicMetricsConfig?.mode ?? 'prep_hidden'
  );
  const [metricsCompletionRate, setMetricsCompletionRate] = useState<string>(
    String(unionSettings.publicMetricsConfig?.completionRate ?? 85)
  );
  const [metricsBeneficiaries, setMetricsBeneficiaries] = useState<string>(
    String(unionSettings.publicMetricsConfig?.beneficiariesCount ?? 150)
  );
  const [metricsSatisfaction, setMetricsSatisfaction] = useState<string>(
    String(unionSettings.publicMetricsConfig?.satisfactionScore ?? 4.7)
  );
  const [metricsHeadline, setMetricsHeadline] = useState<string>(
    unionSettings.publicMetricsConfig?.headline ?? 'أرقام الواجهة الرئيسية'
  );
  const [metricsNote, setMetricsNote] = useState<string>(
    unionSettings.publicMetricsConfig?.note ?? ''
  );
  const [metricsShowCommittees, setMetricsShowCommittees] = useState<boolean>(
    Boolean(unionSettings.publicMetricsConfig?.showCommitteeTargetsPublicly)
  );
  const [savingPublicMetrics, setSavingPublicMetrics] = useState(false);

  useEffect(() => {
    const cfg = unionSettings.publicMetricsConfig;
    if (!cfg) return;
    setMetricsMode(cfg.mode);
    if (typeof cfg.completionRate === 'number') setMetricsCompletionRate(String(cfg.completionRate));
    if (typeof cfg.beneficiariesCount === 'number') setMetricsBeneficiaries(String(cfg.beneficiariesCount));
    if (typeof cfg.satisfactionScore === 'number') setMetricsSatisfaction(String(cfg.satisfactionScore));
    if (cfg.headline !== undefined) setMetricsHeadline(cfg.headline);
    if (cfg.note !== undefined) setMetricsNote(cfg.note);
    setMetricsShowCommittees(Boolean(cfg.showCommitteeTargetsPublicly));
  }, [unionSettings.publicMetricsConfig]);

  const availableTerms = useMemo(
    () => resolveAvailableTerms(unionSettings),
    [unionSettings]
  );
  const activeTermLabel = unionSettings.activeTermLabel || availableTerms[0] || 'خريف 2026';

  const committeeChartData = useMemo(
    () => buildCommitteeChartData(report.committeeRows),
    [report.committeeRows]
  );
  const hasAnyTaskOrEventData = committeeChartData.some(
    (item) => item.totalTasks > 0 || item.eventsCount > 0
  );
  const chartHeight = Math.max(250, committeeChartData.length * 46);

  const handleSelectActiveTerm = async (nextTerm: string) => {
    if (!userUid || !hasMinRole(userRole, 'executive')) return;
    if (!nextTerm.trim() || nextTerm.trim() === activeTermLabel) return;
    setTermSaving(true);
    try {
      await updateUnionTermSettings({
        activeTermLabel: nextTerm.trim(),
        availableTerms,
        updatedByUid: userUid,
      });
      onFeedback(`تم تفعيل الفصل الدراسي «${nextTerm.trim()}» كمؤشر نشط للبوابة.`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر تحديث الفصل الدراسي.'));
    } finally {
      setTermSaving(false);
    }
  };

  const handleAddAndActivateTerm = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !hasMinRole(userRole, 'executive')) return;
    const clean = newTermInput.trim();
    if (clean.length < 2 || clean.length > 40) {
      onFeedback('اسم الفصل الدراسي الجديد يجب أن يكون بين حرفين و40 حرفاً.');
      return;
    }
    setTermSaving(true);
    try {
      await updateUnionTermSettings({
        activeTermLabel: clean,
        availableTerms: Array.from(new Set([clean, ...availableTerms])),
        updatedByUid: userUid,
      });
      setNewTermInput('');
      onFeedback(`تمت إضافة وتفعيل الفصل الدراسي «${clean}» بنجاح.`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر إضافة الفصل الدراسي.'));
    } finally {
      setTermSaving(false);
    }
  };

  const handleSavePublicMetricsConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !hasMinRole(userRole, 'executive')) return;
    setSavingPublicMetrics(true);
    try {
      await updateUnionPublicMetricsConfig({
        updatedByUid: userUid,
        config: {
          mode: metricsMode,
          showCommitteeTargetsPublicly: metricsShowCommittees,
          completionRate: Number(metricsCompletionRate) || 0,
          beneficiariesCount: Number(metricsBeneficiaries) || 0,
          satisfactionScore: Number(metricsSatisfaction) || 0,
          headline: metricsHeadline,
          note: metricsNote,
        },
      });
      onFeedback('تم حفظ إعدادات عرض المؤشرات والتوقعات في الواجهة الرئيسية بنجاح.');
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر حفظ إعدادات المؤشرات.'));
    } finally {
      setSavingPublicMetrics(false);
    }
  };

  const handlePurgeDemoData = async () => {
    if (!userUid || userRole !== 'super_admin') return;
    const confirmed = await confirm({
      title: 'تأكيد تنظيف البيانات التجريبية',
      message:
        'سيتم فحص وحذف أي سجلات تجريبية قديمة متبقية وتصفير الإحصائيات للاستلام الرسمي. هل تريد المتابعة؟',
      confirmLabel: 'فحص وتنظيف',
      tone: 'danger',
    });
    if (!confirmed) return;

    setPurgingDemo(true);
    try {
      const count = await purgeLegacyDemoSeedData(userUid);
      onFeedback(
        count > 0
          ? `تم مسح ${count} سجل تجريبي قديم وتصفير البوابة للاستلام الرسمي.`
          : 'السجلات نظيفة بالفعل — لا توجد أي بيانات تجريبية أو مشاريع مكتملة غير حقيقية.'
      );
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر فحص أو تنظيف السجلات القديمة.'));
    } finally {
      setPurgingDemo(false);
    }
  };

  const handleExportCsv = () => {
    const ok = downloadCommitteeMetricsCsv(report.committeeRows, activeTermLabel);
    onFeedback(
      ok
        ? `تم تصدير تقرير اللجان للفصل «${activeTermLabel}» بصيغة Excel / CSV بنجاح.`
        : 'تعذر تصدير ملف التقرير في هذا المتصفح.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Compact Analytics Header: Active Term Badge + Export CSV + Printable Report */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <CalendarRange className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[#475569] dark:text-[#CBD5E1]">الفصل النشط:</span>
          <span className="font-display font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {activeTermLabel}
          </span>
          <span className="text-[#94A3B8]" aria-hidden="true">·</span>
          <span className="font-mono-tabular text-[#475569] dark:text-[#CBD5E1]">
            {report.committeeRows.length} لجان نشطة
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={report.committeeRows.length === 0}
            onClick={handleExportCsv}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#047857] bg-[#ECFDF5] dark:bg-[#0B2922] text-[#047857] dark:text-[#34D399] text-xs font-bold hover:bg-[#D1FAE5] dark:hover:bg-[#134E4A] disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تصدير CSV</span>
          </button>
          <PrintableExecutiveReportButton
            report={report}
            committees={committees}
            initiatives={initiatives}
            unionSettings={unionSettings}
            budgetEntries={budgetEntries}
            allUsers={allUsers}
            activeMembersCount={allUsers.filter((u) => u.membershipStatus === 'active').length}
            openSupportCount={openSupportCount}
            presidentName={presidentName}
          />
        </div>
      </div>

      {/* Primary KPIs FIRST */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#E2E8F0] dark:divide-[#203959]">
        <article className="p-6 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            <span>نسبة إنجاز المهام</span>
          </div>
          <div className="font-mono-tabular text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {report.activityAndCompletionRate}%
          </div>
          <div className="w-full h-1.5 bg-[#E2E8F0] dark:bg-[#1E3350] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0284C7] transition-all duration-300"
              style={{ width: `${report.activityAndCompletionRate}%` }}
            />
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            المهام المكتملة: <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{report.completedTasksCount}</span> من{' '}
            <span className="font-mono-tabular">{report.totalTasksCount}</span> · الفعاليات المنفذة:{' '}
            <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{report.executedEventsCount}</span>
          </p>
        </article>

        <article className="p-6 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>الحضور والمشاركون</span>
          </div>
          <div className="text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] flex items-baseline gap-2">
            <span className="font-mono-tabular">{report.totalBeneficiaries}</span>
            <span className="font-display text-lg font-bold">طالب</span>
          </div>
          <div className="w-full h-1.5 bg-[#E2E8F0] dark:bg-[#1E3350] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0F172A] dark:bg-[#38BDF8] transition-all duration-300"
              style={{ width: `${report.attendanceReachRate}%` }}
            />
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            نسبة الحضور المسجلة:{' '}
            <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{report.attendanceReachRate}%</span>
          </p>
        </article>

        <article className="p-6 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تقييم المشاركين</span>
          </div>
          <div className="font-mono-tabular text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            <span dir="ltr" className="inline-block">
              {report.averageSatisfactionScore} / 5
            </span>
          </div>
          <div className="w-full h-1.5 bg-[#E2E8F0] dark:bg-[#1E3350] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#10B981] transition-all duration-300"
              style={{ width: `${report.satisfactionPercentage}%` }}
            />
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            متوسط التقييم (<span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{report.satisfactionPercentage}%</span>) بناءً على تقييمات الفعاليات
          </p>
        </article>
      </section>

      {serverCounts && (
        <section
          aria-label="إجمالي سجلات البوابة الموثقة من الخادم"
          className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs"
        >
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            <div className="text-[#475569] dark:text-[#94A3B8]">الأعضاء المعتمدون</div>
            <div className="font-mono-tabular text-lg font-extrabold text-[#047857] dark:text-[#34D399] mt-0.5">
              {serverCounts.activeMembersCount ??
                allUsers.filter((u) => u.membershipStatus === 'active').length}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            <div className="text-[#475569] dark:text-[#94A3B8]">طلبات قيد المراجعة</div>
            <div className="font-mono-tabular text-lg font-extrabold text-[#B45309] dark:text-[#FBBF24] mt-0.5">
              {serverCounts.pendingMembershipsCount ??
                allUsers.filter((u) => u.membershipStatus === 'pending').length}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            <div className="text-[#475569] dark:text-[#94A3B8]">إجمالي الأنشطة والمبادرات</div>
            <div className="font-mono-tabular text-lg font-extrabold text-[#0369A1] dark:text-[#38BDF8] mt-0.5">
              {(serverCounts.totalEventsCount ?? 0) + (serverCounts.totalInitiativesCount ?? 0)}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            <div className="text-[#475569] dark:text-[#94A3B8]">المهام المسجلة</div>
            <div className="font-mono-tabular text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
              {serverCounts.totalTasksCount ?? report.totalTasksCount}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            <div className="text-[#475569] dark:text-[#94A3B8]">الأخبار والبيانات</div>
            <div className="font-mono-tabular text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
              {newsPostsCount}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            <div className="text-[#475569] dark:text-[#94A3B8]">تذاكر الدعم المفتوحة</div>
            <div className="font-mono-tabular text-lg font-extrabold text-[#0369A1] dark:text-[#38BDF8] mt-0.5">
              {serverCounts.openSupportCount ?? openSupportCount}
            </div>
          </div>
        </section>
      )}

      <section aria-label="ملخص تقدم اللجان" className="space-y-4">
        {!hasAnyTaskOrEventData && (
          <div className="p-3.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1] flex items-center justify-between gap-3">
            <span>
              لم تُسجّل مهام أو فعاليات مكتملة بعد في هذا الفصل؛ ستتحدث الرسوم أدناه تلقائياً مع بدء التنفيذ.
            </span>
            <span className="font-mono-tabular font-semibold text-[#0369A1] dark:text-[#38BDF8] shrink-0">
              {committeeChartData.length} لجان نشطة
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <article className="lg:col-span-6 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">تقدم كل لجنة</h2>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">نسبة ما أُنجز من مهام وفعاليات كل لجنة</p>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-[#047857] dark:text-[#34D399] shrink-0">0% – 100%</span>
            </div>

            {committeeChartData.length === 0 ? (
              <div className="h-[240px] flex items-center justify-center text-xs text-[#475569] dark:text-[#94A3B8]">
                لا توجد لجان نشطة لعرضها في الرسم البياني.
              </div>
            ) : (
              <div dir="ltr" className="w-full" style={{ height: chartHeight }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={committeeChartData}
                    layout="vertical"
                    margin={{ top: 6, right: 20, left: 6, bottom: 6 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.28} horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      tickFormatter={(val: number) => `${val}%`}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={145}
                      tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                    />
                    <Tooltip content={<CompletionRateTooltip />} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
                    <Bar
                      dataKey="completionRate"
                      name="نسبة الإنجاز"
                      radius={[0, 6, 6, 0]}
                      barSize={20}
                    >
                      {committeeChartData.map((entry) => (
                        <Cell
                          key={entry.committeeId}
                          fill={
                            resolveCommitteeVisualTheme(
                              entry.committeeId,
                              entry.committeeName
                            ).accentHex
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </article>

          <article className="lg:col-span-6 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">حالة المهام في كل لجنة</h2>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">المهام المكتملة والجارية وقيد الإعداد</p>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] shrink-0">
                {report.totalTasksCount} مهمة
              </span>
            </div>

            {committeeChartData.length === 0 ? (
              <div className="h-[240px] flex items-center justify-center text-xs text-[#475569] dark:text-[#94A3B8]">
                لا توجد لجان نشطة لعرضها في الرسم البياني.
              </div>
            ) : (
              <div dir="ltr" className="w-full" style={{ height: chartHeight }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={committeeChartData}
                    layout="vertical"
                    margin={{ top: 6, right: 20, left: 6, bottom: 6 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.28} horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={145}
                      tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                    />
                    <Tooltip
                      content={<TaskStatusBreakdownTooltip />}
                      cursor={{ fill: 'rgba(148,163,184,0.12)' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Bar
                      dataKey="completedTasks"
                      name="مكتملة"
                      stackId="tasks"
                      fill="#047857"
                      barSize={20}
                    />
                    <Bar
                      dataKey="inProgressTasks"
                      name="قيد التنفيذ"
                      stackId="tasks"
                      fill="#0284C7"
                      barSize={20}
                    />
                    <Bar
                      dataKey="pendingTasks"
                      name="قيد الإعداد / متأخرة"
                      stackId="tasks"
                      fill="#D97706"
                      radius={[0, 6, 6, 0]}
                      barSize={20}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </article>
        </div>
      </section>

      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-x-auto">
        <table className="w-full text-right text-sm border-collapse">
          <thead className="bg-[#0F172A] dark:bg-[#102238] text-white text-xs">
            <tr>
              <th className="py-3.5 px-5 font-semibold">اللجنة الفعّالة</th>
              <th className="py-3.5 px-4 font-semibold">الهدف المخطط</th>
              <th className="py-3.5 px-4 font-semibold">مهام مكتملة</th>
              <th className="py-3.5 px-4 font-semibold">قيد التنفيذ</th>
              <th className="py-3.5 px-4 font-semibold">قيد الإعداد / متأخرة</th>
              <th className="py-3.5 px-4 font-semibold">الفعاليات</th>
              <th className="py-3.5 px-5 font-semibold">نسبة الإنجاز</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
            {report.committeeRows.map((row) => (
              <tr key={row.committeeId} className="hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] transition-colors">
                <td className="py-3.5 px-5 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  <CommitteeMarker
                    committeeId={row.committeeId}
                    committeeName={row.committeeName}
                    compact
                  />
                </td>
                <td className="py-3.5 px-4 font-mono-tabular text-[#475569] dark:text-[#CBD5E1]">{row.plannedGoal}</td>
                <td className="py-3.5 px-4 font-mono-tabular text-[#047857] dark:text-[#34D399] font-semibold">
                  {row.completedTasks}
                </td>
                <td className="py-3.5 px-4 font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
                  {row.inProgressTasks}
                </td>
                <td className="py-3.5 px-4 font-mono-tabular text-[#B45309] dark:text-[#FBBF24]">
                  {row.pendingTasks}
                </td>
                <td className="py-3.5 px-4 font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">{row.eventsCount}</td>
                <td className="py-3.5 px-5 font-mono-tabular font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {row.completionRate}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Collapsible Settings Panel: Term, Public Landing Metrics & Demo Cleanup */}
      <details className="group bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-hidden">
        <summary className="list-none cursor-pointer px-5 py-4 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-[#102238]/60 transition-colors">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                إعدادات الفصل الدراسي والمؤشرات العلنية
              </h2>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                تغيير الفصل النشط، ضبط الأرقام المعروضة للطلبة في الرئيسية، وتنظيف البيانات التجريبية.
              </p>
            </div>
          </div>
          <ChevronDown
            className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] shrink-0 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="px-5 pb-5 pt-3 border-t border-[#E2E8F0] dark:border-[#203959] space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <CalendarRange className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>تبديل الفصل الدراسي:</span>
            </div>
            <select
              aria-label="اختيار الفصل الدراسي النشط"
              disabled={termSaving}
              value={activeTermLabel}
              onChange={(e) => void handleSelectActiveTerm(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] disabled:opacity-50"
            >
              {availableTerms.map((term) => (
                <option key={term} value={term}>
                  {term}
                </option>
              ))}
            </select>

            <form onSubmit={handleAddAndActivateTerm} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newTermInput}
                onChange={(e) => setNewTermInput(e.target.value)}
                placeholder="إضافة فصل جديد (مثلاً: ربيع 2027)"
                aria-label="إضافة فصل دراسي جديد"
                className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 text-xs w-44"
              />
              <button
                type="submit"
                disabled={termSaving || newTermInput.trim().length < 2}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] hover:border-[#0F172A] dark:hover:border-[#64748B] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تفعيل</span>
              </button>
            </form>
          </div>

          <form
            onSubmit={handleSavePublicMetricsConfig}
            className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238]/60 p-4 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  المؤشرات العامة المعروضة للطلبة في الرئيسية
                </h3>
                <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                  أخفِ أرقام البداية الصفرية أو اعرض تقديرات وتوقعات معتمدة.
                </p>
              </div>
              <button
                type="submit"
                disabled={savingPublicMetrics}
                className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 shrink-0"
              >
                {savingPublicMetrics ? 'جارٍ الحفظ...' : 'حفظ إعدادات الواجهة'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pub-metrics-mode" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  طريقة العرض في الصفحة الرئيسية
                </label>
                <select
                  id="pub-metrics-mode"
                  value={metricsMode}
                  onChange={(e) => setMetricsMode(e.target.value as PublicMetricsMode)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  <option value="prep_hidden">إخفاء أرقام الإنجاز مؤقتاً (فترة الاستعداد والبداية)</option>
                  <option value="manual_override">أرقام تقديرية وتوقعات البداية (تعديل يدوي)</option>
                  <option value="live_auto">عرض الإحصائيات الفعلية تلقائياً</option>
                </select>
              </div>

              <div>
                <label htmlFor="pub-metrics-headline" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  عنوان قسم المؤشرات للطلبة
                </label>
                <input
                  id="pub-metrics-headline"
                  type="text"
                  value={metricsHeadline}
                  onChange={(e) => setMetricsHeadline(e.target.value)}
                  placeholder="أرقام الواجهة الرئيسية"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
            </div>

            {metricsMode === 'manual_override' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label htmlFor="pub-rate" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    نسبة النجاح / الإنجاز (%)
                  </label>
                  <input
                    id="pub-rate"
                    type="number"
                    min={0}
                    max={100}
                    value={metricsCompletionRate}
                    onChange={(e) => setMetricsCompletionRate(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="pub-beneficiaries" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    الطلبة المستهدفون / الحضور
                  </label>
                  <input
                    id="pub-beneficiaries"
                    type="number"
                    min={0}
                    value={metricsBeneficiaries}
                    onChange={(e) => setMetricsBeneficiaries(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="pub-sat" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    متوسط التقييم (من 5)
                  </label>
                  <input
                    id="pub-sat"
                    type="number"
                    min={0}
                    max={5}
                    step="0.1"
                    value={metricsSatisfaction}
                    onChange={(e) => setMetricsSatisfaction(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="pub-note" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    ملاحظة توضيحية للطلبة (اختياري)
                  </label>
                  <input
                    id="pub-note"
                    type="text"
                    value={metricsNote}
                    onChange={(e) => setMetricsNote(e.target.value)}
                    placeholder="أرقام متوقعة لخطة الفصل الحالي قابلة للتحديث"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
              <input
                type="checkbox"
                checked={metricsShowCommittees}
                onChange={(e) => setMetricsShowCommittees(e.target.checked)}
                className="rounded border-[#CBD5E1] dark:border-[#334155]"
              />
              <span>إظهار جدول نسب إنجاز اللجان التفصيلي في الواجهة الرئيسية للطلبة</span>
            </label>
          </form>

          {userRole === 'super_admin' && (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 text-xs">
                <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">جاهزية الاستلام الرسمي للبوابة</div>
                <p className="text-[#475569] dark:text-[#CBD5E1]">
                  تبدأ الإحصائيات من الصفر وتُحسب تلقائياً فقط من المهام والفعاليات التي يديرها الاتحاد فعلياً.
                </p>
              </div>
              <button
                type="button"
                disabled={purgingDemo}
                onClick={() => void handlePurgeDemoData()}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] hover:border-[#0F172A] dark:hover:border-[#64748B] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
              >
                {purgingDemo ? 'جارٍ الفحص والتنظيف...' : 'تنظيف أي بيانات تجريبية متبقية'}
              </button>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
