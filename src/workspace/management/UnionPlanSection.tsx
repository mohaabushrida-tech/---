/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: UnionPlanSectionProps، UnionPlanSection
 */
import {
  Briefcase,
  Check,
  Code2,
  Copy,
  Download,
  Droplets,
  Eye,
  FileText,
  Layers,
  ListChecks,
  Printer,
  Ruler,
  Shield,
  Users,
  Wallet,
} from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import type {
  BudgetEntry,
  Committee,
  CouncilTask,
  Initiative,
  MemberDirectoryEntry,
  RoleAssignment,
  SafetyValveGovernance,
  TaskForce,
  UnionSettings,
  UserProfile,
} from '../../types/itsu';
import { paginateListChunks } from '../../utils/media/documentPagination';
import type { MonthlyPerformanceReport } from '../../utils/management/metrics';
import { PRINT_FORMAT_SPECS, triggerIsolatedPrint } from '../../utils/media/printSystem';
import {
  buildUnionPlanData,
  formatUnionPlanJson,
  formatUnionPlanMarkdown,
  formatUnionPlanPlainText,
} from '../../utils/management/unionPlan';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { DocumentPreviewModal } from '../templates-print/DocumentPreviewModal';
import { DocumentPagesStack, FixedDocumentSheet } from '../templates-print/FixedDocumentSheet';
import { ItsuLogo } from '../../core/ui/ItsuBrand';
import { PrinterCalibrationModal } from '../templates-print/PrinterCalibrationModal';
import { DocumentDimensionFrame, type PaperPresetState } from '../templates-print/TemplatePrintToolbar';

export interface UnionPlanSectionProps {
  unionSettings: UnionSettings;
  committees: Committee[];
  departments: string[];
  taskForces: TaskForce[];
  initiatives: Initiative[];
  tasks?: CouncilTask[];
  budgetEntries?: BudgetEntry[];
  allUsers: UserProfile[];
  memberDirectory?: MemberDirectoryEntry[];
  allRoles: RoleAssignment[];
  safetyValveGovernance: SafetyValveGovernance | null;
  report?: MonthlyPerformanceReport | null;
  presidentName?: string | null;
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const bom = '\uFEFF';
  const blob = new Blob([bom, content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function UnionPlanSection({
  unionSettings,
  committees,
  departments,
  taskForces,
  initiatives,
  tasks = [],
  budgetEntries = [],
  allUsers,
  memberDirectory = [],
  allRoles,
  safetyValveGovernance,
  report,
  presidentName,
}: UnionPlanSectionProps) {
  const confirm = useConfirm();
  const printSheetRef = useRef<HTMLDivElement>(null);

  const [copiedMode, setCopiedMode] = useState<'txt' | 'md' | 'json' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [textFormat, setTextFormat] = useState<'plain' | 'markdown' | 'json'>('plain');
  const [inkSaver, setInkSaver] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [paperState, setPaperState] = useState<PaperPresetState>(() => ({
    format: 'a4-portrait',
    custom: {
      widthMm: PRINT_FORMAT_SPECS['a4-portrait'].widthMm,
      heightMm: PRINT_FORMAT_SPECS['a4-portrait'].heightMm,
      marginMm: PRINT_FORMAT_SPECS['a4-portrait'].defaultMarginMm,
      scalePercent: 100,
    },
  }));

  const planData = useMemo(
    () =>
      buildUnionPlanData({
        unionSettings,
        committees,
        departmentsOverride: departments,
        taskForces,
        initiatives,
        tasks,
        budgetEntries,
        allUsers,
        memberDirectory,
        allRoles,
        safetyValveGovernance,
        report,
        presidentName,
      }),
    [
      unionSettings,
      committees,
      departments,
      taskForces,
      initiatives,
      tasks,
      budgetEntries,
      allUsers,
      memberDirectory,
      allRoles,
      safetyValveGovernance,
      report,
      presidentName,
    ]
  );

  const markdownText = useMemo(() => formatUnionPlanMarkdown(planData), [planData]);
  const plainText = useMemo(() => formatUnionPlanPlainText(planData), [planData]);
  const jsonText = useMemo(() => formatUnionPlanJson(planData), [planData]);

  const handleDownload = (ext: 'md' | 'txt' | 'json') => {
    const code = planData.unionCode || 'ITSU';
    const dateStamp = planData.generatedDateLabel;
    if (ext === 'md') {
      downloadTextFile(`${code}-Operational-Plan-${dateStamp}.md`, markdownText, 'text/markdown');
      setFeedback('تم تنزيل الخطة التشغيلية للاتحاد بصيغة Markdown (.md) بنجاح.');
    } else if (ext === 'json') {
      downloadTextFile(`${code}-Operational-Data-${dateStamp}.json`, jsonText, 'application/json');
      setFeedback('تم تنزيل ملف البيانات التشغيلية المهيكلة (.json) بنجاح.');
    } else {
      downloadTextFile(`${code}-Operational-Plan-${dateStamp}.txt`, plainText, 'text/plain');
      setFeedback('تم تنزيل التقرير النصي للخطة التشغيلية (.txt) بنجاح.');
    }
  };

  const handleCopy = async (mode: 'txt' | 'md' | 'json') => {
    const content =
      mode === 'md' ? markdownText : mode === 'json' ? jsonText : plainText;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMode(mode);
      setFeedback('تم نسخ الخطة التشغيلية إلى الحافظة بنجاح.');
      setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      setFeedback('تعذر النسخ التلقائي؛ يمكنك التحديد والنسخ مباشرة من مربع المعاينة أدناه.');
    }
  };

  const handlePrintPdf = async () => {
    const confirmed = await confirm({
      title: 'طباعة / حفظ الخطة التشغيلية PDF (A4)',
      message: `سيتم إعداد الخطة التشغيلية لـ «${planData.unionName}» للفصل (${planData.academicYear}) للطباعة أو الحفظ بصيغة PDF بمقاس A4.`,
      confirmLabel: 'طباعة / حفظ PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(printSheetRef.current, paperState.format, paperState.custom, {
      inkSaver,
    });
  };

  const previewContent =
    textFormat === 'markdown' ? markdownText : textFormat === 'json' ? jsonText : plainText;

  const planHeader = (
    <div className="space-y-2">
      <div className="itsu-identity-ribbon" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3 pb-3 border-b-2 border-[#0284C7]">
        <div className="space-y-1">
          <ItsuLogo
            variant="horizontal"
            theme="dark"
            compact
            brandName={planData.unionName}
            institutionSubtitle={`${planData.institutionLabel} · ${planData.universityLabel}`}
            brandCode={planData.unionCode}
          />
          <div className="text-[11px] text-[#475569]">
            وثيقة هيكلية الموقع والخطة التشغيلية الفصلية · {planData.academicYear}
          </div>
        </div>

        <div className="text-left text-[11px] text-[#475569] space-y-0.5 shrink-0">
          <div className="font-mono-tabular font-bold text-[#0F172A]">
            {planData.unionCode} · {planData.academicYear}
          </div>
          <div>
            تاريخ التقرير:{' '}
            <span className="font-mono-tabular text-[#0F172A]">
              {planData.generatedDateLabel}
            </span>
          </div>
          <div>
            الاعتماد: <strong className="text-[#0F172A]">{planData.presidentName}</strong>
          </div>
        </div>
      </div>
    </div>
  );

  // Dynamically paginate heterogeneous sections so zero records are ever truncated
  const committeeChunks = paginateListChunks(planData.committees.rows, 8);
  const deptChunks = paginateListChunks(planData.membershipStats.byDepartment, 8);
  const tfChunks = paginateListChunks(planData.taskForces.items, 5);
  const initChunks = paginateListChunks(planData.initiatives.items, 5);
  const matrixPagesCount = Math.max(committeeChunks.length, deptChunks.length);
  const programPagesCount = Math.max(tfChunks.length, initChunks.length);

  interface DossierSheetSpec {
    key: string;
    bottomLeft: string;
    footer?: ReactNode;
    isLast?: boolean;
    body: ReactNode;
  }

  const dossierSheets: DossierSheetSpec[] = [];

  // Sheet 1: Portal Architecture & KPIs
  dossierSheets.push({
    key: 'arch-kpis',
    bottomLeft: `${planData.unionName} · ${planData.universityLabel}`,
    body: (
      <div className="space-y-4">
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-1.5">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                أولاً: هيكلية البوابة وآلية عمل المنصة (
                <span className="font-mono-tabular">{planData.portalArchitecture.length}</span> ركائز تشغيلية)
              </h3>
            </div>
            <span className="text-[11px] text-[#475569]">مرجع معماري لبوابة الاتحاد</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            {planData.portalArchitecture.map((pillar) => (
              <div
                key={pillar.id}
                className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-[11px] font-bold text-[#0369A1]">
                    0{pillar.order}
                  </span>
                  <span className="text-[10.5px] font-semibold text-[#047857] truncate">
                    {pillar.scope}
                  </span>
                </div>
                <div className="font-bold text-[#0F172A] text-[11.5px]">{pillar.title}</div>
                <p className="text-[10.5px] text-[#475569] leading-relaxed">{pillar.workflow}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-1.5">
            <h3 className="font-display text-sm font-bold text-[#0F172A]">
              ثانياً: إسقاط الهيكلة على التنفيذ الحي للاتحاد
            </h3>
            <span className="text-[11px] text-[#475569]">بيانات فورية من قاعدة الاتحاد</span>
          </div>

          <div className="grid grid-cols-4 gap-3">
            <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
              <div className="text-[11px] font-semibold text-[#475569]">الأعضاء المعتمدون</div>
              <div className="font-mono-tabular text-xl font-extrabold text-[#0F172A]">
                {planData.membershipStats.activeCount}
              </div>
              <div className="text-[10.5px] text-[#475569]">
                قيد المراجعة:{' '}
                <span className="font-mono-tabular font-semibold text-[#0F172A]">
                  {planData.membershipStats.pendingCount}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
              <div className="text-[11px] font-semibold text-[#475569]">تحقيق أهداف اللجان</div>
              <div className="font-mono-tabular text-xl font-extrabold text-[#0F172A]">
                {planData.committees.overallAttainmentPercent}%
              </div>
              <div className="text-[10.5px] text-[#475569]">
                <span className="font-mono-tabular">
                  {planData.committees.totalCompletedOutcomes}
                </span>{' '}
                منجز من أصل{' '}
                <span className="font-mono-tabular">{planData.committees.totalPlannedGoals}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
              <div className="text-[11px] font-semibold text-[#475569]">إنجاز مهام المجلس</div>
              <div className="font-mono-tabular text-xl font-extrabold text-[#0F172A]">
                {planData.tasksSummary.completionPercent}%
              </div>
              <div className="text-[10.5px] text-[#475569]">
                <span className="font-mono-tabular">{planData.tasksSummary.completed}</span> مكتملة ·{' '}
                <span className="font-mono-tabular">{planData.tasksSummary.overdue}</span> متأخرة
              </div>
            </div>

            <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
              <div className="text-[11px] font-semibold text-[#475569]">الأثر والفعاليات</div>
              <div className="font-mono-tabular text-xl font-extrabold text-[#0F172A]">
                {planData.performance.totalBeneficiaries}
              </div>
              <div className="text-[10.5px] text-[#475569]">
                <span className="font-mono-tabular">
                  {planData.performance.executedEventsCount}
                </span>{' '}
                فعالية · رضا{' '}
                <span className="font-mono-tabular">
                  {planData.performance.satisfactionPercentage}%
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    ),
  });

  // Matrix sheets (Committees + Departments + Budget on first matrix sheet)
  for (let mIdx = 0; mIdx < matrixPagesCount; mIdx += 1) {
    const commRows = committeeChunks[mIdx] ?? [];
    const deptRows = deptChunks[mIdx] ?? [];
    const isFirstMatrix = mIdx === 0;

    dossierSheets.push({
      key: `matrix-${mIdx}`,
      bottomLeft: `${planData.unionName} · اللجان والميزانية${isFirstMatrix ? '' : ` (تابع ${mIdx + 1})`}`,
      body: (
        <div className="space-y-4">
          {commRows.length > 0 || isFirstMatrix ? (
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-1.5">
                <div className="flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    1. جدول تنفيذ اللجان والمستهدفات الفصلية (
                    <span className="font-mono-tabular">{planData.committees.activeCount}</span> مفعّلة /{' '}
                    <span className="font-mono-tabular">{planData.committees.total}</span> إجمالي)
                    {!isFirstMatrix ? ' — تابع' : ''}
                  </h3>
                </div>
              </div>

              {planData.committees.rows.length === 0 ? (
                <div className="border border-[#E2E8F0] rounded-lg p-5 text-center text-xs text-[#475569]">
                  لا توجد لجان مسجلة في النظام بعد؛ يمكن إضافتها من تبويب «اللجان والأقسام».
                </div>
              ) : (
                <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
                  <table className="w-full text-right text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-semibold">
                        <th className="py-2 px-2.5">اللجنة</th>
                        <th className="py-2 px-2.5">المنسق</th>
                        <th className="py-2 px-2">الأعضاء</th>
                        <th className="py-2 px-2">المهام</th>
                        <th className="py-2 px-2">الفعاليات</th>
                        <th className="py-2 px-2">الهدف</th>
                        <th className="py-2 px-2">التحقق</th>
                        <th className="py-2 px-2">الحالة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {commRows.map((row) => (
                        <tr key={row.committeeId}>
                          <td className="py-1.5 px-2.5">
                            <div className="font-bold text-[#0F172A]">{row.committeeName}</div>
                          </td>
                          <td className="py-1.5 px-2.5 text-[#0F172A]">{row.headName}</td>
                          <td className="py-1.5 px-2 font-mono-tabular font-semibold text-[#0F172A]">
                            {row.activeMembersCount}
                          </td>
                          <td className="py-1.5 px-2 font-mono-tabular text-[#0F172A]">
                            {row.completedTasks}/{row.totalTasks}
                          </td>
                          <td className="py-1.5 px-2 font-mono-tabular text-[#0F172A]">
                            {row.eventsCount}
                          </td>
                          <td className="py-1.5 px-2 font-mono-tabular text-[#0F172A]">
                            {row.plannedGoal}
                          </td>
                          <td className="py-1.5 px-2 font-mono-tabular font-bold text-[#0369A1]">
                            {row.attainmentPercent}%
                          </td>
                          <td className="py-1.5 px-2 font-semibold">
                            <span
                              className={
                                !row.isActive
                                  ? 'text-[#64748B]'
                                  : row.attainmentPercent >= 100
                                    ? 'text-[#047857]'
                                    : row.attainmentPercent >= 50
                                      ? 'text-[#0369A1]'
                                      : 'text-[#B45309]'
                              }
                            >
                              {row.statusLabel}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : null}

          <section className={isFirstMatrix ? 'grid grid-cols-12 gap-4' : 'space-y-2'}>
            {deptRows.length > 0 || isFirstMatrix ? (
              <div className={isFirstMatrix ? 'col-span-7 border border-[#E2E8F0] rounded-lg p-3.5 space-y-2' : 'border border-[#E2E8F0] rounded-lg p-3.5 space-y-2'}>
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                    <h3 className="font-display text-xs font-bold text-[#0F172A]">
                      2. توزيع الأعضاء المعتمدين على الأقسام العلمية {!isFirstMatrix ? '(تابع)' : ''}
                    </h3>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#475569]">
                    {planData.membershipStats.byDepartment.length} أقسام
                  </span>
                </div>

                {planData.membershipStats.byDepartment.length === 0 ? (
                  <p className="text-xs text-[#475569]">لا توجد أقسام مضافة بعد.</p>
                ) : (
                  <div className="divide-y divide-[#E2E8F0] text-xs">
                    {deptRows.map((dept) => (
                      <div
                        key={dept.name}
                        className="py-1.5 flex items-center justify-between gap-3"
                      >
                        <span className="font-semibold text-[#0F172A]">{dept.name}</span>
                        <div className="flex items-center gap-3 font-mono-tabular text-[#475569]">
                          <span className="font-bold text-[#0F172A]">{dept.count} عضو</span>
                          <span className="text-[#0369A1] w-10 text-left">{dept.percentage}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {isFirstMatrix && (
              <div className="col-span-5 border border-[#E2E8F0] rounded-lg p-3.5 space-y-2">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                    <h3 className="font-display text-xs font-bold text-[#0F172A]">
                      3. الموقف المالي والميزانية
                    </h3>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#475569]">
                    {planData.budget.entriesCount} قيد
                  </span>
                </div>

                <div className="divide-y divide-[#E2E8F0] text-xs">
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-[#475569]">إجمالي المخصصات</span>
                    <span className="font-mono-tabular font-bold text-[#0F172A]">
                      {planData.budget.totalAllocated.toLocaleString('en-US')} د.ل
                    </span>
                  </div>
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-[#475569]">المصروفات المنفذة</span>
                    <span className="font-mono-tabular font-bold text-[#B45309]">
                      {planData.budget.totalSpent.toLocaleString('en-US')} د.ل
                    </span>
                  </div>
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-[#475569]">الرصيد المتبقي</span>
                    <span className="font-mono-tabular font-bold text-[#047857]">
                      {planData.budget.remainingBalance.toLocaleString('en-US')} د.ل
                    </span>
                  </div>
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-[#475569]">نسبة استغلال الميزانية</span>
                    <span className="font-mono-tabular font-bold text-[#0369A1]">
                      {planData.budget.utilizationPercent}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      ),
    });
  }

  // Task Forces + Initiatives + Governance Charter sheets (Governance + Sign-Off always on final sheet)
  for (let pIdx = 0; pIdx < programPagesCount; pIdx += 1) {
    const tfRows = tfChunks[pIdx] ?? [];
    const initRows = initChunks[pIdx] ?? [];
    const isLastProgramSheet = pIdx === programPagesCount - 1;

    dossierSheets.push({
      key: `programs-${pIdx}`,
      bottomLeft: `${planData.unionName} · ${isLastProgramSheet ? 'الحوكمة والاعتماد' : `فرق العمل والمبادرات (تابع ${pIdx + 1})`}`,
      isLast: isLastProgramSheet,
      footer: isLastProgramSheet ? (
        <div className="grid grid-cols-2 items-end gap-4 pt-3 border-t border-[#E2E8F0] text-xs">
          <div className="space-y-1">
            <div className="font-bold text-[#0F172A]">اعتماد {planData.presidentName}</div>
            <div className="text-[#475569]">{planData.unionName}</div>
            <div className="h-8 border-b border-dashed border-[#CBD5E1] w-48" />
          </div>
          <div className="h-10" aria-hidden="true" />
        </div>
      ) : undefined,
      body: (
        <div className="space-y-3.5">
          <section className="grid grid-cols-2 gap-3.5">
            <div className="border border-[#E2E8F0] rounded-lg p-3 space-y-1.5">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                <div className="flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <h3 className="font-display text-xs font-bold text-[#0F172A]">
                    4. فرق العمل المؤقتة {pIdx > 0 ? '(تابع)' : ''}
                  </h3>
                </div>
                <span className="font-mono-tabular text-[10.5px] text-[#475569]">
                  {planData.taskForces.activeCount} نشطة · {planData.taskForces.completedCount} منجزة
                </span>
              </div>

              {planData.taskForces.items.length === 0 ? (
                <p className="text-[11px] text-[#475569]">لا توجد فرق عمل مؤقتة مسجلة حالياً.</p>
              ) : tfRows.length === 0 ? (
                <p className="text-[11px] text-[#64748B]">تم استعراض كامل فرق العمل في الصفحة السابقة.</p>
              ) : (
                <div className="divide-y divide-[#E2E8F0] text-[11px]">
                  {tfRows.map((tf) => (
                    <div key={tf.id} className="py-1 flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#0F172A]">{tf.title}</div>
                        <div className="text-[10px] text-[#475569]">
                          {tf.committeeName} · {tf.coordinatorName}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-semibold ${
                          tf.status === 'active' ? 'text-[#047857]' : 'text-[#64748B]'
                        }`}
                      >
                        {tf.status === 'active' ? 'نشطة' : 'منجزة'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-[#E2E8F0] rounded-lg p-3 space-y-1.5">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                <div className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <h3 className="font-display text-xs font-bold text-[#0F172A]">
                    5. المبادرات والبرامج الطلابية {pIdx > 0 ? '(تابع)' : ''}
                  </h3>
                </div>
                <span className="font-mono-tabular text-[10.5px] text-[#475569]">
                  {planData.initiatives.openCount} مفتوحة · {planData.initiatives.total} إجمالي
                </span>
              </div>

              {planData.initiatives.items.length === 0 ? (
                <p className="text-[11px] text-[#475569]">لا توجد مبادرات أو دورات منشورة حالياً.</p>
              ) : initRows.length === 0 ? (
                <p className="text-[11px] text-[#64748B]">تم استعراض كامل المبادرات في الصفحة السابقة.</p>
              ) : (
                <div className="divide-y divide-[#E2E8F0] text-[11px]">
                  {initRows.map((init) => (
                    <div key={init.id} className="py-1 flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#0F172A]">{init.title}</div>
                        <div className="text-[10px] text-[#475569]">
                          {init.category} · {init.committeeName} ({init.acceptedCount ?? 0}/{init.capacity})
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-semibold ${
                          init.status === 'open'
                            ? 'text-[#047857]'
                            : init.status === 'registration_closed'
                              ? 'text-[#B45309]'
                              : 'text-[#64748B]'
                        }`}
                      >
                        {init.status === 'open'
                          ? 'مفتوحة'
                          : init.status === 'registration_closed'
                            ? 'مغلقة'
                            : 'منتهية'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {isLastProgramSheet && (
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-1.5">
                <div className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                  <h3 className="font-display text-xs font-bold text-[#0F172A]">
                    6. ميثاق الحوكمة والصلاحيات (
                    <span className="font-mono-tabular">{planData.governance.rolesCount}</span> أدوار ·{' '}
                    <span className="font-mono-tabular">{planData.governance.permissionsCount}</span> أذونات تفويضية)
                  </h3>
                </div>
                <span className="text-[10.5px] font-mono-tabular text-[#475569]">
                  مفوّضون: {planData.governance.delegatedCouncilUsersCount}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-[11px]">
                <div className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                  <div className="text-[#475569] text-[10px]">مسؤولو استمرارية الرئاسة</div>
                  <div className="font-mono-tabular font-bold text-[#0F172A]">
                    {planData.safetyValve.guardiansCount} / {planData.safetyValve.guardiansTargetCount} منتخبين
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                  <div className="text-[#475569] text-[10px]">مهلة عدم نشاط القيادة</div>
                  <div className="font-mono-tabular font-bold text-[#0F172A]">
                    {planData.safetyValve.inactivityDaysThreshold} يوماً متصلة
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                  <div className="text-[#475569] text-[10px]">مفتاح الاسترداد المشفر</div>
                  <div className="font-bold text-[#0F172A]">
                    {planData.safetyValve.isRecoveryConfigured ? 'مهيأ (SHA-256)' : 'بانتظار الإعداد'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[10.5px]">
                {planData.governance.permissionDefinitions.map((perm, idx) => (
                  <div
                    key={perm.key}
                    className="p-2 rounded-lg border border-[#E2E8F0] bg-white space-y-0.5"
                  >
                    <div className="font-bold text-[#0F172A]">
                      <span className="font-mono-tabular text-[#0369A1]">{idx + 1}. </span>
                      {perm.label}
                    </div>
                    <div className="text-[10px] text-[#475569] leading-snug">
                      {perm.description}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ),
    });
  }

  const totalPages = dossierSheets.length;
  const renderDossierSheets = (attachRef?: RefObject<HTMLDivElement | null>) => (
    <DocumentPagesStack stackRef={attachRef}>
      {dossierSheets.map((sheet, idx) => (
        <FixedDocumentSheet
          key={sheet.key}
          paperState={paperState}
          pageNumber={idx + 1}
          totalPages={totalPages}
          inkSaver={inkSaver}
          showSealSlot={Boolean(sheet.isLast)}
          bottomLeftText={sheet.bottomLeft}
          bottomRightText={planData.academicYear}
          header={planHeader}
          footer={sheet.footer}
        >
          {sheet.body}
        </FixedDocumentSheet>
      ))}
    </DocumentPagesStack>
  );

  return (
    <div className="space-y-6">
      {/* Top Action Toolbar */}
      <div className="print:hidden bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
              الخطة التشغيلية الحية · {planData.institutionLabel} · {planData.universityLabel}
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] text-balance">
              خطة عمل {planData.unionName} ({planData.academicYear})
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] max-w-3xl leading-relaxed">
              شرح هيكلية بوابة الاتحاد وآلية عملها التشغيلية، مقروناً بالبيانات الحية: الأعضاء المعتمدون، أهداف اللجان وإنجاز المهام، المبادرات وفرق العمل، الميزانية، والصلاحيات واستمرارية الرئاسة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleDownload('md')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>Markdown</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownload('json')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] whitespace-nowrap shrink-0"
            >
              <Code2 className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
              <span>JSON</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void handleCopy(
                  textFormat === 'markdown' ? 'md' : textFormat === 'json' ? 'json' : 'txt'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] whitespace-nowrap shrink-0"
            >
              {copiedMode ? (
                <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
              )}
              <span>{copiedMode ? 'تم النسخ' : 'نسخ التقرير'}</span>
            </button>

            <button
              type="button"
              onClick={() => setInkSaver((prev) => !prev)}
              aria-pressed={inkSaver}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                inkSaver
                  ? 'bg-[#047857] text-white border-[#047857]'
                  : 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
              <span>توفير الحبر</span>
            </button>

            <button
              type="button"
              onClick={() => setCalibrationOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap shrink-0"
            >
              <Ruler className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
              <span>معايرة الطابعة</span>
            </button>

            <button
              type="button"
              onClick={() => setFullPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#047857] hover:bg-[#059669] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>معاينة كاملة</span>
            </button>

            <button
              type="button"
              onClick={() => void handlePrintPdf()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة / حفظ PDF ({totalPages} صفحات A4)</span>
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="print:hidden p-3.5 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs font-medium text-[#047857] dark:text-[#6EE7B7]"
        >
          {feedback}
        </div>
      )}

      {/* Printable A4 Multi-Page Operational Dossier (Fixed Scaled Sheets) */}
      <div dir="rtl" className="max-w-3xl mx-auto">
        <DocumentDimensionFrame
          paperState={paperState}
          pageCount={totalPages}
          inkSaver={inkSaver}
          onOpenFullPreview={() => setFullPreviewOpen(true)}
          onAutoReduceScale={() =>
            setPaperState((prev) => ({
              ...prev,
              custom: {
                ...prev.custom,
                scalePercent: Math.max(70, (prev.custom.scalePercent ?? 100) - 5),
              },
            }))
          }
        >
          {renderDossierSheets(printSheetRef)}
        </DocumentDimensionFrame>
      </div>

      {/* Exportable Plain / Markdown / JSON Text Box */}
      <section className="print:hidden bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            معاينة ونسخ الخطة التشغيلية القابلة للمشاركة
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#102238] rounded-lg">
            <button
              type="button"
              onClick={() => setTextFormat('plain')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                textFormat === 'plain'
                  ? 'bg-white dark:bg-[#0284C7] text-[#0F172A] dark:text-white shadow-xs'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              نص منسّق
            </button>
            <button
              type="button"
              onClick={() => setTextFormat('markdown')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                textFormat === 'markdown'
                  ? 'bg-white dark:bg-[#0284C7] text-[#0F172A] dark:text-white shadow-xs'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              Markdown
            </button>
            <button
              type="button"
              onClick={() => setTextFormat('json')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                textFormat === 'json'
                  ? 'bg-white dark:bg-[#0284C7] text-[#0F172A] dark:text-white shadow-xs'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              JSON
            </button>
          </div>
        </div>

        <textarea
          readOnly
          aria-label="نص الخطة التشغيلية للنسخ"
          dir={textFormat === 'json' ? 'ltr' : 'rtl'}
          value={previewContent}
          rows={10}
          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] p-3 text-xs font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]"
        />
      </section>

      <DocumentPreviewModal
        isOpen={fullPreviewOpen}
        onClose={() => setFullPreviewOpen(false)}
        title={`خطة عمل ${planData.unionName} (${planData.academicYear})`}
        paperState={paperState}
        pageCount={totalPages}
        inkSaver={inkSaver}
        onToggleInkSaver={setInkSaver}
        onPrint={() => void handlePrintPdf()}
      >
        {renderDossierSheets()}
      </DocumentPreviewModal>

      <PrinterCalibrationModal
        isOpen={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
      />
    </div>
  );
}
