import test from 'node:test';
import assert from 'node:assert/strict';
import { createSegment, stepSegment } from '../src/sim/segment.js';
import { NONE, RIGHT, flat, at, steps } from './helpers.js';

const zone = (x, w = 1) => ({ x, y: 0, w, h: 17 });

test('fakeFloor holds until delay then drops the player', () => {
  const def = flat([{ type: 'fakeFloor', x: 10, y: 13, w: 3, delay: 10 }]);
  let st = steps(def, at(def, 11), NONE, 10);
  assert.equal(st.player.grounded, true);
  st = steps(def, st, NONE, 60);
  assert.equal(st.status, 'dead');
});

test('fakeFloor does not fall unless stood on', () => {
  const def = flat([{ type: 'fakeFloor', x: 10, y: 13, w: 3, delay: 0 }]);
  const st = steps(def, at(def, 5), NONE, 100);
  assert.equal(steps(def, { ...st, player: { ...st.player, x: 170 } }, NONE, 1).player.grounded, true);
});

test('popSpike is harmless before its trigger and lethal after delay', () => {
  const def = flat([{ type: 'popSpike', x: 10, y: 12, w: 1, trigger: zone(10), delay: 12 }]);
  let st = steps(def, at(def, 5), NONE, 100);
  assert.equal(st.status, 'playing');
  st = steps(def, at(def, 10), NONE, 12);
  assert.equal(st.status, 'playing');
  assert.equal(steps(def, st, NONE, 1).status, 'dead');
});

test('fallCeiling kills only while moving', () => {
  const def = flat([{ type: 'fallCeiling', x: 10, y: 2, w: 2, h: 2, trigger: zone(10, 2), delay: 5, speed: 6 }],
    g => { for (const y of [2, 3]) for (const x of [10, 11]) g[y][x] = '#'; });
  assert.equal(steps(def, at(def, 10), NONE, 60).status, 'dead');
  // Trigger it, then stand clear: the landed block is a harmless wall.
  let st = steps(def, at(def, 10), NONE, 1);
  st.player.x = 7 * 16;
  st = steps(def, st, NONE, 60);
  st = steps(def, st, RIGHT, 60);
  assert.equal(st.status, 'playing');
  assert.equal(st.player.x, 160 - 10);
});

test('fallCeiling drops out of sight over a pit', () => {
  const def = flat([{ type: 'fallCeiling', x: 10, y: 2, w: 1, h: 1, trigger: zone(5), delay: 0, speed: 6 }],
    g => { g[2][10] = '#'; for (let y = 13; y < 17; y++) g[y][10] = '.'; });
  assert.equal(steps(def, at(def, 5), NONE, 100).traps[0].phase, 'gone');
});

test('mover carries a standing player', () => {
  const def = flat([{ type: 'mover', x: 10, y: 10, w: 3, dx: 4, dy: 0, period: 120 }]);
  let st = steps(def, at(def, 11, 10), NONE, 60);
  assert.ok(Math.abs(st.player.x - (11 * 16 + 3 + 64)) < 1, `x ${st.player.x}`);
  assert.equal(st.player.grounded, true);
  const vert = flat([{ type: 'mover', x: 10, y: 10, w: 3, dx: 0, dy: -4, period: 120 }]);
  st = steps(vert, at(vert, 11, 10), NONE, 60);
  assert.ok(Math.abs(st.player.y - (6 * 16 - 14)) < 1, `y ${st.player.y}`);
  assert.equal(steps(vert, st, NONE, 30).player.grounded, true);
});

test('door visits each hop once and is then reachable', () => {
  const hops = [{ x: 20, y: 11 }, { x: 8, y: 11 }];
  const def = flat([{ type: 'door', x: 12, y: 11, hops, range: 3 }]);
  let st = at(def, 5);
  for (let i = 0; i < 400 && st.traps[0].hop < 2; i++) st = stepSegment(def, st, RIGHT);
  assert.equal(st.traps[0].hop, 2);
  st = steps(def, st, { ...NONE, left: true }, 300);
  assert.equal(st.status, 'cleared');
});

test('a segment with a door does not clear at the right edge', () => {
  const def = flat([{ type: 'door', x: 5, y: 5, hops: [], range: 0 }]);
  assert.equal(steps(def, at(def, 26), RIGHT, 100).status, 'playing');
});

test('clear beats death on the same tick', () => {
  const def = flat([], g => { g[12][29] = '^'; });
  const st = at(def, 28, 13, { x: 480 - 10 - 1, vx: 1.75 });
  assert.equal(stepSegment(def, st, RIGHT).status, 'cleared');
});

test('a finished segment ignores further steps', () => {
  const def = flat();
  const st = steps(def, at(def, 28), RIGHT, 60);
  assert.equal(stepSegment(def, st, RIGHT).status, 'cleared');
  assert.deepEqual(stepSegment(def, st, RIGHT).events, []);
});

// A box edge can reach a trap before the drawn student does. Only a real touch may kill.
const beside = (def, x) => steps(def, at(def, 0, 13, { x }), NONE, 1);
test('spikes spare a player whose body has not reached them', () => {
  const still = flat([], g => { g[12][10] = '^'; });
  const popped = flat([{ type: 'popSpike', x: 10, y: 12, w: 1, trigger: zone(0, 30), delay: 0 }]);
  for (const def of [still, popped]) {
    assert.equal(beside(def, 155).status, 'playing');
    assert.equal(beside(def, 171).status, 'playing');
    assert.equal(beside(def, 163).status, 'dead');
  }
});
test('a ceiling that lands on the very edge of the player pushes them aside', () => {
  const def = flat([{ type: 'fallCeiling', x: 10, y: 2, w: 2, h: 2, trigger: zone(0, 30), delay: 0, speed: 6 }],
    g => { for (const y of [2, 3]) for (const x of [10, 11]) g[y][x] = '#'; });
  const left = steps(def, at(def, 0, 13, { x: 152 }), NONE, 60);
  assert.deepEqual([left.status, left.player.x], ['playing', 150]);
  const right = steps(def, at(def, 0, 13, { x: 190 }), NONE, 60);
  assert.deepEqual([right.status, right.player.x], ['playing', 192]);
});
