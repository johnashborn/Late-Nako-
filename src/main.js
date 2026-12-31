import { createGame } from './game.js';
import { createKeyboard, readPad, merge, connected, padStatus } from './input.js';
import { advance } from './loop.js';
import { load, save } from './storage.js';
import { createRenderer } from './render.js';
import { createUi } from './ui.js';
import { createAudio } from './audio.js';
import { openOperator } from './operator.js';

function boot() {
  const renderer = createRenderer(document.getElementById('game'));
  const ui = createUi(document.getElementById('ui'));
  const audio = createAudio();
  const keyboard = createKeyboard(window);

  const RESUME = 'Press jump to continue';
  const LOST = 'Reconnect the controller<br><small>or press Enter to use the keyboard</small>';
  let warning = null, notice = null, message = null, hadPad = false, jumpReleased = false;

  const game = createGame({
    session: load(localStorage, {
      now: Date.now(),
      onDamage: kept => { notice = kept ? 'Old records could not be read. A backup copy was kept.' : 'Old records could not be read or backed up.'; },
    }),
    onSave: s => { warning = save(localStorage, s) ? null : 'Records are not saving. Check browser storage.'; },
    now: () => Date.now(),
    newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0],
    onEvents(events, run, layout) {
      events.forEach(audio.play);
      if (run) renderer.emit(events, run, layout);
    },
  });

  function pause(text) {
    if (!game.run) return;
    message = text;
    jumpReleased = false;
  }
  if (game.run) pause(RESUME);

  function start(stake) {
    audio.unlock();
    document.documentElement.requestFullscreen?.().catch(() => {});
    if (game.session.phase !== 'idle') return;
    // The owner must claim the PIN before the first player sits down.
    if (!game.session.settings.pin) { operator(); return; }
    message = null;
    hadPad = false;
    game.dispatch({ type: 'start', stake });
  }

  const operatorRoot = document.getElementById('operator');
  function operator() {
    notice = null;
    pause(RESUME);
    openOperator(operatorRoot, () => game.session, game.dispatch, () => { jumpReleased = false; });
  }

  const HOTKEYS = {
    F2: operator,
    F7: () => game.dispatch({ type: 'clear' }),
    F8: () => start(5),
    F9: () => start(10),
  };
  addEventListener('keydown', e => {
    audio.unlock();
    // Reloading restarts the level without costing a life, so keep it out of easy reach.
    if (game.run && (e.code === 'F5' || (e.ctrlKey && e.code === 'KeyR'))) e.preventDefault();
    if (message === LOST && e.code === 'Enter') { hadPad = false; pause(RESUME); }
    const action = HOTKEYS[e.code];
    if (!action) return;
    e.preventDefault();
    if (!e.repeat && operatorRoot.hidden) action();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !message) pause(RESUME); });
  addEventListener('blur', () => { if (!message) pause(RESUME); });

  let last = performance.now(), accumulatorMs = 0;
  function frame(time) {
    const pads = navigator.getGamepads();
    const input = connected(pads).map(readPad).reduce(merge, keyboard.read());
    if (game.run && connected(pads).length) hadPad = true;
    if (game.run && padStatus(hadPad, pads) === 'lost') { if (message !== LOST) pause(LOST); }
    else if (message === LOST) pause(RESUME);

    if (message === RESUME && operatorRoot.hidden) {
      if (!input.jump) jumpReleased = true;
      else if (jumpReleased) { message = null; game.resume(); }
    }
    if (!game.run) message = null;

    const step = advance(accumulatorMs, Math.max(0, time - last));
    last = time;
    accumulatorMs = step.accumulatorMs;
    if (!message) for (let i = 0; i < step.ticks; i++) game.tick(input);

    const view = { session: game.session, layout: game.layout, run: game.run, hud: game.hud, message, warning: warning ?? notice };
    renderer.draw(view);
    ui.update(view);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Two open copies would overwrite each other's money records, so only one may run.
// A second copy waits, and starts by itself once the first is closed.
if (navigator.locks) {
  const waiting = setTimeout(() => {
    document.getElementById('ui').innerHTML = '<div class="message" role="alert">The game is already open in another tab or window<br><small>Close that one to play here</small></div>';
  }, 1000);
  navigator.locks.request('trap-platformer', () => {
    clearTimeout(waiting);
    boot();
    return new Promise(() => {}); // Held until this page closes.
  });
} else boot();
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
