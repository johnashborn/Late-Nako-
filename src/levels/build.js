import { COLS, ROWS } from '../config.js';

// Terrain: ground from row 13 down and a roof three rows thick, then edits.
// gaps [x, w] cut the ground; solid [x, y, w, h] adds blocks; spikes [x, y, w].
export function terrain({ gaps = [], solid = [], spikes = [] }) {
  const grid = Array.from({ length: ROWS }, (_, y) => Array(COLS).fill(y < 3 || y >= 13 ? '#' : '.'));
  const fill = (x, y, w, h, c) => {
    for (let r = y; r < y + h; r++) for (let i = x; i < x + w; i++) grid[r][i] = c;
  };
  for (const [x, w] of gaps) fill(x, 13, w, 4, '.');
  for (const [x, y, w, h] of solid) fill(x, y, w, h, '#');
  for (const [x, y, w] of spikes) fill(x, y, w, 1, '^');
  return grid.map(r => r.join(''));
}

// Four variants sharing one terrain. `base` traps are visible and common to all.
export function slot(shape, variants, base = []) {
  const rows = terrain(shape);
  return { variants: variants.map((traps, i) => ({ tier: [1, 2, 2, 3][i], def: { rows, traps: [...base, ...traps] } })) };
}

const column = (x, w) => ({ x, y: 0, w, h: ROWS });

/** Floor that gives way `delay` ticks after being stood on. */
export const fake = (x, w, delay, y = 13) => ({ type: 'fakeFloor', x, y, w, delay });
/** Spikes that shoot up `delay` ticks after the player enters columns tx..tx+tw. */
export const pop = (x, w, tx, tw, delay, y = 12) => ({ type: 'popSpike', x, y, w, trigger: column(tx, tw), delay });
/** Piece of roof that drops. */
export const drop = (x, w, tx, tw, delay, speed = 6, y = 1, h = 2) =>
  ({ type: 'fallCeiling', x, y, w, h, trigger: column(tx, tw), delay, speed });
export const mover = (x, y, w, dx, dy, period) => ({ type: 'mover', x, y, w, dx, dy, period });
/** Exit door at (24, 11) that flees to each [x, y] in turn. */
export const door = (range, ...hops) => ({ type: 'door', x: 24, y: 11, hops: hops.map(([x, y]) => ({ x, y })), range });
