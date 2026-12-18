import { Clock3, Download, Eye, Mail, Printer, ShieldAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import type {
  BrandIdentityConfig,
  EmailNotificationRecord,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { buildCardSerialQrPayload } from '../../utils/cardVerification';
import {
  formatDigitalCardDepartmentLine,
  hasRealIssuedCardNumber,
  resolveDigitalCardStatus,
} from '../../utils/digitalCard';
import { getEmailDeliveryStatusLabel } from '../../utils/emailNotifications';
import {
  downloadDigitalMembershipPng,
  triggerIsolatedPrint,
} from '../../utils/printSystem';
import { getRoleLabel } from '../../utils/rbac';
import { CommitteeMarker } from '../CommitteeMarker';
import {
  DigitalMembershipCard,
  DigitalMembershipCardBack,
} from '../DigitalMembershipCard';
import { DocumentPreviewModal } from '../DocumentPreviewModal';
import { UnifiedCr80CardBack, UnifiedCr80CardFront } from '../UnifiedCr80Card';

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
  const printStackRef = useRef<HTMLDivElement | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [cardFace, setCardFace] = useState<'front' | 'back'>('front');
  const [downloadingPng, setDownloadingPng] = useState(false);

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

  const handleDownloadDigitalPng = async (side: 'front' | 'back' = cardFace) => {
    if (!userProfile || downloadingPng) return;
    setDownloadingPng(true);
    try {
      const roleTitle = getRoleLabel(userRole);
      const qrSvg =
        (digitalCardRef.current?.querySelector('svg[data-qr="1"]') as SVGSVGElement | null) ?? null;

      await downloadDigitalMembershipPng({
        side,
        filename:
          side === 'back'
            ? `ITSU-Digital-Back-${userProfile.cardNumber}`
            : `ITSU-Digital-Card-${userProfile.cardNumber}`,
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
          className="inline-flex rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] p-0.5 text-[11px]"
          role="tablist"
          aria-label="تبديل وجه البطاقة الإلكترونية"
        >
          <button
            type="button"
            role="tab"
            aria-selected={cardFace === 'front'}
            onClick={() => setCardFace('front')}
            className={`min-h-[34px] px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
              cardFace === 'front'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            الواجهة الرقمية
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cardFace === 'back'}
            onClick={() => setCardFace('back')}
            className={`min-h-[34px] px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
              cardFace === 'back'
                ? 'bg-[#047857] text-white'
                : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            الضوابط والإرشادات
          </button>
        </div>
      </div>

      {isApprovedMember && userProfile ? (
        <div className="print:hidden space-y-3">
          <div ref={digitalCardRef} aria-label="البطاقة الإلكترونية للعضو">
            {cardFace === 'front' ? (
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
            ) : (
              <DigitalMembershipCardBack
                unionName={unionName}
                unionCode={unionCode}
                universityName={universityName}
                institutionName={institutionName}
                officialEmail={officialEmail}
                cardNumber={userProfile.cardNumber}
                termLabel={termLabel}
                patternSeed={`member-back-${userProfile.uid}`}
                onVerifyPass={onVerifyCard}
              />
            )}
          </div>

          {/* Dedicated Two-Sided CR80 Print Stack (Always prints exact Plastic Official Front + Uniform Back) */}
          <div className="hidden" aria-hidden="true">
            <div ref={printStackRef} className="itsu-cr80-print-stack">
              <div className="itsu-cr80-print-page">
                <UnifiedCr80CardFront
                  fullName={userProfile.fullName}
                  roleTitle={getRoleLabel(userRole)}
                  departmentLine={approvedDeptLine}
                  idLine={`القيد: ${userProfile.studentId}`}
                  cardNumber={userProfile.cardNumber}
                  termLabel={termLabel}
                  unionName={unionName}
                  unionCode={unionCode}
                  universityName={universityName}
                  officialEmail={officialEmail}
                  statusLabel={
                    userProfile.cardDelivered ? 'تم التسليم يداً بيد' : 'بطاقة عضوية رسمية معتمدة'
                  }
                  photoDataUrl={userProfile.photoDataUrl}
                  qrValue={buildCardSerialQrPayload(userProfile.cardNumber || '')}
                  patternSeed={`print-member-${userProfile.uid}`}
                />
              </div>
              <div className="itsu-cr80-print-page">
                <UnifiedCr80CardBack
                  unionName={unionName}
                  unionCode={unionCode}
                  universityName={universityName}
                  officialEmail={officialEmail}
                  patternSeed={`print-back-${userProfile.uid}`}
                />
              </div>
            </div>
          </div>

          {/* Export, Full Preview & Official CR80 Print Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloadingPng}
              onClick={() => void handleDownloadDigitalPng(cardFace)}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#047857] hover:bg-[#059669] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {downloadingPng
                  ? 'جارٍ التصدير...'
                  : cardFace === 'front'
                    ? 'حفظ البطاقة PNG'
                    : 'حفظ الضوابط PNG'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:border-[#0284C7] transition-colors whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 text-[#0284C7] shrink-0" aria-hidden="true" />
              <span>معاينة كاملة</span>
            </button>
            <button
              type="button"
              onClick={() => triggerIsolatedPrint(printStackRef.current, 'cr80-card')}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              title="طباعة النسخة البلاستيكية الرسمية CR80"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>طباعة CR80</span>
            </button>
          </div>

          <DocumentPreviewModal
            isOpen={previewOpen}
            onClose={() => setPreviewOpen(false)}
            title={`البطاقة الإلكترونية — ${userProfile.fullName}`}
            paperState={{
              format: 'cr80-card',
              custom: { widthMm: 85.6, heightMm: 54, marginMm: 0, scalePercent: 100 },
            }}
            onDownloadPng={() => void handleDownloadDigitalPng(cardFace)}
            onPrint={() => triggerIsolatedPrint(printStackRef.current, 'cr80-card')}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 items-start justify-items-center gap-5 w-full">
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
                patternSeed={`modal-member-${userProfile.uid}`}
                onVerifyPass={onVerifyCard}
              />
              <DigitalMembershipCardBack
                unionName={unionName}
                unionCode={unionCode}
                universityName={universityName}
                institutionName={institutionName}
                officialEmail={officialEmail}
                cardNumber={userProfile.cardNumber}
                termLabel={termLabel}
                patternSeed={`modal-back-${userProfile.uid}`}
                onVerifyPass={onVerifyCard}
              />
            </div>
          </DocumentPreviewModal>

          {userProfile.committeeInterest && (
            <div className="flex items-center justify-between text-xs px-1 pt-1">
              <span className="text-[#475569] dark:text-[#94A3B8]">اللجنة المكلّف بها</span>
              <CommitteeMarker committeeName={userProfile.committeeInterest} compact />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4" aria-label="معاينة البطاقة الإلكترونية وحالة الاعتماد">
          {cardFace === 'front' ? (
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
          ) : (
            <DigitalMembershipCardBack
              unionName={unionName}
              unionCode={unionCode}
              universityName={universityName}
              institutionName={institutionName}
              officialEmail={officialEmail}
              termLabel={termLabel}
              patternSeed="draft-back"
            />
          )}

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
