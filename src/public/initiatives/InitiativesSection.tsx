/**
 * بوابة الطلبة العامة · المبادرات والدورات التدريبية
 * أبرز الصادرات: InitiativesSection
 */
import { BookOpen, IdCard, Settings2, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createInitiative,
  deleteInitiative,
  deleteInitiativeApplication,
  issueCertificateVerification,
  linkCertificateToInitiativeParticipant,
  markInitiativeSessionAttendance,
  reviewInitiativeApplication,
  submitAcademicInitiativeApplication,
  toggleInitiativeAttendance,
  updateInitiative,
  updateInitiativeSessions,
  updateInitiativeStatus,
} from '../../core/services/itsuService';
import type {
  ActivitySession,
  Committee,
  CouncilTask,
  Initiative,
  InitiativeApplication,
  InitiativeApplicationStatus,
  InitiativeCategory,
  InitiativeFieldType,
  InitiativeFormField,
  InitiativePass,
  InitiativeStatus,
  MediaStudioPrefill,
  MediaStudioTab,
  MemberDirectoryEntry,
  NewsDraftPrefill,
  NotificationItem,
  RoleAssignment,
  TaskForce,
  TaskPrefill,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import {
  buildSessionListWithLegacyFallback,
  canManageSpecificActivity,
  isSessionAttended,
} from '../../utils/activities/activityGovernance';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { findMatchingInitiativeApplication } from '../../utils/activities/qrAttendance';
import {
  canManageInitiatives,
  getEffectiveScopedCommitteeId,
  hasMinRole,
  normalizeStudentId,
  validateInitiativeApplicationInput,
  validateInitiativeInput,
} from '../../utils/rbac/rbac';
import { ActivityComparisonGuide } from '../events/ActivityComparisonGuide';
import { LinkedActivityTasksPanel } from '../../workspace/tasks/LinkedActivityTasksPanel';
import { TeamTaskDistributionModal } from '../../workspace/tasks/TeamTaskDistributionModal';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { ContextHelpButton } from '../../core/ui/ContextHelpButton';
import { ContextualWorkflowBar } from '../../core/ui/ContextualWorkflowBar';
import { type ActivityTeamCandidate } from '../events/EventEditorModal';
import { InitiativesFlowIllustration } from '../../core/ui/ExplanatoryVisuals';
import { InitiativeCatalogTab } from './InitiativeCatalogTab';
import { InitiativeCertificateModal } from './InitiativeCertificateModal';
import {
  isPassActive,
  type UnifiedPassRecord,
} from './initiativeHelpers';
import { InitiativeManageTab } from './InitiativeManageTab';
import { InitiativeMyPassesTab } from './InitiativeMyPassesTab';
import { type QrScanOutcome } from '../../core/ui/QrAttendanceScanner';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';
import type { AssignableTaskMember } from '../../workspace/tasks/TaskEditorModal';

interface InitiativesSectionProps {
  initiatives: Initiative[];
  userApplications: InitiativeApplication[];
  allApplications: InitiativeApplication[];
  notifications: NotificationItem[];
  committees: Committee[];
  taskForces: TaskForce[];
  memberDirectory: MemberDirectoryEntry[];
  allUsers: UserProfile[];
  allRoles: RoleAssignment[];
  departments: string[];
  userUid: string | null;
  userEmail: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  activeTermLabel?: string;
  userProfile: UserProfile | null;
  isApprovedMember: boolean;
  reviewGrantedInitiativeIds?: string[];
  qrGrantedInitiativeIds?: string[];
  academicSessionStudentId: string | null;
  academicSessionPasses: InitiativePass[];
  onAcademicIdSignIn: (studentId: string) => Promise<InitiativePass[]>;
  onAcademicIdSignOut: () => void;
  onRefreshAcademicPasses: (studentIdOverride?: string | null) => Promise<InitiativePass[]>;
  hasMoreInitiatives?: boolean;
  hasMoreApplications?: boolean;
  onLoadMoreInitiatives?: () => void;
  onLoadMoreApplications?: () => void;
  focusedInitiativeId?: string;
  tasks?: CouncilTask[];
  onOpenTask?: (taskId: string) => void;
  onOpenActivityTask?: (prefill: TaskPrefill) => void;
  onOpenNewsDraft?: (prefill: NewsDraftPrefill) => void;
  onSelectMediaStudioTab?: (tab: MediaStudioTab, prefill?: MediaStudioPrefill) => void;
  onRequireAuth: () => void;
}

type InitiativeTab = 'catalog' | 'my_passes' | 'manage';

export function InitiativesSection({
  initiatives,
  userApplications,
  allApplications,
  notifications,
  committees,
  taskForces,
  memberDirectory,
  allUsers,
  allRoles,
  userUid,
  userEmail,
  userName,
  userRole,
  userCommitteeId,
  activeTermLabel,
  userProfile,
  isApprovedMember,
  reviewGrantedInitiativeIds = [],
  qrGrantedInitiativeIds = [],
  academicSessionStudentId,
  academicSessionPasses,
  onAcademicIdSignIn,
  onAcademicIdSignOut,
  onRefreshAcademicPasses,
  hasMoreInitiatives = false,
  hasMoreApplications = false,
  onLoadMoreInitiatives,
  onLoadMoreApplications,
  focusedInitiativeId,
  tasks = [],
  onOpenTask,
  onOpenActivityTask,
  onOpenNewsDraft,
  onSelectMediaStudioTab,
  onRequireAuth,
}: InitiativesSectionProps) {
  const confirm = useConfirm();
  const canCreateOrDelete = isApprovedMember && canManageInitiatives(userRole);
  const canDeleteInitiative = isApprovedMember && hasMinRole(userRole, 'executive');
  const userRoleAssignment = userUid
    ? allRoles.find((r) => r.uid === userUid)
    : undefined;
  const canIssueOfficialCert =
    isApprovedMember &&
    (userRole === 'super_admin' ||
      Boolean(userRoleAssignment?.grantedPermissions?.includes('templates')));
  const scopedCommitteeId = getEffectiveScopedCommitteeId(userRole, userCommitteeId);

  const manageableInitiatives = useMemo(
    () =>
      initiatives.filter(
        (ini) =>
          canManageSpecificActivity({
            uid: userUid ?? undefined,
            role: userRole,
            userCommitteeId: scopedCommitteeId ?? userCommitteeId,
            activity: ini,
            taskForces,
          }) ||
          reviewGrantedInitiativeIds.includes(ini.id) ||
          qrGrantedInitiativeIds.includes(ini.id)
      ),
    [
      initiatives,
      userUid,
      userRole,
      scopedCommitteeId,
      userCommitteeId,
      taskForces,
      reviewGrantedInitiativeIds,
      qrGrantedInitiativeIds,
    ]
  );

  const qrOnlyInitiativeIds = useMemo(
    () =>
      manageableInitiatives
        .filter(
          (ini) =>
            !canManageSpecificActivity({
              uid: userUid ?? undefined,
              role: userRole,
              userCommitteeId: scopedCommitteeId ?? userCommitteeId,
              activity: ini,
              taskForces,
            }) &&
            !reviewGrantedInitiativeIds.includes(ini.id) &&
            qrGrantedInitiativeIds.includes(ini.id)
        )
        .map((ini) => ini.id),
    [
      manageableInitiatives,
      userUid,
      userRole,
      scopedCommitteeId,
      userCommitteeId,
      taskForces,
      reviewGrantedInitiativeIds,
      qrGrantedInitiativeIds,
    ]
  );

  const canManage = isApprovedMember && (canCreateOrDelete || manageableInitiatives.length > 0);

  const teamCandidates = useMemo<ActivityTeamCandidate[]>(() => {
    const map = new Map<string, string>();
    for (const u of allUsers) {
      if (u.membershipStatus === 'active') {
        map.set(u.uid, `${u.fullName} (${u.department})`);
      }
    }
    for (const d of memberDirectory) {
      if (d.membershipStatus === 'active' && !map.has(d.uid)) {
        map.set(d.uid, `${d.fullName} (${d.department})`);
      }
    }
    for (const r of allRoles) {
      if (r.displayName && !map.has(r.uid)) {
        map.set(r.uid, r.displayName);
      }
    }
    return Array.from(map.entries())
      .map(([uid, label]) => ({ uid, label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'ar'));
  }, [allUsers, memberDirectory, allRoles]);

  const assignableTeamMembers = useMemo<AssignableTaskMember[]>(() => {
    const map = new Map<string, AssignableTaskMember>();
    for (const u of allUsers) {
      if (u.membershipStatus === 'active') {
        map.set(u.uid, {
          uid: u.uid,
          name: u.fullName,
          label: `${u.fullName} (${u.department})`,
        });
      }
    }
    for (const d of memberDirectory) {
      if (d.membershipStatus === 'active' && !map.has(d.uid)) {
        map.set(d.uid, {
          uid: d.uid,
          name: d.fullName,
          label: `${d.fullName} (${d.department})`,
        });
      }
    }
    for (const r of allRoles) {
      if (r.displayName && !map.has(r.uid)) {
        map.set(r.uid, {
          uid: r.uid,
          name: r.displayName,
          label: r.displayName,
          committeeId: r.committeeId,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, 'ar'));
  }, [allUsers, memberDirectory, allRoles]);

  const [distributeTargetInitiative, setDistributeTargetInitiative] = useState<Initiative | null>(null);
  const [certPreviewState, setCertPreviewState] = useState<{
    record: UnifiedPassRecord;
    initiative: Initiative | null;
  } | null>(null);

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
  const [newSessions, setNewSessions] = useState<ActivitySession[]>([]);
  const [newDirectorUid, setNewDirectorUid] = useState('');
  const [newOrganizerUids, setNewOrganizerUids] = useState<string[]>([]);
  const [newTaskForceId, setNewTaskForceId] = useState('');

  const [draftFieldLabel, setDraftFieldLabel] = useState('');
  const [draftFieldType, setDraftFieldType] = useState<InitiativeFieldType>('text');
  const [draftFieldRequired, setDraftFieldRequired] = useState(true);
  const [draftFieldOptions, setDraftFieldOptions] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminSuccess, setAdminSuccess] = useState<string | null>(null);

  const [appStatusFilter, setAppStatusFilter] = useState<'all' | InitiativeApplicationStatus>('all');
  const [appInitiativeFilter, setAppInitiativeFilter] = useState<string>('all');
  const [appSearchQuery, setAppSearchQuery] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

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
      focusedInitiativeId &&
      initiatives.some((i) => i.id === focusedInitiativeId)
    ) {
      setActiveTab('catalog');
      setSelectedInitiativeId(focusedInitiativeId);
      setResponses({});
      return;
    }
    if (
      filteredInitiatives.length > 0 &&
      !filteredInitiatives.some((i) => i.id === selectedInitiativeId)
    ) {
      setSelectedInitiativeId(filteredInitiatives[0].id);
      setResponses({});
    }
  }, [focusedInitiativeId, initiatives, filteredInitiatives, selectedInitiativeId]);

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
        waitlistPosition: pass.waitlistPosition,
        promotedAt: pass.promotedAt,
        attended: pass.attended,
        attendanceBySession: pass.attendanceBySession,
        certificateCode: pass.certificateCode,
        certificateIssuedAt: pass.certificateIssuedAt,
        createdAt: pass.createdAt,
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
        waitlistPosition: app.waitlistPosition,
        promotedAt: app.promotedAt,
        attended: app.attended,
        attendanceBySession: app.attendanceBySession,
        certificateCode: app.certificateCode,
        certificateIssuedAt: app.certificateIssuedAt,
        createdAt: app.createdAt,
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
      if (!manageableInitiativeIds.has(app.initiativeId)) {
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
  }, [allApplications, appStatusFilter, appInitiativeFilter, appSearchQuery, manageableInitiativeIds]);

  const activeFilterInitiative =
    appInitiativeFilter !== 'all'
      ? manageableInitiatives.find((i) => i.id === appInitiativeFilter) ?? null
      : manageableInitiatives.length === 1
        ? manageableInitiatives[0]
        : null;

  const activeFilterSessions = useMemo(
    () => buildSessionListWithLegacyFallback(activeFilterInitiative?.sessions),
    [activeFilterInitiative]
  );

  useEffect(() => {
    if (activeFilterSessions.length === 0) {
      setSelectedSessionId(null);
      return;
    }
    if (!selectedSessionId || !activeFilterSessions.some((s) => s.id === selectedSessionId)) {
      setSelectedSessionId(activeFilterSessions[0].id);
    }
  }, [activeFilterSessions, selectedSessionId]);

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

    const isFullAtSubmit =
      selectedInitiative.capacity > 0 &&
      getLiveAcceptedCount(selectedInitiative) >= selectedInitiative.capacity;

    const confirmed = await confirm({
      title: isFullAtSubmit ? 'تأكيد الانضمام لقائمة الانتظار' : 'تأكيد إرسال طلب المشاركة',
      message: isFullAtSubmit
        ? `اكتملت المقاعد المتاحة في «${selectedInitiative.title}». هل تريد تسجيل رقم القيد ${normalizeStudentId(studentId)} في قائمة الانتظار ليظهر لك ترتيبك مباشرة؟`
        : `هل تريد إرسال استمارة التسجيل للمشاركة في «${selectedInitiative.title}» برقم القيد ${normalizeStudentId(studentId)}؟`,
      confirmLabel: isFullAtSubmit ? 'انضمام للانتظار' : 'إرسال الطلب',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const createdPass = await submitAcademicInitiativeApplication({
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
        createdPass.status === 'waitlisted'
          ? `تم تسجيلك في قائمة الانتظار${
              createdPass.waitlistPosition ? ` بترتيب #${createdPass.waitlistPosition}` : ''
            }! تابع ترقيتك وبطاقتك برقم القيد (${normalizeStudentId(studentId)}).`
          : `تم إرسال استمارة التسجيل بنجاح! يمكنك متابعة حالة الطلب وإصدار بطاقة المشارك في أي وقت باستخدام رقم القيد (${normalizeStudentId(studentId)}) فقط.`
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
    setNewSessions(buildSessionListWithLegacyFallback(ini.sessions));
    setNewDirectorUid(ini.directorUid ?? '');
    setNewOrganizerUids(ini.organizerUids ?? []);
    setNewTaskForceId(ini.taskForceId ?? '');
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
    setNewSessions([]);
    setNewDirectorUid('');
    setNewOrganizerUids([]);
    setNewTaskForceId('');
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
    const selectedDirector = teamCandidates.find((c) => c.uid === newDirectorUid);
    const cleanDirectorName = selectedDirector ? selectedDirector.label.split(' (')[0] : '';
    const selectedOrgNames = newOrganizerUids
      .map((uid) => teamCandidates.find((c) => c.uid === uid)?.label.split(' (')[0] ?? '')
      .filter(Boolean);
    const selectedTf = taskForces.find((tf) => tf.id === newTaskForceId);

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
          sessions: newSessions,
          directorUid: newDirectorUid,
          directorName: cleanDirectorName,
          organizerUids: newOrganizerUids,
          organizerNames: selectedOrgNames,
          taskForceId: newTaskForceId,
          taskForceName: selectedTf?.title ?? '',
        });
        resetBuilderForm();
        setAdminSuccess('تم تحديث بيانات المبادرة واستمارتها وجلساتها بنجاح.');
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
          sessions: newSessions,
          directorUid: newDirectorUid || undefined,
          directorName: cleanDirectorName || undefined,
          organizerUids: newOrganizerUids,
          organizerNames: selectedOrgNames,
          taskForceId: newTaskForceId || undefined,
          taskForceName: selectedTf?.title || undefined,
          authorUid: userUid,
        });
        resetBuilderForm();
        setAdminSuccess('تم نشر المبادرة وتفعيل استمارة التسجيل وجدول الجلسات بنجاح.');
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
      registration_closed: 'إغلاق التسجيل مؤقتاً',
      ended: 'إنهاء وحفظ المبادرة نهائياً',
    };
    const confirmed = await confirm({
      title: `تأكيد ${labelMap[nextStatus]}`,
      message:
        nextStatus === 'ended'
          ? `سيؤدي إنهاء مبادرة «${initiative.title}» إلى حفظها وإغلاق التسجيل وإيقاف بطاقات المشاركين وإشعاراتها نهائياً. هل تريد المتابعة؟`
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

    const isPromotingFromWaitlist = application.status === 'waitlisted' && status === 'active';
    const confirmed = await confirm({
      title: isPromotingFromWaitlist
        ? 'تأكيد ترقية المشارك من الانتظار'
        : status === 'active'
          ? 'تأكيد قبول المشارك'
          : 'تأكيد رفض طلب المشاركة',
      message: isPromotingFromWaitlist
        ? `هل تريد ترقية «${application.applicantName}» من قائمة الانتظار إلى مقعد مؤكد في «${application.initiativeTitle}» وإصدار بطاقته؟`
        : status === 'active'
          ? `هل تريد قبول «${application.applicantName}» في مبادرة «${application.initiativeTitle}» وإصدار بطاقة مشارك له؟`
          : `هل تريد رفض طلب «${application.applicantName}» في مبادرة «${application.initiativeTitle}»؟`,
      confirmLabel: isPromotingFromWaitlist
        ? 'ترقية لمقعد مؤكد'
        : status === 'active'
          ? 'قبول وإصدار البطاقة'
          : 'رفض الطلب',
      tone: status === 'rejected' ? 'danger' : 'primary',
    });
    if (!confirmed) return;
    try {
      await reviewInitiativeApplication({
        application,
        status,
        fallbackActiveCount: acceptedCountByInitiative.get(application.initiativeId) ?? 0,
        activeTermLabel,
      });
      setAdminSuccess(
        isPromotingFromWaitlist
          ? `تمت ترقية «${application.applicantName}» من قائمة الانتظار وإصدار بطاقته بنجاح.`
          : status === 'active'
            ? `تم قبول مشاركة «${application.applicantName}» وإصدار بطاقته بنجاح.`
            : `تم رفض طلب مشاركة «${application.applicantName}».`
      );
    } catch (err) {
      setAdminError(formatFirestoreUiError(err, 'تعذر تحديث حالة طلب المشاركة.'));
    }
  };

  const handleAddInlineSession = async (
    initiativeId: string,
    title: string,
    dateLabel?: string
  ) => {
    const ini = initiatives.find((i) => i.id === initiativeId);
    if (!ini) return;
    const current = buildSessionListWithLegacyFallback(ini.sessions);
    const nextSession: ActivitySession = {
      id: `sess_${Date.now()}`,
      title,
      ...(dateLabel ? { dateLabel } : {}),
      createdAt: new Date().toISOString(),
    };
    await updateInitiativeSessions(initiativeId, [...current, nextSession]);
    setSelectedSessionId(nextSession.id);
    setAdminSuccess(`تمت إضافة الجلسة «${title}» لمبادرة «${ini.title}».`);
  };

  const handleToggleAttendance = async (
    application: InitiativeApplication,
    sessionId?: string
  ) => {
    setAdminError(null);
    const nextAttended = !isSessionAttended(application, sessionId);
    try {
      if (sessionId && userUid) {
        await markInitiativeSessionAttendance({
          applicationId: application.id,
          sessionId,
          attended: nextAttended,
          markedByUid: userUid,
          currentAttendanceBySession: application.attendanceBySession,
        });
      } else {
        await toggleInitiativeAttendance(application.id, nextAttended);
      }
      setAdminSuccess(
        nextAttended
          ? `تم تحضير المشارك «${application.applicantName}» بنجاح.`
          : `تم إلغاء تأكيد حضور «${application.applicantName}».`
      );
    } catch (err) {
      setAdminError(formatFirestoreUiError(err, 'تعذر تحديث حالة حضور المشارك.'));
    }
  };

  const handleQrInitiativeAttendanceScan = async (rawPayload: string): Promise<QrScanOutcome> => {
    setAdminError(null);
    const scopedApps = allApplications.filter((app) =>
      manageableInitiativeIds.has(app.initiativeId)
    );

    const activeScanSessionId =
      activeFilterSessions.length > 0
        ? selectedSessionId ?? activeFilterSessions[0].id
        : undefined;

    const match = findMatchingInitiativeApplication({
      rawPayload,
      applications: scopedApps,
      selectedInitiativeId: appInitiativeFilter !== 'all' ? appInitiativeFilter : undefined,
      sessionId: activeScanSessionId,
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
        duplicate: true,
        message: `«${match.application.applicantName}» محضّر مسبقاً في هذه الجلسة لـ «${match.application.initiativeTitle}».`,
      };
    }

    const matchedIni = initiatives.find((i) => i.id === match.application.initiativeId);
    const matchedSessions = buildSessionListWithLegacyFallback(matchedIni?.sessions);
    const sessionForWrite = activeScanSessionId ?? matchedSessions[0]?.id;

    try {
      if (sessionForWrite && userUid) {
        await markInitiativeSessionAttendance({
          applicationId: match.application.id,
          sessionId: sessionForWrite,
          attended: true,
          markedByUid: userUid,
          currentAttendanceBySession: match.application.attendanceBySession,
        });
      } else {
        await toggleInitiativeAttendance(match.application.id, true);
      }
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

  const handleIssueOrLinkCertificate = async (
    application: InitiativeApplication,
    manualCode?: string
  ) => {
    setAdminError(null);
    const ini = initiatives.find((i) => i.id === application.initiativeId);
    const trimmedManual = manualCode?.trim().toUpperCase();
    try {
      if (trimmedManual) {
        await linkCertificateToInitiativeParticipant({
          applicationId: application.id,
          certificateCode: trimmedManual,
        });
        setAdminSuccess(`تم ربط الشهادة (${trimmedManual}) بملف «${application.applicantName}».`);
        return;
      }

      if (!canIssueOfficialCert || !userUid) {
        setAdminError('أدخل رمز شهادة رسمي يبدأ بـ ITSU-CERT- صادر من استوديو الإعلام والقوالب.');
        return;
      }

      const issued = await issueCertificateVerification({
        recipientName: application.applicantName,
        eventTitle: application.initiativeTitle,
        roleSummary: `مشارك أتم متطلبات حضور ${ini?.category ?? 'المبادرة'}`,
        committeeName: ini?.committeeName ?? 'اتحاد الطلبة',
        issuedDateLabel: new Date().toISOString().slice(0, 10),
        activeTermLabel,
        issuedByUid: userUid,
        issuedByName: userName || 'إدارة الاتحاد',
      });

      await linkCertificateToInitiativeParticipant({
        applicationId: application.id,
        certificateCode: issued.certCode,
        certificateIssuedAt: issued.createdAt,
      });
      setAdminSuccess(
        `تم إصدار وتوثيق الشهادة (${issued.certCode}) وربطها مباشرة ببطاقة «${application.applicantName}».`
      );
    } catch (err) {
      setAdminError(formatFirestoreUiError(err, 'تعذر إصدار أو ربط الشهادة.'));
    }
  };

  return (
    <div className="space-y-8">
      <SectionVisualBanner
        section="initiatives"
        icon={BookOpen}
        rightSlot={
          <div className="flex items-center gap-2 shrink-0">
            <ContextHelpButton
              title="المبادرات والدورات التدريبية"
              summary="تتيح هذه الواجهة للطلبة التسجيل المباشر برقم القيد دون إنشاء حساب، وتمنح كل مقبول بطاقة مشارك مخصصة."
              steps={[
                'اختر المبادرة أو الدورة المناسبة من البطاقات واضغط «التسجيل الآن».',
                'أدخل بياناتك ورقم قيدك لتُرسل استمارتك فوراً للمراجعة.',
                'تابع قبولك وبطاقة المشاركة وإشعاراتها من تبويب «بطاقاتي برقم القيد».',
              ]}
            />
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/15 border border-white/25 text-xs text-white shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-[#6EE7B7]" aria-hidden="true" />
              <span>مبادراتك النشطة:</span>
              <strong className="font-mono-tabular text-white">
                {activePassRecords.length}
              </strong>
            </div>
          </div>
        }
      />

      {isApprovedMember && (onOpenActivityTask || onSelectMediaStudioTab || onOpenNewsDraft) && (
        <ContextualWorkflowBar
          stageLabel="دورة حياة المبادرة"
          summary="تابع المبادرة بسلاسة من قبول المشاركين إلى إسناد المهام وإصدار الشهادات وتوثيقها في الأخبار."
          steps={[
            ...(onOpenActivityTask
              ? [
                  {
                    id: 'ini-task',
                    label: 'إسناد مهمة للمبادرة',
                    onClick: () =>
                      onOpenActivityTask({
                        title: 'متابعة تجهيز مبادرة طلابية',
                        committeeId: userCommitteeId,
                      }),
                  },
                ]
              : []),
            ...(onSelectMediaStudioTab
              ? [
                  {
                    id: 'ini-cert',
                    label: 'إصدار شهادات المشاركين',
                    onClick: () => onSelectMediaStudioTab('certificates'),
                  },
                ]
              : []),
            ...(onOpenNewsDraft
              ? [
                  {
                    id: 'ini-news',
                    label: 'صياغة إعلان إعلامي',
                    onClick: () =>
                      onOpenNewsDraft({
                        title: 'فتح باب التسجيل في مبادرة تدريبية',
                        summary: 'تفاصيل التسجيل برقم القيد للطلبة الراغبين في المشاركة.',
                        body: 'أطلق اتحاد الطلبة مبادرة جديدة ومتاحة للتسجيل المباشر عبر البوابة.',
                        category: 'إعلان أكاديمي',
                      }),
                    primary: true,
                  },
                ]
              : []),
          ]}
        />
      )}

      <ActivityComparisonGuide currentKind="initiative" />

      <InitiativesFlowIllustration />

      <div className="itsu-panel-tinted border rounded-xl px-4 flex items-center gap-6 overflow-x-auto itsu-hide-scrollbar snap-x snap-mandatory">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`min-h-[44px] inline-flex items-center gap-2 py-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors snap-start ${
            activeTab === 'catalog'
              ? 'border-[#0284C7] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9]'
              : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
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
              ? 'border-[#0284C7] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9]'
              : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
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
                ? 'border-[#0284C7] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Settings2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>إدارة المبادرات ({filteredApplications.length})</span>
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
          allApplications={allApplications}
          getLiveAcceptedCount={getLiveAcceptedCount}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          catalogSearchQuery={catalogSearchQuery}
          setCatalogSearchQuery={setCatalogSearchQuery}
          onSelectInitiative={handleSelectInitiative}
          onGoToMyPasses={() => setActiveTab('my_passes')}
          onOpenCertificate={(record, initiative) => setCertPreviewState({ record, initiative })}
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
          allApplications={allApplications}
          notifications={notifications}
          onAcademicLookupSubmit={handleAcademicLookupSubmit}
          onRefreshAcademicPasses={() => void onRefreshAcademicPasses()}
          onAcademicIdSignOut={onAcademicIdSignOut}
          onGoToCatalog={() => setActiveTab('catalog')}
          onOpenCertificate={(record, initiative) => setCertPreviewState({ record, initiative })}
        />
      )}

      {activeTab === 'manage' && canManage && (
        <div className="space-y-5">
          {manageableInitiatives.length > 0 && (
            <div className="rounded-xl border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0D1E35] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                ربط المبادرات بالمهام والشهادات والتقارير
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {manageableInitiatives.map((ini) => {
                  const acceptedParticipants = allApplications
                    .filter((app) => app.initiativeId === ini.id && app.status === 'active')
                    .map((app) => app.applicantName.trim())
                    .filter(Boolean);
                  return (
                    <div
                      key={`link-${ini.id}`}
                      className="rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#0B192C] p-3"
                    >
                      <div className="text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0]">
                        {ini.title}
                      </div>
                      <LinkedActivityTasksPanel
                        kind="initiative"
                        activityId={ini.id}
                        activityTitle={ini.title}
                        activitySummary={ini.description}
                        activityDateLabel={ini.dateLabel}
                        committeeId={ini.committeeId}
                        committeeName={ini.committeeName}
                        participantLines={acceptedParticipants}
                        tasks={tasks}
                        canManage
                        onOpenTask={onOpenTask}
                        onOpenActivityTask={onOpenActivityTask}
                        onOpenNewsDraft={onOpenNewsDraft}
                        onSelectMediaStudioTab={onSelectMediaStudioTab}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <InitiativeManageTab
            adminError={adminError}
            adminSuccess={adminSuccess}
            canCreateOrDelete={canCreateOrDelete}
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
            taskForces={taskForces}
            teamCandidates={teamCandidates}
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
            newSessions={newSessions}
            setNewSessions={setNewSessions}
            newDirectorUid={newDirectorUid}
            setNewDirectorUid={setNewDirectorUid}
            newOrganizerUids={newOrganizerUids}
            setNewOrganizerUids={setNewOrganizerUids}
            newTaskForceId={newTaskForceId}
            setNewTaskForceId={setNewTaskForceId}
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
            allApplications={allApplications}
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
            selectedSessionId={selectedSessionId}
            onSelectSessionId={setSelectedSessionId}
            onAddInlineSession={handleAddInlineSession}
            onQrAttendanceScan={handleQrInitiativeAttendanceScan}
            onReviewApplication={(app, st) => void handleReviewApplication(app, st)}
            onToggleAttendance={(app, sessId) => void handleToggleAttendance(app, sessId)}
            onDeleteApplication={(app) => void handleDeleteApplication(app)}
            canIssueOfficialCert={canIssueOfficialCert}
            onIssueOrLinkCertificate={handleIssueOrLinkCertificate}
            qrOnlyInitiativeIds={qrOnlyInitiativeIds}
            onDistributeTasks={(ini) => setDistributeTargetInitiative(ini)}
          />
        </div>
      )}

      {((activeTab === 'catalog' && hasMoreInitiatives && onLoadMoreInitiatives) ||
        (activeTab === 'manage' && (hasMoreApplications || hasMoreInitiatives))) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {hasMoreInitiatives && onLoadMoreInitiatives && (
            <button
              type="button"
              onClick={onLoadMoreInitiatives}
              className="min-h-[42px] px-5 py-2 rounded-lg itsu-btn-surface-tint text-xs font-bold border"
            >
              عرض المزيد من المبادرات
            </button>
          )}
          {activeTab === 'manage' && hasMoreApplications && onLoadMoreApplications && (
            <button
              type="button"
              onClick={onLoadMoreApplications}
              className="min-h-[42px] px-5 py-2 rounded-lg itsu-btn-soft-theme text-xs font-bold"
            >
              تحميل المزيد من طلبات المشاركين
            </button>
          )}
        </div>
      )}

      {distributeTargetInitiative && userUid && (
        <TeamTaskDistributionModal
          open={Boolean(distributeTargetInitiative)}
          activityType="initiative"
          activityId={distributeTargetInitiative.id}
          activityTitle={distributeTargetInitiative.title}
          committeeId={distributeTargetInitiative.committeeId}
          committeeName={distributeTargetInitiative.committeeName}
          termLabel={distributeTargetInitiative.termLabel ?? activeTermLabel}
          creatorUid={userUid}
          creatorName={userName || 'قيادة اللجنة'}
          assignableMembers={assignableTeamMembers}
          onClose={() => setDistributeTargetInitiative(null)}
        />
      )}

      {certPreviewState && (
        <InitiativeCertificateModal
          open={Boolean(certPreviewState)}
          record={certPreviewState.record}
          initiative={certPreviewState.initiative}
          onClose={() => setCertPreviewState(null)}
        />
      )}
    </div>
  );
}
