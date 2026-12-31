import test from 'node:test';
import assert from 'node:assert/strict';
import { createSegment, stepSegment } from '../src/sim/segment.js';
import { NONE, RIGHT, JUMP, flat, at, steps, deepFreeze } from './helpers.js';

const FLOOR_Y = 13 * 16 - 14;
const pit = g => { for (let y = 13; y < 17; y++) for (let x = 10; x < 20; x++) g[y][x] = '.'; };

function rise(holdTicks) {
  const def = flat();
  let st = createSegment(def), top = st.player.y;
  for (let i = 0; i < 80; i++) {
    st = stepSegment(def, st, i < holdTicks ? JUMP : NONE);
    top = Math.min(top, st.player.y);
  }
  return FLOOR_Y - top;
}

test('player rests on floor for 600 ticks', () => {
  const def = flat();
  const st = steps(def, createSegment(def), NONE, 600);
  assert.equal(st.player.y, FLOOR_Y);
  assert.equal(st.player.grounded, true);
  assert.equal(st.status, 'playing');
});

test('full jump rises 48 to 58 px', () => {
  const h = rise(60);
  assert.ok(h >= 48 && h <= 58, `rose ${h}`);
});

// Rounding used to look like a bumped head at some heights, which cut jumps from raised blocks in half.
test('a full jump is equally high from every height, resting or riding', () => {
  const full = rise(60);
  for (let row = 8; row <= 13; row++) for (let part = 0; part < 16; part += 0.37) {
    const def = flat([], g => { for (let y = 0; y < 17; y++) g[y].fill('.'); });
    let st = at(def, 5, row, { grounded: false });
    st.player.y -= part;
    st.coyote = 5;
    const from = st.player.y;
    let top = from;
    for (let i = 0; i < 25; i++) { st = stepSegment(def, st, JUMP); top = Math.min(top, st.player.y); }
    assert.ok(Math.abs(from - top - full) < 0.01, `from y ${from.toFixed(2)} rose ${(from - top).toFixed(2)}, not ${full.toFixed(2)}`);
  }
});
test('hitting a ceiling still ends the jump', () => {
  const def = flat([], g => { g[10].fill('#'); });
  const st = steps(def, createSegment(def), JUMP, 6);
  assert.ok(st.player.y >= 11 * 16 && st.player.vy >= 0, `y ${st.player.y}, vy ${st.player.vy}`);
});

test('tapped jump rises less than half a full jump', () => {
  assert.ok(rise(1) < rise(60) / 2);
});

function coyote(ticksAfter) {
  const def = flat([], pit);
  let st = at(def, 8);
  while (st.player.grounded) st = stepSegment(def, st, RIGHT);
  st = steps(def, st, RIGHT, ticksAfter - 1);
  return stepSegment(def, st, { ...RIGHT, jump: true }).player.vy < 0;
}
test('jump works 5 ticks after leaving a ledge and not 6', () => {
  assert.equal(coyote(5), true);
  assert.equal(coyote(6), false);
});

test('cannot tunnel through a one-tile floor at max fall speed', () => {
  const def = flat([], g => { for (let y = 14; y < 17; y++) g[y].fill('.'); });
  for (let offset = 0; offset < 16; offset++) {
    const st = steps(def, at(def, 10, 3, { y: offset, vy: 7, grounded: false }), NONE, 90);
    assert.equal(st.player.y, FLOOR_Y);
  }
});

test('holding jump does not jump again on landing', () => {
  const def = flat();
  let st = createSegment(def), jumps = 0;
  for (let i = 0; i < 200; i++) {
    st = stepSegment(def, st, JUMP);
    jumps += st.events.filter(e => e === 'jump').length;
  }
  assert.equal(jumps, 1);
});

test('jump pressed just before landing is buffered', () => {
  const def = flat();
  let st = at(def, 5, 13, { y: FLOOR_Y - 12, vy: 3, grounded: false });
  st.coyote = 0;
  let jumped = false;
  for (let i = 0; i < 8; i++) { st = stepSegment(def, st, JUMP); jumped ||= st.events.includes('jump'); }
  assert.equal(jumped, true);
});

test('walls stop the player and the left edge is closed', () => {
  const def = flat([], g => { g[12][10] = '#'; });
  assert.equal(steps(def, at(def, 7), RIGHT, 120).player.x, 160 - 10);
  assert.equal(steps(def, at(def, 1), { ...NONE, left: true }, 120).player.x, 0);
});

test('reaching the right edge clears and falling out kills', () => {
  assert.equal(steps(flat(), at(flat(), 27), RIGHT, 60).status, 'cleared');
  const def = flat([], pit);
  assert.equal(steps(def, at(def, 12), NONE, 60).status, 'dead');
});

test('static spikes kill', () => {
  const def = flat([], g => { g[12][10] = '^'; });
  assert.equal(steps(def, at(def, 7), RIGHT, 60).status, 'dead');
});

test('stepSegment does not mutate its input', () => {
  const trigger = { x: 0, y: 0, w: 30, h: 17 };
  const def = deepFreeze(flat([
    { type: 'fakeFloor', x: 1, y: 13, w: 1, delay: 5 },
    { type: 'popSpike', x: 9, y: 12, w: 1, trigger, delay: 2 },
    { type: 'fallCeiling', x: 12, y: 2, w: 1, h: 1, trigger, delay: 2, speed: 4 },
    { type: 'mover', x: 5, y: 9, w: 2, dx: 3, dy: 0, period: 60 },
    { type: 'door', x: 20, y: 11, hops: [{ x: 22, y: 11 }], range: 30 },
  ], g => { g[2][12] = '#'; }));
  let st = createSegment(def);
  for (let i = 0; i < 100; i++) st = stepSegment(def, deepFreeze(st), i % 9 ? JUMP : RIGHT);
});
