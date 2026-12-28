/**
 * الأساس المشترك · خدمات الاتصال بقاعدة البيانات
 * أبرز الصادرات: toIsoString، LEGACY_ID_SETS
 */
import { Timestamp } from 'firebase/firestore';
import { LEGACY_DEMO_SEED_IDS } from '../../data/seedData';

export function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return new Date().toISOString();
}

export const LEGACY_ID_SETS = {
  events: new Set(LEGACY_DEMO_SEED_IDS.events),
  tasks: new Set(LEGACY_DEMO_SEED_IDS.tasks),
  media_gallery: new Set(LEGACY_DEMO_SEED_IDS.media_gallery),
  archive_docs: new Set(LEGACY_DEMO_SEED_IDS.archive_docs),
  notifications: new Set(LEGACY_DEMO_SEED_IDS.notifications),
  task_forces: new Set(LEGACY_DEMO_SEED_IDS.task_forces),
  council_profiles: new Set(LEGACY_DEMO_SEED_IDS.council_profiles),
  initiatives: new Set(LEGACY_DEMO_SEED_IDS.initiatives),
};
