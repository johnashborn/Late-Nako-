import { WIDTH as W, HEIGHT as H } from './sim/physics.js';
import { ENTERS, CHARGES, DOOR_BACK, LAUGHS, SITS, spokenAt } from './outro.js';
import { fade } from './backdrop.js';
import { drawTeacher } from './teacher.js';
import { drawDoor, poly, box, INK } from './props.js';
import { clamp, ease, mix, oval, line, student, bubble } from './scene-kit.js';
import { DANGER } from './theme.js';

// The classroom scene, in world units. The doorway and the window are holes: the place the student came from
// must already be on the canvas and shows through them.

const FLOOR = 200, STAND = 218, DOORWAY = { x: 20, y: 84, w: 64, h: 116 }, WINDOW = { x: 394, y: 50, w: 68, h: 66 };
const STOPS = 140, SEAT = 202;

function paintRoom(c) {
  box(c, 0, 0, W, FLOOR, fade(c, 0, 0, 0, FLOOR, '#fdf5de', '#efdfb6'));
  box(c, 0, 150, W, 50, fade(c, 0, 150, 0, FLOOR, '#8cc09a', '#74a985'));
  box(c, 0, 147, W, 3.4, '#4f8763');
  for (let x = 18; x < W; x += 36) box(c, x, 151, 0.9, 46, '#4f876355');
  box(c, 0, 196, W, 5, '#f3e7c9');
  box(c, 0, FLOOR, W, H - FLOOR, fade(c, 0, FLOOR, 0, H, '#cdb68f', '#8d7253'));
  for (const y of [207, 219, 238]) box(c, 0, y, W, 0.9, '#7a5f4366');
  for (let i = -14; i <= 14; i++) line(c, '#7a5f4366', 0.9, [240 + i * 30, FLOOR], [240 + i * 62, H]);

  // The doorway, and the light that falls in.
  box(c, 13, 77, 78, 124, INK, [3, 3, 0, 0]);
  box(c, 14.4, 78.4, 75.2, 122, '#c98f56', [2, 2, 0, 0]);
  box(c, DOORWAY.x - 1.4, DOORWAY.y - 1.4, DOORWAY.w + 2.8, DOORWAY.h + 1.4, INK);
  c.clearRect(DOORWAY.x, DOORWAY.y, DOORWAY.w, DOORWAY.h);
  poly(c, '#fff6d24d', [20, FLOOR], [84, FLOOR], [128, H], [26, H]);
  box(c, 27, 62, 50, 12, INK, 2);
  box(c, 28.2, 63.2, 47.6, 9.6, '#ffffff', 1.4);
  // The window.
  box(c, WINDOW.x - 7, WINDOW.y - 7, WINDOW.w + 14, WINDOW.h + 14, INK, 2);
  box(c, WINDOW.x - 5.6, WINDOW.y - 5.6, WINDOW.w + 11.2, WINDOW.h + 11.2, '#c98f56', 1.4);
  c.clearRect(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);
  box(c, WINDOW.x + WINDOW.w / 2 - 1.6, WINDOW.y, 3.2, WINDOW.h, '#c98f56');
  box(c, WINDOW.x, WINDOW.y + 26, WINDOW.w, 3, '#c98f56');
  box(c, WINDOW.x - 10, WINDOW.y + WINDOW.h + 5, WINDOW.w + 20, 5, '#e8c48f', 1.4);

  // The board, with today's lesson.
  box(c, 112, 44, 226, 100, INK, 3);
  box(c, 113.6, 45.6, 222.8, 96.8, '#a8713f', 2);
  box(c, 118, 50, 214, 88, fade(c, 118, 50, 332, 138, '#2c5c4d', '#3a7462'));
  for (const [x, y, rx, ry] of [[160, 118, 34, 9], [286, 72, 30, 10], [236, 104, 40, 8]]) oval(c, x, y, rx, ry, '#ffffff0d');
  c.fillStyle = '#e9f3ea';
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.font = "600 11px Bahnschrift, 'Segoe UI', sans-serif";
  c.fillText('Lesson for today:', 130, 64);
  c.font = "700 27px Bahnschrift, 'Segoe UI', sans-serif";
  c.fillText('BE ON TIME', 130, 88);
  line(c, '#ffd86bcc', 2, [130, 105], [172, 103], [214, 106], [272, 103]);
  c.strokeStyle = '#e9f3ea';
  c.lineWidth = 1.6;
  c.beginPath(); c.arc(304, 90, 15, 0, 7); c.stroke();
  line(c, '#e9f3ea', 1.6, [295, 87], [304, 90], [304, 79]);
  box(c, 118, 141, 214, 4.4, '#c98f56', 1);
  for (const [x, colour] of [[150, '#ffffff'], [161, '#ffd86b'], [300, '#ffffff']]) box(c, x, 139.4, 8, 2, colour, 0.8);

  // The teacher's desk.
  box(c, 366, 158, 112, 9, INK, 2);
  box(c, 367.4, 159.4, 109.2, 6.2, '#c98f56', 1.4);
  box(c, 371, 166, 102, 44, INK, 1);
  box(c, 372.4, 166, 99.2, 42.6, '#a8713f', 0.6);
  box(c, 378, 172, 40, 30, '#94602f', 1);
  box(c, 424, 172, 40, 30, '#94602f', 1);
  [['#d9483b', 34], ['#2f7dc0', 30], ['#f0b13e', 32]].forEach(([colour, w], i) => { box(c, 428 + i, 152.6 - i * 5.4, w + 2, 6, INK, 1); box(c, 429 + i, 153.4 - i * 5.4, w, 4.4, colour, 0.6); });
  oval(c, 414, 152.6, 6.4, 6, INK);
  oval(c, 414, 152.6, 5.2, 4.8, '#e0483e');
  line(c, '#5d3a24', 1.4, [414, 148], [415.4, 144.6]);
  oval(c, 418, 145.6, 2.6, 1.4, '#5cae5a');
}

// Five past eight, and counting.
function drawClock(ctx, x, y, now, still) {
  oval(ctx, x, y, 15.4, 15.4, INK);
  oval(ctx, x, y, 14, 14, '#d9483b');
  oval(ctx, x, y, 11.6, 11.6, '#fffdf2');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; oval(ctx, x + Math.cos(a) * 9.6, y + Math.sin(a) * 9.6, 0.8, 0.8, INK); }
  for (const [part, len, width, colour] of [[(8 + 5 / 60) / 12, 5.6, 2.2, INK], [5 / 60, 8.4, 1.5, INK], [still ? 0.5 : Math.floor(now % 60) / 60, 8.8, 0.7, DANGER]]) {
    const a = part * Math.PI * 2 - Math.PI / 2;
    line(ctx, colour, width, [x, y], [x + Math.cos(a) * len, y + Math.sin(a) * len]);
  }
}

// ---- The class, seen from behind ----

const CLASS = [
  { x: 46, hair: '#241a18', skin: '#c98b5e', long: true },
  { x: 124, hair: '#1a1514', skin: '#b67a4e' },
  { x: 280, hair: '#33241f', skin: '#d8a274' },
  { x: 358, hair: '#1d1716', skin: '#c98b5e', long: true },
  { x: 436, hair: '#2a1d1a', skin: '#c08456' },
];

function chair(ctx, x) {
  box(ctx, x - 25, 254, 50, 24, INK, 5);
  box(ctx, x - 23.4, 255.6, 46.8, 24, '#c98f56', 4);
  box(ctx, x - 18, 260, 36, 4, '#a8713f', 1.6);
}

// `look`: 0 at the board, -1 to the left, 1 to the right.
function pupil(ctx, { x, hair, skin, long }, look, laughing, now) {
  const hop = laughing ? Math.abs(Math.sin(now * 13 + x)) * 4 : 0;
  ctx.save();
  ctx.translate(x, 240 - hop);
  if (look > 0) ctx.scale(-1, 1);
  if (long && look) { box(ctx, -8, -18, 32, 50, INK, 14); box(ctx, -6.6, -16.6, 29.2, 47, hair, 13); }
  box(ctx, -26, 18, 52, 40, INK, 13);
  box(ctx, -24.6, 19.4, 49.2, 40, '#ffffff', 12);
  box(ctx, -24.6, 19.4, 12, 40, '#cfdcec', [12, 0, 0, 0]);
  box(ctx, -6, 12, 12, 11, INK, 3);
  box(ctx, -4.6, 12, 9.2, 10, skin, 3);
  if (!look) for (const s of [-1, 1]) { oval(ctx, s * 21, 3, 4.6, 5.6, INK); oval(ctx, s * 21, 3, 3.3, 4.3, skin); }
  box(ctx, -22, -22, 44, 43, INK, 20);
  if (look) {
    box(ctx, -20.6, -20.6, 41.2, 40.2, skin, 18.8);
    // Hair over the top and the back of the head.
    box(ctx, -20.6, -20.6, 41.2, 17, hair, [18, 18, 8, 3]);
    box(ctx, 5, -18, 15.6, long ? 36 : 28, hair, [4, 14, 12, 8]);
    oval(ctx, 5.5, 5, 3.6, 4.6, skin);
    for (const ex of [-14, -4.5]) {
      if (laughing) line(ctx, '#1c1418', 1.8, [ex - 2.4, 3], [ex, 0.4], [ex + 2.4, 3]);
      else { box(ctx, ex - 2.2, -2.6, 4.4, 8, '#1c1418', 2.2); oval(ctx, ex - 0.6, -0.4, 1.1, 1.3, '#ffffff'); }
    }
    if (laughing) { box(ctx, -14, 8, 10, 7, '#5a2a22', [1.4, 1.4, 5, 5]); box(ctx, -12.6, 8, 7.2, 2, '#ffffff', 0.6); }
    else oval(ctx, -9.4, 11.6, 2, 2.4, '#5a2a22');
  } else {
    box(ctx, -20.6, -20.6, 41.2, 40.2, skin, 18.8);
    box(ctx, -20.6, -20.6, 41.2, long ? 50 : 34, hair, long ? [18.8, 18.8, 10, 10] : [18.8, 18.8, 14, 14]);
    line(ctx, '#ffffff1f', 3, [-11, -12], [-2, -16], [8, -15]);
  }
  ctx.restore();
}

// ---- The student and the teacher ----

function actor(t, now) {
  const run = clamp((t - ENTERS - 0.2) / 0.4), seat = clamp((t - SITS) / 0.9), walk = seat > 0 && seat < 1;
  if (t < ENTERS + 0.2) return { x: mix(-14, 50, (t - ENTERS) / 0.2), y: 203, size: 5.6, inside: false, pose: { stride: t * 15, speed: 1, time: now } };
  if (seat > 0) return { x: mix(STOPS, SEAT, seat * 1.3), y: mix(STAND, 322, seat), size: mix(6, 6.4, seat), inside: true, pose: { stride: walk ? t * 11 : 0, speed: walk ? 0.45 : 0, time: now, mouth: seat < 1 ? 'frown' : undefined } };
  const said = spokenAt(t), scolded = said?.who === 'teacher';
  return {
    x: mix(50, STOPS, ease(run)), y: mix(203, STAND, run), size: mix(5.6, 6, run), inside: true,
    turn: scolded ? -0.1 * said.open : run < 1 ? 0 : -0.1 * clamp(1 - (t - ENTERS - 0.6) / 0.25),
    pose: { stride: t * 15, speed: run < 1 ? 1 : 0, time: now, mouth: said?.who === 'student' ? 'open' : t > 2.1 ? 'frown' : undefined },
  };
}

function drops(ctx, x, y, now) {
  for (let i = 0; i < 3; i++) {
    const k = (now * 1.3 + i / 3) % 1;
    ctx.globalAlpha = 1 - k;
    const side = i === 1 ? 1 : -1, dx = side * (31 + k * 15), dy = -106 - Math.sin(k * 3) * 12 + k * 14;
    oval(ctx, x + dx, y + dy, 3.6, 4.8, INK);
    oval(ctx, x + dx, y + dy, 2.5, 3.7, '#7fd0ff');
  }
  ctx.globalAlpha = 1;
}

// Draws the scene `t` seconds in. At its end it stays as it is, behind the prize, and only breathes.
export function drawOutro(ctx, t, { layer, now, still }) {
  const said = spokenAt(t), scolding = said?.who === 'teacher', charge = clamp((t - CHARGES) / 0.5);
  // The camera moves in for the scolding, which also keeps the edges out of sight while it shakes.
  const near = 1 + (still ? 0 : 0.2 * (ease((t - CHARGES) / 0.5) - ease((t - SITS + 0.1) / 0.6))), about = [120, 140];
  const jolt = !still && scolding ? Math.max(0, 1 - (t - said.at) / 0.45) * 3 : 0, shake = [Math.sin(t * 95) * jolt, Math.sin(t * 77) * jolt];
  const seen = (x, y) => [about[0] + (x - about[0]) * near, about[1] + (y - about[1]) * near];

  ctx.save();
  ctx.translate(about[0] + shake[0], about[1] + shake[1]);
  ctx.scale(near, near);
  ctx.translate(-about[0], -about[1]);

  const who = t >= ENTERS ? actor(t, now) : null;
  ctx.save();
  ctx.beginPath(); ctx.rect(DOORWAY.x, DOORWAY.y, DOORWAY.w, DOORWAY.h + 3); ctx.clip();
  if (who && !who.inside) student(ctx, who.x, who.y, who.size, who.pose);
  if (t >= DOOR_BACK) {
    // The door that ran away. As soon as the teacher looks, it is only a door.
    const back = clamp((t - DOOR_BACK) / 0.6), awake = t < 7.25;
    ctx.translate(mix(-24, 52, still ? 1 : ease(back)), FLOOR);
    ctx.scale(3.4, 3.4);
    drawDoor(ctx, -8, -32, awake, back < 1 && !still ? t : 0);
  }
  ctx.restore();
  ctx.drawImage(layer('classroom', paintRoom), 0, 0, W, H);
  ctx.fillStyle = INK;
  ctx.font = "700 7.4px Bahnschrift, 'Segoe UI', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ROOM 101', 52, 68.4);
  drawClock(ctx, 364, 66, now, still);

  // The teacher sees everything from the start, and holds the ruler to the board until it is too much.
  const x = mix(384, 266, charge), angry = t >= 3.3, walking = charge > 0 && charge < 1, raise = !angry ? 1 : scolding ? 0.95 : t > SITS ? 0 : 0.35;
  oval(ctx, x, STAND, 26, 3.6, '#2a1c1040');
  if (walking && !still) for (let i = 0; i < 4; i++) { const k = (t * 3 + i / 4) % 1; ctx.globalAlpha = (1 - k) * 0.6; oval(ctx, x + 20 + k * 40, STAND - 3 - k * 8, 3 + k * 7, 2.6 + k * 5, '#f3ead6'); }
  ctx.globalAlpha = 1;
  if (angry && t < SITS && !still) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const k = (now * 1.6 + i / 2) % 1; ctx.globalAlpha = (1 - k) * 0.85; oval(ctx, x + s * (20 + k * 18), STAND - 112 - k * 14, 3 + k * 5, 2.4 + k * 4, '#ffffff'); }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(x, STAND);
  ctx.scale(-5.7, 5.7);
  drawTeacher(ctx, { stride: t * 17, speed: walking ? 1 : 0, time: now, angry, talk: scolding, raise });
  ctx.restore();

  const behind = t >= SITS + 0.25;
  if (!behind) chair(ctx, SEAT);
  if (who?.inside) {
    if (t < SITS) oval(ctx, who.x, who.y, 28, 3.6, '#2a1c1040');
    if (t > ENTERS + 0.4 && t < ENTERS + 1 && !still) for (let i = 0; i < 4; i++) { const k = (t - ENTERS - 0.4) / 0.6; ctx.globalAlpha = (1 - k) * 0.7; oval(ctx, who.x + 18 + i * 7 + k * 16, STAND - 3 - k * (4 + i * 3), 3 + k * 6, 2.4 + k * 5, '#f3ead6'); }
    ctx.globalAlpha = 1;
    student(ctx, who.x, who.y, who.size, who.pose, who.turn);
    if (scolding && !still) drops(ctx, who.x, who.y, now);
  }
  if (behind) chair(ctx, SEAT);

  const laughing = t >= LAUGHS && t < SITS + 0.7;
  CLASS.forEach((p, i) => {
    const watching = t > ENTERS + 0.35 + (i % 3) * 0.12 && t < SITS + 0.8 + (i % 2) * 0.15;
    chair(ctx, p.x);
    pupil(ctx, p, watching ? Math.sign((who?.x ?? STOPS) - p.x) || 1 : 0, laughing && !still, now);
  });
  if (laughing) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.lineJoin = 'round';
    ctx.font = "700 14px Bahnschrift, 'Segoe UI', sans-serif";
    for (const i of [0, 3, 4]) {
      const k = still ? 0.4 : (now * 1.1 + i * 0.29) % 1, at = [CLASS[i].x + 8, 208 - k * 16];
      ctx.globalAlpha = Math.min(1, Math.sin(k * Math.PI) * 1.6);
      ctx.strokeText('HA HA', ...at);
      ctx.fillText('HA HA', ...at);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  if (!said) return;
  const wobble = still ? 1 : said.open + Math.sin(t * (scolding ? 50 : 30)) * (scolding ? 0.016 : 0.008) * said.open;
  if (scolding) {
    const [hx] = seen(x, 0);
    bubble(ctx, { x: half => Math.min(W - 8 - half, hx + 62), y: 56, tip: [hx + 8, 84], size: wobble, text: said.text.toUpperCase(), letters: 25 });
  } else {
    const [hx] = seen(who.x, 0);
    bubble(ctx, { x: () => hx + 20, y: 64, tip: [hx + 14, 104], size: wobble, text: said.text.toUpperCase(), colour: INK, letters: 17 });
  }
}
