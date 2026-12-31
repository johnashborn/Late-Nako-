import { TILE as T } from './config.js';
import { WIDTH as W } from './sim/physics.js';
import { BELL_R, BOULDER_R, BIRD_SIDE, BIRD_Y, BIRD_WARN, BIRD_REACH } from './sim/traps.js';
import { DANGER, GOLD } from './theme.js';
import { fade } from './backdrop.js';
import { drawRuler, poly, box, INK } from './props.js';

// The Extreme hazards. Each one shows what it is about to do before it can hurt.

const inked = (ctx, fill, draw, width = 1.7) => {
  ctx.beginPath();
  draw();
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
};
const dot = (ctx, x, y, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };

function warningSign(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  inked(ctx, GOLD, () => { ctx.moveTo(0, -7); ctx.lineTo(7, 5.5); ctx.lineTo(-7, 5.5); }, 2);
  box(ctx, -0.9, -3.4, 1.8, 5, INK, 0.8);
  dot(ctx, 0, 3.5, 1, INK);
  ctx.restore();
}

// The path of the next dive and the spot it goes through.
function drawAim(ctx, { phase, t, dir, tx, ty }) {
  const k = phase === 'warn' ? t / BIRD_WARN : 1;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let u = -1; u <= 1.001; u += 0.1) ctx.lineTo(tx + dir * BIRD_SIDE * u, ty - (ty - BIRD_Y) * u * u);
  ctx.setLineDash([3, 5]);
  ctx.globalAlpha = 0.35 + k * 0.45;
  for (const [width, colour] of [[2.6, INK], [1.3, '#ffb3ba']]) { ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  const r = 9 + (1 - k) * 16;
  for (const [width, colour] of [[3.4, INK], [1.8, DANGER]]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.beginPath(); ctx.arc(tx, ty, r, 0, 7); ctx.stroke();
    ctx.beginPath();
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(tx + x * (r - 3), ty + y * (r - 3)); ctx.lineTo(tx + x * (r + 3.5), ty + y * (r + 3.5)); }
    ctx.stroke();
  }
  ctx.restore();
}

function crow(ctx, flap, angry) {
  const wing = (x, tone) => inked(ctx, tone, () => {
    ctx.moveTo(x + 3, -1);
    ctx.quadraticCurveTo(x + 1, -3 - flap * 8, x - 5, -2 - flap * 12);
    ctx.lineTo(x - 5.6, -flap * 7);
    ctx.lineTo(x - 8, -flap * 5);
    ctx.quadraticCurveTo(x - 6, 1, x - 3, 1.4);
  });
  wing(2.4, '#262c46');
  inked(ctx, '#262c46', () => { ctx.moveTo(-4, -1.6); ctx.lineTo(-12, -3.4); ctx.lineTo(-11, -0.6); ctx.lineTo(-12.4, 1.6); ctx.lineTo(-4, 2.4); });
  inked(ctx, '#3b4468', () => ctx.ellipse(0, 0.4, 6.6, 4.2, 0, 0, 7));
  inked(ctx, '#3b4468', () => ctx.ellipse(5.8, -2.6, 3.7, 3.4, 0, 0, 7));
  ctx.fillStyle = '#6b77a3';
  ctx.beginPath(); ctx.ellipse(1.4, 2.4, 3.6, 1.4, 0, 0, 7); ctx.fill();
  inked(ctx, GOLD, () => { ctx.moveTo(8.8, -4.4); ctx.lineTo(14, -1.9); ctx.lineTo(8.8, -0.7); }, 1.3);
  if (angry) inked(ctx, GOLD, () => { ctx.moveTo(8.6, -0.9); ctx.lineTo(12.4, 0.9); ctx.lineTo(8, 0.3); }, 1.3);
  dot(ctx, 6.8, -3.3, 1.5, '#ffffff');
  dot(ctx, 7.2, -3.2, 0.8, angry ? DANGER : INK);
  if (angry) poly(ctx, INK, [4.6, -6], [8.8, -4], [8.8, -3.2], [4.6, -4.8]);
  wing(0, '#4b5682');
}

function bat(ctx, flap, angry) {
  for (const s of [-1, 1]) inked(ctx, '#8a63c4', () => {
    ctx.moveTo(s * 2, -1.6);
    ctx.quadraticCurveTo(s * 6, -4 - flap * 7, s * 13, -1 - flap * 9);
    ctx.quadraticCurveTo(s * 11, 0, s * 10.6, 3 - flap * 4);
    ctx.quadraticCurveTo(s * 8.4, 0.6, s * 7, 4 - flap * 2);
    ctx.quadraticCurveTo(s * 5, 1.4, s * 2, 3);
  });
  for (const s of [-1, 1]) inked(ctx, '#5f3f94', () => { ctx.moveTo(s * 0.6, -3.6); ctx.lineTo(s * 3.6, -7.4); ctx.lineTo(s * 3.8, -2.4); }, 1.3);
  inked(ctx, '#6f4aa8', () => ctx.ellipse(0, 0, 4.4, 4.8, 0, 0, 7));
  for (const s of [-1, 1]) {
    dot(ctx, s * 1.8, -1.2, 1.4, angry ? '#ffffff' : '#ffe9a8');
    dot(ctx, s * 1.8 + 0.3, -1.1, 0.75, angry ? DANGER : INK);
    poly(ctx, '#ffffff', [s * 1.5, 1.4], [s * 0.4, 1.4], [s * 0.95, 3.2]);
  }
}

// Birds on the campus and in the hills, bats in the cave.
export function drawBird(ctx, live, time, inCave) {
  const { phase, t, dir, x, y, ty } = live, angry = phase !== 'hover', diving = phase === 'dive';
  if (angry) drawAim(ctx, live);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (diving) ctx.rotate(Math.atan2(-2 * (ty - BIRD_Y) * (t / BIRD_REACH - 1), BIRD_SIDE) * (inCave ? 0.4 : 0.8));
  (inCave ? bat : crow)(ctx, diving ? 0.75 + Math.sin(time * 40) * 0.1 : Math.sin(time * (angry ? 34 : 15)), angry);
  ctx.restore();
  if (phase === 'warn') warningSign(ctx, Math.min(W - 9, Math.max(9, x)), y - 19, 0.9);
}

const LUMPS = [1, 0.94, 1.04, 0.95, 1.02, 0.93, 1.03, 0.96, 1];

export function drawBoulder(ctx, def, { phase, t, x, y }, time, pal) {
  if (phase === 'smashed' || phase === 'gone') return;
  const loose = phase === 'idle' && t >= 0;
  if (x < 0 || x > W) {
    // Still outside the screen: a sign at the edge says where it will come in.
    if (loose && t % 12 < 8) warningSign(ctx, x < 0 ? 12 : W - 12, y - 2, 1.5);
    if (phase === 'idle') return;
  }
  ctx.save();
  ctx.translate(x + (loose ? Math.sin(time * 80) * 1.1 : 0), y);
  ctx.save();
  ctx.rotate(x / BOULDER_R);
  inked(ctx, pal.edge, () => LUMPS.forEach((r, i) => { const a = (i / LUMPS.length) * Math.PI * 2; ctx.lineTo(Math.cos(a) * BOULDER_R * r, Math.sin(a) * BOULDER_R * r); }), 2);
  ctx.strokeStyle = `${pal.body[1]}b3`;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  for (const points of [[[-6, -4], [-1, -2], [1, -6]], [[-1, -2], [0, 3], [5, 5]], [[0, 3], [-5, 6]]]) { ctx.beginPath(); points.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke(); }
  for (const [px, py, r] of [[5, -2, 1.3], [-6, 1, 1], [3, -7, 0.8]]) dot(ctx, px, py, r, `${pal.body[1]}80`);
  ctx.restore();
  // The light stays put while the rock turns.
  ctx.fillStyle = fade(ctx, 5, -9, -5, 9, '#ffffff59', '#ffffff00', `${pal.body[1]}a6`);
  ctx.beginPath(); ctx.arc(0, 0, BOULDER_R - 0.6, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawBell(ctx, def, { x, y }) {
  const px = def.x * T, py = def.y * T, a = Math.atan2(px - x, y - py);
  // A faint line shows how far it reaches.
  ctx.save();
  ctx.setLineDash([2, 6]);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffffff73';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(px, py, def.len, Math.PI / 2 - def.arc, Math.PI / 2 + def.arc); ctx.stroke();
  ctx.setLineDash([]);
  for (const [width, colour, dash] of [[2.6, INK, []], [1.2, '#b9c3dc', [2.4, 1.4]]]) {
    ctx.setLineDash(dash);
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
  }
  ctx.restore();
  box(ctx, px - 5, py - 1, 10, 4, INK, 1.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  inked(ctx, '#8a5a14', () => ctx.arc(-Math.sin(a) * 2, BELL_R - 0.6, 2.4, 0, 7));
  inked(ctx, fade(ctx, -BELL_R, 0, BELL_R, 0, '#c98518', '#ffd76a', '#fff0b8', '#d08d1e'), () => {
    ctx.moveTo(-2, -BELL_R - 1);
    ctx.lineTo(2, -BELL_R - 1);
    ctx.quadraticCurveTo(6, -BELL_R + 1, 6.2, 1);
    ctx.quadraticCurveTo(6.6, 4.4, BELL_R + 1.2, 6.6);
    ctx.lineTo(-BELL_R - 1.2, 6.6);
    ctx.quadraticCurveTo(-6.6, 4.4, -6.2, 1);
    ctx.quadraticCurveTo(-6, -BELL_R + 1, -2, -BELL_R - 1);
  }, 2);
  box(ctx, -7, 3.2, 14, 1.8, DANGER, 0.6);
  ctx.restore();
}

// Light: bubbles drift up. Heavy: arrows press down. Lift: arrows rush up.
const FIELD_LOOK = { light: ['#8fd4ff', 14, -1], heavy: ['#c07bff', 58, 1], lift: ['#8dffb5', 80, -1] };

// Evenly spread numbers from 0 to 1 that do not line up.
const scatter = (i, step) => ((i + 1) * step) % 1;

export function drawField(ctx, def, time) {
  const [colour, speed, way] = FIELD_LOOK[def.kind], x = def.x * T, y = def.y * T, w = def.w * T, h = def.h * T;
  ctx.fillStyle = fade(ctx, x, 0, x + w, 0, `${colour}59`, `${colour}26`, `${colour}26`, `${colour}59`);
  ctx.fillRect(x, y, w, h);
  for (const edge of [x, x + w - 1]) box(ctx, edge, y, 1, h, `${colour}99`);
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  const n = def.w * 3;
  for (let i = 0; i < n; i++) {
    const at = (scatter(i, 0.755) * h + time * speed * (0.8 + (i % 3) * 0.2)) % h, py = way > 0 ? y + at : y + h - at, cx = x + 6 + scatter(i, 0.57) * (w - 12);
    ctx.globalAlpha = 0.85 * Math.min(1, at / 24, (h - at) / 24);
    if (def.kind === 'light') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(cx + Math.sin(time + i) * 3, py, 1.6 + (i % 3), 0, 7); ctx.stroke();
    } else for (const [width, tone] of [[3, `${INK}80`], [1.6, colour]]) {
      ctx.strokeStyle = tone;
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(cx - 4, py - way * 3); ctx.lineTo(cx, py); ctx.lineTo(cx + 4, py - way * 3); ctx.stroke();
    }
  }
  ctx.restore();
}

// A vanishing ruler: solid while it holds, flickering before it goes, an outline until it returns.
export function drawBlink(ctx, def, tick) {
  const at = (tick + def.start) % (def.on + def.off), x = def.x * T, y = def.y * T, w = def.w * T;
  ctx.save();
  if (at < def.on) {
    const left = def.on - at;
    if (left < 32) { ctx.globalAlpha = left % 8 < 4 ? 0.55 : 1; ctx.translate(Math.sin(tick * 1.9) * 0.8, 0); }
    drawRuler(ctx, x, y, w);
  } else {
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#ffffffb3';
    ctx.strokeRect(x + 0.6, y + 0.6, w - 1.2, 6.8);
    const back = def.on + def.off - at;
    if (back < 24) { ctx.setLineDash([]); ctx.globalAlpha = 0.45 * (1 - back / 24); drawRuler(ctx, x, y, w); }
  }
  ctx.restore();
}
