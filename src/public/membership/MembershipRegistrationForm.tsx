/**
 * بوابة الطلبة العامة · العضوية والبطاقة الرقمية
 * أبرز الصادرات: MembershipRegistrationForm
 */
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import type { Committee, DepartmentName } from '../../types/itsu';
import { UNION_BYLAWS_ITEMS } from '../../utils/rbac/rbac';

interface MembershipRegistrationFormProps {
  userUid: string | null;
  userEmail: string | null;
  preselectedCommitteeName: string | null;
  onClearPreselectedCommittee?: () => void;
  onRequireAuth: () => void;
  formStep: 1 | 2;
  setFormStep: (step: 1 | 2) => void;
  fullName: string;
  setFullName: (v: string) => void;
  effectiveEmail: string;
  setEmail: (v: string) => void;
  username: string;
  setUsername: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  showPassword: boolean;
  setShowPassword: (fn: (prev: boolean) => boolean) => void;
  studentId: string;
  setStudentId: (v: string) => void;
  department: DepartmentName;
  setDepartment: (v: DepartmentName) => void;
  semester: string;
  setSemester: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  committeeInterest: string;
  setCommitteeInterest: (v: string) => void;
  showGuideAccordion: boolean;
  setShowGuideAccordion: (fn: (prev: boolean) => boolean) => void;
  departments: string[];
  activeCommittees: Committee[];
  isClosedForNewApplicants: boolean;
  membershipClosedReason?: string;
  formError: string | null;
  setFormError: (err: string | null) => void;
  formSuccess: string | null;
  submitting: boolean;
  onAdvanceToStepTwo: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function MembershipRegistrationForm({
  userUid,
  userEmail,
  preselectedCommitteeName,
  onClearPreselectedCommittee,
  onRequireAuth,
  formStep,
  setFormStep,
  fullName,
  setFullName,
  effectiveEmail,
  setEmail,
  username,
  setUsername,
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  showPassword,
  setShowPassword,
  studentId,
  setStudentId,
  department,
  setDepartment,
  semester,
  setSemester,
  phone,
  setPhone,
  committeeInterest,
  setCommitteeInterest,
  showGuideAccordion,
  setShowGuideAccordion,
  departments,
  activeCommittees,
  isClosedForNewApplicants,
  membershipClosedReason,
  formError,
  setFormError,
  formSuccess,
  submitting,
  onAdvanceToStepTwo,
  onSubmit,
}: MembershipRegistrationFormProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          بيانات العضوية والدخول
        </h2>
        {!userUid && (
          <button
            type="button"
            onClick={onRequireAuth}
            className="min-h-[40px] px-2 -my-1.5 inline-flex items-center text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
          >
            لديك حساب مسجل؟ تسجيل الدخول
          </button>
        )}
      </div>

      {preselectedCommitteeName && (
        <div
          role="status"
          className="p-3 rounded-lg bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] text-xs text-[#0369A1] dark:text-[#7DD3FC] flex items-center justify-between gap-3"
        >
          <span>
            تم اختيار اللجنة التطوعية تلقائياً:{' '}
            <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{preselectedCommitteeName}</strong>
          </span>
          {onClearPreselectedCommittee && (
            <button
              type="button"
              onClick={onClearPreselectedCommittee}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[#E0F2FE] dark:hover:bg-[#133856] text-[#0369A1] dark:text-[#7DD3FC]"
              aria-label="إلغاء تثبيت اللجنة المختارة"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <div aria-label="خطوات استمارة العضوية" className="grid grid-cols-2 gap-2.5 text-xs">
        <button
          type="button"
          onClick={() => {
            setFormStep(1);
            setFormError(null);
          }}
          className={`min-h-[56px] p-3 rounded-lg border text-right transition-colors ${
            formStep === 1
              ? 'border-[#0284C7] dark:border-[#38BDF8] bg-[#F0F9FF] dark:bg-[#0C263B] text-[#0F172A] dark:text-[#F1F5F9]'
              : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
          }`}
        >
          <div className="font-bold flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
            <span>1. البيانات الأكاديمية</span>
          </div>
          <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">الاسم، القيد، القسم، اللجنة</div>
        </button>
        <button
          type="button"
          onClick={() => {
            if (formStep === 1) {
              onAdvanceToStepTwo();
            }
          }}
          className={`min-h-[56px] p-3 rounded-lg border text-right transition-colors ${
            formStep === 2
              ? 'border-[#0284C7] dark:border-[#38BDF8] bg-[#F0F9FF] dark:bg-[#0C263B] text-[#0F172A] dark:text-[#F1F5F9]'
              : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
          }`}
        >
          <div className="font-bold flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>2. الحساب والإرسال</span>
          </div>
          <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">البريد، اسم المستخدم، التأكيد</div>
        </button>
      </div>

      {isClosedForNewApplicants && (
        <div
          role="status"
          className="p-4 rounded-lg bg-[#FFFBEB] dark:bg-[#2E210A] border border-[#FDE68A] dark:border-[#78350F] text-xs text-[#92400E] dark:text-[#FDE68A] space-y-1.5"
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
          className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]"
        >
          {formError}
        </div>
      )}

      {formSuccess && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs font-medium text-[#047857] dark:text-[#6EE7B7]"
        >
          {formSuccess}
        </div>
      )}

      <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4" noValidate>
        {formStep === 1 ? (
          <>
            <div className="sm:col-span-2">
              <label htmlFor="mem-fullname" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                الاسم الكامل للطالب
              </label>
              <input
                id="mem-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: الاسم الثلاثي أو الرباعي"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div>
              <label htmlFor="mem-sid" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                رقم القيد الجامعي
              </label>
              <input
                id="mem-sid"
                type="text"
                dir="ltr"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="20241088"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div>
              <label htmlFor="mem-dept" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                القسم العلمي
              </label>
              <select
                id="mem-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value as DepartmentName)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="mem-sem" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                الفصل الدراسي
              </label>
              <input
                id="mem-sem"
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="مثال: الفصل الرابع"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div>
              <label htmlFor="mem-phone" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                رقم الهاتف (اختياري)
              </label>
              <input
                id="mem-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="091XXXXXXX"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="mem-committee" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                اختيار اللجنة التطوعية المفضلة (اختياري)
              </label>
              <select
                id="mem-committee"
                value={committeeInterest}
                onChange={(e) => setCommitteeInterest(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              >
                <option value="">دون تفضيل محدد (تتولى الإدارة التوزيع)</option>
                {activeCommittees.map((comm) => (
                  <option key={comm.id} value={comm.name}>
                    {comm.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 border border-[#E2E8F0] dark:border-[#203959] rounded-lg bg-[#F8FAFC] dark:bg-[#102238]">
              <button
                type="button"
                onClick={() => setShowGuideAccordion((prev) => !prev)}
                aria-expanded={showGuideAccordion}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9]/70 dark:hover:bg-[#13253E] rounded-lg transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span>شروط الانتساب واللوائح ودليل اللجان قبل التقديم</span>
                </span>
                {showGuideAccordion ? (
                  <ChevronUp className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
                )}
              </button>

              {showGuideAccordion && (
                <div className="px-4 pb-4 pt-2 border-t border-[#E2E8F0] dark:border-[#203959] space-y-4 text-xs text-[#475569] dark:text-[#CBD5E1]">
                  <div className="space-y-2">
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">ضوابط وشروط الانتساب والاعتماد:</div>
                    <ul className="space-y-1.5 list-disc pr-4 leading-relaxed">
                      {UNION_BYLAWS_ITEMS.map((item) => (
                        <li key={item.title}>
                          <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{item.title}:</strong> {item.details}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {activeCommittees.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">اللجان المتاحة داخل الاتحاد:</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {activeCommittees.map((comm) => (
                          <div key={comm.id} className="p-2.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959]">
                            <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{comm.name}</div>
                            <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5 line-clamp-2">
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

            <div className="sm:col-span-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
                الخطوة 1 من 2 · لن يُطلب منك رفع صورة الآن.
              </span>
              <button
                type="button"
                disabled={isClosedForNewApplicants}
                onClick={onAdvanceToStepTwo}
                className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <span>{isClosedForNewApplicants ? 'باب التسجيل مغلق' : 'المتابعة لبيانات الحساب'}</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="sm:col-span-2 p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5 text-[#475569] dark:text-[#CBD5E1]">
                <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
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
                className="min-h-[40px] px-2 -my-1.5 inline-flex items-center gap-1 font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تعديل البيانات</span>
              </button>
            </div>

            <div>
              <label htmlFor="mem-email" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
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
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm font-mono-tabular text-left disabled:bg-[#F8FAFC] dark:disabled:bg-[#13253E] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div>
              <label htmlFor="mem-username" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                {userUid ? 'اسم المستخدم (اختياري لحساب Google)' : 'اسم المستخدم (بالإنجليزية للدخول)'}
              </label>
              <input
                id="mem-username"
                type="text"
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="student_2026"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            {!userUid && (
              <>
                <div>
                  <label htmlFor="mem-pass" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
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
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] pl-12 pr-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute left-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-md text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
                      aria-label={showPassword ? 'إخفاء الرمز' : 'إظهار الرمز'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="mem-pass-confirm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                    تأكيد الرمز السري
                  </label>
                  <input
                    id="mem-pass-confirm"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2 p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
              تُرفع الصورة الشخصية ويصدر رقم البطاقة الرسمي بعد موافقة لجنة العضويات على طلبك.
            </div>

            <div className="sm:col-span-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setFormStep(1);
                  setFormError(null);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#17304E] transition-colors"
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
  );
}
