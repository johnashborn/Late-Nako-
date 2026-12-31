import test from 'node:test';
import assert from 'node:assert/strict';
import { INTRO_SECONDS, INTRO_SOUNDS, ZOOM_FROM, CAMERA_END, STAND, startIntro, stepIntro, introCaption, introLines, bubbleAt, cameraAt, zoomAt, GATE_AT } from '../src/intro.js';
import { SOUNDS } from '../src/audio.js';
import { PLACES } from '../src/place.js';
import { LEVELS } from '../src/levels/index.js';
import { createSegment } from '../src/sim/segment.js';
import { PLAYER_W, PLAYER_H } from '../src/sim/physics.js';

const play = (intro, seconds, jump) => { const sounds = [], lines = []; for (let i = 0; i < seconds * 60 && !intro.done; i++) { intro = stepIntro(intro, 1 / 60, jump); sounds.push(...intro.sounds); lines.push(...intro.lines); } return { ...intro, all: sounds, said: lines }; };

test('the opening scene lasts between 5 and 10 seconds and then ends by itself', () => {
  assert.ok(INTRO_SECONDS >= 5 && INTRO_SECONDS <= 10);
  assert.equal(play(startIntro(), INTRO_SECONDS - 0.1, false).done, false);
  assert.equal(play(startIntro(), INTRO_SECONDS + 0.1, false).done, true);
});
test('jump skips it, but not the press that chose the place', () => {
  const held = play(startIntro(), 2, true);
  assert.equal(held.done, false);
  assert.equal(stepIntro(stepIntro(held, 1 / 60, false), 1 / 60, true).done, true);
});
test('every sound is played once, and exists', () => {
  assert.deepEqual(play(startIntro(), 20, false).all, INTRO_SOUNDS.map(([, name]) => name));
  for (const [at, name] of INTRO_SOUNDS) { assert.ok(SOUNDS[name], name); assert.ok(at < INTRO_SECONDS); }
});
test('a long freeze does not jump over the scene', () => {
  assert.ok(stepIntro(startIntro(), 30, false).t <= 0.1);
});
test('the captions name the chosen place', () => {
  for (const level of [0, 1, 2]) {
    for (let t = 0; t < INTRO_SECONDS; t += 0.1) assert.ok(introCaption(t, level).length > 3);
    for (const t of [4, ZOOM_FROM - 0.1]) assert.ok(introCaption(t, level).includes(PLACES[level]));
  }
});
test('the student says each line once, names the chosen place, and has time to finish', () => {
  for (const level of [0, 1, 2]) {
    const lines = introLines(level);
    assert.deepEqual(play(startIntro(), 20, false).said, lines.map((_, i) => i));
    assert.ok(lines.some(l => l.text.includes(PLACES[level]) && l.say.includes(PLACES[level])));
    // Lines were timed at up to 2.1 seconds each.
    lines.forEach((l, i) => assert.ok(l.at + 2.1 <= (lines[i + 1]?.at ?? INTRO_SECONDS + 0.01), l.text));
  }
});
test('each speech bubble stays long enough to read and is gone before the pull-back', () => {
  for (const level of [0, 1, 2]) {
    for (const { at, text } of introLines(level)) for (const dt of [0.2, 0.7, 1.1]) assert.deepEqual(bubbleAt(at + dt, level), { text, open: 1 });
    assert.ok(bubbleAt(ZOOM_FROM - 1 / 60, level) === null || bubbleAt(ZOOM_FROM - 1 / 60, level).open < 0.2);
    assert.equal(bubbleAt(ZOOM_FROM, level), null);
  }
});
test('the entrance is out of the picture when the camera stops', () => {
  assert.ok(CAMERA_END - GATE_AT >= 200); // The mouth of the cave reaches 198 to the right.
});
test('the camera only moves forwards and never jumps', () => {
  let before = cameraAt(0);
  assert.equal(before, 0);
  for (let t = 1 / 60; t <= INTRO_SECONDS; t += 1 / 60) { const at = cameraAt(t); assert.ok(at >= before && at - before < 9, `at ${t.toFixed(2)}`); before = at; }
  assert.equal(before, CAMERA_END);
});
test('the pull-back starts on the standing student and ends exactly on the first screen', () => {
  const { player } = createSegment(LEVELS[0].slots[0].variants[0].def), feet = [player.x + PLAYER_W / 2, player.y + PLAYER_H];
  const seen = t => { const { size, x, y } = zoomAt(t, ...feet); return { size, at: [x + (feet[0] - x) * size, y + (feet[1] - y) * size] }; };
  const first = seen(ZOOM_FROM), last = seen(INTRO_SECONDS);
  assert.ok(Math.abs(first.size - STAND.size) < 1e-6 && Math.abs(first.at[0] - STAND.x) < 1e-6 && Math.abs(first.at[1] - STAND.y) < 1e-6);
  assert.ok(Math.abs(last.size - 1) < 1e-6 && Math.abs(last.at[0] - feet[0]) < 1e-6 && Math.abs(last.at[1] - feet[1]) < 1e-6);
  let before = first.size;
  for (let t = ZOOM_FROM; t <= INTRO_SECONDS; t += 1 / 60) { const { size } = seen(t); assert.ok(size <= before + 1e-9 && before - size < 0.4); before = size; }
});
