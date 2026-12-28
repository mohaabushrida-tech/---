import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLOR_MODE_STORAGE_KEY,
  applyColorModeToDocument,
  normalizeColorMode,
  persistColorMode,
  resolveInitialColorMode,
  toggleColorMode,
} from './colorMode';

test('normalizeColorMode and toggleColorMode behave deterministically', () => {
  assert.equal(normalizeColorMode(null), 'light');
  assert.equal(normalizeColorMode(undefined), 'light');
  assert.equal(normalizeColorMode('sepia'), 'light');
  assert.equal(normalizeColorMode('dark'), 'dark');

  assert.equal(toggleColorMode('light'), 'dark');
  assert.equal(toggleColorMode('dark'), 'light');
});

test('resolveInitialColorMode and persistColorMode safely read/write storage', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };

  assert.equal(resolveInitialColorMode(mockStorage), 'light');

  persistColorMode('dark', mockStorage);
  assert.equal(store.get(COLOR_MODE_STORAGE_KEY), 'dark');
  assert.equal(resolveInitialColorMode(mockStorage), 'dark');

  persistColorMode('light', mockStorage);
  assert.equal(resolveInitialColorMode(mockStorage), 'light');

  const throwingStorage = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
  };
  assert.equal(resolveInitialColorMode(throwingStorage), 'light');
  assert.equal(persistColorMode('dark', throwingStorage), 'dark');
});

test('applyColorModeToDocument toggles dark class and theme-color meta cleanly', () => {
  const classSet = new Set<string>();
  const dataset: Record<string, string> = {};
  let metaTheme = '#0F172A';

  const mockDoc = {
    documentElement: {
      classList: {
        add: (cls: string) => classSet.add(cls),
        remove: (cls: string) => classSet.delete(cls),
      },
      dataset,
    },
    querySelector: (selector: string) =>
      selector === 'meta[name="theme-color"]'
        ? {
            setAttribute: (_attr: string, val: string) => {
              metaTheme = val;
            },
          }
        : null,
  } as unknown as Document;

  applyColorModeToDocument('dark', mockDoc);
  assert.ok(classSet.has('dark'));
  assert.equal(dataset.colorMode, 'dark');
  assert.equal(metaTheme, '#07111F');

  applyColorModeToDocument('light', mockDoc);
  assert.ok(!classSet.has('dark'));
  assert.equal(dataset.colorMode, 'light');
  assert.equal(metaTheme, '#0F172A');
});
