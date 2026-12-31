const DEADZONE = 0.35;
const NEUTRAL = { left: false, right: false, jump: false };

export function readPad(pad) {
  if (!pad) return NEUTRAL;
  const x = pad.axes[0] ?? 0, down = i => !!pad.buttons[i]?.pressed;
  return { left: x < -DEADZONE || down(14), right: x > DEADZONE || down(15), jump: down(0) || down(1) };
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

export const padStatus = (hadPad, pads) => (hadPad && connected(pads).length === 0 ? 'lost' : 'ok');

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
