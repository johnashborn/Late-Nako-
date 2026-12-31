import test from 'node:test';
import assert from 'node:assert/strict';
import { solve } from '../tools/solve.js';
import { flat } from './helpers.js';

const dig = (...gaps) => g => { for (const [x, w] of gaps) for (let y = 13; y < 17; y++) for (let i = x; i < x + w; i++) g[y][i] = '.'; };

// The layout a player reported on 2026-12-31: spikes on the first tile after the widest jump.
test('the clumsy player refuses a jump that needs perfect timing', () => {
  const def = flat([{ type: 'popSpike', x: 10, y: 12, w: 2, trigger: { x: 7, y: 0, w: 1, h: 17 }, delay: 10 }], dig([6, 4]));
  assert.ok(solve(def), 'perfect timing gets past');
  assert.equal(solve(def, { margin: 4, maxNodes: 60000 }), null);
});
test('the clumsy player accepts the same jump with a tile to land on', () => {
  const def = flat([{ type: 'popSpike', x: 11, y: 12, w: 2, trigger: { x: 7, y: 0, w: 1, h: 17 }, delay: 10 }], dig([6, 4]));
  assert.ok(solve(def, { margin: 4 }));
});
test('solves every new hazard', () => {
  const zone = x => ({ x, y: 0, w: 1, h: 17 });
  const cases = {
    bird: flat([{ type: 'bird', dir: 1, flights: [[60, 60], [40, 90]] }]),
    boulder: flat([{ type: 'boulder', x: 31, y: 12, dir: -1, speed: 2, trigger: zone(4), delay: 30, every: 160 }]),
    swing: flat([{ type: 'swing', x: 12, y: 3, len: 146, period: 120, arc: 1 }]),
    blink: flat([{ type: 'blink', x: 10, y: 13, w: 3, on: 90, off: 50, start: 0 }], dig([7, 10])),
    lift: flat([{ type: 'field', kind: 'lift', x: 8, y: 3, w: 9, h: 14 }], dig([8, 9])),
  };
  for (const [name, def] of Object.entries(cases)) for (const roll of [0, 1]) assert.ok(solve(def, { margin: 3, roll, weight: 3 }), name);
});
