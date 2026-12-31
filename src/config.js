export const STAKES = [5, 10];
export const START_LIVES = 3;
export const SCREENS = 8; // per level
export const TICK_RATE = 60;
export const TILE = 16;
export const COLS = 30;
export const ROWS = 17;

// Prize in pesos, indexed by lives left at the finish.
const PRIZES = {
  5: [0, 5, 10, 20],
  10: [0, 10, 20, 40],
};

export function prizeFor(stake, livesLeft) {
  const row = PRIZES[stake];
  if (!row) throw new RangeError(`Unknown stake: ${stake}`);
  return row[livesLeft] ?? 0;
}
