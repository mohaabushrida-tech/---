import {
  Award,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Edit3,
  GraduationCap,
  ImagePlus,
  LayoutGrid,
  Megaphone,
  Newspaper,
  Pin,
  Plus,
  Search,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  createNewsPost,
  deleteNewsPost,
  updateNewsPost,
} from '../services/itsuService';
import { matchesArabicSearch } from '../utils/arabicSearch';
import { buildActivityShareUrl } from '../utils/cardVerification';
import type {
  Committee,
  NewsCategory,
  NewsDraftPrefill,
  NewsPost,
  UserRole,
} from '../types/itsu';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { uploadImageToStorageOrDataUrl } from '../services/storageService';
import {
  getEffectiveScopedCommitteeId,
  getRoleLabel,
  hasMinRole,
  validateNewsPostInput,
} from '../utils/rbac';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { SectionVisualBanner } from './SectionVisualBanner';
import { useToast } from './ToastProvider';

interface NewsSectionProps {
  posts: NewsPost[];
  committees: Committee[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  focusedPostId?: string;
  draftPrefill?: NewsDraftPrefill | null;
  onClearDraftPrefill?: () => void;
  hasMoreNews?: boolean;
  onLoadMoreNews?: () => void;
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
      return { Icon: Megaphone, accent: 'text-[#0369A1] dark:text-[#38BDF8]', bg: 'bg-[#F0F9FF] dark:bg-[#0C2A44] border-[#BAE6FD] dark:border-[#1D4B73]' };
    case 'إعلان أكاديمي':
      return { Icon: GraduationCap, accent: 'text-[#047857] dark:text-[#34D399]', bg: 'bg-[#ECFDF5] dark:bg-[#0A2E26] border-[#A7F3D0] dark:border-[#1A5247]' };
    case 'تقرير إنجاز':
      return { Icon: Award, accent: 'text-[#B45309] dark:text-[#FBBF24]', bg: 'bg-[#FFFBEB] dark:bg-[#2F2107] border-[#FDE68A] dark:border-[#78350F]' };
    case 'خبر طلابي':
      return { Icon: Newspaper, accent: 'text-[#0F172A] dark:text-[#F1F5F9]', bg: 'bg-[#F8FAFC] dark:bg-[#112238] border-[#CBD5E1] dark:border-[#244166]' };
    default:
      return { Icon: LayoutGrid, accent: 'text-[#475569] dark:text-[#94A3B8]', bg: 'bg-[#F8FAFC] dark:bg-[#112238] border-[#E2E8F0] dark:border-[#203959]' };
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

const MAX_NEWS_IMAGES = 4;

function getPostGallery(post: NewsPost): string[] {
  const candidates = [
    ...(Array.isArray(post.imageGalleryUrls) ? post.imageGalleryUrls : []),
    ...(post.imageDataUrl ? [post.imageDataUrl] : []),
  ]
    .map((u) => u.trim())
    .filter((u) => u.length > 0);
  return Array.from(new Set(candidates)).slice(0, MAX_NEWS_IMAGES);
}

export function NewsSection({
  posts,
  committees,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  focusedPostId,
  draftPrefill = null,
  onClearDraftPrefill,
  hasMoreNews = false,
  onLoadMoreNews,
  onRequireAuth,
}: NewsSectionProps) {
  const confirm = useConfirm();
  const toast = useToast();

  const [categoryFilter, setCategoryFilter] = useState<'الكل' | NewsCategory>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState<NewsPost | null>(null);
  const [activeReaderImageIdx, setActiveReaderImageIdx] = useState(0);
  const handledFocusRef = useRef<string | null>(null);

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
  const [imageGalleryUrls, setImageGalleryUrls] = useState<string[]>([]);
  const [imageCompressing, setImageCompressing] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!focusedPostId || handledFocusRef.current === focusedPostId || posts.length === 0) {
      return;
    }
    const target = posts.find((p) => p.id === focusedPostId);
    if (!target) return;
    handledFocusRef.current = focusedPostId;
    setCategoryFilter('الكل');
    setSearchQuery('');
    setActiveReaderImageIdx(0);
    setSelectedPost(target);
  }, [focusedPostId, posts]);

  useEffect(() => {
    if (!draftPrefill) return;
    if (!canPublish) {
      toast.info('إعداد مسودة التقرير متاح لرؤساء اللجان والقيادة التنفيذية.');
      onClearDraftPrefill?.();
      return;
    }
    setEditingPost(null);
    setTitle(draftPrefill.title);
    setSummary(draftPrefill.summary);
    setBody(draftPrefill.body);
    setCategory(draftPrefill.category);
    setCommitteeId(
      scopedCommitteeId ||
        draftPrefill.committeeId ||
        committees[0]?.id ||
        'presidency'
    );
    setImageGalleryUrls([]);
    setIsPinned(false);
    setFormError(null);
    setEditorOpen(true);
    toast.success('تم تجهيز مسودة تقرير الإنجاز — راجع التفاصيل قبل النشر.');
    onClearDraftPrefill?.();
  }, [draftPrefill, canPublish, scopedCommitteeId, committees, onClearDraftPrefill, toast]);

  const sortedPosts = useMemo(() => {
    return posts
      .filter((post) => {
        if (categoryFilter !== 'الكل' && post.category !== categoryFilter) {
          return false;
        }
        return matchesArabicSearch(
          [post.title, post.summary, post.body, post.committeeName, post.authorName],
          searchQuery
        );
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
    setImageGalleryUrls([]);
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
    setImageGalleryUrls(getPostGallery(post));
    setIsPinned(post.isPinned);
    setFormError(null);
    setSelectedPost(null);
    setEditorOpen(true);
  };

  const openReaderModal = (post: NewsPost) => {
    setActiveReaderImageIdx(0);
    setSelectedPost(post);
  };

  const handleSharePost = async (post: NewsPost) => {
    const shareUrl = buildActivityShareUrl({
      currentHref: typeof window !== 'undefined' ? window.location.href : undefined,
      section: 'news',
      itemParam: 'postId',
      itemId: post.id,
    });
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('تم نسخ رابط الخبر المباشر', post.title);
    } catch {
      toast.info('رابط المشاركة جاهز', shareUrl);
    }
  };

  const handleNewsImageSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = MAX_NEWS_IMAGES - imageGalleryUrls.length;
    if (remainingSlots <= 0) {
      setFormError(`الحد الأقصى لصور الخبر الواحد هو ${MAX_NEWS_IMAGES} صور.`);
      return;
    }

    setFormError(null);
    setImageCompressing(true);
    try {
      const selectedFiles = files.slice(0, remainingSlots);
      const uploadedUrls: string[] = [];
      for (const file of selectedFiles) {
        const uploaded = await uploadImageToStorageOrDataUrl(file, 'news', {
          maxWidth: 960,
          maxLength: 260000,
          initialQuality: 0.85,
        });
        uploadedUrls.push(uploaded.url);
      }
      setImageGalleryUrls((prev) => Array.from(new Set([...prev, ...uploadedUrls])).slice(0, MAX_NEWS_IMAGES));
      if (files.length > remainingSlots) {
        setFormError(`تم رفع ${remainingSlots} صور فقط وفق الحد الأقصى (${MAX_NEWS_IMAGES} صور للخبر).`);
      }
    } catch (err) {
      setFormError(formatFirestoreUiError(err, 'تعذر تجهيز صور الخبر.'));
    } finally {
      setImageCompressing(false);
    }
  };

  const handleSetCoverImage = (idx: number) => {
    setImageGalleryUrls((prev) => {
      if (idx <= 0 || idx >= prev.length) return prev;
      const chosen = prev[idx];
      return [chosen, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleRemoveGalleryImage = (idx: number) => {
    setImageGalleryUrls((prev) => prev.filter((_, i) => i !== idx));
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

    const coverImage = imageGalleryUrls[0] ?? '';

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
          imageDataUrl: coverImage,
          imageGalleryUrls,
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
          ...(coverImage ? { imageDataUrl: coverImage } : {}),
          ...(imageGalleryUrls.length > 0 ? { imageGalleryUrls } : {}),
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
      <SectionVisualBanner
        section="news"
        icon={Newspaper}
        rightSlot={
          canPublish ? (
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg itsu-btn-theme-gradient text-xs sm:text-sm font-bold shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>نشر خبر أو بيان رسمي</span>
            </button>
          ) : undefined
        }
      />

      {/* Filter & Search Bar */}
      <div className="itsu-panel-tinted border rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'itsu-btn-theme-gradient text-white'
                    : 'itsu-btn-surface-tint'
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
            className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في العناوين أو اللجان..."
            aria-label="ابحث في الأخبار والبيانات"
            className="w-full pr-9 pl-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#102238] text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0284C7] dark:focus:border-[#38BDF8]"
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
          {featuredPinned && (() => {
            const pinnedGallery = getPostGallery(featuredPinned);
            const pinnedCover = pinnedGallery[0];
            return (
              <article className="relative itsu-gradient-bg text-white rounded-xl overflow-hidden border border-white/15 grid grid-cols-1 lg:grid-cols-12 shadow-[0_8px_24px_rgba(15,23,42,0.14)]">
                {pinnedCover && (
                  <div className="relative lg:col-span-5 aspect-[16/10] lg:aspect-auto lg:min-h-[260px] bg-[#1E293B]">
                    <img
                      src={pinnedCover}
                      alt={featuredPinned.title}
                      className="w-full h-full object-cover"
                    />
                    {pinnedGallery.length > 1 && (
                      <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-[#0F172A]/80 text-white text-[11px] font-bold font-mono-tabular">
                        {pinnedGallery.length} صور
                      </span>
                    )}
                  </div>
                )}
                <div className={`${pinnedCover ? 'lg:col-span-7' : 'lg:col-span-12'} p-6 sm:p-8 flex flex-col justify-between`}>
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
                        onClick={() => openReaderModal(featuredPinned)}
                        className="min-h-[40px] px-4 py-2 inline-flex items-center rounded-lg bg-white text-[#0F172A] text-xs font-bold hover:bg-[#F1F5F9] transition-colors"
                      >
                        قراءة البيان كاملاً
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSharePost(featuredPinned)}
                        aria-label={`مشاركة رابط ${featuredPinned.title}`}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
                      >
                        <Share2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                      {canEditPost(featuredPinned) && (
                        <button
                          type="button"
                          onClick={() => openEditModal(featuredPinned)}
                          aria-label={`تعديل ${featuredPinned.title}`}
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
                        >
                          <Edit3 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                      {canDeleteAny && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(featuredPinned)}
                          aria-label={`حذف ${featuredPinned.title}`}
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-[#991B1B]/40 text-[#FECACA] hover:bg-[#991B1B]/70 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })()}

          {/* Editorial Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {regularPosts.map((post) => {
              const postGallery = getPostGallery(post);
              const coverUrl = postGallery[0];
              return (
              <article
                key={post.id}
                className="itsu-card-news border itsu-card-hover rounded-xl overflow-hidden flex flex-col justify-between transition-all"
              >
                <div>
                  {coverUrl ? (
                    <button
                      type="button"
                      onClick={() => openReaderModal(post)}
                      className="relative block w-full aspect-[16/9] bg-[#F1F5F9] dark:bg-[#0D1A2C] overflow-hidden"
                      aria-label={`عرض ${post.title}`}
                    >
                      <img
                        src={coverUrl}
                        alt={post.title}
                        className="w-full h-full object-cover"
                      />
                      {postGallery.length > 1 && (
                        <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#0F172A]/80 text-white text-[11px] font-bold font-mono-tabular">
                          {postGallery.length} صور
                        </span>
                      )}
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
                          <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
                            {formatArabicDate(post.createdAt)}
                          </span>
                        </div>
                      );
                    })()
                  )}
                  <div className="p-5 pb-0">
                    {post.imageDataUrl && (
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2.5 py-1 rounded-md bg-[#F0F9FF] dark:bg-[#0C2A44] border border-[#BAE6FD] dark:border-[#1D4B73] text-[#0369A1] dark:text-[#7DD3FC] text-[11px] font-bold">
                          {post.category}
                        </span>
                        <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
                          {formatArabicDate(post.createdAt)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8] mb-2">
                      <CommitteeMarker
                        committeeId={post.committeeId || 'presidency'}
                        committeeName={post.committeeName}
                        compact
                      />
                    </div>

                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed line-clamp-3">
                      {post.summary}
                    </p>
                  </div>
                </div>

                <div className="mx-5 mb-4 mt-4 pt-2.5 border-t border-[#F1F5F9] dark:border-[#203959] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openReaderModal(post)}
                    className="min-h-[40px] px-2 -mr-2 inline-flex items-center text-xs font-bold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
                  >
                    اقرأ التفاصيل
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleSharePost(post)}
                      aria-label={`مشاركة رابط ${post.title}`}
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#0C2A44]"
                    >
                      <Share2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    {canEditPost(post) && (
                      <button
                        type="button"
                        onClick={() => openEditModal(post)}
                        aria-label={`تعديل ${post.title}`}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
                      >
                        <Edit3 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                    {canDeleteAny && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(post)}
                        aria-label={`حذف ${post.title}`}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
              );
            })}
          </div>

          {hasMoreNews && onLoadMoreNews && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={onLoadMoreNews}
                className="min-h-[42px] px-5 py-2 rounded-lg itsu-btn-surface-tint text-xs font-bold border"
              >
                عرض المزيد من الأخبار والبيانات
              </button>
            </div>
          )}
        </div>
      )}

      {/* Full Reader Modal */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/60 dark:bg-[#020617]/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-reader-title"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-8 shadow-xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-md bg-[#F0F9FF] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#7DD3FC] font-bold">
                    {selectedPost.category}
                  </span>
                  <span className="text-[#475569] dark:text-[#CBD5E1] font-medium">{selectedPost.committeeName}</span>
                  <span className="text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
                    {formatArabicDate(selectedPost.createdAt)}
                  </span>
                </div>
                <h2
                  id="news-reader-title"
                  className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  {selectedPost.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="إغلاق نافذة القراءة"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#132944]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {(() => {
              const readerGallery = getPostGallery(selectedPost);
              if (readerGallery.length === 0) return null;
              const safeIdx = Math.min(activeReaderImageIdx, readerGallery.length - 1);
              return (
                <div className="space-y-2.5">
                  <div className="relative rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#203959] bg-[#0F172A] h-64 sm:h-72">
                    <img
                      src={readerGallery[safeIdx]}
                      alt={`${selectedPost.title} — صورة ${safeIdx + 1}`}
                      className="w-full h-full object-contain bg-[#0B1726]"
                    />
                    {readerGallery.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveReaderImageIdx(
                              (safeIdx - 1 + readerGallery.length) % readerGallery.length
                            )
                          }
                          aria-label="الصورة السابقة"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#0F172A]/75 text-white flex items-center justify-center hover:bg-[#0F172A]"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveReaderImageIdx((safeIdx + 1) % readerGallery.length)
                          }
                          aria-label="الصورة التالية"
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#0F172A]/75 text-white flex items-center justify-center hover:bg-[#0F172A]"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-[#0F172A]/80 text-white text-[11px] font-bold font-mono-tabular">
                          {safeIdx + 1} / {readerGallery.length}
                        </span>
                      </>
                    )}
                  </div>
                  {readerGallery.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {readerGallery.map((url, idx) => (
                        <button
                          key={`${url.slice(0, 28)}-${idx}`}
                          type="button"
                          onClick={() => setActiveReaderImageIdx(idx)}
                          className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                            safeIdx === idx
                              ? 'border-[#0284C7] ring-2 ring-[#0284C7]/25'
                              : 'border-[#E2E8F0] dark:border-[#203959] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img src={url} alt={`صورة مصغرة ${idx + 1}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-lg p-4 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] font-medium leading-relaxed">
              {selectedPost.summary}
            </div>

            <div className="text-sm text-[#0F172A] dark:text-[#E2E8F0] leading-loose whitespace-pre-line">
              {selectedPost.body}
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#203959] flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569] dark:text-[#94A3B8]">
              <div>
                المصدر: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{selectedPost.authorName}</strong> (
                {selectedPost.authorRoleLabel})
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleSharePost(selectedPost)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#BAE6FD] dark:border-[#1D4B73] bg-[#F0F9FF] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#7DD3FC] font-semibold hover:opacity-90"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>مشاركة الرابط</span>
                </button>
                {canEditPost(selectedPost) && (
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedPost)}
                    className="px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-[#0F172A] dark:text-[#F1F5F9] font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
                  >
                    تعديل الخبر
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedPost(null)}
                  className="px-4 py-1.5 rounded-lg itsu-btn-sovereign-gradient font-semibold"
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
          className="fixed inset-0 z-50 bg-[#0F172A]/60 dark:bg-[#020617]/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-editor-title"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto p-5 sm:p-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-7 shadow-xl space-y-4"
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
              <h2
                id="news-editor-title"
                className="font-display text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {editingPost ? 'تعديل الخبر / البيان الرسمي' : 'نشر خبر أو بيان رسمي جديد'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="إغلاق محرر الأخبار"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A1219] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#991B1B] dark:text-[#FCA5A5] font-medium">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                  التصنيف التحريري
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NewsCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-xs text-[#0F172A] dark:text-[#F1F5F9] bg-white dark:bg-[#102238] focus:outline-none focus:border-[#0284C7]"
                >
                  {CATEGORIES.filter((c): c is NewsCategory => c !== 'الكل').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                  اللجنة / الجهة المصدرة
                </label>
                <select
                  value={scopedCommitteeId || committeeId}
                  disabled={Boolean(scopedCommitteeId)}
                  onChange={(e) => setCommitteeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-xs text-[#0F172A] dark:text-[#F1F5F9] bg-white dark:bg-[#102238] disabled:bg-[#F8FAFC] dark:disabled:bg-[#0B1726] focus:outline-none focus:border-[#0284C7]"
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
              <label className="block text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                عنوان الخبر أو البيان *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: اعتماد جدول الورش التدريبية للفصل الدراسي الحالي"
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                الملخص التنفيذي للواجهة الرئيسية *
              </label>
              <textarea
                required
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="ملخص واضح ومختصر يظهر في الصفحة الرئيسية وبطاقات الأخبار..."
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                النص الكامل للتفاصيل *
              </label>
              <textarea
                required
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب كامل تفاصيل الإعلان أو التغطية أو التقرير هنا..."
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            {/* Multi-Image Gallery Upload (up to 4 photos) */}
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    ألبوم صور الخبر (حتى {MAX_NEWS_IMAGES} صور — اختياري)
                  </span>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    الصورة الأولى هي الغلاف الرئيسي الذي يظهر في بطاقة الخبر ({imageGalleryUrls.length} / {MAX_NEWS_IMAGES}).
                  </div>
                </div>
                <label className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#132944] hover:border-[#0284C7] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer ${imageGalleryUrls.length >= MAX_NEWS_IMAGES ? 'opacity-50 pointer-events-none' : ''}`}>
                  <ImagePlus className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span>
                    {imageCompressing
                      ? 'جارٍ التجهيز...'
                      : imageGalleryUrls.length > 0
                        ? 'إضافة صور أخرى'
                        : 'رفع صورة أو عدة صور'}
                  </span>
                  <input
                    type="file"
                    multiple
                    disabled={imageGalleryUrls.length >= MAX_NEWS_IMAGES || imageCompressing}
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleNewsImageSelect}
                    className="sr-only"
                  />
                </label>
              </div>
              {imageGalleryUrls.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {imageGalleryUrls.map((url, idx) => (
                    <div
                      key={`${url.slice(0, 28)}-${idx}`}
                      className="rounded-lg overflow-hidden border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0D1A2C] flex flex-col"
                    >
                      <div className="relative h-32 bg-[#0F172A]">
                        <img src={url} alt={`صورة الخبر ${idx + 1}`} className="w-full h-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#0284C7] text-white text-[10px] font-bold">
                            غلاف الخبر
                          </span>
                        )}
                      </div>
                      <div className="p-2 flex items-center justify-between gap-2 text-[11px]">
                        {idx > 0 ? (
                          <button
                            type="button"
                            onClick={() => handleSetCoverImage(idx)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#BAE6FD] dark:border-[#1D4B73] bg-[#F0F9FF] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#7DD3FC] font-semibold"
                          >
                            <Star className="w-3 h-3" aria-hidden="true" />
                            <span>تعيين كغلاف</span>
                          </button>
                        ) : (
                          <span className="text-[#047857] dark:text-[#34D399] font-semibold">الصورة الرئيسية</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveGalleryImage(idx)}
                          className="px-2 py-1 rounded border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#3A1219] text-[#B91C1C] dark:text-[#FCA5A5] font-semibold"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {canDeleteAny && (
              <label className="inline-flex items-center gap-2 text-xs text-[#0F172A] dark:text-[#E2E8F0] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="rounded border-[#CBD5E1] dark:border-[#244166] text-[#0284C7]"
                />
                <span>تثبيت هذا البيان في صدارة مركز الأخبار (للمكتب التنفيذي والرئيس)</span>
              </label>
            )}

            <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-xs font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg itsu-btn-sovereign-gradient text-xs font-bold disabled:opacity-60"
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
