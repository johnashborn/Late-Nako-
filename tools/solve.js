import { TILE } from '../src/config.js';
import { MAX_RUN, WIDTH, PLAYER_W, PLAYER_H, overlaps, hurtBox } from '../src/sim/physics.js';
import { createSegment, stepSegment, solidAt } from '../src/sim/segment.js';
import { spikeBox, birdBox, boulderBox, bellBox } from '../src/sim/traps.js';

const HOLD = 6;
const ACTIONS = [];
for (const jump of [false, true]) for (const [left, right] of [[false, true], [false, false], [true, false]])
  ACTIONS.push({ left, right, jump });

// `grid` is the position rounding in px: coarse is fast, fine is thorough.
function keyFor(def, st, grid) {
  const p = st.player;
  let k = `${Math.round(p.x / grid)},${Math.round(p.y / grid)},${Math.round(p.vx * 4 / grid)},${Math.round(p.vy * 4 / grid)},`
    + `${p.grounded ? 1 : 0}${st.jumpHeld ? 1 : 0}${st.coyote}${st.buffer}${st.riding}`;
  for (const [i, d] of def.traps.entries()) {
    const t = st.traps[i];
    if (d.type === 'mover') k += `|${st.tick % d.period}`;
    else if (d.type === 'fakeFloor') k += `|${t.gone ? 'g' : t.t}`;
    else if (d.type === 'popSpike') k += `|${t.up ? 'u' : t.t}`;
    else if (d.type === 'swing') k += `|${st.tick % d.period}`;
    else if (d.type === 'blink') k += `|${(st.tick + d.start) % (d.on + d.off)}`;
    else if (d.type === 'boulder') k += `|${t.phase === 'gone' && !d.every ? 'g' : t.t}`;
    else if (d.type === 'bird') k += `|${t.phase}${t.t},${t.dive}${t.phase === 'hover' ? '' : `,${Math.round(t.tx / grid)},${Math.round(t.ty / grid)}`}`;
    else if (d.type === 'field') continue;
    else if (d.type === 'fallCeiling') k += `|${t.phase === 'idle' ? t.t : t.phase + t.y}`;
    else k += `|${t.hop}`;
  }
  return k;
}

const HURTS = {
  popSpike: (d, t) => t.up && spikeBox(d.x, d.y, d.w),
  fallCeiling: (d, t) => t.phase === 'falling' && { x: d.x * TILE, y: t.y, w: d.w * TILE, h: d.h * TILE },
  bird: (d, t) => t.phase === 'dive' && birdBox(t),
  boulder: (d, t) => t.phase === 'rolling' && boulderBox(t),
  swing: (d, t) => bellBox(t),
};
// Whether a step was too close for a person: within `margin` px of something deadly, landing with less than
// `margin` px of foot on the ledge, or jumping after already walking off it.
function tooClose(def, prev, st, margin) {
  const p = st.player, body = hurtBox(p), foot = Math.round((p.y + PLAYER_H) / TILE);
  if (st.events.includes('jump') && !prev.player.grounded) return true;
  const near = b => overlaps(body, { x: b.x - margin, y: b.y - margin / 2, w: b.w + margin * 2, h: b.h + margin });
  for (let x = 0; x < def.rows[0].length; x++) for (const y of [foot - 1, foot]) if (def.rows[y]?.[x] === '^' && near(spikeBox(x, y, 1))) return true;
  if (def.traps.some((d, i) => { const b = HURTS[d.type]?.(d, st.traps[i]); return b && near(b); })) return true;
  if (prev.player.grounded || !p.grounded) return false;
  let held = 0;
  const under = (x, w) => { held += Math.max(0, Math.min(p.x + PLAYER_W, x + w) - Math.max(p.x, x)); };
  for (const x of [Math.floor(p.x / TILE), Math.floor(p.x / TILE) + 1]) if (solidAt(def, st.traps, x, foot)) under(x * TILE, TILE);
  def.traps.forEach((d, i) => {
    const t = st.traps[i];
    if (d.type === 'mover' && st.riding >= 0) under(t.x, d.w * TILE);
    if (d.type === 'blink' && st.riding >= 0 && t.on) under(d.x * TILE, d.w * TILE);
    if (d.type === 'fallCeiling' && t.phase === 'landed' && Math.abs(t.y - p.y - PLAYER_H) < 1) under(d.x * TILE, d.w * TILE);
  });
  return held < margin;
}

// Plays a saved route and says whether it clears the screen with `margin` px to spare all the way.
export function isProof(def, inputs, { margin = 0, roll = 0 } = {}) {
  let st = createSegment(def, roll);
  for (const input of inputs) {
    const prev = st;
    st = stepSegment(def, st, input);
    if (st.status === 'playing' && margin > 0 && tooClose(def, prev, st, margin)) return false;
    if (st.status !== 'playing') break;
  }
  return st.status === 'cleared';
}

// Finds one input per tick that clears the segment, or null. `margin` above 0 plays like a person who needs
// that many pixels to spare; `roll` picks the birds' flight. `grid` rounds positions;
// a `weight` above 1 favours progress over the shortest route and searches far less.
// Only the last pass, fine and without a node limit, can call a segment impossible.
export function solve(def, options = {}) {
  return search(def, { grid: 4, weight: 1, maxNodes: 40000, ...options })
    ?? search(def, { grid: 4, weight: 2, maxNodes: 200000, ...options })
    ?? search(def, { grid: 2, weight: 2, maxNodes: Infinity, ...options });
}

// Fewest ticks still needed at full speed; never an overestimate.
function estimator(def) {
  const at = def.traps.findIndex(d => d.type === 'door');
  if (at < 0) return st => Math.max(0, Math.floor((WIDTH - PLAYER_W - st.player.x) / MAX_RUN) - HOLD);
  const door = def.traps[at], range = door.range * TILE;
  const stops = [door, ...door.hops].map(s => s.x * TILE);
  const last = stops.length - 1;
  // after[i]: travel still owed once the door leaves stop i.
  const after = Array(stops.length).fill(0);
  for (let i = last - 1; i >= 0; i--)
    after[i] = Math.max(0, Math.abs(stops[i + 1] - stops[i]) - range - (i + 1 < last ? range : TILE)) + after[i + 1];
  return st => {
    const { hop } = st.traps[at];
    const here = Math.max(0, Math.abs(st.player.x - stops[hop]) - (hop < last ? range : TILE));
    return Math.max(0, Math.floor((here + after[hop]) / MAX_RUN) - HOLD);
  };
}

function search(def, { grid, weight, maxNodes, maxTicks = 1200, budgetMs = Infinity, margin = 0, roll = 0, start = createSegment(def, roll) }) {
  const remaining = estimator(def), began = performance.now();
  let count = 0;
  const buckets = [];
  const push = node => (buckets[Math.max(node.st.tick + weight * remaining(node.st), floor)] ??= []).push(node);
  const seen = new Set();
  let floor = 0;
  push({ st: start, parent: null, action: null, ticks: 0 });
  for (; floor < buckets.length; floor++) {
    while (buckets[floor]?.length) {
      const node = buckets[floor].pop();
      if (++count > maxNodes) return null;
      if (count % 1024 === 0 && performance.now() - began > budgetMs) return null;
      if (node.st.status === 'cleared') return unwind(node);
      for (const action of ACTIONS) {
        let st = node.st, ticks = 0;
        let close = false;
        while (ticks < HOLD && st.status === 'playing' && !close) {
          const prev = st;
          st = stepSegment(def, st, action);
          ticks++;
          close = margin > 0 && st.status === 'playing' && tooClose(def, prev, st, margin);
        }
        if (close || st.status === 'dead' || st.tick > maxTicks) continue;
        const key = st.status === 'cleared' ? null : keyFor(def, st, grid);
        if (key !== null) {
          if (seen.has(key)) continue;
          seen.add(key);
        }
        push({ st, parent: node, action, ticks });
      }
    }
  }
  return null;
}

function unwind(node) {
  const runs = [];
  for (; node.parent; node = node.parent) runs.push(node);
  return runs.reverse().flatMap(n => Array(n.ticks).fill(n.action));
}
