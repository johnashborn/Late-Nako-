import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLayout, createRun, stepRun } from '../src/run.js';
import { LEVELS } from '../src/levels/index.js';
import { solve } from '../tools/solve.js';

const tierOf = (layout, s) =>
  LEVELS[layout.levelIndex].slots[s].variants.find(v => v.def === layout.segments[s]).tier;

test('same seed and difficulty give an identical layout', () => {
  assert.deepEqual(buildLayout(99, 'normal'), buildLayout(99, 'normal'));
});
test('200 seeds give at least 150 distinct layouts and every level', () => {
  const seen = new Set(), levels = new Set();
  for (let s = 0; s < 200; s++) {
    const l = buildLayout(s, 'normal');
    levels.add(l.levelIndex);
    seen.add(l.levelIndex + ':' + l.segments.map((d, i) => LEVELS[l.levelIndex].slots[i].variants.findIndex(v => v.def === d)));
  }
  assert.ok(seen.size >= 150, `${seen.size}`);
  assert.equal(levels.size, LEVELS.length);
});
test('normal never serves tier 3 and hard never serves tier 1', () => {
  for (let s = 0; s < 200; s++) for (let i = 0; i < 8; i++) {
    assert.notEqual(tierOf(buildLayout(s, 'normal'), i), 3);
    assert.notEqual(tierOf(buildLayout(s, 'hard'), i), 1);
  }
});
test('solving all 8 segments finishes the run, each starting at rest on the ledge', () => {
  const layout = buildLayout(5, 'normal');
  let run = createRun(5, 'normal');
  layout.segments.forEach((def, i) => {
    assert.equal(run.segmentIndex, i);
    assert.deepEqual([run.seg.player.vx, run.seg.player.vy, run.seg.player.grounded], [0, 0, true]);
    for (const input of solve(def)) run = stepRun(layout, run, input);
  });
  assert.equal(run.status, 'finished');
});
test('dying marks the run dead and it stays dead', () => {
  const layout = { levelIndex: 0, segments: [{ rows: Array(17).fill('.'.repeat(30)), traps: [] }] };
  let run = createRun(1, 'normal');
  for (let i = 0; i < 200; i++) run = stepRun(layout, run, { left: false, right: true, jump: false });
  assert.equal(run.status, 'dead');
});
test('a chosen place is always served, with traps still varying by seed', () => {
  LEVELS.forEach((level, place) => {
    const layouts = Array.from({ length: 40 }, (_, seed) => buildLayout(seed, 'normal', place));
    assert.ok(layouts.every(l => l.levelIndex === place));
    assert.ok(new Set(layouts.map(l => l.segments.map((d, i) => level.slots[i].variants.findIndex(v => v.def === d)).join())).size > 20);
  });
});
test('without a choice the seed picks the place as before', () => {
  for (let seed = 0; seed < 20; seed++) assert.deepEqual(buildLayout(seed, 'hard', null), buildLayout(seed, 'hard'));
});
test('extreme serves its own screens and nothing else does', () => {
  for (let seed = 0; seed < 60; seed++) {
    const { levelIndex, segments } = buildLayout(seed, 'extreme');
    segments.forEach((def, i) => assert.ok(LEVELS[levelIndex].extreme[i].variants.some(v => v.def === def)));
    for (const d of ['normal', 'hard']) buildLayout(seed, d).segments.forEach(def => assert.ok(!def.traps.some(t => t.type === 'bird')));
  }
});
test('birds change their flight between attempts, but not when the page is refreshed', () => {
  const flight = (seed, attempt) => { const run = createRun(seed, 'extreme', 0, 0, attempt); return run.seg.traps.find(t => 'flight' in t).flight; };
  let changed = 0;
  for (let seed = 0; seed < 40; seed++) { assert.equal(flight(seed, 1), flight(seed, 1)); if (flight(seed, 0) !== flight(seed, 1)) changed++; }
  assert.ok(changed > 20, `${changed} of 40`);
  assert.equal(new Set(Array.from({ length: 40 }, (_, seed) => flight(seed, 0))).size, 4);
});
