import { PLACES } from './place.js';

// Timing of the opening scene, without any drawing: bedroom, street, then the chosen place.
export const WAKE_ENDS = 3, STREET_ENDS = 5.6, INTRO_SECONDS = 8;
/** When the student sits up, and when they dash out. */
export const WAKES = 1.35, LEAVES = 2.4;
export const INTRO_SOUNDS = [[0.2, 'alarm'], [0.85, 'alarm'], [WAKES, 'gasp'], [LEAVES, 'dash'], [STREET_ENDS + 0.1, 'bell'], [STREET_ENDS + 0.95, 'door'], [STREET_ENDS + 1.35, 'dash']];

export const startIntro = () => ({ t: 0, released: false, done: false, sounds: [] });

// `jump` skips the scene, but only after it was let go once: the same button chose the place.
export function stepIntro(intro, seconds, jump) {
  const t = intro.t + Math.min(seconds, 0.1);
  return {
    t,
    released: intro.released || !jump,
    done: t >= INTRO_SECONDS || (jump && intro.released),
    sounds: INTRO_SOUNDS.filter(([at]) => at >= intro.t && at < t).map(([, name]) => name),
  };
}

export function introCaption(t, level) {
  if (t < WAKES) return '7:55 in the morning. Class starts at 8:00.';
  if (t < WAKE_ENDS) return 'Five minutes left!';
  if (t < STREET_ENDS) return 'No time for breakfast.';
  return `${PLACES[level]}: the classroom door is running away!`;
}
