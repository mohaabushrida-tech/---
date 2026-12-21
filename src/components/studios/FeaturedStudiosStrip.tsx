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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#0369A1] dark:text-[#38BDF8]">
            {isMemberView ? 'مساحات عمل اللجان المتخصصة' : 'العمل المؤسسي الرقمي'}
          </div>
          <h2
            id="featured-studios-heading"
            className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            {isMemberView ? 'استوديوهات اللجان المستقلة' : 'كيف تعمل لجان الاتحاد رقمياً؟'}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] max-w-2xl">
            {isMemberView
              ? 'الأقسام المتاحة لحسابك تظهر أولاً؛ ولكل لجنة هوية فرعية متناسقة مع الهوية الرئيسية للاتحاد.'
              : 'تستخدم كل لجنة استوديو رقمياً داخلياً خاصاً بأعضائها لتنظيم الفعاليات والمحتوى والمشاريع، وتظهر مخرجاتها هنا لخدمة جميع الطلبة.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {orderedEntries.map(({ studio, accessible }) => {
          return (
            <button
              key={studio.id}
              type="button"
              data-studio-theme={studio.id}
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
              className={`group relative overflow-hidden rounded-xl border ${studio.borderAccentClass} bg-white dark:bg-[#0E1C2F] p-4 sm:p-5 text-right flex flex-col h-full transition-all hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7]`}
            >
              <div
                className="absolute inset-x-0 top-0 h-[3px]"
                style={{ backgroundColor: studio.accentHex }}
                aria-hidden="true"
              />
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="flex items-center gap-3 min-w-0">
                  <CommitteeEmblem
                    committeeId={studio.id}
                    committeeName={studio.label}
                    size={38}
                  />
                  <div className="min-w-0">
                    <div className={`text-[11px] font-bold truncate ${studio.textAccentClass}`}>
                      {studio.kicker}
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-extrabold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {studio.label}
                    </h3>
                  </div>
                </div>
                {accessible && (
                  <span className="shrink-0 mt-1 px-2 py-0.5 rounded-md border itsu-studio-surface text-[10px] font-bold whitespace-nowrap">
                    متاح لك
                  </span>
                )}
              </div>

              <p className="mt-3 flex-1 text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed line-clamp-2">
                {studio.description}
              </p>

              <div className="mt-4 w-full pt-3 border-t border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between text-xs font-bold">
                <span className={studio.textAccentClass}>
                  {accessible
                    ? 'فتح الاستوديو'
                    : isMemberView
                      ? 'مخصّص لأعضاء هذه اللجنة'
                      : 'دخول أعضاء اللجنة'}
                </span>
                <ArrowLeft
                  className={`w-4 h-4 transition-transform group-hover:-translate-x-1 ${studio.textAccentClass}`}
                  aria-hidden="true"
                />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
