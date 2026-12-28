import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attemptSingleReloadForModuleError,
  isDynamicImportError,
  type StorageLike,
} from './moduleRecovery';

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

test('isDynamicImportError recognizes dynamic ESM fetch failures and Vite outdated dep errors', () => {
  assert.equal(
    isDynamicImportError(
      new TypeError('Failed to fetch dynamically imported module: https://example.com/NewsSection.tsx')
    ),
    true
  );
  assert.equal(isDynamicImportError(new Error('504 Outdated Optimize Dep')), true);
  assert.equal(isDynamicImportError('Loading chunk 42 failed'), true);
  assert.equal(isDynamicImportError(new Error('Permission denied')), false);
  assert.equal(isDynamicImportError(null), false);
});

test('attemptSingleReloadForModuleError reloads once and enforces cooldown to prevent loops', () => {
  const storage = new MemoryStorage();
  let reloads = 0;

  const first = attemptSingleReloadForModuleError({
    storage,
    nowMs: 100_000,
    reloadFn: () => {
      reloads += 1;
    },
  });
  assert.equal(first, true);
  assert.equal(reloads, 1);

  const secondTooSoon = attemptSingleReloadForModuleError({
    storage,
    nowMs: 105_000,
    reloadFn: () => {
      reloads += 1;
    },
  });
  assert.equal(secondTooSoon, false);
  assert.equal(reloads, 1);

  const afterCooldown = attemptSingleReloadForModuleError({
    storage,
    nowMs: 120_000,
    reloadFn: () => {
      reloads += 1;
    },
  });
  assert.equal(afterCooldown, true);
  assert.equal(reloads, 2);
});
