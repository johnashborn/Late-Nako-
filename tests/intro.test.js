import test from 'node:test';
import assert from 'node:assert/strict';
import { INTRO_SECONDS, INTRO_SOUNDS, startIntro, stepIntro, introCaption } from '../src/intro.js';
import { SOUNDS } from '../src/audio.js';
import { PLACES } from '../src/place.js';

const play = (intro, seconds, jump) => { const sounds = []; for (let i = 0; i < seconds * 60 && !intro.done; i++) { intro = stepIntro(intro, 1 / 60, jump); sounds.push(...intro.sounds); } return { ...intro, all: sounds }; };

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
test('every moment has a caption that names the place at the end', () => {
  for (let t = 0; t < INTRO_SECONDS; t += 0.1) assert.ok(introCaption(t, 0).length > 3);
  for (const level of [0, 1, 2]) assert.ok(introCaption(INTRO_SECONDS - 0.5, level).includes(PLACES[level]));
});
