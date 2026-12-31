import { GAME_TITLE, PALETTES, DANGER, GOLD } from './theme.js';
import { START_LIVES } from './config.js';
import { paintBackdrop } from './backdrop.js';
import { drawStudent } from './character.js';
import { HEART_PATH } from './view.js';

export const POSTER_W = 1080, POSTER_H = 1350;
const INK = '#10172c', PAPER = '#fffdf6', FONT = "Bahnschrift, 'Segoe UI', sans-serif";
const LEFT = 60, TOP = 290, ROW = 98, PAD = 22;

function hearts(c, lives, right, middle) {
  const heart = new Path2D(HEART_PATH), size = 46;
  for (let i = 0; i < START_LIVES; i++) {
    c.save();
    c.translate(right - (START_LIVES - i) * size, middle - 19);
    c.scale(1.7, 1.7);
    c.fillStyle = i < lives ? DANGER : '#ffffff2e';
    c.fill(heart);
    c.restore();
  }
}

// The strip at the foot of the dashboard menu: the student on the way to campus.
export function drawScene(canvas) {
  const scale = (devicePixelRatio || 1) * 1.25, w = 220, h = 230;
  canvas.width = w * scale;
  canvas.height = h * scale;
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  c.save();
  c.translate(-190, -88);
  c.scale(1.3, 1.3);
  paintBackdrop(c, 0);
  c.restore();
  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, INK);
  shade.addColorStop(1, `${INK}73`);
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  c.fillStyle = PALETTES[0].body[0];
  c.fillRect(0, h - 12, w, 12);
  c.fillStyle = PALETTES[0].top;
  c.fillRect(0, h - 14, w, 5);
  c.translate(78, h - 14);
  c.scale(6, 6);
  drawStudent(c, { stride: 0.9, speed: 1, air: 0, time: 1 });
}

// Draws the day's leaderboard, ready to post. `rows` come from posterRows; no money is shown.
export function drawPoster(canvas, { date, rows }) {
  canvas.width = POSTER_W;
  canvas.height = POSTER_H;
  const c = canvas.getContext('2d'), scale = POSTER_H / 217;
  // The main building in the middle, with the hedge along the foot of the poster.
  c.save();
  c.scale(scale, scale);
  c.translate(POSTER_W / scale / 2 - 242, 0);
  paintBackdrop(c, 0);
  c.restore();
  const shade = c.createLinearGradient(0, 0, 0, POSTER_H);
  shade.addColorStop(0, `${INK}f2`);
  shade.addColorStop(0.2, `${INK}99`);
  shade.addColorStop(1, `${INK}66`);
  c.fillStyle = shade;
  c.fillRect(0, 0, POSTER_W, POSTER_H);

  c.textBaseline = 'middle';
  c.fillStyle = GOLD;
  c.font = `700 124px ${FONT}`;
  c.fillText(GAME_TITLE, LEFT, 118);
  c.fillStyle = PAPER;
  c.font = `400 44px ${FONT}`;
  c.fillText(`Top players, ${date}`, LEFT + 4, 220);
  c.save();
  c.translate(945, 262);
  c.scale(12, 12);
  drawStudent(c, { stride: 0.9, speed: 1, air: 0, time: 1 });
  c.restore();

  c.fillStyle = `${INK}eb`;
  c.beginPath();
  c.roundRect(LEFT - 20, TOP, POSTER_W - 2 * LEFT + 40, rows.length * ROW + 2 * PAD, 34);
  c.fill();
  rows.forEach((r, i) => {
    const middle = TOP + PAD + (i + 0.5) * ROW, right = POSTER_W - LEFT - 16;
    if (i) { c.fillStyle = '#ffffff1f'; c.fillRect(LEFT + 10, middle - ROW / 2, POSTER_W - 2 * LEFT - 20, 2); }
    c.textAlign = 'center';
    c.fillStyle = i < 3 ? GOLD : '#c6cee4';
    c.font = `700 52px ${FONT}`;
    c.fillText(r.rank, LEFT + 46, middle);
    c.textAlign = 'left';
    c.fillStyle = PAPER;
    c.fillText(r.name, LEFT + 108, middle, 460);
    c.textAlign = 'right';
    c.font = `400 42px ${FONT}`;
    c.fillText(r.result, right, middle);
    if (r.lives) hearts(c, r.lives, right - 130, middle);
    c.textAlign = 'left';
  });
}
