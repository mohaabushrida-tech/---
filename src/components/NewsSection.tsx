import {
  Award,
  CalendarClock,
  Edit3,
  GraduationCap,
  ImagePlus,
  LayoutGrid,
  Megaphone,
  Newspaper,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  createNewsPost,
  deleteNewsPost,
  updateNewsPost,
} from '../services/itsuService';
import type {
  Committee,
  NewsCategory,
  NewsPost,
  UserRole,
} from '../types/itsu';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { compressImageFileToDataUrl } from '../utils/imageCompression';
import {
  getEffectiveScopedCommitteeId,
  getRoleLabel,
  hasMinRole,
  validateNewsPostInput,
} from '../utils/rbac';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { useToast } from './ToastProvider';

interface NewsSectionProps {
  posts: NewsPost[];
  committees: Committee[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  onRequireAuth: () => void;
}

const CATEGORIES: ('الكل' | NewsCategory)[] = [
  'الكل',
  'بيان رسمي',
  'خبر طلابي',
  'إعلان أكاديمي',
  'تقرير إنجاز',
];

function getNewsCategoryBadge(cat: 'الكل' | NewsCategory) {
  switch (cat) {
    case 'بيان رسمي':
      return { Icon: Megaphone, accent: 'text-[#0369A1]', bg: 'bg-[#F0F9FF] border-[#BAE6FD]' };
    case 'إعلان أكاديمي':
      return { Icon: GraduationCap, accent: 'text-[#047857]', bg: 'bg-[#ECFDF5] border-[#A7F3D0]' };
    case 'تقرير إنجاز':
      return { Icon: Award, accent: 'text-[#B45309]', bg: 'bg-[#FFFBEB] border-[#FDE68A]' };
    case 'خبر طلابي':
      return { Icon: Newspaper, accent: 'text-[#0F172A]', bg: 'bg-[#F8FAFC] border-[#CBD5E1]' };
    default:
      return { Icon: LayoutGrid, accent: 'text-[#475569]', bg: 'bg-[#F8FAFC] border-[#E2E8F0]' };
  }
}

function formatArabicDate(iso: string): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return iso;
  return new Date(parsed).toLocaleDateString('ar-LY', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function NewsSection({
  posts,
  committees,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  onRequireAuth,
}: NewsSectionProps) {
  const confirm = useConfirm();
  const toast = useToast();

  const [categoryFilter, setCategoryFilter] = useState<'الكل' | NewsCategory>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState<NewsPost | null>(null);

  const canPublish = hasMinRole(userRole, 'committee_head');
  const canDeleteAny = hasMinRole(userRole, 'executive');
  const scopedCommitteeId = getEffectiveScopedCommitteeId(userRole, userCommitteeId);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<NewsPost | null>(null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NewsCategory>('بيان رسمي');
  const [committeeId, setCommitteeId] = useState(
    scopedCommitteeId || committees[0]?.id || 'presidency'
  );
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageCompressing, setImageCompressing] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sortedPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts
      .filter((post) => {
        if (categoryFilter !== 'الكل' && post.category !== categoryFilter) {
          return false;
        }
        if (q) {
          const hay =
            `${post.title} ${post.summary} ${post.body} ${post.committeeName} ${post.authorName}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .slice()
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [posts, categoryFilter, searchQuery]);

  const featuredPinned = useMemo(
    () => sortedPosts.find((p) => p.isPinned) ?? null,
    [sortedPosts]
  );

  const regularPosts = useMemo(
    () =>
      featuredPinned
        ? sortedPosts.filter((p) => p.id !== featuredPinned.id)
        : sortedPosts,
    [sortedPosts, featuredPinned]
  );

  const canEditPost = (post: NewsPost): boolean => {
    if (!userUid || !canPublish) return false;
    if (canDeleteAny) return true;
    if (post.authorUid === userUid) return true;
    return Boolean(scopedCommitteeId && post.committeeId === scopedCommitteeId);
  };

  const openCreateModal = () => {
    if (!userUid) {
      onRequireAuth();
      return;
    }
    setEditingPost(null);
    setTitle('');
    setSummary('');
    setBody('');
    setCategory('بيان رسمي');
    setCommitteeId(scopedCommitteeId || committees[0]?.id || 'presidency');
    setImageDataUrl('');
    setIsPinned(false);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (post: NewsPost) => {
    setEditingPost(post);
    setTitle(post.title);
    setSummary(post.summary);
    setBody(post.body);
    setCategory(post.category);
    setCommitteeId(post.committeeId || scopedCommitteeId || committees[0]?.id || 'presidency');
    setImageDataUrl(post.imageDataUrl ?? '');
    setIsPinned(post.isPinned);
    setFormError(null);
    setSelectedPost(null);
    setEditorOpen(true);
  };

  const handleNewsImageSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    setImageCompressing(true);
    try {
      const compressed = await compressImageFileToDataUrl(file, {
        maxWidth: 960,
        maxLength: 280000,
        initialQuality: 0.85,
      });
      setImageDataUrl(compressed);
    } catch (err) {
      setFormError(formatFirestoreUiError(err, 'تعذر تجهيز صورة الخبر.'));
    } finally {
      setImageCompressing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid) {
      onRequireAuth();
      return;
    }
    setFormError(null);
    const effectiveCommitteeId = scopedCommitteeId || committeeId || 'presidency';
    const validationErr = validateNewsPostInput({
      title,
      summary,
      body,
      committeeId: effectiveCommitteeId,
    });
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    const matchedCommittee = committees.find((c) => c.id === effectiveCommitteeId);
    const resolvedCommitteeName =
      matchedCommittee?.name ||
      (effectiveCommitteeId === 'presidency' ? 'المكتب التنفيذي والرئاسة' : 'لجنة مختصة');

    setSubmitting(true);
    try {
      if (editingPost) {
        await updateNewsPost({
          id: editingPost.id,
          title,
          summary,
          body,
          category,
          committeeId: effectiveCommitteeId,
          committeeName: resolvedCommitteeName,
          imageDataUrl,
          isPinned: canDeleteAny ? isPinned : editingPost.isPinned,
        });
        toast.success('تم تحديث الخبر بنجاح', title.trim());
      } else {
        await createNewsPost({
          title,
          summary,
          body,
          category,
          committeeId: effectiveCommitteeId,
          committeeName: resolvedCommitteeName,
          ...(imageDataUrl ? { imageDataUrl } : {}),
          isPinned: canDeleteAny ? isPinned : false,
          authorUid: userUid,
          authorName: userName || 'منسق الاتحاد',
          authorRoleLabel: getRoleLabel(userRole),
        });
        toast.success('تم نشر الخبر والبيان بنجاح', title.trim());
      }
      setEditorOpen(false);
      setEditingPost(null);
    } catch (err) {
      setFormError(formatFirestoreUiError(err, 'تعذر حفظ الخبر؛ تحقق من صلاحياتك.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (post: NewsPost) => {
    const confirmed = await confirm({
      title: 'تأكيد حذف الخبر أو البيان',
      message: `هل أنت متأكد من حذف «${post.title}» نهائياً من بوابة الأخبار؟`,
      confirmLabel: 'حذف نهائياً',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteNewsPost(post.id);
      if (selectedPost?.id === post.id) {
        setSelectedPost(null);
      }
      toast.info('تم حذف الخبر', post.title);
    } catch (err) {
      toast.error(
        'تعذر حذف الخبر',
        formatFirestoreUiError(err, 'تحقق من اتصالك بالشبكة.')
      );
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0369A1]">
            <Newspaper className="w-4 h-4" aria-hidden="true" />
            <span>المركز الإعلامي والبيانات الرسمية</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
            الأخبار والبيانات الرسمية
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl leading-relaxed">
            البيانات الرسمية، أخبار اللجان، والتنبيهات الأكاديمية في مكان واحد وواضح.
          </p>
        </div>

        {canPublish && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E293B] transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>نشر خبر أو بيان رسمي</span>
          </button>
        )}
      </header>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap" role="tablist" aria-label="تصفية الأخبار">
          {CATEGORIES.map((cat) => {
            const active = categoryFilter === cat;
            const { Icon } = getNewsCategoryBadge(cat);
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{cat}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في العناوين أو اللجان..."
            aria-label="ابحث في الأخبار والبيانات"
            className="w-full pr-9 pl-3 py-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-xs text-[#0F172A] focus:outline-none focus:border-[#0284C7]"
          />
        </div>
      </div>

      {sortedPosts.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          illustration="news"
          title={searchQuery || categoryFilter !== 'الكل' ? 'لا توجد نتائج مطابقة' : 'لا توجد أخبار منشورة حالياً'}
          description={
            searchQuery || categoryFilter !== 'الكل'
              ? 'جرّب تعديل كلمات البحث أو العودة لتصنيف «الكل».'
              : 'تظهر هنا البيانات الرسمية وأخبار اللجان فور نشرها.'
          }
          actionLabel={
            searchQuery || categoryFilter !== 'الكل'
              ? 'إعادة ضبط البحث'
              : canPublish
                ? 'نشر أول بيان رسمي'
                : undefined
          }
          onAction={
            searchQuery || categoryFilter !== 'الكل'
              ? () => {
                  setSearchQuery('');
                  setCategoryFilter('الكل');
                }
              : canPublish
                ? openCreateModal
                : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Pinned Featured Post */}
          {featuredPinned && (
            <article className="relative bg-[#0F172A] text-white rounded-xl overflow-hidden border border-[#1E293B] grid grid-cols-1 lg:grid-cols-12">
              {featuredPinned.imageDataUrl && (
                <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto lg:min-h-[260px] bg-[#1E293B]">
                  <img
                    src={featuredPinned.imageDataUrl}
                    alt={featuredPinned.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className={`${featuredPinned.imageDataUrl ? 'lg:col-span-7' : 'lg:col-span-12'} p-6 sm:p-8 flex flex-col justify-between`}>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0284C7] text-white font-bold">
                        <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>بيان مثبت</span>
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-white/10 text-[#E2E8F0] font-semibold">
                        {featuredPinned.category}
                      </span>
                      <span className="text-[#CBD5E1] font-medium">
                        {featuredPinned.committeeName}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#CBD5E1] font-mono-tabular">
                      <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{formatArabicDate(featuredPinned.createdAt)}</span>
                    </span>
                  </div>

                  <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                    {featuredPinned.title}
                  </h2>
                  <p className="mt-2.5 text-sm text-[#E2E8F0] leading-relaxed max-w-3xl">
                    {featuredPinned.summary}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#CBD5E1]">
                    صدر عن: <strong className="text-white">{featuredPinned.authorName}</strong> ·{' '}
                    {featuredPinned.authorRoleLabel}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPost(featuredPinned)}
                      className="px-4 py-2 rounded-lg bg-white text-[#0F172A] text-xs font-bold hover:bg-[#F1F5F9] transition-colors"
                    >
                      قراءة البيان كاملاً
                    </button>
                    {canEditPost(featuredPinned) && (
                      <button
                        type="button"
                        onClick={() => openEditModal(featuredPinned)}
                        aria-label={`تعديل ${featuredPinned.title}`}
                        className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                    {canDeleteAny && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(featuredPinned)}
                        aria-label={`حذف ${featuredPinned.title}`}
                        className="p-2 rounded-lg bg-[#991B1B]/40 text-[#FECACA] hover:bg-[#991B1B]/70 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Editorial Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {regularPosts.map((post) => (
              <article
                key={post.id}
                className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#0284C7] transition-colors"
              >
                <div>
                  {post.imageDataUrl ? (
                    <button
                      type="button"
                      onClick={() => setSelectedPost(post)}
                      className="block w-full aspect-[16/9] bg-[#F1F5F9] overflow-hidden"
                      aria-label={`عرض ${post.title}`}
                    >
                      <img
                        src={post.imageDataUrl}
                        alt={post.title}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ) : (
                    (() => {
                      const { Icon, accent, bg } = getNewsCategoryBadge(post.category);
                      return (
                        <div className={`px-5 py-3 border-b ${bg} flex items-center justify-between`}>
                          <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${accent}`}>
                            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{post.category}</span>
                          </span>
                          <span className="text-[11px] text-[#64748B] font-mono-tabular">
                            {formatArabicDate(post.createdAt)}
                          </span>
                        </div>
                      );
                    })()
                  )}
                  <div className="p-5 pb-0">
                    {post.imageDataUrl && (
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2.5 py-1 rounded-md bg-[#F0F9FF] border border-[#BAE6FD] text-[#0369A1] text-[11px] font-bold">
                          {post.category}
                        </span>
                        <span className="text-[11px] text-[#64748B] font-mono-tabular">
                          {formatArabicDate(post.createdAt)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-xs text-[#475569] mb-2">
                      <CommitteeMarker
                        committeeId={post.committeeId || 'presidency'}
                        committeeName={post.committeeName}
                        compact
                      />
                    </div>

                    <h3 className="font-display text-base font-bold text-[#0F172A] leading-snug">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-xs text-[#475569] leading-relaxed line-clamp-3">
                      {post.summary}
                    </p>
                  </div>
                </div>

                <div className="mx-5 mb-5 mt-5 pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPost(post)}
                    className="text-xs font-bold text-[#0369A1] hover:underline"
                  >
                    اقرأ التفاصيل
                  </button>
                  <div className="flex items-center gap-1.5">
                    {canEditPost(post) && (
                      <button
                        type="button"
                        onClick={() => openEditModal(post)}
                        aria-label={`تعديل ${post.title}`}
                        className="p-1.5 rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {canDeleteAny && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(post)}
                        aria-label={`حذف ${post.title}`}
                        className="p-1.5 rounded-md text-[#B91C1C] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Full Reader Modal */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-reader-title"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="itsu-sheet-enter bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-8 shadow-xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-md bg-[#F0F9FF] text-[#0369A1] font-bold">
                    {selectedPost.category}
                  </span>
                  <span className="text-[#475569] font-medium">{selectedPost.committeeName}</span>
                  <span className="text-[#64748B] font-mono-tabular">
                    {formatArabicDate(selectedPost.createdAt)}
                  </span>
                </div>
                <h2
                  id="news-reader-title"
                  className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A]"
                >
                  {selectedPost.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="إغلاق نافذة القراءة"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {selectedPost.imageDataUrl && (
              <div className="rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#0F172A] max-h-72">
                <img
                  src={selectedPost.imageDataUrl}
                  alt={selectedPost.title}
                  className="w-full h-full max-h-72 object-cover"
                />
              </div>
            )}

            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 text-xs sm:text-sm text-[#334155] font-medium leading-relaxed">
              {selectedPost.summary}
            </div>

            <div className="text-sm text-[#0F172A] leading-loose whitespace-pre-line">
              {selectedPost.body}
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569]">
              <div>
                المصدر: <strong className="text-[#0F172A]">{selectedPost.authorName}</strong> (
                {selectedPost.authorRoleLabel})
              </div>
              <div className="flex items-center gap-2">
                {canEditPost(selectedPost) && (
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedPost)}
                    className="px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] text-[#0F172A] font-semibold hover:bg-[#F8FAFC]"
                  >
                    تعديل الخبر
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedPost(null)}
                  className="px-4 py-1.5 rounded-lg bg-[#0F172A] text-white font-semibold"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit News Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-editor-title"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="itsu-sheet-enter bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto p-5 sm:p-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-7 shadow-xl space-y-4"
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] pb-3.5">
              <h2
                id="news-editor-title"
                className="font-display text-lg font-extrabold text-[#0F172A]"
              >
                {editingPost ? 'تعديل الخبر / البيان الرسمي' : 'نشر خبر أو بيان رسمي جديد'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="إغلاق محرر الأخبار"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] font-medium">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  التصنيف التحريري
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NewsCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs text-[#0F172A] bg-white focus:outline-none focus:border-[#0284C7]"
                >
                  {CATEGORIES.filter((c): c is NewsCategory => c !== 'الكل').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  اللجنة / الجهة المصدرة
                </label>
                <select
                  value={scopedCommitteeId || committeeId}
                  disabled={Boolean(scopedCommitteeId)}
                  onChange={(e) => setCommitteeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs text-[#0F172A] bg-white disabled:bg-[#F8FAFC] focus:outline-none focus:border-[#0284C7]"
                >
                  <option value="presidency">المكتب التنفيذي والرئاسة</option>
                  {committees.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                عنوان الخبر أو البيان *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: اعتماد جدول الورش التدريبية للفصل الدراسي الحالي"
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                الملخص التنفيذي للواجهة الرئيسية *
              </label>
              <textarea
                required
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="ملخص واضح ومختصر يظهر في الصفحة الرئيسية وبطاقات الأخبار..."
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                النص الكامل للتفاصيل *
              </label>
              <textarea
                required
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب كامل تفاصيل الإعلان أو التغطية أو التقرير هنا..."
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            {/* Optional News Cover Image */}
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A]">صورة مرفقة للخبر (اختياري)</span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:border-[#0284C7] text-xs font-semibold text-[#0F172A] cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>{imageCompressing ? 'جارٍ التجهيز...' : imageDataUrl ? 'تغيير الصورة' : 'رفع صورة'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleNewsImageSelect}
                      className="sr-only"
                    />
                  </label>
                  {imageDataUrl && (
                    <button
                      type="button"
                      onClick={() => setImageDataUrl('')}
                      className="px-2.5 py-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#B91C1C]"
                    >
                      إزالة
                    </button>
                  )}
                </div>
              </div>
              {imageDataUrl && (
                <div className="rounded-lg overflow-hidden border border-[#CBD5E1] max-h-40 bg-white">
                  <img src={imageDataUrl} alt="معاينة صورة الخبر" className="w-full h-40 object-cover" />
                </div>
              )}
            </div>

            {canDeleteAny && (
              <label className="inline-flex items-center gap-2 text-xs text-[#0F172A] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="rounded border-[#CBD5E1] text-[#0284C7]"
                />
                <span>تثبيت هذا البيان في صدارة مركز الأخبار (للمكتب التنفيذي والرئيس)</span>
              </label>
            )}

            <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-bold hover:bg-[#1E293B] disabled:opacity-60"
              >
                {submitting
                  ? 'جاري الحفظ...'
                  : editingPost
                    ? 'حفظ التعديلات'
                    : 'اعتماد ونشر الخبر'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
