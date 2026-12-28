/**
 * بوابة الطلبة العامة · العضوية والبطاقة الرقمية
 * أبرز الصادرات: MembershipCardPreviewColumn
 */
import { Clock3, Download, Mail, ShieldAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import type {
  BrandIdentityConfig,
  EmailNotificationRecord,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { buildCardSerialQrPayload } from '../../utils/media/cardVerification';
import {
  formatDigitalCardDepartmentLine,
  hasRealIssuedCardNumber,
  resolveDigitalCardStatus,
} from '../../utils/media/digitalCard';
import { getEmailDeliveryStatusLabel } from '../../utils/communications/emailNotifications';
import { downloadDigitalMembershipPng } from '../../utils/media/printSystem';
import { getRoleLabel } from '../../utils/rbac/rbac';
import { CommitteeMarker } from '../../core/ui/CommitteeMarker';
import { DigitalMembershipCard } from './DigitalMembershipCard';
import { Interactive3DPass } from './Interactive3DPass';

interface MembershipCardPreviewColumnProps {
  isApprovedMember: boolean;
  userProfile: UserProfile | null;
  userRole: UserRole;
  draftFullName: string;
  draftDepartment: string;
  draftSemester: string;
  draftStudentId: string;
  draftCommitteeInterest: string;
  activeTermLabel?: string;
  brandIdentity?: BrandIdentityConfig;
  emailNotifications: EmailNotificationRecord[];
  onVerifyCard?: (cardNumber: string) => void;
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
  activeTermLabel,
  brandIdentity,
  emailNotifications,
  onVerifyCard,
}: MembershipCardPreviewColumnProps) {
  const digitalCardRef = useRef<HTMLDivElement | null>(null);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [previewBack, setPreviewBack] = useState(false);

  const unionName = brandIdentity?.unionName || 'اتحاد طلبة كلية تقنية المعلومات';
  const unionCode = brandIdentity?.unionCode || 'ITSU';
  const universityName = brandIdentity?.universityLabel || 'جامعة سبها';
  const institutionName = brandIdentity?.institutionLabel || 'كلية تقنية المعلومات';
  const officialEmail = brandIdentity?.officialEmail || 'itsu@fit.sebhau.edu.ly';
  const termLabel = activeTermLabel || '2026 / 2027';

  const statusMeta = resolveDigitalCardStatus({
    membershipStatus: userProfile?.membershipStatus,
    isApprovedMember,
    cardDelivered: userProfile?.cardDelivered,
  });

  const approvedDeptLine = userProfile
    ? formatDigitalCardDepartmentLine({
        department: userProfile.department,
        committeeInterest: userProfile.committeeInterest,
        semester: userProfile.semester,
      })
    : '';

  const draftDeptLine = formatDigitalCardDepartmentLine({
    department: userProfile?.department || draftDepartment,
    committeeInterest: userProfile?.committeeInterest || draftCommitteeInterest,
    semester: userProfile?.semester || draftSemester,
  });

  const handleDownloadDigitalPng = async () => {
    if (!userProfile || downloadingPng) return;
    setDownloadingPng(true);
    try {
      const roleTitle = getRoleLabel(userRole);
      const qrSvg =
        (digitalCardRef.current?.querySelector('svg[data-qr="1"]') as SVGSVGElement | null) ?? null;

      await downloadDigitalMembershipPng({
        filename: `ITSU-Digital-Card-${userProfile.cardNumber}`,
        fullName: userProfile.fullName,
        usernameLine: roleTitle,
        departmentLine: approvedDeptLine,
        cardNumber: userProfile.cardNumber,
        deliveryLabel: statusMeta.deliverySummary,
        unionTitle: unionName,
        unionCode,
        institutionName,
        universityName,
        officialEmail,
        termLabel,
        statusVariant: statusMeta.variant,
        statusShortLabel: statusMeta.shortLabel,
        studentId: userProfile.studentId,
        photoDataUrl: userProfile.photoDataUrl,
        qrValue: buildCardSerialQrPayload(userProfile.cardNumber || ''),
        qrSvgElement: qrSvg,
      });
    } finally {
      setDownloadingPng(false);
    }
  };

  return (
    <section className="lg:col-span-5 itsu-card-sovereign border rounded-xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          {isApprovedMember ? 'البطاقة الإلكترونية' : 'معاينة البطاقة الإلكترونية'}
        </h2>
        <div
          role="group"
          aria-label="تبديل وجه البطاقة"
          className="inline-flex items-center p-0.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#102238] text-[11px]"
        >
          <button
            type="button"
            aria-pressed={!previewBack}
            onClick={() => setPreviewBack(false)}
            className={`min-h-[32px] px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
              !previewBack
                ? 'bg-[#0284C7] text-white'
                : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            الوجه الأمامي
          </button>
          <button
            type="button"
            aria-pressed={previewBack}
            onClick={() => setPreviewBack(true)}
            className={`min-h-[32px] px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
              previewBack
                ? 'bg-[#0284C7] text-white'
                : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            الخلفي (QR)
          </button>
        </div>
      </div>

      {isApprovedMember && userProfile ? (
        <div className="space-y-3">
          <Interactive3DPass
            cardNumber={userProfile.cardNumber}
            studentId={userProfile.studentId}
            fullName={userProfile.fullName}
            termLabel={termLabel}
            unionName={unionName}
            unionCode={unionCode}
            officialEmail={officialEmail}
            qrValue={buildCardSerialQrPayload(userProfile.cardNumber || '')}
            isActive={statusMeta.variant === 'active'}
            flipped={previewBack}
            onFlippedChange={setPreviewBack}
            front={
              <div ref={digitalCardRef} aria-label="البطاقة الإلكترونية للعضو">
                <DigitalMembershipCard
                  fullName={userProfile.fullName}
                  roleTitle={getRoleLabel(userRole)}
                  departmentLine={approvedDeptLine}
                  studentId={userProfile.studentId}
                  cardNumber={userProfile.cardNumber}
                  termLabel={termLabel}
                  unionName={unionName}
                  unionCode={unionCode}
                  universityName={universityName}
                  institutionName={institutionName}
                  officialEmail={officialEmail}
                  statusVariant={statusMeta.variant}
                  statusShortLabel={statusMeta.shortLabel}
                  statusHeadline={statusMeta.headlineLabel}
                  deliverySummary={statusMeta.deliverySummary}
                  photoDataUrl={userProfile.photoDataUrl}
                  qrValue={buildCardSerialQrPayload(userProfile.cardNumber || '')}
                  patternSeed={`member-${userProfile.uid}`}
                  onVerifyPass={onVerifyCard}
                />
              </div>
            }
          />

          <div className="space-y-2">
            <button
              type="button"
              disabled={downloadingPng}
              onClick={() => void handleDownloadDigitalPng()}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#047857] hover:bg-[#059669] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{downloadingPng ? 'جارٍ التصدير...' : 'حفظ البطاقة الإلكترونية (PNG)'}</span>
            </button>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed text-center">
              بطاقة رقمية للعرض والتحقق عبر الهاتف · أما البطاقة البلاستيكية الرسمية CR80 (85.6 × 54 مم) فتُطبع وتُسلّم يداً بيد.
            </p>
          </div>

          {userProfile.committeeInterest && (
            <div className="flex items-center justify-between text-xs px-1 pt-1">
              <span className="text-[#475569] dark:text-[#94A3B8]">اللجنة المكلّف بها</span>
              <CommitteeMarker committeeName={userProfile.committeeInterest} compact />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4" aria-label="معاينة البطاقة الإلكترونية وحالة الاعتماد">
          <Interactive3DPass
            cardNumber={
              hasRealIssuedCardNumber(userProfile?.cardNumber)
                ? userProfile!.cardNumber
                : 'PENDING'
            }
            studentId={userProfile?.studentId || draftStudentId.trim() || '2024XXXX'}
            fullName={userProfile?.fullName || draftFullName.trim() || 'اسم الطالب الكامل'}
            termLabel={termLabel}
            unionName={unionName}
            unionCode={unionCode}
            officialEmail={officialEmail}
            isActive={false}
            flipped={previewBack}
            onFlippedChange={setPreviewBack}
            front={
              <DigitalMembershipCard
                fullName={userProfile?.fullName || draftFullName.trim() || 'اسم الطالب الكامل'}
                roleTitle={
                  userProfile?.membershipStatus === 'rejected'
                    ? 'طلب مرفوض'
                    : userProfile?.membershipStatus === 'suspended'
                      ? 'عضوية موقوفة'
                      : userProfile?.membershipStatus === 'pending'
                        ? 'طلب عضوية قيد المراجعة'
                        : 'طالب بكلية تقنية المعلومات'
                }
                departmentLine={draftDeptLine}
                studentId={userProfile?.studentId || draftStudentId.trim() || '2024XXXX'}
                cardNumber={
                  hasRealIssuedCardNumber(userProfile?.cardNumber)
                    ? userProfile!.cardNumber
                    : 'PENDING'
                }
                termLabel={termLabel}
                unionName={unionName}
                unionCode={unionCode}
                universityName={universityName}
                institutionName={institutionName}
                officialEmail={officialEmail}
                statusVariant={statusMeta.variant}
                statusShortLabel={statusMeta.shortLabel}
                statusHeadline={statusMeta.headlineLabel}
                deliverySummary={statusMeta.deliverySummary}
                photoDataUrl={userProfile?.photoDataUrl}
                qrValue=""
                patternSeed="draft-front"
              />
            }
          />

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
                    ? 'تم استلام استمارتك بنجاح. فور اعتماد الطلب، تتحول البطاقة لحالة السريان ويُصدر رمز QR التحقق وتُفتح نافذة رفع الصورة الشخصية.'
                    : 'تتحدّث هذه البطاقة الإلكترونية فورياً مع الاستمارة، وتتفعل بالرقم التسلسلي ورمز QR فور اعتماد اللجنة لطلبك.'}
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
