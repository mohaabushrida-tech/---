import { ArrowLeft, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMotionPreference } from '../hooks/useMotionPreference';
import type {
  AcademicEvent,
  Initiative,
  MediaStudioTab,
  NavSection,
  NewsPost,
} from '../types/itsu';
import {
  buildQuickJumpCatalog,
  filterQuickJumpItems,
  getQuickJumpGroupLabel,
  type QuickJumpGroup,
  type QuickJumpItem,
} from '../utils/commandPalette';
import type { DashboardSubTab } from '../utils/rbac';
import { STUDIO_MAP } from '../utils/studioCore';
import { CommitteeEmblem } from './CommitteeEmblem';
import { LUXURY_EASE } from './motion/MotionPrimitives';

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

const GROUP_ORDER: QuickJumpGroup[] = ['studio', 'workspace', 'media', 'admin', 'content', 'public'];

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
  const [activeIndex, setActiveIndex] = useState(0);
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

  const filtered = useMemo(() => filterQuickJumpItems(catalog, query), [catalog, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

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
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        onSelect(filtered[activeIndex]);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIndex, onClose, onSelect]);

  if (!open) return null;

  const grouped = GROUP_ORDER.map((group) => ({
    group,
    items: filtered.filter((item) => item.group === group),
  })).filter((entry) => entry.items.length > 0);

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
        className="w-full max-w-xl rounded-2xl border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0E1C2F] shadow-2xl overflow-hidden flex flex-col max-h-[76vh]"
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
            placeholder="ابحث عن أداة أو قسم أو خدمة أو خبر (مثلاً: حصاد، شكاوى، قاعات)..."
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

        <div className="flex-1 overflow-y-auto p-2 space-y-3" role="listbox" aria-label="نتائج البحث السريع">
          {grouped.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-3">
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                لا توجد نتائج مطابقة لـ «{query}». جرّب كلمة أقصر أو مختلفة.
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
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
                      onClick={() => {
                        onSelect(item);
                        onClose();
                      }}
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
