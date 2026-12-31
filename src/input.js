const DEADZONE = 0.35;
const NEUTRAL = { left: false, right: false, jump: false };

export function readPad(pad) {
  if (!pad) return NEUTRAL;
  const x = pad.axes[0] ?? 0, down = i => !!pad.buttons[i]?.pressed;
  const stick = { left: x < -DEADZONE, right: x > DEADZONE, jump: down(0) || down(1) };
  if (pad.mapping === 'standard') return merge(stick, { left: down(14), right: down(15), jump: false });
  // Generic USB pads: the d-pad is one "hat" axis and the face buttons come in any order.
  const hat = pad.axes[9] ?? NaN, near = v => Math.abs(hat - v) < 0.08;
  return merge(stick, {
    left: [3 / 7, 5 / 7, 1].some(near), right: [-5 / 7, -3 / 7, -1 / 7].some(near), jump: down(2) || down(3),
  });
}

// Menu controls: directions, ok, del and start.
export function readMenu(pad) {
  const x = pad?.axes[0] ?? 0, y = pad?.axes[1] ?? 0, down = i => !!pad?.buttons[i]?.pressed;
  // Only the stronger axis counts, so a slightly crooked push does not move diagonally.
  const across = Math.abs(x) >= Math.abs(y);
  const menu = {
    up: !across && y < -DEADZONE, down: !across && y > DEADZONE, left: across && x < -DEADZONE, right: across && x > DEADZONE,
    ok: down(0), del: false, start: down(9),
  };
  if (!pad) return menu;
  if (pad.mapping === 'standard') {
    return { up: menu.up || down(12), down: menu.down || down(13), left: menu.left || down(14), right: menu.right || down(15), ok: menu.ok, del: down(1), start: menu.start };
  }
  const near = v => Math.abs((pad.axes[9] ?? NaN) - v) < 0.08;
  return { up: menu.up || near(-1), down: menu.down || near(1 / 7), left: menu.left || near(5 / 7), right: menu.right || near(-3 / 7), ok: [0, 1, 2, 3].some(down), del: false, start: false };
}

export const mergeMenu = (a, b) => Object.fromEntries(Object.keys(a).map(k => [k, a[k] || b[k]]));

const REPEAT_AFTER = 400, REPEAT_EVERY = 110; // ms
const DIRECTIONS = ['up', 'down', 'left', 'right'];

// Turns held controls into single presses. Held directions repeat; buttons do not.
export function createMenuRepeat() {
  let next = {}; // For each held control, when it may fire again.
  let fresh = true;
  return {
    reset() { fresh = true; },
    poll(held, now) {
      const fired = [];
      for (const key of Object.keys(held)) {
        if (!held[key]) delete next[key];
        else if (fresh) next[key] = Infinity;
        else if (!(key in next)) { fired.push(key); next[key] = DIRECTIONS.includes(key) ? now + REPEAT_AFTER : Infinity; }
        else if (now >= next[key]) { fired.push(key); next[key] = now + REPEAT_EVERY; }
      }
      fresh = false;
      return fired;
    },
  };
}

export const merge = (a, b) => ({ left: a.left || b.left, right: a.right || b.right, jump: a.jump || b.jump });

// After a reset, a jump button that is already held does nothing until let go.
export function createInputGate() {
  let blocked = false;
  return {
    reset() { blocked = true; },
    filter(input) {
      if (!input.jump) blocked = false;
      return blocked ? { ...input, jump: false } : input;
    },
  };
}

export const connected = pads => [...pads].filter(p => p?.connected);

const active = pad => { const i = readPad(pad); return i.left || i.right || i.jump; };

// Index of the pad being played with: the one giving input, else the current one, else the first.
export function pickPad(current, pads) {
  const all = connected(pads), busy = all.filter(active);
  if (busy.length && !busy.some(p => p.index === current)) return busy[0].index;
  return current ?? all[0]?.index ?? null;
}

// A spare pad must not hide that the one in use has dropped out.
export const padStatus = (current, pads) =>
  (current !== null && !connected(pads).some(p => p.index === current) ? 'lost' : 'ok');

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'jump', KeyW: 'jump', ArrowUp: 'jump',
};

export function createKeyboard(target) {
  const held = new Set();
  target.addEventListener('keydown', e => { if (KEYS[e.code]) held.add(e.code); });
  target.addEventListener('keyup', e => held.delete(e.code));
  target.addEventListener('blur', () => held.clear());
  return {
    read() {
      const input = { ...NEUTRAL };
      for (const code of held) input[KEYS[code]] = true;
      return input;
    },
  };
}
