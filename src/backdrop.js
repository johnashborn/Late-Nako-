import { WIDTH as W, HEIGHT as H } from './sim/physics.js';
import { createRng } from './rng.js';
import { PALETTES } from './theme.js';

// Scenery for each level in world units. Everything here is painted once and cached by the caller;
// what moves is in ambience.js. Shapes near the ground stay rounded so nothing looks like a trap.

const SUN = { x: 376, y: 84 };
export const FLAG = { x: 122, y: 88 };

export function fade(c, x0, y0, x1, y1, ...stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}
export function glow(c, x, y, r, ...stops) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}
const box = (c, x, y, w, h, fill, r = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const shape = (c, fill, ...points) => { c.fillStyle = fill; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const oval = (c, x, y, rx, ry, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const between = (rng, a, b) => a + (b - a) * rng.int(1000) / 1000;

// A leafy crown: dark clumps first, then lit ones nearer the sun.
function crown(c, x, y, rx, ry, tones, rng) {
  tones.forEach((tone, t) => {
    const n = [16, 13, 9][t], shift = t * 0.16, size = [0.46, 0.34, 0.2][t];
    for (let i = 0; i < n; i++) {
      const a = between(rng, 0, 6.28), d = Math.sqrt(between(rng, 0, 1)) * (1 - t * 0.12);
      oval(c, x + Math.cos(a) * rx * d * 0.8 + rx * shift, y + Math.sin(a) * ry * d * 0.72 - ry * shift, rx * size, ry * size, tone);
    }
  });
}
export function tree(c, x, base, h, tones, rng, spread = 0.62) {
  c.strokeStyle = '#6b5247';
  c.lineCap = 'round';
  for (const [dx, top, width] of [[0, 0.75, h * 0.075], [-h * 0.2, 0.72, h * 0.04], [h * 0.2, 0.74, h * 0.04]]) {
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, base);
    c.quadraticCurveTo(x, base - h * 0.4, x + dx, base - h * top);
    c.stroke();
  }
  crown(c, x, base - h * 0.78, h * spread, h * 0.34, tones, rng);
}
function treeLine(c, base, size, tones, rng) {
  for (let x = -8; x < W + size; x += size * 0.9) crown(c, x + rng.int(6), base - size * 0.32, size * between(rng, 0.55, 0.8), size * between(rng, 0.4, 0.62), tones, rng);
}

export function palm(c, x, base, h, trunk, leaf, lit) {
  const tx = x + h * 0.16, ty = base - h;
  c.lineCap = 'round';
  c.strokeStyle = trunk;
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(x, base);
  c.quadraticCurveTo(x + 1, base - h * 0.6, tx, ty);
  c.stroke();
  for (const [dx, dy, tone] of [[-19, 9, leaf], [19, 10, leaf], [-21, 1, leaf], [21, 2, leaf], [-10, 15, leaf], [11, 15, leaf], [-15, -7, lit], [16, -6, lit], [-4, -11, lit], [6, -11, lit]]) {
    const mx = tx + dx * 0.5, my = ty + dy * 0.3 - 7, ex = tx + dx, ey = ty + dy;
    c.strokeStyle = tone;
    c.lineWidth = 0.7;
    c.beginPath();
    for (let t = 0.12; t <= 1; t += 0.08) {
      const px = (1 - t) ** 2 * tx + 2 * t * (1 - t) * mx + t * t * ex, py = (1 - t) ** 2 * ty + 2 * t * (1 - t) * my + t * t * ey;
      const len = 5.5 * Math.sin(Math.PI * (0.12 + t * 0.82));
      c.moveTo(px, py);
      c.lineTo(px + Math.sign(dx) * len * 0.35, py + len);
    }
    c.stroke();
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(mx, my, ex, ey);
    c.stroke();
  }
}

function ridge(c, base, height, colour, rng) {
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(0, H);
  c.lineTo(0, base);
  for (let x = 0; x < W; x += 60) c.quadraticCurveTo(x + 30, base - height * between(rng, 0.5, 1.6), x + 60, base - height * between(rng, 0, 0.4));
  c.lineTo(W, H);
  c.fill();
}

// A school block with open corridors, railings and doors on every floor.
function schoolBlock(c, x, y, bays, floors, rng) {
  const bay = 18, fh = 27, w = bays * bay + 6, h = floors * fh;
  box(c, x, y, w, h + 40, fade(c, x, 0, x + w, 0, '#d9c49c', '#f7e9c9'));
  for (let f = 0; f < floors; f++) {
    const top = y + f * fh;
    for (let b = 0; b < bays; b++) {
      const bx = x + 5 + b * bay;
      box(c, bx, top + 5, bay - 4, fh - 6, fade(c, 0, top + 5, 0, top + fh, '#4d6f86', '#7fa3b1'), 1);
      if ((b + f) % 3 === 1) {
        box(c, bx + 3.5, top + 9, 7, fh - 10, '#9c5b3b', 0.6);
        box(c, bx + 4.5, top + 10.5, 5, 5, '#ffe2a0', 0.4);
      } else {
        const lit = rng.int(4) === 0;
        box(c, bx + 2, top + 9, 10, 9, lit ? '#ffe6a6' : '#bfe3ea', 0.6);
        shape(c, '#ffffff66', [bx + 3, top + 18], [bx + 7, top + 9], [bx + 9.5, top + 9], [bx + 5.5, top + 18]);
        box(c, bx + 6.7, top + 9, 0.7, 9, '#f7eed8');
      }
      // Shade from the slab above, then the railing.
      box(c, bx, top + 5, bay - 4, 3.4, '#1d364a55');
      for (let r = 0; r < 7; r++) box(c, bx + 0.6 + r * 2, top + fh - 8, 0.8, 7, '#fdf5e0');
      box(c, bx - 0.5, top + fh - 8.6, bay - 3, 1.3, '#fffaf0', 0.5);
      box(c, bx + bay - 4, top + 2, 4, fh - 2, fade(c, bx + bay - 4, 0, bx + bay, 0, '#fff6df', '#dcc8a1'));
    }
    box(c, x - 2, top + fh - 1.5, w + 4, 3, '#fff4da');
    box(c, x - 2, top + fh + 1.2, w + 4, 0.8, '#a98f6a66');
  }
  roof(c, x - 7, y + 2, w + 14, 17);
  return w;
}
function roof(c, x, y, w, h) {
  shape(c, fade(c, 0, y - h, 0, y, '#e8805a', '#b84a35'), [x, y], [x + h * 0.9, y - h], [x + w - h * 0.9, y - h], [x + w, y]);
  c.strokeStyle = '#8c332833';
  c.lineWidth = 0.7;
  c.beginPath();
  for (let i = 5; i < w - 2; i += 5) { const lean = (i / w - 0.5) * h * 1.5; c.moveTo(x + i, y); c.lineTo(x + i - lean, y - h); }
  c.stroke();
  box(c, x + h * 0.9 - 2, y - h - 1.2, w - h * 1.8 + 4, 2, '#f29a72', 1);
  box(c, x - 1, y - 1, w + 2, 2.4, '#8f3a2c', 1);
  box(c, x + 6, y + 1.4, w - 12, 3.4, '#5a3a2a40');
}

function campus(c, p, rng) {
  ridge(c, 172, 22, '#94c9dc', rng);
  ridge(c, 184, 14, '#84bfc2', rng);
  treeLine(c, 204, 26, ['#5fa58c', '#77b896', '#93cba0'], rng);
  schoolBlock(c, -16, 122, 7, 3, rng);
  schoolBlock(c, 354, 124, 7, 3, rng);
  schoolBlock(c, 158, 100, 9, 4, rng);
  // Front porch with the clock everyone is running from.
  roof(c, 200, 102, 84, 8);
  shape(c, fade(c, 0, 66, 0, 98, '#fff8e6', '#e7d3a9'), [206, 99], [242, 70], [278, 99]);
  shape(c, '#c9553c', [200, 100], [242, 66], [284, 100], [276, 100], [242, 73], [208, 100]);
  oval(c, 242, 89, 7.6, 7.6, '#8f3a2c');
  oval(c, 242, 89, 6.5, 6.5, '#fffdf4');
  c.strokeStyle = '#2b3550';
  c.lineCap = 'round';
  for (const [a, len, width] of [[-2.62 + Math.PI / 2, 3.4, 1.1], [0.35, 5, 0.8]]) {
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(242, 89);
    c.lineTo(242 + Math.cos(a) * len, 89 + Math.sin(a) * len);
    c.stroke();
  }
  // The flag on this pole is in ambience.js because it moves.
  box(c, FLAG.x - 0.7, FLAG.y - 3, 1.4, 216 - FLAG.y, fade(c, FLAG.x - 0.7, 0, FLAG.x + 0.7, 0, '#ffffff', '#a9b4bf'));
  oval(c, FLAG.x, FLAG.y - 4, 1.6, 1.6, '#ffd35c');
  const leaves = ['#2f7d54', '#4da262', '#8ccc6c'];
  tree(c, 24, 214, 84, leaves, rng);
  tree(c, 146, 214, 64, leaves, rng);
  tree(c, 344, 214, 70, leaves, rng);
  tree(c, 462, 214, 88, leaves, rng);
  for (let x = 0; x < W; x += 13) crown(c, x + 4, 208, 11, 7, ['#2c7050', '#43945a', '#6fb765'], rng);
  box(c, 0, 210, W, 70, fade(c, 0, 210, 0, H, '#3f8a58', '#2a5a55'));
}

function mound(c, x, base, s, h, light, dark, rng) {
  c.save();
  c.beginPath();
  c.moveTo(x - s, base);
  c.bezierCurveTo(x - s * 0.62, base - h * 0.28, x - s * 0.5, base - h, x, base - h);
  c.bezierCurveTo(x + s * 0.5, base - h, x + s * 0.62, base - h * 0.28, x + s, base);
  c.fillStyle = fade(c, x - s * 0.7, base, x + s * 0.7, base - h * 0.5, dark, light);
  c.fill();
  c.clip();
  // Sun on the near shoulder and grass running down the slope.
  c.fillStyle = glow(c, x + s * 0.32, base - h * 0.82, s * 0.62, '#fff0c266', '#fff0c200');
  c.fillRect(x - s, base - h, s * 2, h);
  c.strokeStyle = `${dark}40`;
  c.lineWidth = 0.6;
  c.beginPath();
  for (let i = 0; i < s * 0.9; i++) {
    const t = between(rng, -0.8, 0.8), y = base - h * between(rng, 0.05, 0.9) * (1 - Math.abs(t) * 0.7);
    c.moveTo(x + s * t * 0.85, y);
    c.lineTo(x + s * t * 0.95, y + 3.6);
  }
  c.stroke();
  c.restore();
}

function hills(c, p, rng) {
  ridge(c, 160, 16, '#e7a588', rng);
  const row = (base, s, h, gap, light, dark, trees, mist) => {
    for (let x = -10 - rng.int(24); x < W + s; x += gap + rng.int(16)) mound(c, x, base, s + rng.int(12), h * between(rng, 0.82, 1.15), light, dark, rng);
    treeLine(c, base + 5, 12, trees, rng);
    c.fillStyle = fade(c, 0, base - 22, 0, base + 12, `${mist}00`, `${mist}8c`);
    c.fillRect(0, base - 22, W, 34);
  };
  row(172, 34, 40, 44, '#efb98a', '#cf8a6c', ['#a98262', '#b88f68', '#cba274'], '#ffd9a6');
  row(194, 48, 66, 76, '#d99a5e', '#965a45', ['#6f6a44', '#87804b', '#a89a57'], '#ffcf98');
  row(220, 52, 50, 98, '#b3713f', '#643b30', ['#3f4c33', '#56663a', '#7e8944'], '#f0ab78');
  for (const [x, h] of [[64, 56], [92, 42], [256, 48], [416, 58], [440, 44]]) palm(c, x, 222, h, '#4a2f28', '#3b4a30', '#6d7a3c');
  box(c, 0, 222, W, 60, fade(c, 0, 222, 0, H, '#6b5434', '#3d2a24'));
}

function cave(c, p, rng) {
  // Far wall: large worn facets, brighter where the daylight falls.
  const S = 30, at = Array.from({ length: 9 }, (_, j) => Array.from({ length: 19 }, (_, i) => [(i - 1) * S + rng.int(20) - 10, 26 + j * S * 0.8 + rng.int(16) - 8]));
  for (let j = 0; j < 8; j++) for (let i = 0; i < 18; i++)
    for (const tri of [[at[j][i], at[j][i + 1], at[j + 1][i]], [at[j][i + 1], at[j + 1][i + 1], at[j + 1][i]]]) {
      const x = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, y = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
      const lit = Math.max(0, 1 - Math.hypot(x - 250, (y - 110) * 0.9) / 210), tone = rng.int(100) / 100;
      c.fillStyle = `rgba(${Math.round(30 + lit * 60)},${Math.round(90 + lit * 90)},${Math.round(110 + lit * 80)},${(0.06 + tone * 0.26) * (0.45 + lit)})`;
      c.beginPath(); tri.forEach(([px, py], k) => (k ? c.lineTo(px, py) : c.moveTo(px, py))); c.fill();
    }
  c.fillStyle = glow(c, 250, 92, 200, '#8ff5e459', '#4fc4c426', '#0f344800');
  c.fillRect(0, 0, W, H);
  // Lagoon.
  box(c, 0, 172, W, 100, fade(c, 0, 172, 0, 240, '#2fb7b8', '#11697c', '#0a3144'));
  c.fillStyle = glow(c, 246, 178, 130, '#d5fff2b3', '#5fe6d64d', '#5fe6d600');
  c.save();
  c.scale(1, 0.4);
  c.translate(0, 178 / 0.4 - 178);
  c.fillRect(0, 20, W, 320);
  c.restore();
  // Dark banks frame the water on both sides.
  for (const [x, dir] of [[0, 1], [W, -1]]) for (const [grow, tone] of [[1, '#123a4b'], [0.68, '#0d2b3b']])
    shape(c, tone, ...[[0, 30], [104, 40], [88, 66], [66, 84], [58, 112], [44, 138], [62, 160], [84, 176], [112, 188], [134, 206], [144, 230], [150, H], [0, H]].map(([px, py]) => [x + dir * px * grow, py]));
  // The cave roof comes down in broad, blunt slabs. Nothing here is thin or pointed:
  // a player must never mistake scenery for spikes.
  for (const [step, min, span, tone, low] of [[30, 10, 15, '#174657', '#1d5665'], [38, 3, 9, '#0f3242', '#164557']]) {
    const points = [[-20, 30]];
    for (let x = -20, i = 0; x < W + 30; x += step + rng.int(12), i++) {
      const open = Math.min(1, Math.abs(x - 250) / 90), h = (min + rng.int(span)) * open;
      points.push([x, 48 + h], [x + step * 0.45, 48 + h * between(rng, 0.7, 1)]);
    }
    shape(c, fade(c, 0, 46, 0, 74, tone, low), ...points, [W + 40, 30]);
  }
  // Vines let down through the opening.
  c.lineCap = 'round';
  for (const x of [206, 214, 228, 276, 288, 297]) {
    const len = 26 + rng.int(46);
    c.strokeStyle = '#2f7a5c';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(x, 40);
    c.quadraticCurveTo(x + 4, 48 + len / 2, x - 1, 48 + len);
    c.stroke();
    for (let y = 50; y < 48 + len; y += 4.5) oval(c, x + (y % 9 < 4.5 ? 3 : -1), y, 2.2, 1.3, y % 9 < 4.5 ? '#6fd08a' : '#439a6b');
  }
  // Glowing crystals on the banks, laid flat and softly lit.
  for (const [x, y, tone] of [[34, 150, '#a48bff'], [56, 176, '#6ff0e0'], [444, 146, '#6ff0e0'], [424, 178, '#a48bff']]) {
    c.fillStyle = glow(c, x, y, 26, `${tone}80`, `${tone}00`);
    c.fillRect(x - 26, y - 26, 52, 52);
    for (const [dx, dy, r] of [[-4, 1, 3.4], [1, -1, 4.6], [6, 2, 3]]) {
      shape(c, tone, [x + dx - r * 0.5, y + dy], [x + dx - r * 0.3, y + dy - r], [x + dx + r * 0.3, y + dy - r], [x + dx + r * 0.6, y + dy + r * 0.6], [x + dx, y + dy + r * 0.8]);
      shape(c, '#ffffff80', [x + dx - r * 0.3, y + dy - r], [x + dx, y + dy - r], [x + dx, y + dy + r * 0.4], [x + dx - r * 0.4, y + dy]);
    }
  }
}

const SCENES = [campus, hills, cave];

export function paintSky(c, level) {
  const { sky } = PALETTES[level];
  c.fillStyle = fade(c, 0, 0, 0, 220, ...sky);
  c.fillRect(0, 0, W, H);
  if (level === 2) return;
  c.fillStyle = glow(c, SUN.x, SUN.y, 210, level ? '#ffe39ccc' : '#ffffffb3', level ? '#ffc07a40' : '#ffffff38', level ? '#ffc07a00' : '#ffffff00');
  c.fillRect(0, 0, W, H);
  c.fillStyle = glow(c, SUN.x, SUN.y, 26, '#fffef2', '#fff7d6', '#fff2bd00');
  c.fillRect(SUN.x - 30, SUN.y - 30, 60, 60);
}

// One strip as wide as the world. Clouds that cross the edge are repeated so it can loop.
export function paintClouds(c, level) {
  if (level === 2) return;
  const rng = createRng(level + 21), [base, lit, under] = level ? ['#ffd2a1', '#fff0cf', '#e79a7c'] : ['#f2fbff', '#ffffff', '#b9dcec'];
  for (const [x, y, s] of [[60, 74, 1], [178, 58, 0.62], [300, 82, 0.8], [430, 62, 1.1]]) {
    const puffs = Array.from({ length: 9 }, (_, i) => [(i - 4) * 6.4 + rng.int(4), -Math.sin((i + 0.5) / 9 * Math.PI) * 8 - rng.int(3), 5.5 + Math.sin((i + 0.5) / 9 * Math.PI) * 5]);
    for (const at of [x, x - W, x + W]) {
      c.save();
      c.translate(at, y);
      c.scale(s, s);
      for (const [px, py, r] of puffs) oval(c, px, py + 3, r, r * 0.72, under);
      for (const [px, py, r] of puffs) oval(c, px + 0.6, py + 0.6, r, r * 0.74, base);
      for (const [px, py, r] of puffs) oval(c, px + 2, py - 1.6, r * 0.62, r * 0.46, lit);
      c.restore();
    }
  }
}

// Buildings, hills or rock, with nothing behind them, then haze to keep it all behind the play area.
export function paintScenery(c, level) {
  const p = PALETTES[level];
  SCENES[level](c, p, createRng(level + 5));
  c.fillStyle = fade(c, 0, 20, 0, 230, `${p.haze}00`, `${p.haze}40`, `${p.haze}73`);
  c.fillRect(0, 0, W, H);
}

// The whole picture without anything that moves, for the poster and the dashboard.
export function paintBackdrop(c, level) {
  paintSky(c, level);
  c.save();
  c.globalAlpha = 0.9;
  paintClouds(c, level);
  c.restore();
  paintScenery(c, level);
}
