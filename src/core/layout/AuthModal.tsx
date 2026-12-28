/**
 * الأساس المشترك · الهيكل والتنقل العام
 * أبرز الصادرات: AuthModal
 */
import {
  Eye,
  EyeOff,
  FilePlus2,
  IdCard,
  KeyRound,
  Lock,
  MailCheck,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import {
  claimPresidentWithSecretKey,
  sendPasswordResetForIdentifier,
  signInWithUsernameOrEmail,
  submitAcademicInitiativeApplication,
} from '../services/itsuService';
import type { Initiative, InitiativePass } from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { normalizeStudentId, validateInitiativeApplicationInput } from '../../utils/rbac/rbac';
import { useConfirm } from '../ui/ConfirmDialog';
import { ItsuMark } from '../ui/ItsuBrand';

interface AuthModalProps {
  isOpen: boolean;
  initialTab?: AuthTab;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onNavigateToMembership: () => void;
  onNavigateToSupport?: () => void;
  onAcademicIdSignIn: (studentId: string) => Promise<InitiativePass[]>;
  initiatives?: Initiative[];
  userUid: string | null;
  userName: string | null;
  authLoading: boolean;
}

type AuthTab = 'member' | 'academic' | 'new_initiative' | 'support_tracker' | 'emergency';

const ACADEMIC_THROTTLE_STORAGE_KEY = 'itsu_academic_lookup_throttle_v1';

const VALID_AUTH_TABS = new Set<AuthTab>([
  'member',
  'academic',
  'new_initiative',
  'support_tracker',
  'emergency',
]);

export function AuthModal({
  isOpen,
  initialTab,
  onClose,
  onGoogleSignIn,
  onNavigateToMembership,
  onNavigateToSupport,
  onAcademicIdSignIn,
  initiatives = [],
  userUid,
  userName,
  authLoading,
}: AuthModalProps) {
  const confirm = useConfirm();
  const [tab, setTab] = useState<AuthTab>(
    typeof initialTab === 'string' && VALID_AUTH_TABS.has(initialTab) ? initialTab : 'member'
  );

  useEffect(() => {
    if (isOpen) {
      setTab(
        typeof initialTab === 'string' && VALID_AUTH_TABS.has(initialTab) ? initialTab : 'member'
      );
    }
  }, [isOpen, initialTab]);

  // Member credentials + password reset
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSuccessEmail, setResetSuccessEmail] = useState<string | null>(null);
  const [resetCooldown, setResetCooldown] = useState(0);

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResetCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resetCooldown]);

  // Academic-ID-only Initiative entry
  const [academicIdInput, setAcademicIdInput] = useState('');

  // New Initiative Application ('طلب جديد') without username/password
  const openInitiatives = useMemo(
    () => initiatives.filter((i) => i.status === 'open'),
    [initiatives]
  );
  const [selectedInitiativeId, setSelectedInitiativeId] = useState('');
  const [newAppName, setNewAppName] = useState('');
  const [newAppStudentId, setNewAppStudentId] = useState('');
  const [newAppPhone, setNewAppPhone] = useState('');
  const [newAppEmail, setNewAppEmail] = useState('');
  const [newAppResponses, setNewAppResponses] = useState<Record<string, string>>({});

  // Emergency President recovery
  const [emergencyPassphrase, setEmergencyPassphrase] = useState('');
  const [showEmergencySecret, setShowEmergencySecret] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const modalCardRef = useRef<HTMLDivElement>(null);

  useAccessibleDialog(isOpen, modalCardRef, onClose);

  useEffect(() => {
    if (
      openInitiatives.length > 0 &&
      !openInitiatives.some((i) => i.id === selectedInitiativeId)
    ) {
      setSelectedInitiativeId(openInitiatives[0].id);
      setNewAppResponses({});
    }
  }, [openInitiatives, selectedInitiativeId]);

  const selectedOpenInitiative =
    openInitiatives.find((i) => i.id === selectedInitiativeId) ?? openInitiatives[0] ?? null;

  if (!isOpen) return null;

  const resetMessages = () => {
    setError(null);
    setSuccessMsg(null);
    setResetSuccessEmail(null);
  };

  const handleCredentialsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!identifier.trim()) {
      setError('يرجى إدخال اسم المستخدم أو البريد الإلكتروني.');
      return;
    }

    if (resetMode) {
      if (resetCooldown > 0) {
        setError(`يرجى الانتظار ${resetCooldown} ثانية قبل إعادة إرسال رابط الاستعادة.`);
        return;
      }
      const trimmedId = identifier.trim();
      if (trimmedId.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedId)) {
        setError('صيغة البريد الإلكتروني غير صالحة؛ يرجى كتابة بريد صحيح.');
        return;
      }
      setSubmitting(true);
      try {
        const sentTo = await sendPasswordResetForIdentifier(trimmedId);
        setResetSuccessEmail(sentTo);
        setResetCooldown(60);
      } catch (err) {
        setError(formatFirestoreUiError(err, 'تعذر إرسال رابط استعادة الرمز السري.'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setError('يرجى إدخال الرمز السري.');
      return;
    }
    setSubmitting(true);
    try {
      await signInWithUsernameOrEmail(identifier, password);
      setIdentifier('');
      setPassword('');
      onClose();
    } catch (err) {
      setError(formatFirestoreUiError(err, 'تعذر تسجيل الدخول.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcademicSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    try {
      const rawThrottle = window.sessionStorage.getItem(ACADEMIC_THROTTLE_STORAGE_KEY);
      if (rawThrottle) {
        const parsed = JSON.parse(rawThrottle) as { count?: number; lockedUntil?: number };
        if (parsed.lockedUntil && Date.now() < parsed.lockedUntil) {
          const secs = Math.max(1, Math.ceil((parsed.lockedUntil - Date.now()) / 1000));
          setError(`تم تقييد البحث مؤقتاً لكثرة المحاولات؛ يرجى الانتظار ${secs} ثانية.`);
          return;
        }
      }
    } catch {
      // Ignore storage errors
    }

    const norm = normalizeStudentId(academicIdInput);
    if (norm.length < 4 || norm.length > 24) {
      setError('يرجى إدخال رقم القيد / الرقم الأكاديمي الصحيح (4 إلى 24 خانة).');
      return;
    }
    setSubmitting(true);
    try {
      const passes = await onAcademicIdSignIn(norm);
      try {
        if (passes.length === 0) {
          const rawThrottle = window.sessionStorage.getItem(ACADEMIC_THROTTLE_STORAGE_KEY);
          const prev = rawThrottle ? (JSON.parse(rawThrottle) as { count?: number }) : {};
          const nextCount = (prev.count ?? 0) + 1;
          window.sessionStorage.setItem(
            ACADEMIC_THROTTLE_STORAGE_KEY,
            JSON.stringify({
              count: nextCount >= 5 ? 0 : nextCount,
              lockedUntil: nextCount >= 5 ? Date.now() + 30_000 : 0,
            })
          );
        } else {
          window.sessionStorage.removeItem(ACADEMIC_THROTTLE_STORAGE_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      setAcademicIdInput('');
      onClose();
    } catch (err) {
      setError(formatFirestoreUiError(err, 'تعذر التحقق من الرقم الأكاديمي.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewInitiativeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!selectedOpenInitiative) {
      setError('لا توجد مبادرات مفتوحة للتقديم حالياً.');
      return;
    }
    const validationErr = validateInitiativeApplicationInput(
      {
        applicantName: newAppName,
        studentId: newAppStudentId,
        phone: newAppPhone,
        applicantEmail: newAppEmail,
        responses: newAppResponses,
      },
      selectedOpenInitiative
    );
    if (validationErr) {
      setError(validationErr);
      return;
    }

    const normSid = normalizeStudentId(newAppStudentId);
    const confirmed = await confirm({
      title: 'تأكيد إرسال طلب مبادرة جديد',
      message: `هل تريد إرسال طلبك للمشاركة في «${selectedOpenInitiative.title}» برقم القيد ${normSid}؟ يمكنك متابعة طلبك لاحقاً برقَم القيد فقط.`,
      confirmLabel: 'تأكيد وإرسال الطلب',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await submitAcademicInitiativeApplication({
        initiative: selectedOpenInitiative,
        applicantUid: userUid,
        applicantName: newAppName,
        phone: newAppPhone,
        ...(newAppEmail.trim() ? { applicantEmail: newAppEmail.trim() } : {}),
        studentId: normSid,
        responses: newAppResponses,
      });
      await onAcademicIdSignIn(normSid);
      setNewAppName('');
      setNewAppStudentId('');
      setNewAppPhone('');
      setNewAppEmail('');
      setNewAppResponses({});
      onClose();
    } catch (err) {
      setError(formatFirestoreUiError(err, 'تعذر إرسال طلب المشاركة في المبادرة.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmergencySubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!userUid) {
      setError('يجب تسجيل الدخول أولاً بحسابك الجامعي أو Google قبل تفعيل استرداد الرئاسة الطارئ.');
      return;
    }
    if (emergencyPassphrase.trim().length < 8) {
      setError('عبارة الاسترداد السرية يجب أن تكون 8 خانات على الأقل.');
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد استرداد صلاحية رئيس الاتحاد',
      message: 'سيتم التحقق من رمز الاسترداد السري وترقية حسابك الحالي إلى «رئيس الاتحاد / المشرف العام». هل تريد المتابعة؟',
      confirmLabel: 'تحقق وترقية الحساب',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await claimPresidentWithSecretKey({
        uid: userUid,
        displayName: userName,
        passphrase: emergencyPassphrase,
      });
      setEmergencyPassphrase('');
      setSuccessMsg('تم التحقق من الرمز السري ومنحك صلاحيات رئيس الاتحاد بنجاح.');
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setError(formatFirestoreUiError(err, 'تعذر التحقق من رمز الاسترداد السري.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    resetMessages();
    try {
      await onGoogleSignIn();
      if (tab !== 'emergency') {
        onClose();
      }
    } catch (err) {
      setError(formatFirestoreUiError(err, 'تعذر تسجيل الدخول بحساب Google.'));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        ref={modalCardRef}
        tabIndex={-1}
        className="itsu-sheet-enter w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-xl pb-[env(safe-area-inset-bottom)] sm:pb-0 focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Tri-Brand Blended Gradient */}
        <div className="itsu-gradient-bg text-white">
          <div className="w-10 h-1 rounded-full bg-white/30 mx-auto mt-2.5 sm:hidden" aria-hidden="true" />
          <div className="px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ItsuMark theme="light" size={30} />
              <div>
                <h2 id="auth-modal-title" className="font-display text-base font-bold">
                  بوابة الدخول الموحدة لكل الخدمات · ITSU
                </h2>
                <p className="text-xs text-[#E2E8F0]">
                  دخول الأعضاء والمجلس، المشاركين برقم القيد، أو متابعة البلاغات السرية
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#E2E8F0] hover:text-white hover:bg-white/10 transition-colors"
              aria-label="إغلاق نافذة الدخول"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Clean 3-Path Unified Access Switcher */}
        <div
          role="tablist"
          aria-label="مسارات الدخول الموحدة"
          className="border-b border-[#E2E8F0] dark:border-[#203959] px-4 sm:px-5 flex items-center gap-x-5 overflow-x-auto itsu-hide-scrollbar bg-[#F8FAFC] dark:bg-[#102238] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'member' || tab === 'emergency'}
            onClick={() => {
              setTab('member');
              resetMessages();
            }}
            className={`min-h-[44px] inline-flex items-center gap-1.5 py-2.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === 'member' || tab === 'emergency'
                ? 'border-[#0284C7] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <UserCheck className="w-4 h-4 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>الأعضاء والمجلس</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'academic' || tab === 'new_initiative'}
            onClick={() => {
              setTab('academic');
              resetMessages();
            }}
            className={`min-h-[44px] inline-flex items-center gap-1.5 py-2.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === 'academic' || tab === 'new_initiative'
                ? 'border-[#059669] dark:border-[#34D399] text-[#0F172A] dark:text-[#F1F5F9]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <IdCard className="w-4 h-4 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
            <span>برقم القيد للمبادرات</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'support_tracker'}
            onClick={() => {
              setTab('support_tracker');
              resetMessages();
            }}
            className={`min-h-[44px] inline-flex items-center gap-1.5 py-2.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === 'support_tracker'
                ? 'border-[#0F172A] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#0F172A] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>متابعة بلاغ سري</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] leading-relaxed"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="p-3 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs font-medium text-[#047857] dark:text-[#6EE7B7] leading-relaxed"
            >
              {successMsg}
            </div>
          )}

          {resetSuccessEmail && (
            <div
              role="status"
              className="p-3.5 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs text-[#047857] dark:text-[#6EE7B7] space-y-1"
            >
              <div className="flex items-center gap-1.5 font-bold">
                <MailCheck className="w-4 h-4" aria-hidden="true" />
                <span>تم إرسال رابط استعادة الرمز السري</span>
              </div>
              <p className="leading-relaxed">
                راجع البريد الإلكتروني{' '}
                <span dir="ltr" className="font-mono-tabular font-semibold inline-block">
                  {resetSuccessEmail}
                </span>{' '}
                (بما في ذلك البريد غير الهام) لتعيين رمز سري جديد.
              </p>
            </div>
          )}

          {tab === 'member' && (
            <>
              <form onSubmit={handleCredentialsSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="auth-identifier"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                  >
                    اسم المستخدم أو البريد الإلكتروني
                  </label>
                  <input
                    id="auth-identifier"
                    type="text"
                    dir="ltr"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="username or student@fit.sebhau.edu.ly"
                    autoComplete="username"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>

                {!resetMode && (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]"
                      >
                        الرمز السري (كلمة المرور)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode(true);
                          resetMessages();
                        }}
                        className="min-h-[40px] px-1.5 -my-1 inline-flex items-center text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
                      >
                        نسيت الرمز السري؟
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        dir="ltr"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="current-password"
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] pl-11 pr-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute left-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
                        aria-label={showPassword ? 'إخفاء الرمز السري' : 'إظهار الرمز السري'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {resetMode ? (
                  <div className="space-y-2.5">
                    <p className="text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1] bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-lg px-3.5 py-2.5">
                      سنرسل رابط تعيين رمز سري جديد إلى بريدك المسجل. تفقد صندوق الوارد والرسائل غير المرغوب فيها، وإذا كنت مسجلاً عبر Google فلا تحتاج إلى رمز سري.
                    </p>
                    <button
                      type="submit"
                      disabled={submitting || authLoading || resetCooldown > 0}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0369A1] text-white text-sm font-semibold hover:bg-[#075985] disabled:opacity-60 font-mono-tabular transition-colors"
                    >
                      <MailCheck className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {submitting
                          ? 'جارٍ الإرسال...'
                          : resetCooldown > 0
                            ? `أعد الإرسال بعد ${resetCooldown} ث`
                            : 'إرسال رابط استعادة الرمز'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResetMode(false);
                        resetMessages();
                      }}
                      className="w-full min-h-[44px] py-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
                    >
                      العودة إلى تسجيل الدخول بالرمز السري
                    </button>
                  </div>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting || authLoading}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] disabled:opacity-60 transition-colors"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'جارٍ التحقق...' : 'دخول باسم المستخدم والرمز'}</span>
                  </button>
                )}
              </form>

              <div className="relative flex items-center justify-center">
                <span className="h-px bg-[#E2E8F0] dark:bg-[#203959] w-full" aria-hidden="true" />
                <span className="px-3 bg-white dark:bg-[#0E1C2F] text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] shrink-0">
                  أو عبر حساب Google
                </span>
                <span className="h-px bg-[#E2E8F0] dark:bg-[#203959] w-full" aria-hidden="true" />
              </div>

              <button
                type="button"
                onClick={() => void handleGoogleClick()}
                disabled={authLoading || submitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] text-sm font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#162D4A] disabled:opacity-60 transition-colors"
              >
                <Lock className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>{authLoading ? 'جارٍ الاتصال بـ Google...' : 'الدخول بحساب Google'}</span>
              </button>
            </>
          )}

          {tab === 'academic' && (
            <form onSubmit={handleAcademicSubmit} className="space-y-4" noValidate>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                للمشاركين في الدورات والمبادرات: أدخل{' '}
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">رقم القيد فقط</strong>{' '}
                لمتابعة طلبك وعرض بطاقة المشاركة وإشعارات الدورة بدون كلمة مرور.
              </div>

              <div>
                <label
                  htmlFor="auth-academic-id"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                >
                  رقم القيد / الرقم الأكاديمي
                </label>
                <input
                  id="auth-academic-id"
                  type="text"
                  dir="ltr"
                  value={academicIdInput}
                  onChange={(e) => setAcademicIdInput(e.target.value)}
                  placeholder="20241088"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#047857] focus:outline-2 focus:outline-[#047857]/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] disabled:opacity-60 transition-colors"
              >
                <IdCard className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'جارٍ البحث...' : 'دخول برقم القيد لمتابعة المبادرات'}</span>
              </button>

              <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-2 text-xs">
                <span className="text-[#475569] dark:text-[#94A3B8]">لم تقدّم على دورة بعد؟</span>
                <button
                  type="button"
                  onClick={() => {
                    setTab('new_initiative');
                    resetMessages();
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
                >
                  <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تقديم طلب جديد برقم القيد</span>
                </button>
              </div>
            </form>
          )}

          {tab === 'new_initiative' && (
            <form onSubmit={handleNewInitiativeSubmit} className="space-y-4" noValidate>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed flex flex-wrap items-center justify-between gap-2">
                <span>
                  قدّم مباشرة برقم القيد والاسم ورقم الهاتف دون كلمة مرور.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTab('academic');
                    resetMessages();
                  }}
                  className="font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline shrink-0"
                >
                  لدي طلب سابق (متابعة برقم القيد)
                </button>
              </div>

              {openInitiatives.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#FFFBEB] dark:bg-[#2E210A] border border-[#FDE68A] dark:border-[#78350F] text-xs text-[#92400E] dark:text-[#FDE68A] leading-relaxed space-y-2.5">
                  <p>
                    لا توجد مبادرات أو دورات مفتوحة للتقديم حالياً. يمكنك مراجعة جدول المبادرات أو متابعة طلبك السابق برقم القيد.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('academic');
                      resetMessages();
                    }}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#047857] dark:text-[#34D399] hover:underline"
                  >
                    <IdCard className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>العودة للدخول برقم القيد</span>
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="new-app-initiative"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                    >
                      اختر المبادرة أو الدورة المفتوحة
                    </label>
                    <select
                      id="new-app-initiative"
                      value={selectedOpenInitiative?.id ?? ''}
                      onChange={(e) => {
                        setSelectedInitiativeId(e.target.value);
                        setNewAppResponses({});
                      }}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    >
                      {openInitiatives.map((ini) => (
                        <option key={ini.id} value={ini.id}>
                          {ini.title} — {ini.category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="new-app-name"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                    >
                      الاسم الرباعي الكامل *
                    </label>
                    <input
                      id="new-app-name"
                      type="text"
                      value={newAppName}
                      onChange={(e) => setNewAppName(e.target.value)}
                      placeholder="الاسم الرباعي كما في السجل الجامعي"
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="new-app-sid"
                        className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                      >
                        رقم القيد / الرقم الأكاديمي *
                      </label>
                      <input
                        id="new-app-sid"
                        type="text"
                        dir="ltr"
                        value={newAppStudentId}
                        onChange={(e) => setNewAppStudentId(e.target.value)}
                        placeholder="20241088"
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="new-app-phone"
                        className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                      >
                        رقم الهاتف (واتساب) *
                      </label>
                      <input
                        id="new-app-phone"
                        type="tel"
                        dir="ltr"
                        value={newAppPhone}
                        onChange={(e) => setNewAppPhone(e.target.value)}
                        placeholder="0912345678"
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="new-app-email"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                    >
                      البريد الإلكتروني (اختياري)
                    </label>
                    <input
                      id="new-app-email"
                      type="email"
                      dir="ltr"
                      value={newAppEmail}
                      onChange={(e) => setNewAppEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                  </div>

                  {selectedOpenInitiative && selectedOpenInitiative.formFields.length > 0 && (
                    <div className="space-y-3 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                      {selectedOpenInitiative.formFields.map((field) => {
                        const fieldId = `auth-new-field-${field.id}`;
                        const val = newAppResponses[field.id] ?? '';
                        return (
                          <div key={field.id}>
                            <label
                              htmlFor={fieldId}
                              className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                            >
                              {field.label} {field.required ? '*' : '(اختياري)'}
                            </label>
                            {field.type === 'select' ? (
                              <select
                                id={fieldId}
                                value={val}
                                onChange={(e) =>
                                  setNewAppResponses((prev) => ({
                                    ...prev,
                                    [field.id]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                              >
                                <option value="">اختر...</option>
                                {(field.options ?? []).map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : field.type === 'textarea' ? (
                              <textarea
                                id={fieldId}
                                rows={2}
                                value={val}
                                onChange={(e) =>
                                  setNewAppResponses((prev) => ({
                                    ...prev,
                                    [field.id]: e.target.value,
                                  }))
                                }
                                placeholder={field.placeholder ?? ''}
                                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                              />
                            ) : (
                              <input
                                id={fieldId}
                                type={field.type === 'number' ? 'number' : 'text'}
                                value={val}
                                onChange={(e) =>
                                  setNewAppResponses((prev) => ({
                                    ...prev,
                                    [field.id]: e.target.value,
                                  }))
                                }
                                placeholder={field.placeholder ?? ''}
                                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg itsu-btn-growth-gradient text-white text-sm font-semibold disabled:opacity-60 transition-colors"
                  >
                    <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {submitting
                        ? 'جارٍ إرسال الطلب...'
                        : 'إرسال طلب المبادرة والمتابعة برقم القيد'}
                    </span>
                  </button>
                </>
              )}
            </form>
          )}

          {tab === 'support_tracker' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#CBD5E1] dark:border-[#244062] space-y-2.5 text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                <div className="flex items-center gap-2 font-bold text-[#0F172A] dark:text-[#F1F5F9] text-sm">
                  <ShieldCheck className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span>بوابة الشكاوى والمقترحات السرية (بدون حساب)</span>
                </div>
                <p>
                  حفاظاً على خصوصيتك التامة، تتم متابعة الشكاوى والرد عليها عبر{' '}
                  <strong className="text-[#0F172A] dark:text-[#F1F5F9]">رقم المتابعة + رمز التحقق السري</strong> الذي استلمته عند إرسال البلاغ، دون ربطها بأي حساب دخول.
                </p>
                <div className="pt-1 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateToSupport?.();
                    }}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg itsu-btn-sovereign-gradient text-white text-xs sm:text-sm font-semibold"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>الانتقال إلى متابعة البلاغ أو رفع شكوى جديدة</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'emergency' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg bg-[#FFFBEB] dark:bg-[#2E210A] border border-[#FDE68A] dark:border-[#78350F] text-xs text-[#92400E] dark:text-[#FDE68A] leading-relaxed flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  استعادة صلاحية الرئاسة: إذا فُقد الوصول لحساب الرئيس، يمكن لحساب موثوق مسجّل الدخول إدخال رمز الاسترداد المعتمد لاستلام صلاحيات رئيس الاتحاد.
                </span>
              </div>

              {!userUid ? (
                <div className="space-y-3">
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                    الخطوة 1: سجّل الدخول أولاً بحسابك في البوابة أو بحساب Google ثم أدخل رمز الاسترداد السري.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleGoogleClick()}
                    disabled={authLoading}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#162D4A]"
                  >
                    <Lock className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                    <span>{authLoading ? 'جارٍ الاتصال...' : 'تسجيل الدخول بحساب Google أولاً'}</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEmergencySubmit} className="space-y-4" noValidate>
                  <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    الحساب النشط حالياً: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{userName || userUid}</strong>
                  </div>
                  <div>
                    <label
                      htmlFor="emergency-secret-input"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                    >
                      رمز الاسترداد السري للطوارئ
                    </label>
                    <div className="relative">
                      <input
                        id="emergency-secret-input"
                        type={showEmergencySecret ? 'text' : 'password'}
                        dir="ltr"
                        value={emergencyPassphrase}
                        onChange={(e) => setEmergencyPassphrase(e.target.value)}
                        placeholder="أدخل عبارة الاسترداد السرية..."
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] pl-11 pr-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#B45309] focus:outline-2 focus:outline-[#B45309]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEmergencySecret((prev) => !prev)}
                        className="absolute left-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
                        aria-label={showEmergencySecret ? 'إخفاء الرمز' : 'إظهار الرمز'}
                      >
                        {showEmergencySecret ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg itsu-btn-sovereign-gradient text-white text-sm font-semibold disabled:opacity-60 transition-colors"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'جارٍ التحقق...' : 'تفعيل الاسترداد واستلام الصلاحيات'}</span>
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] space-y-1 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#475569] dark:text-[#94A3B8]">طالب جديد وتود الانتساب للاتحاد؟</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToMembership();
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تقديم طلب عضوية جديد</span>
              </button>
            </div>
            {tab === 'emergency' && (
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setTab('member');
                    resetMessages();
                  }}
                  className="min-h-[36px] inline-flex items-center text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:underline"
                >
                  العودة إلى دخول الأعضاء
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
