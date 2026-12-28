import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildChoreographyTimeline,
  computeAnchorStateForLayout,
  computeElementTransform,
  computeOdometerReels,
  getMotionShowSystem,
  interpolateStatValue,
  lerpAnchorState,
  MOTION_SHOW_SYSTEMS,
  resolveChoreographyAtTime,
} from './motionChoreography';

test('Exactly 5 fixed Pro Show Systems are registered with dedicated music tracks', () => {
  assert.equal(MOTION_SHOW_SYSTEMS.length, 5);
  const ids = new Set(MOTION_SHOW_SYSTEMS.map((s) => s.id));
  const musics = new Set(MOTION_SHOW_SYSTEMS.map((s) => s.musicId));
  assert.equal(ids.size, 5);
  assert.equal(musics.size, 5);
  for (const sys of MOTION_SHOW_SYSTEMS) {
    assert.notEqual(sys.musicId, 'none');
    assert.ok(sys.transitionSec >= 0.85 && sys.transitionSec <= 1.35);
    assert.ok(sys.defaultHoldSec >= 2.5 && sys.defaultHoldSec <= 5.0);
  }
  // Legacy fallback compatibility
  assert.equal(getMotionShowSystem('keynote_kinetic').id, 'magic_morph');
  assert.equal(getMotionShowSystem('editorial_vox').id, 'swiss_editorial');
  assert.equal(getMotionShowSystem('unknown').id, 'magic_morph');
});

test('Morphing anchor state travels physically across layouts and glides hero logo', () => {
  const s0 = computeAnchorStateForLayout('editorial_hero', 0, 4, true, true);
  const s1 = computeAnchorStateForLayout('editorial_hero', 1, 4, true, true);
  const mid = lerpAnchorState(s0, s1, 0.5);

  // Logo starts prominent on slide 0, docks smaller at top-center on content slide 1
  assert.ok(s0.logoScale > s1.logoScale);
  assert.ok(s0.logoY > s1.logoY);
  assert.ok(mid.logoScale < s0.logoScale && mid.logoScale > s1.logoScale);

  // Geometric anchor shape visibly swaps sides between slide 0 and slide 1
  assert.notEqual(s0.x, s1.x);
  assert.ok(mid.x > Math.min(s0.x, s1.x) && mid.x < Math.max(s0.x, s1.x));
  // Subtle expressive overshoot peak at midpoint
  assert.ok(mid.r > Math.min(s0.r, s1.r));
});

test('Odometer digit reels spin digits smoothly and land precisely on target characters', () => {
  const mid = computeOdometerReels('1975', 0.45);
  assert.equal(mid.length, 4);
  assert.ok(mid.every((d) => d.isDigit));

  const done = computeOdometerReels('+240', 1);
  assert.equal(done[0].isDigit, false);
  assert.equal(done[0].char, '+');
  assert.equal(done[1].floorDigit, 2);
  assert.equal(done[2].floorDigit, 4);
  assert.equal(done[3].floorDigit, 0);
});

test('Element transform staggers enter/exit independently in opposite directions', () => {
  const sys = getMotionShowSystem('magic_morph');
  const firstEl = computeElementTransform({
    mode: 'enter',
    phaseProgress: 0.25,
    order: 0,
    totalOrders: 5,
    w: 1000,
    h: 1000,
    system: sys,
    dirX: 1,
  });
  const laterEl = computeElementTransform({
    mode: 'enter',
    phaseProgress: 0.25,
    order: 4,
    totalOrders: 5,
    w: 1000,
    h: 1000,
    system: sys,
    dirX: 1,
  });

  assert.ok(firstEl.alpha > laterEl.alpha);
  assert.ok(firstEl.dx < laterEl.dx);

  const exiting = computeElementTransform({
    mode: 'exit',
    phaseProgress: 0.85,
    order: 0,
    totalOrders: 5,
    w: 1000,
    h: 1000,
    system: sys,
    dirX: 1,
  });
  assert.ok(exiting.dx < 0);
  assert.ok(exiting.alpha < 0.5);
});

test('Timeline resolver produces overlapping exit + enter hand-offs at slide boundaries', () => {
  const { segments, totalSec } = buildChoreographyTimeline([3, 3, 3], 1.0);
  assert.equal(segments.length, 3);
  assert.equal(totalSec, 11);

  const mid = resolveChoreographyAtTime(3.5, segments);
  assert.equal(mid.primaryIndex, 0);
  assert.equal(mid.primaryMode, 'exit');
  assert.equal(mid.incomingIndex, 1);
  assert.ok(mid.incomingProgress > 0 && mid.incomingProgress < 1);
});

test('interpolateStatValue smoothly counts integers, percentages, and preserves non-numeric text', () => {
  assert.equal(interpolateStatValue('+240', 0), '+0');
  assert.equal(interpolateStatValue('+240', 1), '+240');
  assert.ok(Number(interpolateStatValue('94%', 0.5).replace('%', '')) > 50);
  assert.equal(interpolateStatValue('مفتوح', 0.3), 'مفتوح');
});
