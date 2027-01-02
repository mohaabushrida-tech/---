import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveScrollChromeVisibility } from './scrollChrome';

test('keeps bars visible near the top and clamps negative overscroll', () => {
  assert.deepEqual(
    resolveScrollChromeVisibility({
      currentY: -24,
      anchorY: 180,
      currentlyHidden: true,
    }),
    { hidden: false, anchorY: 0 }
  );

  assert.deepEqual(
    resolveScrollChromeVisibility({
      currentY: 40,
      anchorY: 100,
      currentlyHidden: true,
    }),
    { hidden: false, anchorY: 40 }
  );
});

test('does not hide before passing hideAfter offset', () => {
  assert.deepEqual(
    resolveScrollChromeVisibility({
      currentY: 95,
      anchorY: 60,
      currentlyHidden: false,
    }),
    { hidden: false, anchorY: 60 }
  );
});

test('hides bars on deliberate downward scroll past hideAfter', () => {
  assert.deepEqual(
    resolveScrollChromeVisibility({
      currentY: 180,
      anchorY: 150,
      currentlyHidden: false,
    }),
    { hidden: true, anchorY: 180 }
  );
});

test('ignores tiny scroll jitter without toggling state', () => {
  assert.deepEqual(
    resolveScrollChromeVisibility({
      currentY: 186,
      anchorY: 180,
      currentlyHidden: false,
    }),
    { hidden: false, anchorY: 180 }
  );

  assert.deepEqual(
    resolveScrollChromeVisibility({
      currentY: 175,
      anchorY: 180,
      currentlyHidden: true,
    }),
    { hidden: true, anchorY: 180 }
  );
});

test('immediately reveals bars on upward scroll', () => {
  assert.deepEqual(
    resolveScrollChromeVisibility({
      currentY: 260,
      anchorY: 280,
      currentlyHidden: true,
    }),
    { hidden: false, anchorY: 260 }
  );
});

test('forces bars visible when a menu or drawer is open', () => {
  assert.deepEqual(
    resolveScrollChromeVisibility({
      currentY: 640,
      anchorY: 600,
      currentlyHidden: true,
      forceVisible: true,
    }),
    { hidden: false, anchorY: 640 }
  );
});
