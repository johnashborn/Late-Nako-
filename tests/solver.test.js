import test from 'node:test';
import assert from 'node:assert/strict';
import { solve } from '../tools/solve.js';
import { createSegment, stepSegment } from '../src/sim/segment.js';
import { flat } from './helpers.js';

const replay = (def, inputs) => inputs.reduce((st, i) => stepSegment(def, st, i), createSegment(def)).status;

test('solves a flat segment', () => assert.equal(replay(flat(), solve(flat())), 'cleared'));
test('returns null for a full-height wall', () => {
  assert.equal(solve(flat([], g => g.forEach(r => { r[15] = '#'; }))), null);
});
test('replaying a solution through stepSegment ends cleared', () => {
  const def = flat([
    { type: 'popSpike', x: 8, y: 12, w: 1, trigger: { x: 6, y: 0, w: 1, h: 17 }, delay: 5 },
    { type: 'door', x: 24, y: 11, hops: [{ x: 4, y: 11 }], range: 4 },
  ], g => { for (let y = 13; y < 17; y++) for (let x = 14; x < 17; x++) g[y][x] = '.'; });
  assert.equal(replay(def, solve(def)), 'cleared');
});
