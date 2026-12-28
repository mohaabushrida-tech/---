/**
 * الأساس المشترك · الهيكل والتنقل العام
 * أبرز الصادرات: QuickJumpModal
 */
import { ArrowLeft, Clock, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMotionPreference } from '../../hooks/useMotionPreference';
import type {
  AcademicEvent,
  Initiative,
  MediaStudioTab,
  NavSection,
  NewsPost,
} from '../../types/itsu';
import {
  buildQuickJumpCatalog,
  filterQuickJumpItems,
  getQuickJumpGroupLabel,
  readRecentQuickJumpIds,
  resolveRecentQuickJumpItems,
  saveRecentQuickJumpId,
  type QuickJumpGroup,
  type QuickJumpItem,
} from '../../utils/portal/commandPalette';
import type { DashboardSubTab } from '../../utils/rbac/rbac';
import { STUDIO_MAP } from '../../utils/committees/studioCore';
import { CommitteeEmblem } from '../ui/CommitteeEmblem';
import { LUXURY_EASE } from '../ui/MotionPrimitives';

interface QuickJumpModalProps {
  open: boolean;
  visibleSections: NavSection[];
  visibleMediaStudioTabs: MediaStudioTab[];
  visibleDashboardTabs: DashboardSubTab[];
  newsPosts?: NewsPost[];
  events?: AcademicEvent[];
  initiatives?: Initiative[];
  onClose: () => void;
  onSelect: (item: QuickJumpItem) => void;
}

type FilterScope = 'all' | 'public' | 'content' | 'tools';

const GROUP_ORDER: QuickJumpGroup[] = ['studio', 'workspace', 'media', 'admin', 'content', 'public'];
const TOOL_GROUPS = new Set<QuickJumpGroup>(['studio', 'workspace', 'media', 'admin']);

export function QuickJumpModal({
  open,
  visibleSections,
  visibleMediaStudioTabs,
  visibleDashboardTabs,
  newsPosts = [],
  events = [],
  initiatives = [],
  onClose,
  onSelect,
}: QuickJumpModalProps) {
  const { isLiteMode } = useMotionPreference();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<FilterScope>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  const catalog = useMemo(
    () =>
      buildQuickJumpCatalog({
        visibleSections,
        visibleMediaStudioTabs,
        visibleDashboardTabs,
        newsPosts,
        events,
        initiatives,
      }),
    [visibleSections, visibleMediaStudioTabs, visibleDashboardTabs, newsPosts, events, initiatives]
  );

  const hasTools = useMemo(() => catalog.some((item) => TOOL_GROUPS.has(item.group)), [catalog]);
  const hasContent = useMemo(() => catalog.some((item) => item.group === 'content'), [catalog]);

  const scopedCatalog = useMemo(() => {
    if (scope === 'public') return catalog.filter((item) => item.group === 'public');
    if (scope === 'content') return catalog.filter((item) => item.group === 'content');
    if (scope === 'tools') return catalog.filter((item) => TOOL_GROUPS.has(item.group));
    return catalog;
  }, [catalog, scope]);

  const filtered = useMemo(() => filterQuickJumpItems(scopedCatalog, query), [scopedCatalog, query]);

  const recentItems = useMemo(() => {
    if (query.trim() || scope !== 'all') return [];
    return resolveRecentQuickJumpItems(catalog, recentIds);
  }, [catalog, recentIds, query, scope]);

  const grouped = useMemo(
    () =>
      GROUP_ORDER.map((group) => ({
        group,
        items: filtered.filter((item) => item.group === group),
      })).filter((entry) => entry.items.length > 0),
    [filtered]
  );

  // Ordered flat list matching the exact rendered DOM sequence for keyboard navigation
  const flatSelectableItems = useMemo(
    () => [...recentItems, ...grouped.flatMap((entry) => entry.items)],
    [recentItems, grouped]
  );

  const handleChoose = (item: QuickJumpItem) => {
    setRecentIds(saveRecentQuickJumpId(item.id));
    onSelect(item);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setScope('all');
    setActiveIndex(0);
    setRecentIds(readRecentQuickJumpIds());
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, scope]);

  useEffect(() => {
    if (!open) return;
    activeItemRef.current?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          flatSelectableItems.length > 0 ? (prev + 1) % flatSelectableItems.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          flatSelectableItems.length > 0
            ? (prev - 1 + flatSelectableItems.length) % flatSelectableItems.length
            : 0
        );
      } else if (e.key === 'Enter' && flatSelectableItems[activeIndex]) {
        e.preventDefault();
        handleChoose(flatSelectableItems[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open) return null;

  const filterButtons: { id: FilterScope; label: string }[] = [
    { id: 'all', label: 'الكل' },
    { id: 'public', label: 'الأقسام' },
    ...(hasContent ? [{ id: 'content' as const, label: 'المحتوى' }] : []),
    ...(hasTools ? [{ id: 'tools' as const, label: 'أدوات اللجان' }] : []),
  ];

  let runningIndex = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الانتقال السريع بين الأدوات والأقسام"
      className="fixed inset-0 z-[70] flex items-start justify-center bg-[#07111F]/60 backdrop-blur-xs px-3 pt-16 sm:pt-24 pb-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={isLiteMode ? false : { opacity: 0, y: 8, scale: 0.985 }}
        animate={isLiteMode ? undefined : { opacity: 1, y: 0, scale: 1 }}
        transition={isLiteMode ? undefined : { duration: 0.18, ease: LUXURY_EASE }}
        className="w-full max-w-xl rounded-2xl border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0E1C2F] shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E2E8F0] dark:border-[#203959]">
          <Search className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="searchbox"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن أداة أو قسم أو خدمة أو خبر (مثلاً: تقويم، حصاد فصل، شهادة)..."
            className="flex-1 bg-transparent text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none"
          />
          {query.trim().length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="min-h-[32px] px-2 rounded-lg text-[11px] font-semibold text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#13263E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
            >
              مسح
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث السريع"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#13263E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {filterButtons.length > 2 && (
          <div className="px-3 py-2 border-b border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC]/80 dark:bg-[#0B1728]/70 flex items-center gap-1 overflow-x-auto">
            {filterButtons.map((btn) => {
              const isSelected = scope === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setScope(btn.id)}
                  className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
                    isSelected
                      ? 'bg-[#0284C7] text-white dark:bg-[#38BDF8] dark:text-[#07111F]'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:bg-white dark:hover:bg-[#13263E]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-2 space-y-3" role="listbox" aria-label="نتائج البحث السريع">
          {recentItems.length > 0 && (
            <div className="space-y-1">
              <div className="px-2.5 py-1 flex items-center gap-1.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>الوصول الأخير</span>
              </div>
              {recentItems.map((item) => {
                runningIndex += 1;
                const idx = runningIndex;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={`recent_${item.id}`}
                    ref={isActive ? activeItemRef : undefined}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleChoose(item)}
                    className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
                      isActive
                        ? 'bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D]'
                        : 'border border-transparent hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        {item.description}
                      </div>
                    </div>
                    <ArrowLeft
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-[#94A3B8]'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          )}

          {grouped.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-3">
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                لا توجد نتائج مطابقة لـ «{query}». جرّب كلمة أقصر أو غيّر التصنيف.
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setScope('all');
                  inputRef.current?.focus();
                }}
                className="min-h-[40px] inline-flex items-center justify-center px-4 rounded-xl bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] text-xs font-bold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#E0F2FE] dark:hover:bg-[#12334F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
              >
                مسح البحث وعرض جميع الأقسام
              </button>
            </div>
          ) : (
            grouped.map(({ group, items }) => (
              <div key={group} className="space-y-1">
                <div className="px-2.5 py-1 text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                  {getQuickJumpGroupLabel(group)}
                </div>
                {items.map((item) => {
                  runningIndex += 1;
                  const idx = runningIndex;
                  const isActive = idx === activeIndex;
                  const studio = item.studioId ? STUDIO_MAP[item.studioId] : null;
                  return (
                    <button
                      key={item.id}
                      ref={isActive ? activeItemRef : undefined}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleChoose(item)}
                      className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
                        isActive
                          ? 'bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D]'
                          : 'border border-transparent hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.studioId && (
                          <CommitteeEmblem
                            committeeId={item.studioId}
                            committeeName={studio?.label}
                            size={28}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {item.label}
                          </div>
                          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                            {item.description}
                          </div>
                        </div>
                      </div>
                      <ArrowLeft
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-[#94A3B8]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1728] flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          <span>النتائج مقتصرة تلقائياً على صلاحيات حسابك</span>
          <span className="hidden sm:inline font-mono-tabular">↑↓ للتنقل · Enter للفتح · Esc للإغلاق</span>
        </div>
      </motion.div>
    </div>
  );
}
