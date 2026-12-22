import {
  Code2,
  Cpu,
  ExternalLink,
  GitBranch,
  Lightbulb,
  Plus,
  QrCode,
  RefreshCw,
  Trash2,
  Trophy,
  Wrench,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  createCommitteeResource,
  deleteCommitteeResource,
  fetchCommitteeResources,
} from '../../services/domain/committeeWorkspaceService';
import {
  createStudioRecord,
  deleteStudioRecord,
  fetchStudioRecords,
  updateStudioRecord,
} from '../../services/domain/studiosService';
import type {
  AcademicEvent,
  CommitteeResourceItem,
  CouncilTask,
  StudioRecord,
  StudioRecordType,
  UserRole,
} from '../../types/itsu';
import { isValidHttpsUrl } from '../../utils/committeeTools';
import { formatFirestoreUiError } from '../../utils/errorMessages';
import {
  canUseAdvancedStudioTools,
  clearStudioDraft,
  loadStudioDraft,
  saveStudioDraft,
} from '../../utils/studioCore';
import { getVisibleStudioSubTools } from '../../utils/studioNav';
import { CommitteeEmblem } from '../CommitteeEmblem';
import { SectionVisualBanner } from '../SectionVisualBanner';
import { useToast } from '../ToastProvider';
import { StudioCrossInbox } from './StudioCrossInbox';
import { StudioCrossRequestModal } from './StudioCrossRequestModal';
import { StudioPrintExportBar } from './StudioPrintExportBar';

type TechTab = 'projects' | 'labs' | 'qr_studio' | 'inbox';

interface TechStudioSectionProps {
  tasks: CouncilTask[];
  events: AcademicEvent[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  memberToolAccess?: Record<string, string[]>;
  requestedTab?: string;
  onOpenTask: (taskId: string) => void;
  onRequireAuth: () => void;
}

const TECH_STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: 'planning', label: 'مخطط' },
  { value: 'active', label: 'نشط / جاهز' },
  { value: 'maintenance', label: 'صيانة' },
  { value: 'completed', label: 'مكتمل' },
];

export function TechStudioSection({
  tasks,
  events,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  memberToolAccess,
  requestedTab,
  onOpenTask,
  onRequireAuth,
}: TechStudioSectionProps) {
  const toast = useToast();
  const isAdvanced = canUseAdvancedStudioTools({
    studioId: 'technical',
    role: userRole,
    userCommitteeId,
  });

  const allowedToolIds = useMemo(
    () =>
      new Set(
        getVisibleStudioSubTools({
          studioId: 'technical',
          isAdvanced,
          memberUid: userUid,
          memberToolAccess,
        }).map((item) => item.id)
      ),
    [isAdvanced, userUid, memberToolAccess]
  );

  const [activeTab, setActiveTab] = useState<TechTab>('projects');
  useEffect(() => {
    const valid: TechTab[] = ['projects', 'labs', 'qr_studio', 'inbox'];
    if (requestedTab && valid.includes(requestedTab as TechTab) && allowedToolIds.has(requestedTab)) {
      setActiveTab(requestedTab as TechTab);
    }
  }, [requestedTab, allowedToolIds]);

  useEffect(() => {
    if (allowedToolIds.size === 0) return;
    if (!allowedToolIds.has(activeTab)) {
      const firstAllowed = (['projects', 'labs', 'qr_studio', 'inbox'] as TechTab[]).find((id) =>
        allowedToolIds.has(id)
      );
      if (firstAllowed) setActiveTab(firstAllowed);
    }
  }, [allowedToolIds, activeTab]);
  const [projects, setProjects] = useState<CommitteeResourceItem[]>([]);
  const [records, setRecords] = useState<StudioRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Generic studio form state with local draft safety
  const [fTitle, setFTitle] = useState('');
  const [fCategory, setFCategory] = useState('');
  const [fSubtitle, setFSubtitle] = useState('');
  const [fDate, setFDate] = useState('');
  const [fUrl, setFUrl] = useState('');
  const [fDetails, setFDetails] = useState('');
  const [saving, setSaving] = useState(false);

  // Advanced Branded QR Studio state
  const [qrUrl, setQrUrl] = useState('https://itsu.sebhau.edu.ly');
  const [qrCaption, setQrCaption] = useState('اتحاد طلبة كلية تقنية المعلومات');
  const [qrFg, setQrFg] = useState('#0F172A');
  const [qrBg, setQrBg] = useState('#FFFFFF');
  const [qrWithLogo, setQrWithLogo] = useState(true);
  const [qrReady, setQrReady] = useState(false);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const load = useCallback(async () => {
    if (!userUid) return;
    setLoading(true);
    try {
      const [res, recs] = await Promise.all([
        fetchCommitteeResources('technical'),
        fetchStudioRecords('technical'),
      ]);
      setProjects(res);
      setRecords(recs);
    } catch (err) {
      toast.error('تعذر تحميل الاستوديو التقني', formatFirestoreUiError(err, 'حاول لاحقاً.'));
    } finally {
      setLoading(false);
    }
  }, [userUid, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const draftKey = `tech_form_${activeTab}`;
  useEffect(() => {
    if (!showForm) return;
    const saved = loadStudioDraft<{
      fTitle: string;
      fCategory: string;
      fSubtitle: string;
      fDate: string;
      fUrl: string;
      fDetails: string;
    }>(draftKey);
    if (saved?.data) {
      setFTitle(saved.data.fTitle || '');
      setFCategory(saved.data.fCategory || '');
      setFSubtitle(saved.data.fSubtitle || '');
      setFDate(saved.data.fDate || '');
      setFUrl(saved.data.fUrl || '');
      setFDetails(saved.data.fDetails || '');
    }
  }, [showForm, draftKey]);

  useEffect(() => {
    if (!showForm) return;
    if (!fTitle && !fDetails) return;
    saveStudioDraft(draftKey, { fTitle, fCategory, fSubtitle, fDate, fUrl, fDetails });
  }, [showForm, draftKey, fTitle, fCategory, fSubtitle, fDate, fUrl, fDetails]);

  const renderBrandedQr = useCallback(async () => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    if (!isValidHttpsUrl(qrUrl)) {
      toast.error('رابط غير صالح', 'أدخل رابطاً يبدأ بـ https:// لتوليد QR.');
      return;
    }
    const size = 420;
    const pad = 28;
    const footer = qrCaption.trim() ? 48 : 16;
    canvas.width = size + pad * 2;
    canvas.height = size + pad + footer;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = qrBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, qrUrl.trim(), {
      width: size,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: qrFg, light: qrBg },
    });
    ctx.drawImage(qrCanvas, pad, pad);

    if (qrWithLogo) {
      const box = 84;
      const cx = pad + size / 2;
      const cy = pad + size / 2;
      ctx.fillStyle = qrBg;
      ctx.beginPath();
      ctx.roundRect(cx - box / 2, cy - box / 2, box, box, 14);
      ctx.fill();
      ctx.strokeStyle = qrFg;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = qrFg;
      ctx.font = 'bold 24px Cairo, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ITSU', cx, cy + 1);
    }

    if (qrCaption.trim()) {
      ctx.fillStyle = qrFg;
      ctx.font = 'bold 18px Cairo, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(qrCaption.trim().slice(0, 44), canvas.width / 2, pad + size + 24);
    }
    setQrReady(true);
  }, [qrUrl, qrCaption, qrFg, qrBg, qrWithLogo, toast]);

  useEffect(() => {
    if (activeTab === 'qr_studio') {
      void renderBrandedQr();
    }
  }, [activeTab, renderBrandedQr]);

  const handleDownloadQrPng = () => {
    const canvas = qrCanvasRef.current;
    if (!canvas || !qrReady) return;
    const link = document.createElement('a');
    link.download = `itsu-tech-qr-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    toast.success('تم تنزيل PNG', 'الرمز جاهز للطباعة والنشر.');
  };

  const tabRecordTypeMap: Partial<Record<TechTab, StudioRecordType>> = {
    labs: 'lab_device',
  };

  const techTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.committeeId === 'technical' ||
          t.committeeName.includes('تقن')
      ),
    [tasks]
  );

  const activeRecordType = tabRecordTypeMap[activeTab];
  const currentRecords = useMemo(
    () => (activeRecordType ? records.filter((r) => r.recordType === activeRecordType) : []),
    [records, activeRecordType]
  );

  const resetForm = () => {
    setFTitle('');
    setFCategory('');
    setFSubtitle('');
    setFDate('');
    setFUrl('');
    setFDetails('');
    clearStudioDraft(draftKey);
    setShowForm(false);
  };

  const handleSaveEntry = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid) return;
    if (fTitle.trim().length < 2) {
      toast.error('العنوان قصير', 'أدخل عنواناً واضحاً للسجل.');
      return;
    }
    if (fUrl.trim() && !isValidHttpsUrl(fUrl)) {
      toast.error('رابط غير صالح', 'استخدم رابطاً يبدأ بـ https://');
      return;
    }
    setSaving(true);
    try {
      if (activeTab === 'projects') {
        await createCommitteeResource({
          committeeId: 'technical',
          committeeName: 'اللجنة التقنية',
          kind: 'tech_project',
          title: fTitle,
          categoryTag: fCategory.trim() || 'مشروع تقني',
          url: fUrl.trim() || undefined,
          notes: fDetails.trim() || undefined,
          status: 'active',
          authorUid: userUid,
          authorName: userName || 'عضو اللجنة التقنية',
        });
      } else if (activeRecordType) {
        await createStudioRecord({
          studioId: 'technical',
          recordType: activeRecordType,
          title: fTitle,
          category: fCategory.trim() || undefined,
          subtitle: fSubtitle.trim() || undefined,
          eventDate: fDate.trim() || undefined,
          linkUrl: fUrl.trim() || undefined,
          details: fDetails.trim() || undefined,
          status: 'active',
          authorUid: userUid,
          authorName: userName || 'عضو اللجنة التقنية',
        });
      }
      resetForm();
      toast.success('تم الحفظ في الاستوديو التقني');
      await load();
    } catch (err) {
      toast.error('تعذر الحفظ', formatFirestoreUiError(err, 'تحقق من صلاحياتك.'));
    } finally {
      setSaving(false);
    }
  };

  if (!userUid) {
    return (
      <div className="space-y-6">
        <SectionVisualBanner section="studio_tech" icon={Code2} />
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center space-y-4">
          <div className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            سجّل دخولك للوصول إلى الاستوديو التقني
          </div>
          <button
            type="button"
            onClick={onRequireAuth}
            className="min-h-[44px] px-5 rounded-lg bg-[#0284C7] text-white text-sm font-bold"
          >
            تسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  const tabs: { id: TechTab; label: string; Icon: typeof Code2 }[] = [
    { id: 'projects', label: 'مشاريع الاتحاد', Icon: Code2 },
    { id: 'labs', label: 'المعامل والأجهزة', Icon: Cpu },
    { id: 'qr_studio', label: 'مولّد QR', Icon: QrCode },
    { id: 'inbox', label: 'طلبات الدعم', Icon: Wrench },
  ];
  const visibleTabs = tabs.filter((item) => allowedToolIds.has(item.id));

  const printSections = [
    {
      heading: 'ملخص مشاريع اللجنة التقنية',
      table: {
        headers: ['المشروع', 'التصنيف', 'الحالة', 'الرابط'],
        rows: projects.map((p) => [p.title, p.categoryTag, p.status, p.url ?? '—']),
      },
    },
    {
      heading: 'السجلات النشطة في التبويب الحالي',
      table: {
        headers: ['العنوان', 'التصنيف', 'الحالة', 'التاريخ'],
        rows: currentRecords.map((r) => [r.title, r.category ?? '—', r.status, r.eventDate ?? r.createdAt.slice(0, 10)]),
      },
    },
  ];

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="studio_tech"
        icon={Code2}
        rightSlot={
          <StudioPrintExportBar
            documentTitle="تقرير الاستوديو التقني"
            committeeLabel="اللجنة التقنية · ITSU"
            accentHex="#0284C7"
            sections={printSections}
            csvFilename="itsu-tech-studio"
            csvHeaders={['العنوان', 'النوع', 'التصنيف', 'الحالة', 'الرابط']}
            csvRows={[
              ...projects.map((p) => [p.title, 'مشروع', p.categoryTag, p.status, p.url ?? '']),
              ...records.map((r) => [r.title, r.recordType, r.category ?? '', r.status, r.linkUrl ?? '']),
            ]}
            onExportPng={activeTab === 'qr_studio' ? handleDownloadQrPng : undefined}
            pngLabel="تنزيل QR PNG"
            onOpenRequest={() => setReqModalOpen(true)}
            requestLabel="طلب تصميم / تعاون"
          />
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-white/90">
          <div className="flex items-center gap-2.5">
            <CommitteeEmblem committeeId="technical" committeeName="اللجنة التقنية" size={30} />
            <span className="font-semibold">
              {projects.length} مشروع · {records.length} سجل تقني · {techTasks.length} مهمة مرتبطة
            </span>
          </div>
          <span className="text-[11px] text-[#BAE6FD]">
            {isAdvanced ? 'وضع القادة والإدارة مفعّل' : 'وضع التشغيل اليومي'}
          </span>
        </div>
      </SectionVisualBanner>

      {/* Core Tech Tool Tabs */}
      {visibleTabs.length > 0 && (
        <nav
          aria-label="أدوات اللجنة التقنية"
          className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-[#CBD5E1] dark:border-[#1E466C]"
        >
          {visibleTabs.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setShowForm(false);
                }}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0284C7] text-white'
                    : 'bg-[#F0F9FF] dark:bg-[#0B2238] text-[#0F172A] dark:text-[#CBD5E1] border border-[#BAE6FD] dark:border-[#1E466C] hover:border-[#0284C7]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {visibleTabs.length === 0 ? (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#BAE6FD] dark:border-[#1E466C] rounded-xl p-8 text-center space-y-2">
          <div className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            لا توجد أدوات مفتوحة لحسابك حالياً
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            يمكن لرئيس اللجنة التقنية فتح الأدوات المطلوبة لحسابك من صفحة «فريق لجنتي».
          </p>
        </div>
      ) : activeTab === 'qr_studio' ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-[#0E1C2F] border border-[#BAE6FD] dark:border-[#1E466C] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              مولّد رموز QR متقدم بشعار الاتحاد
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="sm:col-span-2 space-y-1">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">الرابط المستهدف (HTTPS)</span>
                <input
                  type="url"
                  dir="ltr"
                  value={qrUrl}
                  onChange={(e) => setQrUrl(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </label>
              <label className="sm:col-span-2 space-y-1">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">العنوان أسفل الرمز</span>
                <input
                  type="text"
                  value={qrCaption}
                  onChange={(e) => setQrCaption(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">لون الرمز</span>
                <input
                  type="color"
                  value={qrFg}
                  onChange={(e) => setQrFg(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] p-1 bg-white dark:bg-[#0B1728]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">لون الخلفية</span>
                <input
                  type="color"
                  value={qrBg}
                  onChange={(e) => setQrBg(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] p-1 bg-white dark:bg-[#0B1728]"
                />
              </label>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              <input
                type="checkbox"
                checked={qrWithLogo}
                onChange={(e) => setQrWithLogo(e.target.checked)}
              />
              <span>تضمين شارة ITSU في منتصف الرمز</span>
            </label>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => void renderBrandedQr()}
                className="min-h-[40px] px-5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold"
              >
                تحديث المعاينة
              </button>
              <button
                type="button"
                onClick={handleDownloadQrPng}
                disabled={!qrReady}
                className="min-h-[40px] px-5 rounded-lg bg-[#0F172A] text-white text-xs font-bold disabled:opacity-50"
              >
                تنزيل PNG عالي الدقة
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#0E1C2F] border border-[#BAE6FD] dark:border-[#1E466C] rounded-xl p-6 flex flex-col items-center justify-center gap-3">
            <canvas
              ref={qrCanvasRef}
              data-testid="tech-qr-canvas"
              className="w-full max-w-[300px] h-auto rounded-lg border border-[#E2E8F0]"
            />
            <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              معالجة محلية فورية دون رفع أي بيانات للخادم.
            </span>
          </div>
        </section>
      ) : activeTab === 'inbox' ? (
        <StudioCrossInbox
          studioId="technical"
          title="طلبات الدعم التقني وتجهيز QR الواردة"
          canManage={isAdvanced}
          userUid={userUid}
        />
      ) : (
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#1E466C] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {tabs.find((t) => t.id === activeTab)?.label}
                </h2>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  {activeTab === 'projects' && 'سجل المشاريع البرمجية للكلية مع الحالة والروابط المباشرة.'}
                  {activeTab === 'labs' && 'جرد المعامل والأجهزة وحالتها الفنية وجاهزيتها للورش.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void load()}
                  disabled={loading}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>تحديث</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm((p) => !p)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showForm ? 'إغلاق' : 'إضافة سجل'}</span>
                </button>
              </div>
            </div>

            {showForm && (
              <form
                onSubmit={(e) => void handleSaveEntry(e)}
                className="rounded-lg bg-[#F0F9FF]/70 dark:bg-[#0B2238] border border-[#BAE6FD] dark:border-[#1E466C] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
              >
                <input
                  type="text"
                  required
                  value={fTitle}
                  onChange={(e) => setFTitle(e.target.value)}
                  placeholder="العنوان الرئيسي *"
                  className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                />
                <input
                  type="text"
                  value={fCategory}
                  onChange={(e) => setFCategory(e.target.value)}
                  placeholder={activeTab === 'labs' ? 'الموقع / رقم المعمل' : 'التصنيف أو المسار'}
                  className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                />
                {activeTab !== 'projects' && (
                  <>
                    <input
                      type="text"
                      value={fSubtitle}
                      onChange={(e) => setFSubtitle(e.target.value)}
                      placeholder="ملاحظة قصيرة أو الفريق المسؤول"
                      className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                    <input
                      type="date"
                      value={fDate}
                      onChange={(e) => setFDate(e.target.value)}
                      className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </>
                )}
                <input
                  type="url"
                  dir="ltr"
                  value={fUrl}
                  onChange={(e) => setFUrl(e.target.value)}
                  placeholder="https://... (رابط المستودع أو التسجيل)"
                  className="sm:col-span-2 min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                />
                <textarea
                  rows={2}
                  value={fDetails}
                  onChange={(e) => setFDetails(e.target.value)}
                  placeholder="وصف مختصر أو تفاصيل فنية..."
                  className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 py-2 text-[#0F172A] dark:text-[#F1F5F9]"
                />
                <div className="sm:col-span-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#0369A1] dark:text-[#38BDF8]">
                    يُحفظ النص كمسودة محلية تلقائياً حتى تعتمد الحفظ.
                  </span>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[40px] px-5 rounded-lg bg-[#047857] text-white font-bold disabled:opacity-50"
                  >
                    {saving ? 'جارٍ الحفظ...' : 'حفظ الآن'}
                  </button>
                </div>
              </form>
            )}

            {activeTab === 'projects' ? (
              projects.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                  لا توجد مشاريع مسجلة بعد. ابدأ بإضافة أول مشروع برمجي للجنة.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {projects.map((p) => (
                    <article
                      key={p.id}
                      className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1728] p-4 flex flex-col justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          <span className="font-semibold text-[#0284C7] dark:text-[#38BDF8]">{p.categoryTag}</span>
                          <span>{p.status}</span>
                        </div>
                        <h3 className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">{p.title}</h3>
                        {p.notes && <p className="text-[#475569] dark:text-[#CBD5E1]">{p.notes}</p>}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                        {p.url ? (
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>فتح المشروع</span>
                          </a>
                        ) : (
                          <span className="text-[11px] text-[#94A3B8]">بدون رابط خارجي</span>
                        )}
                        {isAdvanced && (
                          <button
                            type="button"
                            onClick={() => void deleteCommitteeResource(p.id).then(load)}
                            aria-label={`حذف ${p.title}`}
                            className="p-1.5 rounded text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : currentRecords.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                لا توجد سجلات مضافة هنا بعد. استخدم زر «إضافة سجل» للبدء.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {currentRecords.map((rec) => (
                  <article
                    key={rec.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {rec.category && (
                          <span className="font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                            {rec.category}
                          </span>
                        )}
                        {rec.subtitle && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{rec.subtitle}</span>
                          </>
                        )}
                        {rec.eventDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{rec.eventDate}</span>
                          </>
                        )}
                      </div>
                      <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                        {rec.title}
                      </div>
                      {rec.details && (
                        <p className="text-[#475569] dark:text-[#CBD5E1]">{rec.details}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {rec.linkUrl && (
                        <>
                          <a
                            href={rec.linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8]"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>فتح</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setQrUrl(rec.linkUrl ?? '');
                              setQrCaption(rec.title);
                              setActiveTab('qr_studio');
                            }}
                            className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#F0F9FF] dark:bg-[#0B2238] border border-[#BAE6FD] dark:border-[#1E466C] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]"
                          >
                            <QrCode className="w-3 h-3" />
                            <span>QR</span>
                          </button>
                        </>
                      )}
                      {(isAdvanced || rec.authorUid === userUid) && (
                        <>
                          <select
                            aria-label={`حالة ${rec.title}`}
                            value={rec.status}
                            onChange={(e) =>
                              void updateStudioRecord(rec.id, { status: e.target.value }).then(load)
                            }
                            className="min-h-[34px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1728] px-2 text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                          >
                            {TECH_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => void deleteStudioRecord(rec.id).then(load)}
                            aria-label={`حذف ${rec.title}`}
                            className="p-2 rounded text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {activeTab === 'projects' && techTasks.length > 0 && (
            <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                المهام التقنية المرتبطة من مجلس الاتحاد ({techTasks.length})
              </h3>
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959] text-xs">
                {techTasks.slice(0, 8).map((t) => (
                  <div key={t.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">{t.title}</div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {t.assigneeName} · {t.dueDate}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenTask(t.id)}
                      className="min-h-[34px] px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] font-semibold text-[#0284C7] dark:text-[#38BDF8] whitespace-nowrap"
                    >
                      فتح
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <StudioCrossRequestModal
        open={reqModalOpen}
        fromCommitteeId="technical"
        fromCommitteeName="اللجنة التقنية"
        defaultType="design_request"
        events={events}
        userUid={userUid}
        userName={userName || 'عضو اللجنة التقنية'}
        onClose={() => setReqModalOpen(false)}
      />
    </div>
  );
}
