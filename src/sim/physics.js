import { TILE, COLS, ROWS } from '../config.js';

export const PLAYER_W = 10;
export const PLAYER_H = 14;
export const MAX_RUN = 1.75;
export const ACCEL = 0.25;
export const GRAVITY = 0.35;
export const JUMP_V = -6.2;
export const JUMP_CUT = -2.5;
export const MAX_FALL = 7;
export const MAX_LIFT = 2.6; // Rising speed inside a lift field.
export const COYOTE = 5;
export const BUFFER = 6;
export const WIDTH = COLS * TILE;
export const HEIGHT = ROWS * TILE;

export const playerBox = p => ({ x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H });

// The part of the player that traps can hurt: the drawn body, not the wider collision box.
export const hurtBox = p => ({ x: p.x + 2.5, y: p.y + 2, w: PLAYER_W - 5, h: PLAYER_H - 3 });

export const overlaps = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const approach = (v, target, step) =>
  v < target ? Math.min(v + step, target) : Math.max(v - step, target);

// Returns the solid rectangles touching `box`: tiles plus extra solid blocks.
function hits(box, isSolid, blocks) {
  const found = [];
  const x1 = Math.floor((box.x + box.w - 1e-6) / TILE), y1 = Math.floor((box.y + box.h - 1e-6) / TILE);
  for (let ty = Math.floor(box.y / TILE); ty <= y1; ty++)
    for (let tx = Math.floor(box.x / TILE); tx <= x1; tx++)
      if (isSolid(tx, ty)) found.push({ x: tx * TILE, y: ty * TILE, w: TILE, h: TILE });
  for (const b of blocks) if (overlaps(box, b)) found.push(b);
  return found;
}

export function moveX(p, dx, isSolid, blocks) {
  p.x += dx;
  for (const h of hits(playerBox(p), isSolid, blocks)) {
    p.x = dx > 0 ? Math.min(p.x, h.x - PLAYER_W) : Math.max(p.x, h.x + h.w);
    p.vx = 0;
  }
  if (p.x < 0) { p.x = 0; p.vx = 0; }
}

// Updates velocity from input. `st` holds the coyote, buffer and jumpHeld timers.
// `gravity` is negative inside a lift field.
export function applyInput(st, input, events, gravity = GRAVITY) {
  const p = st.player;
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  p.vx = approach(p.vx, dir * MAX_RUN, ACCEL);
  if (input.jump && !st.jumpHeld) st.buffer = BUFFER;
  else if (st.buffer > 0) st.buffer--;
  st.jumpHeld = input.jump;
  p.vy = gravity < 0 && p.vy <= 0 ? Math.max(p.vy + gravity, Math.min(p.vy, -MAX_LIFT)) : Math.min(p.vy + gravity, MAX_FALL);
  if (st.buffer > 0 && st.coyote > 0) {
    p.vy = JUMP_V + gravity;
    st.buffer = 0;
    st.coyote = 0;
    events.push('jump');
  } else if (!input.jump && gravity > 0 && p.vy < JUMP_CUT) {
    p.vy = JUMP_CUT;
  }
}

// `platforms` are one-way: { x, w, top, prevTop }. Returns the index landed on, or -1.
export function moveY(p, isSolid, blocks, platforms) {
  const prevBottom = p.y + PLAYER_H;
  const falling = p.vy >= 0;
  p.y += p.vy;
  const aimed = p.y;
  p.grounded = false;
  let riding = -1;
  for (const h of hits(playerBox(p), isSolid, blocks)) {
    if (falling) { p.y = Math.min(p.y, h.y - PLAYER_H); p.grounded = true; }
    else p.y = Math.max(p.y, h.y + h.h);
  }
  if (falling) platforms.forEach((m, i) => {
    const across = p.x < m.x + m.w && p.x + PLAYER_W > m.x;
    if (across && prevBottom <= m.prevTop + 0.01 && p.y + PLAYER_H >= m.top) {
      p.y = m.top - PLAYER_H;
      p.grounded = true;
      riding = i;
    }
  });
  if (p.grounded || (!falling && p.y > aimed)) p.vy = 0; // Landed, or bumped into something above.
  return riding;
}
