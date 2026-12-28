/**
 * بوابة الطلبة العامة · العضوية والبطاقة الرقمية
 * أبرز الصادرات: MembershipCardSection
 */
import { IdCard, Mail } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  registerMemberWithCredentials,
  resubmitRejectedMembership,
  submitLostCardRequest,
  submitProfileChangeRequest,
  uploadMemberPersonalPhoto,
  upsertStudentMembership,
} from '../../core/services/itsuService';
import type {
  AcademicEvent,
  BrandIdentityConfig,
  Committee,
  CouncilTask,
  DepartmentName,
  EmailNotificationRecord,
  Initiative,
  LostCardRequest,
  ProfileChangeRequest,
  ReplacementPhotoChoice,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { assessPortraitAspect, type PhotoAspectAssessment } from '../../utils/committees/committeeIdentity';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { uploadImageToStorageOrDataUrl } from '../../core/services/storageService';
import { extractAcademicYearFromTerm, generateMembershipCardNumber } from '../../utils/management/metrics';
import {
  isBootstrappedAdminEmail,
  validateLostCardRequestInput,
  validateMembershipInput,
  validateMembershipRegistrationWithCredentials,
  validatePersonalPhotoDataUrl,
  validateProfileChangeRequestInput,
} from '../../utils/rbac/rbac';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { MembershipJourneyIllustration } from '../../core/ui/ExplanatoryVisuals';
import {
  ApprovedMemberWorkspace,
  type ApprovedMemberTab,
} from './ApprovedMemberWorkspace';
import { MembershipCardPreviewColumn } from './MembershipCardPreviewColumn';
import { MembershipRegistrationForm } from './MembershipRegistrationForm';
import { PendingRejectedMembershipPanel } from './PendingRejectedMembershipPanel';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';

interface MembershipCardSectionProps {
  userUid: string | null;
  userEmail: string | null;
  userName: string | null;
  userRole: UserRole;
  userProfile: UserProfile | null;
  emailVerified?: boolean;
  isPasswordProvider?: boolean;
  hideEmailVerificationBanner?: boolean;
  onResendVerificationEmail?: () => Promise<void>;
  onRefreshVerification?: () => Promise<boolean>;
  committees?: Committee[];
  departments: string[];
  membershipRegistrationOpen: boolean;
  membershipClosedReason?: string;
  profileChangeRequests: ProfileChangeRequest[];
  lostCardRequests: LostCardRequest[];
  emailNotifications?: EmailNotificationRecord[];
  preselectedCommitteeName?: string | null;
  activeTermLabel?: string;
  brandIdentity?: BrandIdentityConfig;
  tasks?: CouncilTask[];
  events?: AcademicEvent[];
  initiatives?: Initiative[];
  onVerifyCard?: (cardNumber: string) => void;
  onClearPreselectedCommittee?: () => void;
  onRequireAuth: () => void;
}

export function MembershipCardSection({
  userUid,
  userEmail,
  userName,
  userRole,
  userProfile,
  emailVerified = true,
  isPasswordProvider = false,
  hideEmailVerificationBanner = false,
  onResendVerificationEmail,
  onRefreshVerification,
  committees = [],
  departments,
  membershipRegistrationOpen,
  membershipClosedReason,
  profileChangeRequests,
  lostCardRequests,
  emailNotifications = [],
  preselectedCommitteeName = null,
  activeTermLabel,
  brandIdentity,
  tasks = [],
  events = [],
  initiatives = [],
  onVerifyCard,
  onClearPreselectedCommittee,
  onRequireAuth,
}: MembershipCardSectionProps) {
  const confirm = useConfirm();

  const [formStep, setFormStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState(userName ?? '');
  const [email, setEmail] = useState(userEmail ?? '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState<DepartmentName>(
    departments[0] ?? 'الاتجاه العام'
  );
  const [semester, setSemester] = useState('');
  const [phone, setPhone] = useState('');
  const [committeeInterest, setCommitteeInterest] = useState(preselectedCommitteeName ?? '');
  const [showGuideAccordion, setShowGuideAccordion] = useState(false);

  const [resubmitMode, setResubmitMode] = useState(false);
  const [resubmitFullName, setResubmitFullName] = useState('');
  const [resubmitStudentId, setResubmitStudentId] = useState('');
  const [resubmitDepartment, setResubmitDepartment] = useState<DepartmentName>(
    departments[0] ?? 'الاتجاه العام'
  );
  const [resubmitSemester, setResubmitSemester] = useState('');
  const [resubmitPhone, setResubmitPhone] = useState('');
  const [resubmitCommitteeInterest, setResubmitCommitteeInterest] = useState('');
  const [resubmitError, setResubmitError] = useState<string | null>(null);
  const [resubmitSuccess, setResubmitSuccess] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyCooldown, setVerifyCooldown] = useState(0);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  useEffect(() => {
    if (verifyCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setVerifyCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [verifyCooldown]);

  const activeCommittees = committees.filter((c) => c.isActive !== false);
  const [memberTab, setMemberTab] = useState<ApprovedMemberTab>('profile');

  const [photoPreview, setPhotoPreview] = useState('');
  const [photoAspectNote, setPhotoAspectNote] = useState<PhotoAspectAssessment | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoSuccess, setPhotoSuccess] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [pcrFullName, setPcrFullName] = useState(userProfile?.fullName ?? '');
  const [pcrStudentId, setPcrStudentId] = useState(userProfile?.studentId ?? '');
  const [pcrDepartment, setPcrDepartment] = useState<DepartmentName>(
    userProfile?.department ?? departments[0] ?? 'الاتجاه العام'
  );
  const [pcrSemester, setPcrSemester] = useState(userProfile?.semester ?? '');
  const [pcrPhone, setPcrPhone] = useState(userProfile?.phone ?? '');
  const [pcrReason, setPcrReason] = useState('');
  const [pcrError, setPcrError] = useState<string | null>(null);
  const [pcrSuccess, setPcrSuccess] = useState<string | null>(null);

  const [lostReason, setLostReason] = useState('');
  const [photoChoice, setPhotoChoice] = useState<ReplacementPhotoChoice>(
    userProfile?.photoDataUrl ? 'keep_existing' : 'new_photo'
  );
  const [lostNewPhoto, setLostNewPhoto] = useState('');
  const [lostPhotoAspectNote, setLostPhotoAspectNote] = useState<PhotoAspectAssessment | null>(null);
  const [lostError, setLostError] = useState<string | null>(null);
  const [lostSuccess, setLostSuccess] = useState<string | null>(null);

  const effectiveEmail = userEmail ?? email;
  const isApprovedMember =
    Boolean(userUid) &&
    emailVerified &&
    (userRole === 'super_admin' || userProfile?.membershipStatus === 'active');

  const showEmailVerificationBanner =
    !hideEmailVerificationBanner &&
    Boolean(userUid) &&
    isPasswordProvider &&
    !emailVerified &&
    Boolean(onResendVerificationEmail);

  const handleResendVerification = async () => {
    if (!onResendVerificationEmail || verifyCooldown > 0) return;
    setVerifyBusy(true);
    setVerifyError(null);
    setVerifyFeedback(null);
    try {
      await onResendVerificationEmail();
      setVerifyCooldown(60);
      setVerifyFeedback(
        'تم إرسال رابط تأكيد البريد الإلكتروني. تفقد صندوق الوارد أو الرسائل غير المرغوب فيها ثم اضغط «تم التفعيل، تحقق الآن».'
      );
    } catch (err) {
      setVerifyError(formatFirestoreUiError(err, 'تعذر إرسال رابط تأكيد البريد الإلكتروني.'));
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleRefreshVerificationStatus = async () => {
    if (!onRefreshVerification) return;
    setVerifyBusy(true);
    setVerifyError(null);
    setVerifyFeedback(null);
    try {
      const verified = await onRefreshVerification();
      setVerifyFeedback(
        verified
          ? 'تم تأكيد بريدك الإلكتروني بنجاح.'
          : 'لم يُسجّل التفعيل بعد؛ تأكد من فتح الرابط المرسل إلى بريدك ثم حاول مجدداً.'
      );
    } catch (err) {
      setVerifyError(formatFirestoreUiError(err, 'تعذر تحديث حالة التحقق من البريد.'));
    } finally {
      setVerifyBusy(false);
    }
  };

  const isClosedForNewApplicants =
    !membershipRegistrationOpen &&
    !userProfile &&
    userRole !== 'super_admin' &&
    !isBootstrappedAdminEmail(userEmail);

  useEffect(() => {
    if (userName && !fullName) setFullName(userName);
    if (userEmail && !email) setEmail(userEmail);
  }, [userName, userEmail, fullName, email]);

  useEffect(() => {
    if (departments.length > 0 && !departments.includes(department)) {
      setDepartment(departments[0]);
    }
  }, [departments, department]);

  useEffect(() => {
    if (departments.length > 0 && !departments.includes(pcrDepartment)) {
      setPcrDepartment(departments[0]);
    }
  }, [departments, pcrDepartment]);

  useEffect(() => {
    if (preselectedCommitteeName) {
      setCommitteeInterest(preselectedCommitteeName);
      setFormStep(1);
    }
  }, [preselectedCommitteeName]);

  const handleAdvanceToStepTwo = () => {
    setFormError(null);
    setFormSuccess(null);
    const stepOneErr = validateMembershipInput({
      fullName,
      studentId,
      department,
      semester,
      phone,
      allowedDepartments: departments,
    });
    if (stepOneErr) {
      setFormError(stepOneErr);
      return;
    }
    setFormStep(2);
  };

  const syncChangeRequestDefaults = (profile: UserProfile) => {
    setPcrFullName(profile.fullName);
    setPcrStudentId(profile.studentId);
    setPcrDepartment(
      departments.includes(profile.department)
        ? profile.department
        : departments[0] ?? profile.department
    );
    setPcrSemester(profile.semester);
    setPcrPhone(profile.phone ?? '');
    setPcrReason('');
    setPcrError(null);
    setPcrSuccess(null);
  };

  const handleApplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (isClosedForNewApplicants) {
      setFormError('تم إغلاق باب التقديم لعضوية الاتحاد مؤقتاً بقرار من رئيس الاتحاد.');
      return;
    }

    const requiresCredentials = !userUid;
    const validationError = validateMembershipRegistrationWithCredentials({
      fullName,
      email: effectiveEmail,
      username,
      password,
      confirmPassword,
      requiresCredentials,
      studentId,
      department,
      semester,
      phone,
      allowedDepartments: departments,
    });
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const confirmed = await confirm({
      title: 'تأكيد إرسال طلب العضوية',
      message: `هل تؤكد صحة بياناتك الأكاديمية وإرسال طلب العضوية باسم «${fullName.trim()}» للمراجعة والاعتماد؟`,
      confirmLabel: 'تأكيد الإرسال',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      if (requiresCredentials) {
        await registerMemberWithCredentials({
          fullName,
          email: effectiveEmail,
          username,
          password,
          studentId,
          phone,
          department,
          semester,
          committeeInterest,
          activeTermLabel,
        });
        setFormSuccess(
          'تم إنشاء حسابك وإرسال استمارة العضوية للمراجعة. بعد اعتماد طلبك ستتمكن من رفع صورتك الشخصية والحصول على بطاقتك الرقمية.'
        );
      } else if (userUid && userEmail) {
        const isAdmin = isBootstrappedAdminEmail(userEmail);
        const cardNumber = isAdmin
          ? generateMembershipCardNumber(
              studentId.trim(),
              extractAcademicYearFromTerm(activeTermLabel)
            )
          : 'PENDING-0000';
        await upsertStudentMembership({
          uid: userUid,
          email: userEmail,
          username: username.trim() || undefined,
          fullName: fullName.trim(),
          studentId: studentId.trim(),
          phone: phone.trim(),
          department,
          semester: semester.trim(),
          committeeInterest,
          cardNumber,
          isNew: true,
          isAdminUser: isAdmin,
          activeTermLabel,
        });
        setFormSuccess(
          isAdmin
            ? 'تم تفعيل عضوية رئاسة الاتحاد بنجاح.'
            : 'تم إرسال طلب العضوية بنجاح. ستُفتح لك نافذة رفع الصورة الشخصية وإصدار البطاقة فور اعتماد الطلب.'
        );
      }
      onClearPreselectedCommittee?.();
    } catch (err) {
      setFormError(formatFirestoreUiError(err, 'تعذر إرسال طلب العضوية.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openResubmitForm = () => {
    if (!userProfile) return;
    setResubmitFullName(userProfile.fullName);
    setResubmitStudentId(userProfile.studentId);
    setResubmitDepartment(
      departments.includes(userProfile.department)
        ? userProfile.department
        : departments[0] ?? userProfile.department
    );
    setResubmitSemester(userProfile.semester);
    setResubmitPhone(userProfile.phone ?? '');
    setResubmitCommitteeInterest(userProfile.committeeInterest ?? '');
    setResubmitError(null);
    setResubmitSuccess(null);
    setResubmitMode(true);
  };

  const handleResubmitSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !userProfile) return;
    setResubmitError(null);
    setResubmitSuccess(null);

    const validationError = validateMembershipRegistrationWithCredentials({
      fullName: resubmitFullName,
      email: userProfile.email,
      username: userProfile.username ?? '',
      password: '',
      confirmPassword: '',
      requiresCredentials: false,
      studentId: resubmitStudentId,
      department: resubmitDepartment,
      semester: resubmitSemester,
      phone: resubmitPhone,
      allowedDepartments: departments,
    });
    if (validationError) {
      setResubmitError(validationError);
      return;
    }

    const confirmed = await confirm({
      title: 'تأكيد إعادة تقديم طلب العضوية',
      message: 'هل تؤكد تحديث بياناتك وإعادة إحالة طلب العضوية للجنة القبول للمراجعة من جديد؟',
      confirmLabel: 'إعادة التقديم للمراجعة',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await resubmitRejectedMembership({
        uid: userUid,
        fullName: resubmitFullName,
        studentId: resubmitStudentId,
        phone: resubmitPhone,
        department: resubmitDepartment,
        semester: resubmitSemester,
        committeeInterest: resubmitCommitteeInterest,
      });
      setResubmitMode(false);
      setResubmitSuccess('تم تحديث بياناتك وإعادة إرسال طلب العضوية للمراجعة بنجاح.');
    } catch (err) {
      setResubmitError(formatFirestoreUiError(err, 'تعذر إعادة تقديم الطلب.'));
    } finally {
      setSubmitting(false);
    }
  };

  const measurePhotoAspect = (dataUrl: string): Promise<PhotoAspectAssessment | null> =>
    new Promise((resolve) => {
      if (typeof Image === 'undefined') {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => resolve(assessPortraitAspect(img.naturalWidth, img.naturalHeight));
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });

  const handlePhotoFileSelect = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'initial' | 'lost_card'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (target === 'initial') {
      setPhotoError(null);
      setPhotoSuccess(null);
      setPhotoAspectNote(null);
    } else {
      setLostError(null);
      setLostPhotoAspectNote(null);
    }
    try {
      const uploaded = await uploadImageToStorageOrDataUrl(
        file,
        target === 'initial' ? 'member_photos' : 'lost_card_photos',
        {
          maxWidth: 480,
          maxLength: 220000,
        }
      );
      const aspect = await measurePhotoAspect(uploaded.compressedDataUrl);
      if (target === 'initial') {
        setPhotoPreview(uploaded.url);
        setPhotoAspectNote(aspect);
      } else {
        setLostNewPhoto(uploaded.url);
        setLostPhotoAspectNote(aspect);
      }
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر معالجة الصورة الشخصية.');
      if (target === 'initial') setPhotoError(msg);
      else setLostError(msg);
    }
  };

  const handleSaveInitialPhoto = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !userProfile) return;
    setPhotoError(null);
    setPhotoSuccess(null);

    const err = validatePersonalPhotoDataUrl(photoPreview);
    if (err) {
      setPhotoError(err);
      return;
    }

    const confirmed = await confirm({
      title: 'تأكيد اعتماد الصورة الشخصية',
      message: 'ستُحفظ هذه الصورة وتُقفل لإدراجها في بطاقتك الرسمية الكاملة. هل تريد المتابعة؟',
      confirmLabel: 'اعتماد وحفظ الصورة',
    });
    if (!confirmed) return;

    setUploadingPhoto(true);
    try {
      await uploadMemberPersonalPhoto(userUid, photoPreview);
      setPhotoPreview('');
      setPhotoSuccess('تم حفظ صورتك الشخصية بنجاح وإحالتها لمكتب طباعة البطاقات الرسمية.');
    } catch (uploadErr) {
      setPhotoError(formatFirestoreUiError(uploadErr, 'تعذر رفع الصورة الشخصية.'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleProfileChangeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !userProfile) return;
    setPcrError(null);
    setPcrSuccess(null);

    const err = validateProfileChangeRequestInput({
      current: userProfile,
      proposedFullName: pcrFullName,
      proposedStudentId: pcrStudentId,
      proposedDepartment: pcrDepartment,
      proposedSemester: pcrSemester,
      proposedPhone: pcrPhone,
      reason: pcrReason,
      allowedDepartments: departments,
    });
    if (err) {
      setPcrError(err);
      return;
    }

    const confirmed = await confirm({
      title: 'تأكيد إرسال طلب تعديل البيانات',
      message: 'سيتم رفع التعديلات المقترحة إلى المخوّل من رئيس الاتحاد للمراجعة والاعتماد. هل تريد الإرسال؟',
      confirmLabel: 'إرسال الطلب',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await submitProfileChangeRequest({
        applicantUid: userUid,
        applicantName: userProfile.fullName,
        currentCardNumber: userProfile.cardNumber,
        proposedFullName: pcrFullName,
        proposedStudentId: pcrStudentId,
        proposedDepartment: pcrDepartment,
        proposedSemester: pcrSemester,
        proposedPhone: pcrPhone,
        reason: pcrReason,
      });
      setPcrReason('');
      setPcrSuccess('تم إرسال طلب تعديل البيانات إلى المخول من رئيس الاتحاد للمراجعة والتنفيذ.');
    } catch (submitErr) {
      setPcrError(formatFirestoreUiError(submitErr, 'تعذر إرسال طلب التعديل.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLostCardSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !userProfile) return;
    setLostError(null);
    setLostSuccess(null);

    const err = validateLostCardRequestInput({
      reason: lostReason,
      photoChoice,
      newPhotoDataUrl: lostNewPhoto,
      hasExistingPhoto: Boolean(userProfile.photoDataUrl),
    });
    if (err) {
      setLostError(err);
      return;
    }

    const confirmed = await confirm({
      title: 'تأكيد طلب بطاقة جديدة / بدل فاقد',
      message: 'عند اعتماد هذا الطلب سيُلغى رقم البطاقة الحالية تلقائياً ويُصدر رمز جديد. هل تؤكد إرسال الطلب؟',
      confirmLabel: 'تأكيد إرسال الطلب',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await submitLostCardRequest({
        applicantUid: userUid,
        applicantName: userProfile.fullName,
        studentId: userProfile.studentId,
        department: userProfile.department,
        oldCardNumber: userProfile.cardNumber,
        reason: lostReason,
        photoChoice,
        newPhotoDataUrl: photoChoice === 'new_photo' ? lostNewPhoto : undefined,
      });
      setLostReason('');
      setLostNewPhoto('');
      setLostSuccess(
        'تم إرسال طلب إصدار بطاقة جديدة / بدل فاقد. عند الموافقة سيُلغى رقم البطاقة السابقة تلقائياً وتُطبع البطاقة الجديدة للتسليم يداً بيد.'
      );
    } catch (submitErr) {
      setLostError(formatFirestoreUiError(submitErr, 'تعذر إرسال طلب البطاقة.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <SectionVisualBanner
        section="membership"
        icon={IdCard}
        titleOverride={
          isApprovedMember
            ? 'ملف العضوية والبطاقة الإلكترونية'
            : 'استمارة التقديم لعضوية اتحاد الطلبة'
        }
        subtitleOverride={
          isApprovedMember
            ? 'بياناتك محفوظة بعد الاعتماد؛ يمكنك رفع الصورة الشخصية أو تقديم طلب تعديل أو بدل فاقد.'
            : 'قدّم طلبك في خطوتين لإنشاء حسابك وإصدار بطاقة العضوية بعد موافقة اللجنة.'
        }
        rightSlot={
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 border border-white/25 text-xs font-medium text-white shrink-0">
            <span>التسليم يداً بيد في الكلية</span>
          </div>
        }
      />

      {!isApprovedMember && <MembershipJourneyIllustration />}

      {showEmailVerificationBanner && (
        <div
          role="status"
          className="p-4 rounded-xl bg-[#FFFBEB] dark:bg-[#2E210A] border border-[#FDE68A] dark:border-[#78350F] text-xs text-[#92400E] dark:text-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <Mail className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0" aria-hidden="true" />
              <span>تأكيد البريد الإلكتروني لحماية الحساب واستعادة كلمة المرور</span>
            </div>
            <p className="leading-relaxed">
              تم إرسال رابط التفعيل إلى بريدك{' '}
              <span dir="ltr" className="font-mono-tabular font-semibold inline-block">
                {userEmail}
              </span>
              ؛ يرجى فتح الرابط لضمان استعادة حسابك بأمان عند نسيان الرمز السري.
            </p>
            {verifyFeedback && (
              <div className="font-semibold text-[#047857] dark:text-[#6EE7B7]">{verifyFeedback}</div>
            )}
            {verifyError && (
              <div className="font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">{verifyError}</div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={verifyBusy || verifyCooldown > 0}
              onClick={() => void handleResendVerification()}
              className="min-h-[40px] px-3.5 py-2 rounded-lg itsu-btn-sovereign-gradient font-semibold font-mono-tabular disabled:opacity-60"
            >
              {verifyBusy
                ? 'جارٍ الإرسال...'
                : verifyCooldown > 0
                  ? `أعد الإرسال بعد ${verifyCooldown} ث`
                  : 'أعد إرسال رابط التفعيل'}
            </button>
            {onRefreshVerification && (
              <button
                type="button"
                disabled={verifyBusy}
                onClick={() => void handleRefreshVerificationStatus()}
                className="min-h-[40px] px-3.5 py-2 rounded-lg itsu-btn-soft-theme font-semibold disabled:opacity-60"
              >
                تم التفعيل، تحقق الآن
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 itsu-card-sovereign border rounded-xl p-6 sm:p-8 space-y-6">
          {!userProfile && (
            <MembershipRegistrationForm
              userUid={userUid}
              userEmail={userEmail}
              preselectedCommitteeName={preselectedCommitteeName}
              onClearPreselectedCommittee={onClearPreselectedCommittee}
              onRequireAuth={onRequireAuth}
              formStep={formStep}
              setFormStep={setFormStep}
              fullName={fullName}
              setFullName={setFullName}
              effectiveEmail={effectiveEmail}
              setEmail={setEmail}
              username={username}
              setUsername={setUsername}
              password={password}
              setPassword={setPassword}
              confirmPassword={confirmPassword}
              setConfirmPassword={setConfirmPassword}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              studentId={studentId}
              setStudentId={setStudentId}
              department={department}
              setDepartment={setDepartment}
              semester={semester}
              setSemester={setSemester}
              phone={phone}
              setPhone={setPhone}
              committeeInterest={committeeInterest}
              setCommitteeInterest={setCommitteeInterest}
              showGuideAccordion={showGuideAccordion}
              setShowGuideAccordion={setShowGuideAccordion}
              departments={departments}
              activeCommittees={activeCommittees}
              isClosedForNewApplicants={isClosedForNewApplicants}
              membershipClosedReason={membershipClosedReason}
              formError={formError}
              setFormError={setFormError}
              formSuccess={formSuccess}
              submitting={submitting}
              onAdvanceToStepTwo={handleAdvanceToStepTwo}
              onSubmit={handleApplySubmit}
            />
          )}

          {userProfile && !isApprovedMember && (
            <PendingRejectedMembershipPanel
              userProfile={userProfile}
              departments={departments}
              activeCommittees={activeCommittees}
              resubmitMode={resubmitMode}
              setResubmitMode={setResubmitMode}
              resubmitFullName={resubmitFullName}
              setResubmitFullName={setResubmitFullName}
              resubmitStudentId={resubmitStudentId}
              setResubmitStudentId={setResubmitStudentId}
              resubmitDepartment={resubmitDepartment}
              setResubmitDepartment={setResubmitDepartment}
              resubmitSemester={resubmitSemester}
              setResubmitSemester={setResubmitSemester}
              resubmitPhone={resubmitPhone}
              setResubmitPhone={setResubmitPhone}
              resubmitCommitteeInterest={resubmitCommitteeInterest}
              setResubmitCommitteeInterest={setResubmitCommitteeInterest}
              resubmitError={resubmitError}
              resubmitSuccess={resubmitSuccess}
              submitting={submitting}
              onOpenResubmitForm={openResubmitForm}
              onSubmitResubmit={handleResubmitSubmit}
            />
          )}

          {userProfile && isApprovedMember && (
            <ApprovedMemberWorkspace
              userProfile={userProfile}
              departments={departments}
              memberTab={memberTab}
              setMemberTab={setMemberTab}
              onSyncChangeRequestDefaults={syncChangeRequestDefaults}
              onPrepareLostCardTab={() => {
                setLostError(null);
                setLostSuccess(null);
                setPhotoChoice(userProfile.photoDataUrl ? 'keep_existing' : 'new_photo');
                setMemberTab('lost_card');
              }}
              photoPreview={photoPreview}
              photoAspectNote={photoAspectNote}
              photoError={photoError}
              photoSuccess={photoSuccess}
              uploadingPhoto={uploadingPhoto}
              onPhotoFileSelect={(e, target) => void handlePhotoFileSelect(e, target)}
              onSaveInitialPhoto={handleSaveInitialPhoto}
              pcrFullName={pcrFullName}
              setPcrFullName={setPcrFullName}
              pcrStudentId={pcrStudentId}
              setPcrStudentId={setPcrStudentId}
              pcrDepartment={pcrDepartment}
              setPcrDepartment={setPcrDepartment}
              pcrSemester={pcrSemester}
              setPcrSemester={setPcrSemester}
              pcrPhone={pcrPhone}
              setPcrPhone={setPcrPhone}
              pcrReason={pcrReason}
              setPcrReason={setPcrReason}
              pcrError={pcrError}
              pcrSuccess={pcrSuccess}
              profileChangeRequests={profileChangeRequests}
              onSubmitProfileChange={handleProfileChangeSubmit}
              lostReason={lostReason}
              setLostReason={setLostReason}
              photoChoice={photoChoice}
              setPhotoChoice={setPhotoChoice}
              lostNewPhoto={lostNewPhoto}
              lostPhotoAspectNote={lostPhotoAspectNote}
              lostError={lostError}
              lostSuccess={lostSuccess}
              lostCardRequests={lostCardRequests}
              onSubmitLostCard={handleLostCardSubmit}
              tasks={tasks}
              events={events}
              initiatives={initiatives}
              submitting={submitting}
            />
          )}
        </section>

        <MembershipCardPreviewColumn
          isApprovedMember={isApprovedMember}
          userProfile={userProfile}
          userRole={userRole}
          draftFullName={fullName}
          draftDepartment={department}
          draftSemester={semester}
          draftStudentId={studentId}
          draftCommitteeInterest={committeeInterest}
          activeTermLabel={activeTermLabel}
          brandIdentity={brandIdentity}
          emailNotifications={emailNotifications}
          onVerifyCard={onVerifyCard}
        />
      </div>
    </div>
  );
}
