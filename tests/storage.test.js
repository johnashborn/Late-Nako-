import test from 'node:test';
import assert from 'node:assert/strict';
import { newSession, reduce } from '../src/session.js';
import { KEY, load, save, openStore } from '../src/storage.js';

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
    const m = memory({ [KEY]: bad }), reports = [];
    assert.deepEqual(load(m, { now: 50, onDamage: kept => reports.push(kept) }), newSession());
    assert.equal(m.getItem(`${KEY}.corrupt.50`), bad);
    assert.deepEqual(reports, [true]);
  });
test('save returns false when storage throws', () => {
  assert.equal(save({ setItem() { throw new Error('full'); } }, newSession()), false);
});
test('load survives storage that throws', () => {
  assert.deepEqual(load({ getItem() { throw new Error('blocked'); } }), newSession());
});
test('a second corruption keeps the first backup', () => {
  const m = memory({ [KEY]: 'one' });
  load(m, { now: 1 });
  m.setItem(KEY, 'two');
  load(m, { now: 2 });
  assert.deepEqual([m.getItem(`${KEY}.corrupt.1`), m.getItem(`${KEY}.corrupt.2`)], ['one', 'two']);
});
test('a backup that cannot be written is reported', () => {
  const reports = [];
  load({ getItem: () => 'bad', setItem() { throw new Error('full'); } }, { now: 1, onDamage: kept => reports.push(kept) });
  assert.deepEqual(reports, [false]);
});
test('healthy or missing data reports no damage', () => {
  load(memory(), { onDamage: () => assert.fail() });
});
test('unsaved damaged records are never overwritten until released', () => {
  const m = new Map([[KEY, 'old money records']]);
  let room = false;
  const storage = { getItem: k => m.get(k) ?? null, setItem(k, v) { if (k !== KEY && !room) throw new Error('full'); m.set(k, v); } };
  const store = openStore(storage, 1);
  assert.equal(store.damage, 'unsaved');
  assert.equal(store.damagedText, 'old money records');
  assert.equal(store.save(started), false);
  assert.equal(m.get(KEY), 'old money records');
  store.release();
  assert.equal(store.damage, null);
  assert.equal(store.save(started), true);
  assert.deepEqual(load(storage), started);
});
test('a store with a kept backup, or healthy data, saves at once', () => {
  const bad = openStore(memory({ [KEY]: 'bad' }), 1), good = openStore(memory(), 1);
  assert.deepEqual([bad.damage, good.damage], ['kept', null]);
  assert.deepEqual([bad.save(started), good.save(started)], [true, true]);
});
test('a run saved before screens were remembered still loads', () => {
  const old = structuredClone(started);
  delete old.active.screen;
  assert.deepEqual(load(memory({ [KEY]: JSON.stringify(old) })), old);
});
test('an impossible screen number counts as damaged data', () => {
  for (const screen of [-1, 8, 1.5, 'x']) {
    const bad = structuredClone(started);
    bad.active.screen = screen;
    assert.deepEqual(load(memory({ [KEY]: JSON.stringify(bad) })), newSession());
  }
});
test('records from before names existed still load', () => {
  const old = { ...newSession(), ledger: [{ id: 1, at: 1, stake: 5, livesLeft: 3, prize: 20, difficulty: 'normal', voided: false }] };
  assert.deepEqual(load(memory({ [KEY]: JSON.stringify(old) })), old);
});
test('a record whose new fields have the wrong type counts as damaged', () => {
  for (const extra of [{ name: 5 }, { ticks: 'x' }, { deaths: 3 }]) {
    const bad = { ...newSession(), ledger: [{ id: 1, at: 1, stake: 5, livesLeft: 3, prize: 20, difficulty: 'normal', voided: false, ...extra }] };
    assert.deepEqual(load(memory({ [KEY]: JSON.stringify(bad) })), newSession());
  }
});
test('a saved run in a place that does not exist counts as damaged', () => {
  for (const level of [0, 2, null]) assert.equal(load(memory({ [KEY]: JSON.stringify({ ...started, active: { ...started.active, level } }) })).phase, 'playing');
  for (const level of [3, -1, 0.5, 'x']) assert.equal(load(memory({ [KEY]: JSON.stringify({ ...started, active: { ...started.active, level } }) })).phase, 'idle');
});
test('settings added since the records were saved get their usual value, and choices are kept', () => {
  const saved = settings => { const text = JSON.stringify({ ...newSession(), settings }); return load({ getItem: () => text, setItem() {} }).settings; };
  assert.deepEqual(saved({ difficulty: 'hard', pin: '2468' }), { difficulty: 'hard', music: true, pin: '2468' });
  assert.equal(saved({ difficulty: 'hard', pin: '2468', music: false }).music, false);
});
