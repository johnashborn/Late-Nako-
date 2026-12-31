import { createGame } from './game.js';
import { createKeyboard, readPad, merge, connected, padStatus, pickPad, readMenu, mergeMenu, createMenuRepeat } from './input.js';
import { newPad, movePad, pressPad, typeKey, cleanName } from './name.js';
import { movePlace, levelOf } from './place.js';
import { advance } from './loop.js';
import { openStore } from './storage.js';
import { createRenderer } from './render.js';
import { createUi } from './ui.js';
import { createAudio } from './audio.js';
import { trackFor } from './music.js';
import { startIntro, stepIntro } from './intro.js';
import { startOutro, stepOutro } from './outro.js';
import { openOperator } from './operator.js';
import { download } from './dashboard.js';

function boot() {
  const renderer = createRenderer(document.getElementById('game'));
  const ui = createUi(document.getElementById('ui'));
  const audio = createAudio();
  const keyboard = createKeyboard(window);
  const menu = createMenuRepeat();

  const RESUME = 'Press jump to continue';
  const LOST = 'Reconnect the controller<br><small>or press Enter to use the keyboard</small>';
  const UNSAVED = 'Old records are damaged. Press F2 to download them before playing.';
  let warning = null, notice = null, message = null, padInUse = null, jumpReleased = false;
  let intro = null; // the opening scene, between choosing a place and the first screen
  let outro = null; // the classroom, from reaching the door until the result is cleared
  let naming = null; // { stake, pad, place } while a paid player chooses; place is null until the name is done

  const store = openStore(localStorage, Date.now());
  if (store.damage === 'kept') notice = 'Old records could not be read. A backup copy was kept.';
  if (store.damage === 'unsaved') warning = UNSAVED;
  function persist(session) {
    if (store.save(session)) warning = null;
    else warning = store.damage === 'unsaved' ? UNSAVED : 'Records are not saving. Check browser storage.';
  }

  const game = createGame({
    session: store.session,
    onSave: persist,
    now: () => Date.now(),
    newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0],
    onEvents(events, run, layout) {
      // The win is already saved. The fanfare waits for the prize, after the scene.
      if (events.includes('win')) { outro = startOutro(game.session.ledger.at(-1).level ?? 0); return; }
      events.forEach(audio.play);
      if (run) renderer.emit(events, run, layout);
    },
  });

  function pause(text) {
    if (!game.run) return;
    message = text;
    jumpReleased = false;
    if (intro) intro = { ...intro, released: false }; // The press that ends the pause must not skip the scene.
  }
  if (game.run) pause(RESUME);

  function start(stake) {
    audio.unlock();
    document.documentElement.requestFullscreen?.().catch(() => {});
    if (game.session.phase !== 'idle') return;
    // The owner must claim the PIN before the first player sits down.
    // Damaged records must be rescued first, or the new run could not be saved.
    if (!game.session.settings.pin || store.damage === 'unsaved') { operator(); return; }
    // Nothing is recorded until the player has a name and a place. Pressing the other key corrects the stake.
    naming = { pad: newPad(), place: null, ...naming, stake };
    menu.reset();
  }

  function editName(pad) {
    naming = { ...naming, pad: { ...pad, done: false }, place: pad.done ? 0 : null };
  }
  function choosePlace(press) {
    if (press === 'del') naming.place = null; // Back to the name.
    else if (press !== 'ok' && press !== 'start') naming.place = movePlace(naming.place, press);
    else {
      const { stake, pad, place } = naming;
      naming = null;
      message = null;
      padInUse = null;
      game.dispatch({ type: 'start', stake, name: cleanName(pad.text), level: levelOf(place) });
      if (game.run) intro = startIntro();
    }
  }
  const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  const PLACE_KEYS = { ...ARROWS, KeyA: 'left', KeyD: 'right', Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Backspace: 'del' };
  function nameKey(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || (e.repeat && (e.key !== 'Backspace' || naming.place !== null))) return;
    if (e.code === 'Escape') naming = null;
    else if (naming.place !== null) { if (PLACE_KEYS[e.code]) choosePlace(PLACE_KEYS[e.code]); } else editName(ARROWS[e.code] ? movePad(naming.pad, ARROWS[e.code]) : typeKey(naming.pad, e.key));
  }
  function nameButtons(pressed) {
    for (const press of pressed) {
      if (!naming) return;
      if (naming.place !== null) choosePlace(press);
      else editName(press === 'ok' ? pressPad(naming.pad) : press === 'del' ? typeKey(naming.pad, 'Backspace')
        : press === 'start' ? typeKey(naming.pad, 'Enter') : movePad(naming.pad, press));
    }
  }

  const operatorRoot = document.getElementById('operator');
  function operator() {
    notice = null;
    pause(RESUME);
    openOperator(operatorRoot, () => game.session, game.dispatch, () => { jumpReleased = false; menu.reset(); }, {
      needed: () => store.damage === 'unsaved',
      run() {
        download('late-na-ko-damaged-records.txt', store.damagedText);
        store.release();
        persist(game.session);
      },
    });
  }

  const HOTKEYS = {
    F2: operator,
    F7: () => { naming = null; game.dispatch({ type: 'clear' }); },
    F8: () => start(5),
    F9: () => start(10),
  };
  // Reloading restarts the screen without costing a life, so keep it out of easy reach.
  // Capture phase, so it also works while the operator page has the keyboard.
  addEventListener('keydown', e => {
    if (game.run && (e.code === 'F5' || (e.ctrlKey && e.code === 'KeyR'))) e.preventDefault();
    if (HOTKEYS[e.code]) e.preventDefault();
  }, true);
  addEventListener('keydown', e => {
    audio.unlock();
    if (message === LOST && e.code === 'Enter') { padInUse = null; pause(RESUME); }
    const action = HOTKEYS[e.code];
    if (!operatorRoot.hidden) return;
    if (action) { if (!e.repeat) action(); } else if (naming) nameKey(e);
  });
  addEventListener('pointerdown', () => audio.unlock());
  document.addEventListener('visibilitychange', () => { if (document.hidden && !message) pause(RESUME); });
  addEventListener('blur', () => { if (!message) pause(RESUME); });

  let last = performance.now(), accumulatorMs = 0;
  function frame(time) {
    const pads = navigator.getGamepads();
    const input = connected(pads).map(readPad).reduce(merge, keyboard.read());
    if (naming && operatorRoot.hidden) nameButtons(menu.poll(connected(pads).map(readMenu).reduce(mergeMenu, readMenu(null)), time));
    if (game.run) padInUse = pickPad(padInUse, pads);
    if (game.run && padStatus(padInUse, pads) === 'lost') { if (message !== LOST) pause(LOST); }
    else if (message === LOST) pause(RESUME);

    if (message === RESUME && operatorRoot.hidden) {
      if (!input.jump) jumpReleased = true;
      else if (jumpReleased) { message = null; game.resume(); }
    }
    if (!game.run) message = intro = null;
    if (intro && !message) {
      intro = stepIntro(intro, Math.max(0, time - last) / 1000, input.jump);
      if (intro.done) { intro = null; game.resume(); } else intro.sounds.forEach(name => audio.play(name));
    }
    if (game.session.phase !== 'result') outro = null;
    if (outro && !outro.done && operatorRoot.hidden) {
      outro = stepOutro(outro, Math.max(0, time - last) / 1000, input.jump);
      if (outro.done) audio.play('win'); else outro.sounds.forEach(name => audio.play(name));
    }

    const step = advance(accumulatorMs, Math.max(0, time - last));
    last = time;
    accumulatorMs = step.accumulatorMs;
    if (!message && !intro) for (let i = 0; i < step.ticks; i++) game.tick(input);

    const view = { intro, outro, session: game.session, layout: game.layout, run: game.run, hud: game.hud, ticks: game.ticks, naming, place: naming && naming.place !== null ? levelOf(naming.place) : null, message, warning: warning ?? notice };
    renderer.draw(view);
    ui.update(view);
    const { music, difficulty } = game.session.settings;
    audio.music(music ? trackFor(view) : null, { extreme: (game.hud?.difficulty ?? difficulty) === 'extreme', quiet: message !== null });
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
