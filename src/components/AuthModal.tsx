import {
  Eye,
  EyeOff,
  FilePlus2,
  IdCard,
  KeyRound,
  Lock,
  MailCheck,
  ShieldAlert,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  claimPresidentWithSecretKey,
  sendPasswordResetForIdentifier,
  signInWithUsernameOrEmail,
  submitAcademicInitiativeApplication,
} from '../services/itsuService';
import type { Initiative, InitiativePass } from '../types/itsu';
import { normalizeStudentId, validateInitiativeApplicationInput } from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';
import { ItsuMark } from './ItsuBrand';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onNavigateToMembership: () => void;
  onAcademicIdSignIn: (studentId: string) => Promise<InitiativePass[]>;
  initiatives?: Initiative[];
  userUid: string | null;
  userName: string | null;
  authLoading: boolean;
}

type AuthTab = 'member' | 'academic' | 'new_initiative' | 'emergency';

export function AuthModal({
  isOpen,
  onClose,
  onGoogleSignIn,
  onNavigateToMembership,
  onAcademicIdSignIn,
  initiatives = [],
  userUid,
  userName,
  authLoading,
}: AuthModalProps) {
  const confirm = useConfirm();
  const [tab, setTab] = useState<AuthTab>('member');

  // Member credentials + password reset
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSuccessEmail, setResetSuccessEmail] = useState<string | null>(null);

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

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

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
      setSubmitting(true);
      try {
        const sentTo = await sendPasswordResetForIdentifier(identifier);
        setResetSuccessEmail(sentTo);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر إرسال رابط استعادة الرمز السري.');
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
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcademicSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    const norm = normalizeStudentId(academicIdInput);
    if (norm.length < 4 || norm.length > 24) {
      setError('يرجى إدخال رقم القيد / الرقم الأكاديمي الصحيح (4 إلى 24 خانة).');
      return;
    }
    setSubmitting(true);
    try {
      await onAcademicIdSignIn(norm);
      setAcademicIdInput('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر التحقق من الرقم الأكاديمي.');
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
      setError(err instanceof Error ? err.message : 'تعذر إرسال طلب المشاركة في المبادرة.');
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
      setError(err instanceof Error ? err.message : 'تعذر التحقق من رمز الاسترداد السري.');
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
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول بحساب Google.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] flex flex-col bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-5 bg-[#0F172A] text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ItsuMark theme="light" size={32} />
            <div>
              <h2 id="auth-modal-title" className="font-display text-base font-bold">
                بوابة الدخول الموحدة · ITSU
              </h2>
              <p className="text-xs text-slate-300">
                دخول الأعضاء، المتقدمين للمبادرات بالرقم الأكاديمي، والاسترداد الطارئ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="إغلاق نافذة الدخول"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="border-b border-[#E2E8F0] px-5 flex flex-wrap items-center gap-x-5 gap-y-1 bg-[#F8FAFC]">
          <button
            type="button"
            onClick={() => {
              setTab('member');
              resetMessages();
            }}
            className={`py-3 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === 'member'
                ? 'border-[#0284C7] text-[#0F172A]'
                : 'border-transparent text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            دخول الأعضاء
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('academic');
              resetMessages();
            }}
            className={`py-3 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === 'academic'
                ? 'border-[#0284C7] text-[#0F172A]'
                : 'border-transparent text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            برقم القيد
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('new_initiative');
              resetMessages();
            }}
            className={`py-3 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === 'new_initiative'
                ? 'border-[#0284C7] text-[#0F172A]'
                : 'border-transparent text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            طلب جديد
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('emergency');
              resetMessages();
            }}
            className={`py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === 'emergency'
                ? 'border-[#B45309] text-[#0F172A]'
                : 'border-transparent text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            استرداد طارئ
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C] leading-relaxed"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#047857] leading-relaxed"
            >
              {successMsg}
            </div>
          )}

          {resetSuccessEmail && (
            <div
              role="status"
              className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857] space-y-1"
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
                    className="block text-xs font-semibold text-[#0F172A] mb-1.5"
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
                    className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>

                {!resetMode && (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-[#0F172A]"
                      >
                        الرمز السري (كلمة المرور)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode(true);
                          resetMessages();
                        }}
                        className="text-[11px] font-semibold text-[#0369A1] hover:underline"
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
                        className="w-full rounded-lg border border-[#CBD5E1] pl-10 pr-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-[#475569] hover:text-[#0F172A]"
                        aria-label={showPassword ? 'إخفاء الرمز السري' : 'إظهار الرمز السري'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {resetMode ? (
                  <div className="space-y-2.5">
                    <button
                      type="submit"
                      disabled={submitting || authLoading}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0369A1] text-white text-sm font-semibold hover:bg-[#075985] disabled:opacity-60 transition-colors"
                    >
                      <MailCheck className="w-4 h-4" aria-hidden="true" />
                      <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال رابط استعادة الرمز'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResetMode(false);
                        resetMessages();
                      }}
                      className="w-full py-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
                    >
                      العودة إلى تسجيل الدخول بالرمز السري
                    </button>
                  </div>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting || authLoading}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] disabled:opacity-60 transition-colors"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'جارٍ التحقق...' : 'دخول باسم المستخدم والرمز'}</span>
                  </button>
                )}
              </form>

              <div className="relative flex items-center justify-center">
                <span className="h-px bg-[#E2E8F0] w-full" aria-hidden="true" />
                <span className="px-3 bg-white text-[11px] font-medium text-[#475569] shrink-0">
                  أو للمجلس والحسابات المربوطة
                </span>
                <span className="h-px bg-[#E2E8F0] w-full" aria-hidden="true" />
              </div>

              <button
                type="button"
                onClick={() => void handleGoogleClick()}
                disabled={authLoading || submitting}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-sm font-semibold hover:bg-[#F8FAFC] disabled:opacity-60 transition-colors"
              >
                <Lock className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                <span>{authLoading ? 'جارٍ الاتصال بـ Google...' : 'الدخول بحساب Google'}</span>
              </button>
            </>
          )}

          {tab === 'academic' && (
            <form onSubmit={handleAcademicSubmit} className="space-y-4" noValidate>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#475569] leading-relaxed">
                للمتقدمين والمشاركين في المبادرات والدورات التدريبية: أدخل{' '}
                <strong className="text-[#0F172A]">رقم القيد / الرقم الأكاديمي فقط</strong>{' '}
                للمتابعة وعرض بطاقة المشارك وإشعارات المبادرة دون الحاجة لاسم مستخدم أو رمز سري.
              </div>

              <div>
                <label
                  htmlFor="auth-academic-id"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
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
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#047857] focus:outline-2 focus:outline-[#047857]/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] disabled:opacity-60 transition-colors"
              >
                <IdCard className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'جارٍ البحث...' : 'دخول برقم القيد لمتابعة المبادرات'}</span>
              </button>
            </form>
          )}

          {tab === 'new_initiative' && (
            <form onSubmit={handleNewInitiativeSubmit} className="space-y-4" noValidate>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#475569] leading-relaxed">
                لغير الأعضاء: قدّم طلبك مباشرة لأي مبادرة أو دورة مفتوحة بدون اسم مستخدم أو رمز سري — فقط{' '}
                <strong className="text-[#0F172A]">الاسم الرباعي، رقم القيد، ورقم الهاتف</strong>، وبعد الإرسال تُفتح لك جلسة المتابعة برقم القيد فوراً.
              </div>

              {openInitiatives.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] leading-relaxed space-y-2.5">
                  <p>
                    لا توجد مبادرات أو دورات مفتوحة للتقديم حالياً. يمكنك مراجعة جدول المبادرات أو متابعة طلبك السابق برقم القيد.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('academic');
                      resetMessages();
                    }}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#047857] hover:underline"
                  >
                    <IdCard className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>الانتقال إلى الدخول برقم القيد</span>
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="new-app-initiative"
                      className="block text-xs font-semibold text-[#0F172A] mb-1.5"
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
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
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
                      className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                    >
                      الاسم الرباعي الكامل *
                    </label>
                    <input
                      id="new-app-name"
                      type="text"
                      value={newAppName}
                      onChange={(e) => setNewAppName(e.target.value)}
                      placeholder="الاسم الرباعي كما في السجل الجامعي"
                      className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="new-app-sid"
                        className="block text-xs font-semibold text-[#0F172A] mb-1.5"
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
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="new-app-phone"
                        className="block text-xs font-semibold text-[#0F172A] mb-1.5"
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
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="new-app-email"
                      className="block text-xs font-semibold text-[#0F172A] mb-1.5"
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
                      className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                  </div>

                  {selectedOpenInitiative && selectedOpenInitiative.formFields.length > 0 && (
                    <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
                      {selectedOpenInitiative.formFields.map((field) => {
                        const fieldId = `auth-new-field-${field.id}`;
                        const val = newAppResponses[field.id] ?? '';
                        return (
                          <div key={field.id}>
                            <label
                              htmlFor={fieldId}
                              className="block text-xs font-semibold text-[#0F172A] mb-1.5"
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
                                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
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
                                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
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
                                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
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
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-semibold hover:bg-[#0369A1] disabled:opacity-60 transition-colors"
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

          {tab === 'emergency' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] leading-relaxed flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  بروتوكول الاسترداد السري للرئاسة: إذا فُقد الوصول لحساب الرئيس، يمكن لحساب موثوق مسجل الدخول إدخال رمز الاسترداد السري المعتمد لاستلام كامل صلاحيات رئيس الاتحاد فوراً.
                </span>
              </div>

              {!userUid ? (
                <div className="space-y-3">
                  <p className="text-xs text-[#475569]">
                    الخطوة 1: سجّل الدخول أولاً بحسابك في البوابة أو بحساب Google ثم أدخل رمز الاسترداد السري.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleGoogleClick()}
                    disabled={authLoading}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC]"
                  >
                    <Lock className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                    <span>{authLoading ? 'جارٍ الاتصال...' : 'تسجيل الدخول بحساب Google أولاً'}</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEmergencySubmit} className="space-y-4" noValidate>
                  <div className="text-xs text-[#475569]">
                    الحساب النشط حالياً: <strong className="text-[#0F172A]">{userName || userUid}</strong>
                  </div>
                  <div>
                    <label
                      htmlFor="emergency-secret-input"
                      className="block text-xs font-semibold text-[#0F172A] mb-1.5"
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
                        className="w-full rounded-lg border border-[#CBD5E1] pl-10 pr-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#B45309] focus:outline-2 focus:outline-[#B45309]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEmergencySecret((prev) => !prev)}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-[#475569] hover:text-[#0F172A]"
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
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'جارٍ التحقق...' : 'تفعيل الاسترداد واستلام الصلاحيات'}</span>
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-3 text-xs">
            <span className="text-[#475569]">طالب جديد وتود الانتساب للاتحاد؟</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateToMembership();
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-[#0369A1] hover:underline whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تقديم طلب عضوية جديد</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
