/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: NEWS_PUBLICATION_STATUS_LABELS، resolveNewsPublicationStatus، isNewsPostPubliclyVisible، filterPublicNewsPosts، calculateNewsReadingMinutes
 */
import type { NewsPost, NewsPublicationStatus } from '../../types/itsu';

export const NEWS_PUBLICATION_STATUS_LABELS: Record<NewsPublicationStatus, string> = {
  published: 'منشور',
  draft: 'مسودة',
  scheduled: 'مجدول',
  archived: 'مؤرشف',
};

export function resolveNewsPublicationStatus(
  post: Pick<NewsPost, 'publicationStatus'>
): NewsPublicationStatus {
  const raw = post.publicationStatus;
  if (raw === 'draft' || raw === 'scheduled' || raw === 'published' || raw === 'archived') {
    return raw;
  }
  // Legacy news posts created before editorial workflow remain publicly published
  return 'published';
}

export function isNewsPostPubliclyVisible(
  post: Pick<NewsPost, 'publicationStatus' | 'publishAt'>,
  nowMs: number = Date.now()
): boolean {
  const status = resolveNewsPublicationStatus(post);
  if (status === 'published') return true;
  if (status === 'scheduled') {
    if (!post.publishAt?.trim()) return false;
    const targetMs = Date.parse(post.publishAt);
    if (!Number.isFinite(targetMs)) return false;
    return targetMs <= nowMs;
  }
  return false;
}

export function filterPublicNewsPosts(
  posts: NewsPost[],
  nowMs: number = Date.now()
): NewsPost[] {
  return posts.filter((post) => isNewsPostPubliclyVisible(post, nowMs));
}

export function calculateNewsReadingMinutes(
  post: Pick<NewsPost, 'title' | 'summary' | 'body'>,
  wordsPerMinute = 180
): number {
  const combined = `${post.title} ${post.summary} ${post.body}`.trim();
  if (!combined) return 1;
  const wordCount = combined.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / Math.max(80, wordsPerMinute)));
}

export function formatNewsReadingTimeArabic(minutes: number): string {
  const safe = Math.max(1, Math.round(minutes));
  if (safe === 1) return 'دقيقة قراءة';
  if (safe === 2) return 'دقيقتان للقراءة';
  if (safe >= 3 && safe <= 10) return `${safe} دقائق قراءة`;
  return `${safe} دقيقة قراءة`;
}

export function toDatetimeLocalInputValue(iso?: string | null): string {
  if (!iso?.trim()) return '';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return '';
  const d = new Date(parsed);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDatetimeLocalToIso(localValue: string): string {
  const clean = localValue.trim();
  if (!clean) return '';
  const parsed = Date.parse(clean);
  if (!Number.isFinite(parsed)) return '';
  return new Date(parsed).toISOString();
}

export function validateNewsScheduleInput(
  status: NewsPublicationStatus,
  publishAt: string
): string | null {
  if (status !== 'scheduled') return null;
  if (!publishAt.trim()) {
    return 'يرجى تحديد تاريخ ووقت النشر المجدول.';
  }
  const parsed = Date.parse(publishAt);
  if (!Number.isFinite(parsed)) {
    return 'تاريخ أو وقت النشر المجدول غير صالح.';
  }
  return null;
}

export function buildNewsReferenceCode(postId: string): string {
  const clean = postId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = clean.slice(-6) || '000001';
  return `ITSU-NEWS-${suffix}`;
}

export interface DocumentShareMetadata {
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
}

export function buildNewsShareMetadata(
  post: Pick<NewsPost, 'title' | 'summary' | 'category'>
): DocumentShareMetadata {
  const fullTitle = `${post.title.trim()} | ${post.category} — ITSU`;
  const cleanDesc = post.summary.trim().slice(0, 200);
  return {
    title: fullTitle,
    description: cleanDesc,
    ogTitle: post.title.trim(),
    ogDescription: cleanDesc,
  };
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function snapshotCurrentShareMetadata(): DocumentShareMetadata | null {
  if (typeof document === 'undefined') return null;
  const readMeta = (attr: 'name' | 'property', key: string) =>
    document.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content') ?? '';
  return {
    title: document.title,
    description: readMeta('name', 'description'),
    ogTitle: readMeta('property', 'og:title'),
    ogDescription: readMeta('property', 'og:description'),
  };
}

export function applyDocumentShareMetadata(meta: DocumentShareMetadata): void {
  if (typeof document === 'undefined') return;
  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('property', 'og:title', meta.ogTitle ?? meta.title);
  upsertMetaTag('property', 'og:description', meta.ogDescription ?? meta.description);
  upsertMetaTag('name', 'twitter:title', meta.ogTitle ?? meta.title);
  upsertMetaTag('name', 'twitter:description', meta.ogDescription ?? meta.description);
}
