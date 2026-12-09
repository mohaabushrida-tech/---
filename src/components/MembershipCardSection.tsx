import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Edit3,
  Eye,
  EyeOff,
  FileWarning,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  registerMemberWithCredentials,
  resubmitRejectedMembership,
  submitLostCardRequest,
  submitProfileChangeRequest,
  uploadMemberPersonalPhoto,
  upsertStudentMembership,
} from '../services/itsuService';
import type {
  Committee,
  DepartmentName,
  EmailNotificationRecord,
  LostCardRequest,
  ProfileChangeRequest,
  ReplacementPhotoChoice,
  UserProfile,
  UserRole,
} from '../types/itsu';
import {
  assessPortraitAspect,
  type PhotoAspectAssessment,
} from '../utils/committeeIdentity';
import { buildCardSerialQrPayload } from '../utils/cardVerification';
import { getEmailDeliveryStatusLabel } from '../utils/emailNotifications';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { compressImageFileToDataUrl } from '../utils/imageCompression';
import { generateMembershipCardNumber } from '../utils/metrics';
import {
  getRoleLabel,
  isBootstrappedAdminEmail,
  UNION_BYLAWS_ITEMS,
  validateLostCardRequestInput,
  validateMembershipInput,
  validateMembershipRegistrationWithCredentials,
  validatePersonalPhotoDataUrl,
  validateProfileChangeRequestInput,
} from '../utils/rbac';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import { MembershipJourneyIllustration } from './ExplanatoryVisuals';
import { ItsuMark, QrCodeSvg } from './ItsuBrand';

interface MembershipCardSectionProps {
  userUid: string | null;
  userEmail: string | null;
  userName: string | null;
  userRole: UserRole;
  userProfile: UserProfile | null;
  emailVerified?: boolean;
  isPasswordProvider?: boolean;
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
  onClearPreselectedCommittee?: () => void;
  onRequireAuth: () => void;
}

type ApprovedMemberTab = 'profile' | 'change_request' | 'lost_card';

export function MembershipCardSection({
  userUid,
  userEmail,
  userName,
  userRole,
  userProfile,
  emailVerified = true,
  isPasswordProvider = false,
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
  onClearPreselectedCommittee,
  onRequireAuth,
}: MembershipCardSectionProps) {
  const confirm = useConfirm();

  // Registration form states (2-step progressive flow)
  const [formStep, setFormStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState(userName ?? '');
  const [email, setEmail] = useState(userEmail ?? '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState<DepartmentName>(
    departments[0] ?? 'علوم الحاسوب'
  );
  const [semester, setSemester] = useState('');
  const [phone, setPhone] = useState('');
  const [committeeInterest, setCommitteeInterest] = useState(preselectedCommitteeName ?? '');
  const [showGuideAccordion, setShowGuideAccordion] = useState(false);

  // Resubmission states for rejected applicants
  const [resubmitMode, setResubmitMode] = useState(false);
  const [resubmitFullName, setResubmitFullName] = useState('');
  const [resubmitStudentId, setResubmitStudentId] = useState('');
  const [resubmitDepartment, setResubmitDepartment] = useState<DepartmentName>(
    departments[0] ?? 'علوم الحاسوب'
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
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const activeCommittees = committees.filter((c) => c.isActive !== false);

  // Approved member sub-tabs
  const [memberTab, setMemberTab] = useState<ApprovedMemberTab>('profile');

  // Post-approval personal photo upload
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoAspectNote, setPhotoAspectNote] = useState<PhotoAspectAssessment | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoSuccess, setPhotoSuccess] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Profile change request form
  const [pcrFullName, setPcrFullName] = useState(userProfile?.fullName ?? '');
  const [pcrStudentId, setPcrStudentId] = useState(userProfile?.studentId ?? '');
  const [pcrDepartment, setPcrDepartment] = useState<DepartmentName>(
    userProfile?.department ?? departments[0] ?? 'علوم الحاسوب'
  );
  const [pcrSemester, setPcrSemester] = useState(userProfile?.semester ?? '');
  const [pcrPhone, setPcrPhone] = useState(userProfile?.phone ?? '');
  const [pcrReason, setPcrReason] = useState('');
  const [pcrError, setPcrError] = useState<string | null>(null);
  const [pcrSuccess, setPcrSuccess] = useState<string | null>(null);

  // Lost card replacement form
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
    (userRole === 'super_admin' || userProfile?.membershipStatus === 'active');

  const showEmailVerificationBanner =
    Boolean(userUid) && isPasswordProvider && !emailVerified && Boolean(onResendVerificationEmail);

  const handleResendVerification = async () => {
    if (!onResendVerificationEmail) return;
    setVerifyBusy(true);
    setVerifyError(null);
    setVerifyFeedback(null);
    try {
      await onResendVerificationEmail();
      setVerifyFeedback(
        'تم إرسال رابط تأكيد البريد الإلكتروني. تفقد صندوق الوارد أو البريد غير الهام ثم اضغط تحديث.'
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
          : 'لم يتم تأكيد البريد بعد؛ تأكد من فتح الرابط المرسل إلى بريدك.'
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
    if (userName && !fullName) {
      setFullName(userName);
    }
    if (userEmail && !email) {
      setEmail(userEmail);
    }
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
        });
        setFormSuccess(
          'تم إنشاء حسابك وإرسال استمارة العضوية للمراجعة. بعد اعتماد طلبك ستتمكن من رفع صورتك الشخصية والحصول على بطاقتك الرقمية.'
        );
      } else if (userUid && userEmail) {
        const isAdmin = isBootstrappedAdminEmail(userEmail);
        const cardNumber = isAdmin
          ? generateMembershipCardNumber(studentId.trim())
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
      const compressed = await compressImageFileToDataUrl(file, {
        maxWidth: 480,
        maxLength: 220000,
      });
      const aspect = await measurePhotoAspect(compressed);
      if (target === 'initial') {
        setPhotoPreview(compressed);
        setPhotoAspectNote(aspect);
      } else {
        setLostNewPhoto(compressed);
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
      {/* Editorial Section Header */}
      <div className="border-b border-[#E2E8F0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#0369A1]">
            العضوية والبطاقة الإلكترونية · ITSU
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#0F172A]">
            {isApprovedMember
              ? 'ملف العضوية والبطاقة الإلكترونية'
              : 'استمارة التقديم لعضوية اتحاد الطلبة'}
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            {isApprovedMember
              ? 'بياناتك محفوظة بعد الاعتماد؛ يمكنك رفع الصورة الشخصية أو تقديم طلب تعديل أو بدل فاقد.'
              : 'قدّم طلبك في خطوتين لإنشاء حسابك وإصدار بطاقة العضوية بعد موافقة اللجنة.'}
          </p>
        </div>
        <div className="text-xs font-medium text-[#475569] shrink-0">
          التسليم يداً بيد في الكلية
        </div>
      </div>

      {/* Explanatory Journey Diagram (shown before approval) */}
      {!isApprovedMember && <MembershipJourneyIllustration />}

      {/* Unverified Password Email Banner */}
      {showEmailVerificationBanner && (
        <div
          role="status"
          className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-[#0F172A]">
              <Mail className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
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
              <div className="font-semibold text-[#047857]">{verifyFeedback}</div>
            )}
            {verifyError && (
              <div className="font-semibold text-[#B91C1C]">{verifyError}</div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={verifyBusy}
              onClick={() => void handleResendVerification()}
              className="px-3.5 py-2 rounded-lg bg-[#0F172A] text-white font-semibold hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
            >
              {verifyBusy ? 'جارٍ الإرسال...' : 'إعادة إرسال رابط التأكيد'}
            </button>
            {onRefreshVerification && (
              <button
                type="button"
                disabled={verifyBusy}
                onClick={() => void handleRefreshVerificationStatus()}
                className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] font-semibold hover:bg-[#F8FAFC] disabled:opacity-60 transition-colors"
              >
                تحققت من بريدي (تحديث)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Primary Column */}
        <section className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-6">
          {/* CASE 1: No userProfile yet -> Registration Form */}
          {!userProfile && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  بيانات العضوية والدخول
                </h2>
                {!userUid && (
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="text-xs font-semibold text-[#0369A1] hover:underline"
                  >
                    لديك حساب مسجل؟ تسجيل الدخول
                  </button>
                )}
              </div>

              {preselectedCommitteeName && (
                <div
                  role="status"
                  className="p-3 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] text-xs text-[#0369A1] flex items-center justify-between gap-3"
                >
                  <span>
                    تم اختيار اللجنة التطوعية تلقائياً:{' '}
                    <strong className="text-[#0F172A]">{preselectedCommitteeName}</strong>
                  </span>
                  {onClearPreselectedCommittee && (
                    <button
                      type="button"
                      onClick={onClearPreselectedCommittee}
                      className="p-1 rounded hover:bg-[#E0F2FE] text-[#0369A1]"
                      aria-label="إلغاء تثبيت اللجنة المختارة"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* 2-Step Progress Switcher */}
              <div
                aria-label="خطوات استمارة العضوية"
                className="grid grid-cols-2 gap-2.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    setFormStep(1);
                    setFormError(null);
                  }}
                  className={`p-3 rounded-lg border text-right transition-colors ${
                    formStep === 1
                      ? 'border-[#0284C7] bg-[#F0F9FF] text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#CBD5E1]'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                    <span>1. البيانات الأكاديمية</span>
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    الاسم، القيد، القسم، اللجنة
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (formStep === 1) {
                      handleAdvanceToStepTwo();
                    }
                  }}
                  className={`p-3 rounded-lg border text-right transition-colors ${
                    formStep === 2
                      ? 'border-[#0284C7] bg-[#F0F9FF] text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#CBD5E1]'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>2. الحساب والإرسال</span>
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    البريد، اسم المستخدم، التأكيد
                  </div>
                </button>
              </div>

              {isClosedForNewApplicants && (
                <div
                  role="status"
                  className="p-4 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] space-y-1.5"
                >
                  <div className="flex items-center gap-2 font-bold">
                    <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>باب التسجيل في عضوية الاتحاد مغلق حالياً بقرار من رئيس الاتحاد</span>
                  </div>
                  <p className="leading-relaxed">
                    {membershipClosedReason ||
                      'لا يمكن تقديم طلبات عضوية جديدة حالياً، ويمكنك التقديم في المبادرات أو إرسال شكوى عبر البوابة العامة.'}
                  </p>
                </div>
              )}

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

              <form onSubmit={handleApplySubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4" noValidate>
                {formStep === 1 ? (
                  <>
                    <div className="sm:col-span-2">
                      <label htmlFor="mem-fullname" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        الاسم الكامل للطالب
                      </label>
                      <input
                        id="mem-fullname"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="مثال: الاسم الثلاثي أو الرباعي"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>

                    <div>
                      <label htmlFor="mem-sid" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        رقم القيد الجامعي
                      </label>
                      <input
                        id="mem-sid"
                        type="text"
                        dir="ltr"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="20241088"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>

                    <div>
                      <label htmlFor="mem-dept" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        القسم العلمي
                      </label>
                      <select
                        id="mem-dept"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value as DepartmentName)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      >
                        {departments.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="mem-sem" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        الفصل الدراسي
                      </label>
                      <input
                        id="mem-sem"
                        type="text"
                        value={semester}
                        onChange={(e) => setSemester(e.target.value)}
                        placeholder="مثال: الفصل الرابع"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>

                    <div>
                      <label htmlFor="mem-phone" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        رقم الهاتف (اختياري)
                      </label>
                      <input
                        id="mem-phone"
                        type="tel"
                        dir="ltr"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="091XXXXXXX"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="mem-committee" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        اختيار اللجنة التطوعية المفضلة (اختياري)
                      </label>
                      <select
                        id="mem-committee"
                        value={committeeInterest}
                        onChange={(e) => setCommitteeInterest(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      >
                        <option value="">دون تفضيل محدد (تتولى الإدارة التوزيع)</option>
                        {activeCommittees.map((comm) => (
                          <option key={comm.id} value={comm.name}>
                            {comm.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Collapsible Bylaws & Committees Guide */}
                    <div className="sm:col-span-2 border border-[#E2E8F0] rounded-lg bg-[#F8FAFC]">
                      <button
                        type="button"
                        onClick={() => setShowGuideAccordion((prev) => !prev)}
                        aria-expanded={showGuideAccordion}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-xs font-bold text-[#0F172A] hover:bg-[#F1F5F9]/70 rounded-lg transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                          <span>شروط الانتساب واللوائح ودليل اللجان قبل التقديم</span>
                        </span>
                        {showGuideAccordion ? (
                          <ChevronUp className="w-4 h-4 text-[#475569]" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#475569]" aria-hidden="true" />
                        )}
                      </button>

                      {showGuideAccordion && (
                        <div className="px-4 pb-4 pt-2 border-t border-[#E2E8F0] space-y-4 text-xs text-[#475569]">
                          <div className="space-y-2">
                            <div className="font-bold text-[#0F172A]">ضوابط وشروط الانتساب والاعتماد:</div>
                            <ul className="space-y-1.5 list-disc pr-4 leading-relaxed">
                              {UNION_BYLAWS_ITEMS.map((item) => (
                                <li key={item.title}>
                                  <strong className="text-[#0F172A]">{item.title}:</strong> {item.details}
                                </li>
                              ))}
                            </ul>
                          </div>

                          {activeCommittees.length > 0 && (
                            <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                              <div className="font-bold text-[#0F172A]">اللجان المتاحة داخل الاتحاد:</div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {activeCommittees.map((comm) => (
                                  <div key={comm.id} className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                                    <div className="font-semibold text-[#0F172A]">{comm.name}</div>
                                    <div className="text-[11px] text-[#475569] mt-0.5 line-clamp-2">
                                      {comm.description}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="sm:col-span-2 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-[#475569]">
                        الخطوة 1 من 2 · لن يُطلب منك رفع صورة الآن.
                      </span>
                      <button
                        type="button"
                        disabled={isClosedForNewApplicants}
                        onClick={handleAdvanceToStepTwo}
                        className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                      >
                        <span>{isClosedForNewApplicants ? 'باب التسجيل مغلق' : 'المتابعة لبيانات الحساب'}</span>
                        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="sm:col-span-2 p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5 text-[#475569]">
                        <div className="font-bold text-[#0F172A]">
                          {fullName.trim()} ·{' '}
                          <span className="font-mono-tabular">{studentId.trim()}</span>
                        </div>
                        <div>
                          قسم {department} · {semester.trim()}
                          {committeeInterest ? ` · ${committeeInterest}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFormStep(1);
                          setFormError(null);
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-[#0369A1] hover:underline shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>تعديل البيانات</span>
                      </button>
                    </div>

                    <div>
                      <label htmlFor="mem-email" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        البريد الإلكتروني
                      </label>
                      <input
                        id="mem-email"
                        type="email"
                        dir="ltr"
                        value={effectiveEmail}
                        disabled={Boolean(userEmail)}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="student@fit.sebhau.edu.ly"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono-tabular text-left disabled:bg-[#F8FAFC] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>

                    <div>
                      <label htmlFor="mem-username" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        {userUid ? 'اسم المستخدم (اختياري لحساب Google)' : 'اسم المستخدم (بالإنجليزية للدخول)'}
                      </label>
                      <input
                        id="mem-username"
                        type="text"
                        dir="ltr"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="student_2026"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>

                    {!userUid && (
                      <>
                        <div>
                          <label htmlFor="mem-pass" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                            الرمز السري (6 خانات على الأقل)
                          </label>
                          <div className="relative">
                            <input
                              id="mem-pass"
                              type={showPassword ? 'text' : 'password'}
                              dir="ltr"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full rounded-lg border border-[#CBD5E1] pl-10 pr-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-[#475569] hover:text-[#0F172A]"
                              aria-label={showPassword ? 'إخفاء الرمز' : 'إظهار الرمز'}
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label htmlFor="mem-pass-confirm" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                            تأكيد الرمز السري
                          </label>
                          <input
                            id="mem-pass-confirm"
                            type={showPassword ? 'text' : 'password'}
                            dir="ltr"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                          />
                        </div>
                      </>
                    )}

                    <div className="sm:col-span-2 p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#475569] leading-relaxed">
                      تُرفع الصورة الشخصية ويصدر رقم البطاقة الرسمي بعد موافقة لجنة العضويات على طلبك.
                    </div>

                    <div className="sm:col-span-2 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setFormStep(1);
                          setFormError(null);
                        }}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                      >
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>العودة للبيانات الأكاديمية</span>
                      </button>
                      <button
                        type="submit"
                        disabled={submitting || isClosedForNewApplicants}
                        className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                      >
                        {isClosedForNewApplicants
                          ? 'باب التسجيل مغلق'
                          : submitting
                            ? 'جارٍ الإرسال...'
                            : 'إرسال طلب العضوية للمراجعة'}
                      </button>
                    </div>
                  </>
                )}
              </form>
            </>
          )}

          {/* CASE 2: Submitted Pending / Rejected / Suspended (Read-only) */}
          {userProfile && !isApprovedMember && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  بيانات طلب العضوية المسجل
                </h2>
                <span className="text-xs font-semibold text-[#0369A1]">
                  {userProfile.membershipStatus === 'rejected'
                    ? 'طلب مرفوض'
                    : userProfile.membershipStatus === 'suspended'
                      ? 'حساب موقوف'
                      : 'قيد المراجعة'}
                </span>
              </div>

              {userProfile.membershipStatus === 'pending' && (
                <ol
                  aria-label="مراحل مراجعة طلب العضوية"
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs"
                >
                  <li className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] space-y-0.5">
                    <div className="font-bold">1. استلام الطلب ✓</div>
                    <div>تم تسجيل استمارتك وحفظ بياناتك بنجاح.</div>
                  </li>
                  <li className="p-3 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] text-[#0369A1] space-y-0.5">
                    <div className="font-bold">2. مراجعة اللجنة الآن</div>
                    <div>تدقق الأمانة ولجنة العضويات بيانات القيد.</div>
                  </li>
                  <li className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] space-y-0.5">
                    <div className="font-bold text-[#0F172A]">3. إصدار البطاقة</div>
                    <div>تصدر بطاقتك الرقمية وتُفتح الصورة الشخصية.</div>
                  </li>
                </ol>
              )}

              {userProfile.membershipStatus === 'rejected' && (
                <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] space-y-2.5">
                  <div className="font-bold">تم رفض طلب العضوية من قبل اللجنة المخولة</div>
                  {userProfile.rejectionReason && (
                    <p>سبب الرفض: {userProfile.rejectionReason}</p>
                  )}
                  {!resubmitMode && (
                    <button
                      type="button"
                      onClick={openResubmitForm}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>تعديل البيانات وإعادة تقديم الطلب</span>
                    </button>
                  )}
                </div>
              )}

              {resubmitSuccess && (
                <div role="status" className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#047857]">
                  {resubmitSuccess}
                </div>
              )}

              {userProfile.membershipStatus === 'rejected' && resubmitMode ? (
                <form onSubmit={handleResubmitSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0]">
                  {resubmitError && (
                    <div role="alert" className="sm:col-span-2 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                      {resubmitError}
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <label htmlFor="resub-name" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      الاسم الكامل
                    </label>
                    <input
                      id="resub-name"
                      type="text"
                      value={resubmitFullName}
                      onChange={(e) => setResubmitFullName(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="resub-sid" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      رقم القيد الجامعي
                    </label>
                    <input
                      id="resub-sid"
                      type="text"
                      value={resubmitStudentId}
                      onChange={(e) => setResubmitStudentId(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label htmlFor="resub-dept" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      القسم العلمي
                    </label>
                    <select
                      id="resub-dept"
                      value={resubmitDepartment}
                      onChange={(e) => setResubmitDepartment(e.target.value as DepartmentName)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                    >
                      {departments.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="resub-sem" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      الفصل الدراسي
                    </label>
                    <input
                      id="resub-sem"
                      type="text"
                      value={resubmitSemester}
                      onChange={(e) => setResubmitSemester(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="resub-phone" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      رقم الهاتف (اختياري)
                    </label>
                    <input
                      id="resub-phone"
                      type="tel"
                      value={resubmitPhone}
                      onChange={(e) => setResubmitPhone(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-tabular"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="resub-committee" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      اللجنة التطوعية المفضلة (اختياري)
                    </label>
                    <select
                      id="resub-committee"
                      value={resubmitCommitteeInterest}
                      onChange={(e) => setResubmitCommitteeInterest(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                    >
                      <option value="">دون تفضيل محدد</option>
                      {activeCommittees.map((comm) => (
                        <option key={comm.id} value={comm.name}>
                          {comm.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setResubmitMode(false)}
                      className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                    >
                      {submitting ? 'جارٍ الإرسال...' : 'حفظ وإعادة التقديم للمراجعة'}
                    </button>
                  </div>
                </form>
              ) : (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <dt className="text-[#475569] mb-1">الاسم الكامل</dt>
                    <dd className="font-semibold text-[#0F172A]">{userProfile.fullName}</dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <dt className="text-[#475569] mb-1">اسم المستخدم</dt>
                    <dd className="font-mono-tabular font-semibold text-[#0F172A]" dir="ltr">
                      @{userProfile.username || '—'}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <dt className="text-[#475569] mb-1">رقم القيد الجامعي</dt>
                    <dd className="font-mono-tabular font-semibold text-[#0F172A]">
                      {userProfile.studentId}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <dt className="text-[#475569] mb-1">القسم والفصل</dt>
                    <dd className="font-semibold text-[#0F172A]">
                      {userProfile.department} · {userProfile.semester}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          )}

          {/* CASE 3: Approved Member Workspace (Locked Profile + Post-Approval Photo + Change Req + Lost Card) */}
          {userProfile && isApprovedMember && (
            <div className="space-y-6">
              {/* Sub-Tabs */}
              <div className="border-b border-[#E2E8F0] flex items-center gap-5 overflow-x-auto itsu-hide-scrollbar snap-x snap-mandatory">
                <button
                  type="button"
                  onClick={() => setMemberTab('profile')}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap snap-start ${
                    memberTab === 'profile'
                      ? 'border-[#0284C7] text-[#0F172A]'
                      : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>بياناتي والصورة الشخصية</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    syncChangeRequestDefaults(userProfile);
                    setMemberTab('change_request');
                  }}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap snap-start ${
                    memberTab === 'change_request'
                      ? 'border-[#0284C7] text-[#0F172A]'
                      : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>طلب تعديل البيانات</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLostError(null);
                    setLostSuccess(null);
                    setPhotoChoice(userProfile.photoDataUrl ? 'keep_existing' : 'new_photo');
                    setMemberTab('lost_card');
                  }}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap snap-start ${
                    memberTab === 'lost_card'
                      ? 'border-[#0284C7] text-[#0F172A]'
                      : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <FileWarning className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>طلب بطاقة جديدة / بدل فاقد</span>
                </button>
              </div>

              {/* Sub-tab 1: Locked Profile + Post-Approval Photo */}
              {memberTab === 'profile' && (
                <div className="space-y-6">
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-[#0F172A] font-semibold">
                      <Lock className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                      <span>البيانات الشخصية والأكاديمية مقفلة بعد الاعتماد</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        syncChangeRequestDefaults(userProfile);
                        setMemberTab('change_request');
                      }}
                      className="text-[#0369A1] font-semibold hover:underline whitespace-nowrap"
                    >
                      تقديم طلب تعديل
                    </button>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
                      <dt className="text-[#475569] mb-1">الاسم الكامل</dt>
                      <dd className="font-bold text-[#0F172A]">{userProfile.fullName}</dd>
                    </div>
                    <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
                      <dt className="text-[#475569] mb-1">اسم المستخدم والبريد</dt>
                      <dd className="font-mono-tabular font-semibold text-[#0F172A]" dir="ltr">
                        @{userProfile.username || '—'} · {userProfile.email}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
                      <dt className="text-[#475569] mb-1">رقم القيد الجامعي</dt>
                      <dd className="font-mono-tabular font-semibold text-[#0F172A]">
                        {userProfile.studentId}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
                      <dt className="text-[#475569] mb-1">القسم والفصل الدراسي</dt>
                      <dd className="font-semibold text-[#0F172A]">
                        {userProfile.department} · {userProfile.semester}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
                      <dt className="text-[#475569] mb-1">رقم الهاتف</dt>
                      <dd className="font-mono-tabular font-semibold text-[#0F172A]">
                        {userProfile.phone || 'غير مسجل'}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
                      <dt className="text-[#475569] mb-1">اللجنة المكلّف بها من الإدارة</dt>
                      <dd className="font-semibold text-[#0F172A]">
                        {userProfile.committeeInterest || 'لم تُحدد لجنة بعد (تُحدد من إدارة الاتحاد)'}
                      </dd>
                    </div>
                  </dl>

                  {/* Post-Approval Personal Photo Requirement */}
                  <div className="pt-5 border-t border-[#E2E8F0] space-y-4">
                    <div className="flex items-center gap-2">
                      <Camera className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        الصورة الشخصية للبطاقة الرسمية
                      </h3>
                    </div>

                    {photoError && (
                      <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                        {photoError}
                      </div>
                    )}
                    {photoSuccess && (
                      <div role="status" className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857]">
                        {photoSuccess}
                      </div>
                    )}

                    {userProfile.photoDataUrl ? (
                      <div className="p-4 rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0] flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <img
                          src={userProfile.photoDataUrl}
                          alt={`الصورة الشخصية للعضو ${userProfile.fullName}`}
                          className="w-20 h-24 rounded-lg object-cover border border-[#CBD5E1] shrink-0 bg-white"
                        />
                        <div className="space-y-1 text-xs">
                          <div className="font-bold text-[#047857] flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>تم اعتماد الصورة الشخصية للطباعة الرسمية</span>
                          </div>
                          <p className="text-[#475569] leading-relaxed">
                            الصورة محفوظة ومقفلة في ملفك لتضمينها في البطاقة الكاملة التي يطبعها المخول من رئيس الاتحاد. لتغيير الصورة عند إصدار بطاقة جديدة، استخدم تبويب «طلب بطاقة جديدة / بدل فاقد».
                          </p>
                        </div>
                      </div>
                    ) : (
                      <form
                        onSubmit={handleSaveInitialPhoto}
                        className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-4"
                      >
                        <p className="text-[13px] text-[#92400E] leading-relaxed font-medium">
                          تم قبول عضويتك بنجاح! يرجى الآن رفع صورة شخصية طولية واضحة (نسبة 4:5 وبخلفية هادئة) ليتمكن المخول من رئيس الاتحاد من طباعة بطاقتك الرسمية الكاملة وتسليمها لك يداً بيد.
                        </p>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                          {photoPreview ? (
                            <img
                              src={photoPreview}
                              alt="معاينة الصورة الشخصية"
                              className="w-20 aspect-[4/5] rounded-lg object-cover border border-[#CBD5E1] bg-white shrink-0"
                            />
                          ) : (
                            <div className="w-20 aspect-[4/5] rounded-lg border border-dashed border-[#CBD5E1] bg-white flex flex-col items-center justify-center text-[11px] text-[#475569] text-center p-1.5 shrink-0">
                              <span className="font-semibold">4:5</span>
                              <span>معاينة الصورة</span>
                            </div>
                          )}

                          <div className="flex-1 space-y-2.5">
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              aria-label="اختيار الصورة الشخصية للبطاقة"
                              onChange={(e) => void handlePhotoFileSelect(e, 'initial')}
                              className="block w-full text-xs text-[#475569] file:ml-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-[#0284C7] file:text-white file:text-xs file:font-semibold hover:file:bg-[#0369A1]"
                            />
                            {photoAspectNote && (
                              <div
                                className={`text-xs font-medium ${
                                  photoAspectNote.isRecommendedPortrait
                                    ? 'text-[#047857]'
                                    : 'text-[#B45309]'
                                }`}
                              >
                                {photoAspectNote.label}
                              </div>
                            )}
                            <button
                              type="submit"
                              disabled={!photoPreview || uploadingPhoto}
                              className="px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 transition-colors"
                            >
                              {uploadingPhoto ? 'جارٍ الحفظ...' : 'اعتماد وحفظ الصورة الشخصية'}
                            </button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* Sub-tab 2: Profile Change Request */}
              {memberTab === 'change_request' && (
                <div className="space-y-6">
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-bold text-[#0F172A]">
                      استمارة طلب تعديل البيانات المقيدة
                    </h2>
                    <p className="text-xs text-[#475569]">
                      تُرفع التعديلات المقترحة إلى المخول من رئيس الاتحاد لاعتمادها وتحديث السجل الرسمي.
                    </p>
                  </div>

                  {pcrError && (
                    <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                      {pcrError}
                    </div>
                  )}
                  {pcrSuccess && (
                    <div role="status" className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857]">
                      {pcrSuccess}
                    </div>
                  )}

                  <form onSubmit={handleProfileChangeSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label htmlFor="pcr-name" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        الاسم الكامل المعدّل
                      </label>
                      <input
                        id="pcr-name"
                        type="text"
                        value={pcrFullName}
                        onChange={(e) => setPcrFullName(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="pcr-sid" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        رقم القيد الجامعي
                      </label>
                      <input
                        id="pcr-sid"
                        type="text"
                        value={pcrStudentId}
                        onChange={(e) => setPcrStudentId(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label htmlFor="pcr-dept" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        القسم العلمي
                      </label>
                      <select
                        id="pcr-dept"
                        value={pcrDepartment}
                        onChange={(e) => setPcrDepartment(e.target.value as DepartmentName)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm bg-white"
                      >
                        {departments.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="pcr-sem" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        الفصل الدراسي
                      </label>
                      <input
                        id="pcr-sem"
                        type="text"
                        value={pcrSemester}
                        onChange={(e) => setPcrSemester(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="pcr-phone" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        رقم الهاتف
                      </label>
                      <input
                        id="pcr-phone"
                        type="tel"
                        value={pcrPhone}
                        onChange={(e) => setPcrPhone(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="pcr-reason" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        سبب طلب التعديل
                      </label>
                      <textarea
                        id="pcr-reason"
                        rows={2}
                        value={pcrReason}
                        onChange={(e) => setPcrReason(e.target.value)}
                        placeholder="مثال: تصحيح حرف في الاسم أو الانتقال لفصل دراسي جديد..."
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2 flex justify-end">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                      >
                        {submitting ? 'جارٍ الإرسال...' : 'إرسال طلب التعديل للمراجعة'}
                      </button>
                    </div>
                  </form>

                  {profileChangeRequests.length > 0 && (
                    <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
                      <h3 className="font-display text-sm font-bold text-[#0F172A]">
                        سجل طلبات التعديل السابقة
                      </h3>
                      <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
                        {profileChangeRequests.map((req) => (
                          <div key={req.id} className="p-3.5 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#0F172A]">{req.reason}</span>
                              <span
                                className={`font-semibold ${
                                  req.status === 'approved'
                                    ? 'text-[#047857]'
                                    : req.status === 'rejected'
                                      ? 'text-[#B91C1C]'
                                      : 'text-[#0369A1]'
                                }`}
                              >
                                {req.status === 'approved'
                                  ? 'تم التنفيذ'
                                  : req.status === 'rejected'
                                    ? 'مرفوض'
                                    : 'قيد المراجعة'}
                              </span>
                            </div>
                            {req.reviewNote && (
                              <div className="text-[#475569]">ملاحظة المسؤول: {req.reviewNote}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Sub-tab 3: Lost / Replacement Card Request */}
              {memberTab === 'lost_card' && (
                <div className="space-y-6">
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-bold text-[#0F172A]">
                      طلب إخراج بطاقة جديدة / بدل فاقد
                    </h2>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      عند اعتماد الطلب، يُلغى رقم بطاقتك السابقة تلقائياً في سجل التحقق وتُصدر بطاقة برمز جديد تُسلّم لك يداً بيد من المخول بالطباعة.
                    </p>
                  </div>

                  {lostError && (
                    <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                      {lostError}
                    </div>
                  )}
                  {lostSuccess && (
                    <div role="status" className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857]">
                      {lostSuccess}
                    </div>
                  )}

                  <form onSubmit={handleLostCardSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="lost-reason" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        سبب طلب البطاقة البديلة / الجديدة
                      </label>
                      <textarea
                        id="lost-reason"
                        rows={2}
                        value={lostReason}
                        onChange={(e) => setLostReason(e.target.value)}
                        placeholder="مثال: فقدان البطاقة داخل الحرم الجامعي أو تلفها أو الحاجة لتحديث الصورة..."
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm"
                      />
                    </div>

                    <div className="space-y-2.5">
                      <div className="text-xs font-semibold text-[#0F172A]">
                        خيار الصورة الشخصية في البطاقة الجديدة
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label
                          className={`p-3 rounded-lg border text-xs flex items-start gap-2 cursor-pointer ${
                            !userProfile.photoDataUrl ? 'opacity-50 cursor-not-allowed' : ''
                          } ${
                            photoChoice === 'keep_existing'
                              ? 'border-[#0284C7] bg-[#F0F9FF]'
                              : 'border-[#E2E8F0]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="lost-photo-choice"
                            value="keep_existing"
                            disabled={!userProfile.photoDataUrl}
                            checked={photoChoice === 'keep_existing'}
                            onChange={() => setPhotoChoice('keep_existing')}
                            className="mt-0.5"
                          />
                          <div>
                            <div className="font-bold text-[#0F172A]">استخدام الصورة القديمة</div>
                            <div className="text-[#475569]">
                              {userProfile.photoDataUrl
                                ? 'الإبقاء على صورتك الشخصية المعتمدة حالياً.'
                                : 'لا توجد صورة قديمة محفوظة.'}
                            </div>
                          </div>
                        </label>

                        <label
                          className={`p-3 rounded-lg border text-xs flex items-start gap-2 cursor-pointer ${
                            photoChoice === 'new_photo'
                              ? 'border-[#0284C7] bg-[#F0F9FF]'
                              : 'border-[#E2E8F0]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="lost-photo-choice"
                            value="new_photo"
                            checked={photoChoice === 'new_photo'}
                            onChange={() => setPhotoChoice('new_photo')}
                            className="mt-0.5"
                          />
                          <div>
                            <div className="font-bold text-[#0F172A]">رفع صورة شخصية جديدة</div>
                            <div className="text-[#475569]">
                              تحديث الصورة الشخصية عند طباعة البطاقة الجديدة.
                            </div>
                          </div>
                        </label>
                      </div>
                    </div>

                    {photoChoice === 'new_photo' && (
                      <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center gap-4">
                        {lostNewPhoto ? (
                          <img
                            src={lostNewPhoto}
                            alt="معاينة الصورة الجديدة"
                            className="w-16 aspect-[4/5] rounded-lg object-cover border border-[#CBD5E1] shrink-0"
                          />
                        ) : (
                          <div className="w-16 aspect-[4/5] rounded-lg border border-dashed border-[#CBD5E1] bg-white flex flex-col items-center justify-center text-[10px] text-[#475569] text-center p-1 shrink-0">
                            <span className="font-semibold">4:5</span>
                            <span>صورة جديدة</span>
                          </div>
                        )}
                        <div className="flex-1 space-y-1.5">
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            aria-label="رفع صورة شخصية جديدة للبطاقة البديلة"
                            onChange={(e) => void handlePhotoFileSelect(e, 'lost_card')}
                            className="block w-full text-xs text-[#475569] file:ml-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-[#0284C7] file:text-white file:text-xs file:font-semibold hover:file:bg-[#0369A1]"
                          />
                          {lostPhotoAspectNote && (
                            <p
                              className={`text-xs font-medium ${
                                lostPhotoAspectNote.isRecommendedPortrait
                                  ? 'text-[#047857]'
                                  : 'text-[#B45309]'
                              }`}
                            >
                              {lostPhotoAspectNote.label}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                      >
                        {submitting ? 'جارٍ الإرسال...' : 'إرسال طلب بطاقة بدل فاقد'}
                      </button>
                    </div>
                  </form>

                  {lostCardRequests.length > 0 && (
                    <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
                      <h3 className="font-display text-sm font-bold text-[#0F172A]">
                        سجل طلبات البطاقات البديلة
                      </h3>
                      <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
                        {lostCardRequests.map((req) => (
                          <div key={req.id} className="p-3.5 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#0F172A]">{req.reason}</span>
                              <span
                                className={`font-semibold ${
                                  req.status === 'delivered'
                                    ? 'text-[#047857]'
                                    : req.status === 'issued'
                                      ? 'text-[#0369A1]'
                                      : req.status === 'rejected'
                                        ? 'text-[#B91C1C]'
                                        : 'text-[#B45309]'
                                }`}
                              >
                                {req.status === 'delivered'
                                  ? 'تم التسليم يداً بيد'
                                  : req.status === 'issued'
                                    ? 'صُدرت — بانتظار التسليم يداً بيد'
                                    : req.status === 'rejected'
                                      ? 'مرفوض'
                                      : 'قيد المراجعة'}
                              </span>
                            </div>
                            <div className="font-mono-tabular text-[#475569]">
                              الرمز السابق الملغى: {req.oldCardNumber}
                              {req.newCardNumber ? ` → الرمز الجديد: ${req.newCardNumber}` : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Column: Live Card Preview / Approved Member Card */}
        <section className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              {isApprovedMember ? 'البطاقة الإلكترونية' : 'معاينة البطاقة الإلكترونية'}
            </h2>
          </div>

          {isApprovedMember && userProfile ? (
            <div className="print:hidden space-y-3">
              <div
                className="relative overflow-hidden rounded-xl border border-[#1E293B] bg-[#0F172A] text-white p-5 space-y-4"
                aria-label="البطاقة الإلكترونية للعضو"
              >
                <div
                  className="pointer-events-none absolute inset-0 itsu-dot-grid opacity-30"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute -bottom-5 -left-5 opacity-15"
                  aria-hidden="true"
                >
                  <ItsuMark className="w-28 h-28" theme="light" />
                </div>

                <div className="relative flex items-center justify-between gap-2 text-xs text-slate-300 border-b border-white/10 pb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <ItsuMark className="w-5 h-5 shrink-0" theme="light" />
                    <span className="truncate font-medium">اتحاد طلبة كلية تقنية المعلومات · ITSU</span>
                  </div>
                  <span className="font-semibold text-[#10B981] shrink-0">عضوية مفعّلة</span>
                </div>

                <div className="relative space-y-1.5">
                  <div className="font-display text-lg font-bold text-white">
                    {userProfile.fullName}
                  </div>
                  <div className="font-mono-tabular text-xs text-sky-300" dir="ltr">
                    @{userProfile.username || 'member'} · {getRoleLabel(userRole)}
                  </div>
                  <div className="text-xs text-slate-300">
                    قسم {userProfile.department}
                    {userProfile.committeeInterest ? ` · ${userProfile.committeeInterest}` : ''}
                  </div>
                </div>

                <div className="relative pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-2">
                    <div>
                      <div className="text-xs text-slate-400">رمز البطاقة المعتمد</div>
                      <div className="font-mono-tabular text-sm font-bold text-white tracking-wide">
                        {userProfile.cardNumber}
                      </div>
                    </div>
                    <div className="text-xs">
                      <div className="text-slate-400">حالة البطاقة الرسمية</div>
                      <div className="font-semibold text-emerald-300">
                        {userProfile.cardDelivered
                          ? 'تم التسليم يداً بيد'
                          : 'بانتظار التسليم يداً بيد'}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-col items-center gap-1">
                    <QrCodeSvg
                      value={buildCardSerialQrPayload(userProfile.cardNumber || '')}
                      size={64}
                      emptyLabel="بانتظار الرقم"
                    />
                    <span className="font-mono-tabular text-[9px] text-slate-300" dir="ltr">
                      {userProfile.cardNumber}
                    </span>
                  </div>
                </div>
              </div>

              {userProfile.committeeInterest && (
                <div className="flex items-center justify-between text-xs px-1">
                  <span className="text-[#475569]">اللجنة المكلّف بها</span>
                  <CommitteeMarker committeeName={userProfile.committeeInterest} compact />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4" aria-label="معاينة البطاقة وحالة الاعتماد">
              {/* Interactive Live Preview Card */}
              <div className="relative overflow-hidden rounded-xl border border-[#1E293B] bg-[#0F172A] text-white p-5 space-y-4">
                <div
                  className="pointer-events-none absolute inset-0 itsu-dot-grid opacity-25"
                  aria-hidden="true"
                />
                <div className="relative flex items-center justify-between gap-2 text-xs text-slate-300 border-b border-white/10 pb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <ItsuMark className="w-5 h-5 shrink-0" theme="light" />
                    <span className="truncate font-medium">اتحاد طلبة تقنية المعلومات · ITSU</span>
                  </div>
                  <span
                    className={`font-semibold shrink-0 ${
                      userProfile?.membershipStatus === 'rejected' ||
                      userProfile?.membershipStatus === 'suspended'
                        ? 'text-rose-300'
                        : 'text-sky-300'
                    }`}
                  >
                    {userProfile?.membershipStatus === 'rejected'
                      ? 'طلب مرفوض'
                      : userProfile?.membershipStatus === 'suspended'
                        ? 'موقوفة'
                        : userProfile?.membershipStatus === 'pending'
                          ? 'قيد المراجعة'
                          : 'معاينة فورية'}
                  </span>
                </div>

                <div className="relative space-y-1.5">
                  <div className="font-display text-base font-bold text-white">
                    {userProfile?.fullName || fullName.trim() || 'اسم الطالب الكامل'}
                  </div>
                  <div className="text-xs text-slate-300">
                    قسم {userProfile?.department || department}
                    {userProfile?.semester || semester.trim()
                      ? ` · ${userProfile?.semester || semester.trim()}`
                      : ''}
                  </div>
                  {(userProfile?.committeeInterest || committeeInterest) && (
                    <div className="text-xs text-emerald-300 font-medium">
                      {userProfile?.committeeInterest || committeeInterest}
                    </div>
                  )}
                </div>

                <div className="relative pt-3 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="text-slate-400">رقم القيد الجامعي</div>
                    <div className="font-mono-tabular font-bold text-white" dir="ltr">
                      {userProfile?.studentId || studentId.trim() || '2024XXXX'}
                    </div>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg border border-dashed border-white/25 text-[11px] text-slate-300 text-center">
                    QR يصدر بعد الاعتماد
                  </div>
                </div>
              </div>

              <div className="space-y-2 py-1">
                <div className="flex items-center gap-2 text-[#0F172A]">
                  {userProfile?.membershipStatus === 'suspended' ||
                  userProfile?.membershipStatus === 'rejected' ? (
                    <ShieldAlert className="w-4 h-4 text-[#B91C1C] shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock3 className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                  )}
                  <h3 className="font-display text-sm font-bold">
                    {userProfile?.membershipStatus === 'rejected'
                      ? 'تم رفض طلب العضوية'
                      : userProfile?.membershipStatus === 'suspended'
                        ? 'العضوية موقوفة مؤقتاً'
                        : userProfile?.membershipStatus === 'pending'
                          ? 'طلبك قيد المراجعة والاعتماد'
                          : 'خطوات تفعيل البطاقة'}
                  </h3>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {userProfile?.membershipStatus === 'rejected'
                    ? 'لم تتم الموافقة على الطلب؛ يمكنك تعديل بياناتك وإعادة التقديم أو التواصل عبر الشكاوى.'
                    : userProfile?.membershipStatus === 'suspended'
                      ? 'تم إيقاف هذه العضوية من قبل الإدارة؛ يرجى التواصل عبر بوابة الشكاوى والدعم.'
                      : userProfile?.membershipStatus === 'pending'
                        ? 'تم استلام استمارتك بنجاح. فور اعتماد الطلب، سيصدر رمز بطاقتك وتُفتح لك نافذة رفع الصورة الشخصية.'
                        : 'تتحدث هذه البطاقة مباشرة مع كتابتك، ويصدر رمز التحقق الفعلي فور مراجعة واعتماد طلبك.'}
                </p>
              </div>
            </div>
          )}

          {emailNotifications.length > 0 && (
            <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <Mail className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>سجل إشعارات البريد الإلكتروني</span>
              </div>
              <div className="space-y-2">
                {emailNotifications.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A]">
                        {item.membershipStatus === 'active'
                          ? 'إشعار قبول وتفعيل العضوية'
                          : 'إشعار تحديث حالة العضوية'}
                      </span>
                      <span
                        className={`font-semibold ${
                          item.deliveryStatus === 'sent'
                            ? 'text-[#047857]'
                            : item.deliveryStatus === 'failed'
                              ? 'text-[#B91C1C]'
                              : 'text-[#0369A1]'
                        }`}
                      >
                        {getEmailDeliveryStatusLabel(item.deliveryStatus)}
                      </span>
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[#475569]" dir="ltr">
                      {item.recipientEmail} · {item.createdAt.slice(0, 10)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
