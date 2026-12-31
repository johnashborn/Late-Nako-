import { TILE as T, COLS, ROWS } from './config.js';
import { WIDTH as W, HEIGHT as H, PLAYER_W, PLAYER_H, MAX_RUN } from './sim/physics.js';
import { doorBox } from './sim/traps.js';
import { PALETTES, DANGER, GOLD } from './theme.js';
import { paintBackdrop } from './backdrop.js';
import { drawStudent } from './character.js';
import { tileView, trapView } from './view.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

function paintTerrain(c, def, p) {
  const solid = (x, y) => y >= ROWS || y < 0 || x < 0 || x >= COLS || def.rows[y][x] === '#';
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (def.rows[y][x] !== '#') continue;
    const px = x * T, py = y * T, seed = (x * 73 + y * 151) % 17;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, p.body[1]);
    g.addColorStop(0.72, p.body[0]);
    g.addColorStop(1, p.body[1]);
    c.fillStyle = g;
    c.fillRect(px, py, T, T);
    c.fillStyle = 'rgba(255,255,255,.045)';
    if (seed % 3 === 0) { c.beginPath(); c.roundRect(px + 2 + seed % 5, py + 5 + seed % 4, 7, 4, 2); c.fill(); }
    c.fillStyle = p.edge;
    if (!solid(x - 1, y)) c.fillRect(px, py, 1.2, T);
    if (!solid(x + 1, y)) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(px + T - 1.5, py, 1.5, T); }
    if (!solid(x, y + 1)) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(px, py + T - 2.4, T, 2.4); }
    if (!solid(x, y - 1)) {
      c.fillStyle = p.top;
      c.fillRect(px, py, T, 3.6);
      c.beginPath();
      for (let i = 0; i < 3; i++) c.roundRect(px + i * 5.4, py + 2, 5, 3 + (seed + i * 5) % 4 * 0.8, 2);
      c.fill();
      c.fillStyle = p.topLight;
      c.fillRect(px, py, T, 1.1);
    }
  }
}

function spikes(ctx, x, y, w, rise) {
  const count = w * 2, step = (w * T) / count, h = 13 * rise;
  for (let i = 0; i < count; i++) {
    const cx = x * T + (i + 0.5) * step, base = (y + 1) * T;
    const g = ctx.createLinearGradient(cx - 4, 0, cx + 4, 0);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#c3cbe0');
    g.addColorStop(0.52, '#7d87a6');
    g.addColorStop(1, '#5c6485');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 3.8, base);
    ctx.lineTo(cx, base - h);
    ctx.lineTo(cx + 3.8, base);
    ctx.fill();
  }
  ctx.fillStyle = DANGER;
  ctx.fillRect(x * T, (y + 1) * T - 1.4, w * T, 1.4);
}

function drawDoor(ctx, x, y, running, time) {
  ctx.save();
  ctx.translate(x + 8, y + 32);
  if (running) {
    ctx.strokeStyle = '#2b1a14';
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
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 24 + Math.sin(time * 4) * 8;
  ctx.fillStyle = '#6b3a22';
  ctx.beginPath(); ctx.roundRect(-8, -32, 16, 32, [3, 3, 0, 0]); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#a4602f';
  ctx.beginPath(); ctx.roundRect(-6.4, -30.4, 12.8, 30.4, [2, 2, 0, 0]); ctx.fill();
  ctx.fillStyle = '#ffeaa6';
  ctx.beginPath(); ctx.roundRect(-4, -27.5, 8, 9, 1); ctx.fill();
  ctx.fillStyle = '#8a4d25';
  ctx.beginPath(); ctx.roundRect(-4, -15, 8, 11, 1); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(4.4, -15.5, 1.1, 0, 7); ctx.fill();
  if (running) {
    ctx.fillStyle = '#2b1a14';
    ctx.fillRect(-2.6, -25, 1.5, 3); ctx.fillRect(1.2, -25, 1.5, 3);
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const cache = new Map();
  let scale = 1, ox = 0, oy = 0, particles = [], shake = 0, stride = 0, facing = 1;
  let track = { seg: null, doorX: 0, doorY: 0 }, last = performance.now();

  function resize() {
    const dpr = devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    // Whole device pixels per tile, so there are no seams between cells.
    scale = Math.max(1, Math.floor(Math.min(canvas.width / W, canvas.height / H) * T)) / T;
    ox = Math.round((canvas.width - W * scale) / 2);
    oy = Math.round((canvas.height - H * scale) / 2);
    cache.clear();
  }
  addEventListener('resize', resize);
  resize();

  function layer(key, paint) {
    if (!cache.has(key)) {
      if (cache.size > 24) cache.clear();
      const off = document.createElement('canvas');
      off.width = Math.ceil(W * scale);
      off.height = Math.ceil(H * scale);
      const c = off.getContext('2d');
      c.scale(scale, scale);
      paint(c);
      cache.set(key, off);
    }
    return cache.get(key);
  }

  const cell = (img, x, y, w, h, dx, dy) =>
    ctx.drawImage(img, x * T * scale, y * T * scale, w * T * scale, h * T * scale, dx, dy, w * T, h * T);

  function burst(n, x, y, colours, power, kind = 'dot') {
    for (let i = 0; i < (REDUCED ? n / 4 : n); i++) {
      const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * power;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.5, life: 1, fade: 0.8 + Math.random(), size: 1 + Math.random() * 2.2, colour: colours[i % colours.length], kind, spin: Math.random() * 6 });
    }
  }

  // Turns simulation events into particles and camera shake.
  function emit(events, run, layout) {
    const p = run.seg.player, x = p.x + PLAYER_W / 2, feet = p.y + PLAYER_H, pal = PALETTES[layout.levelIndex];
    for (const e of events) {
      if (e === 'jump' || e === 'land') burst(6, x, feet, ['#ffffffaa', pal.topLight], 28);
      if (e === 'spike') burst(8, x + 8, feet, ['#dfe6ff', DANGER], 60);
      if (e === 'crumble') { burst(22, x, feet + 6, [pal.body[0], pal.edge, pal.top], 70); shake = Math.max(shake, 3); }
      if (e === 'slam') { burst(16, x, feet, [pal.edge, '#ffffff88'], 80); shake = 7; }
      if (e === 'door') burst(14, track.doorX + 8, track.doorY + 16, [GOLD, '#ffffff'], 80);
      if (e === 'clear') burst(20, x, p.y, [GOLD, '#ffffff', pal.topLight], 90);
      if (e === 'death') {
        burst(26, x, p.y + 6, ['#ffffff', DANGER, GOLD], 130);
        burst(12, x, p.y + 6, ['#ffffff', '#eef3ff'], 110, 'paper');
        shake = 9;
      }
    }
  }

  function world(view, time, dt) {
    const { layout, run } = view, def = layout.segments[run.segmentIndex], { seg } = run, pal = PALETTES[layout.levelIndex];
    if (track.def !== def || seg.tick < track.tick) {
      track = { def, tick: 0, doorX: null, doorY: 0, deadFor: 0, falls: def.traps.map(() => 0) };
      particles = particles.filter(p => p.kind === 'paper');
      facing = 1;
    }
    track.tick = seg.tick;
    const ground = layer(`t${layout.levelIndex}:${def.rows.join('')}`, c => paintTerrain(c, def, pal));

    const abyss = ctx.createLinearGradient(0, 13 * T, 0, H);
    abyss.addColorStop(0, `${pal.body[1]}00`);
    abyss.addColorStop(0.7, pal.body[1]);
    ctx.fillStyle = abyss;
    ctx.fillRect(0, 13 * T, W, H - 13 * T);

    def.traps.forEach((d, i) => {
      const live = seg.traps[i], v = trapView(d, live);
      if (d.type === 'popSpike' && v) {
        // Full height the moment they can hurt, so nobody dies to spikes they cannot see.
        spikes(ctx, d.x, d.y, d.w, v.up ? 1 : 0.22);
      } else if (d.type === 'mover') {
        const w = d.w * T;
        ctx.fillStyle = 'rgba(0,0,0,.25)';
        ctx.beginPath(); ctx.roundRect(live.x + 1, live.y + 2, w, 8, 4); ctx.fill();
        const g = ctx.createLinearGradient(0, live.y, 0, live.y + 8);
        g.addColorStop(0, '#f7fbff');
        g.addColorStop(1, '#8fa3c4');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.roundRect(live.x, live.y, w, 8, 4); ctx.fill();
        ctx.fillStyle = GOLD;
        ctx.beginPath(); ctx.roundRect(live.x + 5, live.y + 3.2, w - 10, 1.8, 1); ctx.fill();
      }
    });

    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = def.rows[y][x];
      if (c === '^') spikes(ctx, x, y, 1, 1);
      if (c !== '#') continue;
      const v = tileView(def, seg.traps, x, y);
      if (v.shown) cell(ground, x, y, 1, 1, x * T + (v.shaking ? Math.sin(time * 90 + x) * 0.9 : 0), y * T);
    }

    def.traps.forEach((d, i) => {
      const live = seg.traps[i], v = trapView(d, live);
      if (!v) return;
      if (d.type === 'fakeFloor') {
        track.falls[i] += dt;
        const drop = 260 * track.falls[i] ** 2;
        for (let x = d.x; drop < H && x < d.x + d.w; x++) for (let y = d.y; y < ROWS && def.rows[y][x] === '#'; y++)
          cell(ground, x, y, 1, 1, x * T, y * T + drop * (1 + ((x * 7 + y * 3) % 5) * 0.12));
      } else if (d.type === 'fallCeiling') {
        cell(ground, d.x, d.y, d.w, d.h, d.x * T, v.y);
      } else if (d.type === 'door') {
        const b = doorBox(d, live);
        if (track.doorX === null) { track.doorX = b.x; track.doorY = b.y; }
        const far = Math.hypot(b.x - track.doorX, b.y - track.doorY);
        const k = Math.min(1, dt * 14);
        track.doorX += (b.x - track.doorX) * k;
        track.doorY += (b.y - track.doorY) * k;
        drawDoor(ctx, track.doorX, track.doorY, far > 2, time);
      }
    });

    if (seg.status !== 'dead') {
      const p = seg.player;
      if (Math.abs(p.vx) > 0.1) facing = Math.sign(p.vx);
      stride += Math.abs(p.vx) * dt * 11;
      ctx.fillStyle = 'rgba(0,0,0,.22)';
      if (p.grounded) { ctx.beginPath(); ctx.ellipse(p.x + 5, p.y + PLAYER_H, 6, 1.4, 0, 0, 7); ctx.fill(); }
      ctx.save();
      ctx.translate(p.x + PLAYER_W / 2, p.y + PLAYER_H);
      ctx.scale(facing, 1);
      drawStudent(ctx, { stride, speed: Math.min(1, Math.abs(p.vx) / MAX_RUN), air: p.grounded ? 0 : p.vy < 0 ? -1 : 1, time });
      ctx.restore();
    } else {
      // Knocked up and tumbling off the screen, so a death is unmistakable.
      const p = seg.player, t = (track.deadFor += dt), launch = p.y > H ? 330 : 170;
      ctx.fillStyle = DANGER;
      ctx.globalAlpha = REDUCED ? 0 : Math.max(0, 0.4 - t * 1.6);
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(p.x + PLAYER_W / 2, Math.min(p.y, H) + PLAYER_H / 2 - launch * t + 380 * t * t);
      ctx.rotate(REDUCED ? 0 : t * 9 * facing);
      ctx.translate(0, PLAYER_H / 2);
      ctx.scale(facing, 1);
      drawStudent(ctx, { stride: 0, speed: 0, air: 1, time });
      ctx.restore();
    }
  }

  function drawParticles(dt) {
    particles = particles.filter(p => (p.life -= dt * p.fade) > 0);
    for (const p of particles) {
      p.vy += (p.kind === 'paper' ? 60 : 220) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.colour;
      if (p.kind === 'paper') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin += dt * 5);
        ctx.fillRect(-2.5, -3.2, 5, 6.4);
        ctx.restore();
      } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.7, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  function draw(view) {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), time = now / 1000;
    last = now;
    const level = view.layout?.levelIndex ?? view.place ?? Math.floor(time / 9) % PALETTES.length;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTES[level].body[1];
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    shake = REDUCED ? 0 : shake * Math.max(0, 1 - dt * 9);
    const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    ctx.setTransform(scale, 0, 0, scale, ox + Math.round(sx * scale), oy + Math.round(sy * scale));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.drawImage(layer(`b${level}`, c => paintBackdrop(c, level, PALETTES[level])), 0, 0, W, H);
    if (view.run) world(view, time, view.message ? 0 : dt);
    else {
      ctx.fillStyle = PALETTES[level].body[1];
      ctx.fillRect(0, 236, W, 40);
      ctx.fillStyle = PALETTES[level].top;
      ctx.fillRect(0, 234, W, 4);
      ctx.save();
      ctx.translate(372, 234);
      ctx.scale(7, 7);
      drawStudent(ctx, { stride: time * 11, speed: 1, air: 0, time });
      ctx.restore();
    }
    drawParticles(view.message ? 0 : dt);
    ctx.restore();
  }

  return { draw, emit };
}
