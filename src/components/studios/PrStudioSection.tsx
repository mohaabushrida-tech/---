import {
  BellRing,
  Building2,
  Copy,
  FileArchive,
  FileSignature,
  Handshake,
  Inbox,
  Mail,
  Plus,
  RefreshCw,
  ShieldAlert,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createPrPartner,
  deletePrPartner,
  fetchPrPartners,
} from '../../services/domain/committeeWorkspaceService';
import {
  createPrRecord,
  deletePrRecord,
  fetchPrRecords,
  updatePrPartnerDetails,
  updatePrRecordStatus,
} from '../../services/domain/studiosService';
import type {
  AcademicEvent,
  PrPartnerPriority,
  PrPartnerRecord,
  PrPartnerSector,
  PrPartnerStatus,
  PrRecord,
  PrRecordType,
  UserRole,
} from '../../types/itsu';
import { getPrPartnerStatusLabel } from '../../utils/committeeTools';
import { formatFirestoreUiError } from '../../utils/errorMessages';
import {
  canAccessStudio,
  canUseAdvancedStudioTools,
  clearStudioDraft,
  getPrPriorityLabel,
  getPrSectorLabel,
  loadStudioDraft,
  resolveFollowUpDueStatus,
  saveStudioDraft,
} from '../../utils/studioCore';
import { getVisibleStudioSubTools } from '../../utils/studioNav';
import { SectionVisualBanner } from '../SectionVisualBanner';
import { useToast } from '../ToastProvider';
import { StudioCrossInbox } from './StudioCrossInbox';
import { StudioPrintExportBar } from './StudioPrintExportBar';

type PrTab = 'partners' | 'speakers' | 'agreements' | 'inbox';

interface PrStudioSectionProps {
  events: AcademicEvent[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  memberToolAccess?: Record<string, string[]>;
  requestedTab?: string;
  onOpenOfficialTemplates?: () => void;
}

const PARTNER_STATUSES: PrPartnerStatus[] = [
  'new',
  'in_contact',
  'negotiating',
  'confirmed',
  'paused',
];

const SECTORS: PrPartnerSector[] = ['tech', 'education', 'services', 'funding', 'media'];
const PRIORITIES: PrPartnerPriority[] = ['high', 'medium', 'low'];

export function PrStudioSection({
  events,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  memberToolAccess,
  requestedTab,
  onOpenOfficialTemplates,
}: PrStudioSectionProps) {
  const toast = useToast();
  const allowed = canAccessStudio({
    studioId: 'pr',
    role: userRole,
    userCommitteeId,
  });
  const isAdvanced = canUseAdvancedStudioTools({
    studioId: 'pr',
    role: userRole,
    userCommitteeId,
  });

  const allowedToolIds = useMemo(
    () =>
      new Set(
        getVisibleStudioSubTools({
          studioId: 'pr',
          isAdvanced,
          memberUid: userUid,
          memberToolAccess,
        }).map((item) => item.id)
      ),
    [isAdvanced, userUid, memberToolAccess]
  );

  const [tab, setTab] = useState<PrTab>('partners');
  useEffect(() => {
    const valid: PrTab[] = ['partners', 'speakers', 'agreements', 'inbox'];
    if (requestedTab && valid.includes(requestedTab as PrTab) && allowedToolIds.has(requestedTab)) {
      setTab(requestedTab as PrTab);
    }
  }, [requestedTab, allowedToolIds]);

  useEffect(() => {
    if (allowedToolIds.size === 0) return;
    if (!allowedToolIds.has(tab)) {
      const firstAllowed = (['partners', 'speakers', 'agreements', 'inbox'] as PrTab[]).find((id) =>
        allowedToolIds.has(id)
      );
      if (firstAllowed) setTab(firstAllowed);
    }
  }, [allowedToolIds, tab]);
  const [partners, setPartners] = useState<PrPartnerRecord[]>([]);
  const [records, setRecords] = useState<PrRecord[]>([]);
  const [loading, setLoading] = useState(false);

  // Partner filters
  const [sectorFilter, setSectorFilter] = useState<'all' | PrPartnerSector>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PrPartnerPriority>('all');

  // Partner form
  const [orgName, setOrgName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [sector, setSector] = useState<PrPartnerSector>('tech');
  const [priority, setPriority] = useState<PrPartnerPriority>('high');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');

  // PR Record form
  const [recTitle, setRecTitle] = useState('');
  const [recPartnerId, setRecPartnerId] = useState('');
  const [recOrgName, setRecOrgName] = useState('');
  const [recContactName, setRecContactName] = useState('');
  const [recContactInfo, setRecContactInfo] = useState('');
  const [recRefNumber, setRecRefNumber] = useState('');
  const [recDirection, setRecDirection] = useState<'outgoing' | 'incoming'>('outgoing');
  const [recDate, setRecDate] = useState('');
  const [recExpiryDate, setRecExpiryDate] = useState('');
  const [recRating, setRecRating] = useState(5);
  const [recDetails, setRecDetails] = useState('');

  // Official Letters & Thank-you builder
  const [letterRecipient, setLetterRecipient] = useState('السادة / إدارة المؤسسة المحترمين');
  const [letterEventTitle, setLetterEventTitle] = useState(events[0]?.title ?? 'ملتقى تقنية المعلومات السنوي');
  const [letterBody, setLetterBody] = useState(
    'تحية طيبة وبعد،\nيتشرف اتحاد طلبة كلية تقنية المعلومات بدعوتكم للمساهمة والشراكة في إنجاح فعالياتنا العلمية والتقنية القادمة لما فيه خدمة الطلبة والمجتمع.'
  );
  const [thankPartnerName, setThankPartnerName] = useState('اسم الجهة أو الشريك');
  const [thankEventName, setThankEventName] = useState(events[0]?.title ?? 'الفعالية الطلابية');

  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!allowed) return;
    setLoading(true);
    try {
      const [pList, rList] = await Promise.all([fetchPrPartners(), fetchPrRecords()]);
      setPartners(pList);
      setRecords(rList);
    } catch (err) {
      toast.error('تعذر تحميل بيانات العلاقات', formatFirestoreUiError(err, 'تحقق من صلاحيات الوصول.'));
    } finally {
      setLoading(false);
    }
  }, [allowed, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Restore draft for official letter
  useEffect(() => {
    const saved = loadStudioDraft<{ recipient: string; eventTitle: string; body: string }>('pr_letter');
    if (saved?.data) {
      if (saved.data.recipient) setLetterRecipient(saved.data.recipient);
      if (saved.data.eventTitle) setLetterEventTitle(saved.data.eventTitle);
      if (saved.data.body) setLetterBody(saved.data.body);
    }
  }, []);

  useEffect(() => {
    saveStudioDraft('pr_letter', {
      recipient: letterRecipient,
      eventTitle: letterEventTitle,
      body: letterBody,
    });
  }, [letterRecipient, letterEventTitle, letterBody]);

  const filteredPartners = useMemo(() => {
    return partners.filter((p) => {
      if (sectorFilter !== 'all' && p.sector !== sectorFilter) return false;
      if (priorityFilter !== 'all' && p.priority !== priorityFilter) return false;
      return true;
    });
  }, [partners, sectorFilter, priorityFilter]);

  const dueAlerts = useMemo(() => {
    return partners.filter((p) => {
      const st = resolveFollowUpDueStatus(p.nextFollowUpDate);
      return st === 'overdue' || st === 'due_soon';
    });
  }, [partners]);

  const tabRecordTypeMap: Partial<Record<PrTab, PrRecordType>> = {
    speakers: 'pr_speaker',
    agreements: 'pr_agreement',
  };

  const currentType = tabRecordTypeMap[tab];
  const filteredRecords = useMemo(() => {
    if (!currentType) return [];
    return records.filter((r) => r.recordType === currentType);
  }, [records, currentType]);

  if (!allowed) {
    return (
      <div className="rounded-xl border border-[#99F6E4] dark:border-[#145552] bg-[#F0FDFA] dark:bg-[#082A2A] p-8 text-center space-y-3">
        <ShieldAlert className="w-8 h-8 text-[#0F766E] dark:text-[#2DD4BF] mx-auto" aria-hidden="true" />
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          بيانات العلاقات العامة مقتصرة على أعضاء اللجنة المختصة
        </h2>
        <p className="text-xs text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto">
          بيانات الشركاء وجهات الاتصال والاتفاقيات متاحة لقيادة لجنة العلاقات العامة وإدارة الاتحاد.
        </p>
      </div>
    );
  }

  const handleAddPartner = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid) return;
    if (orgName.trim().length < 2 || contactName.trim().length < 2) {
      toast.error('بيانات ناقصة', 'أدخل اسم الجهة ومسؤول التواصل.');
      return;
    }
    setSubmitting(true);
    try {
      const id = await createPrPartner({
        orgName: orgName.trim(),
        contactName: contactName.trim(),
        contactInfo: contactInfo.trim() || 'غير محدد',
        status: 'new',
        notes: notes.trim() || undefined,
        authorUid: userUid,
        authorName: userName || 'قيادة العلاقات العامة',
      });
      if (id) {
        await updatePrPartnerDetails(id, {
          sector,
          priority,
          nextFollowUpDate: nextFollowUpDate || undefined,
        });
      }
      setOrgName('');
      setContactName('');
      setContactInfo('');
      setNextFollowUpDate('');
      setNotes('');
      toast.success('تم تسجيل الشريك', 'أُضيف إلى سجل الشراكات.');
      await loadData();
    } catch (err) {
      toast.error('تعذر الحفظ', formatFirestoreUiError(err, 'تحقق من صلاحياتك.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddRecord = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !currentType) return;
    if (recTitle.trim().length < 2) {
      toast.error('العنوان مطلوب');
      return;
    }
    setSubmitting(true);
    try {
      await createPrRecord({
        recordType: currentType,
        title: recTitle.trim(),
        status: 'active',
        partnerId: recPartnerId || undefined,
        orgName: recOrgName.trim() || undefined,
        contactName: recContactName.trim() || undefined,
        contactInfo: recContactInfo.trim() || undefined,
        refNumber: recRefNumber.trim() || undefined,
        recordDate: recDate || undefined,
        expiryDate: recExpiryDate || undefined,
        details: recDetails.trim() || undefined,
        authorUid: userUid,
        authorName: userName || 'لجنة العلاقات العامة',
      });
      setRecTitle('');
      setRecOrgName('');
      setRecContactName('');
      setRecContactInfo('');
      setRecRefNumber('');
      setRecDate('');
      setRecExpiryDate('');
      setRecDetails('');
      clearStudioDraft(`pr_rec_${tab}`);
      toast.success('تم حفظ السجل بنجاح');
      await loadData();
    } catch (err) {
      toast.error('تعذر الحفظ', formatFirestoreUiError(err, 'تحقق من الصلاحيات.'));
    } finally {
      setSubmitting(false);
    }
  };

  const thankYouText = `السادة / ${thankPartnerName}\nتحية تقدير واحترام وبعد،،\n\nيتقدم اتحاد طلبة كلية تقنية المعلومات بجزيل الشكر والامتنان لمساهمتكم الكريمة ودعمكم المستمر لإنجاح «${thankEventName}»، مثمنين تعاونكم المثمر الذي يعزز بيئة الإبداع والتفوق لطلبة الكلية.\n\nوتفضلوا بقبول فائق الاحترام والتقدير،\nاتحاد طلبة كلية تقنية المعلومات · لجنة العلاقات العامة`;

  const TABS: { id: PrTab; label: string; icon: typeof Handshake; advancedOnly?: boolean }[] = [
    { id: 'partners', label: 'الشركاء والرعاة', icon: Building2 },
    { id: 'speakers', label: 'المتحدثون والضيوف', icon: UserCheck },
    { id: 'agreements', label: 'الاتفاقيات', icon: FileArchive, advancedOnly: true },
    { id: 'inbox', label: 'طلبات اللجان', icon: Inbox },
  ];

  const visibleTabs = TABS.filter((t) => (!t.advancedOnly || isAdvanced) && allowedToolIds.has(t.id));

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="studio_pr"
        icon={Handshake}
        kickerOverride="الشراكات والجهات الخارجية"
        titleOverride="أدوات لجنة العلاقات العامة"
        subtitleOverride="إدارة الشركاء والرعاة، الالتزامات المتبادلة، المتحدثين، وأرشيف الاتفاقيات؛ بينما تُصدر جميع الخطابات الرسمية من قسم «القوالب الإدارية»."
      />

      {/* Follow-up Due Alert Ribbon */}
      {dueAlerts.length > 0 && (
        <div className="rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] dark:bg-[#2B1F0A] p-4 flex flex-wrap items-center gap-3 text-xs">
          <BellRing className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0" aria-hidden="true" />
          <div className="text-[#92400E] dark:text-[#FDE68A]">
            <strong>تنبيه متابعة وتجديد:</strong> لديك <span className="font-mono-tabular font-bold">{dueAlerts.length}</span>{' '}
            {dueAlerts.length === 1 ? 'جهة' : 'جهات'} مستحقة للمتابعة أو متأخرة الموعد:
            {' '}
            {dueAlerts.slice(0, 4).map((p) => p.orgName).join('، ')}
          </div>
        </div>
      )}

      {/* KPI Strip — deep teal diplomacy */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#99F6E4] dark:border-[#145552] bg-[#F0FDFA] dark:bg-[#082A2A] p-4">
          <div className="text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">إجمالي الشركاء</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            {partners.length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-4">
          <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">شراكات مؤكدة</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#047857] dark:text-[#34D399] mt-0.5">
            {partners.filter((p) => p.status === 'confirmed').length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-4">
          <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">قيد التفاوض</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#0F766E] dark:text-[#2DD4BF] mt-0.5">
            {partners.filter((p) => p.status === 'negotiating' || p.status === 'in_contact').length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-4">
          <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">الاتفاقيات والمراسلات</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            {records.filter((r) => r.recordType === 'pr_agreement' || r.recordType === 'pr_correspondence').length}
          </div>
        </div>
      </div>

      {/* Tabs + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {visibleTabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-[#334155] dark:text-[#CBD5E1] hover:border-[#14B8A6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <StudioPrintExportBar
          onOpenOfficialTemplates={onOpenOfficialTemplates}
          csvFilename="pr-partners"
          csvHeaders={['الجهة', 'المسؤول', 'التواصل', 'القطاع', 'الأولوية', 'الحالة', 'المتابعة']}
          csvRows={filteredPartners.map((p) => [
            p.orgName,
            p.contactName,
            p.contactInfo,
            getPrSectorLabel(p.sector),
            getPrPriorityLabel(p.priority),
            getPrPartnerStatusLabel(p.status),
            p.nextFollowUpDate ?? '',
          ])}
        />
      </div>

      {visibleTabs.length === 0 && (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#99F6E4] dark:border-[#145552] rounded-xl p-8 text-center space-y-2">
          <div className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            لا توجد أدوات مفتوحة لحسابك حالياً
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            يمكن لرئيس لجنة العلاقات العامة فتح الأدوات المطلوبة لحسابك من صفحة «فريق لجنتي».
          </p>
        </div>
      )}

      {/* Partners Pipeline Tab */}
      {visibleTabs.length > 0 && tab === 'partners' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={(e) => void handleAddPartner(e)}
            className="lg:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-5 space-y-3 text-xs h-fit"
          >
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
              إضافة شريك أو راعٍ جديد
            </h3>
            <label className="block space-y-1">
              <span className="font-semibold">اسم الجهة / المؤسسة *</span>
              <input
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">اسم مسؤول التواصل *</span>
              <input
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">بيانات التواصل</span>
              <input
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                placeholder="هاتف أو بريد إلكتروني رسمي"
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="font-semibold">القطاع</span>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value as PrPartnerSector)}
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2"
                >
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {getPrSectorLabel(s)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">الأولوية</span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PrPartnerPriority)}
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2"
                >
                  {PRIORITIES.map((pr) => (
                    <option key={pr} value={pr}>
                      {getPrPriorityLabel(pr)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold">موعد المتابعة / التجديد</span>
              <input
                type="date"
                value={nextFollowUpDate}
                onChange={(e) => setNextFollowUpDate(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">ملاحظات داخلية</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 py-2"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-bold disabled:opacity-50"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ الشريك'}</span>
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="تصفية حسب القطاع"
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value as 'all' | PrPartnerSector)}
                  className="min-h-[34px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2 text-xs"
                >
                  <option value="all">جميع القطاعات</option>
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {getPrSectorLabel(s)}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="تصفية حسب الأولوية"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value as 'all' | PrPartnerPriority)}
                  className="min-h-[34px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2 text-xs"
                >
                  <option value="all">كل الأولويات</option>
                  {PRIORITIES.map((pr) => (
                    <option key={pr} value={pr}>
                      {getPrPriorityLabel(pr)}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => void loadData()}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>تحديث</span>
              </button>
            </div>

            {filteredPartners.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#64748B]">
                لا يوجد شركاء مطابقون حالياً.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {filteredPartners.map((p) => {
                  const dueState = resolveFollowUpDueStatus(p.nextFollowUpDate);
                  return (
                    <article key={p.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-start justify-between gap-3 text-xs">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                          {p.orgName}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          <span>{p.contactName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{p.contactInfo}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#0F766E] dark:text-[#2DD4BF] font-semibold">
                            {getPrSectorLabel(p.sector)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{getPrPriorityLabel(p.priority)}</span>
                          {p.nextFollowUpDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`font-mono-tabular font-semibold ${
                                  dueState === 'overdue'
                                    ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                    : dueState === 'due_soon'
                                      ? 'text-[#B45309] dark:text-[#FBBF24]'
                                      : ''
                                }`}
                              >
                                متابعة: {p.nextFollowUpDate}
                              </span>
                            </>
                          )}
                        </div>
                        {p.notes && <p className="text-[#475569] dark:text-[#CBD5E1]">{p.notes}</p>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <select
                          aria-label={`مرحلة الشراكة مع ${p.orgName}`}
                          value={p.status}
                          onChange={(e) => {
                            const next = e.target.value as PrPartnerStatus;
                            void updatePrPartnerDetails(p.id, { status: next }).then(() => loadData());
                          }}
                          className="min-h-[34px] rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2 text-[11px] font-semibold"
                        >
                          {PARTNER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {getPrPartnerStatusLabel(st)}
                            </option>
                          ))}
                        </select>
                        {isAdvanced && (
                          <button
                            type="button"
                            onClick={() => void deletePrPartner(p.id).then(() => loadData())}
                            aria-label={`حذف ${p.orgName}`}
                            className="p-2 rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}



      {/* Cross-committee requests inbox */}
      {tab === 'inbox' && (
        <StudioCrossInbox
          studioId="pr"
          title="طلبات الرعاية ودعوة الضيوف الواردة من اللجان"
          canManage={isAdvanced}
          userUid={userUid ?? ''}
        />
      )}

      {/* Structured PR Records tabs */}
      {currentType && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={(e) => void handleAddRecord(e)}
            className="lg:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-5 space-y-3 text-xs h-fit"
          >
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
              {tab === 'speakers' && 'إضافة متحدث / ضيف'}
              {tab === 'agreements' && 'أرشفة اتفاقية / مذكرة تفاهم'}
            </h3>
            <label className="block space-y-1">
              <span className="font-semibold">العنوان / الموضوع *</span>
              <input
                required
                value={recTitle}
                onChange={(e) => setRecTitle(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            {partners.length > 0 && (
              <label className="block space-y-1">
                <span className="font-semibold">ربط بشريك مسجل</span>
                <select
                  value={recPartnerId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setRecPartnerId(pid);
                    const found = partners.find((p) => p.id === pid);
                    if (found) setRecOrgName(found.orgName);
                  }}
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2"
                >
                  <option value="">بدون ربط</option>
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.orgName}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block space-y-1">
              <span className="font-semibold">اسم الجهة</span>
              <input
                value={recOrgName}
                onChange={(e) => setRecOrgName(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
              />
            </label>
            {tab === 'speakers' && (
              <div className="grid grid-cols-1 gap-2">
                <input
                  value={recContactName}
                  onChange={(e) => setRecContactName(e.target.value)}
                  placeholder="الصفة / التخصص"
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
                />
                <input
                  value={recContactInfo}
                  onChange={(e) => setRecContactInfo(e.target.value)}
                  placeholder="معلومات الاستقبال والتواصل"
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="font-semibold">التاريخ</span>
                <input
                  type="date"
                  value={recDate}
                  onChange={(e) => setRecDate(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2"
                />
              </label>
              {tab === 'agreements' && (
                <label className="block space-y-1">
                  <span className="font-semibold">تاريخ الانتهاء</span>
                  <input
                    type="date"
                    value={recExpiryDate}
                    onChange={(e) => setRecExpiryDate(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2"
                  />
                </label>
              )}
            </div>
            <label className="block space-y-1">
              <span className="font-semibold">التفاصيل</span>
              <textarea
                rows={3}
                value={recDetails}
                onChange={(e) => setRecDetails(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 py-2"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] w-full rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-bold disabled:opacity-50"
            >
              {submitting ? 'جارٍ الحفظ...' : 'حفظ السجل'}
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] p-5 space-y-3">
            <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
              السجلات المحفوظة <span className="font-mono-tabular text-xs font-normal text-[#64748B]">({filteredRecords.length})</span>
            </h3>
            {filteredRecords.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#64748B]">لا توجد سجلات مضافة بعد.</div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {filteredRecords.map((rec) => (
                  <article key={rec.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-start justify-between gap-3 text-xs">
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">{rec.title}</div>
                      <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {rec.orgName && <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">{rec.orgName}</span>}
                        {rec.direction && <span>{rec.direction === 'outgoing' ? 'صادر' : 'وارد'}</span>}
                        {rec.refNumber && <span className="font-mono-tabular">#{rec.refNumber}</span>}
                        {rec.recordDate && <span className="font-mono-tabular">{rec.recordDate}</span>}
                        {rec.expiryDate && <span className="font-mono-tabular">ينتهي: {rec.expiryDate}</span>}
                        {typeof rec.rating === 'number' && (
                          <span className="font-mono-tabular font-bold text-[#B45309] dark:text-[#FBBF24]">
                            {rec.rating}/5
                          </span>
                        )}
                      </div>
                      {rec.details && <p className="text-[#475569] dark:text-[#CBD5E1] whitespace-pre-line">{rec.details}</p>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isAdvanced && (
                        <button
                          type="button"
                          onClick={() => void deletePrRecord(rec.id).then(() => loadData())}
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
    </div>
  );
}
