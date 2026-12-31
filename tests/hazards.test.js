import test from 'node:test';
import assert from 'node:assert/strict';
import { createSegment, stepSegment } from '../src/sim/segment.js';
import { BIRD_WARN, BIRD_REACH, swingPos } from '../src/sim/traps.js';
import { NONE, RIGHT, JUMP, flat, at, steps } from './helpers.js';

const zone = (x, w = 1) => ({ x, y: 0, w, h: 17 });
const peak = (def, st) => { let top = st.player.y; for (let i = 0; i < 200; i++) { st = stepSegment(def, st, JUMP); top = Math.min(top, st.player.y); if (i > 5 && st.player.grounded) break; } return 194 - top; };
const field = (kind, x = 8, w = 6) => ({ type: 'field', kind, x, y: 3, w, h: 10 });

test('a light field makes jumps higher and a heavy one makes them lower', () => {
  const plain = flat(), normal = peak(plain, at(plain, 10));
  const light = flat([field('light')]), heavy = flat([field('heavy')]);
  assert.ok(peak(light, at(light, 10)) > normal * 1.7);
  const low = peak(heavy, at(heavy, 10));
  assert.ok(low < normal * 0.65 && low > 24, `heavy jump is ${low}`);
});
test('a lift field carries the student up to the roof, and leaving it lets them fall', () => {
  const def = flat([field('lift')]);
  let st = steps(def, at(def, 10), NONE, 120);
  assert.equal(st.player.grounded, false);
  assert.ok(st.player.y < 5 * 16);
  st = steps(def, st, RIGHT, 110);
  assert.ok(st.player.x > 14 * 16);
  assert.equal(st.player.grounded, true);
});
test('fields do nothing outside their edges', () => {
  const def = flat([field('lift')]);
  assert.equal(steps(def, at(def, 5), NONE, 60).player.grounded, true);
});

const boulder = (extra = {}) => ({ type: 'boulder', x: 31, y: 12, dir: -1, speed: 2, trigger: zone(4), delay: 30, ...extra });
test('a boulder waits for its trigger, warns, then rolls in and kills', () => {
  const def = flat([boulder()]);
  assert.equal(steps(def, at(def, 8), NONE, 400).status, 'playing');
  let st = steps(def, at(def, 4), NONE, 1);
  assert.deepEqual(st.events, ['rumble']);
  st = steps(def, st, NONE, 28);
  assert.equal(st.traps[0].phase, 'idle');
  st = steps(def, st, NONE, 400);
  assert.equal(st.status, 'dead');
});
test('a boulder falls into a pit and comes back only if it repeats', () => {
  const pit = g => { for (let y = 13; y < 17; y++) for (let x = 12; x < 16; x++) g[y][x] = '.'; };
  const once = flat([boulder()], pit), again = flat([boulder({ every: 200 })], pit);
  assert.equal(steps(once, at(once, 4), NONE, 199).traps[0].phase, 'gone');
  assert.equal(steps(once, at(once, 4), NONE, 260).traps[0].phase, 'gone');
  const st = steps(again, at(again, 4), NONE, 260);
  assert.equal(st.traps[0].phase, 'rolling');
  assert.equal(st.status, 'playing');
});
test('a boulder breaks against a wall', () => {
  const def = flat([boulder()], g => { g[12][12] = '#'; });
  const st = steps(def, at(def, 4), NONE, 300);
  assert.equal(st.traps[0].phase, 'smashed');
  assert.equal(st.status, 'playing');
});

const bird = (flights = [[60, 60]]) => ({ type: 'bird', dir: 1, flights });
test('a bird warns first, then hits a student who stays put', () => {
  const def = flat([bird()]);
  let st = steps(def, at(def, 10), NONE, 60);
  assert.deepEqual(st.events, ['screech']);
  st = steps(def, st, NONE, BIRD_WARN + BIRD_REACH - 8);
  assert.equal(st.status, 'playing', 'there must be time to react');
  assert.equal(steps(def, st, NONE, 12).status, 'dead');
  assert.ok(BIRD_WARN + BIRD_REACH >= 54);
});
test('a bird aims where a runner is heading, and misses one who moves away', () => {
  const def = flat([bird()]);
  const chase = (before, after) => { let st = steps(def, at(def, 3), before, 60); for (let i = 0; i < 110 && st.status === 'playing'; i++) st = stepSegment(def, st, after); return st.status; };
  assert.equal(chase(RIGHT, RIGHT), 'dead');
  assert.equal(chase(RIGHT, NONE), 'playing');
  assert.equal(chase(NONE, RIGHT), 'playing');
});
test('a bird follows the flight picked for this attempt', () => {
  const def = flat([bird([[40, 90], [80, 50]])]);
  const first = roll => { let st = createSegment(def, roll); st.player.x = 160; for (let i = 1; i < 200; i++) { st = stepSegment(def, st, NONE); if (st.events.includes('screech')) return i; } };
  assert.equal(first(0), 40);
  assert.equal(first(1), 80);
  assert.equal(first(2), 40);
});

test('a swinging bell hits at the bottom of its arc and swings clear at the ends', () => {
  const swing = { type: 'swing', x: 10.5, y: 3, len: 146, period: 120, arc: 1 };
  const low = swingPos(swing, 0), end = swingPos(swing, 30);
  assert.ok(Math.abs(low.x - 168) < 0.01 && Math.abs(low.y - 194) < 0.01);
  assert.ok(end.x > 280 && end.y < 140);
  const def = flat([swing]);
  assert.equal(steps(def, at(def, 10), NONE, 130).status, 'dead');
  assert.equal(steps(def, at(def, 26), NONE, 130).status, 'playing');
});

test('a vanishing ruler holds the student, then drops them', () => {
  const def = flat([{ type: 'blink', x: 10, y: 10, w: 3, on: 50, off: 40, start: 0 }]);
  let st = steps(def, at(def, 11, 10), NONE, 45);
  assert.equal(st.player.grounded, true);
  assert.equal(st.player.y, 146);
  st = steps(def, st, NONE, 40);
  assert.equal(st.player.y, 194);
});
test('a ruler that has vanished cannot be landed on, and comes back', () => {
  const def = flat([{ type: 'blink', x: 10, y: 10, w: 3, on: 50, off: 40, start: 50 }]);
  assert.equal(steps(def, at(def, 11, 9), NONE, 35).player.y, 194);
  const st = steps(def, at(def, 2), NONE, 42);
  assert.equal(steps(def, { ...st, player: { ...st.player, x: 170, y: 120 } }, NONE, 12).player.y, 146);
});
