import { TICK_RATE } from './config.js';

const two = n => String(n).padStart(2, '0');

// 'YYYY-MM-DD' in local time, the form a date picker uses.
export function dayKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

export function dayRange(key) {
  const [y, m, d] = key.split('-').map(Number);
  return [new Date(y, m - 1, d).getTime(), new Date(y, m - 1, d + 1).getTime()];
}

export function formatTime(ticks) {
  const seconds = Math.floor(ticks / TICK_RATE);
  return `${Math.floor(seconds / 60)}:${two(seconds % 60)}`;
}

const ofDay = (ledger, since, until) =>
  ledger.filter(e => !e.voided && e.name && Number.isFinite(e.ticks) && e.at >= since && e.at < until);

// Finishers by lives left, then time. Everyone else by screen reached, then time.
const better = (a, b) => b.livesLeft - a.livesLeft
  || (a.livesLeft > 0 ? 0 : b.screen - a.screen)
  || a.ticks - b.ticks || a.at - b.at || a.id - b.id;

// Hiding applies to the name for the whole day, also when it is used again later.
export function leaderboard(ledger, since, until) {
  const seen = new Set(hiddenNames(ledger, since, until));
  return ofDay(ledger, since, until).sort(better)
    .filter(e => !seen.has(e.name) && seen.add(e.name))
    .map((e, i) => ({ ...e, rank: i + 1 }));
}

export const hiddenNames = (ledger, since, until) =>
  [...new Set(ofDay(ledger, since, until).filter(e => e.hidden).map(e => e.name))];
