import { ArrowLeft } from 'lucide-react';
import type { NavSection, UserRole } from '../../types/itsu';
import { canAccessStudio, STUDIO_REGISTRY } from '../../utils/studioCore';
import { CommitteeEmblem } from '../CommitteeEmblem';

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
  onRequireAuth,
}: FeaturedStudiosStripProps) {
  const entries = STUDIO_REGISTRY.map((studio) => ({
    studio,
    accessible:
      isSignedIn &&
      isApprovedMember &&
      canAccessStudio({
        studioId: studio.id,
        role: userRole,
        userCommitteeId,
        hasMediaPermission,
      }),
  }));

  const orderedEntries = isMemberView
    ? [...entries].sort((a, b) => Number(b.accessible) - Number(a.accessible))
    : entries;

  return (
    <section
      aria-labelledby="featured-studios-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b itsu-border-theme">
        <div className="space-y-1">
          <div className="text-xs font-bold itsu-accent-text">
            {isMemberView ? 'مساحات عمل اللجان المتخصصة' : 'العمل المؤسسي الرقمي'}
          </div>
          <h2
            id="featured-studios-heading"
            className="font-display text-xl sm:text-2xl font-extrabold itsu-primary-text"
          >
            {isMemberView ? 'استوديوهات اللجان الستة' : 'كيف تعمل لجان الاتحاد رقمياً؟'}
          </h2>
          <p className="text-xs sm:text-sm itsu-neutral-text max-w-2xl">
            {isMemberView
              ? 'الأقسام المتاحة لحسابك تظهر أولاً؛ ويحصل كل استوديو على هويته اللونية الخاصة فور دخوله فقط.'
              : 'تعمل كل لجنة عبر استوديو رقمي موحّد لتنظيم الفعاليات والمحتوى والمشاريع، وتظهر مخرجاتها هنا لخدمة جميع الطلبة.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {orderedEntries.map(({ studio, accessible }) => (
          <button
            key={studio.id}
            type="button"
            onClick={() => {
              if (!isSignedIn) {
                onRequireAuth();
                return;
              }
              if (accessible) {
                onNavigate(studio.section);
              } else {
                onNavigate('committee_hub');
              }
            }}
            className="group relative overflow-hidden rounded-2xl border itsu-glass-card itsu-card-hover p-5 text-right flex flex-col h-full transition-all hover:shadow-[0_10px_28px_rgba(2,132,199,0.1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7]"
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="flex items-center gap-3 min-w-0">
                <CommitteeEmblem
                  committeeId={studio.id}
                  committeeName={studio.label}
                  size={40}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold itsu-accent-text truncate">
                    {studio.kicker}
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold itsu-primary-text truncate">
                    {studio.label}
                  </h3>
                </div>
              </div>
              {accessible && (
                <span className="shrink-0 mt-1 px-2 py-0.5 rounded-md bg-[#ECFDF5] dark:bg-[#0A2E26] border border-[#A7F3D0] dark:border-[#1A5247] text-[#047857] dark:text-[#6EE7B7] text-[10px] font-bold whitespace-nowrap">
                  متاح لك
                </span>
              )}
            </div>

            <p className="mt-3.5 flex-1 text-xs itsu-neutral-text leading-relaxed line-clamp-2">
              {studio.description}
            </p>

            <div className="mt-4 w-full pt-3 border-t itsu-border-theme flex items-center justify-between text-xs font-bold itsu-accent-text">
              <span>
                {accessible
                  ? 'فتح الاستوديو'
                  : isMemberView
                    ? 'مخصّص لأعضاء هذه اللجنة'
                    : 'دخول أعضاء اللجنة'}
              </span>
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
