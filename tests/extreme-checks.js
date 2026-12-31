import test from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS } from '../src/config.js';
import { LEVELS } from '../src/levels/index.js';
import { createSegment, stepSegment } from '../src/sim/segment.js';
import { isProof } from '../tools/solve.js';
import { MARGIN, cases, loadRoutes, unpack } from '../tools/prove.js';
import { checkScreens } from './level-checks.js';
import { RIGHT } from './helpers.js';

const routes = loadRoutes();
function replay(def, inputs, roll) {
  let st = createSegment(def, roll);
  for (const i of inputs) if (st.status === 'playing') st = stepSegment(def, st, i);
  return st.status;
}

export function checkExtreme(n) {
  const name = `Extreme ${n + 1}`, slots = LEVELS[n].extreme;
  const route = (s, v, roll) => unpack(routes[`${n + 1}.${s + 1}.${v + 1}.${roll + 1}`] ?? '');
  test(`${name} has ${SCREENS} screens with two versions each`, () => {
    assert.equal(slots.length, SCREENS);
    for (const slot of slots) assert.deepEqual(slot.variants.map(v => v.tier), [4, 4]);
  });
  checkScreens(name, slots);
  slots.forEach((slot, s) => {
    for (const { v, roll } of cases().filter(c => c.n === n && c.s === s)) {
      const { def } = slot.variants[v];
      // The saved routes come from tools/prove.js. Run it again after changing a screen.
      test(`${name} slot ${s + 1} version ${v + 1} flight ${roll + 1} can be beaten with ${MARGIN} px to spare`, () => {
        assert.ok(isProof(def, route(s, v, roll), { margin: MARGIN, roll }), 'run: node tools/prove.js');
      });
      test(`${name} slot ${s + 1} version ${v + 1} flight ${roll + 1} is not cleared by holding right`, () => {
        assert.notEqual(replay(def, Array(1500).fill(RIGHT), roll), 'cleared');
      });
    }
    test(`${name} slot ${s + 1} cannot be won by memorising one route`, () => {
      const [a, b] = slot.variants.map(v => v.def);
      assert.notEqual(replay(b, route(s, 0, 0), 0), 'cleared');
      assert.notEqual(replay(a, route(s, 1, 0), 0), 'cleared');
    });
    test(`${name} slot ${s + 1} gives time to react to everything that attacks`, () => {
      for (const t of slot.variants[0].def.traps) {
        if (t.type === 'boulder') assert.ok(t.delay >= 20 && t.speed <= 2.4, JSON.stringify(t));
        if (t.type === 'bird') for (const flight of t.flights) assert.ok(flight[0] >= 60 && Math.min(...flight) >= 40);
        if (t.type === 'blink') assert.ok(t.on >= 90 && t.off <= 70, JSON.stringify(t));
      }
    });
  });
}
