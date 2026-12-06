import {
  Building2,
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  Globe,
  Layers,
  Palette,
  Plus,
  Printer,
  RotateCcw,
  Settings2,
  Shield,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { updateUnionBrandIdentity } from '../services/itsuService';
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
  VISUAL_IDENTITY_COLOR_PRESETS,
  type UnionBlueprintOverrides,
} from '../utils/unionPlan';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { useConfirm } from './ConfirmDialog';
import { useToast } from './ToastProvider';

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
  canPersistBrand?: boolean;
  userUid?: string | null;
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
  canPersistBrand = false,
  userUid = null,
}: UnionPlanSectionProps) {
  const confirm = useConfirm();
  const toast = useToast();
  const printSheetRef = useRef<HTMLElement>(null);

  const [copiedMode, setCopiedMode] = useState<'txt' | 'md' | 'json' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savingBrand, setSavingBrand] = useState(false);
  const [textFormat, setTextFormat] = useState<'plain' | 'markdown' | 'json'>('plain');

  // Foundational vs Customized Blueprint State
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [customUnionName, setCustomUnionName] = useState('');
  const [customUnionCode, setCustomUnionCode] = useState('');
  const [customInstitution, setCustomInstitution] = useState('');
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

  // 60 / 30 / 10 Visual Identity Color Picker State
  const [neutralColorHex, setNeutralColorHex] = useState('#F8FAFC');
  const [primaryColorHex, setPrimaryColorHex] = useState('#0F172A');
  const [secondaryColorHex, setSecondaryColorHex] = useState('#0284C7');

  useEffect(() => {
    const brand = unionSettings.brandIdentity;
    if (!brand) return;
    if (brand.unionName) setCustomUnionName(brand.unionName);
    if (brand.unionCode) setCustomUnionCode(brand.unionCode);
    if (brand.institutionLabel) setCustomInstitution(brand.institutionLabel);
    if (brand.universityLabel) setCustomUniversity(brand.universityLabel);
    if (brand.academicYear) setCustomYear(brand.academicYear);
    if (brand.officialEmail) setCustomEmail(brand.officialEmail);
    if (brand.officialDomain) setCustomDomain(brand.officialDomain);
    if (brand.neutralColorHex) setNeutralColorHex(brand.neutralColorHex);
    if (brand.primaryColorHex) setPrimaryColorHex(brand.primaryColorHex);
    if (brand.secondaryColorHex) setSecondaryColorHex(brand.secondaryColorHex);
  }, [unionSettings.brandIdentity]);

  const handlePersistBrandIdentity = async () => {
    if (!canPersistBrand || !userUid) return;
    const confirmed = await confirm({
      title: 'اعتماد وحفظ الهوية البصرية والمؤسسية',
      message:
        'سيتم حفظ اسم الاتحاد وألوان الهوية البصرية (60/30/10) في قاعدة البيانات وتطبيقها فوراً على كافة أجزاء المنصة.',
      confirmLabel: 'اعتماد وحفظ بالمنصة',
    });
    if (!confirmed) return;

    setSavingBrand(true);
    try {
      await updateUnionBrandIdentity({
        updatedByUid: userUid,
        brandIdentity: {
          unionName: (customUnionName || planData.unionName).trim(),
          unionCode: (customUnionCode || planData.unionCode || 'ITSU').trim().toUpperCase(),
          institutionLabel: (customInstitution || planData.institutionLabel).trim(),
          universityLabel: (customUniversity || planData.universityLabel).trim(),
          academicYear: (customYear || planData.academicYear).trim(),
          officialEmail: (customEmail || planData.officialEmail).trim(),
          officialDomain: (customDomain || planData.officialDomain).trim(),
          neutralColorHex,
          primaryColorHex,
          secondaryColorHex,
        },
      });
      setFeedback('تم اعتماد وحفظ الهوية البصرية والمؤسسية على مستوى المنصة بنجاح.');
      toast.success('تم اعتماد وحفظ الهوية البصرية والمؤسسية وتحديث المنصة فوراً.');
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر حفظ الهوية البصرية في قاعدة البيانات.');
      setFeedback(msg);
      toast.error(msg);
    } finally {
      setSavingBrand(false);
    }
  };

  const resetToFoundational = () => {
    setCustomUnionName('');
    setCustomUnionCode('');
    setCustomInstitution('');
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
    setNeutralColorHex('#F8FAFC');
    setPrimaryColorHex('#0F172A');
    setSecondaryColorHex('#0284C7');
    setEnabledModuleIds(DEFAULT_PLATFORM_MODULES.map((m) => m.id));
    setFeedback('تمت إعادة ضبط الوثيقة إلى الهيكلة الأساسية المجردة (60% / 30% / 10%).');
  };

  const applyColorPreset = (presetId: string) => {
    const found = VISUAL_IDENTITY_COLOR_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setNeutralColorHex(found.neutralHex);
    setPrimaryColorHex(found.primaryHex);
    setSecondaryColorHex(found.secondaryHex);
    setFeedback(`تم تطبيق دمج الألوان: ${found.label} بنسب 60% / 30% / 10%.`);
  };

  const overrides: UnionBlueprintOverrides | undefined = useMemo(() => {
    const hasColorsModified =
      neutralColorHex.toUpperCase() !== '#F8FAFC' ||
      primaryColorHex.toUpperCase() !== '#0F172A' ||
      secondaryColorHex.toUpperCase() !== '#0284C7';

    const hasCustomMods =
      Boolean(customUnionName.trim()) ||
      Boolean(customUnionCode.trim()) ||
      Boolean(customInstitution.trim()) ||
      Boolean(customUniversity.trim()) ||
      Boolean(customEmail.trim()) ||
      Boolean(customDomain.trim()) ||
      Boolean(customPresident.trim()) ||
      Boolean(customBudgetCycle.trim()) ||
      customDepts.length > 0 ||
      customCommittees.length > 0 ||
      enabledModuleIds.length !== DEFAULT_PLATFORM_MODULES.length ||
      customSafetyDays !== 14 ||
      customGuardiansCount !== 3 ||
      hasColorsModified ||
      Boolean(customNotes.trim());

    if (!hasCustomMods) return undefined;

    return {
      mode: 'custom',
      unionName: customUnionName || undefined,
      unionCode: customUnionCode || undefined,
      institutionLabel: customInstitution || undefined,
      universityLabel: customUniversity || undefined,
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
      neutralColorHex,
      primaryColorHex,
      secondaryColorHex,
      customNotes: customNotes || undefined,
    };
  }, [
    customUnionName,
    customUnionCode,
    customInstitution,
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
    neutralColorHex,
    primaryColorHex,
    secondaryColorHex,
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
    const code = planData.unionCode || 'UNION-STD';
    const dateStamp = planData.generatedDateLabel;
    if (ext === 'md') {
      downloadTextFile(`${code}-Architecture-Plan-${dateStamp}.md`, markdownText, 'text/markdown');
      setFeedback('تم تنزيل وثيقة الهيكلة الأساسية بصيغة Markdown (.md) بنجاح.');
    } else if (ext === 'json') {
      downloadTextFile(`${code}-Blueprint-${dateStamp}.json`, jsonText, 'application/json');
      setFeedback('تم تنزيل ملف الإعدادات المهيكلة (.json) القابل للتخصيص لأي اتحاد.');
    } else {
      downloadTextFile(`${code}-Architecture-Plan-${dateStamp}.txt`, plainText, 'text/plain');
      setFeedback('تم تنزيل الوثيقة النصية للهيكلة الأساسية (.txt) بنجاح.');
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
      title: 'طباعة / حفظ وثيقة الهيكلة الأساسية PDF (A4)',
      message: `سيتم إعداد وثيقة «${planData.unionName}» متعددة الصفحات للطباعة أو الحفظ بصيغة PDF بدون قص.`,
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
        name: `لجنة تنظيمية ${nextOrder}`,
        englishName: `Committee ${nextOrder}`,
        description: 'مهام تنفيذية ومبادرات طلابية وفق احتياج الاتحاد.',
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

  const slotNeutral = planData.visualIdentity.slots[0];
  const slotPrimary = planData.visualIdentity.slots[1];
  const slotSecondary = planData.visualIdentity.slots[2];

  return (
    <div className="space-y-6">
      {/* Action Toolbar & Color Mixing Controls */}
      <div className="print:hidden bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0369A1]">
              المرجع المعماري العام (Core Architecture Blueprint) · مستقل عن أي كلية أو تخصص
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
              الخطة الشاملة: هيكلة الاتحاد، هيكلة الموقع، وهيكلة الهوية البصرية
            </h2>
            <p className="text-xs text-[#475569] max-w-3xl">
              وثيقة هيكلة أساسية مجرّدة تشرح طبقات الاتحاد التنظيمية، المعمارية البرمجية للموقع، ونظام اختيار ودمج الألوان البصرية بنسب (60% محايد · 30% أساسي · 10% فرعي) بحيث تناسب تأسيس أي اتحاد طلابي.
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
              <span>{showCustomizer ? 'إخفاء أداة التخصيص' : 'تخصيص الهوية والبيانات'}</span>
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

            {canPersistBrand && userUid && (
              <button
                type="button"
                disabled={savingBrand}
                onClick={() => void handlePersistBrandIdentity()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{savingBrand ? 'جارٍ الحفظ...' : 'اعتماد وحفظ الهوية بالمنصة'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handlePrintPdf()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة / حفظ PDF (A4)</span>
            </button>
          </div>
        </div>

        {/* Interactive Visual Identity Color Mixing Bar (60% / 30% / 10%) */}
        <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-[#0F172A]">
              مختبر دمج الألوان للهوية البصرية (اختر اللون الأساسي والفرعي وشاهد التوزيع 60% / 30% / 10%):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {VISUAL_IDENTITY_COLOR_PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => applyColorPreset(pr.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-white text-[11px] font-semibold text-[#0F172A]"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: pr.primaryHex }}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: pr.secondaryHex }}
                  />
                  <span>{pr.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
              <div>
                <div className="font-bold text-[#0F172A]">60% · اللون المحايد (الخلفية)</div>
                <div className="font-mono-tabular text-[11px] text-[#475569]">{neutralColorHex}</div>
              </div>
              <input
                type="color"
                value={neutralColorHex}
                onChange={(e) => setNeutralColorHex(e.target.value.toUpperCase())}
                className="w-10 h-8 rounded border border-[#CBD5E1] cursor-pointer bg-white"
                aria-label="اختيار اللون المحايد 60%"
              />
            </label>
            <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
              <div>
                <div className="font-bold text-[#0F172A]">30% · اللون الأساسي (الهوية)</div>
                <div className="font-mono-tabular text-[11px] text-[#475569]">{primaryColorHex}</div>
              </div>
              <input
                type="color"
                value={primaryColorHex}
                onChange={(e) => setPrimaryColorHex(e.target.value.toUpperCase())}
                className="w-10 h-8 rounded border border-[#CBD5E1] cursor-pointer bg-white"
                aria-label="اختيار اللون الأساسي 30%"
              />
            </label>
            <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
              <div>
                <div className="font-bold text-[#0F172A]">10% · اللون الفرعي (التمييز)</div>
                <div className="font-mono-tabular text-[11px] text-[#475569]">{secondaryColorHex}</div>
              </div>
              <input
                type="color"
                value={secondaryColorHex}
                onChange={(e) => setSecondaryColorHex(e.target.value.toUpperCase())}
                className="w-10 h-8 rounded border border-[#CBD5E1] cursor-pointer bg-white"
                aria-label="اختيار اللون الفرعي 10%"
              />
            </label>
          </div>
        </div>

        {/* Interactive Structural Customizer Drawer */}
        {showCustomizer && (
          <div className="pt-5 border-t border-[#E2E8F0] space-y-6 bg-[#F8FAFC] rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-[#0F172A]">
                  تخصيص مسميات الهيكلة الأساسية وتصديرها لأي اتحاد
                </h3>
              </div>
              <button
                type="button"
                onClick={resetToFoundational}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إعادة ضبط للهيكلة المجردة</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">اسم الاتحاد</label>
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
                <label className="block font-semibold text-[#0F172A] mb-1">الجهة / المؤسسة</label>
                <input
                  type="text"
                  value={customInstitution}
                  placeholder="الكلية أو المؤسسة التعليمية"
                  onChange={(e) => setCustomInstitution(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">الجامعة / الهيئة الأم</label>
                <input
                  type="text"
                  value={customUniversity}
                  placeholder="اسم الجامعة أو المؤسسة الأم"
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
                <label className="block font-semibold text-[#0F172A] mb-1">النطاق الإلكتروني</label>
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
                <label className="block font-semibold text-[#0F172A] mb-1">اسم المسؤول الأول</label>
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
                  <label className="block font-semibold text-[#0F172A] mb-1">أيام الأمان</label>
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
                  <label className="block font-semibold text-[#0F172A] mb-1">الأمناء</label>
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

            {/* Divisions & Committees Editors */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
              <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-3">
                <div className="font-bold text-[#0F172A]">
                  تخصيص الأقسام / التقسيمات الأكاديمية ({planData.departments.length})
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newDeptInput}
                    onChange={(e) => setNewDeptInput(e.target.value)}
                    placeholder="أضف اسماً لقسم أو وحدة..."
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
                        aria-label={`حذف ${dept}`}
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
                    تخصيص اللجان القياسية ({planData.committees.items.length})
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
                وحدات المنصة الرقمية المفعّلة ({enabledModuleIds.length} / {DEFAULT_PLATFORM_MODULES.length})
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
                <label className="block font-semibold text-[#0F172A] mb-1">ملاحظات تأسيسية</label>
                <input
                  type="text"
                  value={customNotes}
                  placeholder="مثال: ضوابط خاصة بالاتحاد الجديد..."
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
          className="print:hidden p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#047857] break-words overflow-hidden"
        >
          {feedback}
        </div>
      )}

      {/* Printable A4 Multi-Page Foundational Blueprint */}
      <article
        ref={printSheetRef}
        dir="rtl"
        className="itsu-printable-a4 bg-white border border-[#CBD5E1] rounded-xl p-6 sm:p-10 space-y-8 print:border-0 print:rounded-none"
      >
        {/* Dynamic Header Reflecting User's Chosen Primary/Secondary Colors */}
        <header
          className="itsu-print-block flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5"
          style={{ borderBottom: `3px solid ${slotSecondary.hex}` }}
        >
          <div className="space-y-1">
            <div
              className="font-mono-tabular text-xs font-bold tracking-widest"
              style={{ color: slotSecondary.hex }}
            >
              {planData.unionCode} · FOUNDATIONAL UNION ARCHITECTURE
            </div>
            <h3
              className="font-display text-xl font-extrabold"
              style={{ color: slotPrimary.hex }}
            >
              {planData.unionName}
            </h3>
            <div className="text-xs text-[#475569]">
              {planData.institutionLabel} · {planData.universityLabel}
            </div>
          </div>

          <div className="text-right sm:text-left text-xs text-[#475569] space-y-1">
            <div className="font-mono-tabular font-bold" style={{ color: slotPrimary.hex }}>
              {planData.unionCode} · {planData.academicYear}
            </div>
            <div>
              تاريخ التوليد: <span className="font-mono-tabular">{planData.generatedDateLabel}</span>
            </div>
            <div>
              المسؤول الأول: <strong className="text-[#0F172A]">{planData.presidentName}</strong>
            </div>
            <div className="font-mono-tabular text-[11px]" style={{ color: slotSecondary.hex }} dir="ltr">
              {planData.officialEmail} · {planData.officialDomain}
            </div>
          </div>
        </header>

        {/* Executive Pillars Summary */}
        <section className="itsu-print-block grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
            <div className="text-[11px] font-semibold" style={{ color: slotSecondary.hex }}>
              طبقات هيكل الاتحاد
            </div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A]">
              {planData.unionStructureTiers.length}
            </div>
            <div className="text-[11px] text-[#475569]">مستويات تنظيمية مرنة</div>
          </div>

          <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
            <div className="text-[11px] font-semibold" style={{ color: slotSecondary.hex }}>
              طبقات هيكلة الموقع
            </div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A]">
              {planData.websiteArchitectureLayers.length} / {planData.modules.filter((m) => m.enabled).length}
            </div>
            <div className="text-[11px] text-[#475569]">مستويات بوابة · وحدة برمجية</div>
          </div>

          <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
            <div className="text-[11px] font-semibold text-[#047857]">نسب الهوية البصرية</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A]">
              60 · 30 · 10
            </div>
            <div className="text-[11px] text-[#475569]">محايد · أساسي · فرعي</div>
          </div>

          <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
            <div className="text-[11px] font-semibold text-[#047857]">حوكمة صمام الأمان</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A]">
              {planData.safetyValve.inactivityDaysThreshold} ي
            </div>
            <div className="text-[11px] text-[#475569]">
              {planData.safetyValve.guardiansTargetCount} أمناء + SHA-256
            </div>
          </div>
        </section>

        {/* Chapter 1: Foundational Union Structure */}
        <section className="itsu-print-block space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <Building2 className="w-4 h-4" style={{ color: slotSecondary.hex }} aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              1. الوصف الشامل لهيكل الاتحاد الأساسي (بنية تنظيمية محايدة لأي كلية)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {planData.unionStructureTiers.map((tier) => (
              <div
                key={tier.id}
                className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#0F172A]">
                    {tier.title}
                  </span>
                  <span
                    className="font-mono-tabular text-[11px] font-semibold"
                    style={{ color: slotSecondary.hex }}
                  >
                    {tier.englishLabel}
                  </span>
                </div>
                <p className="text-[#475569] font-medium leading-relaxed">{tier.roleSummary}</p>
                <ul className="space-y-1 text-[#475569] leading-relaxed list-disc list-inside">
                  {tier.responsibilities.map((resp) => (
                    <li key={resp}>{resp}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Standard Neutral Committees & Dynamic Divisions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
            <div className="lg:col-span-8 overflow-x-auto border border-[#E2E8F0] rounded-lg">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-semibold">
                    <th className="py-2.5 px-3">اللجنة القياسية المرنة</th>
                    <th className="py-2.5 px-3">المعرّف</th>
                    <th className="py-2.5 px-3">المنسق</th>
                    <th className="py-2.5 px-3">الهدف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {planData.committees.items.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 px-3">
                        <div className="font-bold text-[#0F172A]">{c.name}</div>
                        <div className="text-[11px] text-[#475569] mt-0.5">{c.description}</div>
                      </td>
                      <td className="py-2 px-3 font-mono-tabular" style={{ color: slotSecondary.hex }}>
                        {c.englishName}
                      </td>
                      <td className="py-2 px-3 text-[#0F172A]">{c.headName}</td>
                      <td className="py-2 px-3 font-mono-tabular text-[#0F172A]">{c.plannedGoal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-4 p-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] space-y-2 text-xs">
              <div className="font-bold text-[#0F172A]">
                قالب الأقسام / التخصصات ({planData.departments.length})
              </div>
              <p className="text-[11px] text-[#475569]">
                تُستبدل هذه الحقول بأقسام الجهة أو الكلية المستفيدة دون أي تقييد مسبق:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-[#475569]">
                {planData.departments.map((dept) => (
                  <li key={dept}>{dept}</li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Chapter 2: Website & Platform Architecture */}
        <section className="itsu-print-block space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <Globe className="w-4 h-4" style={{ color: slotSecondary.hex }} aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              2. الوصف الشامل لهيكلة الموقع والبوابة الرقمية (3 مستويات متكاملة)
            </h3>
          </div>

          <div className="space-y-3">
            {planData.websiteArchitectureLayers.map((layer) => (
              <div
                key={layer.id}
                className="p-4 rounded-xl border border-[#E2E8F0] bg-white space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#0F172A]">
                    {layer.title}
                  </span>
                  <span className="font-semibold text-[#047857]">{layer.audience}</span>
                </div>
                <p className="text-[#475569] leading-relaxed">{layer.summary}</p>
                <ul className="space-y-1 text-[#475569] leading-relaxed list-disc list-inside">
                  {layer.pages.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="pt-2 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
              <Layers className="w-3.5 h-3.5" style={{ color: slotSecondary.hex }} aria-hidden="true" />
              <span>مصفوفة الوحدات البرمجية الأساسية ({planData.modules.filter((m) => m.enabled).length} / {planData.modules.length})</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {planData.modules.map((mod) => (
                <div
                  key={mod.id}
                  className={`p-3 rounded-lg border space-y-1 ${
                    mod.enabled
                      ? 'border-[#CBD5E1] bg-[#F8FAFC]'
                      : 'border-[#E2E8F0] bg-white opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0F172A]">{mod.name}</span>
                    <span className={`font-semibold shrink-0 ${mod.enabled ? 'text-[#047857]' : 'text-[#64748B]'}`}>
                      {mod.enabled ? 'مفعّلة' : 'اختيارية'}
                    </span>
                  </div>
                  <p className="text-[#475569] leading-relaxed">{mod.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Chapter 3: Visual Identity Architecture & 60/30/10 Color Mixing System */}
        <section className="itsu-print-block space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <Palette className="w-4 h-4" style={{ color: slotSecondary.hex }} aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              3. هيكلة الهوية البصرية ونظام اختيار ودمج الألوان (60% · 30% · 10%)
            </h3>
          </div>

          {/* Visual Proportion Bar */}
          <div className="p-4 rounded-xl border border-[#CBD5E1] bg-white space-y-3">
            <div className="text-xs font-bold text-[#0F172A]">
              {planData.visualIdentity.mixingRuleLabel}
            </div>
            <div className="h-9 w-full rounded-lg overflow-hidden border border-[#CBD5E1] flex text-[11px] font-bold">
              <div
                style={{ width: `${slotNeutral.ratio}%`, backgroundColor: slotNeutral.hex }}
                className="flex items-center justify-center text-[#0F172A] border-l border-[#CBD5E1]"
              >
                {slotNeutral.ratio}% محايد ({slotNeutral.hex})
              </div>
              <div
                style={{ width: `${slotPrimary.ratio}%`, backgroundColor: slotPrimary.hex }}
                className="flex items-center justify-center text-white"
              >
                {slotPrimary.ratio}% أساسي ({slotPrimary.hex})
              </div>
              <div
                style={{ width: `${slotSecondary.ratio}%`, backgroundColor: slotSecondary.hex }}
                className="flex items-center justify-center text-white"
              >
                {slotSecondary.ratio}% فرعي
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
              {planData.visualIdentity.slots.map((slot) => (
                <div key={slot.role} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0F172A]">
                      {slot.ratio}% · {slot.label}
                    </span>
                    <span
                      className="w-4 h-4 rounded border border-black/15 shrink-0"
                      style={{ backgroundColor: slot.hex }}
                    />
                  </div>
                  <div className="font-mono-tabular text-[11px] font-bold text-[#0F172A]">
                    {slot.hex}
                  </div>
                  <p className="text-[11px] text-[#475569] leading-relaxed">{slot.usageGuidance}</p>
                </div>
              ))}
            </div>

            {/* Live Mixed Theme Mini Preview Card */}
            <div
              className="rounded-xl border border-[#CBD5E1] p-4 flex flex-col sm:flex-row items-center justify-between gap-4"
              style={{ backgroundColor: slotNeutral.hex }}
            >
              <div className="space-y-1">
                <div className="text-[11px] font-bold" style={{ color: slotSecondary.hex }}>
                  معاينة تطبيق الدمج البصري المباشر على واجهة ومطبوعات {planData.unionCode}
                </div>
                <div className="font-display text-sm font-extrabold" style={{ color: slotPrimary.hex }}>
                  {planData.unionName}
                </div>
                <div className="text-[11px] text-[#475569]">
                  تتوزع الواجهة بهذا التناسب لضمان وضوح القراءة، قوة الهوية، وتركيز الأزرار التفاعلية.
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="px-3.5 py-2 rounded-lg text-white text-xs font-semibold"
                  style={{ backgroundColor: slotPrimary.hex }}
                >
                  ترويسة وعناصر أساسية (30%)
                </span>
                <span
                  className="px-3.5 py-2 rounded-lg text-white text-xs font-semibold"
                  style={{ backgroundColor: slotSecondary.hex }}
                >
                  زر تفاعلي (10%)
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
              <div className="font-bold text-[#0F172A]">النسخ الست المعيارية للشعار والختم</div>
              <ul className="space-y-1.5 text-[#475569] leading-relaxed">
                {planData.visualIdentity.logoVariants.map((lv) => (
                  <li key={lv.title}>
                    <strong className="text-[#0F172A]">{lv.title}:</strong> {lv.usage}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-3">
              <div className="space-y-1.5">
                <div className="font-bold text-[#0F172A]">هيكلة الخطوط القياسية (Typography)</div>
                <ul className="space-y-1 text-[#475569] leading-relaxed">
                  {planData.visualIdentity.typographySystem.map((tp) => (
                    <li key={tp.role}>
                      <strong className="text-[#0F172A]">{tp.role}:</strong> {tp.spec}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-2 border-t border-[#E2E8F0] space-y-1.5">
                <div className="font-bold text-[#0F172A]">مخرجات الطباعة والأزياء واللافتات</div>
                <ul className="space-y-1 text-[#475569] leading-relaxed list-disc list-inside">
                  {planData.visualIdentity.printAndOutputStandards.map((st) => (
                    <li key={st}>{st}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 4: RBAC & Security Governance */}
        <section className="itsu-print-block space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <Shield className="w-4 h-4" style={{ color: slotSecondary.hex }} aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              4. مصفوفة الصلاحيات (5 أدوار · 7 أذونات) وحوكمة صمام الأمان ({planData.safetyValve.inactivityDaysThreshold} يوماً)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">
            {planData.roleMatrix.map((r) => (
              <div key={r.role} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
                <div className="font-mono-tabular text-[11px] font-bold" style={{ color: slotSecondary.hex }}>
                  المستوى {r.level}
                </div>
                <div className="font-bold text-[#0F172A]">{r.label}</div>
              </div>
            ))}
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

        {/* Chapter 5: 4-Stage Foundational Rollout Roadmap */}
        <section className="itsu-print-block space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <Users className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              5. خارطة التأسيس والتشغيل القياسية (4 مراحل / 4 أسابيع)
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {planData.rolloutPhases.map((phase) => (
              <div key={phase.week} className="p-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular font-bold" style={{ color: slotSecondary.hex }}>
                    {phase.week}
                  </span>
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
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
            <FileText className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
            <span>معاينة وثيقة الهيكلة الجاهزة للنسخ أو التنزيل</span>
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
          aria-label="نص خطة الهيكلة الأساسية الجاهز للمشاركة"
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
