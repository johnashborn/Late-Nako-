import test from 'node:test';
import assert from 'node:assert/strict';
import { OUTRO_SECONDS, OUTRO_SOUNDS, OUTRO_LINES, ENTERS, startOutro, stepOutro, outroCaption, spokenAt } from '../src/outro.js';
import { SOUNDS } from '../src/audio.js';
import { createUi } from '../src/ui.js';
import { newSession } from '../src/session.js';

const play = (scene, seconds, jump) => { const all = []; for (let i = 0; i < seconds * 60 && !scene.done; i++) { scene = stepOutro(scene, 1 / 60, jump); all.push(...scene.sounds); } return { ...scene, all }; };

test('the classroom scene lasts between 5 and 10 seconds and then ends by itself', () => {
  assert.ok(OUTRO_SECONDS >= 5 && OUTRO_SECONDS <= 10);
  assert.equal(play(startOutro(1), OUTRO_SECONDS - 0.1, false).done, false);
  assert.equal(play(startOutro(1), OUTRO_SECONDS + 0.1, false).done, true);
});
test('it remembers the place the player came from', () => {
  assert.equal(play(startOutro(2), 3, false).level, 2);
});
test('jump skips it, but not the jump that reached the door', () => {
  const held = play(startOutro(0), 2, true);
  assert.equal(held.done, false);
  assert.equal(stepOutro(stepOutro(held, 1 / 60, false), 1 / 60, true).done, true);
});
test('every sound is played once, and exists', () => {
  assert.deepEqual(play(startOutro(0), 20, false).all, OUTRO_SOUNDS.map(([, name]) => name));
  for (const [at, name] of OUTRO_SOUNDS) { assert.ok(SOUNDS[name], name); assert.ok(at < OUTRO_SECONDS); }
});
test('the student arrives, then the student and the teacher take turns and can be read', () => {
  assert.deepEqual(OUTRO_LINES.map(l => l.who), ['student', 'teacher', 'student', 'teacher']);
  OUTRO_LINES.forEach(({ at, until }, i) => {
    assert.ok(at > (OUTRO_LINES[i - 1]?.until ?? ENTERS) - 1e-9 && until - at >= 1.1 && until < OUTRO_SECONDS);
    assert.equal(spokenAt((at + until) / 2).open, 1);
  });
  assert.equal(spokenAt(OUTRO_SECONDS), null);
});
test('the prize is shown only when the scene is over', () => {
  const root = {}, ui = createUi(root), result = { livesLeft: 2, prize: 10, stake: 5, name: 'JUN', ticks: 600 };
  const show = outro => { ui.update({ outro, session: { ...newSession(), phase: 'result', result } }); return root.innerHTML; };
  for (let t = 0; t < OUTRO_SECONDS; t += 0.1) { const html = show({ ...startOutro(0), t }); assert.ok(html.includes(outroCaption(t)) && html.includes('skip') && !html.includes('YOU WIN')); }
  assert.ok(show({ ...startOutro(0), t: OUTRO_SECONDS, done: true }).includes('YOU WIN ₱10'));
  assert.ok(show(null).includes('YOU WIN ₱10')); // After a refresh.
});
