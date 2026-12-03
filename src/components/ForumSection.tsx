import {
  CheckCircle2,
  MessageSquare,
  Pin,
  PinOff,
  Plus,
  Search,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createForumReply,
  createForumThread,
  deleteForumReply,
  deleteForumThread,
  subscribeThreadReplies,
  toggleForumThreadPin,
  toggleForumThreadUpvote,
  toggleOfficialForumReply,
} from '../services/itsuService';
import type { ForumCategory, ForumReply, ForumThread, UserRole } from '../types/itsu';
import {
  canMarkOfficialAnswer,
  getRoleLabel,
  hasMinRole,
  validateForumThreadInput,
} from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { useToast } from './ToastProvider';

interface ForumSectionProps {
  threads: ForumThread[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  isApprovedMember?: boolean;
  upvotedThreadIds: string[];
  onUpvoteToggled: () => void;
  onRequireAuth: () => void;
}

const FORUM_CATEGORIES: ('الكل' | ForumCategory)[] = [
  'الكل',
  'استفسارات أكاديمية',
  'مقترحات للاتحاد',
  'مشاريع وتقنية',
  'مناقشة عامة',
];

export function ForumSection({
  threads,
  userUid,
  userName,
  userRole,
  isApprovedMember = true,
  upvotedThreadIds,
  onUpvoteToggled,
  onRequireAuth,
}: ForumSectionProps) {
  const confirm = useConfirm();
  const toast = useToast();
  const [selectedCategory, setSelectedCategory] = useState<'الكل' | ForumCategory>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeThread, setActiveThread] = useState<ForumThread | null>(null);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [replyText, setReplyText] = useState('');
  const [markOfficial, setMarkOfficial] = useState(false);

  const [showNewModal, setShowNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newCategory, setNewCategory] = useState<ForumCategory>('استفسارات أكاديمية');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isExecutivePlus = hasMinRole(userRole, 'executive');
  const canOfficialReply = canMarkOfficialAnswer(userRole);

  useEffect(() => {
    if (!activeThread) {
      setReplies([]);
      return;
    }
    setReplies([]);

    const unsub = subscribeThreadReplies(activeThread.id, (liveReplies) => {
      setReplies(liveReplies);
    });
    return () => unsub();
  }, [activeThread?.id]);

  // Keep activeThread counts synced when parent threads update
  const syncedActiveThread = useMemo(() => {
    if (!activeThread) return null;
    return threads.find((t) => t.id === activeThread.id) ?? activeThread;
  }, [activeThread, threads]);

  const filteredThreads = useMemo(() => {
    const filtered = threads.filter((t) => {
      const matchesCategory = selectedCategory === 'الكل' || t.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q || t.title.toLowerCase().includes(q) || t.body.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
    return filtered.slice().sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [threads, selectedCategory, searchQuery]);

  const handleCreateThread = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (!isApprovedMember) {
      setFormError('طرح المواضيع متاح للأعضاء المعتمدين بعد قبول طلب العضوية.');
      return;
    }
    const validationErr = validateForumThreadInput({ title: newTitle, body: newBody });
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      await createForumThread({
        title: newTitle.trim(),
        body: newBody.trim(),
        category: newCategory,
        authorUid: userUid,
        authorName: userName || 'طالب مسجل',
        authorRoleLabel: getRoleLabel(userRole),
      });
      setShowNewModal(false);
      setNewTitle('');
      setNewBody('');
      toast.success('تم نشر موضوع النقاش بنجاح.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'تعذر نشر الموضوع.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (thread: ForumThread) => {
    setActionError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (!isApprovedMember) {
      toast.info('التفاعل والتأييد متاح للأعضاء المعتمدين بعد قبول طلب العضوية.');
      return;
    }
    const alreadyUpvoted = upvotedThreadIds.includes(thread.id);

    try {
      await toggleForumThreadUpvote({
        threadId: thread.id,
        uid: userUid,
        currentUpvotes: thread.upvotesCount,
        alreadyUpvoted,
      });
      onUpvoteToggled();
      toast.success(alreadyUpvoted ? 'تم إلغاء التأييد.' : 'تم تسجيل تأييدك للموضوع.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحديث التأييد.';
      setActionError(msg);
      toast.error(msg);
    }
  };

  const handleTogglePin = async (thread: ForumThread) => {
    if (!isExecutivePlus) return;
    setActionError(null);
    const nextPinned = !thread.isPinned;
    try {
      await toggleForumThreadPin(thread.id, nextPinned);
      toast.success(nextPinned ? 'تم تثبيت الموضوع في أعلى المنتدى.' : 'تم إلغاء تثبيت الموضوع.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحديث حالة التثبيت.';
      setActionError(msg);
      toast.error(msg);
    }
  };

  const handleDeleteThread = async (thread: ForumThread) => {
    if (!userUid) return;
    setActionError(null);
    const confirmed = await confirm({
      title: 'تأكيد حذف الموضوع',
      message: `سيتم حذف موضوع «${thread.title}» نهائياً من المنتدى. هل تريد المتابعة؟`,
      confirmLabel: 'حذف الموضوع',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteForumThread(thread.id);
      if (activeThread?.id === thread.id) {
        setActiveThread(null);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'تعذر حذف الموضوع.');
    }
  };

  const handleToggleOfficialReply = async (thread: ForumThread, rep: ForumReply) => {
    if (!canOfficialReply) return;
    setActionError(null);
    const nextOfficial = !rep.isOfficialAnswer;
    try {
      await toggleOfficialForumReply({
        threadId: thread.id,
        replyId: rep.id,
        isOfficialAnswer: nextOfficial,
      });
      toast.success(nextOfficial ? 'تم توثيق الرد كرد رسمي من المجلس.' : 'تم إلغاء صفة الرد الرسمي.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحديث توثيق الرد.';
      setActionError(msg);
      toast.error(msg);
    }
  };

  const handleDeleteReply = async (thread: ForumThread, rep: ForumReply) => {
    setActionError(null);
    const confirmed = await confirm({
      title: 'تأكيد حذف الرد',
      message: `هل تريد حذف هذا الرد الذي كتبه «${rep.authorName}»؟`,
      confirmLabel: 'حذف الرد',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteForumReply({
        threadId: thread.id,
        replyId: rep.id,
        currentRepliesCount: thread.repliesCount,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'تعذر حذف الرد.');
    }
  };

  const handleCreateReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!syncedActiveThread) return;
    setActionError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (!isApprovedMember) {
      toast.info('إرسال الردود متاح للأعضاء المعتمدين بعد قبول طلب العضوية.');
      return;
    }
    if (replyText.trim().length < 2) return;

    setSubmitting(true);
    try {
      await createForumReply({
        threadId: syncedActiveThread.id,
        currentRepliesCount: syncedActiveThread.repliesCount,
        body: replyText.trim(),
        authorUid: userUid,
        authorName: userName || 'طالب مسجل',
        authorRoleLabel: getRoleLabel(userRole),
        isOfficialAnswer: canOfficialReply && markOfficial,
      });
      setReplyText('');
      setMarkOfficial(false);
      toast.success('تم إرسال ردك بنجاح.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر إرسال الرد.';
      setActionError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {actionError && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C] flex items-center justify-between"
        >
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="إغلاق التنبيه">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {/* Editorial Section Header */}
      <div className="border-b border-[#E2E8F0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#0369A1]">
            الحوار الطلابي التفاعلي · ITSU
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#0F172A]">
            منتدى النقاشات الطلابية
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            مساحة نقاش مباشرة لطرح الاستفسارات الأكاديمية ومقترحات تطوير الكلية مع توثيق الردود الرسمية للمجلس وتثبيت الموضوعات الهامة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!userUid) onRequireAuth();
            else if (!isApprovedMember) {
              toast.info('طرح مواضيع النقاش متاح للأعضاء المعتمدين بعد قبول العضوية.');
            } else {
              setShowNewModal(true);
            }
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>طرح موضوع نقاش</span>
        </button>
      </div>

      {(!userUid || !isApprovedMember) && (
        <div className="px-4 py-3 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] flex flex-wrap items-center justify-between gap-3 text-xs text-[#0369A1]">
          <span>
            {userUid
              ? 'وضع القراءة المفتوحة: يمكنك تصفح النقاشات والردود الرسمية الآن، وتُفعّل صلاحية النشر والتعليق فور اعتماد عضويتك.'
              : 'وضع القراءة المفتوحة: تصفّح نقاشات الطلبة والردود الرسمية للاتحاد، وسجّل الدخول بحساب عضو معتمد للمشاركة وطرح المواضيع.'}
          </span>
          {!userUid && (
            <button
              type="button"
              onClick={onRequireAuth}
              className="px-3 py-1.5 rounded-lg bg-[#0284C7] text-white font-semibold hover:bg-[#0369A1]"
            >
              تسجيل الدخول للمشاركة
            </button>
          )}
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {FORUM_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold border transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-[#475569] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث في النقاشات..."
            aria-label="بحث في منتدى النقاشات"
            className="w-full rounded-lg border border-[#CBD5E1] pr-10 pl-3.5 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
          />
        </div>
      </div>

      {/* Threads Hairline Sheet */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {filteredThreads.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="لا توجد موضوعات مطابقة في المنتدى حالياً"
            description="يمكن لأعضاء الاتحاد بدء نقاش أكاديمي أو طرح مقترح تطويري ليتم التفاعل معه وتوثيق الرد الرسمي من المجلس."
            actionLabel="إعادة ضبط البحث"
            onAction={() => {
              setSelectedCategory('الكل');
              setSearchQuery('');
            }}
            compact
          />
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {filteredThreads.map((thread) => {
              const isUpvoted = upvotedThreadIds.includes(thread.id);
              const canDeleteThread =
                Boolean(userUid) && (isExecutivePlus || thread.authorUid === userUid);
              return (
                <article
                  key={thread.id}
                  className="p-6 hover:bg-[#F8FAFC]/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                      {thread.isPinned && (
                        <>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                            <Pin className="w-3 h-3" aria-hidden="true" />
                            <span>مثبت</span>
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="font-semibold text-[#0369A1]">{thread.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {thread.authorName} ({thread.authorRoleLabel})
                      </span>
                    </div>

                    <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
                      <button
                        type="button"
                        onClick={() => setActiveThread(thread)}
                        className="text-right hover:text-[#0284C7] transition-colors"
                      >
                        {thread.title}
                      </button>
                    </h2>

                    <p className="text-sm text-[#475569] line-clamp-2">{thread.body}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleUpvote(thread)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold font-mono-tabular transition-colors ${
                        isUpvoted
                          ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                          : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:bg-white'
                      }`}
                      aria-label={`تأييد موضوع ${thread.title}`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{thread.upvotesCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveThread(thread)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0369A1] hover:bg-[#F8FAFC] whitespace-nowrap"
                    >
                      <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="font-mono-tabular">{thread.repliesCount} ردود</span>
                    </button>

                    {isExecutivePlus && (
                      <button
                        type="button"
                        onClick={() => void handleTogglePin(thread)}
                        className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
                        aria-label={thread.isPinned ? `إلغاء تثبيت ${thread.title}` : `تثبيت ${thread.title}`}
                        title={thread.isPinned ? 'إلغاء التثبيت' : 'تثبيت الموضوع'}
                      >
                        {thread.isPinned ? (
                          <PinOff className="w-3.5 h-3.5 text-[#B45309]" />
                        ) : (
                          <Pin className="w-3.5 h-3.5 text-[#047857]" />
                        )}
                      </button>
                    )}

                    {canDeleteThread && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteThread(thread)}
                        className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]"
                        aria-label={`حذف موضوع ${thread.title}`}
                        title="حذف الموضوع"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Thread Drawer Modal */}
      {syncedActiveThread && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-[#0F172A]/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="thread-drawer-title"
          onClick={() => setActiveThread(null)}
        >
          <div
            className="itsu-sheet-enter w-full sm:max-w-xl bg-white h-[88dvh] sm:h-full rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-r border-[#E2E8F0] flex flex-col pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto mt-2.5 sm:hidden shrink-0" aria-hidden="true" />
            <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#E2E8F0] flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="text-xs font-semibold text-[#0369A1] mb-1">
                  {syncedActiveThread.category} · {syncedActiveThread.authorName}
                </div>
                <h3 id="thread-drawer-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
                  {syncedActiveThread.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveThread(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC]"
                aria-label="إغلاق نافذة النقاش"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 text-sm text-[#0F172A] leading-relaxed">
                {syncedActiveThread.body}
              </div>

              <div className="space-y-4">
                <h4 className="font-display text-sm font-bold text-[#0F172A]">
                  التعليقات والردود (<span className="font-mono-tabular">{replies.length}</span>)
                </h4>

                {replies.length === 0 ? (
                  <p className="text-xs text-[#475569]">لا توجد ردود بعد. كن أول من يشارك برأيه.</p>
                ) : (
                  <div className="border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0] overflow-hidden">
                    {replies.map((rep) => {
                      const canDeleteRep =
                        Boolean(userUid) && (isExecutivePlus || rep.authorUid === userUid);
                      return (
                        <div
                          key={rep.id}
                          className={`p-4 space-y-2 ${
                            rep.isOfficialAnswer ? 'bg-[#ECFDF5]/60' : 'bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#0F172A]">
                              {rep.authorName} ·{' '}
                              <span className="font-normal text-[#475569]">{rep.authorRoleLabel}</span>
                            </span>
                            <div className="flex items-center gap-2">
                              {rep.isOfficialAnswer && (
                                <span className="text-[#047857] font-semibold">
                                  رد رسمي من الاتحاد
                                </span>
                              )}
                              {canOfficialReply && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleToggleOfficialReply(syncedActiveThread, rep)
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E2E8F0] bg-white text-[11px] font-medium text-[#0369A1] hover:bg-[#F8FAFC]"
                                >
                                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                  <span>{rep.isOfficialAnswer ? 'إلغاء التوثيق' : 'توثيق رسمي'}</span>
                                </button>
                              )}
                              {canDeleteRep && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteReply(syncedActiveThread, rep)}
                                  className="p-1 rounded border border-[#E2E8F0] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]"
                                  aria-label={`حذف رد ${rep.authorName}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-sm text-[#0F172A] leading-relaxed">{rep.body}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <form
              onSubmit={handleCreateReply}
              className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] space-y-3"
            >
              <textarea
                rows={2}
                value={replyText}
                disabled={!userUid || !isApprovedMember}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={
                  !userUid
                    ? 'يرجى تسجيل الدخول بحساب عضو معتمد للمشاركة بالرد'
                    : !isApprovedMember
                      ? 'إرسال الردود متاح للأعضاء المعتمدين فور قبول طلب العضوية'
                      : 'اكتب ردك هنا...'
                }
                aria-label="نص الرد"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20 disabled:bg-[#F1F5F9] disabled:text-[#64748B]"
              />
              <div className="flex items-center justify-between gap-3">
                {canOfficialReply ? (
                  <label className="inline-flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={markOfficial}
                      onChange={(e) => setMarkOfficial(e.target.checked)}
                      className="rounded border-[#CBD5E1]"
                    />
                    <span>توثيق كرد رسمي من المجلس</span>
                  </label>
                ) : (
                  <span className="text-xs text-[#475569]">يُنشر الرد باسمك الجامعي</span>
                )}
                <button
                  type="submit"
                  disabled={submitting || (Boolean(userUid) && !isApprovedMember)}
                  className="px-5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50"
                >
                  {!userUid ? 'تسجيل الدخول للرد' : 'إرسال الرد'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Thread Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-thread-title"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleCreateThread}
            onClick={(e) => e.stopPropagation()}
            className="itsu-sheet-enter bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl sm:max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 shadow-xl"
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
              <h3 id="new-thread-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
                إضافة موضوع نقاش جديد
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC]"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {formError}
              </div>
            )}

            <div>
              <label htmlFor="thr-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                عنوان الموضوع
              </label>
              <input
                id="thr-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                placeholder="مثال: مقترح جدول ورش الفصل القادم"
              />
            </div>

            <div>
              <label htmlFor="thr-cat" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                القسم
              </label>
              <select
                id="thr-cat"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ForumCategory)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              >
                <option value="استفسارات أكاديمية">استفسارات أكاديمية</option>
                <option value="مقترحات للاتحاد">مقترحات للاتحاد</option>
                <option value="مشاريع وتقنية">مشاريع وتقنية</option>
                <option value="مناقشة عامة">مناقشة عامة</option>
              </select>
            </div>

            <div>
              <label htmlFor="thr-body" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                تفاصيل الطرح
              </label>
              <textarea
                id="thr-body"
                rows={4}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                placeholder="اشرح الاستفسار أو المقترح بوضوح..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
              >
                نشر الموضوع
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
