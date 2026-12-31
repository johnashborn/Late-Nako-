import { TILE as T } from './config.js';
import { DANGER, GOLD } from './theme.js';
import { glow, fade } from './backdrop.js';

export const INK = '#1a2036';
export const poly = (ctx, fill, ...points) => { ctx.fillStyle = fill; ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
export const box = (ctx, x, y, w, h, fill, r = 0) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };

// Steel spikes with red tips. `rise` is 0 to 1; they are drawn at full height whenever they can hurt.
export function drawSpikes(ctx, x, y, w, rise) {
  const count = w * 2, step = (w * T) / count, h = 13 * rise, base = (y + 1) * T;
  for (let i = 0; i < count; i++) {
    const cx = x * T + (i + 0.5) * step, tip = base - h;
    poly(ctx, INK, [cx - 4.1, base], [cx, tip - 0.7], [cx + 4.1, base]);
    poly(ctx, '#f3f6ff', [cx - 3.4, base], [cx, tip + 0.6], [cx + 0.6, base]);
    poly(ctx, '#8e9abd', [cx + 0.6, base], [cx, tip + 0.6], [cx + 3.4, base]);
    poly(ctx, DANGER, [cx - 0.95, tip + h * 0.28], [cx, tip + 0.4], [cx + 0.95, tip + h * 0.28]);
    poly(ctx, '#ffffff', [cx - 2.2, base - 1.6], [cx - 0.7, base - h * 0.62], [cx - 1.3, base - 1.6]);
  }
  box(ctx, x * T, base - 2, w * T, 2, INK, 0.6);
  box(ctx, x * T + 0.4, base - 1.7, w * T - 0.8, 1, DANGER, 0.5);
}

// The moving platforms are wooden rulers.
export function drawRuler(ctx, x, y, w) {
  box(ctx, x + 1, y + 2.2, w, 8, 'rgba(10,12,30,.28)', 1.6);
  box(ctx, x - 0.5, y - 0.3, w + 1, 8.8, '#5d3a14', 1.6);
  box(ctx, x, y, w, 7.8, '#f3bf55', 1.2);
  box(ctx, x, y + 5.6, w, 2.2, '#d1922f', 1);
  box(ctx, x + 0.6, y + 0.2, w - 1.2, 1.1, '#ffe7a6', 0.5);
  ctx.fillStyle = '#5d3a14';
  for (let i = 2; i < w - 1; i += 2) ctx.fillRect(x + i - 0.2, y + 1.2, 0.45, i % 16 === 0 ? 3.6 : i % 8 === 0 ? 2.8 : 1.6);
  ctx.beginPath(); ctx.arc(x + w - 3.6, y + 5, 1, 0, 7); ctx.fill();
}

// Lights the edges of a piece of roof once it has broken loose, over the stone already drawn there.
export function looseBlock(ctx, x, y, w, h, p) {
  box(ctx, x, y, w, h, fade(ctx, 0, y, 0, y + h, `${p.edge}8c`, `${p.edge}26`));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  box(ctx, x + 1, y + 1, w - 2, 1.2, `${p.light}b3`);
  box(ctx, x + w - 1.8, y + 1, 0.8, h - 2, `${p.light}73`);
}

export function drawDoor(ctx, x, y, running, time) {
  ctx.save();
  ctx.translate(x + 8, y + 32);
  ctx.save();
  ctx.globalAlpha = 0.75 + Math.sin(time * 3) * 0.15;
  ctx.fillStyle = glow(ctx, 0, -16, 40, '#ffdf8acc', '#ffc23359', '#ffc23300');
  ctx.fillRect(-40, -56, 80, 80);
  ctx.restore();
  if (running) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const s of [0, Math.PI]) {
      ctx.beginPath();
      ctx.moveTo(Math.sin(s) * 3, -5);
      ctx.lineTo(Math.sin(time * 40 + s) * 6, 0);
      ctx.stroke();
    }
    ctx.translate(0, -4);
  }
  box(ctx, -9.6, -33.8, 19.2, 33.8, INK, [2.6, 2.6, 0, 0]);
  box(ctx, -9, -33.2, 18, 33.2, '#fff1d2', [2.2, 2.2, 0, 0]);
  box(ctx, 6.6, -32, 2.4, 32, '#d9bf90', [0, 1.6, 0, 0]);
  box(ctx, -7, -31, 14, 31, '#4c2513', [1.4, 1.4, 0, 0]);
  box(ctx, -6.5, -30.5, 13, 30.5, '#b8652f', [1.1, 1.1, 0, 0]);
  box(ctx, -6.5, -30.5, 1.6, 30.5, '#d98a4c', [1.1, 0, 0, 0]);
  box(ctx, -4.6, -28.4, 9.2, 10.4, '#4c2513', 0.8);
  box(ctx, -4, -27.8, 8, 9.2, '#ffefb0', 0.5);
  poly(ctx, '#ffffff', [-3, -18.8], [0.4, -27.6], [2.2, -27.6], [-1.2, -18.8]);
  if (!running) { ctx.fillStyle = '#4c2513'; ctx.fillRect(-0.35, -27.8, 0.7, 9.2); ctx.fillRect(-4, -23.6, 8, 0.7); }
  for (const top of [-15.4, -7.6]) { box(ctx, -4.6, top, 9.2, 6, '#8a4720', 0.7); box(ctx, -4.1, top + 0.7, 8.2, 4.8, '#a65827', 0.5); }
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(4.9, -16.6, 1.35, 0, 7); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(4.9, -16.6, 1, 0, 7); ctx.fill();
  if (running) for (const ex of [-1.9, 1.9]) {
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(ex, -23.4, 1, 1.9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex + 0.3, -24.2, 0.45, 0, 7); ctx.fill();
  }
  ctx.restore();
}
