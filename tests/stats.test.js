import test from 'node:test';
import assert from 'node:assert/strict';
import { runsBetween, dayStats, formatHour } from '../src/stats.js';

const at = h => new Date(2026, 11, 31, h, 30).getTime();
let id = 0;
const e = (h, livesLeft, prize, deaths, extra) =>
  ({ id: ++id, at: at(h), stake: 10, livesLeft, prize, difficulty: 'normal', voided: false, level: 1, deaths, ...extra });
const RUNS = [e(9, 0, 0, [2, 2, 4]), e(9, 2, 20, [2]), e(11, 0, 0, [0, 0, 0], { level: 0 }), e(12, 3, 40, []), e(12, 0, 0, [2, 2, 2], { voided: true })];

test('runsBetween keeps the start and leaves out the end', () => {
  assert.equal(runsBetween(RUNS, at(9), at(12)).length, 3);
});
test('money, games and results leave out voided runs', () => {
  const s = dayStats(RUNS);
  assert.deepEqual([s.games, s.moneyIn, s.moneyOut, s.net, s.wins], [4, 40, 60, -20, 2]);
  assert.deepEqual(s.outcomes, [{ lives: 3, count: 1 }, { lives: 2, count: 1 }, { lives: 1, count: 0 }, { lives: 0, count: 2 }]);
});
test('hours run from the first game to the last, with quiet hours kept', () => {
  assert.deepEqual(dayStats(RUNS).hours, [{ hour: 9, count: 2 }, { hour: 10, count: 0 }, { hour: 11, count: 1 }, { hour: 12, count: 1 }]);
});
test('deadliest screens are per level, worst first, at most five', () => {
  assert.deepEqual(dayStats(RUNS).killers, [
    { level: 0, screen: 0, deaths: 3 }, { level: 1, screen: 2, deaths: 3 }, { level: 1, screen: 4, deaths: 1 },
  ]);
  const many = [0, 1, 2, 3, 4, 5, 6].map(s => e(9, 0, 0, [s]));
  assert.equal(dayStats(many).killers.length, 5);
});
test('a day without games, or with only old records, has empty charts', () => {
  assert.deepEqual([dayStats([]).hours, dayStats([]).killers, dayStats([]).games], [[], [], 0]);
  const old = { id: 1, at: at(9), stake: 5, livesLeft: 0, prize: 0, difficulty: 'normal', voided: false };
  assert.deepEqual([dayStats([old]).games, dayStats([old]).killers], [1, []]);
});
test('hours read as clock times', () => {
  assert.deepEqual([0, 9, 12, 23].map(formatHour), ['12 AM', '9 AM', '12 PM', '11 PM']);
});
