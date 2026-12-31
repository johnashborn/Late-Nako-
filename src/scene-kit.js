import { drawStudent } from './character.js';
import { poly, box, INK } from './props.js';
import { DANGER } from './theme.js';

// Small drawing helpers shared by the scenes before and after a game.

export const clamp = v => Math.max(0, Math.min(1, v));
export const ease = v => 1 - (1 - clamp(v)) ** 3;
export const mix = (a, b, k) => a + (b - a) * clamp(k);
export const oval = (c, x, y, rx, ry, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
export const line = (c, colour, width, ...points) => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};

export function student(ctx, x, y, size, pose, turn = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  drawStudent(ctx, { stride: 0, speed: 0, air: 0, time: 1, ...pose });
  ctx.restore();
}

// A speech bubble. `x(half)` gives its centre from half its width, `tip` is where its tail points,
// and `lean` moves the root of the tail sideways. A line break in `text` starts a new row.
export function bubble(ctx, { x, y, tip, text, size = 1, lean = 0, colour = DANGER, letters = 21 }) {
  ctx.save();
  ctx.font = `700 ${letters}px Bahnschrift, 'Segoe UI', sans-serif`;
  const rows = text.split('\n'), half = Math.max(...rows.map(row => ctx.measureText(row)?.width ?? row.length * 13)) / 2 + 14;
  const tall = 20 + (rows.length - 1) * letters * 0.54, at = x(half), tipX = tip[0] - at, tipY = tip[1] - y;
  const root = Math.max(-half + 23, Math.min(half - 23, tipX + lean));
  ctx.translate(at, y);
  ctx.scale(size, size);
  for (const [grow, fill] of [[2.4, INK], [0, '#ffffff']]) {
    poly(ctx, fill, [root - 11 - grow, tall - 8], [tipX, tipY + grow * 1.6], [root + 11 + grow, tall - 8]);
    box(ctx, -half - grow, -tall - grow, half * 2 + grow * 2, tall * 2 + grow * 2, fill, 13 + grow);
  }
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  rows.forEach((row, i) => ctx.fillText(row, 0, 1.5 + (i - (rows.length - 1) / 2) * letters * 1.08));
  ctx.restore();
}
