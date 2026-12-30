/**
 * بوابة الطلبة العامة · العضوية والبطاقة الرقمية
 * أبرز الصادرات: PendingRejectedMembershipPanel
 */
import { RotateCcw } from 'lucide-react';
import type { FormEvent } from 'react';
import type { Committee, DepartmentName, UserProfile } from '../../types/itsu';
import { buildMembershipTimeline } from '../../utils/management/membershipJourney';
import { MembershipJourneyTimeline } from './MembershipJourneyTimeline';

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
  const timelineSteps = buildMembershipTimeline(userProfile.membershipStatus, {
    rejectionReason: userProfile.rejectionReason,
    hasPhoto: Boolean(userProfile.photoDataUrl),
    cardDelivered: Boolean(userProfile.cardDelivered),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          بيانات طلب العضوية المسجل
        </h2>
        <span
          className={`text-xs font-semibold ${
            userProfile.membershipStatus === 'rejected' ||
            userProfile.membershipStatus === 'suspended'
              ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
              : 'text-[#0369A1] dark:text-[#38BDF8]'
          }`}
        >
          {userProfile.membershipStatus === 'rejected'
            ? 'يحتاج تعديل وإعادة تقديم'
            : userProfile.membershipStatus === 'suspended'
              ? 'حساب موقوف مؤقتاً'
              : 'قيد المراجعة'}
        </span>
      </div>

      <MembershipJourneyTimeline
        steps={timelineSteps}
        ariaLabel="مراحل مراجعة واعتماد طلب العضوية"
      />

      {userProfile.membershipStatus === 'rejected' && (
        <div className="p-4 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5] space-y-2.5">
          <div className="font-bold">تم تسجيل ملاحظات من لجنة العضوية على طلبك</div>
          {userProfile.rejectionReason && (
            <p className="leading-relaxed">ملاحظات المراجعة: {userProfile.rejectionReason}</p>
          )}
          {!resubmitMode && (
            <button
              type="button"
              onClick={onOpenResubmitForm}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تعديل البيانات وإعادة تقديم الطلب</span>
            </button>
          )}
        </div>
      )}

      {resubmitSuccess && (
        <div role="status" className="p-3.5 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs font-medium text-[#047857] dark:text-[#6EE7B7]">
          {resubmitSuccess}
        </div>
      )}

      {userProfile.membershipStatus === 'rejected' && resubmitMode ? (
        <form onSubmit={onSubmitResubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
          {resubmitError && (
            <div role="alert" className="sm:col-span-2 p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
              {resubmitError}
            </div>
          )}
          <div className="sm:col-span-2">
            <label htmlFor="resub-name" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              الاسم الكامل
            </label>
            <input
              id="resub-name"
              type="text"
              value={resubmitFullName}
              onChange={(e) => setResubmitFullName(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="resub-sid" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              رقم القيد الجامعي
            </label>
            <input
              id="resub-sid"
              type="text"
              value={resubmitStudentId}
              onChange={(e) => setResubmitStudentId(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="resub-dept" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              القسم العلمي
            </label>
            <select
              id="resub-dept"
              value={resubmitDepartment}
              onChange={(e) => setResubmitDepartment(e.target.value as DepartmentName)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm bg-white"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="resub-sem" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              الفصل الدراسي
            </label>
            <input
              id="resub-sem"
              type="text"
              value={resubmitSemester}
              onChange={(e) => setResubmitSemester(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="resub-phone" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              رقم الهاتف (اختياري)
            </label>
            <input
              id="resub-phone"
              type="tel"
              dir="ltr"
              value={resubmitPhone}
              onChange={(e) => setResubmitPhone(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm font-mono-tabular text-right"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="resub-committee" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              اللجنة التطوعية المفضلة (اختياري)
            </label>
            <select
              id="resub-committee"
              value={resubmitCommitteeInterest}
              onChange={(e) => setResubmitCommitteeInterest(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm bg-white"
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
              className="px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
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
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            <dt className="text-[#475569] dark:text-[#94A3B8] mb-1">الاسم الكامل</dt>
            <dd className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{userProfile.fullName}</dd>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            <dt className="text-[#475569] dark:text-[#94A3B8] mb-1">اسم المستخدم</dt>
            <dd className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]" dir="ltr">
              @{userProfile.username || '—'}
            </dd>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            <dt className="text-[#475569] dark:text-[#94A3B8] mb-1">رقم القيد الجامعي</dt>
            <dd className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {userProfile.studentId}
            </dd>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
            <dt className="text-[#475569] dark:text-[#94A3B8] mb-1">القسم والفصل</dt>
            <dd className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {userProfile.department} · {userProfile.semester}
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}
