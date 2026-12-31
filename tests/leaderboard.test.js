import test from 'node:test';
import assert from 'node:assert/strict';
import { leaderboard, hiddenNames, dayRange, dayKey, formatTime } from '../src/leaderboard.js';

const noon = new Date(2026, 11, 31, 12).getTime(), [since, until] = dayRange('2026-12-31');
let id = 0;
const e = (name, livesLeft, seconds, screen = 7, extra = {}) =>
  ({ id: ++id, at: noon, stake: 5, livesLeft, prize: 0, difficulty: 'normal', voided: false, name, ticks: seconds * 60, screen, ...extra });
const names = (...entries) => leaderboard(entries, since, until).map(r => r.name);

test('a day runs from local midnight to the next', () => {
  assert.equal(since, new Date(2026, 11, 31).getTime());
  assert.equal(until, new Date(2027, 0, 1).getTime());
  assert.equal(dayKey(noon), '2026-12-31');
  assert.equal(dayKey(new Date(2027, 0, 1, 0, 5).getTime()), '2027-01-01');
});
test('time reads as minutes and seconds', () => {
  assert.deepEqual([0, 59, 60, 72 * 60 + 59, 3600 * 11].map(formatTime), ['0:00', '0:00', '0:01', '1:12', '11:00']);
});
test('finishers rank by lives left, then by time', () => {
  assert.deepEqual(names(e('SLOW3', 3, 200), e('FAST1', 1, 30), e('FAST3', 3, 90), e('MID2', 2, 60)), ['FAST3', 'SLOW3', 'MID2', 'FAST1']);
});
test('players who did not finish rank below, by screen reached, then time', () => {
  assert.deepEqual(names(e('EARLY', 0, 10, 2), e('LAST', 1, 900), e('FARSLOW', 0, 99, 6), e('FARFAST', 0, 50, 6)), ['LAST', 'FARFAST', 'FARSLOW', 'EARLY']);
});
test('an exact tie goes to whoever did it first', () => {
  assert.deepEqual(names(e('SECOND', 3, 60, 7, { at: noon + 1 }), e('FIRST', 3, 60)), ['FIRST', 'SECOND']);
});
test('each name appears once with its best run, ranked from 1', () => {
  const rows = leaderboard([e('ANA', 0, 20, 3), e('ANA', 2, 80), e('BEN', 1, 40), e('ANA', 2, 95)], since, until);
  assert.deepEqual(rows.map(r => [r.rank, r.name, r.livesLeft, r.ticks]), [[1, 'ANA', 2, 4800], [2, 'BEN', 1, 2400]]);
});
test('voided, unnamed, hidden, old and other-day runs are not ranked', () => {
  const old = { id: 900, at: noon, stake: 5, livesLeft: 3, prize: 20, difficulty: 'normal', voided: false };
  assert.deepEqual(names(old, e('', 3, 10), e('VOID', 0, 10, 7, { voided: true }), e('RUDE', 3, 10, 7, { hidden: true }),
    e('YESTERDAY', 3, 10, 7, { at: since - 1 }), e('TOMORROW', 3, 10, 7, { at: until }), e('OK', 1, 10)), ['OK']);
});
test('hidden names of the day are listed once so they can be shown again', () => {
  assert.deepEqual(hiddenNames([e('RUDE', 3, 1, 7, { hidden: true }), e('RUDE', 0, 1, 1, { hidden: true }), e('OK', 1, 1)], since, until), ['RUDE']);
});

test('a hidden name stays hidden when someone plays under it again that day', () => {
  const run = (id, at, extra) => ({ id, at, name: 'RUDE', livesLeft: 3, ticks: 100, screen: 7, voided: false, ...extra });
  const noon = run(1, 1000, { hidden: true }), evening = run(2, 2000), nextDay = run(3, 9000);
  assert.deepEqual(leaderboard([noon, evening], 0, 5000), []);
  assert.deepEqual(hiddenNames([noon, evening], 0, 5000), ['RUDE']);
  assert.equal(leaderboard([noon, evening, nextDay], 5000, 10000).length, 1, 'other days are not affected');
});
