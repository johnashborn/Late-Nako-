// node tools/prove.js: finds a winning route for every Extreme screen, version and flight, for a player who
// needs MARGIN px to spare, and saves them for the tests to replay. Run it after editing an Extreme screen.
// Routes that still work are kept, so it only spends time on what changed.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../src/levels/index.js';
import { solve, isProof } from './solve.js';

export const MARGIN = 3;
const FILE = new URL('../tests/extreme-routes.json', import.meta.url);

// One letter per held direction, a capital while jump is held, then the number of ticks: r12R20n5.
export const pack = inputs => inputs.map(i => { const c = i.left ? 'l' : i.right ? 'r' : 'n'; return i.jump ? c.toUpperCase() : c; }).join('').replace(/(.)\1*/g, (run, c) => c + run.length);
export const unpack = text => [...text.matchAll(/([a-z])(\d+)/gi)].flatMap(([, c, n]) =>
  Array(Number(n)).fill({ left: c.toLowerCase() === 'l', right: c.toLowerCase() === 'r', jump: c < 'a' }));

export function cases() {
  return LEVELS.flatMap((level, n) => level.extreme.flatMap((slot, s) => slot.variants.flatMap(({ def }, v) =>
    Array.from({ length: def.traps.find(t => t.type === 'bird')?.flights.length ?? 1 }, (_, roll) => ({ key: `${n + 1}.${s + 1}.${v + 1}.${roll + 1}`, n, s, v, roll })))));
}
export const loadRoutes = () => JSON.parse(readFileSync(FILE, 'utf8'));
const defOf = ({ n, s, v }) => LEVELS[n].extreme[s].variants[v].def;

function find(job) {
  const options = { margin: MARGIN, roll: job.roll };
  return solve(defOf(job), { ...options, maxNodes: 60000, budgetMs: 2500 })
    ?? solve(defOf(job), { ...options, weight: 3, maxTicks: 3000, maxNodes: 300000, budgetMs: 15000 });
}

async function main() {
  let old = {};
  try { old = loadRoutes(); } catch { /* first run */ }
  const routes = {}, jobs = [], failed = [];
  for (const job of cases()) {
    if (old[job.key] && isProof(defOf(job), unpack(old[job.key]), { margin: MARGIN, roll: job.roll })) routes[job.key] = old[job.key];
    else jobs.push(job);
  }
  console.log(`${Object.keys(routes).length} routes still work, ${jobs.length} to find`);
  await Promise.all(Array.from({ length: Math.min(jobs.length, Math.max(1, availableParallelism() - 2)) }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url));
    const next = () => (jobs.length ? worker.postMessage(jobs.shift()) : worker.terminate().then(resolve));
    worker.on('error', reject);
    worker.on('message', ({ key, route }) => { if (route) routes[key] = route; else failed.push(key); next(); });
    next();
  })));
  writeFileSync(FILE, `${JSON.stringify(Object.fromEntries(cases().filter(c => routes[c.key]).map(c => [c.key, routes[c.key]])), null, 1)}\n`);
  console.log(failed.length ? `No route (place.screen.version.flight): ${failed.sort().join(' ')}` : 'Every Extreme screen can be beaten.');
  process.exitCode = failed.length ? 1 : 0;
}

if (!isMainThread) parentPort.on('message', job => { const r = find(job); parentPort.postMessage({ key: job.key, route: r && pack(r) }); });
else if (process.argv[1]?.endsWith('prove.js')) await main();
