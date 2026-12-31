import { createSegment, stepSegment } from '../src/sim/segment.js';

export const NONE = { left: false, right: false, jump: false };
export const RIGHT = { ...NONE, right: true };
export const JUMP = { ...NONE, jump: true };

// Flat ground with its surface on row 13. `edit` receives a grid of characters.
export function flat(traps = [], edit = () => {}) {
  const grid = Array.from({ length: 17 }, (_, y) => Array(30).fill(y >= 13 ? '#' : '.'));
  edit(grid);
  return { rows: grid.map(r => r.join('')), traps };
}

export function at(def, tileX, bottomRow = 13, extra = {}) {
  const st = structuredClone(createSegment(def));
  Object.assign(st.player, { x: tileX * 16 + 3, y: bottomRow * 16 - 14 }, extra);
  return st;
}

export function steps(def, st, input, n) {
  for (let i = 0; i < n; i++) st = stepSegment(def, st, input);
  return st;
}

export function deepFreeze(o) {
  if (o && typeof o === 'object') { Object.values(o).forEach(deepFreeze); Object.freeze(o); }
  return o;
}
