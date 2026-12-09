import { BookOpen, IdCard, Settings2, Sparkles } from 'lucide-react';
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
import { formatFirestoreUiError } from '../utils/errorMessages';
import { findMatchingInitiativeApplication } from '../utils/qrAttendance';
import {
  canManageInitiatives,
  getEffectiveScopedCommitteeId,
  hasMinRole,
  normalizeStudentId,
  validateInitiativeApplicationInput,
  validateInitiativeInput,
} from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';
import { InitiativesFlowIllustration } from './ExplanatoryVisuals';
import { InitiativeCatalogTab } from './initiatives/InitiativeCatalogTab';
import {
  isPassActive,
  type UnifiedPassRecord,
} from './initiatives/initiativeHelpers';
import { InitiativeManageTab } from './initiatives/InitiativeManageTab';
import { InitiativeMyPassesTab } from './initiatives/InitiativeMyPassesTab';
import { type QrScanOutcome } from './QrAttendanceScanner';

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

  const [lookupSidInput, setLookupSidInput] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);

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

  const [appStatusFilter, setAppStatusFilter] = useState<'all' | InitiativeApplicationStatus>('all');
  const [appInitiativeFilter, setAppInitiativeFilter] = useState<string>('all');
  const [appSearchQuery, setAppSearchQuery] = useState('');

  useEffect(() => {
    if (scopedCommitteeId) {
      setNewCommitteeId(scopedCommitteeId);
    }
  }, [scopedCommitteeId]);

  useEffect(() => {
    if (userProfile?.fullName && !applicantName) setApplicantName(userProfile.fullName);
    if ((userProfile?.studentId || academicSessionStudentId) && !studentId) {
      setStudentId(userProfile?.studentId ?? academicSessionStudentId ?? '');
    }
    if (userProfile?.phone && !phone) setPhone(userProfile.phone);
    if (userEmail && !applicantEmail) setApplicantEmail(userEmail);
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
      { applicantName, studentId, phone, applicantEmail, responses },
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
      setFormError(formatFirestoreUiError(err, 'تعذر إرسال طلب المشاركة.'));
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
      setLookupError(formatFirestoreUiError(err, 'تعذر جلب البيانات.'));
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
      setAdminError(formatFirestoreUiError(err, 'تعذر حفظ بيانات المبادرة.'));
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
      setAdminError(formatFirestoreUiError(err, 'تعذر تحديث حالة المبادرة.'));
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
      if (editingInitiative?.id === initiative.id) resetBuilderForm();
      setAdminSuccess(`تم حذف مبادرة «${initiative.title}» بنجاح.`);
    } catch (err) {
      setAdminError(formatFirestoreUiError(err, 'تعذر حذف المبادرة.'));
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
      setAdminError(formatFirestoreUiError(err, 'تعذر تحديث حالة طلب المشاركة.'));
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
      setAdminError(formatFirestoreUiError(err, 'تعذر تحديث حالة حضور المشارك.'));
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
        message: formatFirestoreUiError(err, 'تعذر حفظ تحضير المشارك.'),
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
      setAdminError(formatFirestoreUiError(err, 'تعذر حذف طلب المشاركة.'));
    }
  };

  return (
    <div className="space-y-8">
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

      <InitiativesFlowIllustration />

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

      {activeTab === 'catalog' && (
        <InitiativeCatalogTab
          filteredInitiatives={filteredInitiatives}
          selectedInitiative={selectedInitiative}
          selectedRecord={selectedRecord}
          selectedPassActive={selectedPassActive}
          selectedInitiativeNotifications={selectedInitiativeNotifications}
          myPassRecords={myPassRecords}
          getLiveAcceptedCount={getLiveAcceptedCount}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          catalogSearchQuery={catalogSearchQuery}
          setCatalogSearchQuery={setCatalogSearchQuery}
          onSelectInitiative={handleSelectInitiative}
          onGoToMyPasses={() => setActiveTab('my_passes')}
          applicantName={applicantName}
          setApplicantName={setApplicantName}
          studentId={studentId}
          setStudentId={setStudentId}
          phone={phone}
          setPhone={setPhone}
          applicantEmail={applicantEmail}
          setApplicantEmail={setApplicantEmail}
          responses={responses}
          setResponses={setResponses}
          formError={formError}
          formSuccess={formSuccess}
          submitting={submitting}
          onApplySubmit={handleApplySubmit}
        />
      )}

      {activeTab === 'my_passes' && (
        <InitiativeMyPassesTab
          academicSessionStudentId={academicSessionStudentId}
          userUid={userUid}
          lookupSidInput={lookupSidInput}
          setLookupSidInput={setLookupSidInput}
          lookupError={lookupError}
          lookupBusy={lookupBusy}
          myPassRecords={myPassRecords}
          initiatives={initiatives}
          notifications={notifications}
          onAcademicLookupSubmit={handleAcademicLookupSubmit}
          onRefreshAcademicPasses={() => void onRefreshAcademicPasses()}
          onAcademicIdSignOut={onAcademicIdSignOut}
          onGoToCatalog={() => setActiveTab('catalog')}
        />
      )}

      {activeTab === 'manage' && canManage && (
        <InitiativeManageTab
          adminError={adminError}
          adminSuccess={adminSuccess}
          editingInitiative={editingInitiative}
          resetBuilderForm={resetBuilderForm}
          newTitle={newTitle}
          setNewTitle={setNewTitle}
          newCategory={newCategory}
          setNewCategory={setNewCategory}
          newCommitteeId={newCommitteeId}
          setNewCommitteeId={setNewCommitteeId}
          scopedCommitteeId={scopedCommitteeId}
          committees={committees}
          newDateLabel={newDateLabel}
          setNewDateLabel={setNewDateLabel}
          newLocation={newLocation}
          setNewLocation={setNewLocation}
          newCapacity={newCapacity}
          setNewCapacity={setNewCapacity}
          newEditStatus={newEditStatus}
          setNewEditStatus={setNewEditStatus}
          newDesc={newDesc}
          setNewDesc={setNewDesc}
          newFields={newFields}
          setNewFields={setNewFields}
          draftFieldLabel={draftFieldLabel}
          setDraftFieldLabel={setDraftFieldLabel}
          draftFieldType={draftFieldType}
          setDraftFieldType={setDraftFieldType}
          draftFieldOptions={draftFieldOptions}
          setDraftFieldOptions={setDraftFieldOptions}
          draftFieldRequired={draftFieldRequired}
          setDraftFieldRequired={setDraftFieldRequired}
          onAddBuilderField={handleAddBuilderField}
          onSaveInitiative={handleSaveInitiative}
          submitting={submitting}
          manageableInitiatives={manageableInitiatives}
          initiatives={initiatives}
          getLiveAcceptedCount={getLiveAcceptedCount}
          onStartEditInitiative={startEditInitiative}
          onUpdateInitiativeStatus={(ini, st) => void handleUpdateInitiativeStatus(ini, st)}
          onDeleteInitiative={(ini) => void handleDeleteInitiativeAction(ini)}
          canDeleteInitiative={canDeleteInitiative}
          filteredApplications={filteredApplications}
          appSearchQuery={appSearchQuery}
          setAppSearchQuery={setAppSearchQuery}
          appInitiativeFilter={appInitiativeFilter}
          setAppInitiativeFilter={setAppInitiativeFilter}
          appStatusFilter={appStatusFilter}
          setAppStatusFilter={setAppStatusFilter}
          onQrAttendanceScan={handleQrInitiativeAttendanceScan}
          onReviewApplication={(app, st) => void handleReviewApplication(app, st)}
          onToggleAttendance={(app) => void handleToggleAttendance(app)}
          onDeleteApplication={(app) => void handleDeleteApplication(app)}
        />
      )}
    </div>
  );
}
