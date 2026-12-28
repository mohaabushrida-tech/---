/**
 * مساحة فريق الاتحاد · أدوات اللجان التخصصية
 * أبرز الصادرات: FeaturedStudiosStrip
 */
import { ArrowLeft } from 'lucide-react';
import type { NavSection, UserRole } from '../../types/itsu';
import {
  filterVisibleOverviewStudios,
  getCommitteeFriendlyLabel,
  PUBLIC_COMMITTEES_OVERVIEW,
} from '../../utils/committees/studioNav';
import { CommitteeEmblem } from '../../core/ui/CommitteeEmblem';

interface FeaturedStudiosStripProps {
  isSignedIn: boolean;
  isApprovedMember: boolean;
  isMemberView?: boolean;
  userRole: UserRole;
  userCommitteeId?: string;
  hasMediaPermission?: boolean;
  onNavigate: (section: NavSection) => void;
  onRequireAuth: () => void;
}

export function FeaturedStudiosStrip({
  isSignedIn,
  isApprovedMember,
  isMemberView = false,
  userRole,
  userCommitteeId,
  hasMediaPermission,
  onNavigate,
}: FeaturedStudiosStripProps) {
  // Public / visitor showcase: clean "تعريف باللجان" directory with zero locked studio doors
  if (!isMemberView) {
    return (
      <section aria-labelledby="public-committees-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b itsu-border-theme">
          <div className="space-y-1">
            <div className="text-xs font-bold itsu-accent-text">هيكل الاتحاد</div>
            <h2
              id="public-committees-heading"
              className="font-display text-xl sm:text-2xl font-extrabold itsu-primary-text"
            >
              تعريف باللجان
            </h2>
            <p className="text-xs sm:text-sm itsu-neutral-text max-w-2xl">
              يعمل اتحاد طلبة كلية تقنية المعلومات عبر ست لجان متكاملة لخدمة الطلبة وتنظيم الأنشطة ودعم المسيرة الأكاديمية.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('membership')}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#CBD5E1] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] hover:text-[#0369A1] dark:hover:text-[#38BDF8] transition-colors whitespace-nowrap"
          >
            <span>انضم إلى إحدى اللجان</span>
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PUBLIC_COMMITTEES_OVERVIEW.map((committee) => (
            <article
              key={committee.id}
              className="rounded-2xl border itsu-glass-card p-5 flex flex-col h-full text-right"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CommitteeEmblem
                  committeeId={committee.id}
                  committeeName={committee.title}
                  size={40}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold itsu-accent-text truncate">
                    {committee.roleLabel}
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold itsu-primary-text truncate">
                    {committee.title}
                  </h3>
                </div>
              </div>

              <p className="mt-3.5 flex-1 text-xs itsu-neutral-text leading-relaxed">
                {committee.summary}
              </p>

              <div className="mt-4 pt-3 border-t itsu-border-theme text-[11px] font-semibold text-[#047857] dark:text-[#6EE7B7]">
                {committee.studentValue}
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  // Signed-in approved member view: show ONLY permitted committee workspace(s) — zero locked rooms
  const permittedStudios = filterVisibleOverviewStudios({
    isSignedIn,
    isApprovedMember,
    role: userRole,
    userCommitteeId,
    hasMediaPermission,
  });

  if (permittedStudios.length === 0) {
    return null;
  }

  const isSingle = permittedStudios.length === 1;

  return (
    <section aria-labelledby="member-committee-tools-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b itsu-border-theme">
        <div className="space-y-1">
          <div className="text-xs font-bold itsu-accent-text">
            {isSingle ? 'مساحة عملك' : 'متابعة اللجان'}
          </div>
          <h2
            id="member-committee-tools-heading"
            className="font-display text-xl sm:text-2xl font-extrabold itsu-primary-text"
          >
            {isSingle ? 'أدوات لجنتي' : 'اللجان المتاحة لإشرافك'}
          </h2>
          <p className="text-xs sm:text-sm itsu-neutral-text max-w-2xl">
            {isSingle
              ? 'تظهر لك هنا فقط مساحة لجنتك وأدواتها الخاصة؛ والأوراق الرسمية موجودة في قسم «القوالب الإدارية».'
              : 'وصول سريع إلى اللجان المتاحة لحسابك، بينما تبقى جميع الخطابات والوثائق الرسمية في «القوالب الإدارية».'}
          </p>
        </div>
      </div>

      <div
        className={`grid grid-cols-1 gap-4 ${
          isSingle ? 'max-w-xl' : 'sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {permittedStudios.map((studio) => (
          <button
            key={studio.id}
            type="button"
            onClick={() => onNavigate(studio.section)}
            className="group relative overflow-hidden rounded-2xl border itsu-glass-card itsu-card-hover p-5 text-right flex flex-col h-full transition-all hover:shadow-[0_10px_28px_rgba(2,132,199,0.1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7]"
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="flex items-center gap-3 min-w-0">
                <CommitteeEmblem
                  committeeId={studio.id}
                  committeeName={getCommitteeFriendlyLabel(studio.id)}
                  size={40}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold itsu-accent-text truncate">
                    {studio.kicker}
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold itsu-primary-text truncate">
                    {getCommitteeFriendlyLabel(studio.id)}
                  </h3>
                </div>
              </div>
            </div>

            <p className="mt-3.5 flex-1 text-xs itsu-neutral-text leading-relaxed line-clamp-2">
              {studio.description}
            </p>

            <div className="mt-4 w-full pt-3 border-t itsu-border-theme flex items-center justify-between text-xs font-bold itsu-accent-text">
              <span>فتح الأدوات</span>
              <ArrowLeft
                className="w-4 h-4 transition-transform group-hover:-translate-x-1"
                aria-hidden="true"
              />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
