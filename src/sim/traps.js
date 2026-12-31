import { TILE, COLS } from '../config.js';
import { GRAVITY, MAX_FALL, WIDTH, HEIGHT, PLAYER_W, PLAYER_H, overlaps, playerBox, hurtBox } from './physics.js';

export const DOOR_W = 16;
export const DOOR_H = 32;

const px = r => ({ x: r.x * TILE, y: r.y * TILE, w: r.w * TILE, h: r.h * TILE });
const centre = r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

export function moverPos(def, tick) {
  const f = (1 - Math.cos((2 * Math.PI * tick) / def.period)) / 2;
  return { x: (def.x + def.dx * f) * TILE, y: (def.y + def.dy * f) * TILE };
}

export function doorBox(def, live) {
  const at = live.hop === 0 ? def : def.hops[live.hop - 1];
  return { x: at.x * TILE, y: at.y * TILE, w: DOOR_W, h: DOOR_H };
}

export const spikeBox = (x, y, w) => ({ x: x * TILE + 3, y: y * TILE + 6, w: w * TILE - 6, h: TILE - 6 });

export const blinkOn = (def, tick) => (tick + def.start) % (def.on + def.off) < def.on;

export function swingPos(def, tick) {
  const a = def.arc * Math.sin((2 * Math.PI * tick) / def.period);
  return { x: def.x * TILE + Math.sin(a) * def.len, y: def.y * TILE + Math.cos(a) * def.len };
}
export const BELL_R = 8, BOULDER_R = 10;
const around = (at, w, h) => ({ x: at.x - w / 2, y: at.y - h / 2, w, h });
// The parts that hurt are a little smaller than what is drawn.
export const bellBox = at => around(at, 12, 12);
export const boulderBox = at => around(at, 14, 14);
export const birdBox = at => around(at, 10, 7);

// A bird hovers beside the student, screeches, then swoops down through one marked spot and up again.
export const BIRD_WARN = 30, BIRD_REACH = 34, BIRD_SIDE = 120, BIRD_Y = 64;

function updateBird(def, live, player, events) {
  const c = centre(playerBox(player));
  live.t++;
  if (live.phase === 'hover') {
    live.x += (c.x - live.dir * BIRD_SIDE - live.x) * 0.1;
    live.y += (BIRD_Y - live.y) * 0.1;
    if (live.t < def.flights[live.flight][live.dive]) return false;
    // Aim where the student will be if they carry on like this. The spot is fixed from here on.
    Object.assign(live, { phase: 'warn', t: 0, tx: Math.min(WIDTH - 8, Math.max(8, c.x + player.vx * (BIRD_WARN + BIRD_REACH))), ty: c.y });
    events.push('screech');
    return false;
  }
  if (live.phase === 'warn') {
    const k = live.t / BIRD_WARN;
    live.x += (live.tx - live.dir * BIRD_SIDE - live.x) * k;
    live.y += (BIRD_Y - live.y) * k;
    if (live.t >= BIRD_WARN) { live.phase = 'dive'; live.t = 0; events.push('swoop'); }
    return false;
  }
  const u = live.t / BIRD_REACH - 1;
  live.x = live.tx + live.dir * BIRD_SIDE * u;
  live.y = live.ty - (live.ty - BIRD_Y) * u * u;
  if (u >= 1) Object.assign(live, { phase: 'hover', t: 0, dir: -live.dir, dive: (live.dive + 1) % def.flights[live.flight].length });
  return overlaps(hurtBox(player), birdBox(live));
}

const boulderStart = def => ({ phase: 'idle', x: def.x * TILE, y: (def.y + 1) * TILE - BOULDER_R, vy: 0 });

function updateBoulder(def, live, player, isSolid, events) {
  if (live.t < 0 && !overlaps(playerBox(player), px(def.trigger))) return false;
  live.t++;
  if (live.t === 0) events.push('rumble');
  if (def.every && live.t >= def.every) { Object.assign(live, boulderStart(def), { t: 0 }); events.push('rumble'); }
  if (live.phase === 'idle' && live.t >= def.delay) live.phase = 'rolling';
  if (live.phase !== 'rolling') return false;
  // Past the edges of the screen the ground carries on as it was.
  const solid = (x, y) => isSolid(Math.min(COLS - 1, Math.max(0, Math.floor(x / TILE))), Math.floor(y / TILE));
  live.x += def.dir * def.speed;
  if (solid(live.x + def.dir * BOULDER_R, live.y)) { live.phase = 'smashed'; events.push('smash'); return false; }
  live.vy = Math.min(live.vy + GRAVITY, MAX_FALL);
  live.y += live.vy;
  const foot = live.y + BOULDER_R;
  if (solid(live.x - 5, foot) || solid(live.x + 5, foot)) {
    if (live.vy > 3) events.push('slam');
    live.y = Math.floor(foot / TILE) * TILE - BOULDER_R;
    live.vy = 0;
  }
  if (live.y > HEIGHT + BOULDER_R || live.x < -40 || live.x > WIDTH + 40) live.phase = 'gone';
  return overlaps(hurtBox(player), boulderBox(live));
}

// `t` counts ticks since the trap was set off; -1 means it has not been.
export function initTrap(def, roll = 0) {
  switch (def.type) {
    case 'fakeFloor': return { t: -1, gone: false };
    case 'popSpike': return { t: -1, up: false };
    case 'fallCeiling': return { t: -1, phase: 'idle', y: def.y * TILE };
    case 'mover': return moverPos(def, 0);
    case 'door': return { hop: 0 };
    case 'field': return {};
    case 'blink': return { on: blinkOn(def, 0) };
    case 'swing': return swingPos(def, 0);
    case 'boulder': return { t: -1, ...boulderStart(def) };
    case 'bird': return { phase: 'hover', t: 0, dive: 0, flight: roll % def.flights.length, dir: def.dir, x: -30, y: BIRD_Y, tx: 0, ty: 0 };
    default: throw new Error(`Unknown trap type: ${def.type}`);
  }
}

// Advances one trap in place on an already-cloned state. Returns true if it kills the player.
export function updateTrap(def, live, player, isSolid, events, tick) {
  const box = playerBox(player);
  switch (def.type) {
    case 'fakeFloor': {
      if (live.gone) return false;
      const on = player.grounded && player.y + PLAYER_H === def.y * TILE
        && player.x < (def.x + def.w) * TILE && player.x + PLAYER_W > def.x * TILE;
      if (live.t < 0 && !on) return false;
      if (++live.t >= def.delay) { live.gone = true; events.push('crumble'); }
      return false;
    }
    case 'popSpike': {
      if (!live.up) {
        if (live.t < 0 && !overlaps(box, px(def.trigger))) return false;
        if (++live.t < def.delay) return false;
        live.up = true;
        events.push('spike');
      }
      return overlaps(hurtBox(player), spikeBox(def.x, def.y, def.w));
    }
    case 'fallCeiling': {
      if (live.phase === 'idle') {
        if (live.t < 0 && !overlaps(box, px(def.trigger))) return false;
        if (++live.t < def.delay) return false;
        live.phase = 'falling';
      }
      if (live.phase !== 'falling') return false;
      live.y += def.speed;
      const row = Math.floor((live.y + def.h * TILE) / TILE);
      for (let x = def.x; x < def.x + def.w; x++) {
        if (!isSolid(x, row)) continue;
        live.y = (row - def.h) * TILE;
        live.phase = 'landed';
        events.push('slam');
        break;
      }
      if (live.y > HEIGHT) live.phase = 'gone';
      const block = { x: def.x * TILE, y: live.y, w: def.w * TILE, h: def.h * TILE };
      if (overlaps(hurtBox(player), block)) return true;
      // Landed on the player's edge without hitting them: nudge them clear of the new wall.
      if (live.phase === 'landed' && overlaps(box, block))
        player.x = centre(box).x < centre(block).x ? block.x - PLAYER_W : block.x + block.w;
      return false;
    }
    case 'door': {
      const a = centre(box), b = centre(doorBox(def, live));
      if (live.hop < def.hops.length && Math.hypot(a.x - b.x, a.y - b.y) < def.range * TILE) {
        live.hop++;
        events.push('door');
      }
      return false;
    }
    case 'swing': return overlaps(hurtBox(player), bellBox(Object.assign(live, swingPos(def, tick))));
    case 'boulder': return updateBoulder(def, live, player, isSolid, events);
    case 'bird': return updateBird(def, live, player, events);
    default: return false;
  }
}
