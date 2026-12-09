import { RotateCcw } from 'lucide-react';
import type { FormEvent } from 'react';
import type { Committee, DepartmentName, UserProfile } from '../../types/itsu';

interface PendingRejectedMembershipPanelProps {
  userProfile: UserProfile;
  departments: string[];
  activeCommittees: Committee[];
  resubmitMode: boolean;
  setResubmitMode: (v: boolean) => void;
  resubmitFullName: string;
  setResubmitFullName: (v: string) => void;
  resubmitStudentId: string;
  setResubmitStudentId: (v: string) => void;
  resubmitDepartment: DepartmentName;
  setResubmitDepartment: (v: DepartmentName) => void;
  resubmitSemester: string;
  setResubmitSemester: (v: string) => void;
  resubmitPhone: string;
  setResubmitPhone: (v: string) => void;
  resubmitCommitteeInterest: string;
  setResubmitCommitteeInterest: (v: string) => void;
  resubmitError: string | null;
  resubmitSuccess: string | null;
  submitting: boolean;
  onOpenResubmitForm: () => void;
  onSubmitResubmit: (e: FormEvent) => void;
}

export function PendingRejectedMembershipPanel({
  userProfile,
  departments,
  activeCommittees,
  resubmitMode,
  setResubmitMode,
  resubmitFullName,
  setResubmitFullName,
  resubmitStudentId,
  setResubmitStudentId,
  resubmitDepartment,
  setResubmitDepartment,
  resubmitSemester,
  setResubmitSemester,
  resubmitPhone,
  setResubmitPhone,
  resubmitCommitteeInterest,
  setResubmitCommitteeInterest,
  resubmitError,
  resubmitSuccess,
  submitting,
  onOpenResubmitForm,
  onSubmitResubmit,
}: PendingRejectedMembershipPanelProps) {
  return (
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
              onClick={onOpenResubmitForm}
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
        <form onSubmit={onSubmitResubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0]">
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
  );
}
