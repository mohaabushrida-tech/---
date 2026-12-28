import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveNextMenuIndex } from './menuKeyboard';

test('resolveNextMenuIndex cycles properly on ArrowDown and ArrowUp', () => {
  assert.equal(resolveNextMenuIndex(-1, 'ArrowDown', 4), 0);
  assert.equal(resolveNextMenuIndex(0, 'ArrowDown', 4), 1);
  assert.equal(resolveNextMenuIndex(3, 'ArrowDown', 4), 0);

  assert.equal(resolveNextMenuIndex(-1, 'ArrowUp', 4), 3);
  assert.equal(resolveNextMenuIndex(0, 'ArrowUp', 4), 3);
  assert.equal(resolveNextMenuIndex(2, 'ArrowUp', 4), 1);
});

test('resolveNextMenuIndex handles Home, End, empty lists, and unrelated keys', () => {
  assert.equal(resolveNextMenuIndex(2, 'Home', 5), 0);
  assert.equal(resolveNextMenuIndex(1, 'End', 5), 4);
  assert.equal(resolveNextMenuIndex(0, 'ArrowDown', 0), null);
  assert.equal(resolveNextMenuIndex(0, 'Tab', 4), null);
});
