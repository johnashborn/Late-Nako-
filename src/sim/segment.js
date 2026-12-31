import { TILE, COLS, ROWS } from '../config.js';
import { WIDTH, HEIGHT, PLAYER_W, PLAYER_H, COYOTE, GRAVITY, applyInput, moveX, moveY, overlaps, playerBox, hurtBox } from './physics.js';
import { initTrap, updateTrap, moverPos, blinkOn, doorBox, spikeBox } from './traps.js';

// Gravity inside each kind of field. Normal is GRAVITY.
const FIELDS = { light: 0.15, heavy: 0.62, lift: -0.3 };
function gravityAt(def, p) {
  const x = (p.x + PLAYER_W / 2) / TILE, y = (p.y + PLAYER_H / 2) / TILE;
  const f = def.traps.find(d => d.type === 'field' && x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h);
  return f ? FIELDS[f.kind] : GRAVITY;
}

// `roll` picks which flight the birds follow on this attempt.
export function createSegment(def, roll = 0) {
  return {
    tick: 0,
    status: 'playing',
    events: [],
    coyote: COYOTE + 1,
    buffer: 0,
    jumpHeld: false,
    riding: -1,
    player: { x: TILE + 3, y: 13 * TILE - PLAYER_H, vx: 0, vy: 0, grounded: true },
    traps: def.traps.map(d => initTrap(d, roll)),
  };
}

// Whether a terrain cell is solid right now, after fake floors and ceilings have gone.
export function solidAt(def, traps, x, y) {
  if (x < 0 || x >= COLS || y >= ROWS) return false;
  if (def.rows[Math.max(y, 0)][x] !== '#') return false;
  for (let i = 0; i < def.traps.length; i++) {
    const d = def.traps[i], live = traps[i];
    if (d.type === 'fakeFloor' && live.gone && x >= d.x && x < d.x + d.w && y >= d.y && isColumnFrom(def, x, d.y, y)) return false;
    if (d.type === 'fallCeiling' && live.phase !== 'idle' && x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h) return false;
  }
  return true;
}

// A fake floor takes everything solid directly beneath its surface with it.
function isColumnFrom(def, x, top, y) {
  for (let r = top; r <= y; r++) if (def.rows[r][x] !== '#') return false;
  return true;
}

export function stepSegment(def, prev, input) {
  if (prev.status !== 'playing') return prev.events.length ? { ...prev, events: [] } : prev;
  const events = [];
  const st = { ...prev, tick: prev.tick + 1, events, player: { ...prev.player }, traps: prev.traps.map(t => ({ ...t })) };
  const p = st.player;
  const isSolid = (x, y) => solidAt(def, st.traps, x, y);

  const platforms = [], blocks = [];
  def.traps.forEach((d, i) => {
    const live = st.traps[i];
    if (d.type === 'mover') {
      const next = moverPos(d, st.tick);
      platforms.push({ x: next.x, w: d.w * TILE, top: next.y, prevTop: live.y, dx: next.x - live.x });
      Object.assign(live, next);
    } else if (d.type === 'blink') {
      // A vanished ruler keeps its place in the list, out of reach, so `riding` still points at the right one.
      live.on = blinkOn(d, st.tick);
      platforms.push({ x: live.on ? d.x * TILE : -9999, w: d.w * TILE, top: d.y * TILE, prevTop: d.y * TILE, dx: 0 });
    } else if (d.type === 'fallCeiling' && live.phase === 'landed') {
      blocks.push({ x: d.x * TILE, y: live.y, w: d.w * TILE, h: d.h * TILE });
    }
  });

  if (prev.riding >= 0) {
    const m = platforms[prev.riding], vx = p.vx;
    moveX(p, m.dx, isSolid, blocks);
    p.vx = vx;
    p.y = m.top - PLAYER_H;
    m.prevTop = m.top;
  }

  applyInput(st, input, events, gravityAt(def, p));
  moveX(p, p.vx, isSolid, blocks);
  const door = def.traps.findIndex(d => d.type === 'door');
  if (door >= 0 && p.x > WIDTH - PLAYER_W) { p.x = WIDTH - PLAYER_W; p.vx = 0; }
  st.riding = moveY(p, isSolid, blocks, platforms);
  if (p.grounded) {
    if (!prev.player.grounded) events.push('land');
    st.coyote = COYOTE + 1;
  } else if (st.coyote > 0) st.coyote--;

  let dead = p.y > HEIGHT || touchesSpikes(def, p);
  def.traps.forEach((d, i) => { if (updateTrap(d, st.traps[i], p, isSolid, events, st.tick)) dead = true; });

  const cleared = door >= 0
    ? overlaps(playerBox(p), doorBox(def.traps[door], st.traps[door]))
    : p.x + PLAYER_W >= WIDTH;
  if (cleared) { st.status = 'cleared'; events.push('clear'); }
  else if (dead) { st.status = 'dead'; events.push('death'); }
  return st;
}

function touchesSpikes(def, p) {
  const box = hurtBox(p);
  for (let y = Math.max(0, Math.floor(p.y / TILE)); y <= Math.min(ROWS - 1, Math.floor((p.y + PLAYER_H) / TILE)); y++)
    for (let x = Math.max(0, Math.floor(p.x / TILE)); x <= Math.min(COLS - 1, Math.floor((p.x + PLAYER_W) / TILE)); x++)
      if (def.rows[y][x] === '^' && overlaps(box, spikeBox(x, y, 1))) return true;
  return false;
}
