import { createRng } from './rng.js';
import { LEVELS } from './levels/index.js';
import { createSegment, stepSegment } from './sim/segment.js';

const TIERS = { normal: [1, 2], hard: [2, 3], extreme: [4] };

// `level` is the place the player chose, or null to let the seed pick it.
export function buildLayout(seed, difficulty, level = null) {
  const rng = createRng(seed);
  const drawn = rng.int(LEVELS.length), levelIndex = level ?? drawn;
  const { slots, extreme } = LEVELS[levelIndex];
  const segments = (difficulty === 'extreme' ? extreme : slots).map(slot => {
    const choices = slot.variants.filter(v => TIERS[difficulty].includes(v.tier));
    return choices[rng.int(choices.length)].def;
  });
  return { levelIndex, segments };
}

// Birds fly differently on every screen and every attempt, but a refresh repeats the same flight.
const flightFor = (seed, segmentIndex, attempt) => createRng(seed + segmentIndex * 7919 + attempt * 104729).int(1000);
const enter = (layout, segmentIndex, events, { seed, attempt }) =>
  ({ segmentIndex, seg: createSegment(layout.segments[segmentIndex], flightFor(seed, segmentIndex, attempt)), status: 'playing', events, seed, attempt });

// `screen` is where to start: 0 for a new run, or the screen the player died on. `attempt` counts deaths so far.
export function createRun(seed, difficulty, screen = 0, level = null, attempt = 0) {
  return enter(buildLayout(seed, difficulty, level), screen, [], { seed, attempt });
}

export function stepRun(layout, run, input) {
  if (run.status !== 'playing') return run.events.length ? { ...run, events: [] } : run;
  const seg = stepSegment(layout.segments[run.segmentIndex], run.seg, input);
  if (seg.status === 'cleared') {
    if (run.segmentIndex < layout.segments.length - 1) return enter(layout, run.segmentIndex + 1, seg.events, run);
    return { ...run, seg, status: 'finished', events: seg.events };
  }
  return { ...run, seg, status: seg.status, events: seg.events };
}
