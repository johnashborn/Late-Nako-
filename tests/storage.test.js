import test from 'node:test';
import assert from 'node:assert/strict';
import { newSession, reduce } from '../src/session.js';
import { KEY, load, save } from '../src/storage.js';

const memory = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); } };
};
const started = reduce(newSession(), { type: 'start', stake: 10, seed: 77, now: 1 });

test('uses one key', () => assert.equal(KEY, 'trap-platformer.v1'));
test('save then load mid-run keeps seed, stake and lives', () => {
  const m = memory(), s = reduce(started, { type: 'die', now: 2 });
  assert.equal(save(m, s), true);
  assert.deepEqual(load(m), s);
  assert.deepEqual([load(m).active.seed, load(m).active.stake, load(m).active.lives], [77, 10, 2]);
});
test('save then load on result keeps result and one entry', () => {
  const m = memory();
  save(m, reduce(started, { type: 'finish', now: 2 }));
  assert.equal(load(m).phase, 'result');
  assert.equal(load(m).result.prize, 40);
  assert.equal(load(m).ledger.length, 1);
});
test('load of missing data gives an idle session', () => assert.deepEqual(load(memory()), newSession()));
for (const bad of ['{nope', 'null', '[]', '{"phase":"playing","active":null,"result":null,"ledger":[],"settings":{"difficulty":"normal","pin":null}}'])
  test(`load of corrupt text ${bad.slice(0, 20)} gives an idle session and a backup`, () => {
    const m = memory({ [KEY]: bad });
    assert.deepEqual(load(m), newSession());
    assert.equal(m.getItem(`${KEY}.corrupt`), bad);
  });
test('save returns false when storage throws', () => {
  assert.equal(save({ setItem() { throw new Error('full'); } }, newSession()), false);
});
test('load survives storage that throws', () => {
  assert.deepEqual(load({ getItem() { throw new Error('blocked'); } }), newSession());
});
