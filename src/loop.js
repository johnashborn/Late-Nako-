import { TICK_RATE } from './config.js';

const STEP = 1000 / TICK_RATE;
const MAX_TICKS = 5;

// Turns real time into whole simulation ticks. After a long stall the lost time is dropped.
export function advance(accumulatorMs, elapsedMs) {
  const total = accumulatorMs + elapsedMs;
  const due = Math.floor(total / STEP + 1e-9);
  return { ticks: Math.min(due, MAX_TICKS), accumulatorMs: Math.max(0, total - due * STEP) };
}
