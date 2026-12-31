import { TILE as T, COLS, ROWS } from './config.js';
import { WIDTH as W, HEIGHT as H } from './sim/physics.js';
import { createRng } from './rng.js';
import { PALETTES } from './theme.js';
import { fade } from './backdrop.js';

// How far grass stands above a cell, and roots or ivy hang below it, as fractions of a tile.
export const FRINGE_UP = 5 / 16, FRINGE_DOWN = 8 / 16;

const solidIn = rows => (x, y) => y >= ROWS || y < 0 || x < 0 || x >= COLS || rows[y][x] === '#';
export const topOpen = (rows, x, y) => !solidIn(rows)(x, y - 1);
export const bottomOpen = (rows, x, y) => !solidIn(rows)(x, y + 1);

const pick = (rng, list) => list[rng.int(list.length)];
const between = (rng, a, b) => a + (b - a) * rng.int(1000) / 1000;

// Campus: courses of cut stone.
function stone(c, rng) {
  for (let y = 0, row = 0; y < H; y += 8, row++) for (let x = -(row % 2) * 9 - rng.int(5); x < W;) {
    const w = 15 + rng.int(11), tone = rng.int(100);
    c.fillStyle = tone < 45 ? `rgba(255,255,255,${tone / 600})` : `rgba(0,0,10,${(tone - 45) / 420})`;
    c.beginPath(); c.roundRect(x + 0.4, y + 0.4, w - 0.8, 7.2, 1); c.fill();
    c.fillStyle = 'rgba(255,255,255,.13)';
    c.fillRect(x + 1.2, y + 0.6, w - 2.4, 0.6);
    c.fillStyle = 'rgba(5,8,20,.34)';
    c.fillRect(x, y + 7.5, w, 0.8);
    c.fillRect(x + w - 0.4, y, 0.8, 8);
    x += w;
  }
}
// Chocolate Hills: layers of earth with stones in them.
function earth(c, rng) {
  for (let y = -4, i = 0; y < H + 10; y += 6 + rng.int(6), i++) {
    c.fillStyle = i % 2 ? 'rgba(255,214,160,.09)' : 'rgba(30,8,10,.16)';
    c.beginPath();
    c.moveTo(0, y);
    for (let x = 0; x < W; x += 40) c.quadraticCurveTo(x + 20, y + between(rng, -5, 5), x + 40, y);
    c.lineTo(W, y + 5);
    for (let x = W; x > 0; x -= 40) c.quadraticCurveTo(x - 20, y + 5 + between(rng, -4, 4), x - 40, y + 5);
    c.fill();
  }
  for (let i = 0; i < 210; i++) {
    const x = rng.int(W), y = rng.int(H), r = between(rng, 1, 3.4);
    c.fillStyle = 'rgba(25,8,10,.4)';
    c.beginPath(); c.ellipse(x + 0.3, y + 0.6, r * 1.25, r * 0.9, 0, 0, 7); c.fill();
    c.fillStyle = pick(rng, ['#a87855', '#92634a', '#bf9068']);
    c.beginPath(); c.ellipse(x, y, r * 1.2, r * 0.8, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,236,200,.35)';
    c.beginPath(); c.ellipse(x + r * 0.2, y - r * 0.3, r * 0.6, r * 0.25, 0, 0, 7); c.fill();
  }
}
// Cave: faceted limestone with a few crystals deep inside.
function limestone(c, rng) {
  const S = 13, nx = Math.ceil(W / S) + 2, ny = Math.ceil(H / S) + 2;
  const at = Array.from({ length: ny }, (_, j) => Array.from({ length: nx }, (_, i) => [(i - 0.5) * S + rng.int(9) - 4, (j - 0.5) * S + rng.int(9) - 4]));
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++)
    for (const tri of [[at[j][i], at[j][i + 1], at[j + 1][i]], [at[j][i + 1], at[j + 1][i + 1], at[j + 1][i]]]) {
      const tone = rng.int(100);
      c.fillStyle = tone < 50 ? `rgba(170,210,255,${tone / 420})` : `rgba(0,4,18,${(tone - 50) / 190})`;
      c.beginPath(); tri.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill();
    }
}
const MATERIAL = [stone, earth, limestone];

// Darkness grows with distance from the open air. One pixel per cell, stretched smooth.
function paintDepth(c, solid, dark) {
  const small = document.createElement('canvas');
  small.width = COLS; small.height = ROWS;
  const s = small.getContext('2d');
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    let near = 9;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (!solid(x + i, y + j)) near = Math.min(near, Math.hypot(i, j));
    s.globalAlpha = Math.min(0.86, Math.max(0, near - 0.9) * 0.36);
    s.fillStyle = dark;
    s.fillRect(x, y, 1, 1);
  }
  c.imageSmoothingEnabled = true;
  c.drawImage(small, 0, 0, W, H);
}

function edges(c, solid, x, y, p) {
  const px = x * T, py = y * T;
  if (!solid(x, y - 1)) { c.fillStyle = fade(c, 0, py, 0, py + 12, `${p.light}52`, `${p.light}00`); c.fillRect(px, py, T, 12); }
  // Daylight comes from the right.
  if (!solid(x + 1, y)) {
    c.fillStyle = fade(c, px + T, 0, px + T - 6, 0, `${p.edge}b3`, `${p.edge}00`); c.fillRect(px + T - 6, py, 6, T);
    c.fillStyle = `${p.light}73`; c.fillRect(px + T - 0.7, py, 0.7, T);
  }
  if (!solid(x - 1, y)) {
    c.fillStyle = fade(c, px, 0, px + 7, 0, `${p.body[1]}cc`, `${p.body[1]}00`); c.fillRect(px, py, 7, T);
    c.fillStyle = `${p.edge}66`; c.fillRect(px, py, 0.6, T);
  }
  if (!solid(x, y + 1)) {
    c.fillStyle = fade(c, 0, py + T, 0, py + T - 8, `${p.body[1]}e6`, `${p.body[1]}00`); c.fillRect(px, py + T - 8, T, 8);
    c.fillStyle = `${p.edge}4d`; c.fillRect(px, py + T - 0.6, T, 0.6);
  }
}

function grass(c, px, py, p, rng, level) {
  // Turf hanging over the edge, dark first so it reads as thick.
  for (const [tone, reach, y0] of [[p.topDark, 6.2, 0.6], [p.top, 4.2, 0]]) {
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(px, py + y0);
    c.lineTo(px + T, py + y0);
    c.lineTo(px + T, py + 2.4);
    for (let i = 5; i >= 0; i--) {
      const left = px + (i * T) / 6, len = reach * between(rng, 0.45, 1);
      c.quadraticCurveTo(left + T / 6, py + len, left + T / 12, py + len);
      c.quadraticCurveTo(left, py + len, left, py + 2.2);
    }
    c.fill();
  }
  c.fillStyle = p.topLight;
  c.fillRect(px, py, T, 1);
  const n = level === 2 ? 5 : 8;
  for (let i = 0; i < n; i++) {
    const x = px + 1.4 + ((i + between(rng, 0, 0.8)) * (T - 3)) / n, h = between(rng, 1.4, level === 2 ? 2.4 : 3.6), lean = between(rng, -0.9, 0.9);
    c.fillStyle = pick(rng, [p.top, p.topLight, p.topDark, p.top]);
    c.beginPath();
    c.moveTo(x - 0.55, py + 0.8);
    c.quadraticCurveTo(x - 0.2, py - h * 0.6, x + lean, py - h);
    c.quadraticCurveTo(x + 0.5, py - h * 0.5, x + 0.6, py + 0.8);
    c.fill();
  }
  if (rng.int(5) === 0) {
    const x = px + 3 + rng.int(10), y = py - 3.2;
    c.fillStyle = p.topDark;
    c.fillRect(x - 0.2, y, 0.4, 3.4);
    c.fillStyle = [pick(rng, ['#ffffff', '#ffd94f', '#ff9fb2']), pick(rng, ['#fff3c4', '#ffb14a']), '#b9fff0'][level];
    for (const [dx, dy] of [[-0.7, 0], [0.7, 0], [0, -0.7], [0, 0.7]]) { c.beginPath(); c.arc(x + dx, y + dy, 0.6, 0, 7); c.fill(); }
    c.fillStyle = '#f2a32e';
    c.beginPath(); c.arc(x, y, 0.45, 0, 7); c.fill();
  }
}

// Ivy, roots or rounded drips under a ledge. Short, soft and never pointed like a trap.
function hanging(c, px, y, p, rng, level) {
  for (let i = rng.int(3); i > 0; i--) {
    const x = px + 2.5 + rng.int(11), len = between(rng, 2, 6.4);
    if (level === 2) {
      c.fillStyle = p.body[0];
      c.beginPath(); c.roundRect(x - 1.2, y - 1, 2.4, len * 0.7 + 1, 1.2); c.fill();
      c.fillStyle = `${p.topLight}66`;
      c.beginPath(); c.arc(x + 0.3, y + len * 0.7 - 1.1, 0.5, 0, 7); c.fill();
      continue;
    }
    c.strokeStyle = level ? '#9a6b4c' : p.topDark;
    c.lineWidth = level ? 0.7 : 0.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y - 0.6);
    c.quadraticCurveTo(x + between(rng, -1.6, 1.6), y + len / 2, x + between(rng, -1, 1), y + len);
    c.stroke();
    if (!level) for (let d = 0.8; d < len; d += 1.7) {
      c.fillStyle = rng.int(2) ? p.top : p.topDark;
      c.beginPath(); c.ellipse(x + (d % 3.4 < 1.7 ? 0.9 : -0.9), y + d, 1, 0.65, 0.5, 0, 7); c.fill();
    }
  }
}

// Paints the ground for one screen. It is given only the visible layout, never the traps,
// so nothing in the picture can hint at which floor is fake.
export function paintTerrain(c, rows, level) {
  const p = PALETTES[level], solid = solidIn(rows), cells = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (rows[y][x] === '#') cells.push([x, y]);
  c.save();
  c.beginPath();
  for (const [x, y] of cells) c.rect(x * T, y * T, T, T);
  c.clip();
  c.fillStyle = p.body[0];
  c.fillRect(0, 0, W, H);
  MATERIAL[level](c, createRng(level * 31 + 7));
  paintDepth(c, solid, p.body[1]);
  for (const [x, y] of cells) edges(c, solid, x, y, p);
  // Melt into the plain border above and below the picture.
  c.fillStyle = fade(c, 0, 0, 0, 22, p.body[1], `${p.body[1]}00`);
  c.fillRect(0, 0, W, 22);
  c.fillStyle = fade(c, 0, H, 0, H - 26, p.body[1], `${p.body[1]}00`);
  c.fillRect(0, H - 26, W, 26);
  c.restore();
  for (const [x, y] of cells) {
    const rng = createRng(x * 73 + y * 151 + level * 977);
    if (!solid(x, y + 1)) hanging(c, x * T, (y + 1) * T, p, rng, level);
    if (!solid(x, y - 1)) grass(c, x * T, y * T, p, rng, level);
  }
}
