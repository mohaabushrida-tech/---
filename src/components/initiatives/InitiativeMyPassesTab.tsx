import { IdCard, RefreshCw } from 'lucide-react';
import type { FormEvent } from 'react';
import type { Initiative, NotificationItem } from '../../types/itsu';
import { EmptyState } from '../EmptyState';
import { QrCodeSvg } from '../ItsuBrand';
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
  notifications: NotificationItem[];
  onAcademicLookupSubmit: (e: FormEvent) => void;
  onRefreshAcademicPasses: () => void;
  onAcademicIdSignOut: () => void;
  onGoToCatalog: () => void;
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
  notifications,
  onAcademicLookupSubmit,
  onRefreshAcademicPasses,
  onAcademicIdSignOut,
  onGoToCatalog,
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
                : 'أدخل رقم قيدك الأكاديمي مباشرة لعرض حالة طلباتك وبطاقات المشارك وإشعارات المبادرات المقبول بها.'}
            </p>
          </div>

          {academicSessionStudentId && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onRefreshAcademicPasses}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#244062] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تحديث الحالة</span>
              </button>
              <button
                type="button"
                onClick={onAcademicIdSignOut}
                className="px-3 py-1.5 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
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
              className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] whitespace-nowrap"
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
              : 'أدخل رقم قيدك أعلاه لعرض بطاقاتك وإشعارات الدورات التي سجّلت بها.'
          }
          actionLabel="تصفح دليل المبادرات"
          onAction={onGoToCatalog}
          compact
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {myPassRecords.map((rec) => {
            const ini = initiatives.find((i) => i.id === rec.initiativeId);
            const passActive = isPassActive(rec, ini);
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
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                    {ini?.category ?? 'مبادرة'}
                  </span>
                  <span
                    className={
                      passActive
                        ? 'text-[#047857] dark:text-[#34D399] font-semibold'
                        : 'text-[#475569] dark:text-[#94A3B8] font-semibold'
                    }
                  >
                    {passActive
                      ? 'بطاقة مشارك نشطة'
                      : ini?.status === 'ended'
                        ? 'انتهت المبادرة — البطاقة منتهية'
                        : rec.status === 'pending'
                          ? 'قيد المراجعة'
                          : 'غير مفعّلة'}
                  </span>
                </div>

                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {rec.initiativeTitle}
                </h3>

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
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8]">لا توجد إشعارات خاصة بهذه المبادرة حالياً.</p>
                      ) : (
                        <div className="space-y-2">
                          {scopedNotifs.map((n) => (
                            <div key={n.id} className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-xs space-y-1">
                              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{n.title}</div>
                              <div className="text-[#475569] dark:text-[#CBD5E1]">{n.body}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    {ini?.status === 'ended'
                      ? 'انتهت المبادرة وأُغلقت نافذتها وإشعاراتها وانتهى تسجيلك بها.'
                      : 'تقتصر البطاقة وإشعارات المبادرة على المشاركين المقبولين طوال فترة سريان المبادرة فقط.'}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
