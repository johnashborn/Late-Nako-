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
