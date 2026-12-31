import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.js';
import { newSession } from '../src/session.js';
import { solve } from '../tools/solve.js';
import { createSegment } from '../src/sim/segment.js';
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
test('dying on the first screen respawns there 45 ticks later with the same layout', () => {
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
  assert.deepEqual(again.hud, { lives: 2, stake: 10, name: '', difficulty: 'hard' });
  assert.equal(again.run.status, 'playing');
});
test('playing time counts moves, not the death animation or pauses, and survives a refresh', () => {
  const { game, saved } = make();
  game.dispatch({ type: 'start', stake: 5, name: 'jun' });
  assert.equal(typeof game.session.active.level, 'number');
  assert.equal(game.session.active.level, game.layout.levelIndex);
  for (let i = 0; i < 59; i++) game.tick(NONE);
  assert.equal(game.ticks, 59);
  assert.equal(saved.at(-1).active.ticks, 0);
  game.tick(NONE);
  assert.equal(saved.at(-1).active.ticks, 60);
  assert.equal(make(structuredClone(saved.at(-1))).game.ticks, 60);
  dieOnce(game);
  const atDeath = game.ticks;
  assert.equal(game.session.active.ticks, atDeath);
  for (let i = 0; i < 45; i++) game.tick(NONE);
  assert.equal(game.ticks, atDeath);
  game.tick(NONE);
  assert.equal(game.ticks, atDeath + 1);
});
test('void drops the run', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5 });
  game.dispatch({ type: 'void' });
  assert.equal(game.run, null);
  assert.equal(game.session.phase, 'idle');
});
test('loading a run in progress counts a refresh and saves it', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5 });
  const again = make(structuredClone(game.session));
  assert.equal(again.game.session.active.resumes, 1);
  assert.equal(again.saved.length, 1);
});
test('pausing mid-rise with jump held does not cut the jump short', () => {
  const peak = pauseAt => {
    const { game } = make();
    game.dispatch({ type: 'start', stake: 5 });
    game.tick(NONE);
    let top = Infinity;
    for (let i = 0; i < 40; i++) {
      if (i === pauseAt) game.resume();
      game.tick(JUMP);
      top = Math.min(top, game.run.seg.player.y);
    }
    return top;
  };
  assert.equal(peak(5), peak(-1));
});
test('the press that resumes a grounded player does not jump', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5 });
  for (let i = 0; i < 5; i++) game.tick(NONE);
  game.resume();
  for (let i = 0; i < 5; i++) game.tick(JUMP);
  assert.equal(game.run.seg.player.grounded, true);
});
test('jump held across a screen change does not jump on the next screen', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5 });
  const inputs = solve(game.layout.segments[0]);
  game.tick(NONE);
  for (const i of [...inputs, ...Array(60).fill(JUMP)]) {
    game.tick(game.run.segmentIndex === 0 ? i : JUMP);
    if (game.run.segmentIndex === 1) assert.equal(game.run.seg.player.vy >= 0, true);
  }
  assert.equal(game.run.segmentIndex, 1);
  assert.equal(game.run.seg.player.grounded, true);
});

// Plays screens perfectly until the player stands on screen `index` (counted from 0).
const reach = (game, index) => {
  while (game.run.segmentIndex < index) {
    const screen = game.run.segmentIndex;
    game.tick(NONE); // Lets go of jump, as the input gate asks after every screen change.
    const from = solve(game.layout.segments[screen], { start: game.run.seg });
    for (const input of from) if (game.run.segmentIndex === screen) game.tick(input);
    assert.equal(game.run.segmentIndex, screen + 1);
  }
};
test('dying on a later screen respawns on that screen, at rest, with its traps reset', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5 });
  reach(game, 2);
  dieOnce(game);
  assert.equal(game.run.status, 'dead');
  for (let i = 0; i < 45; i++) game.tick(NONE);
  assert.equal(game.run.status, 'playing');
  assert.equal(game.run.segmentIndex, 2);
  assert.equal(game.session.active.lives, 2);
  assert.deepEqual(game.run.seg, createSegment(game.layout.segments[2]));
});
test('a refresh resumes on the screen the player had reached', () => {
  const { game, saved } = make();
  game.dispatch({ type: 'start', stake: 5 });
  reach(game, 1);
  assert.equal(saved.at(-1).active.screen, 1);
  const again = make(structuredClone(saved.at(-1))).game;
  assert.equal(again.run.segmentIndex, 1);
  assert.deepEqual(again.layout, game.layout);
});
test('the next paid run starts from the first screen', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5 });
  reach(game, 1);
  game.dispatch({ type: 'void' });
  game.dispatch({ type: 'start', stake: 5 });
  assert.equal(game.run.segmentIndex, 0);
});
test('a chosen place is played, saved and kept after dying and refreshing', () => {
  for (const level of [0, 1, 2]) {
    const { game } = make();
    game.dispatch({ type: 'start', stake: 5, name: 'jun', level });
    assert.equal(game.layout.levelIndex, level);
    assert.equal(game.session.active.level, level);
    dieOnce(game);
    for (let i = 0; i < 45; i++) game.tick(NONE);
    assert.equal(game.layout.levelIndex, level);
    const again = make(structuredClone(game.session)).game;
    assert.deepEqual(again.layout, game.layout);
    assert.deepEqual(again.run.seg.traps, createSegment(game.layout.segments[0]).traps);
  }
});
test('a surprise start records the place that was drawn', () => {
  const { game } = make();
  game.dispatch({ type: 'start', stake: 5, level: null });
  assert.equal(game.session.active.level, game.layout.levelIndex);
});
