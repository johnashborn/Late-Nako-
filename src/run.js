import { createRng } from './rng.js';
import { LEVELS } from './levels/index.js';
import { createSegment, stepSegment } from './sim/segment.js';

const TIERS = { normal: [1, 2], hard: [2, 3] };

export function buildLayout(seed, difficulty) {
  const rng = createRng(seed);
  const levelIndex = rng.int(LEVELS.length);
  const segments = LEVELS[levelIndex].slots.map(slot => {
    const choices = slot.variants.filter(v => TIERS[difficulty].includes(v.tier));
    return choices[rng.int(choices.length)].def;
  });
  return { levelIndex, segments };
}

const enter = (layout, segmentIndex, events) =>
  ({ segmentIndex, seg: createSegment(layout.segments[segmentIndex]), status: 'playing', events });

// `screen` is where to start: 0 for a new run, or the screen the player died on.
export function createRun(seed, difficulty, screen = 0) {
  return enter(buildLayout(seed, difficulty), screen, []);
}

export function stepRun(layout, run, input) {
  if (run.status !== 'playing') return run.events.length ? { ...run, events: [] } : run;
  const seg = stepSegment(layout.segments[run.segmentIndex], run.seg, input);
  if (seg.status === 'cleared') {
    if (run.segmentIndex < layout.segments.length - 1) return enter(layout, run.segmentIndex + 1, seg.events);
    return { ...run, seg, status: 'finished', events: seg.events };
  }
  return { ...run, seg, status: seg.status, events: seg.events };
}
