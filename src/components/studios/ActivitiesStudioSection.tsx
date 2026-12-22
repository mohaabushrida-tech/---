import {
  AlertTriangle,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  Clock,
  Coins,
  FileText,
  IdCard,
  Plus,
  QrCode,
  RefreshCw,
  Scale,
  Trash2,
  Users,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  createStudioRecord,
  deleteStudioRecord,
  fetchStudioRecords,
  updateStudioRecord,
} from '../../services/domain/studiosService';
import type {
  AcademicEvent,
  CommitteeRequestType,
  StudioRecord,
  StudioRecordType,
  UserRole,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/errorMessages';
import {
  calculateBudgetTotals,
  canUseAdvancedStudioTools,
  clearStudioDraft,
  detectHallConflict,
  loadStudioDraft,
  saveStudioDraft,
} from '../../utils/studioCore';
import { getVisibleStudioSubTools } from '../../utils/studioNav';
import { CommitteeEmblem } from '../CommitteeEmblem';
import { SectionVisualBanner } from '../SectionVisualBanner';
import { useToast } from '../ToastProvider';
import { StudioCrossRequestModal } from './StudioCrossRequestModal';
import { StudioPrintExportBar } from './StudioPrintExportBar';

type ActivitiesTab = 'halls' | 'budget' | 'shifts' | 'badges';

interface ActivitiesStudioSectionProps {
  events: AcademicEvent[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  memberToolAccess?: Record<string, string[]>;
  requestedTab?: string;
  onOpenEvents: () => void;
  onOpenOfficialTemplates?: () => void;
  onOpenNewsDraft: (draft: { title: string; summary: string; body: string }) => void;
  onRequireAuth: () => void;
}

const HALL_PRESETS = [
  'المسرح الرئيسي',
  'قاعة المؤتمرات A',
  'قاعة الورش B',
  'معمل الشبكات',
  'معمل البرمجيات 1',
  'الساحة الخارجية للكلية',
];

export function ActivitiesStudioSection({
  events,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  memberToolAccess,
  requestedTab,
  onOpenEvents,
  onOpenOfficialTemplates,
  onOpenNewsDraft,
  onRequireAuth,
}: ActivitiesStudioSectionProps) {
  const toast = useToast();
  const isAdvanced = canUseAdvancedStudioTools({
    studioId: 'activities',
    role: userRole,
    userCommitteeId,
  });

  const allowedToolIds = useMemo(
    () =>
      new Set(
        getVisibleStudioSubTools({
          studioId: 'activities',
          isAdvanced,
          memberUid: userUid,
          memberToolAccess,
        }).map((item) => item.id)
      ),
    [isAdvanced, userUid, memberToolAccess]
  );

  const [tab, setTab] = useState<ActivitiesTab>('halls');
  useEffect(() => {
    const valid: ActivitiesTab[] = ['halls', 'budget', 'shifts', 'badges'];
    if (requestedTab && valid.includes(requestedTab as ActivitiesTab) && allowedToolIds.has(requestedTab)) {
      setTab(requestedTab as ActivitiesTab);
    }
  }, [requestedTab, allowedToolIds]);

  useEffect(() => {
    if (allowedToolIds.size === 0) return;
    if (!allowedToolIds.has(tab)) {
      const firstAllowed = (['halls', 'budget', 'shifts', 'badges'] as ActivitiesTab[]).find((id) =>
        allowedToolIds.has(id)
      );
      if (firstAllowed) setTab(firstAllowed);
    }
  }, [allowedToolIds, tab]);
  const [records, setRecords] = useState<StudioRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [requestModal, setRequestModal] = useState<{
    open: boolean;
    type: CommitteeRequestType;
    title: string;
    details: string;
  }>({ open: false, type: 'design_request', title: '', details: '' });

  // Unified form inputs persisted to localStorage draft
  const draftKey = `activities_form_${tab}`;
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState('');
  const [hallName, setHallName] = useState(HALL_PRESETS[0]);
  const [eventDate, setEventDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [amount, setAmount] = useState('');
  const [secondaryAmount, setSecondaryAmount] = useState('');
  const [contactName, setContactName] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Badge PNG generator state
  const badgeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [badgeName, setBadgeName] = useState('اسم المنظم / المتطوع');
  const [badgeRole, setBadgeRole] = useState('منظم ميداني');
  const [badgeEventTitle, setBadgeEventTitle] = useState('فعالية اتحاد طلبة تقنية المعلومات');
  const [badgeTeam, setBadgeTeam] = useState('لجنة الأنشطة والفعاليات');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchStudioRecords('activities');
      setRecords(list);
    } catch (err) {
      toast.error('تعذر تحميل بيانات الأنشطة', formatFirestoreUiError(err, 'حاول مرة أخرى.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Load draft per tab
  useEffect(() => {
    if (tab === 'badges') return;
    const saved = loadStudioDraft<{
      title: string;
      subtitle: string;
      hallName: string;
      eventDate: string;
      startTime: string;
      endTime: string;
      amount: string;
      secondaryAmount: string;
      contactName: string;
      details: string;
    }>(draftKey);
    if (saved?.data) {
      setTitle(saved.data.title ?? '');
      setSubtitle(saved.data.subtitle ?? '');
      setHallName(saved.data.hallName || HALL_PRESETS[0]);
      setEventDate(saved.data.eventDate ?? '');
      setStartTime(saved.data.startTime || '09:00');
      setEndTime(saved.data.endTime || '11:00');
      setAmount(saved.data.amount ?? '');
      setSecondaryAmount(saved.data.secondaryAmount ?? '');
      setContactName(saved.data.contactName ?? '');
      setDetails(saved.data.details ?? '');
    }
  }, [tab, draftKey]);

  // Save draft automatically on change
  useEffect(() => {
    if (tab === 'badges') return;
    if (!title.trim() && !details.trim() && !amount.trim()) return;
    saveStudioDraft(draftKey, {
      title,
      subtitle,
      hallName,
      eventDate,
      startTime,
      endTime,
      amount,
      secondaryAmount,
      contactName,
      details,
    });
  }, [draftKey, tab, title, subtitle, hallName, eventDate, startTime, endTime, amount, secondaryAmount, contactName, details]);

  // Render printable volunteer badge canvas
  useEffect(() => {
    if (tab !== 'badges') return;
    const canvas = badgeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 600;
    const h = 900;
    canvas.width = w;
    canvas.height = h;

    const draw = async () => {
      // Warm amber & deep navy field-ops badge
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, w, 240);

      ctx.fillStyle = '#B45309';
      ctx.fillRect(0, 240, w, 22);

      // Lanyard punch hole guide
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(w / 2 - 48, 28, 96, 18, 9);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FBBF24';
      ctx.font = '700 22px Cairo, Tajawal, Arial, sans-serif';
      ctx.fillText('اتحاد طلبة كلية تقنية المعلومات · ITSU', w / 2, 118);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 32px Cairo, Tajawal, Arial, sans-serif';
      ctx.fillText(badgeEventTitle.slice(0, 34), w / 2, 178);

      // Badge Role Banner
      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(70, 310, w - 140, 68, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#92400E';
      ctx.font = '800 28px Cairo, Tajawal, Arial, sans-serif';
      ctx.fillText(badgeRole.slice(0, 28), w / 2, 354);

      // Member name
      ctx.fillStyle = '#0F172A';
      ctx.font = '800 40px Cairo, Tajawal, Arial, sans-serif';
      ctx.fillText(badgeName.slice(0, 28), w / 2, 470);

      ctx.fillStyle = '#475569';
      ctx.font = '600 24px Cairo, Tajawal, Arial, sans-serif';
      ctx.fillText(badgeTeam.slice(0, 34), w / 2, 520);

      // Verification QR
      const qrData = `ITSU-BADGE:${badgeName}:${badgeRole}:${badgeEventTitle}`;
      const qrUrl = await QRCode.toDataURL(qrData, {
        width: 210,
        margin: 1,
        color: { dark: '#0F172A', light: '#FFFFFF' },
      });
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, w / 2 - 105, 575, 210, 210);
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.strokeRect(w / 2 - 111, 569, 222, 222);

        ctx.fillStyle = '#64748B';
        ctx.font = '600 18px monospace';
        ctx.fillText('ITSU FIELD OPS PASS', w / 2, 845);
      };
      img.src = qrUrl;
    };
    void draw();
  }, [tab, badgeName, badgeRole, badgeEventTitle, badgeTeam]);

  const handleDownloadBadgePng = () => {
    const canvas = badgeCanvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `itsu-badge-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    toast.success('تم تنزيل بطاقة المنظم', 'جاهزة للطباعة بمقاس عالية الدقة PNG.');
  };

  const tabRecordTypeMap: Partial<Record<ActivitiesTab, StudioRecordType>> = {
    halls: 'hall_booking',
    budget: 'budget_line',
    shifts: 'volunteer_shift',
  };

  const currentType = tabRecordTypeMap[tab];

  const hallBookings = useMemo(
    () => records.filter((r) => r.recordType === 'hall_booking'),
    [records]
  );

  const liveConflict = useMemo(() => {
    if (tab !== 'halls') return null;
    return detectHallConflict(
      { hallName, eventDate, startTime, endTime },
      hallBookings
    );
  }, [tab, hallName, eventDate, startTime, endTime, hallBookings]);

  const filteredRecords = useMemo(() => {
    if (!currentType) return [];
    return records.filter((r) => {
      if (r.recordType !== currentType) return false;
      if (selectedEventId && r.linkedEventId && r.linkedEventId !== selectedEventId) return false;
      return true;
    });
  }, [records, currentType, selectedEventId]);

  const budgetItems = useMemo(
    () =>
      records.filter(
        (r) =>
          r.recordType === 'budget_line' &&
          (!selectedEventId || !r.linkedEventId || r.linkedEventId === selectedEventId)
      ),
    [records, selectedEventId]
  );
  const budgetTotals = useMemo(() => calculateBudgetTotals(budgetItems), [budgetItems]);

  const checklistStats = useMemo(() => {
    const items = records.filter(
      (r) =>
        r.recordType === 'event_checklist' &&
        (!selectedEventId || !r.linkedEventId || r.linkedEventId === selectedEventId)
    );
    const done = items.filter((i) => i.status === 'completed').length;
    return { total: items.length, done };
  }, [records, selectedEventId]);

  const selectedEvent = events.find((e) => e.id === selectedEventId);

  const resetForm = () => {
    setTitle('');
    setSubtitle('');
    setCategory('');
    setEventDate('');
    setAmount('');
    setSecondaryAmount('');
    setContactName('');
    setDetails('');
    clearStudioDraft(draftKey);
  };

  const handleAddRecord = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (!currentType) return;
    if (title.trim().length < 2) {
      toast.error('العنوان مطلوب', 'أدخل عنواناً واضحاً للسجل.');
      return;
    }
    if (tab === 'halls') {
      if (!eventDate || !startTime || !endTime) {
        toast.error('بيانات الحجز ناقصة', 'حدد التاريخ ووقت البداية والنهاية.');
        return;
      }
      if (liveConflict) {
        toast.error(
          'تعارض في حجز القاعة',
          `القاعة محجوزة لفعالية «${liveConflict.title}» من ${liveConflict.startTime} إلى ${liveConflict.endTime}.`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const est = amount.trim() ? Number(amount) : undefined;
      const act = secondaryAmount.trim() ? Number(secondaryAmount) : undefined;
      await createStudioRecord({
        studioId: 'activities',
        recordType: currentType,
        title: title.trim(),
        status: tab === 'halls' ? 'confirmed' : 'active',
        subtitle: subtitle.trim() || undefined,
        category: category.trim() || undefined,
        hallName: tab === 'halls' ? hallName : undefined,
        eventDate: eventDate || undefined,
        startTime: tab === 'halls' || tab === 'shifts' ? startTime : undefined,
        endTime: tab === 'halls' || tab === 'shifts' ? endTime : undefined,
        amount: est !== undefined && Number.isFinite(est) ? est : undefined,
        secondaryAmount: act !== undefined && Number.isFinite(act) ? act : undefined,
        contactName: contactName.trim() || undefined,
        linkedEventId: selectedEventId || undefined,
        details: details.trim() || undefined,
        authorUid: userUid,
        authorName: userName || 'عضو الأنشطة',
      });
      resetForm();
      toast.success('تم الحفظ', 'أُضيف السجل بنجاح إلى استوديو الأنشطة.');
      await loadData();
    } catch (err) {
      toast.error('تعذر الحفظ', formatFirestoreUiError(err, 'تحقق من صلاحياتك وحاول مجدداً.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleChecklist = async (rec: StudioRecord) => {
    try {
      const next = rec.status === 'completed' ? 'planning' : 'completed';
      await updateStudioRecord(rec.id, { status: next });
      await loadData();
    } catch (err) {
      toast.error('تعذر التحديث', formatFirestoreUiError(err, 'حاول مرة أخرى.'));
    }
  };

  const handleUpdateStatus = async (rec: StudioRecord, nextStatus: string) => {
    try {
      await updateStudioRecord(rec.id, { status: nextStatus });
      toast.success('تم تحديث الحالة');
      await loadData();
    } catch (err) {
      toast.error('تعذر التحديث', formatFirestoreUiError(err, 'حاول مرة أخرى.'));
    }
  };

  const handleDelete = async (rec: StudioRecord) => {
    try {
      await deleteStudioRecord(rec.id);
      toast.success('تم حذف السجل');
      await loadData();
    } catch (err) {
      toast.error('تعذر الحذف', formatFirestoreUiError(err, 'لا يمكن حذف هذا السجل حالياً.'));
    }
  };

  const handleConvertEventToNews = (ev?: AcademicEvent) => {
    const target = ev ?? selectedEvent;
    const evTitle = target?.title ?? 'فعالية اتحاد طلبة تقنية المعلومات';
    const doneItems = records
      .filter((r) => r.recordType === 'event_checklist' && r.status === 'completed')
      .map((r) => `• ${r.title}`)
      .slice(0, 6)
      .join('\n');
    const feedbackCount = records.filter((r) => r.recordType === 'event_feedback').length;

    const summary = target
      ? `تقرير إنجاز حول «${evTitle}» بحضور ${target.attendeesCount ?? 0} مشاركاً في ${target.location || 'رحاب الكلية'}.`
      : `تقرير إنجاز لأنشطة الاتحاد بإجمالي ${checklistStats.done} مهمة تجهيز مكتملة.`;
    const body = [
      `أقام اتحاد طلبة كلية تقنية المعلومات ممثلاً في لجنة الأنشطة والفعاليات ${evTitle}.`,
      target ? `المكان: ${target.location || 'الكلية'} | التاريخ: ${target.dateLabel || ''}` : '',
      target ? `إجمالي المسجلين/الحضور: ${target.attendeesCount ?? 0}` : '',
      doneItems ? `\nأبرز مخرجات التجهيز:\n${doneItems}` : '',
      feedbackCount > 0 ? `\nعدد استمارات التقييم المسجلة: ${feedbackCount}` : '',
      `\nتتقدم لجنة الأنشطة بالشكر لكل المتطوعين واللجان المساندة.`,
    ]
      .filter(Boolean)
      .join('\n');

    onOpenNewsDraft({
      title: `تقرير إنجاز: ${evTitle}`,
      summary,
      body,
    });
    toast.success('تم تجهيز مسودة التقرير', 'انتقلت البيانات مباشرة إلى محرر الأخبار والبيانات.');
  };

  const printSections = useMemo(() => {
    if (tab === 'budget') {
      return [
        {
          heading: 'ملخص الميزانية',
          paragraphs: [
            `إجمالي التقديري: ${budgetTotals.estimatedTotal.toLocaleString('en-US')} د.ل`,
            `إجمالي الفعلي: ${budgetTotals.actualTotal.toLocaleString('en-US')} د.ل`,
            `الفارق (المتبقي): ${budgetTotals.variance.toLocaleString('en-US')} د.ل`,
          ],
        },
        {
          heading: 'بنود المصروفات والمستلزمات',
          table: {
            headers: ['البند', 'التصنيف', 'التقديري', 'الفعلي', 'ملاحظات'],
            rows: budgetItems.map((b) => [
              b.title,
              b.category ?? 'عام',
              b.amount ?? 0,
              b.secondaryAmount ?? 0,
              b.details ?? '',
            ]),
          },
        },
      ];
    }
    return [
      {
        heading: 'بيانات استوديو الأنشطة والفعاليات',
        table: {
          headers: ['العنوان', 'التفصيل', 'التاريخ / الوقت', 'الحالة'],
          rows: filteredRecords.map((r) => [
            r.title,
            r.hallName ?? r.subtitle ?? r.contactName ?? '',
            [r.eventDate, r.startTime && r.endTime ? `${r.startTime}-${r.endTime}` : ''].filter(Boolean).join(' '),
            r.status,
          ]),
        },
      },
    ];
  }, [tab, budgetItems, budgetTotals, filteredRecords]);

  const TABS: { id: ActivitiesTab; label: string; icon: typeof CheckSquare }[] = [
    { id: 'halls', label: 'حجز القاعات', icon: CalendarClock },
    { id: 'budget', label: 'الميزانية', icon: Coins },
    { id: 'shifts', label: 'المناوبات', icon: Users },
    { id: 'badges', label: 'بطاقات المنظمين', icon: IdCard },
  ];

  const visibleTabs = TABS.filter((t) => allowedToolIds.has(t.id));

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="studio_activities"
        icon={CalendarClock}
        kickerOverride="القاعات والتنظيم الميداني"
        titleOverride="أدوات لجنة الأنشطة والفعاليات"
        subtitleOverride="إدارة حجوزات القاعات ومنع التعارض، الميزانية التقديرية والفعلية، المناوبات، وبطاقات المنظمين؛ بينما تُدار كشوف الحضور (QR) من «القوالب الإدارية»."
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            {onOpenOfficialTemplates && (
              <button
                type="button"
                onClick={onOpenOfficialTemplates}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#FDE68A] dark:border-[#6B4811] bg-white/95 dark:bg-[#2B1F0A] text-[#92400E] dark:text-[#FBBF24] text-xs font-bold whitespace-nowrap"
              >
                <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                <span>كشف الحضور (القوالب الإدارية)</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenEvents}
              className="min-h-[40px] px-3 rounded-lg border border-[#FDE68A] dark:border-[#6B4811] bg-[#FFFBEB] dark:bg-[#2B1F0A] text-[#92400E] dark:text-[#FBBF24] text-xs font-bold whitespace-nowrap"
            >
              الفعاليات
            </button>
            <button
              type="button"
              onClick={() =>
                setRequestModal({
                  open: true,
                  type: 'design_request',
                  title: selectedEvent ? `تصميم وتغطية: ${selectedEvent.title}` : '',
                  details: selectedEvent
                    ? `نرجو تجهيز هوية بصرية وبوستر للفعالية في ${selectedEvent.location} بتاريخ ${selectedEvent.dateLabel}.`
                    : '',
                })
              }
              className="min-h-[40px] px-3.5 rounded-lg bg-[#B45309] hover:bg-[#92400E] text-white text-xs font-bold whitespace-nowrap"
            >
              طلب تصميم من الإعلام
            </button>
            <button
              type="button"
              onClick={() =>
                setRequestModal({
                  open: true,
                  type: 'tech_support',
                  title: selectedEvent ? `دعم تقني وQR لفعالية: ${selectedEvent.title}` : '',
                  details: '',
                })
              }
              className="min-h-[40px] px-3 rounded-lg border border-[#FDE68A] dark:border-[#6B4811] bg-[#FFFBEB] dark:bg-[#2B1F0A] text-[#92400E] dark:text-[#FBBF24] text-xs font-bold whitespace-nowrap"
            >
              طلب دعم تقني
            </button>
            <button
              type="button"
              onClick={() =>
                setRequestModal({
                  open: true,
                  type: 'pr_sponsorship',
                  title: selectedEvent ? `رعاية ودعوة ضيوف: ${selectedEvent.title}` : '',
                  details: '',
                })
              }
              className="min-h-[40px] px-3 rounded-lg border border-[#FDE68A] dark:border-[#6B4811] bg-[#FFFBEB] dark:bg-[#2B1F0A] text-[#92400E] dark:text-[#FBBF24] text-xs font-bold whitespace-nowrap"
            >
              طلب رعاية / ضيف
            </button>
          </div>
        }
      />

      {/* Field Ops KPI Strip — warm amber identity */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#FDE68A] dark:border-[#6B4811] bg-[#FFFBEB]/70 dark:bg-[#2B1F0A]/60 p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-[#92400E] dark:text-[#FBBF24]">جاهزية التجهيز</div>
            <div className="font-mono-tabular text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
              {checklistStats.done}/{checklistStats.total}
            </div>
          </div>
          <CommitteeEmblem committeeId="activities" size={30} />
        </div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-4">
          <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">الميزانية التقديرية</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            {budgetTotals.estimatedTotal.toLocaleString('en-US')} <span className="text-xs font-normal">د.ل</span>
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-4">
          <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">حجوزات القاعات النشطة</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            {hallBookings.filter((h) => h.status !== 'cancelled').length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-4">
          <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">المناوبات المسجلة</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            {records.filter((r) => r.recordType === 'volunteer_shift').length}
          </div>
        </div>
      </div>

      {/* Controls Bar: Event Context + Print/Export */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]" htmlFor="act-event-select">
            الفعالية النشطة:
          </label>
          <select
            id="act-event-select"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="min-h-[38px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="">كل الفعاليات والسجلات</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => handleConvertEventToNews()}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#FDE68A] dark:border-[#6B4811] bg-[#FFFBEB] dark:bg-[#2B1F0A] text-[#92400E] dark:text-[#FBBF24] text-xs font-bold whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تحويل إلى تقرير إنجاز</span>
          </button>
        </div>

        <StudioPrintExportBar
          documentTitle={`استوديو الأنشطة والفعاليات${selectedEvent ? ` - ${selectedEvent.title}` : ''}`}
          committeeLabel="لجنة الأنشطة والفعاليات"
          accentHex="#B45309"
          sections={printSections}
          csvFilename={`activities-${tab}`}
          csvHeaders={['العنوان', 'التفاصيل / القاعة', 'التاريخ', 'البداية', 'النهاية', 'التقديري', 'الفعلي', 'الحالة']}
          csvRows={filteredRecords.map((r) => [
            r.title,
            r.hallName ?? r.subtitle ?? r.details ?? '',
            r.eventDate ?? '',
            r.startTime ?? '',
            r.endTime ?? '',
            r.amount ?? '',
            r.secondaryAmount ?? '',
            r.status,
          ])}
          onExportPng={tab === 'badges' ? handleDownloadBadgePng : undefined}
          pngLabel="تنزيل البطاقة PNG"
        />
      </div>

      {/* Horizontal Field-Ops Tool Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {visibleTabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                active
                  ? 'bg-[#B45309] text-white'
                  : 'bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-[#334155] dark:text-[#CBD5E1] hover:border-[#F59E0B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Workspace */}
      {visibleTabs.length === 0 && (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#FDE68A] dark:border-[#6B4811] rounded-xl p-8 text-center space-y-2">
          <div className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            لا توجد أدوات مفتوحة لحسابك حالياً
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            يمكن لرئيس لجنة الأنشطة فتح الأدوات المطلوبة لحسابك من صفحة «فريق لجنتي».
          </p>
        </div>
      )}

      {tab === 'badges' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5">
          <div className="space-y-3.5 text-xs">
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              مولّد بطاقات المنظمين والمتطوعين (PNG + QR)
            </h3>
            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">اسم المنظم / المتطوع</span>
              <input
                type="text"
                value={badgeName}
                onChange={(e) => setBadgeName(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">الدور الميداني</span>
              <input
                type="text"
                value={badgeRole}
                onChange={(e) => setBadgeRole(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">اسم الفعالية</span>
              <input
                type="text"
                value={badgeEventTitle}
                onChange={(e) => setBadgeEventTitle(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">اللجنة / الفريق</span>
              <input
                type="text"
                value={badgeTeam}
                onChange={(e) => setBadgeTeam(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            <button
              type="button"
              onClick={handleDownloadBadgePng}
              className="min-h-[44px] w-full rounded-lg bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-xs"
            >
              تنزيل البطاقة بدقة عالية PNG
            </button>
          </div>

          <div className="flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1728] rounded-xl p-4 border border-[#E2E8F0] dark:border-[#203959]">
            <canvas
              ref={badgeCanvasRef}
              className="w-full max-w-[260px] h-auto rounded-lg border border-[#CBD5E1] dark:border-[#334155] shadow-md"
            />
          </div>
        </div>
      )}



      {currentType && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Form Column */}
          <form
            onSubmit={(e) => void handleAddRecord(e)}
            className="lg:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-5 space-y-3 text-xs h-fit"
          >
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
              {tab === 'halls' && 'حجز قاعة جديدة'}
              {tab === 'budget' && 'إضافة بند ميزانية / مستلزم'}
              {tab === 'shifts' && 'إضافة مناوبة متطوع'}
            </h3>

            {tab === 'halls' && liveConflict && (
              <div className="flex items-start gap-2 rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#3A1219] p-3 text-[#991B1B] dark:text-[#FCA5A5]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong>تعارض موعد!</strong> القاعة محجوزة لـ «{liveConflict.title}» من{' '}
                  <span className="font-mono-tabular">{liveConflict.startTime}</span> إلى{' '}
                  <span className="font-mono-tabular">{liveConflict.endTime}</span>.
                </div>
              </div>
            )}

            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {tab === 'shifts' ? 'اسم المنظم / الدور *' : 'العنوان *'}
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>

            {tab === 'halls' && (
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">القاعة</span>
                <select
                  value={hallName}
                  onChange={(e) => setHallName(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
                >
                  {HALL_PRESETS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {tab === 'halls' && (
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">التاريخ</span>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
                />
              </label>
            )}

            {(tab === 'halls' || tab === 'shifts') && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="font-semibold">من</span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2.5"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold">إلى</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2.5"
                  />
                </label>
              </div>
            )}

            {tab === 'budget' && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="font-semibold">التقديري (د.ل)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 font-mono-tabular"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold">الفعلي (د.ل)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={secondaryAmount}
                    onChange={(e) => setSecondaryAmount(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 font-mono-tabular"
                  />
                </label>
              </div>
            )}

            {tab === 'shifts' && (
              <label className="block space-y-1">
                <span className="font-semibold">المسؤول / جهة التواصل</span>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
                />
              </label>
            )}

            {tab === 'budget' && (
              <label className="block space-y-1">
                <span className="font-semibold">التصنيف</span>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="ضيافة، طباعة، صوتيات..."
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="font-semibold">ملاحظات / تفاصيل</span>
              <textarea
                rows={2}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={submitting || (tab === 'halls' && Boolean(liveConflict))}
              className="min-h-[42px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B45309] hover:bg-[#92400E] text-white font-bold disabled:opacity-50"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ السجل'}</span>
            </button>
          </form>

          {/* List Column */}
          <div className="lg:col-span-8 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                السجلات المحفوظة <span className="font-mono-tabular text-xs font-normal text-[#64748B]">({filteredRecords.length})</span>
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

            {tab === 'budget' && (
              <div className="grid grid-cols-3 gap-2 text-center rounded-lg bg-[#FFFBEB] dark:bg-[#2B1F0A] border border-[#FDE68A] dark:border-[#6B4811] p-3 text-xs">
                <div>
                  <div className="text-[#92400E] dark:text-[#FBBF24]">التقديري</div>
                  <div className="font-mono-tabular font-bold text-sm">{budgetTotals.estimatedTotal}</div>
                </div>
                <div>
                  <div className="text-[#92400E] dark:text-[#FBBF24]">الفعلي</div>
                  <div className="font-mono-tabular font-bold text-sm">{budgetTotals.actualTotal}</div>
                </div>
                <div>
                  <div className="text-[#92400E] dark:text-[#FBBF24]">الفارق</div>
                  <div
                    className={`font-mono-tabular font-bold text-sm ${
                      budgetTotals.variance < 0 ? 'text-[#B91C1C]' : 'text-[#047857] dark:text-[#34D399]'
                    }`}
                  >
                    {budgetTotals.variance}
                  </div>
                </div>
              </div>
            )}

            {filteredRecords.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                {loading ? 'جارٍ التحميل...' : 'لا توجد سجلات مضافة في هذا التبويب بعد.'}
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {filteredRecords.map((rec) => (
                  <article key={rec.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-start justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div className="min-w-0 space-y-0.5">
                        <div
                          className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]"
                        >
                          {rec.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {rec.hallName && <span className="font-semibold text-[#B45309] dark:text-[#FBBF24]">{rec.hallName}</span>}
                          {rec.category && <span>{rec.category}</span>}
                          {rec.eventDate && <span className="font-mono-tabular">{rec.eventDate}</span>}
                          {rec.startTime && rec.endTime && (
                            <span className="font-mono-tabular">
                              {rec.startTime} – {rec.endTime}
                            </span>
                          )}
                          {rec.contactName && <span>المسؤول: {rec.contactName}</span>}
                          {typeof rec.amount === 'number' && (
                            <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {`المبلغ: ${rec.amount} د.ل`}
                            </span>
                          )}
                          {typeof rec.secondaryAmount === 'number' && tab === 'budget' && (
                            <span className="font-mono-tabular">الفعلي: {rec.secondaryAmount} د.ل</span>
                          )}
                        </div>
                        {rec.details && (
                          <p className="text-[#475569] dark:text-[#CBD5E1] whitespace-pre-line">{rec.details}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {tab === 'halls' && (
                        <select
                          aria-label={`حالة حجز ${rec.title}`}
                          value={rec.status}
                          onChange={(e) => void handleUpdateStatus(rec, e.target.value)}
                          className="min-h-[32px] rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2 text-[11px]"
                        >
                          <option value="confirmed">مؤكد</option>
                          <option value="cancelled">ملغى</option>
                        </select>
                      )}
                      {(isAdvanced || rec.authorUid === userUid) && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(rec)}
                          aria-label={`حذف ${rec.title}`}
                          className="p-2 rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {userUid && (
        <StudioCrossRequestModal
          open={requestModal.open}
          fromCommitteeId="activities"
          fromCommitteeName="لجنة الأنشطة والفعاليات"
          defaultType={requestModal.type}
          defaultTitle={requestModal.title}
          defaultDetails={requestModal.details}
          defaultEventId={selectedEventId}
          events={events}
          userUid={userUid}
          userName={userName || 'عضو الأنشطة'}
          onClose={() => setRequestModal((prev) => ({ ...prev, open: false }))}
        />
      )}
    </div>
  );
}
