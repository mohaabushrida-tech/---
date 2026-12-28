/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: SectionLoadingSkeleton
 */
interface SectionLoadingSkeletonProps {
  variant?: 'page' | 'dashboard' | 'panel';
  label?: string;
}

export function SectionLoadingSkeleton({
  variant = 'page',
  label = 'جارٍ تحميل المحتوى...',
}: SectionLoadingSkeletonProps) {
  if (variant === 'panel') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 space-y-4"
      >
        <span className="sr-only">{label}</span>
        <div className="flex items-center justify-between gap-3">
          <div className="h-5 w-44 rounded-md itsu-skeleton" />
          <div className="h-8 w-24 rounded-lg itsu-skeleton" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="h-28 rounded-xl itsu-skeleton" />
          <div className="h-28 rounded-xl itsu-skeleton" />
        </div>
      </div>
    );
  }

  if (variant === 'dashboard') {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <span className="sr-only">{label}</span>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-2.5"
            >
              <div className="h-3.5 w-20 rounded itsu-skeleton" />
              <div className="h-7 w-16 rounded-md itsu-skeleton" />
              <div className="h-3 w-24 rounded itsu-skeleton" />
            </div>
          ))}
        </div>
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="h-5 w-48 rounded itsu-skeleton" />
            <div className="h-9 w-28 rounded-lg itsu-skeleton" />
          </div>
          <div className="space-y-2.5 pt-1">
            <div className="h-11 w-full rounded-lg itsu-skeleton" />
            <div className="h-11 w-full rounded-lg itsu-skeleton" />
            <div className="h-11 w-4/5 rounded-lg itsu-skeleton" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className="space-y-5">
      <span className="sr-only">{label}</span>
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 space-y-3">
        <div className="h-4 w-28 rounded-md itsu-skeleton" />
        <div className="h-7 w-64 max-w-full rounded-md itsu-skeleton" />
        <div className="h-4 w-96 max-w-full rounded itsu-skeleton" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="h-4 w-20 rounded itsu-skeleton" />
              <div className="h-4 w-12 rounded itsu-skeleton" />
            </div>
            <div className="h-5 w-4/5 rounded itsu-skeleton" />
            <div className="h-4 w-full rounded itsu-skeleton" />
            <div className="h-4 w-2/3 rounded itsu-skeleton" />
          </div>
        ))}
      </div>
    </div>
  );
}
