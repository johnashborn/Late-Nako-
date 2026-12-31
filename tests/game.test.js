import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.js';
import { newSession } from '../src/session.js';
import { NONE, RIGHT, JUMP } from './helpers.js';

const make = (session = newSession()) => {
  const saved = [];
  return { saved, game: createGame({ session, onSave: s => saved.push(s), now: () => 1, newSeed: () => 4 }) };
};
const dieOnce = game => {
  const before = game.session.active.lives;
  for (let i = 0; i < 3000 && game.session.active?.lives === before; i++) game.tick(RIGHT);
};

test('a life is saved at the moment of death', () => {
  const { game, saved } = make();
  game.dispatch({ type: 'start', stake: 5 });
  dieOnce(game);
  assert.equal(saved.at(-1).active.lives, 2);
  assert.equal(game.run.status, 'dead');
});
test('respawn comes 45 ticks later at the level start with the same layout', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5 });
  const { layout } = game;
  dieOnce(game);
  for (let i = 0; i < 44; i++) game.tick(NONE);
  assert.equal(game.run.status, 'dead');
  game.tick(NONE);
  assert.equal(game.run.status, 'playing');
  assert.equal(game.run.segmentIndex, 0);
  assert.equal(game.layout, layout);
});
test('three deaths show the result after the death animation', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5 });
  for (let d = 0; d < 3; d++) { dieOnce(game); if (d < 2) for (let i = 0; i < 45; i++) game.tick(NONE); }
  assert.equal(game.session.phase, 'result');
  assert.equal(game.hud.lives, 0);
  assert.ok(game.run);
  for (let i = 0; i < 45; i++) game.tick(NONE);
  assert.equal(game.run, null);
});
test('held jump at start does not jump', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5 });
  for (let i = 0; i < 10; i++) game.tick(JUMP);
  assert.equal(game.run.seg.player.grounded, true);
});
test('a second start changes nothing and is not saved', () => {
  const { game, saved } = make();
  game.dispatch({ type: 'start', stake: 5 });
  const { run } = game, n = saved.length;
  game.dispatch({ type: 'start', stake: 10 });
  assert.equal(game.run, run);
  assert.equal(saved.length, n);
});
test('a saved run resumes with its lives, seed and difficulty', () => {
  const { game } = make();
  game.dispatch({ type: 'setDifficulty', value: 'hard' });
  game.dispatch({ type: 'start', stake: 10 });
  dieOnce(game);
  const again = make(structuredClone(game.session)).game;
  assert.deepEqual(again.layout, game.layout);
  assert.deepEqual(again.hud, { lives: 2, stake: 10 });
  assert.equal(again.run.status, 'playing');
});
test('void drops the run', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5 });
  game.dispatch({ type: 'void' });
  assert.equal(game.run, null);
  assert.equal(game.session.phase, 'idle');
});
