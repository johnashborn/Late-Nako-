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

// Extreme screens have their own terrain and two versions each. `base` holds what the player can see on entry.
export function extreme(shape, base, variants) {
  const rows = terrain(shape);
  return { variants: variants.map(traps => ({ tier: 4, def: { rows, traps: [...base, ...traps] } })) };
}

const column = (x, w) => ({ x, y: 0, w, h: ROWS });

/** Floor that gives way `delay` ticks after being stood on. */
export const fake = (x, w, delay, y = 13) => ({ type: 'fakeFloor', x, y, w, delay });
/** Spikes that shoot up `delay` ticks after the player enters columns tx..tx+tw. */
export const pop = (x, w, tx, tw, delay, y = 12) => ({ type: 'popSpike', x, y, w, trigger: column(tx, tw), delay });
/** Piece of roof that drops. */
export const drop = (x, w, tx, tw, delay, speed = 6, y = 1, h = 2) =>
  ({ type: 'fallCeiling', x, y, w, h, trigger: column(tx, tw), delay, speed });
/** A bird, or a bat in the cave. Each attempt follows one of the flights: ticks between dives, repeated. */
export const FLIGHTS = [[70, 60, 95], [115, 45, 75], [90, 85, 40], [145, 50, 65]];
export const bird = (dir = 1, flights = FLIGHTS) => ({ type: 'bird', dir, flights });
/** A boulder that rolls towards `dir`, set off at column tx and sent again every `every` ticks. */
export const boulder = (x, dir, speed, tx, delay, every, y = 12) => ({ type: 'boulder', x, y, dir, speed, trigger: column(tx, 1), delay, every });
/** Gravity fields fill whole columns: 'light', 'heavy' or 'lift'. */
export const field = (kind, x, w) => ({ type: 'field', kind, x, y: 3, w, h: 14 });
/** A bell on a chain. x is where it hangs in tiles; len is in px, period in ticks, arc in radians. */
export const swing = (x, len, period, arc = 1) => ({ type: 'swing', x, y: 3, len, period, arc });
/** A ruler that is there for `on` ticks, then gone for `off`. */
export const blink = (x, y, w, on, off, start = 0) => ({ type: 'blink', x, y, w, on, off, start });
export const mover = (x, y, w, dx, dy, period) => ({ type: 'mover', x, y, w, dx, dy, period });
/** Exit door at (24, 11) that flees to each [x, y] in turn. */
export const door = (range, ...hops) => ({ type: 'door', x: 24, y: 11, hops: hops.map(([x, y]) => ({ x, y })), range });
