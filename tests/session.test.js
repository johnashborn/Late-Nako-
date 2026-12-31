import test from 'node:test';
import assert from 'node:assert/strict';
import { newSession, reduce, summary, toCsv } from '../src/session.js';

const run = (stake, deaths, s = newSession()) => {
  s = reduce(s, { type: 'start', stake, seed: 9, now: 1000 });
  for (let i = 0; i < deaths; i++) s = reduce(s, { type: 'die', now: 1500 });
  return s;
};

test('finishing with 3, 2 and 1 lives records the right prize for each stake', () => {
  for (const [stake, prizes] of [[5, [20, 10, 5]], [10, [40, 20, 10]]])
    prizes.forEach((prize, deaths) => {
      const s = reduce(run(stake, deaths), { type: 'finish', now: 2000 });
      assert.equal(s.phase, 'result');
      assert.deepEqual(s.result, { livesLeft: 3 - deaths, prize, stake, name: '', ticks: 0 });
      assert.equal(s.ledger.length, 1);
      const { id, ...entry } = s.ledger[0];
      assert.deepEqual(entry, { at: 2000, stake, livesLeft: 3 - deaths, prize, difficulty: 'normal', voided: false, resumes: 0,
        name: '', ticks: 0, screen: 0, level: null, deaths: Array(deaths).fill(0) });
    });
});
test('third death ends the run with prize 0', () => {
  assert.equal(run(5, 2).phase, 'playing');
  const s = run(5, 3);
  assert.equal(s.phase, 'result');
  assert.deepEqual(s.result, { livesLeft: 0, prize: 0, stake: 5, name: '', ticks: 0 });
  assert.equal(s.ledger[0].prize, 0);
});
test('dying keeps the same seed', () => assert.equal(run(5, 1).active.seed, 9));
test('start during playing or result returns the same session', () => {
  for (const s of [run(5, 0), run(5, 3)])
    assert.equal(reduce(s, { type: 'start', stake: 10, seed: 1, now: 5 }), s);
});
test('start with an unknown stake returns the same session', () => {
  const s = newSession();
  assert.equal(reduce(s, { type: 'start', stake: 7, seed: 1, now: 5 }), s);
});
test('repeated finish adds one ledger entry', () => {
  const s = reduce(run(5, 0), { type: 'finish', now: 1 });
  assert.equal(reduce(s, { type: 'finish', now: 2 }), s);
});
test('result stays until clear', () => {
  const s = run(5, 3);
  assert.equal(reduce(s, { type: 'die', now: 1 }), s);
  const cleared = reduce(s, { type: 'clear' });
  assert.equal(cleared.phase, 'idle');
  assert.equal(cleared.result, null);
  assert.equal(cleared.ledger.length, 1);
  assert.equal(reduce(cleared, { type: 'clear' }), cleared);
});
test('changing difficulty mid-run leaves active.difficulty alone', () => {
  const s = reduce(run(5, 0), { type: 'setDifficulty', value: 'hard' });
  assert.equal(s.active.difficulty, 'normal');
  assert.equal(s.settings.difficulty, 'hard');
  assert.equal(reduce(s, { type: 'setDifficulty', value: 'silly' }), s);
});
test('void refunds, so the run counts in no totals', () => {
  const s = reduce(run(10, 1), { type: 'void', now: 3 });
  assert.equal(s.phase, 'idle');
  assert.equal(s.ledger[0].voided, true);
  assert.deepEqual(summary(s.ledger), { games: 0, moneyIn: 0, moneyOut: 0, net: 0, wins: 0, winRate: 0 });
});
test('refreshes are counted on the run and in its record', () => {
  let s = reduce(reduce(run(5, 0), { type: 'resume' }), { type: 'resume' });
  assert.equal(s.active.resumes, 2);
  assert.equal(s.active.lives, 3);
  s = reduce(s, { type: 'finish', now: 1 });
  assert.equal(s.ledger[0].resumes, 2);
  assert.equal(reduce(s, { type: 'resume' }), s);
});
test('ledger ids are unique', () => {
  let s = newSession();
  for (let i = 0; i < 5; i++) s = reduce(run(5, 3, s), { type: 'clear' });
  assert.equal(new Set(s.ledger.map(e => e.id)).size, 5);
});

const e = (at, stake, livesLeft, prize, voided = false) => ({ id: at, at, stake, livesLeft, prize, difficulty: 'normal', voided });
const LEDGER = [e(1, 5, 0, 0), e(2, 10, 3, 40), e(3, 5, 1, 5), e(4, 10, 0, 0), e(5, 10, 3, 40, true)];
test('summary totals a fixed ledger', () => {
  assert.deepEqual(summary(LEDGER), { games: 4, moneyIn: 30, moneyOut: 45, net: -15, wins: 2, winRate: 0.5 });
  assert.equal(summary(LEDGER, 3).games, 2);
});
test('csv has a header and a line per entry', () => {
  const lines = toCsv(LEDGER).trim().split(/\r?\n/);
  assert.equal(lines[0], 'id,date,name,stake,lives_left,prize,seconds,level,screen_reached,difficulty,voided,refreshes');
  assert.equal(lines.length, 6);
  assert.equal(lines[2], '2,1970-01-01T00:00:00.002Z,,10,3,40,,,,normal,no,0');
});
test('reaching a screen is remembered and never goes backwards', () => {
  let s = run(5, 0);
  assert.equal(s.active.screen, 0);
  s = reduce(s, { type: 'reach', screen: 3 });
  assert.equal(s.active.screen, 3);
  assert.equal(reduce(s, { type: 'reach', screen: 2 }), s);
  assert.equal(reduce(s, { type: 'reach', screen: 3 }), s);
  assert.equal(reduce(s, { type: 'die', now: 1 }).active.screen, 3);
  assert.equal(reduce(newSession(), { type: 'reach', screen: 1 }).active, null);
});

const named = (name, id = 1, s = newSession()) => {
  s = reduce(s, { type: 'start', stake: 5, seed: 9, now: 1000, name, level: 2 });
  s = reduce(s, { type: 'time', ticks: 100 });
  s = reduce(s, { type: 'die', now: 1, ticks: 130 });
  s = reduce(s, { type: 'reach', screen: 1, ticks: 150 });
  s = reduce(s, { type: 'die', now: 1, ticks: 170 });
  return reduce(reduce(s, { type: 'finish', now: 5000 * id, ticks: 600 }), { type: 'clear' });
};
test('a run records its name, time, level, screen and where lives were lost', () => {
  const { name, ticks, level, screen, deaths, livesLeft } = named(' maria ').ledger[0];
  assert.deepEqual({ name, ticks, level, screen, deaths, livesLeft }, { name: 'MARIA', ticks: 600, level: 2, screen: 1, deaths: [0, 1], livesLeft: 1 });
});
test('time only moves forward and only while playing', () => {
  const s = reduce(run(5, 0), { type: 'time', ticks: 60 });
  assert.equal(s.active.ticks, 60);
  assert.equal(reduce(s, { type: 'time', ticks: 60 }), s);
  assert.equal(reduce(s, { type: 'time', ticks: 10 }), s);
  assert.equal(reduce(newSession(), { type: 'time', ticks: 10 }).active, null);
});
test('renaming changes every run of that name in the day and nothing else', () => {
  let s = named('MRIA', 1);
  s = named('MRIA', 2, s);
  s = named('JUN', 2, s);
  s = named('MRIA', 9, s);
  const next = reduce(s, { type: 'rename', from: 'MRIA', to: 'maria', since: 0, until: 20000 });
  assert.deepEqual(next.ledger.map(e => e.name), ['MARIA', 'MARIA', 'JUN', 'MRIA']);
  assert.equal(next.ledger[2], s.ledger[2]);
  assert.equal(reduce(s, { type: 'rename', from: 'MRIA', to: ' . ', since: 0, until: 20000 }), s);
  assert.equal(reduce(s, { type: 'rename', from: 'NOBODY', to: 'X', since: 0, until: 20000 }), s);
});
test('hiding a name can be undone and keeps the money', () => {
  const s = named('RUDE'), range = { since: 0, until: 20000 };
  const hidden = reduce(s, { type: 'hide', name: 'RUDE', hidden: true, ...range });
  assert.equal(hidden.ledger[0].hidden, true);
  assert.deepEqual(summary(hidden.ledger), summary(s.ledger));
  assert.equal(reduce(hidden, { type: 'hide', name: 'RUDE', hidden: false, ...range }).ledger[0].hidden, false);
});
test('csv carries the name, seconds, level and screen', () => {
  assert.match(toCsv(named('NIÑO').ledger).split('\r\n')[1], /^1,1970-01-01T00:00:05.000Z,NIÑO,5,1,5,10,3,2,normal,no,0$/);
});
test('extreme can be chosen, and music can be turned off and on', () => {
  assert.equal(reduce(newSession(), { type: 'setDifficulty', value: 'extreme' }).settings.difficulty, 'extreme');
  const off = reduce(newSession(), { type: 'setMusic', value: false });
  assert.equal(off.settings.music, false);
  assert.equal(reduce(off, { type: 'setMusic', value: true }).settings.music, true);
  assert.equal(newSession().settings.music, true);
});
