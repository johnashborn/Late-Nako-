import { startScene, stepScene, openAt } from './scene.js';

// Timing of the classroom scene, without any drawing. It plays after the win has already been recorded.
export const OUTRO_SECONDS = 9.8;
/** When the camera is through the door, the student runs in, the teacher charges, the door comes back, and the student sits down. */
export const INSIDE = 0.45, ENTERS = 1.5, CHARGES = 3.5, DOOR_BACK = 5.9, LAUGHS = 7.6, SITS = 8.5;

export const OUTRO_SOUNDS = [[0.05, 'dash'], [0.7, 'bell'], [ENTERS, 'dash'], [2.05, 'land'], [2.2, 'gasp'], [CHARGES + 0.1, 'slam'], [CHARGES + 0.4, 'slam'], [4.1, 'scold'], [DOOR_BACK, 'door'], [7.3, 'scold'], [LAUGHS, 'laugh']];

export const OUTRO_LINES = [
  { who: 'student', at: 2.2, until: 3.4, text: "Maayong buntag,\nMa'am!" },
  { who: 'teacher', at: 4.1, until: 5.7, text: 'Late na sad ka!' },
  { who: 'student', at: 5.8, until: 7.2, text: "Nidagan ang\npultahan, Ma'am!" },
  { who: 'teacher', at: 7.3, until: 8.5, text: 'Lingkod!' },
];
/** The speech bubble at `t`: who speaks, the words, and how far it is open. */
export function spokenAt(t) {
  const said = OUTRO_LINES.find(({ at, until }) => t >= at && t < until);
  return said ? { ...said, open: openAt(t, said.at, said.until) } : null;
}

/** `level` is the place the student came from, which is still outside the door. */
export const startOutro = level => ({ ...startScene(), level });
export const stepOutro = (outro, seconds, jump) => stepScene(outro, seconds, jump, { length: OUTRO_SECONDS, sounds: OUTRO_SOUNDS });

export function outroCaption(t) {
  if (t < ENTERS) return '8:05 in the morning. Class has already started.';
  if (t < CHARGES) return 'Only five minutes late. Maybe nobody noticed.';
  if (t < DOOR_BACK) return 'The teacher noticed.';
  if (t < SITS) return 'It really did run away.';
  return 'Late, but in class!';
}
