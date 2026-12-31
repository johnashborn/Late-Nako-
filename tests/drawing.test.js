import test from 'node:test';
import assert from 'node:assert/strict';

// Stands in for a canvas. It writes down every call and refuses numbers a real canvas would choke on.
function recorder() {
  const log = [], state = { depth: 0 };
  const gradient = { addColorStop: (at, colour) => { assert.ok(at >= 0 && at <= 1, `colour stop at ${at}`); assert.match(String(colour), /^(#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\([^()]*\))$/i); assert.doesNotMatch(String(colour), /NaN|undefined/); } };
  const ctx = new Proxy({}, {
    get: (_, name) => (...args) => {
      for (const a of args.flat()) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${String(name)}(${args})`);
      if (name === 'arc') assert.ok(args[2] >= 0, 'negative radius');
      if (name === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0, 'negative radius');
      if (name === 'save') state.depth++;
      if (name === 'restore') assert.ok(--state.depth >= 0, 'restore without save');
      log.push([name, args.map(a => (typeof a === 'object' && !Array.isArray(a) ? 'object' : a))]);
      if (String(name).endsWith('Gradient')) return gradient;
    },
    set: (_, name, value) => { assert.doesNotMatch(String(value), /NaN|undefined/, String(name)); log.push([name, typeof value === 'object' ? 'object' : value]); return true; },
  });
  return { ctx, log, state };
}
globalThis.document = { createElement: () => ({ getContext: () => recorder().ctx }) };

const { paintTerrain, FRINGE_UP, FRINGE_DOWN } = await import('../src/terrain.js');
const { drawSpikes, drawRuler, drawDoor, looseBlock } = await import('../src/props.js');
const { drawBird, drawBoulder, drawBell, drawField, drawBlink } = await import('../src/hazards.js');
const { drawIntro } = await import('../src/intro-scene.js');
const { drawOutro } = await import('../src/outro-scene.js');
const { OUTRO_SECONDS } = await import('../src/outro.js');
const { createSegment, stepSegment } = await import('../src/sim/segment.js');
const { drawStudent } = await import('../src/character.js');
const { paintSky, paintClouds, paintScenery, paintBackdrop } = await import('../src/backdrop.js');
const { drawAmbience } = await import('../src/ambience.js');
const { LEVELS } = await import('../src/levels/index.js');
const { TILE, COLS, ROWS } = await import('../src/config.js');
const { PALETTES } = await import('../src/theme.js');

const record = draw => { const r = recorder(); draw(r.ctx); assert.equal(r.state.depth, 0, 'every save needs a restore'); return r.log; };

test('the ground is painted the same way every time, so it cannot hint at a trap', () => {
  const random = Math.random;
  Math.random = () => { throw new Error('the ground must not be random'); };
  try {
    LEVELS.forEach((level, i) => {
      const { rows } = level.slots[0].variants[0].def;
      assert.deepEqual(record(c => paintTerrain(c, rows, i)), record(c => paintTerrain(c, [...rows], i)));
    });
  } finally { Math.random = random; }
});

test('every screen of every place can be painted', () => {
  LEVELS.forEach((level, i) => [...level.slots, ...level.extreme].forEach(slot => slot.variants.forEach(({ def }) => record(c => paintTerrain(c, def.rows, i)))));
});

// When a trap moves the ground it is copied tile by tile. Anything drawn further out would be cut off.
test('grass and roots stay inside the strip that is copied with their tile', () => {
  for (const level of [0, 1, 2]) for (let x = 1; x < COLS - 1; x++) {
    const rows = Array.from({ length: ROWS }, (_, y) => (y === 8 ? '.'.repeat(x) + '#' + '.'.repeat(COLS - x - 1) : '.'.repeat(COLS)));
    const log = record(c => paintTerrain(c, rows, level)), loose = log.slice(log.findLastIndex(([name]) => name === 'restore'));
    for (const [name, a] of loose) {
      const ys = { moveTo: [a[1]], lineTo: [a[1]], quadraticCurveTo: [a[1], a[3]], roundRect: [a[1], a[1] + a[3]], ellipse: [a[1] - a[3], a[1] + a[3]], arc: [a[1] - a[2], a[1] + a[2]] }[name] ?? [];
      for (const y of ys) assert.ok(y >= (8 - FRINGE_UP) * TILE && y <= (9 + FRINGE_DOWN) * TILE, `${name} at ${y} in place ${level}, column ${x}`);
    }
  }
});

test('risen spikes fill their own tiles and no others', () => {
  const xs = [], ys = [];
  for (const [name, a] of record(c => drawSpikes(c, 5, 12, 3, 1))) if (name === 'moveTo' || name === 'lineTo') { xs.push(a[0]); ys.push(a[1]); }
  assert.ok(Math.min(...xs) >= 5 * TILE - 0.5 && Math.min(...xs) <= 5 * TILE + 0.5);
  assert.ok(Math.max(...xs) <= 8 * TILE + 0.5 && Math.max(...xs) >= 8 * TILE - 0.5);
  assert.equal(Math.max(...ys), 13 * TILE);
  assert.ok(Math.min(...ys) >= 12 * TILE && Math.min(...ys) <= 12 * TILE + 3.5);
});

test('a ruler is drawn where the player can stand on it', () => {
  const tops = record(c => drawRuler(c, 100, 60, 48)).filter(([name, a]) => name === 'roundRect' && a[2] >= 48).map(([, a]) => a[1]);
  assert.ok(Math.abs(Math.min(...tops) - 60) <= 0.5);
});

test('the student, the door, the scenery and what moves in it can be drawn at any moment', () => {
  for (const speed of [0, 0.4, 1]) for (const air of [-1, 0, 1]) for (const squash of [undefined, -0.2, 0.24]) for (let t = 0; t < 4; t += 0.31) record(c => drawStudent(c, { stride: t * 11, speed, air, time: t, squash }));
  for (const running of [true, false]) for (let t = 0; t < 2; t += 0.13) record(c => drawDoor(c, 400, 176, running, t));
  for (const level of [0, 1, 2]) {
    record(c => looseBlock(c, 128, 40, 32, 32, PALETTES[level]));
    for (const paint of [paintSky, paintClouds, paintScenery, paintBackdrop]) record(c => paint(c, level));
    for (const t of [0, 0.5, 7.3, 61, 3600, 40000]) record(c => drawAmbience(c, level, t));
  }
});

const DRAW = { bird: (c, d, live, seg, level) => drawBird(c, live, seg.tick / 60, level === 2), boulder: (c, d, live, seg, level) => drawBoulder(c, d, live, seg.tick / 60, PALETTES[level]), swing: (c, d, live) => drawBell(c, d, live), field: (c, d, live, seg) => drawField(c, d, seg.tick / 60), blink: (c, d, live, seg) => drawBlink(c, d, seg.tick) };
test('every Extreme hazard can be drawn at every moment', () => {
  LEVELS.forEach((level, n) => level.extreme.forEach(({ variants: [{ def }] }) => {
    let seg = createSegment(def);
    for (let t = 0; t < 420 && seg.status === 'playing'; t++) {
      seg = stepSegment(def, seg, { left: false, right: t % 90 < 30, jump: t % 50 < 12 });
      def.traps.forEach((d, i) => { if (DRAW[d.type]) record(c => DRAW[d.type](c, d, seg.traps[i], seg, n)); });
    }
  }));
});

test('a bird marks the spot it will hit before it dives, and not while it hovers', () => {
  const live = { phase: 'warn', t: 10, dir: 1, x: 100, y: 64, tx: 200, ty: 180 };
  const marked = l => record(c => drawBird(c, l, 1, false)).some(([name, a]) => name === 'arc' && a[0] === 200 && a[1] === 180);
  assert.deepEqual([live, { ...live, phase: 'dive' }, { ...live, phase: 'hover' }].map(marked), [true, true, false]);
});

test('a boulder outside the screen is announced at the edge before it rolls in', () => {
  const def = { type: 'boulder', x: 31, y: 12, dir: -1, speed: 2, delay: 40 };
  const shown = live => record(c => drawBoulder(c, def, live, 1, PALETTES[0])).length > 0;
  assert.equal(shown({ phase: 'idle', t: -1, x: 496, y: 198 }), false);
  assert.equal(shown({ phase: 'idle', t: 3, x: 496, y: 198 }), true);
});

test('a vanishing ruler looks solid exactly while it holds, and flickers before it goes', () => {
  const def = { type: 'blink', x: 5, y: 12, w: 3, on: 100, off: 60, start: 0 };
  const look = tick => { const log = record(c => drawBlink(c, def, tick)); return [log.some(([n, a]) => n === 'globalAlpha' && a < 1), log.some(([n]) => n === 'strokeRect')]; };
  assert.deepEqual([10, 82, 110].map(look), [[false, false], [true, false], [false, true]]);
});

test('the classroom scene can be drawn at every moment, also without motion and behind the prize', () => {
  const layer = (key, paint) => { record(paint); return {}; };
  for (const still of [false, true]) for (let t = 0; t <= OUTRO_SECONDS; t += 0.04) record(c => drawOutro(c, t, { layer, now: t, still }));
  for (let now = 0; now < 5; now += 0.1) record(c => drawOutro(c, OUTRO_SECONDS, { layer, now, still: false }));
});

test('the opening scene can be drawn at every moment, also without motion', () => {
  const layer = (key, paint) => { record(paint); return {}; };
  for (const level of [0, 1, 2]) for (const still of [false, true]) for (let t = 0; t < 7.9; t += 0.04) record(c => drawIntro(c, t, { layer, ground: {}, level, now: t, still }));
});
