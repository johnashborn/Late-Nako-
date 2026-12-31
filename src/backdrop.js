import { WIDTH as W, HEIGHT as H } from './sim/physics.js';
import { createRng } from './rng.js';

const rect = (c, x, y, w, h, colour, r = 0) => {
  c.fillStyle = colour;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};

function palm(c, x, base, h, colour) {
  c.strokeStyle = colour;
  c.lineCap = 'round';
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(x, base);
  c.quadraticCurveTo(x + 2, base - h * 0.6, x + h * 0.14, base - h);
  c.stroke();
  const tx = x + h * 0.14, ty = base - h;
  c.lineWidth = 2.2;
  for (const [dx, dy] of [[-17, 5], [-14, -4], [-5, -9], [6, -9], [14, -3], [17, 6]]) {
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(tx + dx * 0.5, ty + dy - 5, tx + dx, ty + dy + 3);
    c.stroke();
  }
}

function campus(c, p, rng) {
  for (let i = 0; i < 6; i++) rect(c, i * 88 - 20, 118 + rng.int(18), 74, 110, p.far, 2);
  const building = (x, y, w, colour) => {
    rect(c, x, y, w, 140, colour, 3);
    rect(c, x - 5, y - 5, w + 10, 7, p.near, 2);
    for (let r = 0; r < 3; r++) for (let i = 0; i < Math.floor(w / 17); i++)
      rect(c, x + 7 + i * 17, y + 11 + r * 25, 10, 14, (i * 3 + r) % 4 ? '#c9eef0' : '#ffe6a3', 1.5);
  };
  building(30, 112, 130, p.mid);
  building(196, 96, 104, p.mid);
  building(338, 118, 126, p.mid);
  c.fillStyle = p.near;
  c.beginPath();
  c.moveTo(186, 92);
  c.lineTo(248, 66);
  c.lineTo(310, 92);
  c.fill();
  for (const [x, h] of [[14, 78], [178, 62], [322, 82], [470, 70]]) palm(c, x, 212, h, p.near);
}

function hills(c, p, rng) {
  const row = (base, size, gap, colour, shade) => {
    for (let x = -20 - rng.int(20); x < W + size; x += gap + rng.int(14)) {
      const s = size + rng.int(18), g = c.createLinearGradient(x - s, 0, x + s, 0);
      g.addColorStop(0, colour);
      g.addColorStop(1, shade);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - s, base);
      c.bezierCurveTo(x - s * 0.55, base - s * 0.35, x - s * 0.45, base - s * 1.15, x, base - s * 1.15);
      c.bezierCurveTo(x + s * 0.45, base - s * 1.15, x + s * 0.55, base - s * 0.35, x + s, base);
      c.fill();
    }
  };
  row(190, 44, 52, '#dca473', p.far);
  row(214, 58, 78, '#bd7f50', p.mid);
  row(236, 46, 84, '#8b5735', p.near);
  for (const [x, h] of [[70, 46], [262, 40], [410, 50]]) palm(c, x, 226, h, '#4d3424');
}

function cave(c, p, rng) {
  const ray = c.createLinearGradient(250, 0, 210, H);
  ray.addColorStop(0, 'rgba(190,255,240,.45)');
  ray.addColorStop(1, 'rgba(190,255,240,0)');
  c.fillStyle = ray;
  c.beginPath();
  c.moveTo(222, 0); c.lineTo(276, 0); c.lineTo(330, H); c.lineTo(120, H);
  c.fill();
  const teeth = (colour, down, n, min, span) => {
    c.fillStyle = colour;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * (W / n) + rng.int(16) - 8, h = min + rng.int(span), w = 9 + rng.int(12);
      const y0 = down ? 30 : 216, y1 = down ? 48 + h : 210 - h;
      c.beginPath();
      c.moveTo(x - w, y0);
      c.quadraticCurveTo(x - 2, y0, x, y1);
      c.quadraticCurveTo(x + 2, y0, x + w, y0);
      c.fill();
    }
  };
  teeth(p.far, true, 13, 30, 60);
  teeth(p.far, false, 11, 14, 34);
  teeth(p.mid, true, 9, 14, 48);
  const pool = c.createLinearGradient(0, 184, 0, 220);
  pool.addColorStop(0, '#48d9cf');
  pool.addColorStop(1, '#136074');
  c.globalAlpha = 0.55;
  c.fillStyle = pool;
  c.beginPath();
  c.ellipse(230, 212, 190, 24, 0, 0, 7);
  c.fill();
  c.globalAlpha = 1;
  teeth(p.near, false, 7, 6, 22);
}

const SCENES = [campus, hills, cave];

// Paints the scenery for one level in world units; the caller caches the result.
export function paintBackdrop(c, levelIndex, palette) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  palette.sky.forEach((s, i) => sky.addColorStop(i / 2, s));
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  if (levelIndex < 2) {
    const sun = c.createRadialGradient(376, 84, 4, 376, 84, 90);
    sun.addColorStop(0, 'rgba(255,255,240,.95)');
    sun.addColorStop(0.18, 'rgba(255,248,214,.7)');
    sun.addColorStop(1, 'rgba(255,248,214,0)');
    c.fillStyle = sun;
    c.fillRect(0, 0, W, H);
  }
  SCENES[levelIndex](c, palette, createRng(levelIndex + 5));
  // Haze keeps the scenery behind the play area.
  const haze = c.createLinearGradient(0, 100, 0, H);
  haze.addColorStop(0, `${palette.sky[2]}00`);
  haze.addColorStop(1, `${palette.sky[2]}99`);
  c.fillStyle = haze;
  c.fillRect(0, 0, W, H);
}
