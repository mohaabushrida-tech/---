/**
 * بوابة الطلبة العامة · العضوية والبطاقة الرقمية
 * أبرز الصادرات: MemberDetailModal
 */
import { CheckCircle2, Mail, RefreshCw, ShieldAlert, Trash2, UserCheck, X, XCircle } from 'lucide-react';
import type {
  Committee,
  EmailNotificationRecord,
  MembershipStatus,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { getMembershipRowActions } from '../../utils/core/actionStates';
import { getEmailDeliveryStatusLabel } from '../../utils/communications/emailNotifications';
import { getRoleLabel } from '../../utils/rbac/rbac';

interface MemberDetailModalProps {
  user: UserProfile | null;
  targetRole: UserRole;
  isSuperAdmin: boolean;
  isSelf: boolean;
  canDelete: boolean;
  canApprove: boolean;
  canAssignCommittee: boolean;
  activeCommittees: Committee[];
  committeeDraft: string;
  rejectionReasonDraft: string;
  latestEmail?: EmailNotificationRecord;
  busy: boolean;
  onChangeCommitteeDraft: (val: string) => void;
  onChangeRejectionReasonDraft: (val: string) => void;
  onSaveCommittee: (user: UserProfile) => void;
  onApprovalChange: (user: UserProfile, status: MembershipStatus) => void;
  onDeleteAccount: (user: UserProfile) => void;
  onClose: () => void;
}

export function MemberDetailModal({
  user,
  targetRole,
  isSuperAdmin,
  isSelf,
  canDelete,
  canApprove,
  canAssignCommittee,
  activeCommittees,
  committeeDraft,
  rejectionReasonDraft,
  latestEmail,
  busy,
  onChangeCommitteeDraft,
  onChangeRejectionReasonDraft,
  onSaveCommittee,
  onApprovalChange,
  onDeleteAccount,
  onClose,
}: MemberDetailModalProps) {
  if (!user) return null;

  const rowActions = getMembershipRowActions(user.membershipStatus, {
    isSuperAdmin,
    isSelf,
    targetIsSuperAdmin: targetRole === 'super_admin',
    canDelete,
  });

  const committeeOptions = Array.from(
    new Set([
      ...activeCommittees.map((c) => c.name),
      ...(user.committeeInterest ? [user.committeeInterest] : []),
    ])
  );

  const statusText =
    user.membershipStatus === 'active'
      ? 'مقبول ومفعل'
      : user.membershipStatus === 'rejected'
        ? 'مرفوض'
        : user.membershipStatus === 'suspended'
          ? 'موقوف'
          : 'قيد المراجعة';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-detail-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
          <div className="flex items-center gap-3 min-w-0">
            {user.photoDataUrl ? (
              <img
                src={user.photoDataUrl}
                alt={user.fullName}
                className="w-14 h-14 rounded-xl object-cover border border-[#CBD5E1] dark:border-[#334155] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-[#F1F5F9] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] flex items-center justify-center text-[#0369A1] dark:text-[#38BDF8] shrink-0">
                <UserCheck className="w-6 h-6" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <h3
                id="member-detail-title"
                className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate"
              >
                {user.fullName}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                <span className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]" dir="ltr">
                  @{user.username || '—'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold">{getRoleLabel(targetRole)}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    user.membershipStatus === 'active'
                      ? 'text-[#047857] dark:text-[#34D399] font-bold'
                      : user.membershipStatus === 'pending'
                        ? 'text-[#B45309] dark:text-[#FBBF24] font-bold'
                        : 'text-[#B91C1C] dark:text-[#FCA5A5] font-bold'
                  }
                >
                  {statusText}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة تفاصيل العضو"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-xs">
          <div>
            <span className="text-[#475569] dark:text-[#94A3B8]">البريد الإلكتروني: </span>
            <strong className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9] break-all" dir="ltr">
              {user.email}
            </strong>
          </div>
          <div>
            <span className="text-[#475569] dark:text-[#94A3B8]">رقم القيد: </span>
            <strong className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">
              {user.studentId}
            </strong>
          </div>
          <div>
            <span className="text-[#475569] dark:text-[#94A3B8]">القسم والفصل: </span>
            <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
              {user.department} · {user.semester}
            </strong>
          </div>
          <div>
            <span className="text-[#475569] dark:text-[#94A3B8]">رقم البطاقة: </span>
            <strong className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
              {user.cardNumber === 'PENDING-0000' || user.cardNumber === 'PENDING-APPROVAL'
                ? 'بانتظار القبول'
                : user.cardNumber}
            </strong>
          </div>
          <div>
            <span className="text-[#475569] dark:text-[#94A3B8]">رقم الهاتف: </span>
            <strong className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]" dir="ltr">
              {user.phone || 'غير مضاف'}
            </strong>
          </div>
          <div>
            <span className="text-[#475569] dark:text-[#94A3B8]">اللجنة الحالية: </span>
            <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
              {user.committeeInterest || 'غير مكلّف بلجنة'}
            </strong>
          </div>
        </div>

        {latestEmail && (
          <div className="flex items-center gap-2 p-3 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0B1120] text-xs">
            <Mail className="w-4 h-4 text-[#0369A1] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span className="text-[#475569] dark:text-[#CBD5E1]">
              آخر إشعار بريدي: <strong>{getEmailDeliveryStatusLabel(latestEmail.deliveryStatus)}</strong>
              {latestEmail.errorMessage ? ` — ${latestEmail.errorMessage}` : ''}
            </span>
          </div>
        )}

        {(canApprove || canAssignCommittee) &&
          (user.membershipStatus === 'pending' || user.membershipStatus === 'active') && (
            <div className="space-y-2 p-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959]">
              <label
                htmlFor="modal-member-committee"
                className="block text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {user.membershipStatus === 'pending'
                  ? 'اللجنة المقترح تكليفه بها عند القبول'
                  : 'تعيين أو تغيير اللجنة المكلفة'}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  id="modal-member-committee"
                  value={committeeDraft}
                  onChange={(e) => onChangeCommitteeDraft(e.target.value)}
                  className="flex-1 min-h-[44px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs font-semibold"
                >
                  <option value="">غير مكلّف بلجنة</option>
                  {committeeOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                {user.membershipStatus === 'active' && canAssignCommittee && (
                  <button
                    type="button"
                    disabled={busy || committeeDraft === (user.committeeInterest ?? '')}
                    onClick={() => onSaveCommittee(user)}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] disabled:opacity-40 whitespace-nowrap"
                  >
                    حفظ اللجنة
                  </button>
                )}
              </div>
            </div>
          )}

        {canApprove && rowActions.showRejectionInput && (
          <div className="space-y-1.5">
            <label
              htmlFor="modal-rejection-reason"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              سبب الرفض أو ملاحظة المراجعة (اختياري — يُرسل للطالب عند الرفض)
            </label>
            <textarea
              id="modal-rejection-reason"
              rows={2}
              value={rejectionReasonDraft}
              onChange={(e) => onChangeRejectionReasonDraft(e.target.value)}
              placeholder="مثال: رقم القيد غير مطابق أو التخصص خارج الكلية..."
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs"
            />
          </div>
        )}

        {!rowActions.showRejectionInput && user.rejectionReason && (
          <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
            <strong>سبب الرفض المسجل:</strong> {user.rejectionReason}
          </div>
        )}

        {canApprove && (
          <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] flex flex-wrap items-center justify-end gap-2">
            {rowActions.showApprove && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onApprovalChange(user, 'active')}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>قبول العضوية وتفعيل البطاقة</span>
              </button>
            )}
            {rowActions.showReject && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onApprovalChange(user, 'rejected')}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D] disabled:opacity-50 whitespace-nowrap"
              >
                <XCircle className="w-4 h-4" aria-hidden="true" />
                <span>رفض الطلب</span>
              </button>
            )}
            {rowActions.showReactivate && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onApprovalChange(user, 'active')}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>إعادة تفعيل العضوية</span>
              </button>
            )}
            {rowActions.showSuspend && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onApprovalChange(user, 'suspended')}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] disabled:opacity-50 whitespace-nowrap"
              >
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                <span>إيقاف العضوية</span>
              </button>
            )}
            {rowActions.showDelete && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onDeleteAccount(user)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#3A161D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#4C1D24] disabled:opacity-40 whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>حذف الحساب نهائياً</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
