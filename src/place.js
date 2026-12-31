import { LEVELS } from './levels/index.js';

// What the player can pick, in the order shown. The last one leaves it to chance.
export const PLACES = [...LEVELS.map(l => l.name), 'Surprise me'];

export function movePlace(at, dir) {
  const step = dir === 'left' || dir === 'up' ? PLACES.length - 1 : 1;
  return (at + step) % PLACES.length;
}

// The level behind a choice, or null for a surprise.
export const levelOf = at => (at < LEVELS.length ? at : null);
