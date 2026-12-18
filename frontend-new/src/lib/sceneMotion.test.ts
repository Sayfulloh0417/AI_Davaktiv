import assert from 'node:assert/strict';
import test from 'node:test';
import { CORRIDOR_LANES, computeMotionFrame } from './sceneMotion.ts';

test('incoming employee moves monotonically from corridor back through turnstile to foreground', () => {
  const lane = CORRIDOR_LANES[2];
  const start = computeMotionFrame(0.02, lane, 'IN', false, 97.4);
  const scan = computeMotionFrame(0.42, lane, 'IN', false, 97.4);
  const matched = computeMotionFrame(0.62, lane, 'IN', false, 97.4);
  const exit = computeMotionFrame(0.95, lane, 'IN', false, 97.4);

  assert.equal(start.phase, 'approaching');
  assert.equal(scan.phase, 'scanning');
  assert.equal(matched.phase, 'matched');
  assert.equal(exit.phase, 'passing');

  assert.ok(start.y < scan.y && scan.y < matched.y && matched.y < exit.y);
  assert.ok(start.scale < scan.scale && scan.scale < exit.scale);
  assert.equal(start.gateOpen, 0);
  assert.ok(matched.gateOpen > 0.8);
  assert.equal(matched.facingCamera, true);
  assert.equal(scan.isWalking, false);
});

test('departing employee walks from foreground back through exit turnstile', () => {
  const lane = CORRIDOR_LANES[3];
  const start = computeMotionFrame(0.02, lane, 'OUT', false, 96.1);
  const scan = computeMotionFrame(0.40, lane, 'OUT', false, 96.1);
  const leave = computeMotionFrame(0.92, lane, 'OUT', false, 96.1);

  assert.equal(start.facingCamera, false);
  assert.ok(start.y > scan.y && scan.y > leave.y);
  assert.ok(start.scale > leave.scale);
  assert.equal(scan.phase, 'scanning');
  assert.equal(leave.phase, 'passing');
});

test('unknown visitor keeps turnstile gate strictly closed and turns back', () => {
  const lane = CORRIDOR_LANES[1];
  const approach = computeMotionFrame(0.15, lane, 'IN', true, 24.3);
  const denied = computeMotionFrame(0.65, lane, 'IN', true, 24.3);
  const retreat = computeMotionFrame(0.90, lane, 'IN', true, 24.3);

  assert.equal(approach.facingCamera, true);
  assert.equal(denied.phase, 'denied');
  assert.equal(denied.gateOpen, 0);
  assert.equal(retreat.phase, 'retreating');
  assert.equal(retreat.gateOpen, 0);
  assert.equal(retreat.facingCamera, false);
  assert.ok(retreat.y < denied.y);
});
