import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Edit3,
  Flag,
  GraduationCap,
  IdCard,
  LayoutGrid,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createInitiative,
  deleteInitiative,
  deleteInitiativeApplication,
  reviewInitiativeApplication,
  submitAcademicInitiativeApplication,
  toggleInitiativeAttendance,
  updateInitiative,
  updateInitiativeStatus,
} from '../services/itsuService';
import type {
  Committee,
  Initiative,
  InitiativeApplication,
  InitiativeApplicationStatus,
  InitiativeCategory,
  InitiativeFieldType,
  InitiativeFormField,
  InitiativePass,
  InitiativeStatus,
  NotificationItem,
  UserProfile,
  UserRole,
} from '../types/itsu';
import { getInitiativeApplicationActions } from '../utils/actionStates';
import { findMatchingInitiativeApplication } from '../utils/qrAttendance';
import {
  canManageInitiatives,
  getEffectiveScopedCommitteeId,
  hasMinRole,
  normalizeStudentId,
  validateInitiativeApplicationInput,
  validateInitiativeInput,
} from '../utils/rbac';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { InitiativesFlowIllustration } from './ExplanatoryVisuals';
import { ItsuLogo, ItsuMark, QrCodeSvg } from './ItsuBrand';
import { QrAttendanceScanner, type QrScanOutcome } from './QrAttendanceScanner';

interface InitiativesSectionProps {
  initiatives: Initiative[];
  userApplications: InitiativeApplication[];
  allApplications: InitiativeApplication[];
  notifications: NotificationItem[];
  committees: Committee[];
  departments: string[];
  userUid: string | null;
  userEmail: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  activeTermLabel?: string;
  userProfile: UserProfile | null;
  isApprovedMember: boolean;
  academicSessionStudentId: string | null;
  academicSessionPasses: InitiativePass[];
  onAcademicIdSignIn: (studentId: string) => Promise<InitiativePass[]>;
  onAcademicIdSignOut: () => void;
  onRefreshAcademicPasses: (studentIdOverride?: string | null) => Promise<InitiativePass[]>;
  onRequireAuth: () => void;
}

type InitiativeTab = 'catalog' | 'my_passes' | 'manage';

interface UnifiedPassRecord {
  id: string;
  initiativeId: string;
  initiativeTitle: string;
  studentId: string;
  applicantName: string;
  status: InitiativeApplicationStatus;
  participantCardNumber: string;
}

function getInitiativeStatusLabel(status: InitiativeStatus): string {
  switch (status) {
    case 'open':
      return 'التسجيل مفتوح';
    case 'registration_closed':
      return 'التسجيل مغلق';
    case 'ended':
      return 'منتهية';
  }
}

function getInitiativeStatusStyle(status: InitiativeStatus): string {
  switch (status) {
    case 'open':
      return 'text-[#047857]';
    case 'registration_closed':
      return 'text-[#B45309]';
    case 'ended':
      return 'text-[#475569]';
  }
}

function isPassActive(
  record: Pick<UnifiedPassRecord, 'status'> | null | undefined,
  initiative: Initiative | null | undefined
): boolean {
  if (!record || !initiative) return false;
  return record.status === 'active' && initiative.status !== 'ended';
}

export function InitiativesSection({
  initiatives,
  userApplications,
  allApplications,
  notifications,
  committees,
  userUid,
  userEmail,
  userName,
  userRole,
  userCommitteeId,
  activeTermLabel,
  userProfile,
  isApprovedMember,
  academicSessionStudentId,
  academicSessionPasses,
  onAcademicIdSignIn,
  onAcademicIdSignOut,
  onRefreshAcademicPasses,
  onRequireAuth,
}: InitiativesSectionProps) {
  const confirm = useConfirm();
  const canManage = isApprovedMember && canManageInitiatives(userRole);
  const canDeleteInitiative = isApprovedMember && hasMinRole(userRole, 'executive');
  const scopedCommitteeId = getEffectiveScopedCommitteeId(userRole, userCommitteeId);

  const [activeTab, setActiveTab] = useState<InitiativeTab>('catalog');
  const [categoryFilter, setCategoryFilter] = useState<'all' | InitiativeCategory>('all');
  const [catalogSearchQuery, setCatalogSearchQuery] = useState('');
  const [selectedInitiativeId, setSelectedInitiativeId] = useState<string>(
    initiatives[0]?.id ?? ''
  );

  // Simplified Academic-ID Applicant Form State (4 fields + dynamic initiative fields)
  const [applicantName, setApplicantName] = useState(
    userProfile?.fullName ?? userName ?? ''
  );
  const [studentId, setStudentId] = useState(
    userProfile?.studentId ?? academicSessionStudentId ?? ''
  );
  const [phone, setPhone] = useState(userProfile?.phone ?? '');
  const [applicantEmail, setApplicantEmail] = useState(userEmail ?? '');
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Academic-ID lookup inside My Passes tab
  const [lookupSidInput, setLookupSidInput] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);

  // Admin: Create / Edit Initiative State
  const [editingInitiative, setEditingInitiative] = useState<Initiative | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<InitiativeCategory>('دورة تدريبية');
  const [newCommitteeId, setNewCommitteeId] = useState(
    scopedCommitteeId ?? committees[0]?.id ?? 'technical'
  );
  const [newDateLabel, setNewDateLabel] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newCapacity, setNewCapacity] = useState('40');
  const [newEditStatus, setNewEditStatus] = useState<InitiativeStatus>('open');
  const [newDesc, setNewDesc] = useState('');
  const [newFields, setNewFields] = useState<InitiativeFormField[]>([
    {
      id: 'skill_level',
      label: 'المستوى الحالي في موضوع المبادرة',
      type: 'select',
      required: true,
      options: ['مبتدئ', 'متوسط', 'متقدم'],
    },
    {
      id: 'motivation',
      label: 'سبب الرغبة في المشاركة',
      type: 'textarea',
      required: true,
      placeholder: 'اكتب نبذة موجزة...',
    },
  ]);
  const [draftFieldLabel, setDraftFieldLabel] = useState('');
  const [draftFieldType, setDraftFieldType] = useState<InitiativeFieldType>('text');
  const [draftFieldRequired, setDraftFieldRequired] = useState(true);
  const [draftFieldOptions, setDraftFieldOptions] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminSuccess, setAdminSuccess] = useState<string | null>(null);

  // Admin: Applications Table Filters
  const [appStatusFilter, setAppStatusFilter] = useState<'all' | InitiativeApplicationStatus>('all');
  const [appInitiativeFilter, setAppInitiativeFilter] = useState<string>('all');
  const [appSearchQuery, setAppSearchQuery] = useState('');

  useEffect(() => {
    if (scopedCommitteeId) {
      setNewCommitteeId(scopedCommitteeId);
    }
  }, [scopedCommitteeId]);

  useEffect(() => {
    if (userProfile?.fullName && !applicantName) {
      setApplicantName(userProfile.fullName);
    }
    if ((userProfile?.studentId || academicSessionStudentId) && !studentId) {
      setStudentId(userProfile?.studentId ?? academicSessionStudentId ?? '');
    }
    if (userProfile?.phone && !phone) {
      setPhone(userProfile.phone);
    }
    if (userEmail && !applicantEmail) {
      setApplicantEmail(userEmail);
    }
  }, [
    userProfile,
    academicSessionStudentId,
    userEmail,
    applicantName,
    studentId,
    phone,
    applicantEmail,
  ]);

  const filteredInitiatives = useMemo(() => {
    const q = catalogSearchQuery.trim().toLowerCase();
    return initiatives.filter((i) => {
      const matchCat = categoryFilter === 'all' ? true : i.category === categoryFilter;
      const matchQ =
        !q ||
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.committeeName.toLowerCase().includes(q) ||
        i.location.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [initiatives, categoryFilter, catalogSearchQuery]);

  useEffect(() => {
    if (
      filteredInitiatives.length > 0 &&
      !filteredInitiatives.some((i) => i.id === selectedInitiativeId)
    ) {
      setSelectedInitiativeId(filteredInitiatives[0].id);
      setResponses({});
    }
  }, [filteredInitiatives, selectedInitiativeId]);

  const myPassRecords = useMemo<UnifiedPassRecord[]>(() => {
    const byInitiative = new Map<string, UnifiedPassRecord>();
    for (const pass of academicSessionPasses) {
      byInitiative.set(pass.initiativeId, {
        id: pass.id,
        initiativeId: pass.initiativeId,
        initiativeTitle: pass.initiativeTitle,
        studentId: pass.studentId,
        applicantName: pass.applicantName,
        status: pass.status,
        participantCardNumber: pass.participantCardNumber,
      });
    }
    for (const app of userApplications) {
      byInitiative.set(app.initiativeId, {
        id: app.id,
        initiativeId: app.initiativeId,
        initiativeTitle: app.initiativeTitle,
        studentId: app.studentId,
        applicantName: app.applicantName,
        status: app.status,
        participantCardNumber: app.participantCardNumber,
      });
    }
    return Array.from(byInitiative.values());
  }, [academicSessionPasses, userApplications]);

  const acceptedCountByInitiative = useMemo(() => {
    const map = new Map<string, number>();
    for (const app of allApplications) {
      if (app.status === 'active') {
        map.set(app.initiativeId, (map.get(app.initiativeId) ?? 0) + 1);
      }
    }
    return map;
  }, [allApplications]);

  const getLiveAcceptedCount = (ini: Initiative) =>
    Math.max(ini.acceptedCount ?? 0, acceptedCountByInitiative.get(ini.id) ?? 0);

  const manageableInitiatives = useMemo(
    () =>
      scopedCommitteeId
        ? initiatives.filter((i) => i.committeeId === scopedCommitteeId)
        : initiatives,
    [initiatives, scopedCommitteeId]
  );

  const manageableInitiativeIds = useMemo(
    () => new Set(manageableInitiatives.map((i) => i.id)),
    [manageableInitiatives]
  );

  const selectedInitiative =
    filteredInitiatives.find((i) => i.id === selectedInitiativeId) ??
    filteredInitiatives[0] ??
    null;

  const selectedRecord = selectedInitiative
    ? myPassRecords.find((r) => r.initiativeId === selectedInitiative.id) ?? null
    : null;

  const selectedPassActive = isPassActive(selectedRecord, selectedInitiative);

  const selectedInitiativeNotifications = selectedInitiative
    ? notifications.filter(
        (n) =>
          n.targetAudience === 'initiative_participants' &&
          n.initiativeId === selectedInitiative.id
      )
    : [];

  const activePassRecords = myPassRecords.filter((rec) => {
    const ini = initiatives.find((i) => i.id === rec.initiativeId);
    return isPassActive(rec, ini);
  });

  const filteredApplications = useMemo(() => {
    const q = appSearchQuery.trim().toLowerCase();
    return allApplications.filter((app) => {
      if (scopedCommitteeId && !manageableInitiativeIds.has(app.initiativeId)) {
        return false;
      }
      const matchStatus = appStatusFilter === 'all' || app.status === appStatusFilter;
      const matchIni =
        appInitiativeFilter === 'all' || app.initiativeId === appInitiativeFilter;
      const matchQ =
        !q ||
        app.applicantName.toLowerCase().includes(q) ||
        app.studentId.toLowerCase().includes(q) ||
        app.phone.toLowerCase().includes(q) ||
        app.initiativeTitle.toLowerCase().includes(q);
      return matchStatus && matchIni && matchQ;
    });
  }, [allApplications, appStatusFilter, appInitiativeFilter, appSearchQuery, scopedCommitteeId, manageableInitiativeIds]);

  const handleSelectInitiative = (initiative: Initiative) => {
    setSelectedInitiativeId(initiative.id);
    setResponses({});
    setFormError(null);
    setFormSuccess(null);
  };

  const handleApplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedInitiative) return;
    setFormError(null);
    setFormSuccess(null);

    const validationError = validateInitiativeApplicationInput(
      {
        applicantName,
        studentId,
        phone,
        applicantEmail,
        responses,
      },
      selectedInitiative
    );
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const confirmed = await confirm({
      title: 'تأكيد إرسال طلب المشاركة',
      message: `هل تريد إرسال استمارة التسجيل للمشاركة في «${selectedInitiative.title}» برقم القيد ${normalizeStudentId(studentId)}؟`,
      confirmLabel: 'إرسال الطلب',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await submitAcademicInitiativeApplication({
        initiative: selectedInitiative,
        applicantUid: userUid,
        applicantName,
        phone,
        ...(applicantEmail.trim() ? { applicantEmail: applicantEmail.trim() } : {}),
        studentId,
        responses,
      });
      await onAcademicIdSignIn(studentId);
      setFormSuccess(
        `تم إرسال استمارة التسجيل بنجاح! يمكنك متابعة حالة الطلب وإصدار بطاقة المشارك في أي وقت باستخدام رقم القيد (${normalizeStudentId(studentId)}) فقط.`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'تعذر إرسال طلب المشاركة.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcademicLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const norm = normalizeStudentId(lookupSidInput);
    if (norm.length < 4 || norm.length > 24) {
      setLookupError('يرجى إدخال رقم القيد / الرقم الأكاديمي الصحيح (4 إلى 24 خانة).');
      return;
    }
    setLookupBusy(true);
    try {
      await onAcademicIdSignIn(norm);
      setLookupSidInput('');
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'تعذر جلب البيانات.');
    } finally {
      setLookupBusy(false);
    }
  };

  const handleAddBuilderField = () => {
    setAdminError(null);
    const label = draftFieldLabel.trim();
    if (label.length < 2 || label.length > 80) {
      setAdminError('يرجى كتابة عنوان واضح للحقل (من 2 إلى 80 حرفاً).');
      return;
    }
    const parsedOptions =
      draftFieldType === 'select'
        ? draftFieldOptions
            .split(/[،,]/)
            .map((o) => o.trim())
            .filter(Boolean)
        : undefined;
    if (draftFieldType === 'select' && (!parsedOptions || parsedOptions.length < 2)) {
      setAdminError('لحقل القائمة المنسدلة، أضف خيارين على الأقل مفصولين بفاصلة.');
      return;
    }
    if (newFields.length >= 10) {
      setAdminError('الحد الأقصى هو 10 حقول مخصصة لكل مبادرة.');
      return;
    }
    setNewFields((prev) => [
      ...prev,
      {
        id: `field_${Date.now()}_${prev.length + 1}`,
        label,
        type: draftFieldType,
        required: draftFieldRequired,
        ...(parsedOptions ? { options: parsedOptions } : {}),
      },
    ]);
    setDraftFieldLabel('');
    setDraftFieldOptions('');
  };

  const startEditInitiative = (ini: Initiative) => {
    setEditingInitiative(ini);
    setNewTitle(ini.title);
    setNewCategory(ini.category);
    setNewCommitteeId(ini.committeeId);
    setNewDateLabel(ini.dateLabel);
    setNewLocation(ini.location);
    setNewCapacity(String(ini.capacity));
    setNewEditStatus(ini.status);
    setNewDesc(ini.description);
    setNewFields(ini.formFields);
    setAdminError(null);
    setAdminSuccess(null);
  };

  const resetBuilderForm = () => {
    setEditingInitiative(null);
    setNewTitle('');
    setNewDateLabel('');
    setNewLocation('');
    setNewCapacity('40');
    setNewDesc('');
    setNewEditStatus('open');
  };

  const handleSaveInitiative = async (e: FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminSuccess(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    const capacityNum = Number(newCapacity);
    const validationError = validateInitiativeInput({
      title: newTitle,
      description: newDesc,
      dateLabel: newDateLabel,
      location: newLocation,
      capacity: capacityNum,
      formFields: newFields,
    });
    if (validationError) {
      setAdminError(validationError);
      return;
    }
    const confirmed = await confirm({
      title: editingInitiative ? 'تأكيد حفظ تعديلات المبادرة' : 'تأكيد نشر مبادرة جديدة',
      message: editingInitiative
        ? `هل تريد حفظ التعديلات على «${newTitle.trim()}»؟`
        : `هل تريد نشر «${newTitle.trim()}» وفتح باب التسجيل للطلبة؟`,
      confirmLabel: editingInitiative ? 'حفظ التعديلات' : 'نشر المبادرة',
    });
    if (!confirmed) return;

    const effectiveCommitteeId = scopedCommitteeId ?? newCommitteeId;
    const committeeObj =
      committees.find((c) => c.id === effectiveCommitteeId) ?? committees[0];

    setSubmitting(true);
    try {
      if (editingInitiative) {
        await updateInitiative({
          id: editingInitiative.id,
          title: newTitle,
          category: newCategory,
          description: newDesc,
          committeeId: committeeObj?.id ?? effectiveCommitteeId,
          committeeName: committeeObj?.name ?? editingInitiative.committeeName,
          dateLabel: newDateLabel,
          location: newLocation,
          capacity: capacityNum,
          termLabel: activeTermLabel,
          status: newEditStatus,
          formFields: newFields,
        });
        resetBuilderForm();
        setAdminSuccess('تم تحديث بيانات المبادرة واستمارتها بنجاح.');
      } else {
        await createInitiative({
          title: newTitle,
          category: newCategory,
          description: newDesc,
          committeeId: committeeObj?.id ?? effectiveCommitteeId,
          committeeName: committeeObj?.name ?? 'اللجنة التقنية',
          dateLabel: newDateLabel,
          location: newLocation,
          capacity: capacityNum,
          termLabel: activeTermLabel,
          formFields: newFields,
          authorUid: userUid,
        });
        resetBuilderForm();
        setAdminSuccess('تم نشر المبادرة وتفعيل استمارة التسجيل المبسطة بنجاح.');
      }
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'تعذر حفظ بيانات المبادرة.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateInitiativeStatus = async (
    initiative: Initiative,
    nextStatus: InitiativeStatus
  ) => {
    setAdminError(null);
    const labelMap: Record<InitiativeStatus, string> = {
      open: 'فتح التسجيل',
      registration_closed: 'إغلاق التسجيل',
      ended: 'إنهاء المبادرة وإيقاف بطاقات المشاركين',
    };
    const confirmed = await confirm({
      title: `تأكيد ${labelMap[nextStatus]}`,
      message:
        nextStatus === 'ended'
          ? `سيؤدي إنهاء مبادرة «${initiative.title}» إلى إغلاق التسجيل وإيقاف بطاقات المشاركين وإشعاراتها فوراً. هل تريد المتابعة؟`
          : `هل تريد تغيير حالة مبادرة «${initiative.title}» إلى «${labelMap[nextStatus]}»؟`,
      confirmLabel: labelMap[nextStatus],
      tone: nextStatus === 'ended' ? 'danger' : 'primary',
    });
    if (!confirmed) return;
    try {
      await updateInitiativeStatus(initiative.id, nextStatus);
      setAdminSuccess(`تم تحديث حالة مبادرة «${initiative.title}» بنجاح.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'تعذر تحديث حالة المبادرة.');
    }
  };

  const handleDeleteInitiativeAction = async (initiative: Initiative) => {
    setAdminError(null);
    const confirmed = await confirm({
      title: 'تأكيد حذف المبادرة',
      message: `هل أنت متأكد من حذف مبادرة «${initiative.title}» نهائياً؟`,
      confirmLabel: 'حذف المبادرة',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteInitiative(initiative.id);
      if (editingInitiative?.id === initiative.id) {
        resetBuilderForm();
      }
      setAdminSuccess(`تم حذف مبادرة «${initiative.title}» بنجاح.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'تعذر حذف المبادرة.');
    }
  };

  const handleReviewApplication = async (
    application: InitiativeApplication,
    status: 'active' | 'rejected'
  ) => {
    setAdminError(null);
    const targetIni = initiatives.find((i) => i.id === application.initiativeId);
    const currentAccepted = targetIni
      ? getLiveAcceptedCount(targetIni)
      : (acceptedCountByInitiative.get(application.initiativeId) ?? 0);

    if (status === 'active' && application.status !== 'active') {
      if (targetIni && currentAccepted >= targetIni.capacity) {
        setAdminError(
          `اكتملت المقاعد المتاحة لمبادرة «${targetIni.title}» (${currentAccepted} / ${targetIni.capacity}). ارفع السعة الاستيعابية من تعديل المبادرة قبل قبول مشارك إضافي.`
        );
        return;
      }
    }

    const confirmed = await confirm({
      title: status === 'active' ? 'تأكيد قبول المشارك' : 'تأكيد رفض طلب المشاركة',
      message:
        status === 'active'
          ? `هل تريد قبول «${application.applicantName}» في مبادرة «${application.initiativeTitle}» وإصدار بطاقة مشارك له؟`
          : `هل تريد رفض طلب «${application.applicantName}» في مبادرة «${application.initiativeTitle}»؟`,
      confirmLabel: status === 'active' ? 'قبول وإصدار البطاقة' : 'رفض الطلب',
      tone: status === 'rejected' ? 'danger' : 'primary',
    });
    if (!confirmed) return;
    try {
      await reviewInitiativeApplication({
        application,
        status,
        fallbackActiveCount: acceptedCountByInitiative.get(application.initiativeId) ?? 0,
      });
      setAdminSuccess(
        status === 'active'
          ? `تم قبول مشاركة «${application.applicantName}» وإصدار بطاقته بنجاح.`
          : `تم رفض طلب مشاركة «${application.applicantName}».`
      );
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'تعذر تحديث حالة طلب المشاركة.');
    }
  };

  const handleToggleAttendance = async (application: InitiativeApplication) => {
    setAdminError(null);
    const nextAttended = !application.attended;
    try {
      await toggleInitiativeAttendance(application.id, nextAttended);
      setAdminSuccess(
        nextAttended
          ? `تم تحضير المشارك «${application.applicantName}» في كشف المبادرة.`
          : `تم إلغاء تأكيد حضور «${application.applicantName}».`
      );
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'تعذر تحديث حالة حضور المشارك.');
    }
  };

  const handleQrInitiativeAttendanceScan = async (rawPayload: string): Promise<QrScanOutcome> => {
    setAdminError(null);
    const scopedApps = scopedCommitteeId
      ? allApplications.filter((app) => manageableInitiativeIds.has(app.initiativeId))
      : allApplications;

    const match = findMatchingInitiativeApplication({
      rawPayload,
      applications: scopedApps,
      selectedInitiativeId: appInitiativeFilter !== 'all' ? appInitiativeFilter : undefined,
    });

    if (match.status === 'invalid') {
      return { ok: false, message: 'الرمز المقروء غير مكتمل؛ امسح رمز QR على بطاقة المشارك أو أدخل رقم القيد.' };
    }
    if (match.status === 'not_found') {
      return { ok: false, message: 'لا يوجد مشارك مسجل يطابق هذا الرمز أو رقم القيد.' };
    }
    if (match.status === 'wrong_initiative') {
      return {
        ok: false,
        message: `البطاقة تابعة لمبادرة أخرى («${match.application.initiativeTitle}»). اختر المبادرة الصحيحة أو "جميع المبادرات".`,
      };
    }
    if (match.status === 'not_active') {
      return {
        ok: false,
        message: `طلب «${match.application.applicantName}» لم يُقبل بعد (الحالة: ${match.application.status}).`,
      };
    }
    if (match.status === 'already_attended') {
      return {
        ok: true,
        message: `«${match.application.applicantName}» محضّر مسبقاً في «${match.application.initiativeTitle}».`,
      };
    }

    try {
      await toggleInitiativeAttendance(match.application.id, true);
      setAdminSuccess(
        `تم تحضير المشارك «${match.application.applicantName}» (${match.application.initiativeTitle}) بنجاح.`
      );
      return {
        ok: true,
        message: `تم تحضير «${match.application.applicantName}» — ${match.application.initiativeTitle}.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'تعذر حفظ تحضير المشارك.',
      };
    }
  };

  const handleDeleteApplication = async (application: InitiativeApplication) => {
    setAdminError(null);
    const confirmed = await confirm({
      title: 'تأكيد حذف طلب المشاركة',
      message: `هل أنت متأكد من حذف طلب «${application.applicantName}» في مبادرة «${application.initiativeTitle}» نهائياً؟`,
      confirmLabel: 'حذف الطلب',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteInitiativeApplication({
        applicationId: application.id,
        initiativeId: application.initiativeId,
        status: application.status,
      });
      setAdminSuccess(`تم حذف طلب «${application.applicantName}» بنجاح.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'تعذر حذف طلب المشاركة.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Section Header */}
      <div className="border-b border-[#E2E8F0] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#0369A1]">
            المبادرات الأكاديمية والدورات وورش العمل · تسجيل مبسط برقم القيد فقط
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#0F172A]">
            التسجيل في المبادرات والدورات التدريبية
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            سجّل في المبادرات والدورات برقم قيدك فقط، وتابع بطاقتك وإشعاراتك بدون كلمة مرور.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#475569] shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
          <span>مبادراتك النشطة:</span>
          <strong className="font-mono-tabular text-[#0F172A]">
            {activePassRecords.length}
          </strong>
        </div>
      </div>

      {/* Explanatory 3-Step Visual Strip */}
      <InitiativesFlowIllustration />

      {/* Sub-Tabs */}
      <div className="border-b border-[#E2E8F0] flex items-center gap-6 overflow-x-auto itsu-hide-scrollbar snap-x snap-mandatory">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`min-h-[44px] inline-flex items-center gap-2 py-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors snap-start ${
            activeTab === 'catalog'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>المبادرات والتسجيل ({initiatives.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('my_passes')}
          className={`min-h-[44px] inline-flex items-center gap-2 py-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors snap-start ${
            activeTab === 'my_passes'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <IdCard className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>بطاقاتي برقم القيد ({myPassRecords.length})</span>
        </button>

        {canManage && (
          <button
            type="button"
            onClick={() => setActiveTab('manage')}
            className={`min-h-[44px] inline-flex items-center gap-2 py-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors snap-start ${
              activeTab === 'manage'
                ? 'border-[#0284C7] text-[#0F172A]'
                : 'border-transparent text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Settings2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>إدارة المبادرات ({allApplications.length})</span>
          </button>
        )}
      </div>

      {/* TAB 1: Catalog + Dynamic Per-Initiative Form */}
      {activeTab === 'catalog' && (
        <div className="space-y-6">
          {/* Category Filter + Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              {(
                [
                  { id: 'all', label: 'الكل', Icon: LayoutGrid },
                  { id: 'دورة تدريبية', label: 'الدورات التدريبية', Icon: GraduationCap },
                  { id: 'ورشة عمل', label: 'ورش العمل', Icon: Wrench },
                  { id: 'معسكر تقني', label: 'المعسكرات التقنية', Icon: Flag },
                  { id: 'مبادرة طلابية', label: 'المبادرات الطلابية', Icon: Sparkles },
                ] as const
              ).map((cat) => {
                const CatIcon = cat.Icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors font-semibold whitespace-nowrap ${
                      categoryFilter === cat.id
                        ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                        : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                    }`}
                  >
                    <CatIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative sm:w-64">
              <Search
                className="w-4 h-4 text-[#475569] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={catalogSearchQuery}
                onChange={(e) => setCatalogSearchQuery(e.target.value)}
                placeholder="بحث في المبادرات والدورات..."
                aria-label="بحث في المبادرات"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white pr-9 pl-3 py-2 text-[13px] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
          </div>

          {filteredInitiatives.length === 0 ? (
            <EmptyState
              icon={IdCard}
              illustration="initiatives"
              title="لا توجد مبادرات ضمن هذا التصنيف حالياً"
              description="تُعرض هنا الدورات والورش المتاحة للتسجيل برقم القيد فور نشرها."
              actionLabel={categoryFilter !== 'all' || catalogSearchQuery ? 'عرض جميع المبادرات' : undefined}
              onAction={
                categoryFilter !== 'all' || catalogSearchQuery
                  ? () => {
                      setCategoryFilter('all');
                      setCatalogSearchQuery('');
                    }
                  : undefined
              }
              secondaryActionLabel="بطاقاتي بالرقم الأكاديمي"
              onSecondaryAction={() => setActiveTab('my_passes')}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Initiatives List */}
              <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
                {filteredInitiatives.map((ini) => {
                  const isSelected = selectedInitiative?.id === ini.id;
                  const myApp = myPassRecords.find((a) => a.initiativeId === ini.id);
                  const activePass = isPassActive(myApp, ini);
                  const acceptedCount = getLiveAcceptedCount(ini);
                  const remainingSeats = Math.max(0, ini.capacity - acceptedCount);
                  return (
                    <button
                      key={ini.id}
                      type="button"
                      onClick={() => handleSelectInitiative(ini)}
                      className={`w-full text-right p-5 space-y-2 transition-colors block ${
                        isSelected ? 'bg-[#F8FAFC]' : 'bg-white hover:bg-[#F8FAFC]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#0369A1]">{ini.category}</span>
                        <span className={`font-semibold ${getInitiativeStatusStyle(ini.status)}`}>
                          {getInitiativeStatusLabel(ini.status)}
                        </span>
                      </div>
                      <h2 className="font-display text-base font-bold text-[#0F172A]">
                        {ini.title}
                      </h2>
                      <p className="text-[13px] text-[#475569] line-clamp-2">{ini.description}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#475569]">
                        <CommitteeMarker
                          committeeId={ini.committeeId}
                          committeeName={ini.committeeName}
                          compact
                        />
                        <span className="font-mono-tabular">
                          المتبقي: {remainingSeats} / {ini.capacity} مقعد
                        </span>
                      </div>
                      {myApp && (
                        <div className="pt-1 text-xs font-semibold text-[#047857]">
                          {activePass
                            ? 'بطاقة المشارك مفعّلة لهذه المبادرة'
                            : ini.status === 'ended'
                              ? 'انتهت المبادرة وانتهى التسجيل'
                              : myApp.status === 'pending'
                                ? 'طلب المشاركة قيد المراجعة'
                                : 'غير مقبول في هذه المبادرة'}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Selected Initiative Workspace + Simplified Dynamic Form */}
              <div className="lg:col-span-7">
                {selectedInitiative ? (
                  <section className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
                  {/* Metadata Header */}
                  <div className="p-6 sm:p-8 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#0369A1]">
                          {selectedInitiative.category}
                        </span>
                        <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                        <CommitteeMarker
                          committeeId={selectedInitiative.committeeId}
                          committeeName={selectedInitiative.committeeName}
                          compact
                        />
                      </div>
                      <span
                        className={`font-semibold ${getInitiativeStatusStyle(selectedInitiative.status)}`}
                      >
                        {getInitiativeStatusLabel(selectedInitiative.status)}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
                      {selectedInitiative.title}
                    </h2>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {selectedInitiative.description}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-[#475569]">
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                        <span>{selectedInitiative.dateLabel}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                        <span>{selectedInitiative.location}</span>
                      </div>
                      <div className="font-mono-tabular">
                        المقاعد:{' '}
                        <strong className="text-[#0F172A]">
                          {getLiveAcceptedCount(selectedInitiative)} /{' '}
                          {selectedInitiative.capacity}
                        </strong>{' '}
                        (متبقي{' '}
                        {Math.max(
                          0,
                          selectedInitiative.capacity - getLiveAcceptedCount(selectedInitiative)
                        )}
                        )
                      </div>
                    </div>
                  </div>

                  {/* If Participant Pass is Active for this Non-Ended Initiative */}
                  {selectedPassActive && selectedRecord ? (
                    <div className="p-6 sm:p-8 space-y-6">
                      <div>
                        <div className="text-xs font-semibold text-[#047857]">
                          بطاقة مشارك معتمدة · تقتصر على هذه المبادرة فقط
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0F172A]">
                          نافذة المشارك في المبادرة
                        </h3>
                      </div>

                      <div
                        className="print:hidden relative overflow-hidden rounded-xl border border-[#CBD5E1] bg-gradient-to-br from-[#F8FAFC] to-[#F0F9FF]/60 p-6 aspect-[85/55] max-w-md flex flex-col justify-between"
                        aria-label="بطاقة مشارك في المبادرة"
                      >
                        <div
                          className="pointer-events-none absolute top-0 left-0 w-24 h-24 itsu-dot-grid-sky opacity-80"
                          aria-hidden="true"
                        />
                        <div
                          className="pointer-events-none absolute -bottom-4 -left-4 opacity-[0.06]"
                          aria-hidden="true"
                        >
                          <ItsuMark className="w-28 h-28" />
                        </div>
                        <div className="relative flex items-start justify-between gap-3">
                          <ItsuLogo variant="horizontal" theme="dark" />
                          <div className="text-left">
                            <div className="font-mono-tabular text-xs font-bold text-[#0369A1]">
                              {selectedRecord.participantCardNumber}
                            </div>
                            <div className="text-xs font-semibold text-[#047857]">
                              بطاقة مشارك ({selectedInitiative.category})
                            </div>
                          </div>
                        </div>

                        <div className="relative flex items-end justify-between gap-4 pt-4 border-t border-[#E2E8F0]">
                          <div className="min-w-0">
                            <div className="font-display text-lg font-bold text-[#0F172A] truncate">
                              {selectedRecord.applicantName}
                            </div>
                            <div className="text-xs font-semibold text-[#0369A1] truncate">
                              {selectedInitiative.title}
                            </div>
                            <div className="text-xs font-mono-tabular text-[#475569] mt-0.5 truncate">
                              رقم القيد: {selectedRecord.studentId}
                            </div>
                          </div>
                          <QrCodeSvg
                            value={`ITSU-INI:${selectedRecord.participantCardNumber}:${selectedInitiative.id}`}
                            size={66}
                          />
                        </div>
                      </div>

                      {/* Scoped Notifications ONLY for this Initiative */}
                      <div className="pt-6 border-t border-[#E2E8F0] space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Bell className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                            <h4 className="font-display text-base font-bold text-[#0F172A]">
                              إشعارات هذه المبادرة فقط
                            </h4>
                          </div>
                          <span className="font-mono-tabular text-xs text-[#475569]">
                            {selectedInitiativeNotifications.length} إشعار
                          </span>
                        </div>

                        {selectedInitiativeNotifications.length === 0 ? (
                          <p className="text-xs text-[#475569]">
                            لا توجد إشعارات منشورة لهذه المبادرة حتى الآن.
                          </p>
                        ) : (
                          <div className="border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
                            {selectedInitiativeNotifications.map((n) => (
                              <article key={n.id} className="p-4 space-y-1">
                                <div className="flex items-center justify-between text-[11px] text-[#475569]">
                                  <span
                                    className={
                                      n.isUrgent
                                        ? 'text-[#B91C1C] font-semibold'
                                        : 'text-[#0369A1] font-semibold'
                                    }
                                  >
                                    {n.isUrgent ? 'تنبيه عاجل للمشاركين' : 'إشعار المبادرة'}
                                  </span>
                                  <span className="font-mono-tabular">{n.createdAt.slice(0, 10)}</span>
                                </div>
                                <div className="font-display text-sm font-bold text-[#0F172A]">
                                  {n.title}
                                </div>
                                <p className="text-xs text-[#475569] leading-relaxed">{n.body}</p>
                              </article>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : selectedInitiative.status === 'ended' ? (
                    <div className="p-6 sm:p-8 space-y-3">
                      <div className="flex items-center gap-2.5 text-[#0F172A]">
                        <Lock className="w-5 h-5 text-[#475569]" aria-hidden="true" />
                        <h3 className="font-display text-lg font-bold">
                          انتهت المبادرة — انتهى التسجيل وانتهت صلاحية البطاقة
                        </h3>
                      </div>
                      <p className="text-sm text-[#475569] leading-relaxed">
                        أُغلقت نافذة هذه المبادرة وتوقفت بطاقات المشاركين والإشعارات المرتبطة بها تلقائياً فور انتهاء المبادرة.
                      </p>
                    </div>
                  ) : selectedRecord ? (
                    <div className="p-6 sm:p-8 space-y-3">
                      <div className="flex items-center gap-2.5 text-[#0F172A]">
                        {selectedRecord.status === 'rejected' ? (
                          <ShieldAlert className="w-5 h-5 text-[#B91C1C]" aria-hidden="true" />
                        ) : (
                          <Clock3 className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
                        )}
                        <h3 className="font-display text-lg font-bold">
                          {selectedRecord.status === 'rejected'
                            ? 'لم يتم قبول طلب المشاركة في هذه المبادرة'
                            : 'طلب مشاركتك في المبادرة قيد المراجعة'}
                        </h3>
                      </div>
                      <p className="text-sm text-[#475569] leading-relaxed">
                        {selectedRecord.status === 'rejected'
                          ? 'نعتذر، تم استيفاء المقاعد أو لم يستوفِ الطلب شروط هذه المبادرة.'
                          : `تم استلام استمارتك برقم القيد (${selectedRecord.studentId}). ستُصدر لك بطاقة مشارك مخصصة وتُفتح إشعارات المبادرة فور الاعتماد.`}
                      </p>
                    </div>
                  ) : selectedInitiative.status === 'registration_closed' ? (
                    <div className="p-6 sm:p-8 space-y-3">
                      <div className="flex items-center gap-2.5 text-[#B45309]">
                        <Lock className="w-5 h-5" aria-hidden="true" />
                        <h3 className="font-display text-lg font-bold">
                          باب التسجيل في هذه المبادرة مغلق حالياً
                        </h3>
                      </div>
                      <p className="text-sm text-[#475569]">
                        تم إيقاف استقبال طلبات المشاركة لهذه المبادرة من قبل الإدارة المشرفة.
                      </p>
                    </div>
                  ) : (
                    /* Simplified 4-Field + Dynamic Initiative Form (No Username / No Password Required) */
                    <form onSubmit={handleApplySubmit} className="p-6 sm:p-8 space-y-5" noValidate>
                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-bold text-[#0F172A]">
                          استمارة التقديم المبسطة لـ «{selectedInitiative.title}»
                        </h3>
                        <p className="text-xs text-[#475569]">
                          لا يُطلب اسم مستخدم أو رمز سري — أدخل الاسم الرباعي، رقم القيد، رقم الهاتف، والبريد الاختياري فقط.
                        </p>
                      </div>

                      {formError && (
                        <div
                          role="alert"
                          className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
                        >
                          {formError}
                        </div>
                      )}
                      {formSuccess && (
                        <div
                          role="status"
                          className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#047857]"
                        >
                          {formSuccess}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="ini-app-name" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                            الاسم الرباعي <span className="text-[#B91C1C]">*</span>
                          </label>
                          <input
                            id="ini-app-name"
                            type="text"
                            value={applicantName}
                            onChange={(e) => setApplicantName(e.target.value)}
                            placeholder="مثال: محمد علي عمر الشريف"
                            className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                          />
                        </div>

                        <div>
                          <label htmlFor="ini-app-sid" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                            رقم القيد / الرقم الأكاديمي <span className="text-[#B91C1C]">*</span>
                          </label>
                          <input
                            id="ini-app-sid"
                            type="text"
                            dir="ltr"
                            value={studentId}
                            onChange={(e) => setStudentId(e.target.value)}
                            placeholder="20241088"
                            className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                          />
                        </div>

                        <div>
                          <label htmlFor="ini-app-phone" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                            رقم الهاتف <span className="text-[#B91C1C]">*</span>
                          </label>
                          <input
                            id="ini-app-phone"
                            type="tel"
                            dir="ltr"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="0912345678"
                            className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                          />
                        </div>

                        <div>
                          <label htmlFor="ini-app-email" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                            البريد الإلكتروني (اختياري)
                          </label>
                          <input
                            id="ini-app-email"
                            type="email"
                            dir="ltr"
                            value={applicantEmail}
                            onChange={(e) => setApplicantEmail(e.target.value)}
                            placeholder="student@example.com"
                            className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                          />
                        </div>
                      </div>

                      {/* Dynamic Initiative-Specific Fields */}
                      <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
                        {selectedInitiative.formFields.map((field) => {
                          const inputId = `ini-field-${selectedInitiative.id}-${field.id}`;
                          const value = responses[field.id] ?? '';
                          return (
                            <div key={field.id}>
                              <label htmlFor={inputId} className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                                {field.label}{' '}
                                {field.required && <span className="text-[#B91C1C]">*</span>}
                              </label>
                              {field.type === 'select' && field.options ? (
                                <select
                                  id={inputId}
                                  value={value}
                                  onChange={(e) =>
                                    setResponses((prev) => ({
                                      ...prev,
                                      [field.id]: e.target.value,
                                    }))
                                  }
                                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                                >
                                  <option value="">اختر من القائمة...</option>
                                  {field.options.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              ) : field.type === 'textarea' ? (
                                <textarea
                                  id={inputId}
                                  rows={3}
                                  value={value}
                                  onChange={(e) =>
                                    setResponses((prev) => ({
                                      ...prev,
                                      [field.id]: e.target.value,
                                    }))
                                  }
                                  placeholder={field.placeholder ?? ''}
                                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                                />
                              ) : (
                                <input
                                  id={inputId}
                                  type={field.type === 'number' ? 'number' : 'text'}
                                  value={value}
                                  onChange={(e) =>
                                    setResponses((prev) => ({
                                      ...prev,
                                      [field.id]: e.target.value,
                                    }))
                                  }
                                  placeholder={field.placeholder ?? ''}
                                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-[#475569]">
                          التسجيل مفتوح حتى عند إغلاق باب العضوية، وتتابع حالتك برقم القيد فقط.
                        </span>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-6 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] transition-colors whitespace-nowrap"
                        >
                          {submitting ? 'جارٍ الإرسال...' : 'إرسال طلب المشاركة'}
                        </button>
                      </div>
                    </form>
                  )}
                </section>
              ) : null}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: My Participant Passes & Academic-ID Sign-in */}
      {activeTab === 'my_passes' && (
        <div className="space-y-6">
          {/* Academic-ID Entry / Status Bar */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                  <IdCard className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                  <span>الدخول بالرقم الأكاديمي (رقم القيد) لمتابعة المبادرات</span>
                </div>
                <p className="text-xs text-[#475569]">
                  {academicSessionStudentId
                    ? `الرقم الأكاديمي النشط حالياً: ${academicSessionStudentId}`
                    : 'أدخل رقم قيدك الأكاديمي مباشرة لعرض حالة طلباتك وبطاقات المشارك وإشعارات المبادرات المقبول بها.'}
                </p>
              </div>

              {academicSessionStudentId && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void onRefreshAcademicPasses()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تحديث الحالة</span>
                  </button>
                  <button
                    type="button"
                    onClick={onAcademicIdSignOut}
                    className="px-3 py-1.5 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    تغيير الرقم
                  </button>
                </div>
              )}
            </div>

            {!academicSessionStudentId && (
              <form
                onSubmit={handleAcademicLookupSubmit}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2"
              >
                <input
                  type="text"
                  dir="ltr"
                  value={lookupSidInput}
                  onChange={(e) => setLookupSidInput(e.target.value)}
                  placeholder="أدخل رقم القيد (مثال: 20241088)"
                  aria-label="رقم القيد الأكاديمي"
                  className="flex-1 rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#047857] focus:outline-2 focus:outline-[#047857]/20"
                />
                <button
                  type="submit"
                  disabled={lookupBusy}
                  className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] whitespace-nowrap"
                >
                  {lookupBusy ? 'جارٍ البحث...' : 'عرض بطاقاتي وطلباتي'}
                </button>
              </form>
            )}

            {lookupError && (
              <div role="alert" className="text-xs font-medium text-[#B91C1C]">
                {lookupError}
              </div>
            )}
          </div>

          {myPassRecords.length === 0 ? (
            <EmptyState
              icon={IdCard}
              illustration="initiatives"
              title={
                academicSessionStudentId || userUid
                  ? 'لا توجد طلبات مشاركة مسجلة لهذا الرقم الأكاديمي'
                  : 'استعرض بطاقاتك وإشعارات المبادرات برقم القيد'
              }
              description={
                academicSessionStudentId || userUid
                  ? 'اختر مبادرة أو دورة من دليل المبادرات للتقديم السريع برقم القيد.'
                  : 'أدخل رقم قيدك أعلاه لعرض بطاقاتك وإشعارات الدورات التي سجّلت بها.'
              }
              actionLabel="تصفح دليل المبادرات"
              onAction={() => setActiveTab('catalog')}
              compact
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myPassRecords.map((rec) => {
                const ini = initiatives.find((i) => i.id === rec.initiativeId);
                const passActive = isPassActive(rec, ini);
                const scopedNotifs = notifications.filter(
                  (n) =>
                    n.targetAudience === 'initiative_participants' &&
                    n.initiativeId === rec.initiativeId
                );

                return (
                  <article
                    key={rec.id}
                    className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0369A1]">
                        {ini?.category ?? 'مبادرة'}
                      </span>
                      <span
                        className={
                          passActive
                            ? 'text-[#047857] font-semibold'
                            : 'text-[#475569] font-semibold'
                        }
                      >
                        {passActive
                          ? 'بطاقة مشارك نشطة'
                          : ini?.status === 'ended'
                            ? 'انتهت المبادرة — البطاقة منتهية'
                            : rec.status === 'pending'
                              ? 'قيد المراجعة'
                              : 'غير مفعّلة'}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#0F172A]">
                      {rec.initiativeTitle}
                    </h3>

                    {passActive ? (
                      <>
                        <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-5 flex items-center justify-between gap-4">
                          <div className="space-y-1 min-w-0">
                            <div className="font-mono-tabular text-xs font-semibold text-[#0369A1]">
                              {rec.participantCardNumber}
                            </div>
                            <div className="font-display text-base font-bold text-[#0F172A] truncate">
                              {rec.applicantName}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#475569]">
                              رقم القيد: {rec.studentId}
                            </div>
                          </div>
                          <QrCodeSvg
                            value={`ITSU-INI:${rec.participantCardNumber}:${rec.initiativeId}`}
                            size={56}
                          />
                        </div>

                        <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                          <div className="text-xs font-semibold text-[#0F172A]">
                            إشعارات المبادرة ({scopedNotifs.length})
                          </div>
                          {scopedNotifs.length === 0 ? (
                            <p className="text-xs text-[#475569]">لا توجد إشعارات خاصة بهذه المبادرة حالياً.</p>
                          ) : (
                            <div className="space-y-2">
                              {scopedNotifs.map((n) => (
                                <div key={n.id} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1">
                                  <div className="font-bold text-[#0F172A]">{n.title}</div>
                                  <div className="text-[#475569]">{n.body}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-[#475569] leading-relaxed">
                        {ini?.status === 'ended'
                          ? 'انتهت المبادرة وأُغلقت نافذتها وإشعاراتها وانتهى تسجيلك بها.'
                          : 'تقتصر البطاقة وإشعارات المبادرة على المشاركين المقبولين طوال فترة سريان المبادرة فقط.'}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Admin Initiative Builder, Edit/Delete, Lifecycle & Applications Review */}
      {activeTab === 'manage' && canManage && (
        <div className="space-y-10">
          {adminError && (
            <div role="alert" className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {adminError}
            </div>
          )}
          {adminSuccess && (
            <div role="status" className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857]">
              {adminSuccess}
            </div>
          )}

          {/* Create / Edit Initiative + Dynamic Form Builder */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveInitiative}
              className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  {editingInitiative
                    ? `تعديل مبادرة: ${editingInitiative.title}`
                    : 'إنشاء مبادرة / دورة جديدة باستمارة تقديم مرنة'}
                </h2>
                {editingInitiative && (
                  <button
                    type="button"
                    onClick={resetBuilderForm}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إلغاء التعديل</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="new-ini-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    عنوان المبادرة أو الدورة أو الورشة
                  </label>
                  <input
                    id="new-ini-title"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="مثال: دورة تطوير واجهات الويب"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="new-ini-cat" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    النوع
                  </label>
                  <select
                    id="new-ini-cat"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as InitiativeCategory)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                  >
                    <option value="دورة تدريبية">دورة تدريبية</option>
                    <option value="ورشة عمل">ورشة عمل</option>
                    <option value="معسكر تقني">معسكر تقني</option>
                    <option value="مبادرة طلابية">مبادرة طلابية</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="new-ini-comm" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    اللجنة المنظمة
                  </label>
                  <select
                    id="new-ini-comm"
                    value={scopedCommitteeId ?? newCommitteeId}
                    disabled={Boolean(scopedCommitteeId)}
                    onChange={(e) => setNewCommitteeId(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white disabled:bg-[#F8FAFC]"
                  >
                    {committees.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="new-ini-date" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    الموعد / المدة
                  </label>
                  <input
                    id="new-ini-date"
                    type="text"
                    value={newDateLabel}
                    onChange={(e) => setNewDateLabel(e.target.value)}
                    placeholder="10 – 20 ديسمبر 2026"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="new-ini-loc" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                      المكان
                    </label>
                    <input
                      id="new-ini-loc"
                      type="text"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      placeholder="معمل الشبكات"
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-ini-cap" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                      السعة
                    </label>
                    <input
                      id="new-ini-cap"
                      type="number"
                      min={1}
                      value={newCapacity}
                      onChange={(e) => setNewCapacity(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-tabular"
                    />
                  </div>
                </div>

                {editingInitiative && (
                  <div className="sm:col-span-2">
                    <label htmlFor="new-ini-status" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                      حالة التسجيل
                    </label>
                    <select
                      id="new-ini-status"
                      value={newEditStatus}
                      onChange={(e) => setNewEditStatus(e.target.value as InitiativeStatus)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                    >
                      <option value="open">التسجيل مفتوح</option>
                      <option value="registration_closed">التسجيل مغلق</option>
                      <option value="ended">منتهية</option>
                    </select>
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label htmlFor="new-ini-desc" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    الوصف والأهداف
                  </label>
                  <textarea
                    id="new-ini-desc"
                    rows={2}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Flexible Fields Builder */}
              <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A]">
                    الحقول المخصصة لهذه المبادرة ({newFields.length})
                  </span>
                </div>

                <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
                  {newFields.map((f, idx) => (
                    <div key={f.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="font-semibold text-[#0F172A]">
                          {idx + 1}. {f.label}
                        </span>
                        <span className="text-[#475569] mr-2">
                          ({f.type === 'select' ? 'اختيار من متعدد' : f.type === 'textarea' ? 'نص طويل' : f.type === 'number' ? 'رقم' : 'نص قصير'}
                          {f.required ? ' · مطلوب' : ''})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setNewFields((prev) => prev.filter((item) => item.id !== f.id))
                        }
                        className="text-[#B91C1C] hover:opacity-80"
                        aria-label={`حذف حقل ${f.label}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                  <input
                    type="text"
                    value={draftFieldLabel}
                    onChange={(e) => setDraftFieldLabel(e.target.value)}
                    placeholder="عنوان الحقل الجديد..."
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                  />
                  <select
                    value={draftFieldType}
                    onChange={(e) => setDraftFieldType(e.target.value as InitiativeFieldType)}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white"
                  >
                    <option value="text">نص قصير</option>
                    <option value="textarea">نص طويل</option>
                    <option value="select">قائمة خيارات</option>
                    <option value="number">رقم</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddBuilderField}
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إضافة حقل</span>
                  </button>
                </div>

                {draftFieldType === 'select' && (
                  <input
                    type="text"
                    value={draftFieldOptions}
                    onChange={(e) => setDraftFieldOptions(e.target.value)}
                    placeholder="الخيارات مفصولة بفاصلة: مبتدئ، متوسط، متقدم"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                  />
                )}

                <label className="inline-flex items-center gap-2 text-xs text-[#475569]">
                  <input
                    type="checkbox"
                    checked={draftFieldRequired}
                    onChange={(e) => setDraftFieldRequired(e.target.checked)}
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>حقل إلزامي في الاستمارة</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46]"
              >
                {submitting
                  ? 'جارٍ الحفظ...'
                  : editingInitiative
                    ? 'حفظ تعديلات المبادرة'
                    : 'نشر المبادرة وفتح التسجيل'}
              </button>
            </form>

            {/* Initiative Lifecycle, Edit & Delete Control */}
            <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
              <div className="p-5">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  التحكم بدورة حياة المبادرات والسعة
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  يمكنك تعديل تفاصيل وسعة أي مبادرة أو إغلاقها أو إنهائها لإيقاف بطاقاتها وإشعاراتها.
                </p>
              </div>
              {manageableInitiatives.map((ini) => {
                const accepted = getLiveAcceptedCount(ini);
                return (
                  <div key={ini.id} className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0369A1]">{ini.category}</span>
                      <span className={`font-semibold ${getInitiativeStatusStyle(ini.status)}`}>
                        {getInitiativeStatusLabel(ini.status)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-display text-sm font-bold text-[#0F172A]">{ini.title}</div>
                      <span className="font-mono-tabular text-[11px] text-[#475569]">
                        {accepted} / {ini.capacity}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => startEditInitiative(ini)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                      >
                        <Edit3 className="w-3 h-3" aria-hidden="true" />
                        <span>تعديل</span>
                      </button>
                      {ini.status !== 'open' && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateInitiativeStatus(ini, 'open')}
                          className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#047857] hover:bg-[#ECFDF5]"
                        >
                          فتح التسجيل
                        </button>
                      )}
                      {ini.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateInitiativeStatus(ini, 'registration_closed')}
                          className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#B45309] hover:bg-[#FFFBEB]"
                        >
                          إغلاق التسجيل
                        </button>
                      )}
                      {ini.status !== 'ended' && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateInitiativeStatus(ini, 'ended')}
                          className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                        >
                          إنهاء وإيقاف البطاقات
                        </button>
                      )}
                      {canDeleteInitiative && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteInitiativeAction(ini)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>حذف</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pending / Active Initiative Participant Applications Table */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                مراجعة طلبات المشاركة وإصدار بطاقات المشاركين ({filteredApplications.length})
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-[#475569] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={appSearchQuery}
                    onChange={(e) => setAppSearchQuery(e.target.value)}
                    placeholder="بحث بالاسم أو القيد..."
                    aria-label="بحث في طلبات المبادرات"
                    className="rounded-lg border border-[#CBD5E1] bg-white pr-8 pl-2.5 py-1.5 text-xs"
                  />
                </div>

                <select
                  aria-label="تصفية حسب المبادرة"
                  value={appInitiativeFilter}
                  onChange={(e) => setAppInitiativeFilter(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium"
                >
                  <option value="all">جميع المبادرات</option>
                  {manageableInitiatives.map((ini) => (
                    <option key={ini.id} value={ini.id}>
                      {ini.title}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="تصفية حسب حالة الطلب"
                  value={appStatusFilter}
                  onChange={(e) =>
                    setAppStatusFilter(e.target.value as 'all' | InitiativeApplicationStatus)
                  }
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium"
                >
                  <option value="all">جميع الحالات</option>
                  <option value="pending">قيد المراجعة</option>
                  <option value="active">مقبول (نشط)</option>
                  <option value="rejected">مرفوض</option>
                </select>
              </div>
            </div>

            <QrAttendanceScanner
              title="مسح QR لكشف حضور المبادرات والدورات"
              subtitle="وجّه الكاميرا نحو رمز QR في بطاقة المشارك (ITSU-INI) أو أدخل رقم القيد لتحضيره فوراً."
              placeholder="ITSU-INI:... أو رقم القيد الجامعي"
              onScanCode={handleQrInitiativeAttendanceScan}
            />

            {filteredApplications.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-sm text-[#475569]">
                لا توجد طلبات مشاركة مطابقة للتصفية الحالية.
              </div>
            ) : (
              <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
                <table className="w-full text-right text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] font-semibold text-[#475569]">
                      <th className="py-3.5 px-4">المشارك وبيانات التواصل</th>
                      <th className="py-3.5 px-4">المبادرة</th>
                      <th className="py-3.5 px-4">إجابات الاستمارة</th>
                      <th className="py-3.5 px-4">بطاقة المشارك</th>
                      <th className="py-3.5 px-4">الحالة</th>
                      <th className="py-3.5 px-4">الإجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredApplications.map((app) => {
                      const ini = initiatives.find((i) => i.id === app.initiativeId);
                      const ended = ini?.status === 'ended';
                      const appActions = getInitiativeApplicationActions(app.status, {
                        initiativeEnded: ended,
                        canDeleteInitiative,
                      });
                      const hasAnyAppButton =
                        appActions.showApprove ||
                        appActions.showReject ||
                        appActions.showAttendanceToggle ||
                        appActions.showDelete;
                      return (
                        <tr key={app.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#0F172A]">{app.applicantName}</div>
                            <div className="font-mono-tabular text-[#475569]">
                              قيد: {app.studentId} · هاتف: {app.phone || '—'}
                            </div>
                            {app.applicantEmail && (
                              <div dir="ltr" className="font-mono-tabular text-[11px] text-[#0369A1] text-right">
                                {app.applicantEmail}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-[#0F172A]">
                            {app.initiativeTitle}
                          </td>
                          <td className="py-3.5 px-4 text-[#475569] max-w-xs">
                            {Object.entries(app.responses)
                              .slice(0, 3)
                              .map(([, v]) => v)
                              .filter(Boolean)
                              .join(' · ') || '—'}
                          </td>
                          <td className="py-3.5 px-4 font-mono-tabular text-[#0369A1]">
                            {app.participantCardNumber === 'PENDING-INI'
                              ? 'بانتظار الاعتماد'
                              : app.participantCardNumber}
                          </td>
                          <td className="py-3.5 px-4 font-semibold">
                            {ended
                              ? 'منتهية بانتهاء المبادرة'
                              : app.status === 'active'
                                ? 'مقبول (بطاقة نشطة)'
                                : app.status === 'rejected'
                                  ? 'مرفوض'
                                  : 'قيد المراجعة'}
                          </td>
                          <td className="py-3.5 px-4">
                            {hasAnyAppButton ? (
                              <div className="flex flex-wrap items-center gap-2">
                                {appActions.showApprove && (
                                  <button
                                    type="button"
                                    onClick={() => void handleReviewApplication(app, 'active')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#047857] text-white font-semibold hover:bg-[#065F46] whitespace-nowrap"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>قبول وإصدار البطاقة</span>
                                  </button>
                                )}
                                {appActions.showReject && (
                                  <button
                                    type="button"
                                    onClick={() => void handleReviewApplication(app, 'rejected')}
                                    className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[#B91C1C] font-medium hover:bg-[#FEF2F2]"
                                  >
                                    رفض
                                  </button>
                                )}
                                {appActions.showAttendanceToggle && (
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleAttendance(app)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-semibold whitespace-nowrap ${
                                      app.attended
                                        ? 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]'
                                        : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                                    }`}
                                  >
                                    <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{app.attended ? 'تم التحضير' : 'تحضير'}</span>
                                  </button>
                                )}
                                {appActions.showDelete && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteApplication(app)}
                                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#FECACA] text-[#B91C1C] font-medium hover:bg-[#FEF2F2]"
                                    aria-label={`حذف طلب ${app.applicantName}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] font-medium text-[#64748B]">
                                {ended ? 'منتهية' : 'تمت المراجعة'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
