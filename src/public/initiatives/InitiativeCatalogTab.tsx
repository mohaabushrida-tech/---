/**
 * بوابة الطلبة العامة · المبادرات والدورات التدريبية
 * أبرز الصادرات: InitiativeCatalogTab
 */
import {
  Award,
  Bell,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock3,
  Flag,
  GraduationCap,
  IdCard,
  LayoutGrid,
  Lock,
  MapPin,
  Search,
  Share2,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  Initiative,
  InitiativeApplication,
  InitiativeCategory,
  NotificationItem,
} from '../../types/itsu';
import {
  buildSessionListWithLegacyFallback,
  formatActivityTeamSummary,
} from '../../utils/activities/activityGovernance';
import { buildActivityShareUrl } from '../../utils/media/cardVerification';
import {
  buildInitiativeIcsContent,
  canJoinInitiativeWaitlist,
  downloadInitiativeIcs,
  getNextInitiativeSession,
  isAttendanceSatisfiedForCertificate,
  resolveApplicantWaitlistOrder,
} from '../../utils/activities/initiativeEnhancements';
import { CommitteeMarker } from '../../core/ui/CommitteeMarker';
import { EmptyState } from '../../core/ui/EmptyState';
import { ItsuLogo, ItsuMark, QrCodeSvg } from '../../core/ui/ItsuBrand';
import {
  getInitiativeStatusLabel,
  getInitiativeStatusStyle,
  isPassActive,
  type UnifiedPassRecord,
} from './initiativeHelpers';

interface InitiativeCatalogTabProps {
  filteredInitiatives: Initiative[];
  selectedInitiative: Initiative | null;
  selectedRecord: UnifiedPassRecord | null;
  selectedPassActive: boolean;
  selectedInitiativeNotifications: NotificationItem[];
  myPassRecords: UnifiedPassRecord[];
  allApplications?: InitiativeApplication[];
  getLiveAcceptedCount: (ini: Initiative) => number;
  categoryFilter: 'all' | InitiativeCategory;
  setCategoryFilter: (cat: 'all' | InitiativeCategory) => void;
  catalogSearchQuery: string;
  setCatalogSearchQuery: (q: string) => void;
  onSelectInitiative: (ini: Initiative) => void;
  onGoToMyPasses: () => void;
  onOpenCertificate: (record: UnifiedPassRecord, initiative: Initiative | null) => void;
  applicantName: string;
  setApplicantName: (v: string) => void;
  studentId: string;
  setStudentId: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  applicantEmail: string;
  setApplicantEmail: (v: string) => void;
  responses: Record<string, string>;
  setResponses: (fn: (prev: Record<string, string>) => Record<string, string>) => void;
  formError: string | null;
  formSuccess: string | null;
  submitting: boolean;
  onApplySubmit: (e: FormEvent) => void;
}

export function InitiativeCatalogTab({
  filteredInitiatives,
  selectedInitiative,
  selectedRecord,
  selectedPassActive,
  selectedInitiativeNotifications,
  myPassRecords,
  allApplications,
  getLiveAcceptedCount,
  categoryFilter,
  setCategoryFilter,
  catalogSearchQuery,
  setCatalogSearchQuery,
  onSelectInitiative,
  onGoToMyPasses,
  onOpenCertificate,
  applicantName,
  setApplicantName,
  studentId,
  setStudentId,
  phone,
  setPhone,
  applicantEmail,
  setApplicantEmail,
  responses,
  setResponses,
  formError,
  formSuccess,
  submitting,
  onApplySubmit,
}: InitiativeCatalogTabProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleShareInitiative = async (ini: Initiative) => {
    const shareUrl = buildActivityShareUrl({
      currentHref: typeof window !== 'undefined' ? window.location.href : undefined,
      section: 'initiatives',
      itemParam: 'initiativeId',
      itemId: ini.id,
    });
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: ini.title, url: shareUrl });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedId(ini.id);
        window.setTimeout(() => {
          setCopiedId((prev) => (prev === ini.id ? null : prev));
        }, 2200);
      } catch {
        // Clipboard blocked by browser policy
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="itsu-panel-tinted border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          {(
            [
              { id: 'all', label: 'الكل', Icon: LayoutGrid },
              { id: 'دورة تدريبية', label: 'الدورات التدريبية', Icon: GraduationCap },
              { id: 'ورشة عمل', label: 'ورش العمل', Icon: Wrench },
              { id: 'معسكر تقني', label: 'المعسكرات التقنية', Icon: Flag },
              { id: 'مبادرة طلابية', label: 'المبادرات الطلابية', Icon: Sparkles },
            ] as const
          ).map((cat) => {
            const CatIcon = cat.Icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all font-semibold whitespace-nowrap ${
                  categoryFilter === cat.id
                    ? 'itsu-btn-growth-gradient text-white border-transparent'
                    : 'itsu-btn-surface-tint'
                }`}
              >
                <CatIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-64">
          <Search
            className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={catalogSearchQuery}
            onChange={(e) => setCatalogSearchQuery(e.target.value)}
            placeholder="بحث في المبادرات والدورات..."
            aria-label="بحث في المبادرات"
            className="w-full rounded-lg border border-[#C8DFEF] dark:border-[#334155] bg-white/85 dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] pr-9 pl-3 py-2 text-[13px] focus:bg-white dark:focus:bg-[#102238] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
          />
        </div>
      </div>

      {filteredInitiatives.length === 0 ? (
        <EmptyState
          icon={IdCard}
          illustration="initiatives"
          title="لا توجد مبادرات ضمن هذا التصنيف حالياً"
          description="تُعرض هنا الدورات والورش المتاحة للتسجيل برقم القيد فور نشرها."
          actionLabel={categoryFilter !== 'all' || catalogSearchQuery ? 'عرض جميع المبادرات' : undefined}
          onAction={
            categoryFilter !== 'all' || catalogSearchQuery
              ? () => {
                  setCategoryFilter('all');
                  setCatalogSearchQuery('');
                }
              : undefined
          }
          secondaryActionLabel="بطاقاتي بالرقم الأكاديمي"
          onSecondaryAction={onGoToMyPasses}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            {filteredInitiatives.map((ini) => {
              const isSelected = selectedInitiative?.id === ini.id;
              const myApp = myPassRecords.find((a) => a.initiativeId === ini.id);
              const activePass = isPassActive(myApp, ini);
              const acceptedCount = getLiveAcceptedCount(ini);
              const remainingSeats = Math.max(0, ini.capacity - acceptedCount);
              const isWaitlistMode = canJoinInitiativeWaitlist(ini, acceptedCount);
              const nextSess = getNextInitiativeSession(ini.sessions);
              return (
                <article
                  key={ini.id}
                  className={`itsu-glass-card border rounded-2xl overflow-hidden transition-all ${
                    isSelected
                      ? 'border-[#0284C7] dark:border-[#38BDF8] shadow-[0_10px_28px_rgba(2,132,199,0.14)] ring-1 ring-[#0284C7]/25'
                      : 'hover:shadow-[0_8px_22px_rgba(15,23,42,0.08)]'
                  }`}
                >
                  <div className="relative itsu-gradient-bg px-5 py-4 flex items-center justify-between gap-2 overflow-hidden">
                    <div className="pointer-events-none absolute inset-0 itsu-hex-grid opacity-20" aria-hidden="true" />
                    <span className="relative text-xs font-bold text-[#7DD3FC]">{ini.category}</span>
                    <span className="relative px-2 py-0.5 rounded-md bg-white/15 border border-white/20 text-[11px] font-bold text-white">
                      {isWaitlistMode ? 'مكتملة · انتظار مفتوح' : getInitiativeStatusLabel(ini.status)}
                    </span>
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="space-y-1.5">
                      <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                        {ini.title}
                      </h2>
                      <p className="text-xs sm:text-[13px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed line-clamp-2">
                        {ini.description}
                      </p>
                    </div>

                    {nextSess && (
                      <div className="flex items-center gap-1.5 text-[11px] text-[#0369A1] dark:text-[#7DD3FC] font-medium">
                        <Clock3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {nextSess.isUpcoming ? 'الجلسة القادمة: ' : 'جلسة مسجلة: '}
                          {nextSess.session.title}
                          {nextSess.session.dateLabel ? ` · ${nextSess.session.dateLabel}` : ''}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t itsu-border-theme text-xs text-[#475569] dark:text-[#94A3B8]">
                      <CommitteeMarker
                        committeeId={ini.committeeId}
                        committeeName={ini.committeeName}
                        compact
                      />
                      <span className="font-mono-tabular font-semibold">
                        {remainingSeats > 0
                          ? `متبقي ${remainingSeats} / ${ini.capacity} مقعد`
                          : `اكتملت المقاعد (${ini.capacity})${
                              (ini.waitlistCount ?? 0) > 0 ? ` · ${ini.waitlistCount} في الانتظار` : ''
                            }`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectInitiative(ini)}
                      className={`w-full min-h-[42px] px-4 rounded-xl text-xs font-bold transition-all ${
                        activePass
                          ? 'itsu-btn-growth-gradient'
                          : isSelected
                            ? 'itsu-btn-primary'
                            : 'itsu-btn-theme'
                      }`}
                    >
                      {activePass
                        ? 'عرض بطاقة المشارك وإشعارات المبادرة'
                        : myApp
                          ? myApp.status === 'waitlisted'
                            ? 'عرض ترتيبي في قائمة الانتظار'
                            : 'متابعة حالة طلبي'
                          : isWaitlistMode
                            ? 'الانضمام لقائمة الانتظار'
                            : ini.status === 'open'
                              ? 'التسجيل الآن في المبادرة'
                              : 'عرض تفاصيل المبادرة'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            {selectedInitiative ? (
              <section className="itsu-card-growth border rounded-xl overflow-hidden divide-y divide-[#CBE7DD] dark:divide-[#1A5247]">
                <div className="p-6 sm:p-8 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                        {selectedInitiative.category}
                      </span>
                      <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#475569]">·</span>
                      <CommitteeMarker
                        committeeId={selectedInitiative.committeeId}
                        committeeName={selectedInitiative.committeeName}
                        compact
                      />
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`font-semibold ${getInitiativeStatusStyle(selectedInitiative.status)}`}
                      >
                        {getInitiativeStatusLabel(selectedInitiative.status)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleShareInitiative(selectedInitiative)}
                        className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white/80 dark:bg-[#0E1C2F] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors"
                      >
                        {copiedId === selectedInitiative.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                            <span>تم نسخ الرابط</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                            <span>مشاركة الرابط</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <h2 className="font-display text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                    {selectedInitiative.title}
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    {selectedInitiative.description}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
                      <span>{selectedInitiative.dateLabel}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
                      <span>{selectedInitiative.location}</span>
                    </div>
                    <div className="font-mono-tabular">
                      المقاعد:{' '}
                      <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                        {getLiveAcceptedCount(selectedInitiative)} /{' '}
                        {selectedInitiative.capacity}
                      </strong>{' '}
                      (متبقي{' '}
                      {Math.max(
                        0,
                        selectedInitiative.capacity - getLiveAcceptedCount(selectedInitiative)
                      )}
                      )
                    </div>
                  </div>

                  {(() => {
                    const sessions = buildSessionListWithLegacyFallback(selectedInitiative.sessions);
                    const nextSess = getNextInitiativeSession(sessions);
                    const iniHasIcs = Boolean(buildInitiativeIcsContent(selectedInitiative, null));
                    const teamParts = formatActivityTeamSummary(selectedInitiative);
                    if (sessions.length === 0 && teamParts.length === 0 && !iniHasIcs) return null;
                    return (
                      <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1A5247] space-y-3 text-xs">
                        {nextSess && (
                          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D]">
                            <div className="flex items-center gap-2 text-[#0369A1] dark:text-[#7DD3FC]">
                              <Clock3 className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>
                                <strong>{nextSess.isUpcoming ? 'الجلسة القادمة:' : 'الجلسة الأحدث:'}</strong>{' '}
                                {nextSess.session.title}
                                {nextSess.session.dateLabel ? (
                                  <span className="font-mono-tabular"> · {nextSess.session.dateLabel}</span>
                                ) : null}
                              </span>
                            </div>
                            {buildInitiativeIcsContent(selectedInitiative, nextSess.session) && (
                              <button
                                type="button"
                                onClick={() => downloadInitiativeIcs(selectedInitiative, nextSess.session)}
                                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#BAE6FD] dark:border-[#1E496D] text-[11px] font-semibold text-[#0369A1] dark:text-[#7DD3FC] hover:bg-[#E0F2FE] dark:hover:bg-[#123552]"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>أضف للتقويم (.ics)</span>
                              </button>
                            )}
                          </div>
                        )}
                        {!nextSess && iniHasIcs && (
                          <div>
                            <button
                              type="button"
                              onClick={() => downloadInitiativeIcs(selectedInitiative, null)}
                              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#BAE6FD] dark:border-[#1E496D] bg-[#F0F9FF] dark:bg-[#0C263B] text-[11px] font-semibold text-[#0369A1] dark:text-[#7DD3FC]"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>تصدير الموعد للتقويم (.ics)</span>
                            </button>
                          </div>
                        )}
                        {teamParts.length > 0 && (
                          <div className="text-[#334155] dark:text-[#CBD5E1]">
                            فريق الإشراف: <span className="font-semibold">{teamParts.join(' · ')}</span>
                          </div>
                        )}
                        {sessions.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              الجلسات المجدولة ({sessions.length}):
                            </div>
                            <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1A5247] border border-[#E2E8F0] dark:border-[#1A5247] rounded-lg bg-white/60 dark:bg-[#0E1C2F]/60">
                              {sessions.map((s) => {
                                const sessHasIcs = Boolean(buildInitiativeIcsContent(selectedInitiative, s));
                                return (
                                  <li
                                    key={s.id}
                                    className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                                  >
                                    <span className="text-[#0F172A] dark:text-[#E2E8F0] font-medium">
                                      {s.title}
                                      {s.dateLabel ? (
                                        <span className="text-[#475569] dark:text-[#94A3B8] font-mono-tabular">
                                          {' '}
                                          · {s.dateLabel}
                                        </span>
                                      ) : null}
                                    </span>
                                    {sessHasIcs && (
                                      <button
                                        type="button"
                                        onClick={() => downloadInitiativeIcs(selectedInitiative, s)}
                                        className="inline-flex items-center gap-1 text-[#0369A1] dark:text-[#7DD3FC] font-semibold hover:underline"
                                      >
                                        <CalendarPlus className="w-3 h-3" aria-hidden="true" />
                                        <span>.ics</span>
                                      </button>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {selectedPassActive && selectedRecord ? (
                  <div className="p-6 sm:p-8 space-y-6">
                    <div>
                      <div className="text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                        بطاقة مشارك معتمدة · تقتصر على هذه المبادرة فقط
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        نافذة المشارك في المبادرة
                      </h3>
                    </div>

                    {isAttendanceSatisfiedForCertificate({
                      record: selectedRecord,
                      initiative: selectedInitiative,
                    }) && (
                      <div className="rounded-xl border border-[#A7F3D0] dark:border-[#155E4B] bg-[#ECFDF5] dark:bg-[#0B2922] p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-[#065F46] dark:text-[#6EE7B7]">
                            {selectedRecord.certificateCode
                              ? 'شهادتك الرسمية موثقة وجاهزة للتحميل'
                              : 'تم اعتماد حضورك — يمكنك عرض وتحميل شهادتك الآن'}
                          </div>
                          {selectedRecord.certificateCode && (
                            <div dir="ltr" className="text-[11px] font-mono-tabular text-[#047857] dark:text-[#34D399]">
                              {selectedRecord.certificateCode}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenCertificate(selectedRecord, selectedInitiative)}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46]"
                        >
                          <Award className="w-4 h-4" aria-hidden="true" />
                          <span>عرض / تحميل الشهادة</span>
                        </button>
                      </div>
                    )}

                    <div
                      className="print:hidden relative overflow-hidden rounded-xl border itsu-gradient-soft p-6 aspect-[85/55] max-w-md flex flex-col justify-between"
                      aria-label="بطاقة مشارك في المبادرة"
                    >
                      <div
                        className="pointer-events-none absolute top-0 left-0 w-24 h-24 itsu-dot-grid-sky opacity-80"
                        aria-hidden="true"
                      />
                      <div
                        className="pointer-events-none absolute -bottom-4 -left-4 opacity-[0.06]"
                        aria-hidden="true"
                      >
                        <ItsuMark className="w-28 h-28" />
                      </div>
                      <div className="relative flex items-start justify-between gap-3">
                        <ItsuLogo variant="horizontal" theme="dark" />
                        <div className="text-left">
                          <div className="font-mono-tabular text-xs font-bold text-[#0369A1] dark:text-[#7DD3FC]">
                            {selectedRecord.participantCardNumber}
                          </div>
                          <div className="text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                            بطاقة مشارك ({selectedInitiative.category})
                          </div>
                        </div>
                      </div>

                      <div className="relative flex items-end justify-between gap-4 pt-4 border-t border-[#E2E8F0] dark:border-[#1E3B5C]">
                        <div className="min-w-0">
                          <div className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {selectedRecord.applicantName}
                          </div>
                          <div className="text-xs font-semibold text-[#0369A1] dark:text-[#7DD3FC] truncate">
                            {selectedInitiative.title}
                          </div>
                          <div className="text-xs font-mono-tabular text-[#475569] dark:text-[#CBD5E1] mt-0.5 truncate">
                            رقم القيد: {selectedRecord.studentId}
                          </div>
                        </div>
                        <QrCodeSvg
                          value={`ITSU-INI:${selectedRecord.participantCardNumber}:${selectedInitiative.id}`}
                          size={66}
                        />
                      </div>
                    </div>

                    <div className="pt-6 border-t border-[#E2E8F0] dark:border-[#1A5247] space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                          <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            إشعارات هذه المبادرة فقط
                          </h4>
                        </div>
                        <span className="font-mono-tabular text-xs text-[#475569] dark:text-[#94A3B8]">
                          {selectedInitiativeNotifications.length} إشعار
                        </span>
                      </div>

                      {selectedInitiativeNotifications.length === 0 ? (
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                          لا توجد إشعارات منشورة لهذه المبادرة حتى الآن.
                        </p>
                      ) : (
                        <div className="border border-[#E2E8F0] dark:border-[#203959] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#203959] bg-white/60 dark:bg-[#0E1C2F]/60">
                          {selectedInitiativeNotifications.map((n) => (
                            <article key={n.id} className="p-4 space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#94A3B8]">
                                <span
                                  className={
                                    n.isUrgent
                                      ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                                      : 'text-[#0369A1] dark:text-[#38BDF8] font-semibold'
                                  }
                                >
                                  {n.isUrgent ? 'تنبيه عاجل للمشاركين' : 'إشعار المبادرة'}
                                </span>
                                <span className="font-mono-tabular">{n.createdAt.slice(0, 10)}</span>
                              </div>
                              <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                                {n.title}
                              </div>
                              <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{n.body}</p>
                            </article>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : selectedInitiative.status === 'ended' ? (
                  <div className="p-6 sm:p-8 space-y-4">
                    <div className="flex items-center gap-2.5 text-[#0F172A] dark:text-[#F1F5F9]">
                      <Lock className="w-5 h-5 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
                      <h3 className="font-display text-lg font-bold">
                        انتهت المبادرة — انتهى التسجيل وانتهت صلاحية البطاقة
                      </h3>
                    </div>
                    <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                      أُغلقت نافذة هذه المبادرة وتوقفت بطاقات المشاركين والإشعارات المرتبطة بها تلقائياً فور انتهاء المبادرة.
                    </p>
                    {selectedRecord &&
                      isAttendanceSatisfiedForCertificate({
                        record: selectedRecord,
                        initiative: selectedInitiative,
                      }) && (
                        <button
                          type="button"
                          onClick={() => onOpenCertificate(selectedRecord, selectedInitiative)}
                          className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46]"
                        >
                          <Award className="w-4 h-4" aria-hidden="true" />
                          <span>عرض / تحميل شهادة المشاركة</span>
                        </button>
                      )}
                  </div>
                ) : selectedRecord ? (
                  <div className="p-6 sm:p-8 space-y-3">
                    {(() => {
                      const wlOrder = resolveApplicantWaitlistOrder({
                        record: selectedRecord,
                        initiative: selectedInitiative,
                        allApplications,
                      });
                      const isWL = selectedRecord.status === 'waitlisted';
                      return (
                        <>
                          <div className="flex items-center gap-2.5 text-[#0F172A] dark:text-[#F1F5F9]">
                            {selectedRecord.status === 'rejected' ? (
                              <ShieldAlert className="w-5 h-5 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
                            ) : isWL ? (
                              <Clock3 className="w-5 h-5 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
                            ) : (
                              <Clock3 className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                            )}
                            <h3 className="font-display text-lg font-bold">
                              {selectedRecord.status === 'rejected'
                                ? 'لم يتم قبول طلب المشاركة في هذه المبادرة'
                                : isWL
                                  ? wlOrder.position
                                    ? `أنت في قائمة الانتظار · ترتيبك #${wlOrder.position}`
                                    : 'أنت مسجل في قائمة الانتظار'
                                  : 'طلب مشاركتك في المبادرة قيد المراجعة'}
                            </h3>
                          </div>
                          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                            {selectedRecord.status === 'rejected'
                              ? 'نعتذر، تم استيفاء المقاعد أو لم يستوفِ الطلب شروط هذه المبادرة.'
                              : isWL
                                ? `تم تسجيل رقم القيد (${selectedRecord.studentId}) ضمن قائمة الانتظار${
                                    wlOrder.totalWaitlist
                                      ? ` (إجمالي المنتظرين حالياً: ${wlOrder.totalWaitlist})`
                                      : ''
                                  }. ستتم ترقيتك وإصدار بطاقة المشارك تلقائياً عند توفر مقعد شاغر.`
                                : `تم استلام استمارتك برقم القيد (${selectedRecord.studentId}). ستُصدر لك بطاقة مشارك مخصصة وتُفتح إشعارات المبادرة فور الاعتماد.`}
                          </p>
                        </>
                      );
                    })()}
                  </div>
                ) : selectedInitiative.status === 'registration_closed' ? (
                  <div className="p-6 sm:p-8 space-y-3">
                    <div className="flex items-center gap-2.5 text-[#B45309] dark:text-[#FBBF24]">
                      <Lock className="w-5 h-5" aria-hidden="true" />
                      <h3 className="font-display text-lg font-bold">
                        باب التسجيل في هذه المبادرة مغلق حالياً
                      </h3>
                    </div>
                    <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
                      تم إيقاف استقبال طلبات المشاركة لهذه المبادرة من قبل الإدارة المشرفة.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={onApplySubmit} className="p-6 sm:p-8 space-y-5" noValidate>
                    {(() => {
                      const isWL = canJoinInitiativeWaitlist(
                        selectedInitiative,
                        getLiveAcceptedCount(selectedInitiative)
                      );
                      return (
                        <div className="space-y-2">
                          <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            {isWL
                              ? `الانضمام لقائمة الانتظار — «${selectedInitiative.title}»`
                              : `استمارة التقديم المبسطة لـ «${selectedInitiative.title}»`}
                          </h3>
                          {isWL ? (
                            <p className="text-xs text-[#92400E] dark:text-[#FCD34D] bg-[#FFFBEB] dark:bg-[#2E1F09] border border-[#FCD34D] dark:border-[#78350F] rounded-lg px-3.5 py-2.5 leading-relaxed">
                              اكتملت المقاعد المعتمدة حالياً ({selectedInitiative.capacity}). يمكنك التسجيل في قائمة الانتظار ليظهر لك ترتيبك مباشرة، وستتم ترقيتك فور توفر مقعد شاغر.
                            </p>
                          ) : (
                            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                              لا يُطلب اسم مستخدم أو رمز سري — أدخل الاسم الرباعي، رقم القيد، رقم الهاتف، والبريد الاختياري فقط.
                            </p>
                          )}
                        </div>
                      );
                    })()}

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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="ini-app-name" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                          الاسم الرباعي <span className="text-[#B91C1C] dark:text-[#FCA5A5]">*</span>
                        </label>
                        <input
                          id="ini-app-name"
                          type="text"
                          value={applicantName}
                          onChange={(e) => setApplicantName(e.target.value)}
                          placeholder="مثال: محمد علي عمر الشريف"
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                        />
                      </div>

                      <div>
                        <label htmlFor="ini-app-sid" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                          رقم القيد / الرقم الأكاديمي <span className="text-[#B91C1C] dark:text-[#FCA5A5]">*</span>
                        </label>
                        <input
                          id="ini-app-sid"
                          type="text"
                          dir="ltr"
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          placeholder="20241088"
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                        />
                      </div>

                      <div>
                        <label htmlFor="ini-app-phone" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                          رقم الهاتف <span className="text-[#B91C1C] dark:text-[#FCA5A5]">*</span>
                        </label>
                        <input
                          id="ini-app-phone"
                          type="tel"
                          dir="ltr"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0912345678"
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                        />
                      </div>

                      <div>
                        <label htmlFor="ini-app-email" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                          البريد الإلكتروني (اختياري)
                        </label>
                        <input
                          id="ini-app-email"
                          type="email"
                          dir="ltr"
                          value={applicantEmail}
                          onChange={(e) => setApplicantEmail(e.target.value)}
                          placeholder="student@example.com"
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                        />
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1A5247] space-y-4">
                      {selectedInitiative.formFields.map((field) => {
                        const inputId = `ini-field-${selectedInitiative.id}-${field.id}`;
                        const value = responses[field.id] ?? '';
                        return (
                          <div key={field.id}>
                            <label htmlFor={inputId} className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                              {field.label}{' '}
                              {field.required && <span className="text-[#B91C1C] dark:text-[#FCA5A5]">*</span>}
                            </label>
                            {field.type === 'select' && field.options ? (
                              <select
                                id={inputId}
                                value={value}
                                onChange={(e) =>
                                  setResponses((prev) => ({
                                    ...prev,
                                    [field.id]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2.5 text-sm bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                              >
                                <option value="">اختر من القائمة...</option>
                                {field.options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : field.type === 'textarea' ? (
                              <textarea
                                id={inputId}
                                rows={3}
                                value={value}
                                onChange={(e) =>
                                  setResponses((prev) => ({
                                    ...prev,
                                    [field.id]: e.target.value,
                                  }))
                                }
                                placeholder={field.placeholder ?? ''}
                                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                              />
                            ) : (
                              <input
                                id={inputId}
                                type={field.type === 'number' ? 'number' : 'text'}
                                value={value}
                                onChange={(e) =>
                                  setResponses((prev) => ({
                                    ...prev,
                                    [field.id]: e.target.value,
                                  }))
                                }
                                placeholder={field.placeholder ?? ''}
                                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1A5247] flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                        التسجيل مفتوح حتى عند إغلاق باب العضوية، وتتابع حالتك برقم القيد فقط.
                      </span>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-6 py-2.5 rounded-lg itsu-btn-growth-gradient text-sm font-semibold whitespace-nowrap disabled:opacity-60"
                      >
                        {submitting
                          ? 'جارٍ الإرسال...'
                          : canJoinInitiativeWaitlist(
                                selectedInitiative,
                                getLiveAcceptedCount(selectedInitiative)
                              )
                            ? 'الانضمام لقائمة الانتظار'
                            : 'إرسال طلب المشاركة'}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
