import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardHtml, posterRows, dateLabel } from '../src/dashboard.js';
import { leaderboard, dayRange } from '../src/leaderboard.js';
import { newSession, reduce } from '../src/session.js';

const DAY = '2026-12-31', now = new Date(2026, 11, 31, 14).getTime();
let id = 0;
const e = (name, livesLeft, prize, extra) => ({
  id: ++id, at: now, stake: 5, livesLeft, prize, difficulty: 'normal', voided: false, resumes: 0,
  name, ticks: 4320, screen: livesLeft ? 7 : 4, level: 1, deaths: Array(3 - livesLeft).fill(4), ...extra,
});
const withRuns = (...ledger) => ({ ...newSession(), ledger });
const page = (session, extra) => dashboardHtml({ session, day: DAY, now, editing: null, rescue: false, ...extra });
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the day and all-time money are both shown', () => {
  const yesterday = e('OLD', 0, 0, { at: now - 86400000, stake: 10 });
  const t = text(page(withRuns(yesterday, e('ANA', 0, 0), e('BEN', 2, 10))));
  assert.match(t, /Money in ₱10 All time ₱20/);
  assert.match(t, /Money paid out ₱10 All time ₱10/);
  assert.match(t, /Profit ₱0 All time ₱10/);
  assert.match(t, /Games played 2 All time 3/);
  assert.match(t, /Win rate 50% All time 33%/);
});
test('a losing day warns with the amount and a winning day does not', () => {
  assert.match(text(page(withRuns(e('ANA', 3, 20)))), /Prizes cost ₱15 more than you collected/);
  assert.doesNotMatch(text(page(withRuns(e('ANA', 0, 0)))), /Prizes cost/);
});
test('a day without games says so and still offers settings', () => {
  const t = text(page(newSession()));
  assert.match(t, /No games on December 31, 2026/);
  assert.match(t, /Difficulty/);
  assert.match(t, /Export CSV/);
});
test('charts name the level and screen where players die', () => {
  assert.match(text(page(withRuns(e('ANA', 0, 0)))), /Chocolate Hills, screen 5/);
});
test('the current run can be voided only while one is active', () => {
  const playing = reduce(newSession(), { type: 'start', stake: 10, seed: 1, now, name: 'jun', level: 0 });
  assert.match(page(playing), /id="void"/);
  assert.match(text(page(playing)), /Playing now JUN/);
  assert.doesNotMatch(page(newSession()), /id="void"/);
});
test('runs list names, results and refreshes, and leave hidden names off the leaderboard', () => {
  const html = page(withRuns(e('RUDE', 3, 20, { hidden: true }), e('ANA', 0, 0, { resumes: 4 }), e('VOIDED', 0, 0, { voided: true }), e('', 1, 5)));
  const [, board] = html.match(/<section class="board">([\s\S]*?)<\/section>/), [, runs] = html.match(/<section class="runs">([\s\S]*?)<\/section>/);
  assert.match(text(runs), /RUDE/);
  assert.match(text(runs), /Voided/);
  assert.match(text(runs), /No name/);
  assert.match(text(runs), /Screen 5 of 8/);
  assert.match(text(board), /Hidden: RUDE/);
  assert.doesNotMatch(board.match(/<tbody>[\s\S]*<\/tbody>/)[0], /RUDE/);
});
test('names from damaged or edited storage cannot add markup', () => {
  assert.doesNotMatch(page(withRuns(e('<img src=x>', 3, 20)), { editing: '<img src=x>' }), /<img/);
});
test('damaged records offer the rescue download', () => {
  assert.match(page(newSession(), { rescue: true }), /id="rescue"/);
  assert.doesNotMatch(page(newSession()), /id="rescue"/);
});
test('the picture has the top 10 and no money', () => {
  const runs = Array.from({ length: 12 }, (_, i) => e(`P${i}`, i < 2 ? 2 : 0, 0, { ticks: 4320 + i * 60 }));
  const rows = posterRows(leaderboard(runs, ...dayRange(DAY)));
  assert.equal(rows.length, 10);
  assert.deepEqual(rows[0], { rank: 1, name: 'P0', lives: 2, result: '1:12' });
  assert.deepEqual(rows[2], { rank: 3, name: 'P2', lives: 0, result: 'Screen 5 of 8' });
  assert.doesNotMatch(JSON.stringify(rows), /₱/);
});
test('dates read in full', () => assert.equal(dateLabel(DAY), 'December 31, 2026'));
