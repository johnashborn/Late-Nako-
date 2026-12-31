import { TILE } from '../config.js';
import { HEIGHT, PLAYER_W, PLAYER_H, overlaps, playerBox, hurtBox } from './physics.js';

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

// `t` counts ticks since the trap was set off; -1 means it has not been.
export function initTrap(def) {
  switch (def.type) {
    case 'fakeFloor': return { t: -1, gone: false };
    case 'popSpike': return { t: -1, up: false };
    case 'fallCeiling': return { t: -1, phase: 'idle', y: def.y * TILE };
    case 'mover': return moverPos(def, 0);
    case 'door': return { hop: 0 };
    default: throw new Error(`Unknown trap type: ${def.type}`);
  }
}

// Advances one trap in place on an already-cloned state. Returns true if it kills the player.
export function updateTrap(def, live, player, isSolid, events) {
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
    default: return false;
  }
}
