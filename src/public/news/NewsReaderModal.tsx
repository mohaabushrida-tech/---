/**
 * بوابة الطلبة العامة · الأخبار والبيانات الرسمية
 * أبرز الصادرات: NewsReaderModal
 */
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { NewsPost } from '../../types/itsu';
import {
  applyDocumentShareMetadata,
  buildNewsReferenceCode,
  buildNewsShareMetadata,
  calculateNewsReadingMinutes,
  formatNewsReadingTimeArabic,
  NEWS_PUBLICATION_STATUS_LABELS,
  resolveNewsPublicationStatus,
  snapshotCurrentShareMetadata,
} from '../../utils/portal/newsEditorial';
import { triggerIsolatedPrint } from '../../utils/media/printSystem';
import { ItsuLogo } from '../../core/ui/ItsuBrand';

interface NewsReaderModalProps {
  post: NewsPost | null;
  gallery: string[];
  canEdit: boolean;
  onShare: (post: NewsPost) => void;
  onEdit: (post: NewsPost) => void;
  onClose: () => void;
}

function formatArabicDateFull(iso: string): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return iso;
  return new Date(parsed).toLocaleDateString('ar-LY', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function NewsReaderModal({
  post,
  gallery,
  canEdit,
  onShare,
  onEdit,
  onClose,
}: NewsReaderModalProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const printSheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveIdx(0);
  }, [post?.id]);

  // Dynamically sync page title & OpenGraph/Twitter meta tags while reading an article
  useEffect(() => {
    if (!post) return;
    const prevMeta = snapshotCurrentShareMetadata();
    applyDocumentShareMetadata(buildNewsShareMetadata(post));
    return () => {
      if (prevMeta) {
        applyDocumentShareMetadata(prevMeta);
      }
    };
  }, [post]);

  // Close cleanly on Escape key
  useEffect(() => {
    if (!post) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [post, onClose]);

  if (!post) return null;

  const status = resolveNewsPublicationStatus(post);
  const readingMinutes = calculateNewsReadingMinutes(post);
  const readingLabel = formatNewsReadingTimeArabic(readingMinutes);
  const refCode = buildNewsReferenceCode(post.id);
  const safeIdx = gallery.length > 0 ? Math.min(activeIdx, gallery.length - 1) : 0;
  const coverImage = gallery[0];

  const handlePrintStatement = () => {
    triggerIsolatedPrint(printSheetRef.current, 'a4-portrait');
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-[#0F172A]/60 dark:bg-[#020617]/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="news-reader-title"
        onClick={onClose}
      >
        <article
          className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-2xl max-w-3xl w-full max-h-[90dvh] sm:max-h-[88dvh] flex flex-col overflow-hidden shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="shrink-0 px-5 sm:px-8 pt-3 sm:pt-6 pb-4 border-b border-[#E2E8F0] dark:border-[#203959]">
            <div
              className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto mb-3 sm:hidden"
              aria-hidden="true"
            />
            <header className="flex items-start justify-between gap-4">
              <div className="space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
                  <span className="font-bold text-[#0369A1] dark:text-[#38BDF8]">
                    {post.category}
                  </span>
                  {status !== 'published' && (
                    <>
                      <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
                        ·
                      </span>
                      <span className="font-bold text-[#B45309] dark:text-[#FBBF24]">
                        {NEWS_PUBLICATION_STATUS_LABELS[status]}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
                    ·
                  </span>
                  <span className="text-[#475569] dark:text-[#CBD5E1] font-medium">
                    {post.committeeName}
                  </span>
                  <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
                    ·
                  </span>
                  <span className="text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
                    {formatArabicDateFull(post.createdAt)}
                  </span>
                  <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#475569] dark:text-[#94A3B8] font-medium">
                    <Clock3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{readingLabel}</span>
                  </span>
                </div>

                <h2
                  id="news-reader-title"
                  className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] leading-snug"
                >
                  {post.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق نافذة القراءة"
                className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#132944]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 py-5 sm:py-6 space-y-6">
            {gallery.length > 0 && (
              <div className="space-y-2.5">
                <div className="relative rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#203959] bg-[#F1F5F9] dark:bg-[#0B1726] h-56 sm:h-72">
                  <img
                    src={gallery[safeIdx]}
                    alt={`${post.title} — صورة ${safeIdx + 1}`}
                    className="w-full h-full object-contain"
                  />
                  {gallery.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveIdx((safeIdx - 1 + gallery.length) % gallery.length)
                        }
                        aria-label="الصورة السابقة"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0F172A]/75 text-white flex items-center justify-center hover:bg-[#0F172A]"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveIdx((safeIdx + 1) % gallery.length)}
                        aria-label="الصورة التالية"
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0F172A]/75 text-white flex items-center justify-center hover:bg-[#0F172A]"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-[#0F172A]/80 text-white text-[11px] font-bold font-mono-tabular">
                        {safeIdx + 1} / {gallery.length}
                      </span>
                    </>
                  )}
                </div>
                {gallery.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {gallery.map((url, idx) => (
                      <button
                        key={`${url.slice(0, 28)}-${idx}`}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                          safeIdx === idx
                            ? 'border-[#0284C7] ring-2 ring-[#0284C7]/25'
                            : 'border-[#E2E8F0] dark:border-[#203959] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={url}
                          alt={`صورة مصغرة ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Comfortable editorial column */}
            <div className="mx-auto max-w-[65ch] space-y-5">
              <p className="bg-[#F8FAFC] dark:bg-[#102238] border-r-4 border-[#0284C7] dark:border-[#38BDF8] rounded-lg p-4 sm:p-5 text-sm sm:text-base text-[#1E293B] dark:text-[#E2E8F0] font-semibold leading-relaxed">
                {post.summary}
              </p>

              <div className="text-[15px] sm:text-base text-[#0F172A] dark:text-[#E2E8F0] leading-[1.95] whitespace-pre-line">
                {post.body}
              </div>
            </div>
          </div>

          <footer className="shrink-0 px-5 sm:px-8 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4 border-t border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC]/90 dark:bg-[#0B1726]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#475569] dark:text-[#94A3B8]">
            <div className="space-y-0.5 min-w-0">
              <div>
                المصدر:{' '}
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                  {post.authorName}
                </strong>{' '}
                · {post.authorRoleLabel}
              </div>
              <div className="font-mono-tabular text-[11px]">
                الرقم المرجعي: {refCode}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrintStatement}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة بيان رسمي A4</span>
              </button>
              <button
                type="button"
                onClick={() => onShare(post)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#BAE6FD] dark:border-[#1D4B73] bg-[#F0F9FF] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#7DD3FC] font-semibold hover:opacity-90"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>مشاركة الرابط</span>
              </button>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(post)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-[#0F172A] dark:text-[#F1F5F9] font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
                >
                  تعديل
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-1.5 rounded-lg itsu-btn-sovereign-gradient font-semibold"
              >
                إغلاق
              </button>
            </div>
          </footer>
        </article>
      </div>

      {/* Off-screen Official A4 Portrait Statement Print Sheet */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
        <div
          ref={printSheetRef}
          dir="rtl"
          className="w-[210mm] min-h-[297mm] bg-white text-[#0F172A] p-[18mm] flex flex-col justify-between font-sans"
        >
          <div className="space-y-6">
            {/* Official Letterhead */}
            <div className="border-b-2 border-[#0F172A] pb-4 flex items-center justify-between gap-4">
              <div>
                <ItsuLogo
                  variant="horizontal"
                  theme="dark"
                  brandName="اتحاد طلبة كلية تقنية المعلومات"
                  institutionSubtitle="جامعة سبها · الجمهورية الليبية"
                />
              </div>
              <div className="text-left text-[11px] leading-relaxed font-mono-tabular text-[#334155]">
                <div className="font-bold text-[#0F172A]">{post.category}</div>
                <div>المرجع: {refCode}</div>
                <div>التاريخ: {formatArabicDateFull(post.createdAt)}</div>
              </div>
            </div>

            <div className="text-center space-y-2 py-2">
              <div className="text-xs font-bold text-[#0369A1] tracking-wide">
                {post.committeeName}
              </div>
              <h1 className="text-2xl font-extrabold text-[#0F172A] leading-snug">
                {post.title}
              </h1>
            </div>

            <div className="bg-[#F8FAFC] border-r-4 border-[#0284C7] p-4 rounded text-sm font-semibold text-[#1E293B] leading-relaxed">
              {post.summary}
            </div>

            {coverImage && (
              <div className="rounded overflow-hidden border border-[#E2E8F0] max-h-[65mm] flex items-center justify-center bg-[#F8FAFC]">
                <img
                  src={coverImage}
                  alt={post.title}
                  className="max-h-[65mm] w-auto object-contain"
                />
              </div>
            )}

            <div className="text-[14px] leading-[2] text-[#0F172A] whitespace-pre-line text-justify">
              {post.body}
            </div>
          </div>

          {/* Official Footer & Signature */}
          <div className="pt-8 mt-10 space-y-6">
            <div className="flex items-end justify-between border-t border-[#CBD5E1] pt-5 text-xs">
              <div className="space-y-1">
                <div className="text-[#64748B]">صادر عن</div>
                <div className="font-bold text-[#0F172A] text-sm">{post.authorName}</div>
                <div className="text-[#334155]">{post.authorRoleLabel}</div>
              </div>
              <div className="text-center space-y-4">
                <div className="text-[#64748B]">الاعتماد والختم الرسمي</div>
                <div className="w-40 border-b border-dashed border-[#64748B]" />
              </div>
            </div>
            <div className="border-t border-[#E2E8F0] pt-3 flex items-center justify-between text-[10px] text-[#64748B] font-mono-tabular">
              <span>اتحاد طلبة كلية تقنية المعلومات (ITSU) — جامعة سبها</span>
              <span>itsu.fit.sebhau.edu.ly · {refCode}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
