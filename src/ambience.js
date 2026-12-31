import { WIDTH as W } from './sim/physics.js';
import { FLAG } from './backdrop.js';

// The small movements that keep each place alive. Positions are a function of time alone,
// so there is nothing to update and a paused game can simply stop the clock.

const wrap = (v, n) => ((v % n) + n) % n;

function flag(ctx, x, y, time) {
  const w = 26, h = 13, lift = i => Math.sin(time * 4 - i * 0.32) * (i / w) * 1.9;
  const band = (from, to, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (let i = 0; i <= w; i += 2) ctx.lineTo(x + 0.7 + i, y + from + lift(i));
    for (let i = w; i >= 0; i -= 2) ctx.lineTo(x + 0.7 + i, y + to + lift(i));
    ctx.fill();
  };
  // Folds in the cloth: a soft light that travels with the wave.
  const folds = ctx.createLinearGradient(x, 0, x + w, 0);
  for (let i = 0; i <= 8; i++) folds.addColorStop(i / 8, `rgba(${Math.cos(time * 4 - i * 3.25 * 0.32) > 0 ? '255,255,255' : '0,0,30'},${Math.abs(Math.cos(time * 4 - i * 3.25 * 0.32)) * 0.2})`);
  band(0, h / 2, '#2760c8');
  band(h / 2, h, '#d63a45');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(x + 0.7, y); ctx.lineTo(x + 11, y + h / 2 + lift(10)); ctx.lineTo(x + 0.7, y + h); ctx.fill();
  ctx.fillStyle = '#ffc233';
  ctx.beginPath(); ctx.arc(x + 4.4, y + h / 2, 1.7, 0, 7); ctx.fill();
  band(0, h, folds);
}

function birds(ctx, time, colour, y0, n) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 0.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = wrap(i * 13 + (i % 2) * 6 + time * 9, W + 120) - 60, y = y0 + (i % 3) * 6 + Math.sin(time * 0.7 + i) * 3, flap = Math.sin(time * 7 + i * 1.7) * 1.7;
    ctx.moveTo(x - 3.4, y - flap);
    ctx.quadraticCurveTo(x - 1.4, y - 1.2, x, y);
    ctx.quadraticCurveTo(x + 1.4, y - 1.2, x + 3.4, y - flap);
  }
  ctx.stroke();
}

function leaves(ctx, time) {
  for (let i = 0; i < 12; i++) {
    const fall = wrap(i * 37 + time * (7 + i % 4), 170), x = wrap(i * 83 - time * (5 + i % 3) + Math.sin(time * 1.3 + i) * 7, W + 20) - 10;
    ctx.save();
    ctx.translate(x, 46 + fall);
    ctx.rotate(Math.sin(time * 1.6 + i * 2) * 1.2);
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = ['#d8d35a', '#8ccc6c', '#e8a64e'][i % 3];
    ctx.beginPath(); ctx.ellipse(0, 0, 1.9, 0.9, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
}

function motes(ctx, time, colour, n, x0, span) {
  ctx.fillStyle = colour;
  for (let i = 0; i < n; i++) {
    const x = x0 + wrap(i * 61 + Math.sin(time * 0.4 + i) * 12 + time * 2, span), y = 206 - wrap(i * 47 + time * (3 + i % 4), 158);
    ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(time * 0.9 + i * 1.3));
    ctx.beginPath(); ctx.arc(x, y, 0.6 + (i % 3) * 0.35, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Daylight falling into the cave and moving over the water.
function daylight(ctx, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, spread, phase, strength] of [[238, 58, 0, 0.3], [262, 40, 2.1, 0.22], [220, 26, 4, 0.14]]) {
    const sway = Math.sin(time * 0.35 + phase) * 5, g = ctx.createLinearGradient(0, 44, 0, 206);
    g.addColorStop(0, 'rgba(190,255,238,.9)');
    g.addColorStop(1, 'rgba(120,235,220,0)');
    ctx.globalAlpha = strength * (0.85 + 0.15 * Math.sin(time * 0.8 + phase));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 13, 40); ctx.lineTo(x + 13, 40); ctx.lineTo(x + spread + sway, 206); ctx.lineTo(x - spread + sway, 206);
    ctx.fill();
  }
  ctx.fillStyle = '#c9fff2';
  for (let i = 0; i < 26; i++) {
    const y = 175 + (i * 7) % 33, near = (y - 170) / 38, x = 246 + Math.sin(i * 12.9) * (60 + near * 90) + Math.sin(time * 0.6 + i) * 4;
    ctx.globalAlpha = 0.34 * Math.max(0, Math.sin(time * 1.4 + i * 2.2)) * (1 - near * 0.4);
    ctx.beginPath(); ctx.ellipse(x, y, 5 + near * 9, 0.5 + near * 0.4, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

export const CLOUD_SPEED = 2.2;

export function drawAmbience(ctx, level, time) {
  if (level === 0) { flag(ctx, FLAG.x, FLAG.y, time); birds(ctx, time, '#3f5f7488', 62, 5); leaves(ctx, time); }
  if (level === 1) { birds(ctx, time * 0.8, '#7a453a99', 70, 8); motes(ctx, time, '#fff1bd', 26, 0, W); }
  if (level === 2) { daylight(ctx, time); motes(ctx, time * 0.8, '#d9fff4', 24, 180, 140); }
}
