import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels/index.js';
import { Worker } from 'node:worker_threads';
import { createSegment, stepSegment } from '../src/sim/segment.js';
import { RIGHT } from './helpers.js';

function replay(def, inputs) {
  let st = createSegment(def);
  for (const i of inputs) if (st.status === 'playing') st = stepSegment(def, st, i);
  return st.status;
}
const SERVED = { normal: [1, 2], hard: [2, 3] };
// What the player can see on entry: movers and the door's starting place.
const visible = def => def.traps.filter(t => t.type === 'mover' || t.type === 'door')
  .map(({ type, x, y, w }) => ({ type, x, y, w }));

// Solves every variant of a level on a few threads. Returns solutions[slot][variant].
async function solveLevel(n) {
  const jobs = LEVELS[n].slots.flatMap((slot, s) => slot.variants.map((_, v) => ({ n, s, v })));
  const solutions = LEVELS[n].slots.map(() => []);
  await Promise.all(Array.from({ length: 3 }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./solve-worker.js', import.meta.url));
    const next = () => (jobs.length ? worker.postMessage(jobs.pop()) : worker.terminate().then(resolve));
    worker.on('error', reject);
    worker.on('message', ({ s, v, inputs }) => { solutions[s][v] = inputs; next(); });
    next();
  })));
  return solutions;
}

export async function checkLevel(n) {
  const level = LEVELS[n], name = `L${n + 1}`;
  const solutions = await solveLevel(n);
  test(`${name} has 8 slots of tiers 1,2,2,3`, () => {
    assert.equal(level.slots.length, 8);
    for (const s of level.slots) assert.deepEqual(s.variants.map(v => v.tier), [1, 2, 2, 3]);
  });
  level.slots.forEach((slot, s) => {
    slot.variants.forEach(({ def }, v) => {
      test(`${name} slot ${s + 1} variant ${v + 1} is beatable`, () => {
        const inputs = solutions[s][v];
        assert.ok(inputs, 'no solution');
        assert.equal(replay(def, inputs), 'cleared');
      });
      test(`${name} slot ${s + 1} variant ${v + 1} is not cleared by holding right`, () => {
        assert.notEqual(replay(def, Array(1200).fill(RIGHT)), 'cleared');
      });
    });
    test(`${name} slot ${s + 1} looks the same in every variant`, () => {
      const [first, ...rest] = slot.variants.map(v => v.def);
      for (const def of rest) {
        assert.deepEqual(def.rows, first.rows);
        assert.deepEqual(visible(def), visible(first));
      }
    });
    test(`${name} slot ${s + 1} keeps both ledges safe`, () => {
      for (const { def } of slot.variants) {
        for (let y = 13; y < 17; y++) assert.match(def.rows[y], /^###.*###$/);
        for (let y = 0; y < 13; y++) assert.doesNotMatch(def.rows[y], /^.{0,2}\^|\^.{0,2}$/);
        for (const t of def.traps) if (t.type !== 'door') {
          const far = t.x + (t.dx ?? 0);
          assert.ok(Math.min(t.x, far) >= 3 && Math.max(t.x, far) + t.w <= 27, JSON.stringify(t));
        }
      }
    });
    test(`${name} slot ${s + 1} traps that imitate terrain sit on real terrain`, () => {
      for (const { def } of slot.variants) for (const t of def.traps) {
        if (t.type !== 'fakeFloor' && t.type !== 'fallCeiling') continue;
        for (let x = t.x; x < t.x + t.w; x++) for (let y = t.y; y < t.y + (t.h ?? 1); y++)
          assert.equal(def.rows[y][x], '#', JSON.stringify(t));
      }
    });
    for (const [difficulty, tiers] of Object.entries(SERVED))
      test(`${name} slot ${s + 1} solver routes each fail another variant on ${difficulty}`, () => {
        const served = slot.variants.map((v, i) => ({ ...v, i })).filter(v => tiers.includes(v.tier));
        for (const a of served)
          assert.ok(served.some(b => replay(b.def, solutions[s][a.i]) !== 'cleared'), `route for variant ${a.i + 1} clears all`);
      });
  });
  test(`${name} takes the solver 35 to 75 seconds`, () => {
    const secs = pick => solutions.reduce((sum, s) => sum + pick(...s.map(i => i.length)), 0) / 60;
    assert.ok(secs(Math.min) >= 35, `min ${secs(Math.min)}`);
    assert.ok(secs(Math.max) <= 75, `max ${secs(Math.max)}`);
  });
}
