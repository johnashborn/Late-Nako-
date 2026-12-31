import test from 'node:test';
import assert from 'node:assert/strict';
import { tileView, trapView, payoutRows, resultText, deathText, escapeHtml } from '../src/view.js';
import { UNIFORM } from '../src/theme.js';
import { createAudio, SOUNDS } from '../src/audio.js';
import { createSegment } from '../src/sim/segment.js';
import { LEVELS } from '../src/levels/index.js';
import { NONE, flat, at, steps } from './helpers.js';

const fakeDef = flat([{ type: 'fakeFloor', x: 10, y: 13, w: 2, delay: 10 }]);

test('a fake floor looks exactly like real floor until stood on', () => {
  const st = createSegment(fakeDef);
  for (const y of [13, 14]) assert.deepEqual(tileView(fakeDef, st.traps, 10, y), tileView(fakeDef, st.traps, 5, y));
});
test('a fake floor shakes once stood on, then disappears', () => {
  let st = steps(fakeDef, at(fakeDef, 10), NONE, 3);
  assert.equal(tileView(fakeDef, st.traps, 10, 13).shaking, true);
  st = steps(fakeDef, st, NONE, 20);
  assert.equal(tileView(fakeDef, st.traps, 10, 13).shown, false);
});
test('no hidden trap in any level gives itself away before it is set off', () => {
  for (const { slots, extreme } of LEVELS) for (const { variants } of [...slots, ...extreme]) for (const { def } of variants) {
    const st = createSegment(def);
    def.traps.forEach((d, i) => {
      if (d.type === 'popSpike' || d.type === 'fallCeiling' || d.type === 'fakeFloor') assert.equal(trapView(d, st.traps[i]), null);
    });
    for (let y = 0; y < 17; y++) for (let x = 0; x < 30; x++)
      if (def.rows[y][x] === '#') assert.deepEqual(tileView(def, st.traps, x, y), { shown: true, shaking: false });
  }
});
test('payout table comes from the prize rules', () => {
  assert.deepEqual(payoutRows(), [{ lives: 3, prizes: [20, 40] }, { lives: 2, prizes: [10, 20] }, { lives: 1, prizes: [5, 10] }]);
});
test('result text states the prize or game over', () => {
  assert.equal(resultText({ livesLeft: 3, prize: 40, stake: 10 }).title, 'YOU WIN ₱40');
  assert.equal(resultText({ livesLeft: 1, prize: 5, stake: 5 }).detail, 'Finished with 1 life left');
  assert.equal(resultText({ livesLeft: 2, prize: 10, stake: 5 }).detail, 'Finished with 2 lives left');
  assert.equal(resultText({ livesLeft: 0, prize: 0, stake: 5 }).title, 'GAME OVER');
});
test('uniform colours are all valid hex colours', () => {
  for (const [part, colour] of Object.entries(UNIFORM)) assert.match(colour, /^#[0-9a-f]{6}$/i, part);
});
test('sounds exist for every game event and stay silent before unlock', () => {
  const audio = createAudio();
  for (const name of ['jump', 'land', 'spike', 'crumble', 'slam', 'door', 'death', 'clear', 'win', 'gameover']) {
    assert.ok(SOUNDS[name], name);
    assert.doesNotThrow(() => audio.play(name));
  }
});
test('a death says what it cost', () => {
  assert.deepEqual([2, 1, 0].map(deathText), ['You died! 2 lives left', 'You died! 1 life left', 'You died! No lives left']);
});
test('a named result says who finished and how fast', () => {
  assert.equal(resultText({ livesLeft: 2, prize: 10, stake: 5, name: 'JUN', ticks: 72 * 60 }).detail, 'JUN finished with 2 lives left in 1:12');
  assert.equal(resultText({ livesLeft: 0, prize: 0, stake: 5, name: 'JUN', ticks: 60 }).detail, 'No lives left. The traps win this one.');
});
test('text from saved records is made safe for the page', () => {
  assert.equal(escapeHtml('<img src=x onerror="a">&\''), '&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;');
});
