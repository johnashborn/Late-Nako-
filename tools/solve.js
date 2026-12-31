import { TILE } from '../src/config.js';
import { MAX_RUN, WIDTH, PLAYER_W } from '../src/sim/physics.js';
import { createSegment, stepSegment } from '../src/sim/segment.js';

const HOLD = 6;
const ACTIONS = [];
for (const jump of [false, true]) for (const [left, right] of [[false, true], [false, false], [true, false]])
  ACTIONS.push({ left, right, jump });

// `grid` is the position rounding in px: coarse is fast, fine is thorough.
function keyFor(def, st, grid) {
  const p = st.player;
  let k = `${Math.round(p.x / grid)},${Math.round(p.y / grid)},${Math.round(p.vx * 4 / grid)},${Math.round(p.vy * 4 / grid)},`
    + `${p.grounded ? 1 : 0}${st.jumpHeld ? 1 : 0}${st.coyote}${st.buffer}${st.riding}`;
  def.traps.forEach((d, i) => {
    const t = st.traps[i];
    if (d.type === 'mover') k += `|${st.tick % d.period}`;
    else if (d.type === 'fakeFloor') k += `|${t.gone ? 'g' : t.t}`;
    else if (d.type === 'popSpike') k += `|${t.up ? 'u' : t.t}`;
    else if (d.type === 'fallCeiling') k += `|${t.phase === 'idle' ? t.t : t.phase + t.y}`;
    else k += `|${t.hop}`;
  });
  return k;
}

// Finds one input per tick that clears the segment, or null. `grid` rounds positions;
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

function search(def, { grid, weight, maxNodes, maxTicks = 1200, budgetMs = Infinity, start = createSegment(def) }) {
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
        while (ticks < HOLD && st.status === 'playing') { st = stepSegment(def, st, action); ticks++; }
        if (st.status === 'dead' || st.tick > maxTicks) continue;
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
