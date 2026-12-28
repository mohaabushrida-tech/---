/**
 * المنطق المساعد · الإشعارات والتواصل والدعم
 * أبرز الصادرات: MAX_PERSISTED_READ_NOTIFICATIONS، DEFAULT_LIVE_ALERT_MAX_AGE_MS، getReadNotificationsStorageKey، mergeReadNotificationIds، getUnreadNotifications
 */
import type { NotificationItem } from '../../types/itsu';

export const MAX_PERSISTED_READ_NOTIFICATIONS = 100;
export const DEFAULT_LIVE_ALERT_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export function getReadNotificationsStorageKey(identity?: {
  uid?: string | null;
  studentId?: string | null;
}): string {
  const scope = identity?.uid?.trim() || identity?.studentId?.trim() || 'guest';
  return `itsu_read_notifications_v1:${scope}`;
}

export function mergeReadNotificationIds(
  existingIds: readonly string[] = [],
  newlyReadIds: readonly string[] = [],
  maxCount = MAX_PERSISTED_READ_NOTIFICATIONS
): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const rawId of [...newlyReadIds, ...existingIds]) {
    if (typeof rawId !== 'string') continue;
    const id = rawId.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    merged.push(id);
    if (merged.length >= maxCount) break;
  }

  return merged;
}

export function getUnreadNotifications(
  notifications: readonly NotificationItem[],
  readIds: readonly string[]
): NotificationItem[] {
  if (notifications.length === 0) return [];
  const readSet = new Set(readIds);
  return notifications.filter((item) => !readSet.has(item.id));
}

export function hasMissingReadNotificationIds(
  existingReadIds: readonly string[],
  targetIds: readonly string[]
): boolean {
  if (targetIds.length === 0) return false;
  const existingSet = new Set(existingReadIds);
  return targetIds.some((id) => Boolean(id) && !existingSet.has(id));
}

export function isRecentNotificationForLiveAlert(
  createdAt: string | undefined,
  nowMs = Date.now(),
  maxAgeMs = DEFAULT_LIVE_ALERT_MAX_AGE_MS
): boolean {
  if (!createdAt || !createdAt.trim()) return true;
  const parsedMs = Date.parse(createdAt);
  if (!Number.isFinite(parsedMs)) return true;
  return nowMs - parsedMs <= maxAgeMs;
}

export function pickIncomingLiveAlert(params: {
  items: readonly NotificationItem[];
  knownIds: ReadonlySet<string>;
  readIds: ReadonlySet<string>;
  isInitialHydration: boolean;
  nowMs?: number;
  maxAgeMs?: number;
}): {
  alertItem: NotificationItem | null;
  allItemIds: string[];
} {
  const allItemIds = params.items.map((item) => item.id).filter(Boolean);

  // Never blast a floating "new incoming alert" banner on initial stream hydration/page load.
  if (params.isInitialHydration || params.items.length === 0) {
    return { alertItem: null, allItemIds };
  }

  const nowMs = params.nowMs ?? Date.now();
  const maxAgeMs = params.maxAgeMs ?? DEFAULT_LIVE_ALERT_MAX_AGE_MS;

  for (const item of params.items) {
    if (!item.id) continue;
    if (params.knownIds.has(item.id)) continue;
    if (params.readIds.has(item.id)) continue;
    if (!isRecentNotificationForLiveAlert(item.createdAt, nowMs, maxAgeMs)) {
      continue;
    }
    return { alertItem: item, allItemIds };
  }

  return { alertItem: null, allItemIds };
}

export function loadLocalReadNotificationIds(storageKey: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return mergeReadNotificationIds(
      parsed.filter((item): item is string => typeof item === 'string'),
      []
    );
  } catch {
    return [];
  }
}

export function saveLocalReadNotificationIds(
  storageKey: string,
  ids: readonly string[]
): string[] {
  const normalized = mergeReadNotificationIds(ids, []);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota / privacy mode errors cleanly
    }
  }
  return normalized;
}
