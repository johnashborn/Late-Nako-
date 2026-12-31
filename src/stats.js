import { summary } from './session.js';

export const runsBetween = (ledger, since, until) => ledger.filter(e => e.at >= since && e.at < until);

export const formatHour = hour => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;

// Everything the dashboard shows for one set of runs. Voided runs count for nothing.
export function dayStats(runs) {
  const counted = runs.filter(e => !e.voided);
  const outcomes = [3, 2, 1, 0].map(lives => ({ lives, count: counted.filter(e => e.livesLeft === lives).length }));

  const played = counted.map(e => new Date(e.at).getHours());
  const hours = [];
  if (played.length) for (let hour = Math.min(...played); hour <= Math.max(...played); hour++)
    hours.push({ hour, count: played.filter(h => h === hour).length });

  const places = new Map();
  for (const e of counted) for (const screen of e.deaths ?? []) {
    const key = `${e.level}:${screen}`, place = places.get(key) ?? { level: e.level, screen, deaths: 0 };
    place.deaths++;
    places.set(key, place);
  }
  const killers = [...places.values()].sort((a, b) => b.deaths - a.deaths || a.level - b.level || a.screen - b.screen).slice(0, 5);
  return { ...summary(counted), outcomes, hours, killers };
}
