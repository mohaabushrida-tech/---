import { Clock3, Mail, ShieldAlert } from 'lucide-react';
import type { EmailNotificationRecord, UserProfile, UserRole } from '../../types/itsu';
import { buildCardSerialQrPayload } from '../../utils/cardVerification';
import { getEmailDeliveryStatusLabel } from '../../utils/emailNotifications';
import { getRoleLabel } from '../../utils/rbac';
import { CommitteeMarker } from '../CommitteeMarker';
import { ItsuMark, QrCodeSvg } from '../ItsuBrand';

interface MembershipCardPreviewColumnProps {
  isApprovedMember: boolean;
  userProfile: UserProfile | null;
  userRole: UserRole;
  draftFullName: string;
  draftDepartment: string;
  draftSemester: string;
  draftStudentId: string;
  draftCommitteeInterest: string;
  emailNotifications: EmailNotificationRecord[];
}

export function MembershipCardPreviewColumn({
  isApprovedMember,
  userProfile,
  userRole,
  draftFullName,
  draftDepartment,
  draftSemester,
  draftStudentId,
  draftCommitteeInterest,
  emailNotifications,
}: MembershipCardPreviewColumnProps) {
  return (
    <section className="lg:col-span-5 itsu-card-sovereign border rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          {isApprovedMember ? 'البطاقة الإلكترونية' : 'معاينة البطاقة الإلكترونية'}
        </h2>
      </div>

      {isApprovedMember && userProfile ? (
        <div className="print:hidden space-y-3">
          <div
            className="relative overflow-hidden rounded-xl border border-white/15 itsu-gradient-bg p-5 space-y-4"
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

            <div className="relative flex items-center justify-between gap-2 text-xs text-slate-200 border-b border-white/15 pb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <ItsuMark className="w-5 h-5 shrink-0" theme="light" />
                <span className="truncate font-medium">اتحاد طلبة كلية تقنية المعلومات · ITSU</span>
              </div>
              <span className="font-semibold text-[#6EE7B7] shrink-0">عضوية مفعّلة</span>
            </div>

            <div className="relative space-y-1.5">
              <div className="font-display text-lg font-bold text-white">
                {userProfile.fullName}
              </div>
              <div className="font-mono-tabular text-xs text-sky-200" dir="ltr">
                @{userProfile.username || 'member'} · {getRoleLabel(userRole)}
              </div>
              <div className="text-xs text-slate-200">
                قسم {userProfile.department}
                {userProfile.committeeInterest ? ` · ${userProfile.committeeInterest}` : ''}
              </div>
            </div>

            <div className="relative pt-3 border-t border-white/15 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-2">
                <div>
                  <div className="text-xs text-slate-300">رمز البطاقة المعتمد</div>
                  <div className="font-mono-tabular text-sm font-bold text-white tracking-wide">
                    {userProfile.cardNumber}
                  </div>
                </div>
                <div className="text-xs">
                  <div className="text-slate-300">حالة البطاقة الرسمية</div>
                  <div className="font-semibold text-emerald-200">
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
                <span className="font-mono-tabular text-[9px] text-slate-200" dir="ltr">
                  {userProfile.cardNumber}
                </span>
              </div>
            </div>
          </div>

          {userProfile.committeeInterest && (
            <div className="flex items-center justify-between text-xs px-1">
              <span className="text-[#475569] dark:text-[#94A3B8]">اللجنة المكلّف بها</span>
              <CommitteeMarker committeeName={userProfile.committeeInterest} compact />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4" aria-label="معاينة البطاقة وحالة الاعتماد">
          <div className="relative overflow-hidden rounded-xl border border-white/15 itsu-gradient-bg p-5 space-y-4">
            <div
              className="pointer-events-none absolute inset-0 itsu-dot-grid opacity-25"
              aria-hidden="true"
            />
            <div className="relative flex items-center justify-between gap-2 text-xs text-slate-200 border-b border-white/15 pb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <ItsuMark className="w-5 h-5 shrink-0" theme="light" />
                <span className="truncate font-medium">اتحاد طلبة تقنية المعلومات · ITSU</span>
              </div>
              <span
                className={`font-semibold shrink-0 ${
                  userProfile?.membershipStatus === 'rejected' ||
                  userProfile?.membershipStatus === 'suspended'
                    ? 'text-rose-200'
                    : 'text-sky-200'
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
                {userProfile?.fullName || draftFullName.trim() || 'اسم الطالب الكامل'}
              </div>
              <div className="text-xs text-slate-200">
                قسم {userProfile?.department || draftDepartment}
                {userProfile?.semester || draftSemester.trim()
                  ? ` · ${userProfile?.semester || draftSemester.trim()}`
                  : ''}
              </div>
              {(userProfile?.committeeInterest || draftCommitteeInterest) && (
                <div className="text-xs text-emerald-200 font-medium">
                  {userProfile?.committeeInterest || draftCommitteeInterest}
                </div>
              )}
            </div>

            <div className="relative pt-3 border-t border-white/15 flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="text-slate-300">رقم القيد الجامعي</div>
                <div className="font-mono-tabular font-bold text-white" dir="ltr">
                  {userProfile?.studentId || draftStudentId.trim() || '2024XXXX'}
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-lg border border-dashed border-white/30 text-[11px] text-slate-200 text-center">
                QR يصدر بعد الاعتماد
              </div>
            </div>
          </div>

          <div className="space-y-2 py-1">
            <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F1F5F9]">
              {userProfile?.membershipStatus === 'suspended' ||
              userProfile?.membershipStatus === 'rejected' ? (
                <ShieldAlert className="w-4 h-4 text-[#B91C1C] dark:text-[#FCA5A5] shrink-0" aria-hidden="true" />
              ) : (
                <Clock3 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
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
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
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
        <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#203959] space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <Mail className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>سجل إشعارات البريد الإلكتروني</span>
          </div>
          <div className="space-y-2">
            {emailNotifications.slice(0, 2).map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {item.membershipStatus === 'active'
                      ? 'إشعار قبول وتفعيل العضوية'
                      : 'إشعار تحديث حالة العضوية'}
                  </span>
                  <span
                    className={`font-semibold ${
                      item.deliveryStatus === 'sent'
                        ? 'text-[#047857] dark:text-[#34D399]'
                        : item.deliveryStatus === 'failed'
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : 'text-[#0369A1] dark:text-[#38BDF8]'
                    }`}
                  >
                    {getEmailDeliveryStatusLabel(item.deliveryStatus)}
                  </span>
                </div>
                <div className="font-mono-tabular text-[11px] text-[#475569] dark:text-[#94A3B8]" dir="ltr">
                  {item.recipientEmail} · {item.createdAt.slice(0, 10)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
