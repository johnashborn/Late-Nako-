import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardHtml, posterRows, dateLabel, paginate } from '../src/dashboard-view.js';
import { leaderboard, dayRange } from '../src/leaderboard.js';
import { newSession, reduce } from '../src/session.js';

const DAY = '2026-12-31', now = new Date(2026, 11, 31, 14).getTime();
let id = 0;
const e = (name, livesLeft, prize, extra) => ({
  id: ++id, at: now, stake: 5, livesLeft, prize, difficulty: 'normal', voided: false, resumes: 0,
  name, ticks: 4320, screen: livesLeft ? 7 : 4, level: 1, deaths: Array(3 - livesLeft).fill(4), ...extra,
});
const withRuns = (...ledger) => ({ ...newSession(), ledger });
const page = (session, extra) => dashboardHtml({ session, day: DAY, now, view: 'overview', page: 0, editing: null, rescue: false, ...extra });
const body = html => html.match(/<tbody>[\s\S]*<\/tbody>/)[0];
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the day and all-time money are both shown', () => {
  const yesterday = e('OLD', 0, 0, { at: now - 86400000, stake: 10 });
  const t = text(page(withRuns(yesterday, e('ANA', 0, 0), e('BEN', 2, 10))));
  assert.match(t, /This day All days/);
  assert.match(t, /Money in ₱10 ₱20/);
  assert.match(t, /Money paid out ₱10 ₱10/);
  assert.match(t, /Profit ₱0 ₱10/);
  assert.match(t, /Games played 2 3/);
  assert.match(t, /Win rate 50% 33%/);
});
test('the headline says how much was kept or lost, and the bars share one scale', () => {
  const won = page(withRuns(e('ANA', 0, 0, { stake: 10 }), e('BEN', 1, 5, { stake: 10 }))), lost = page(withRuns(e('ANA', 3, 20)));
  assert.match(text(won), /₱15 kept/);
  assert.match(text(lost), /₱15 short/);
  const widths = html => [...html.matchAll(/class="money-(in|out)" style="width:([\d.]+)%"/g)].map(m => [m[1], +m[2]]);
  assert.deepEqual(widths(won), [['in', 100], ['out', 25]]);
  assert.deepEqual(widths(lost), [['in', 25], ['out', 100]]);
});
test('a losing day warns with the amount and a winning day does not', () => {
  assert.match(text(page(withRuns(e('ANA', 3, 20)))), /Prizes cost ₱15 more than you collected/);
  assert.doesNotMatch(text(page(withRuns(e('ANA', 0, 0)))), /Prizes cost/);
});
test('a day without games says so on every page about that day', () => {
  for (const view of ['overview', 'leaderboard', 'games']) assert.match(text(page(newSession(), { view })), /No finished games on December 31, 2026/);
});
test('settings hold the difficulty and the export', () => {
  const html = page(newSession(), { view: 'settings' });
  assert.match(html, /value="normal" checked/);
  assert.match(text(html), /Export CSV/);
});
test('the menu marks the page that is open', () => {
  for (const view of ['overview', 'leaderboard', 'games', 'settings'])
    assert.deepEqual([...page(newSession(), { view }).matchAll(/data-view="(\w+)" aria-current="page"/g)].map(m => m[1]), [view]);
});
test('pages split a list without losing or repeating anyone', () => {
  const all = Array.from({ length: 23 }, (_, i) => i);
  assert.deepEqual([0, 1, 2].flatMap(p => paginate(all, p).rows), all);
  assert.deepEqual(paginate(all, 2), { rows: [20, 21, 22], page: 2, pages: 3, from: 21, to: 23, total: 23 });
  assert.equal(paginate(all, 9).page, 2, 'a page past the end shows the last one');
  assert.equal(paginate(all.slice(0, 20), 0).pages, 2);
  assert.deepEqual(paginate([], 0), { rows: [], page: 0, pages: 1, from: 0, to: 0, total: 0 });
});
test('a long leaderboard is shown ten at a time with the true ranks', () => {
  const session = withRuns(...Array.from({ length: 23 }, (_, i) => e(`P${i + 1}`, 1, 5, { ticks: 4000 + i * 60 })));
  const first = page(session, { view: 'leaderboard' }), last = page(session, { view: 'leaderboard', page: 2 });
  assert.equal(body(first).match(/<tr>/g).length, 10);
  assert.match(text(first), /1 to 10 of 23 players/);
  assert.match(first, /id="page-back"[^>]*disabled/);
  assert.doesNotMatch(first, /id="page-next"[^>]*disabled/);
  assert.match(text(body(last)), /^ 21 P21 .*22 P22 .*23 P23 /);
  assert.match(last, /id="page-next"[^>]*disabled/);
});
test('the list of games has pages too, newest first', () => {
  const session = withRuns(...Array.from({ length: 12 }, (_, i) => e(`P${i + 1}`, 0, 0)));
  assert.match(text(body(page(session, { view: 'games' }))), /P12 .*P3 /);
  assert.match(text(body(page(session, { view: 'games', page: 1 }))), /P2 .*P1 /);
});
test('a short list has no page buttons', () => assert.doesNotMatch(page(withRuns(e('ANA', 1, 5)), { view: 'leaderboard' }), /page-next/));
test('both lists name the place that was played', () => {
  for (const view of ['leaderboard', 'games']) assert.match(text(body(page(withRuns(e('ANA', 1, 5)), { view }))), /Chocolate Hills/);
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
  const session = withRuns(e('RUDE', 3, 20, { hidden: true }), e('ANA', 0, 0, { resumes: 4 }), e('VOIDED', 0, 0, { voided: true }), e('', 1, 5));
  const board = page(session, { view: 'leaderboard' }), runs = page(session, { view: 'games' });
  assert.match(text(runs), /RUDE/);
  assert.match(text(runs), /Voided/);
  assert.match(text(runs), /No name/);
  assert.match(text(runs), /Screen 5 of 8/);
  assert.match(text(board), /Hidden: RUDE/);
  assert.doesNotMatch(body(board), /RUDE/);
});
test('names from damaged or edited storage cannot add markup', () => {
  const session = withRuns(e('<img src=x>', 3, 20), e('<img src=y>', 3, 20, { hidden: true }));
  for (const view of ['overview', 'leaderboard', 'games']) for (const editing of [null, '<img src=x>']) assert.doesNotMatch(page(session, { view, editing }), /<img/);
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
test('settings offer extreme and the music switch', () => {
  const s = reduce(reduce(newSession(), { type: 'setDifficulty', value: 'extreme' }), { type: 'setMusic', value: false });
  const html = page(s, { view: 'settings' });
  assert.match(html, /value="extreme" checked/);
  assert.match(html, /id="music"(?! checked)/);
  assert.match(page(newSession(), { view: 'settings' }), /id="music" checked/);
});
test('the list of games says which ones were extreme', () => {
  const games = [e('ANA', 1, 5), { ...e('JUN', 0, 0), difficulty: 'extreme' }];
  assert.equal([...page(withRuns(...games), { view: 'games' }).matchAll(/Extreme/g)].length, 1);
});
