import assert from 'node:assert/strict';
import test from 'node:test';
import { SEED_UNION_SETTINGS } from '../../data/seedData';
import type { UnionSettings } from '../../types/itsu';
import {
  UNION_SETTINGS_CACHE_KEY,
  loadCachedUnionSettings,
  saveCachedUnionSettings,
  type UnionSettingsStorageLike,
} from './unionSettingsCache';

function createMemoryStorage(options?: { maxChars?: number }): UnionSettingsStorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      if (options?.maxChars && value.length > options.maxChars) {
        throw new Error('QuotaExceededError');
      }
      map.set(key, value);
    },
  };
}

test('saveCachedUnionSettings and loadCachedUnionSettings preserve banner and slides across reloads', () => {
  const storage = createMemoryStorage();
  const saved: UnionSettings = {
    ...SEED_UNION_SETTINGS,
    homeConfig: {
      heroLayout: 'banner',
      heroMediaMode: 'slideshow',
      heroSlides: [
        { id: 's1', imageUrl: 'https://example.com/a.jpg', caption: 'صورة 1' },
        { id: 's2', imageUrl: 'https://example.com/b.jpg', caption: 'صورة 2' },
      ],
    },
  };

  assert.equal(saveCachedUnionSettings(saved, storage), true);
  const loaded = loadCachedUnionSettings(storage);
  assert.ok(loaded);
  assert.equal(loaded.homeConfig?.heroLayout, 'banner');
  assert.equal(loaded.homeConfig?.heroSlides?.length, 2);
});

test('loadCachedUnionSettings rejects corrupt JSON or mismatched document id', () => {
  const storage = createMemoryStorage();
  storage.setItem(UNION_SETTINGS_CACHE_KEY, '{bad-json');
  assert.equal(loadCachedUnionSettings(storage), null);

  storage.setItem(UNION_SETTINGS_CACHE_KEY, JSON.stringify({ id: 'other' }));
  assert.equal(loadCachedUnionSettings(storage), null);
});

test('saveCachedUnionSettings falls back cleanly when base64 payload exceeds storage quota', () => {
  const storage = createMemoryStorage({ maxChars: 2000 });
  const bigDataUri = `data:image/jpeg;base64,${'A'.repeat(3000)}`;
  const oversized: UnionSettings = {
    ...SEED_UNION_SETTINGS,
    homeConfig: {
      heroLayout: 'banner_backdrop',
      heroTitle: 'بوابة اتحاد طلبة الكلية',
      heroImageUrl: bigDataUri,
      heroSlides: [{ id: 's1', imageUrl: bigDataUri, caption: 'عرض' }],
    },
  };

  assert.equal(saveCachedUnionSettings(oversized, storage), true);
  const loaded = loadCachedUnionSettings(storage);
  assert.ok(loaded);
  assert.equal(loaded.homeConfig?.heroLayout, 'banner_backdrop');
  assert.equal(loaded.homeConfig?.heroTitle, 'بوابة اتحاد طلبة الكلية');
});
