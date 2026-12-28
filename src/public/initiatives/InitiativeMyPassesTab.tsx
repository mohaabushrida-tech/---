/**
 * بوابة الطلبة العامة · المبادرات والدورات التدريبية
 * أبرز الصادرات: InitiativeMyPassesTab
 */
import {
  Award,
  CalendarPlus,
  Clock3,
  ExternalLink,
  IdCard,
  RefreshCw,
} from 'lucide-react';
import type { FormEvent } from 'react';
import type {
  Initiative,
  InitiativeApplication,
  NotificationItem,
} from '../../types/itsu';
import { buildCardVerificationQrUrl } from '../../utils/media/cardVerification';
import {
  buildInitiativeIcsContent,
  downloadInitiativeIcs,
  getNextInitiativeSession,
  isAttendanceSatisfiedForCertificate,
  resolveApplicantWaitlistOrder,
} from '../../utils/activities/initiativeEnhancements';
import { EmptyState } from '../../core/ui/EmptyState';
import { QrCodeSvg } from '../../core/ui/ItsuBrand';
import { isPassActive, type UnifiedPassRecord } from './initiativeHelpers';

interface InitiativeMyPassesTabProps {
  academicSessionStudentId: string | null;
  userUid: string | null;
  lookupSidInput: string;
  setLookupSidInput: (val: string) => void;
  lookupError: string | null;
  lookupBusy: boolean;
  myPassRecords: UnifiedPassRecord[];
  initiatives: Initiative[];
  allApplications?: InitiativeApplication[];
  notifications: NotificationItem[];
  onAcademicLookupSubmit: (e: FormEvent) => void;
  onRefreshAcademicPasses: () => void;
  onAcademicIdSignOut: () => void;
  onGoToCatalog: () => void;
  onOpenCertificate: (record: UnifiedPassRecord, initiative: Initiative | null) => void;
}

export function InitiativeMyPassesTab({
  academicSessionStudentId,
  userUid,
  lookupSidInput,
  setLookupSidInput,
  lookupError,
  lookupBusy,
  myPassRecords,
  initiatives,
  allApplications,
  notifications,
  onAcademicLookupSubmit,
  onRefreshAcademicPasses,
  onAcademicIdSignOut,
  onGoToCatalog,
  onOpenCertificate,
}: InitiativeMyPassesTabProps) {
  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <IdCard className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
              <span>الدخول بالرقم الأكاديمي (رقم القيد) لمتابعة المبادرات</span>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              {academicSessionStudentId
                ? `الرقم الأكاديمي النشط حالياً: ${academicSessionStudentId}`
                : 'أدخل رقم قيدك الأكاديمي مباشرة لعرض حالة طلباتك، ترتيبك في الانتظار، بطاقات المشارك، أو شهادتك المعتمدة.'}
            </p>
          </div>

          {academicSessionStudentId && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onRefreshAcademicPasses}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#244062] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تحديث الحالة</span>
              </button>
              <button
                type="button"
                onClick={onAcademicIdSignOut}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
              >
                تغيير الرقم
              </button>
            </div>
          )}
        </div>

        {!academicSessionStudentId && (
          <form
            onSubmit={onAcademicLookupSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2"
          >
            <input
              type="text"
              dir="ltr"
              value={lookupSidInput}
              onChange={(e) => setLookupSidInput(e.target.value)}
              placeholder="أدخل رقم القيد (مثال: 20241088)"
              aria-label="رقم القيد الأكاديمي"
              className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#047857] dark:focus:border-[#34D399] focus:outline-2 focus:outline-[#047857]/20"
            />
            <button
              type="submit"
              disabled={lookupBusy}
              className="min-h-[42px] px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] whitespace-nowrap"
            >
              {lookupBusy ? 'جارٍ البحث...' : 'عرض بطاقاتي وطلباتي'}
            </button>
          </form>
        )}

        {lookupError && (
          <div role="alert" className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
            {lookupError}
          </div>
        )}
      </div>

      {myPassRecords.length === 0 ? (
        <EmptyState
          icon={IdCard}
          illustration="initiatives"
          title={
            academicSessionStudentId || userUid
              ? 'لا توجد طلبات مشاركة مسجلة لهذا الرقم الأكاديمي'
              : 'استعرض بطاقاتك وإشعارات المبادرات برقم القيد'
          }
          description={
            academicSessionStudentId || userUid
              ? 'اختر مبادرة أو دورة من دليل المبادرات للتقديم السريع برقم القيد.'
              : 'أدخل رقم قيدك أعلاه لعرض بطاقاتك أو ترتيبك في الانتظار أو شهادتك فور اعتماد الحضور.'
          }
          actionLabel="تصفح دليل المبادرات"
          onAction={onGoToCatalog}
          compact
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {myPassRecords.map((rec) => {
            const ini = initiatives.find((i) => i.id === rec.initiativeId) ?? null;
            const passActive = isPassActive(rec, ini);
            const isWaitlisted = rec.status === 'waitlisted';
            const waitlistOrder = resolveApplicantWaitlistOrder({
              record: rec,
              initiative: ini,
              allApplications,
            });
            const nextSession = getNextInitiativeSession(ini?.sessions);
            const canDownloadIcs = ini
              ? Boolean(buildInitiativeIcsContent(ini, nextSession?.session ?? null))
              : false;
            const certEligible = isAttendanceSatisfiedForCertificate({
              record: rec,
              initiative: ini,
            });
            const verifyUrl = rec.certificateCode
              ? buildCardVerificationQrUrl(rec.certificateCode)
              : null;
            const scopedNotifs = notifications.filter(
              (n) =>
                n.targetAudience === 'initiative_participants' &&
                n.initiativeId === rec.initiativeId
            );

            return (
              <article
                key={rec.id}
                className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                    {ini?.category ?? 'مبادرة'}
                  </span>
                  <span
                    className={
                      passActive
                        ? 'text-[#047857] dark:text-[#34D399] font-semibold'
                        : isWaitlisted
                          ? 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                          : 'text-[#475569] dark:text-[#94A3B8] font-semibold'
                    }
                  >
                    {passActive
                      ? 'بطاقة مشارك نشطة'
                      : ini?.status === 'ended'
                        ? certEligible
                          ? 'مكتملة · الشهادة جاهزة'
                          : 'انتهت المبادرة — البطاقة منتهية'
                        : isWaitlisted
                          ? 'قائمة الانتظار'
                          : rec.status === 'pending'
                            ? 'قيد المراجعة'
                            : rec.status === 'rejected'
                              ? 'مرفوض'
                              : 'غير مفعّلة'}
                  </span>
                </div>

                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {rec.initiativeTitle}
                </h3>

                {ini && (nextSession || canDownloadIcs) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#CBD5E1] py-2 border-y border-[#F1F5F9] dark:border-[#1E3A5F]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Clock3
                        className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {nextSession ? (
                          <>
                            {nextSession.isUpcoming ? 'الجلسة القادمة: ' : 'آخر جلسة: '}
                            <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                              {nextSession.session.title}
                            </strong>
                            {nextSession.session.dateLabel ? (
                              <span className="font-mono-tabular">
                                {' '}
                                · {nextSession.session.dateLabel}
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <span className="font-mono-tabular">{ini.dateLabel}</span>
                        )}
                      </span>
                    </div>
                    {canDownloadIcs && (
                      <button
                        type="button"
                        onClick={() => downloadInitiativeIcs(ini, nextSession?.session ?? null)}
                        className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-[#BAE6FD] dark:border-[#1E496D] bg-[#F0F9FF] dark:bg-[#0C263B] text-[11px] font-semibold text-[#0369A1] dark:text-[#7DD3FC] hover:bg-[#E0F2FE] dark:hover:bg-[#123552] whitespace-nowrap"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>أضف للتقويم</span>
                      </button>
                    )}
                  </div>
                )}

                {isWaitlisted && (
                  <div className="rounded-xl border border-[#FCD34D] dark:border-[#78350F] bg-[#FFFBEB] dark:bg-[#2E1F09] p-4 space-y-1">
                    <div className="text-xs font-bold text-[#92400E] dark:text-[#FCD34D] font-mono-tabular">
                      {waitlistOrder.position
                        ? `ترتيبك في قائمة الانتظار: #${waitlistOrder.position}${
                            waitlistOrder.totalWaitlist
                              ? ` من أصل ${waitlistOrder.totalWaitlist}`
                              : ''
                          }`
                        : 'أنت مسجل حالياً في قائمة الانتظار'}
                    </div>
                    <p className="text-xs text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
                      بمجرد توفر مقعد شاغر وترقية طلبك من الإدارة، ستظهر لك بطاقة المشارك وإشعارات الدورة هنا مباشرة.
                    </p>
                  </div>
                )}

                {certEligible && (
                  <div className="rounded-xl border border-[#A7F3D0] dark:border-[#155E4B] bg-[#ECFDF5] dark:bg-[#0B2922] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-bold text-[#065F46] dark:text-[#6EE7B7] inline-flex items-center gap-1.5">
                        <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {rec.certificateCode
                            ? 'شهادتك الرسمية جاهزة وموثقة'
                            : 'تم اعتماد حضورك — شهادتك جاهزة'}
                        </span>
                      </div>
                      {rec.certificateCode && (
                        <div
                          dir="ltr"
                          className="text-[11px] font-mono-tabular text-[#047857] dark:text-[#34D399]"
                        >
                          {rec.certificateCode}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCertificate(rec, ini)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46] whitespace-nowrap"
                      >
                        <Award className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>عرض / تحميل الشهادة</span>
                      </button>
                      {verifyUrl && (
                        <a
                          href={verifyUrl}
                          className="min-h-[36px] inline-flex items-center gap-1 px-2 text-[11px] font-semibold text-[#0369A1] dark:text-[#7DD3FC] hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          <span>تحقق</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {passActive ? (
                  <>
                    <div className="rounded-xl border itsu-gradient-soft p-5 flex items-center justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="font-mono-tabular text-xs font-semibold text-[#0369A1] dark:text-[#7DD3FC]">
                          {rec.participantCardNumber}
                        </div>
                        <div className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {rec.applicantName}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#475569] dark:text-[#CBD5E1]">
                          رقم القيد: {rec.studentId}
                        </div>
                      </div>
                      <QrCodeSvg
                        value={`ITSU-INI:${rec.participantCardNumber}:${rec.initiativeId}`}
                        size={56}
                      />
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] space-y-2">
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        إشعارات المبادرة ({scopedNotifs.length})
                      </div>
                      {scopedNotifs.length === 0 ? (
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                          لا توجد إشعارات خاصة بهذه المبادرة حالياً.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {scopedNotifs.map((n) => (
                            <div
                              key={n.id}
                              className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-xs space-y-1"
                            >
                              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                                {n.title}
                              </div>
                              <div className="text-[#475569] dark:text-[#CBD5E1]">{n.body}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                ) : !isWaitlisted && !certEligible ? (
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    {ini?.status === 'ended'
                      ? 'انتهت المبادرة وأُغلقت نافذتها وإشعاراتها وانتهى تسجيلك بها.'
                      : 'تقتصر البطاقة وإشعارات المبادرة على المشاركين المقبولين طوال فترة سريان المبادرة فقط.'}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
