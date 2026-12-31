import { PLACES } from './place.js';

// Timing of the opening scene, without any drawing. It is one unbroken shot: the camera follows the student
// from the bedroom down the street into the chosen place, then pulls back until it shows the first screen.
export const INTRO_SECONDS = 9.1;
/** When the student sits up and dashes out, and when their song starts. */
export const WAKES = 1.35, LEAVES = 2.4, MUSIC_FROM = 2.8;
export const CAMERA_FROM = 2.5, CAMERA_UNTIL = 6.2;
export const DOOR_WAKES = 6.1, DOOR_FLEES = 6.5, ZOOM_FROM = 7.9;

/** How far along the camera is, in world units: the room is 0 to 480, then a wall, the street and the place. */
export const STREET_AT = 504, GATE_AT = STREET_AT + 960, CAMERA_END = GATE_AT + 200;
/** Where the student stands on the picture when the camera stops, and how many times larger than in the game. */
export const STAND = { x: 150, y: 225, size: 6.6 };

export const INTRO_SOUNDS = [[0.2, 'alarm'], [0.85, 'alarm'], [WAKES, 'gasp'], [LEAVES, 'dash'], [5.7, 'bell'], [DOOR_FLEES, 'door'], [ZOOM_FROM, 'dash']];

// What the student says. `say` is spelled for an English voice, which would read "na ko" letter by letter.
export const introLines = level => [
  { at: 1.5, text: 'Hala! Late na ko!', say: 'Holla, late nah co!' },
  { at: 4.35, text: `${PLACES[level]}! Dali!`, say: `${PLACES[level]}, dolly!` },
  { at: 6.6, text: 'Hoy! Hulat!', say: 'Hoy, who lot!' },
];

const SHOWN = 1.45, POP = 0.12;
/** The speech bubble at `t`: its words, and how far open it is, from 0 to 1. */
export function bubbleAt(t, level) {
  const line = introLines(level).find(({ at }) => t >= at && t < Math.min(at + SHOWN, ZOOM_FROM));
  return line ? { text: line.text, open: Math.min(1, (t - line.at) / POP, (Math.min(line.at + SHOWN, ZOOM_FROM) - t) / POP) } : null;
}

export const startIntro = () => ({ t: 0, released: false, done: false, sounds: [], lines: [] });

// `jump` skips the scene, but only after it was let go once: the same button chose the place.
export function stepIntro(intro, seconds, jump) {
  const t = intro.t + Math.min(seconds, 0.1), now = at => at >= intro.t && at < t;
  return {
    t,
    released: intro.released || !jump,
    done: t >= INTRO_SECONDS || (jump && intro.released),
    sounds: INTRO_SOUNDS.filter(([at]) => now(at)).map(([, name]) => name),
    lines: introLines(0).flatMap(({ at }, i) => (now(at) ? [i] : [])),
  };
}

export function introCaption(t, level) {
  if (t < WAKES) return '7:55 in the morning. Class starts at 8:00.';
  if (t < CAMERA_FROM + 0.5) return 'Five minutes left!';
  if (t < DOOR_WAKES) return `No time for breakfast. Off to ${PLACES[level]}!`;
  return `${PLACES[level]}: the classroom door is running away!`;
}

const SPEED_UP = 0.4, SLOW_DOWN = 0.6, TOP_SPEED = CAMERA_END / (CAMERA_UNTIL - CAMERA_FROM - (SPEED_UP + SLOW_DOWN) / 2);
/** The camera's position: it gathers speed, runs along with the student, and slows to a stop. */
export function cameraAt(t) {
  const u = t - CAMERA_FROM, left = CAMERA_UNTIL - t;
  if (u <= 0) return 0;
  if (left <= 0) return CAMERA_END;
  if (u < SPEED_UP) return (TOP_SPEED * u * u) / (2 * SPEED_UP);
  if (left < SLOW_DOWN) return CAMERA_END - (TOP_SPEED * left * left) / (2 * SLOW_DOWN);
  return TOP_SPEED * (u - SPEED_UP / 2);
}
/** 0 standing still, 1 at full speed. */
export const cameraSpeed = t => Math.max(0, Math.min(1, (t - CAMERA_FROM) / SPEED_UP, (CAMERA_UNTIL - t) / SLOW_DOWN));

/** The pull-back: draw the first screen `size` times larger around (x, y). The student at (feetX, feetY) starts out at STAND. */
export function zoomAt(t, feetX, feetY) {
  const k = Math.max(0, Math.min(1, (t - ZOOM_FROM) / (INTRO_SECONDS - ZOOM_FROM))), eased = k * k * (3 - 2 * k);
  const around = (feet, stand) => (STAND.size * feet - stand) / (STAND.size - 1);
  return { size: STAND.size ** (1 - eased), x: around(feetX, STAND.x), y: around(feetY, STAND.y) };
}
