import { reduce } from './session.js';
import { buildLayout, createRun, stepRun } from './run.js';
import { createInputGate } from './input.js';

const DEATH_TICKS = 45;
const SAVE_TIME_EVERY = 60; // ticks

// Ties the paid session to the run on screen. No browser code, so it can be tested.
export function createGame({ session, onSave, now, newSeed, onEvents = () => {} }) {
  const gate = createInputGate();
  let layout = null, run = null, hud = null, deadFor = 0, ticks = 0;

  function begin() {
    const { seed, difficulty, lives, stake, screen = 0, name = '', level = null, deaths = [] } = session.active;
    layout ??= buildLayout(seed, difficulty, level);
    run = createRun(seed, difficulty, screen, level, deaths.length);
    hud = { lives, stake, name, difficulty };
    ticks = session.active.ticks ?? 0;
    deadFor = 0;
    gate.reset();
  }
  function end() { layout = run = hud = null; }

  function apply(action) {
    const next = reduce(session, action);
    if (next === session) return false;
    session = next;
    onSave(session);
    return true;
  }

  if (apply({ type: 'resume' })) begin();

  return {
    get session() { return session; },
    get layout() { return layout; },
    get run() { return run; },
    get hud() { return hud; },
    // Playing time of this run: no pauses, no death animations.
    get ticks() { return ticks; },
    // Call when a pause ends. Mid-jump, a held button carries on the same jump;
    // otherwise the press that ended the pause must not start one.
    resume() { if (run && !run.seg.jumpHeld) gate.reset(); },

    dispatch(action) {
      const full = { now: now(), ...action };
      if (action.type === 'start') {
        full.seed = newSeed();
        full.level = buildLayout(full.seed, session.settings.difficulty, action.level).levelIndex;
      }
      if (!apply(full)) return;
      if (action.type === 'start') { end(); begin(); }
      if (action.type === 'void' || action.type === 'clear') end();
    },

    tick(rawInput) {
      if (!run) return;
      const input = gate.filter(rawInput);
      if (run.status === 'dead') {
        if (++deadFor < DEATH_TICKS) return;
        if (session.phase === 'playing') begin();
        else { end(); onEvents(['gameover'], null, null); }
        return;
      }
      const screen = run.segmentIndex;
      run = stepRun(layout, run, input);
      ticks++;
      if (run.segmentIndex !== screen) {
        gate.reset();
        apply({ type: 'reach', screen: run.segmentIndex, ticks });
      }
      if (run.events.length) onEvents(run.events, run, layout);
      if (run.status === 'dead') {
        apply({ type: 'die', now: now(), ticks });
        hud = { ...hud, lives: session.active?.lives ?? 0 };
      } else if (run.status === 'finished') {
        apply({ type: 'finish', now: now(), ticks });
        end();
        onEvents(['win'], null, null);
      } else if (ticks % SAVE_TIME_EVERY === 0) apply({ type: 'time', ticks });
    },
  };
}
