import {
  Building2,
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  FileText,
  Layers,
  Plus,
  Printer,
  RotateCcw,
  Settings2,
  Shield,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type {
  Committee,
  Initiative,
  RoleAssignment,
  SafetyValveGovernance,
  TaskForce,
  UnionSettings,
  UserProfile,
} from '../types/itsu';
import type { MonthlyPerformanceReport } from '../utils/metrics';
import { triggerIsolatedPrint } from '../utils/printSystem';
import {
  buildUnionPlanData,
  DEFAULT_PLATFORM_MODULES,
  formatUnionPlanJson,
  formatUnionPlanMarkdown,
  formatUnionPlanPlainText,
  UNION_FACULTY_PRESETS,
  type UnionBlueprintOverrides,
  type UnionBlueprintPresetId,
} from '../utils/unionPlan';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import { ItsuLogo } from './ItsuBrand';

export interface UnionPlanSectionProps {
  unionSettings: UnionSettings;
  committees: Committee[];
  departments: string[];
  taskForces: TaskForce[];
  initiatives: Initiative[];
  allUsers: UserProfile[];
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
  allUsers,
  allRoles,
  safetyValveGovernance,
  report,
  presidentName,
}: UnionPlanSectionProps) {
  const confirm = useConfirm();
  const printSheetRef = useRef<HTMLElement>(null);

  const [copiedMode, setCopiedMode] = useState<'txt' | 'md' | 'json' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [textFormat, setTextFormat] = useState<'plain' | 'markdown' | 'json'>('plain');

  // Multi-union customizer state
  const [presetId, setPresetId] = useState<UnionBlueprintPresetId>('live_itsu');
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [customUnionName, setCustomUnionName] = useState('');
  const [customUnionCode, setCustomUnionCode] = useState('');
  const [customFaculty, setCustomFaculty] = useState('');
  const [customUniversity, setCustomUniversity] = useState('');
  const [customEmail, setCustomEmail] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [customYear, setCustomYear] = useState('2026 / 2027');
  const [customPresident, setCustomPresident] = useState('');
  const [customBudgetCycle, setCustomBudgetCycle] = useState('');
  const [customSafetyDays, setCustomSafetyDays] = useState(14);
  const [customGuardiansCount, setCustomGuardiansCount] = useState(3);
  const [customNotes, setCustomNotes] = useState('');
  const [customDepts, setCustomDepts] = useState<string[]>([]);
  const [newDeptInput, setNewDeptInput] = useState('');
  const [customCommittees, setCustomCommittees] = useState<Committee[]>([]);
  const [enabledModuleIds, setEnabledModuleIds] = useState<string[]>(
    DEFAULT_PLATFORM_MODULES.map((m) => m.id)
  );

  const applyPreset = (id: UnionBlueprintPresetId) => {
    setPresetId(id);
    if (id === 'live_itsu') {
      setCustomUnionName('');
      setCustomUnionCode('');
      setCustomFaculty('');
      setCustomUniversity('');
      setCustomEmail('');
      setCustomDomain('');
      setCustomPresident('');
      setCustomBudgetCycle('');
      setCustomDepts([]);
      setCustomCommittees([]);
      setCustomSafetyDays(14);
      setCustomGuardiansCount(3);
      setCustomNotes('');
      setEnabledModuleIds(DEFAULT_PLATFORM_MODULES.map((m) => m.id));
      setFeedback('تم استعادة بيانات اتحاد تقنية المعلومات الحية (ITSU).');
      return;
    }

    const p = UNION_FACULTY_PRESETS[id];
    setCustomUnionName(p.unionName);
    setCustomUnionCode(p.unionCode);
    setCustomFaculty(p.facultyName);
    setCustomUniversity(p.universityName);
    setCustomEmail(p.officialEmail);
    setCustomDomain(p.officialDomain);
    setCustomBudgetCycle(p.budgetCycleLabel);
    setCustomDepts([...p.departments]);
    setCustomCommittees(p.committees.map((c) => ({ ...c })));
    setShowCustomizer(true);
    setFeedback(`تم تحميل قالب «${p.unionName}» — يمكنك تعديل الأقسام واللجان والوحدات أدناه بحرية.`);
  };

  const overrides: UnionBlueprintOverrides | undefined = useMemo(() => {
    const hasCustomMods =
      presetId !== 'live_itsu' ||
      Boolean(customUnionName.trim()) ||
      Boolean(customFaculty.trim()) ||
      Boolean(customUniversity.trim()) ||
      customDepts.length > 0 ||
      customCommittees.length > 0 ||
      enabledModuleIds.length !== DEFAULT_PLATFORM_MODULES.length ||
      customSafetyDays !== 14 ||
      customGuardiansCount !== 3 ||
      Boolean(customNotes.trim());

    if (!hasCustomMods) return undefined;

    return {
      presetId,
      unionName: customUnionName || undefined,
      unionCode: customUnionCode || undefined,
      facultyName: customFaculty || undefined,
      universityName: customUniversity || undefined,
      academicYear: customYear || undefined,
      officialEmail: customEmail || undefined,
      officialDomain: customDomain || undefined,
      presidentName: customPresident || undefined,
      departments: customDepts.length > 0 ? customDepts : undefined,
      committees: customCommittees.length > 0 ? customCommittees : undefined,
      safetyValveDays: customSafetyDays,
      guardiansTargetCount: customGuardiansCount,
      enabledModuleIds,
      budgetCycleLabel: customBudgetCycle || undefined,
      customNotes: customNotes || undefined,
    };
  }, [
    presetId,
    customUnionName,
    customUnionCode,
    customFaculty,
    customUniversity,
    customYear,
    customEmail,
    customDomain,
    customPresident,
    customDepts,
    customCommittees,
    enabledModuleIds,
    customSafetyDays,
    customGuardiansCount,
    customBudgetCycle,
    customNotes,
  ]);

  const planData = useMemo(
    () =>
      buildUnionPlanData({
        unionSettings,
        committees,
        departmentsOverride: departments,
        taskForces,
        initiatives,
        allUsers,
        allRoles,
        safetyValveGovernance,
        report,
        presidentName,
        overrides,
      }),
    [
      unionSettings,
      committees,
      departments,
      taskForces,
      initiatives,
      allUsers,
      allRoles,
      safetyValveGovernance,
      report,
      presidentName,
      overrides,
    ]
  );

  const markdownText = useMemo(() => formatUnionPlanMarkdown(planData), [planData]);
  const plainText = useMemo(() => formatUnionPlanPlainText(planData), [planData]);
  const jsonText = useMemo(() => formatUnionPlanJson(planData), [planData]);

  const handleDownload = (ext: 'md' | 'txt' | 'json') => {
    const code = planData.unionCode || 'UNION';
    const dateStamp = planData.generatedDateLabel;
    if (ext === 'md') {
      downloadTextFile(`${code}-Blueprint-${dateStamp}.md`, markdownText, 'text/markdown');
      setFeedback('تم تنزيل ملف خطة المنصة المنسق بصيغة Markdown (.md) بنجاح.');
    } else if (ext === 'json') {
      downloadTextFile(`${code}-Config-${dateStamp}.json`, jsonText, 'application/json');
      setFeedback('تم تنزيل ملف الإعدادات المهيكلة (.json) الجاهز لاستيراده في اتحاد آخر.');
    } else {
      downloadTextFile(`${code}-Blueprint-${dateStamp}.txt`, plainText, 'text/plain');
      setFeedback('تم تنزيل ملف خطة المنصة النصي (.txt) بنجاح.');
    }
  };

  const handleCopy = async (mode: 'txt' | 'md' | 'json') => {
    const content =
      mode === 'md' ? markdownText : mode === 'json' ? jsonText : plainText;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMode(mode);
      setFeedback('تم نسخ الوثيقة إلى الحافظة للمشاركة الفورية.');
      setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      setFeedback('تعذر النسخ التلقائي؛ يمكنك التحديد والنسخ مباشرة من مربع المعاينة أدناه.');
    }
  };

  const handlePrintPdf = async () => {
    const confirmed = await confirm({
      title: 'تصدير خطة النظام الشاملة PDF (A4)',
      message: `سيتم فتح نافذة الطباعة المعزولة لوثيقة «${planData.unionName}» متعددة الصفحات دون أي تداخل مع القوائم.`,
      confirmLabel: 'طباعة / حفظ PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(printSheetRef.current, 'a4-portrait');
  };

  const handleAddDept = () => {
    const cleaned = newDeptInput.trim();
    if (!cleaned) return;
    const base = customDepts.length > 0 ? customDepts : [...planData.departments];
    if (!base.includes(cleaned)) {
      setCustomDepts([...base, cleaned]);
    }
    setNewDeptInput('');
  };

  const handleRemoveDept = (dept: string) => {
    const base = customDepts.length > 0 ? customDepts : [...planData.departments];
    if (base.length <= 1) return;
    setCustomDepts(base.filter((d) => d !== dept));
  };

  const handleAddCommittee = () => {
    const base =
      customCommittees.length > 0
        ? customCommittees
        : planData.committees.items.map((c) => ({ ...c }));
    const nextOrder = base.length + 1;
    setCustomCommittees([
      ...base,
      {
        id: `custom-${Date.now()}`,
        name: `لجنة تخصصية ${nextOrder}`,
        englishName: `Committee ${nextOrder}`,
        description: 'مهام تنفيذية ومبادرات طلابية خاصة بالكلية.',
        headName: 'منسق اللجنة',
        plannedGoal: 4,
        order: nextOrder,
        isActive: true,
      },
    ]);
  };

  const handleUpdateCommittee = (id: string, patch: Partial<Committee>) => {
    const base =
      customCommittees.length > 0
        ? customCommittees
        : planData.committees.items.map((c) => ({ ...c }));
    setCustomCommittees(base.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleRemoveCommittee = (id: string) => {
    const base =
      customCommittees.length > 0
        ? customCommittees
        : planData.committees.items.map((c) => ({ ...c }));
    if (base.length <= 1) return;
    setCustomCommittees(base.filter((c) => c.id !== id));
  };

  const toggleModule = (id: string) => {
    setEnabledModuleIds((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* Action Toolbar & Preset Switcher */}
      <div className="print:hidden bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0369A1]">
              مخطط التحول الرقمي المرن (White-Label Blueprint) · قابل للتكييف لأي كلية أو جامعة
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
              الخطة الشاملة للنظام (قابلة للتخصيص للاتحادات الأخرى)
            </h2>
            <p className="text-xs text-[#475569] max-w-3xl">
              وثيقة مرجعية شاملة من 7 فصول تغطي الهوية، الوحدات البرمجية الـ 9، الأقسام واللجان، الحوكمة، المتطلبات التقنية، وخطة الإطلاق في 4 أسابيع — وتستطيع تخصيصها لأي اتحاد طلبة آخر فوراً وتصديرها بصيغة PDF أو Markdown أو JSON.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowCustomizer((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                showCustomizer
                  ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                  : 'bg-white text-[#0F172A] border-[#CBD5E1] hover:bg-[#F8FAFC]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showCustomizer ? 'إخفاء أداة التخصيص' : 'تخصيص لاتحاد آخر'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownload('md')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#0369A1]" aria-hidden="true" />
              <span>.md</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownload('json')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
              <span>Config .json</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void handleCopy(
                  textFormat === 'markdown' ? 'md' : textFormat === 'json' ? 'json' : 'txt'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              {copiedMode ? (
                <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
              )}
              <span>{copiedMode ? 'تم النسخ' : 'نسخ'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handlePrintPdf()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة / PDF (A4)</span>
            </button>
          </div>
        </div>

        {/* Quick Multi-Union Presets Bar */}
        <div className="pt-4 border-t border-[#E2E8F0] space-y-2">
          <div className="text-xs font-bold text-[#0F172A]">
            اختر نموذج الاتحاد المستفيد (أو بدّل بيانات الخطة فوراً):
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(UNION_FACULTY_PRESETS) as UnionBlueprintPresetId[]).map((key) => {
              const p = UNION_FACULTY_PRESETS[key];
              const isActive = presetId === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyPreset(key)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                      : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                  }`}
                >
                  {p.unionCode === 'ITSU' && key === 'live_itsu'
                    ? 'ITSU (البيانات الحية)'
                    : `${p.unionCode} · ${p.facultyName}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Multi-Union Customizer Drawer */}
        {showCustomizer && (
          <div className="pt-5 border-t border-[#E2E8F0] space-y-6 bg-[#F8FAFC] rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-[#0F172A]">
                  أداة تهيئة الخطة لاتحاد طلبة مستقل
                </h3>
              </div>
              <button
                type="button"
                onClick={() => applyPreset('live_itsu')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إعادة ضبط للوضع الحي</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">اسم الاتحاد الجديد</label>
                <input
                  type="text"
                  value={customUnionName}
                  placeholder={planData.unionName}
                  onChange={(e) => setCustomUnionName(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">الرمز المختصر (Code)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={customUnionCode}
                  placeholder={planData.unionCode}
                  onChange={(e) => setCustomUnionCode(e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">اسم الكلية</label>
                <input
                  type="text"
                  value={customFaculty}
                  placeholder="مثال: كلية الهندسة"
                  onChange={(e) => setCustomFaculty(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">الجامعة</label>
                <input
                  type="text"
                  value={customUniversity}
                  placeholder={planData.universityName}
                  onChange={(e) => setCustomUniversity(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">البريد الإداري</label>
                <input
                  type="text"
                  dir="ltr"
                  value={customEmail}
                  placeholder={planData.officialEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">النطاق المقترح</label>
                <input
                  type="text"
                  dir="ltr"
                  value={customDomain}
                  placeholder={planData.officialDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">اسم الرئيس / المنسق</label>
                <input
                  type="text"
                  value={customPresident}
                  placeholder={planData.presidentName}
                  onChange={(e) => setCustomPresident(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-[#0F172A] mb-1">أيام صمام الأمان</label>
                  <input
                    type="number"
                    min={3}
                    max={60}
                    value={customSafetyDays}
                    onChange={(e) => setCustomSafetyDays(Number(e.target.value) || 14)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0F172A] mb-1">عدد الأمناء</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={customGuardiansCount}
                    onChange={(e) => setCustomGuardiansCount(Number(e.target.value) || 3)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono-tabular"
                  />
                </div>
              </div>
            </div>

            {/* Departments & Committees Editors */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
              <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-3">
                <div className="font-bold text-[#0F172A]">
                  تخصيص الأقسام العلمية ({planData.departments.length})
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newDeptInput}
                    onChange={(e) => setNewDeptInput(e.target.value)}
                    placeholder="أضف قسماً أو تخصصاً..."
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={handleAddDept}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#047857] text-white font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إضافة</span>
                  </button>
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {planData.departments.map((dept) => (
                    <div
                      key={dept}
                      className="flex items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2.5 py-1.5"
                    >
                      <span className="font-medium text-[#0F172A]">{dept}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveDept(dept)}
                        aria-label={`حذف قسم ${dept}`}
                        className="text-[#B91C1C] hover:opacity-75"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F172A]">
                    تخصيص اللجان والأهداف ({planData.committees.items.length})
                  </span>
                  <button
                    type="button"
                    onClick={handleAddCommittee}
                    className="inline-flex items-center gap-1 text-[#0369A1] font-semibold hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>لجنة جديدة</span>
                  </button>
                </div>
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {planData.committees.items.map((c) => (
                    <div
                      key={c.id}
                      className="grid grid-cols-12 gap-1.5 items-center bg-[#F8FAFC] border border-[#E2E8F0] rounded p-2"
                    >
                      <input
                        type="text"
                        value={c.name}
                        aria-label={`اسم لجنة ${c.name}`}
                        onChange={(e) => handleUpdateCommittee(c.id, { name: e.target.value })}
                        className="col-span-6 rounded border border-[#CBD5E1] bg-white px-2 py-1"
                      />
                      <input
                        type="number"
                        min={1}
                        value={c.plannedGoal}
                        aria-label={`هدف لجنة ${c.name}`}
                        onChange={(e) =>
                          handleUpdateCommittee(c.id, { plannedGoal: Number(e.target.value) || 1 })
                        }
                        className="col-span-2 rounded border border-[#CBD5E1] bg-white px-1.5 py-1 font-mono-tabular text-center"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateCommittee(c.id, { isActive: c.isActive === false })
                        }
                        className={`col-span-3 py-1 rounded font-semibold ${
                          c.isActive !== false
                            ? 'bg-[#ECFDF5] text-[#047857]'
                            : 'bg-[#FFFBEB] text-[#B45309]'
                        }`}
                      >
                        {c.isActive !== false ? 'مفعّلة' : 'مجمّدة'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveCommittee(c.id)}
                        aria-label={`حذف ${c.name}`}
                        className="col-span-1 flex justify-center text-[#B91C1C]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modules Toggle */}
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#0F172A]">
                الوحدات البرمجية المطلوب تفعيلها في الاتحاد المستفيد ({enabledModuleIds.length} / {DEFAULT_PLATFORM_MODULES.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {DEFAULT_PLATFORM_MODULES.map((mod) => {
                  const checked = enabledModuleIds.includes(mod.id);
                  return (
                    <label
                      key={mod.id}
                      className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#F0F9FF]/60 border-[#0284C7]/50 text-[#0F172A]'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleModule(mod.id)}
                        className="mt-0.5 rounded border-[#CBD5E1]"
                      />
                      <span className="font-semibold leading-snug">{mod.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">الدورة المالية</label>
                <input
                  type="text"
                  value={customBudgetCycle}
                  placeholder={planData.budgetCycleLabel}
                  onChange={(e) => setCustomBudgetCycle(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">ملاحظات أو شروط خاصة بالاتحاد</label>
                <input
                  type="text"
                  value={customNotes}
                  placeholder="مثال: يشمل لجان التدريب السريري / المعامل..."
                  onChange={(e) => setCustomNotes(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {feedback && (
        <div
          role="status"
          className="print:hidden p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#047857]"
        >
          {feedback}
        </div>
      )}

      {/* Printable A4 Multi-Page Blueprint */}
      <article
        ref={printSheetRef}
        className="itsu-printable-a4 bg-white border border-[#CBD5E1] rounded-xl p-6 sm:p-10 space-y-8 print:border-0 print:rounded-none"
      >
        {/* Document Letterhead Header */}
        <header className="itsu-print-block flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-[#0284C7] pb-5">
          {planData.isCustomizedBlueprint ? (
            <div className="space-y-1">
              <div className="font-mono-tabular text-xs font-bold text-[#0369A1] tracking-widest">
                {planData.unionCode} · DIGITAL UNION BLUEPRINT
              </div>
              <h3 className="font-display text-xl font-extrabold text-[#0F172A]">
                {planData.unionName}
              </h3>
              <div className="text-xs text-[#475569]">{planData.facultyName}</div>
            </div>
          ) : (
            <ItsuLogo
              variant="horizontal"
              appearance="color"
              committeeSubtitle="مخطط البنية التنظيمية والتقنية الشاملة"
            />
          )}

          <div className="text-right sm:text-left text-xs text-[#475569] space-y-1">
            <div className="font-mono-tabular font-bold text-[#0F172A]">
              PLAN · {planData.unionCode} · {planData.academicYear}
            </div>
            <div>
              تاريخ الاستخراج: <span className="font-mono-tabular">{planData.generatedDateLabel}</span>
            </div>
            <div>
              المسؤول الأول: <strong className="text-[#0F172A]">{planData.presidentName}</strong>
            </div>
            <div className="font-mono-tabular text-[11px] text-[#0369A1]" dir="ltr">
              {planData.officialEmail} · {planData.officialDomain}
            </div>
          </div>
        </header>

        {/* Executive Overview KPIs */}
        <section className="itsu-print-block grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
            <div className="text-[11px] font-semibold text-[#0369A1]">الوحدات المفعّلة</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A]">
              {planData.modules.filter((m) => m.enabled).length} / {planData.modules.length}
            </div>
            <div className="text-[11px] text-[#475569]">وحدة برمجية متكاملة</div>
          </div>

          <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
            <div className="text-[11px] font-semibold text-[#0369A1]">اللجان والأقسام</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A]">
              {planData.committees.activeCount} / {planData.departments.length}
            </div>
            <div className="text-[11px] text-[#475569]">لجنة مفعّلة · قسم معتمد</div>
          </div>

          <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
            <div className="text-[11px] font-semibold text-[#047857]">الأعضاء المعتمدون</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A]">
              {planData.membershipStats.activeCount}
            </div>
            <div className="text-[11px] text-[#475569]">
              {planData.isCustomizedBlueprint ? 'بيانات البوابة المرجعية' : `نسبة الإنجاز: ${planData.performance.activityAndCompletionRate}%`}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
            <div className="text-[11px] font-semibold text-[#047857]">صمام الأمان</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A]">
              {planData.safetyValve.inactivityDaysThreshold} ي
            </div>
            <div className="text-[11px] text-[#475569]">
              بـ {planData.safetyValve.guardiansTargetCount} أمناء + SHA-256
            </div>
          </div>
        </section>

        {/* Chapter 1: Settings, Cycle & Approved Departments */}
        <section className="itsu-print-block space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <Building2 className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              1. التكوين المؤسسي والأقسام العلمية المعتمدة
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-lg border border-[#E2E8F0] space-y-2">
              <div className="font-bold text-[#0F172A]">ضوابط التشغيل والانتساب</div>
              <div className="text-[#475569] leading-relaxed">
                • <strong>الدورة المالية:</strong> {planData.budgetCycleLabel}
              </div>
              <div className="text-[#475569] leading-relaxed">
                • <strong>باب العضوية العامة:</strong>{' '}
                <span
                  className={
                    planData.membershipRegistrationOpen
                      ? 'text-[#047857] font-semibold'
                      : 'text-[#B91C1C] font-semibold'
                  }
                >
                  {planData.membershipRegistrationOpen ? 'مفتوح للطلبة الجدد' : 'مغلق مؤقتاً'}
                </span>
              </div>
              <div className="text-[#475569] leading-relaxed">
                • <strong>بوابة المبادرات والدورات:</strong> استمارة سريعة بالرقم الأكاديمي والاسم الرباعي والهاتف + حقول ديناميكية دون حساب مسبق.
              </div>
              {planData.customNotes && (
                <div className="text-[#0369A1] font-medium pt-1">
                  • <strong>ملاحظة:</strong> {planData.customNotes}
                </div>
              )}
            </div>

            <div className="p-4 rounded-lg border border-[#E2E8F0] space-y-2">
              <div className="font-bold text-[#0F172A]">
                الأقسام العلمية / التخصصات ({planData.departments.length})
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[#475569]">
                {planData.departments.map((dept) => (
                  <li key={dept}>{dept}</li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Chapter 2: Enabled Software Modules */}
        <section className="itsu-print-block space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <Layers className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              2. مصفوفة الوحدات البرمجية بالمنصة
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {planData.modules.map((mod) => (
              <div
                key={mod.id}
                className={`p-3.5 rounded-lg border space-y-1 ${
                  mod.enabled
                    ? 'border-[#CBD5E1] bg-white'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0F172A]">{mod.name}</span>
                  <span
                    className={`font-semibold shrink-0 ${
                      mod.enabled ? 'text-[#047857]' : 'text-[#64748B]'
                    }`}
                  >
                    {mod.enabled ? 'مفعّلة' : 'مؤجلة'}
                  </span>
                </div>
                <p className="text-[#475569] leading-relaxed">{mod.summary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Chapter 3: Flexible Committees */}
        <section className="itsu-print-block space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                3. هيكلية اللجان المرنة وفرق العمل
              </h3>
            </div>
            <span className="font-mono-tabular text-xs text-[#475569]">
              المفعّلة: {planData.committees.activeCount} · المجمّدة: {planData.committees.frozenCount}
            </span>
          </div>

          <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-semibold">
                  <th className="py-2.5 px-3">اللجنة</th>
                  <th className="py-2.5 px-3">المعرّف</th>
                  <th className="py-2.5 px-3">المنسق</th>
                  <th className="py-2.5 px-3">الهدف الشهري</th>
                  <th className="py-2.5 px-3">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {planData.committees.items.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-3 font-semibold text-[#0F172A]">
                      <CommitteeMarker committeeId={c.id} committeeName={c.name} compact />
                      <div className="text-xs font-normal text-[#475569] mt-0.5">{c.description}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-[#0369A1]">{c.englishName}</td>
                    <td className="py-2.5 px-3 text-[#0F172A]">{c.headName}</td>
                    <td className="py-2.5 px-3 font-mono-tabular text-[#0F172A]">{c.plannedGoal}</td>
                    <td className="py-2.5 px-3 font-semibold">
                      <span className={c.isActive !== false ? 'text-[#047857]' : 'text-[#B45309]'}>
                        {c.isActive !== false ? 'مفعّلة' : 'مجمّدة'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Chapter 4: RBAC & Safety Valve */}
        <section className="itsu-print-block space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <Shield className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              4. مصفوفة الصلاحيات وحوكمة صمام الأمان ({planData.safetyValve.inactivityDaysThreshold} يوماً)
            </h3>
          </div>

          <div className="p-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#475569] space-y-1.5">
            <div>
              • <strong>أمناء صمام الأمان المعتمدون ({planData.safetyValve.guardiansCount} / {planData.safetyValve.guardiansTargetCount}):</strong>{' '}
              {planData.safetyValve.guardianNames.length > 0 && !planData.isCustomizedBlueprint
                ? planData.safetyValve.guardianNames.join(' · ')
                : `يُختار أعلى ${planData.safetyValve.guardiansTargetCount} حسابات صلاحيات تلقائياً عند توفرهم.`}
            </div>
            <div>
              • <strong>بروتوكول الاسترداد السري للرئاسة:</strong> مشفر بخوارزمية SHA-256 لاستعادة الصلاحيات فوراً دون تدخل خارجي.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {planData.permissionDefinitions.map((perm, idx) => (
              <div key={perm.key} className="p-3 rounded-lg border border-[#E2E8F0] space-y-0.5">
                <div className="font-bold text-[#0F172A]">
                  {idx + 1}. {perm.label}
                </div>
                <div className="text-[#475569] leading-relaxed">{perm.description}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Chapter 5: Technical & Security Specifications */}
        <section className="itsu-print-block space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <Cpu className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              5. المواصفات التقنية والأمنية ومعايير الطباعة
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg border border-[#E2E8F0] space-y-1.5">
              <div className="font-bold text-[#0F172A]">البنية التقنية</div>
              <ul className="space-y-1 text-[#475569] leading-relaxed list-disc list-inside">
                {planData.technicalRequirements.stack.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="p-4 rounded-lg border border-[#E2E8F0] space-y-1.5">
              <div className="font-bold text-[#0F172A]">الأمن والخصوصية</div>
              <ul className="space-y-1 text-[#475569] leading-relaxed list-disc list-inside">
                {planData.technicalRequirements.securityRules.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="p-4 rounded-lg border border-[#E2E8F0] space-y-1.5">
              <div className="font-bold text-[#0F172A]">معايير الإنتاج والطباعة</div>
              <ul className="space-y-1 text-[#475569] leading-relaxed list-disc list-inside">
                {planData.technicalRequirements.printingSpecs.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Chapter 6: 4-Week Onboarding & Rollout Roadmap */}
        <section className="itsu-print-block space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <FileText className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              6. خارطة طريق التنفيذ والتشغيل للاتحاد الجديد (4 أسابيع)
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {planData.rolloutPhases.map((phase) => (
              <div key={phase.week} className="p-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular font-bold text-[#0369A1]">{phase.week}</span>
                  <span className="font-bold text-[#0F172A]">{phase.title}</span>
                </div>
                <ul className="space-y-1 text-[#475569] leading-relaxed list-disc list-inside">
                  {phase.deliverables.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </article>

      {/* Live Text / Markdown / JSON Export Preview (Hidden in Print) */}
      <section className="print:hidden bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-bold text-[#0F172A]">
            معاينة الملف الجاهز للمشاركة أو النقل لاتحاد آخر
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setTextFormat('plain')}
              className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                textFormat === 'plain'
                  ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
              }`}
            >
              نص منسق (.txt)
            </button>
            <button
              type="button"
              onClick={() => setTextFormat('markdown')}
              className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                textFormat === 'markdown'
                  ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
              }`}
            >
              Markdown (.md)
            </button>
            <button
              type="button"
              onClick={() => setTextFormat('json')}
              className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                textFormat === 'json'
                  ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
              }`}
            >
              إعدادات JSON
            </button>
          </div>
        </div>
        <textarea
          readOnly
          rows={12}
          dir={textFormat === 'json' ? 'ltr' : 'rtl'}
          aria-label="نص خطة الاتحاد الجاهز للمشاركة"
          value={
            textFormat === 'markdown'
              ? markdownText
              : textFormat === 'json'
                ? jsonText
                : plainText
          }
          className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs font-mono-tabular leading-relaxed text-[#0F172A]"
        />
      </section>
    </div>
  );
}
