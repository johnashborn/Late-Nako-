import { TILE as T, COLS, ROWS } from './config.js';
import { WIDTH as W, HEIGHT as H, PLAYER_W, PLAYER_H, MAX_RUN } from './sim/physics.js';
import { doorBox, BOULDER_R } from './sim/traps.js';
import { PALETTES, DANGER, GOLD } from './theme.js';
import { glow, paintSky, paintClouds, paintScenery } from './backdrop.js';
import { drawAmbience, CLOUD_SPEED } from './ambience.js';
import { paintTerrain, topOpen, bottomOpen, FRINGE_UP, FRINGE_DOWN } from './terrain.js';
import { drawSpikes, drawRuler, drawDoor, looseBlock } from './props.js';
import { drawBird, drawBoulder, drawBell, drawField, drawBlink } from './hazards.js';
import { drawIntro } from './intro-scene.js';
import { ZOOM_FROM, zoomAt } from './intro.js';
import { drawOutro } from './outro-scene.js';
import { OUTRO_SECONDS, INSIDE } from './outro.js';
import { drawStudent } from './character.js';
import { tileView, trapView } from './view.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The strip of ground under the title screen and the place menu.
const IDLE_ROWS = Array.from({ length: ROWS }, (_, y) => (y >= 14 ? '#' : '.').repeat(COLS));

// Darkens the corners towards the colour of the border, so the picture has no visible edge.
function paintVignette(c, colour) {
  const g = c.createRadialGradient(W / 2, H * 0.5, H * 0.55, W / 2, H * 0.5, W * 0.62);
  g.addColorStop(0, `${colour}00`);
  g.addColorStop(1, `${colour}66`);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const cache = new Map();
  let scale = 1, ox = 0, oy = 0, particles = [], shake = 0, stride = 0, facing = 1, squash = 0, clock = 0, nextDust = 0, atSchool = false;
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
    let off = cache.get(key);
    if (off) cache.delete(key); // Put back below, so the picture used longest ago stays first.
    else {
      if (cache.size >= 16) cache.delete(cache.keys().next().value);
      off = document.createElement('canvas');
      off.width = Math.ceil(W * scale);
      off.height = Math.ceil(H * scale);
      const c = off.getContext('2d');
      c.scale(scale, scale);
      paint(c);
    }
    cache.set(key, off);
    return off;
  }

  const cell = (img, x, y, w, h, dx, dy) =>
    ctx.drawImage(img, x * T * scale, y * T * scale, w * T * scale, h * T * scale, dx, dy, w * T, h * T);
  // One ground cell together with the grass standing on it and whatever hangs from it.
  function turf(img, rows, x, y, dx, dy, hanging = true) {
    const up = topOpen(rows, x, y) ? Math.round(FRINGE_UP * T * scale) / scale / T : 0;
    const down = hanging && bottomOpen(rows, x, y) ? Math.round(FRINGE_DOWN * T * scale) / scale / T : 0;
    cell(img, x, y - up, 1, 1 + up + down, dx, dy - up * T);
  }

  function burst(n, x, y, colours, power, kind = 'dot') {
    for (let i = 0; i < (REDUCED ? n / 4 : n); i++) {
      const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * power;
      particles.push({ x: x + (kind === 'chunk' ? (Math.random() - 0.5) * 20 : 0), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.5, life: 1, fade: 0.8 + Math.random(), size: 1 + Math.random() * 2.2, colour: colours[i % colours.length], kind, spin: Math.random() * 6 });
    }
  }

  // A copy of the picture on screen, for scenes that grow out of it.
  const before = document.createElement('canvas');
  function keepPicture() {
    if (before.width !== canvas.width || before.height !== canvas.height) { before.width = canvas.width; before.height = canvas.height; }
    before.getContext('2d').drawImage(canvas, 0, 0);
    return before.getContext('2d');
  }
  // One soft dust puff, stretched and faded for every use.
  const puff = document.createElement('canvas');
  puff.width = puff.height = 48;
  const soft = puff.getContext('2d');
  soft.fillStyle = glow(soft, 24, 24, 24, '#fff6e4', '#fff6e499', '#fff6e400');
  soft.fillRect(0, 0, 48, 48);

  function dust(n, x, y) {
    for (let i = 0; i < (REDUCED ? 0 : n); i++) {
      const side = i % 2 ? 1 : -1;
      particles.push({ x: x + side * Math.random() * 4, y: y - 0.6, vx: side * (6 + Math.random() * 20), vy: -2 - Math.random() * 9, life: 1, fade: 2 + Math.random(), size: 1.2 + Math.random() * 1.4, colour: '', kind: 'puff', spin: 0 });
    }
  }

  // Turns simulation events into particles and camera shake.
  function emit(events, run, layout) {
    const p = run.seg.player, x = p.x + PLAYER_W / 2, feet = p.y + PLAYER_H, pal = PALETTES[layout.levelIndex];
    const { traps } = layout.segments[run.segmentIndex], rock = run.seg.traps.find((t, i) => traps[i]?.type === 'boulder' && t.phase === 'rolling');
    for (const e of events) {
      if (e === 'jump') { squash = -0.2; dust(5, x, feet); }
      if (e === 'land') { squash = 0.24; dust(7, x, feet); burst(3, x, feet, [pal.top, pal.topLight], 26); }
      if (e === 'spike') burst(10, x + 8, feet, ['#dfe6ff', '#ffffff', DANGER], 70);
      if (e === 'crumble') { burst(20, x, feet + 6, [pal.body[0], pal.edge, pal.top], 70, 'chunk'); dust(8, x, feet + 6); shake = Math.max(shake, 3); }
      if (e === 'slam' && rock?.phase === 'rolling') { dust(12, rock.x, rock.y + BOULDER_R); shake = Math.max(shake, 3); }
      else if (e === 'slam') { burst(12, x, feet, [pal.edge, pal.body[0]], 80, 'chunk'); dust(12, x, feet); shake = 7; }
      if (e === 'rumble') shake = Math.max(shake, 3);
      if (e === 'smash') { const at = run.seg.traps.find(t => t.phase === 'smashed') ?? p; burst(18, at.x, at.y, [pal.edge, pal.body[0], pal.light], 90, 'chunk'); dust(10, at.x, at.y + BOULDER_R); shake = 5; }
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
    const ground = layer(`t${layout.levelIndex}:${def.rows.join('')}`, c => paintTerrain(c, def.rows, layout.levelIndex));

    const abyss = ctx.createLinearGradient(0, 198, 0, 238);
    abyss.addColorStop(0, `${pal.body[1]}00`);
    abyss.addColorStop(0.4, `${pal.body[1]}a6`);
    abyss.addColorStop(1, pal.body[1]);
    ctx.fillStyle = abyss;
    ctx.fillRect(0, 198, W, H - 198);

    for (const d of def.traps) if (d.type === 'field') drawField(ctx, d, REDUCED ? 0 : time);
    def.traps.forEach((d, i) => {
      const live = seg.traps[i], v = trapView(d, live);
      if (d.type === 'popSpike' && v) {
        // Full height the moment they can hurt, so nobody dies to spikes they cannot see.
        drawSpikes(ctx, d.x, d.y, d.w, v.up ? 1 : 0.22);
      } else if (d.type === 'mover') drawRuler(ctx, live.x, live.y, d.w * T);
      else if (d.type === 'blink') drawBlink(ctx, d, seg.tick);
    });

    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (def.rows[y][x] === '^') drawSpikes(ctx, x, y, 1, 1);
    // The ground is one picture until a trap moves part of it.
    const whole = def.traps.every((d, i) => (d.type !== 'fakeFloor' && d.type !== 'fallCeiling') || seg.traps[i].t < 0);
    if (whole) ctx.drawImage(ground, 0, 0, W, H);
    else for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (def.rows[y][x] !== '#') continue;
      const v = tileView(def, seg.traps, x, y);
      if (v.shown) turf(ground, def.rows, x, y, x * T + (v.shaking ? Math.sin(time * 90 + x) * 0.9 : 0), y * T);
    }

    def.traps.forEach((d, i) => {
      const live = seg.traps[i], v = trapView(d, live);
      if (!v) return;
      if (d.type === 'fakeFloor') {
        track.falls[i] += dt;
        const drop = 260 * track.falls[i] ** 2;
        for (let x = d.x; drop < H && x < d.x + d.w; x++) for (let y = d.y; y < ROWS && def.rows[y][x] === '#'; y++) {
          // Pieces tumble as they fall.
          ctx.save();
          ctx.translate((x + 0.5) * T, (y + 0.5) * T + drop * (1 + ((x * 7 + y * 3) % 5) * 0.12));
          ctx.rotate(REDUCED ? 0 : track.falls[i] * (((x * 5 + y * 3) % 5) - 2) * 0.9);
          turf(ground, def.rows, x, y, -T / 2, -T / 2, false);
          ctx.restore();
        }
      } else if (d.type === 'fallCeiling') {
        cell(ground, d.x, d.y, d.w, d.h, d.x * T, v.y);
        looseBlock(ctx, d.x * T, v.y, d.w * T, d.h * T, pal);
      } else if (d.type === 'door') {
        const b = doorBox(d, live);
        if (track.doorX === null) { track.doorX = b.x; track.doorY = b.y; }
        const far = Math.hypot(b.x - track.doorX, b.y - track.doorY);
        const k = Math.min(1, dt * 14);
        track.doorX += (b.x - track.doorX) * k;
        track.doorY += (b.y - track.doorY) * k;
        drawDoor(ctx, track.doorX, track.doorY, far > 2, time);
      } else if (d.type === 'swing') drawBell(ctx, d, live);
      else if (d.type === 'boulder') drawBoulder(ctx, d, live, time, pal);
    });

    if (seg.status !== 'dead') {
      const p = seg.player;
      if (Math.abs(p.vx) > 0.1) facing = Math.sign(p.vx);
      stride += Math.abs(p.vx) * dt * 11;
      if (p.grounded && Math.abs(p.vx) > 1.2 && (nextDust -= dt) <= 0) { nextDust = 0.13; dust(1, p.x + PLAYER_W / 2 - facing * 4, p.y + PLAYER_H); }
      squash *= Math.max(0, 1 - dt * 11);
      if (layout.levelIndex === 2) {
        // A faint light keeps dark hair readable against the dark cave.
        ctx.globalAlpha = 0.2;
        ctx.drawImage(puff, p.x + PLAYER_W / 2 - 26, p.y + PLAYER_H - 35, 52, 52);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = 'rgba(8,10,28,.32)';
      if (p.grounded) { ctx.beginPath(); ctx.ellipse(p.x + 5, p.y + PLAYER_H, 6, 1.4, 0, 0, 7); ctx.fill(); }
      ctx.save();
      ctx.translate(p.x + PLAYER_W / 2, p.y + PLAYER_H);
      ctx.scale(facing, 1);
      drawStudent(ctx, { stride, speed: Math.min(1, Math.abs(p.vx) / MAX_RUN), air: p.grounded ? 0 : p.vy < 0 ? -1 : 1, time, squash: REDUCED ? 0 : squash });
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

  // Birds go over everything, so nothing can hide them.
  function drawBirds({ layout, run }, time) {
    layout.segments[run.segmentIndex].traps.forEach((d, i) => { if (d.type === 'bird') drawBird(ctx, run.seg.traps[i], time, layout.levelIndex === 2); });
  }

  // The opening scene. At its end the camera pulls back from the student, and what appears is the first screen itself.
  function opening(view, level, ground, time) {
    const { t } = view.intro;
    if (t < ZOOM_FROM) { drawIntro(ctx, t, { layer, ground, level, now: time, still: REDUCED }); return; }
    const p = view.run.seg.player, x = p.x + PLAYER_W / 2, feet = p.y + PLAYER_H, zoom = zoomAt(REDUCED ? Infinity : t, x, feet);
    // The picture the camera stopped on fades out over the first screen, so grass and traps do not pop in.
    const old = REDUCED ? 0 : 1 - (t - ZOOM_FROM) / 0.4;
    if (old > 0) keepPicture().drawImage(ground, ox, oy, W * scale, H * scale);
    ctx.save();
    ctx.translate(zoom.x, zoom.y);
    ctx.scale(zoom.size, zoom.size);
    ctx.translate(-zoom.x, -zoom.y);
    world(view, time, 0);
    drawBirds(view, time);
    if (old > 0) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = old;
      ctx.drawImage(before, 0, 0);
      ctx.restore();
      ctx.fillStyle = 'rgba(8,10,28,.32)';
      ctx.beginPath(); ctx.ellipse(x, feet, 6, 1.4, 0, 0, 7); ctx.fill();
      ctx.translate(x, feet);
      drawStudent(ctx, { stride: 0, speed: 0, air: 0, time });
    }
    ctx.restore();
  }

  // The classroom. The camera goes in through the door that the student has just reached.
  function ending(outro, time) {
    const t = outro.done ? OUTRO_SECONDS : outro.t, inside = REDUCED || t >= INSIDE;
    if (inside) drawOutro(ctx, t, { layer, now: time, still: REDUCED });
    else {
      const k = (t / INSIDE) ** 2, x = (track.doorX ?? W / 2 - 8) + 8, y = track.doorY + 18;
      ctx.save();
      ctx.translate(x + (W / 2 - x) * k, y + (H / 2 - y) * k);
      ctx.scale(1 + k * 13, 1 + k * 13);
      ctx.drawImage(before, -ox / scale - x, -oy / scale - y, canvas.width / scale, canvas.height / scale);
      ctx.restore();
    }
    const light = REDUCED ? 0 : inside ? 1 - (t - INSIDE) / 0.4 : (t / INSIDE - 0.4) / 0.6;
    if (light <= 0) return;
    ctx.globalAlpha = light;
    ctx.fillStyle = '#fff1d2';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  function drawParticles(dt) {
    particles = particles.filter(p => (p.life -= dt * p.fade) > 0);
    for (const p of particles) {
      p.vy += (p.kind === 'paper' ? 60 : p.kind === 'puff' ? -6 : 220) * dt;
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
      } else if (p.kind === 'chunk') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin += dt * 6);
        ctx.fillRect(-p.size, -p.size * 0.8, p.size * 2, p.size * 1.6);
        ctx.restore();
      } else if (p.kind === 'puff') {
        const r = p.size * (2.6 - p.life);
        ctx.globalAlpha = p.life * 0.6;
        ctx.drawImage(puff, p.x - r, p.y - r, r * 2, r * 2);
      } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.5, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  function draw(view) {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), time = now / 1000;
    last = now;
    if (view.outro && !atSchool) { keepPicture(); particles = []; shake = 0; }
    atSchool = Boolean(view.outro);
    const level = view.layout?.levelIndex ?? view.outro?.level ?? view.place ?? Math.floor(time / 9) % PALETTES.length;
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
    if (!REDUCED && !view.message) clock += dt;
    ctx.drawImage(layer(`s${level}`, c => paintSky(c, level)), 0, 0, W, H);
    if (level < 2) {
      const clouds = layer(`c${level}`, c => paintClouds(c, level)), at = (clock * CLOUD_SPEED) % W;
      ctx.drawImage(clouds, at, 0, W, H);
      ctx.drawImage(clouds, at - W, 0, W, H);
    }
    ctx.drawImage(layer(`b${level}`, c => paintScenery(c, level)), 0, 0, W, H);
    drawAmbience(ctx, level, clock + 3);
    const ground = () => layer(`i${level}`, c => paintTerrain(c, IDLE_ROWS, level));
    if (view.intro) opening(view, level, ground(), time);
    else if (view.run) world(view, time, view.message ? 0 : dt);
    else if (view.outro) ending(view.outro, time);
    else {
      ctx.fillStyle = 'rgba(8,10,28,.32)';
      ctx.drawImage(ground(), 0, 0, W, H);
      ctx.beginPath(); ctx.ellipse(374, 225, 40, 4, 0, 0, 7); ctx.fill();
      ctx.save();
      ctx.translate(372, 225);
      ctx.scale(7, 7);
      drawStudent(ctx, { stride: time * 11, speed: 1, air: 0, time });
      ctx.restore();
    }
    drawParticles(view.message ? 0 : dt);
    if (view.run && !view.intro) drawBirds(view, time);
    ctx.drawImage(layer(`v${level}`, c => paintVignette(c, PALETTES[level].body[1])), 0, 0, W, H);
    ctx.restore();
  }

  return { draw, emit };
}
