import { createGame } from './game.js';
import { createKeyboard, readPad, merge, connected, padStatus } from './input.js';
import { advance } from './loop.js';
import { load, save } from './storage.js';
import { createRenderer } from './render.js';
import { createUi } from './ui.js';
import { createAudio } from './audio.js';
import { openOperator } from './operator.js';

const renderer = createRenderer(document.getElementById('game'));
const ui = createUi(document.getElementById('ui'));
const audio = createAudio();
const keyboard = createKeyboard(window);

const RESUME = 'Press jump to continue';
const LOST = 'Reconnect the controller<br><small>or press Enter to use the keyboard</small>';
let warning = null, message = null, hadPad = false, jumpReleased = false;

const game = createGame({
  session: load(localStorage),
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
  message = null;
  hadPad = false;
  game.dispatch({ type: 'start', stake });
}

const operatorRoot = document.getElementById('operator');
function operator() {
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
  if (message === LOST && e.code === 'Enter') { hadPad = false; pause(RESUME); }
  const action = HOTKEYS[e.code];
  if (!action) return;
  e.preventDefault();
  if (!e.repeat && operatorRoot.hidden) action();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && !message) pause(RESUME); });

let last = performance.now(), accumulatorMs = 0;
function frame(time) {
  const pads = navigator.getGamepads();
  const input = connected(pads).map(readPad).reduce(merge, keyboard.read());
  if (game.run && connected(pads).length) hadPad = true;
  if (game.run && padStatus(hadPad, pads) === 'lost') { if (message !== LOST) pause(LOST); }
  else if (message === LOST) pause(RESUME);

  if (message === RESUME && operatorRoot.hidden) {
    if (!input.jump) jumpReleased = true;
    else if (jumpReleased) { message = null; game.resetInput(); }
  }
  if (!game.run) message = null;

  const step = advance(accumulatorMs, Math.max(0, time - last));
  last = time;
  accumulatorMs = step.accumulatorMs;
  if (!message) for (let i = 0; i < step.ticks; i++) game.tick(input);

  const view = { session: game.session, layout: game.layout, run: game.run, hud: game.hud, message, warning };
  renderer.draw(view);
  ui.update(view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
