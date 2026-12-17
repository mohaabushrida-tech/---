import { Clock3, Download, Eye, Mail, Printer, ShieldAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import type { EmailNotificationRecord, UserProfile, UserRole } from '../../types/itsu';
import { buildCardSerialQrPayload } from '../../utils/cardVerification';
import { getEmailDeliveryStatusLabel } from '../../utils/emailNotifications';
import {
  downloadCr80CardPng,
  downloadDigitalMembershipPng,
  triggerIsolatedPrint,
} from '../../utils/printSystem';
import { getRoleLabel } from '../../utils/rbac';
import { CommitteeMarker } from '../CommitteeMarker';
import { DocumentPreviewModal } from '../DocumentPreviewModal';
import {
  Cr80ResponsiveCardBox,
  UnifiedCr80CardBack,
  UnifiedCr80CardFront,
} from '../UnifiedCr80Card';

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
  const digitalCardRef = useRef<HTMLDivElement | null>(null);
  const printStackRef = useRef<HTMLDivElement | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [cardFace, setCardFace] = useState<'front' | 'back'>('front');

  const handleDownloadDigitalPng = async (side: 'front' | 'back' = cardFace) => {
    if (!userProfile) return;
    const roleTitle = getRoleLabel(userRole);
    const deptLine = `قسم ${userProfile.department}${
      userProfile.committeeInterest ? ` · ${userProfile.committeeInterest}` : ''
    }`;
    const deliveryStatus = userProfile.cardDelivered
      ? 'تم التسليم يداً بيد'
      : 'بطاقة عضوية رسمية معتمدة';

    if (side === 'back') {
      await downloadCr80CardPng({
        side: 'back',
        filename: `ITSU-Uniform-Back-${userProfile.cardNumber}`,
        fullName: userProfile.fullName,
        roleTitle,
        department: deptLine,
        studentId: userProfile.studentId,
        cardNumber: userProfile.cardNumber,
      });
      return;
    }

    const qrSvg =
      (digitalCardRef.current?.querySelector('svg[data-qr="1"]') as SVGSVGElement | null) ?? null;

    await downloadDigitalMembershipPng({
      filename: `ITSU-Digital-Card-${userProfile.cardNumber}`,
      fullName: userProfile.fullName,
      usernameLine: roleTitle,
      departmentLine: deptLine,
      cardNumber: userProfile.cardNumber,
      deliveryLabel: deliveryStatus,
      unionTitle: 'اتحاد طلبة كلية تقنية المعلومات',
      studentId: userProfile.studentId,
      photoDataUrl: userProfile.photoDataUrl,
      qrSvgElement: qrSvg,
    });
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
          aria-label="تبديل وجه البطاقة"
        >
          <button
            type="button"
            role="tab"
            aria-selected={cardFace === 'front'}
            onClick={() => setCardFace('front')}
            className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
              cardFace === 'front'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            الأمامي (QR)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cardFace === 'back'}
            onClick={() => setCardFace('back')}
            className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
              cardFace === 'back'
                ? 'bg-[#047857] text-white'
                : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            الخلفي الموحّد
          </button>
        </div>
      </div>

      {isApprovedMember && userProfile ? (
        <div className="print:hidden space-y-3">
          <div ref={digitalCardRef} aria-label="البطاقة الإلكترونية للعضو">
            <Cr80ResponsiveCardBox>
              {cardFace === 'front' ? (
                <UnifiedCr80CardFront
                  fullName={userProfile.fullName}
                  roleTitle={getRoleLabel(userRole)}
                  departmentLine={`قسم ${userProfile.department}${
                    userProfile.committeeInterest ? ` · ${userProfile.committeeInterest}` : ''
                  }`}
                  idLine={`القيد: ${userProfile.studentId}`}
                  cardNumber={userProfile.cardNumber}
                  statusLabel={
                    userProfile.cardDelivered ? 'تم التسليم يداً بيد' : 'بطاقة عضوية رسمية معتمدة'
                  }
                  photoDataUrl={userProfile.photoDataUrl}
                  qrValue={buildCardSerialQrPayload(userProfile.cardNumber || '')}
                  patternSeed={`member-${userProfile.uid}`}
                />
              ) : (
                <UnifiedCr80CardBack patternSeed={`member-back-${userProfile.uid}`} />
              )}
            </Cr80ResponsiveCardBox>
          </div>

          {/* Dedicated Two-Sided CR80 Print Stack (Always prints exact Front + Uniform Back) */}
          <div className="hidden" aria-hidden="true">
            <div ref={printStackRef} className="itsu-cr80-print-stack">
              <div className="itsu-cr80-print-page">
                <UnifiedCr80CardFront
                  fullName={userProfile.fullName}
                  roleTitle={getRoleLabel(userRole)}
                  departmentLine={`قسم ${userProfile.department}${
                    userProfile.committeeInterest ? ` · ${userProfile.committeeInterest}` : ''
                  }`}
                  idLine={`القيد: ${userProfile.studentId}`}
                  cardNumber={userProfile.cardNumber}
                  statusLabel={
                    userProfile.cardDelivered ? 'تم التسليم يداً بيد' : 'بطاقة عضوية رسمية معتمدة'
                  }
                  photoDataUrl={userProfile.photoDataUrl}
                  qrValue={buildCardSerialQrPayload(userProfile.cardNumber || '')}
                  patternSeed={`print-member-${userProfile.uid}`}
                />
              </div>
              <div className="itsu-cr80-print-page">
                <UnifiedCr80CardBack patternSeed={`print-back-${userProfile.uid}`} />
              </div>
            </div>
          </div>

          {/* Export, Full Preview & Print Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleDownloadDigitalPng(cardFace)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#047857] hover:bg-[#059669] text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{cardFace === 'front' ? 'حفظ PNG الأمامي' : 'حفظ PNG الخلفي'}</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold"
            >
              <Eye className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
              <span>معاينة الوجهين</span>
            </button>
            <button
              type="button"
              onClick={() => triggerIsolatedPrint(printStackRef.current, 'cr80-card')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة</span>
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
            onDownloadPng={() => void handleDownloadDigitalPng('front')}
            onPrint={() => triggerIsolatedPrint(printStackRef.current, 'cr80-card')}
          >
            <div className="flex flex-col items-center gap-4 w-full">
              <Cr80ResponsiveCardBox maxScale={1.25}>
                <UnifiedCr80CardFront
                  fullName={userProfile.fullName}
                  roleTitle={getRoleLabel(userRole)}
                  departmentLine={`قسم ${userProfile.department}${
                    userProfile.committeeInterest ? ` · ${userProfile.committeeInterest}` : ''
                  }`}
                  idLine={`القيد: ${userProfile.studentId}`}
                  cardNumber={userProfile.cardNumber}
                  statusLabel={
                    userProfile.cardDelivered ? 'تم التسليم يداً بيد' : 'بطاقة عضوية رسمية معتمدة'
                  }
                  photoDataUrl={userProfile.photoDataUrl}
                  qrValue={buildCardSerialQrPayload(userProfile.cardNumber || '')}
                  patternSeed={`modal-member-${userProfile.uid}`}
                />
              </Cr80ResponsiveCardBox>
              <Cr80ResponsiveCardBox maxScale={1.25}>
                <UnifiedCr80CardBack patternSeed={`modal-back-${userProfile.uid}`} />
              </Cr80ResponsiveCardBox>
            </div>
          </DocumentPreviewModal>

          {userProfile.committeeInterest && (
            <div className="flex items-center justify-between text-xs px-1">
              <span className="text-[#475569] dark:text-[#94A3B8]">اللجنة المكلّف بها</span>
              <CommitteeMarker committeeName={userProfile.committeeInterest} compact />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4" aria-label="معاينة البطاقة وحالة الاعتماد">
          <Cr80ResponsiveCardBox>
            {cardFace === 'front' ? (
              <UnifiedCr80CardFront
                fullName={userProfile?.fullName || draftFullName.trim() || 'اسم الطالب الكامل'}
                roleTitle={
                  userProfile?.membershipStatus === 'rejected'
                    ? 'طلب مرفوض'
                    : userProfile?.membershipStatus === 'suspended'
                      ? 'عضوية موقوفة'
                      : userProfile?.membershipStatus === 'pending'
                        ? 'طلب عضوية قيد المراجعة'
                        : 'معاينة فورية قبل التقديم'
                }
                departmentLine={`قسم ${userProfile?.department || draftDepartment}${
                  userProfile?.committeeInterest || draftCommitteeInterest
                    ? ` · ${userProfile?.committeeInterest || draftCommitteeInterest}`
                    : ''
                }${
                  userProfile?.semester || draftSemester.trim()
                    ? ` (${userProfile?.semester || draftSemester.trim()})`
                    : ''
                }`}
                idLine={`القيد: ${userProfile?.studentId || draftStudentId.trim() || '2024XXXX'}`}
                cardNumber={
                  userProfile?.cardNumber && userProfile.cardNumber !== 'PENDING-0000'
                    ? userProfile.cardNumber
                    : 'PENDING'
                }
                statusLabel={
                  userProfile?.membershipStatus === 'pending'
                    ? 'قيد مراجعة اللجنة المختصة'
                    : 'معاينة تطابق البطاقة الرسمية'
                }
                photoDataUrl={userProfile?.photoDataUrl}
                qrValue=""
                qrEmptyLabel="QR عند الاعتماد"
                patternSeed="draft-front"
              />
            ) : (
              <UnifiedCr80CardBack patternSeed="draft-back" />
            )}
          </Cr80ResponsiveCardBox>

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
                    ? 'تم استلام استمارتك بنجاح. فور اعتماد الطلب، سيصدر رمز بطاقتك على الوجه الأمامي وتُفتح لك نافذة رفع الصورة الشخصية.'
                    : 'تتحدث هذه البطاقة مباشرة بنفس القالب الرسمي الموحد، ويصدر رمز QR الفعلي على الوجه الأمامي فور الاعتماد.'}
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
