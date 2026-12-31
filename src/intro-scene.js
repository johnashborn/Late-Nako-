import { WIDTH as W, HEIGHT as H } from './sim/physics.js';
import { WAKE_ENDS, STREET_ENDS, INTRO_SECONDS, WAKES, LEAVES } from './intro.js';
import { fade, glow, paintSky, paintClouds, tree, palm } from './backdrop.js';
import { drawStudent } from './character.js';
import { drawDoor, poly, box, INK } from './props.js';
import { createRng } from './rng.js';
import { DANGER, GOLD, GAME_TITLE } from './theme.js';

// The pictures of the opening scene, in world units. `layer` keeps what does not move, as in render.js.

const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => 1 - (1 - clamp(v)) ** 3;
const oval = (c, x, y, rx, ry, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const line = (c, colour, width, ...points) => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};

function student(ctx, x, y, size, pose, turn = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  drawStudent(ctx, { stride: 0, speed: 0, air: 0, time: 1, ...pose });
  ctx.restore();
}

function bubble(ctx, x, y, size, text) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.rotate(-0.05);
  for (const [grow, fill] of [[2.4, INK], [0, '#ffffff']]) {
    poly(ctx, fill, [-52 - grow, 12], [-74 - grow * 1.4, 40 + grow], [-24 + grow, 18]);
    box(ctx, -76 - grow, -23 - grow, 152 + grow * 2, 46 + grow * 2, fill, 14 + grow);
  }
  ctx.fillStyle = DANGER;
  ctx.font = "700 23px Bahnschrift, 'Segoe UI', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1.5);
  ctx.restore();
}

// ---- The bedroom ----

const BED = { x: 74, w: 222, y: 186 }, CLOCK = { x: 333, y: 164 };

function paintRoom(c) {
  box(c, 0, 0, W, H, fade(c, 0, 0, W, 0, '#b9d3cf', '#d8e6d6', '#f7ecc8'));
  for (let x = 6; x < W; x += 24) box(c, x, 0, 1, 218, '#ffffff40');
  box(c, 0, 214, W, 58, fade(c, 0, 214, 0, H, '#b07a4c', '#7c5032'));
  for (const y of [226, 241, 259]) box(c, 0, y, W, 0.9, '#5d3a2466');
  for (let i = 0; i < 12; i++) box(c, (i * 97) % W, [215, 227, 242][i % 3], 0.9, 12, '#5d3a2466');
  box(c, 0, 207, W, 8, '#f6efdc');
  box(c, 0, 213.4, W, 1.4, '#8a5a3a');
  // Morning outside the window, and its light on the floor.
  box(c, 368, 44, 88, 104, '#6f4a30', 2);
  c.save();
  c.beginPath(); c.rect(374, 50, 76, 92); c.clip();
  c.fillStyle = fade(c, 0, 50, 0, 142, '#69b7e6', '#d9f1ee');
  c.fillRect(374, 50, 76, 92);
  c.fillStyle = glow(c, 430, 74, 40, '#fffbe0', '#fff2b0aa', '#fff2b000');
  c.fillRect(374, 30, 80, 90);
  tree(c, 392, 150, 62, ['#3b8a5c', '#58ab68', '#94cf74'], createRng(4));
  c.restore();
  box(c, 410, 50, 4, 92, '#6f4a30');
  box(c, 374, 94, 76, 4, '#6f4a30');
  box(c, 362, 146, 100, 6, '#8a6040', 1.5);
  for (const [x, s] of [[366, 1], [458, -1]]) {
    poly(c, '#e2734f', [x - s * 8, 40], [x + s * 20, 40], [x + s * 12, 96], [x + s * 2, 128], [x - s * 8, 128]);
    for (const dx of [0, 7, 13]) line(c, '#b8502f66', 1.4, [x + s * dx, 42], [x + s * (dx * 0.6 - 2), 122]);
  }
  box(c, 352, 36, 120, 4, '#6f4a30', 2);
  poly(c, '#fff3c438', [374, 214], [450, 214], [398, H], [300, H]);
  // Class timetable and a shelf of books.
  box(c, 268, 60, 66, 54, INK, 2);
  box(c, 269.4, 61.4, 63.2, 51.2, '#fffdf2', 1.4);
  box(c, 269.4, 61.4, 63.2, 10, '#1f6fd6', 1.4);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) box(c, 273 + col * 11.6, 75 + row * 9, 9.4, 6.6, row === 0 && col === 2 ? DANGER : ['#cfe0f4', '#d9ecd0', '#fbe6b4'][(row + col) % 3], 1);
  box(c, 92, 96, 96, 5, '#8a5a3a', 1);
  [[96, 26, '#d9483b'], [105, 30, '#2f7dc0'], [115, 24, '#f0b13e'], [123, 28, '#3f9463'], [133, 22, '#7a58b8']].forEach(([x, h, colour]) => { box(c, x, 96 - h, 8, h, colour, 1); box(c, x + 1.4, 96 - h + 4, 5.2, 2, '#ffffff99'); });
  poly(c, '#e9d7a8', [160, 96], [163, 80], [177, 80], [180, 96]);
  oval(c, 170, 74, 13, 8, '#4da262');
  oval(c, 174, 70, 8, 5, '#8ccc6c');
  // Bed frame, slippers and the bedside table.
  box(c, BED.x - 16, 134, 12, 84, INK, 4);
  box(c, BED.x - 14.6, 135.4, 9.2, 81, '#a86b3e', 3);
  box(c, 306, 178, 56, 4.6, INK, 2);
  box(c, 307, 179, 54, 3, '#c08450', 1);
  box(c, 311, 182, 46, 36, INK, 2);
  box(c, 312.4, 183, 43.2, 33.6, '#a86b3e', 1.4);
  for (const y of [186, 201]) { box(c, 316, y, 36, 12, '#c08450', 1.4); oval(c, 334, y + 6, 1.8, 1.8, INK); }
  for (const x of [236, 254]) { oval(c, x, 232, 8.4, 3.6, INK); oval(c, x, 231.4, 7.2, 2.8, '#2f7dc0'); line(c, '#ffffff', 1.4, [x - 1, 229.6], [x + 3, 231.4], [x - 1, 233]); }
}

function drawClock(ctx, ringing, t) {
  ctx.save();
  ctx.translate(CLOCK.x + (ringing ? Math.sin(t * 90) * 2 : 0), CLOCK.y);
  ctx.rotate(ringing ? Math.sin(t * 70) * 0.13 : 0);
  if (ringing) for (const s of [-1, 1]) for (const r of [22, 28]) {
    ctx.strokeStyle = DANGER;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -4, r + Math.sin(t * 40) * 1.4, s > 0 ? -0.75 : Math.PI - 0.35, s > 0 ? 0.35 : Math.PI + 0.75); ctx.stroke();
  }
  for (const s of [-1, 1]) { line(ctx, INK, 3, [s * 7, 9], [s * 10, 14]); oval(ctx, s * 8.5, -12.5, 6.4, 5, INK); oval(ctx, s * 8.5, -12.5, 5, 3.6, GOLD); }
  oval(ctx, 0, 0, 14.6, 14.6, INK);
  oval(ctx, 0, 0, 13, 13, '#d9483b');
  oval(ctx, 0, 0, 10, 10, '#fffdf2');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; oval(ctx, Math.cos(a) * 8.2, Math.sin(a) * 8.2, 0.7, 0.7, INK); }
  // Five minutes to eight.
  for (const [part, len, width] of [[7.92 / 12, 5, 2], [55 / 60, 7.4, 1.3]]) { const a = part * Math.PI * 2 - Math.PI / 2; line(ctx, INK, width, [0, 0], [Math.cos(a) * len, Math.sin(a) * len]); }
  ctx.restore();
}

function bedroom(ctx, t, layer, still) {
  ctx.drawImage(layer('intro-room', paintRoom), 0, 0, W, H);
  const up = clamp((t - WAKES) / 0.28), gone = clamp((t - LEAVES) / 0.6), awake = t >= WAKES;
  box(ctx, BED.x - 6, BED.y, BED.w, 26, INK, 5);
  box(ctx, BED.x - 4.6, BED.y + 1.4, BED.w - 2.8, 23, '#f5f0e2', 4);
  box(ctx, BED.x - 4.6, BED.y + 14, BED.w - 2.8, 3, '#8fb4d9');
  for (const x of [BED.x + 2, BED.x + BED.w - 16]) box(ctx, x, BED.y + 25, 7, 8, INK, 1);
  box(ctx, BED.x - 1, BED.y - 11, 46, 14, INK, 7);
  box(ctx, BED.x + 0.4, BED.y - 9.6, 43.2, 11.2, '#ffffff', 6);

  const run = (t - LEAVES) * 11;
  const sleeper = () => student(ctx, 200, BED.y - 17 + Math.sin(t * 3) * 0.5, 6, { time: 0.05 }, -Math.PI / 2);
  const riser = () => student(ctx, 200 - 14 * up, BED.y - 17 + 18 * up - Math.sin(up * Math.PI) * 34, 6, { air: 1 }, (-Math.PI / 2) * (1 - up));
  const runner = () => student(ctx, 186 + ease(gone) * 60 + gone * gone * 320, BED.y + 1 + clamp(gone * 2.4) * 46 - Math.sin(clamp(gone * 1.8) * Math.PI) * 40, 6, gone > 0.45 ? { stride: run, speed: 1 } : { air: -1 });

  if (!awake) {
    sleeper();
    // The front of the mattress hides what sinks into it.
    box(ctx, BED.x + 10, BED.y + 1.4, BED.w - 18, 12.6, '#f5f0e2');
    box(ctx, BED.x + 10, BED.y, BED.w - 18, 1.6, INK);
    box(ctx, BED.x + 10, BED.y + 14, BED.w - 18, 10.4, '#f5f0e2');
    box(ctx, BED.x + 10, BED.y + 14, BED.w - 18, 3, '#8fb4d9');
  }
  // The blanket rises and falls with each breath, then is thrown back.
  const puffed = awake ? 0 : 30 + Math.sin(t * 3) * 1.8, left = awake ? 214 + ease((t - WAKES) / 0.3) * 24 : 124, top = BED.y - puffed - (awake ? 13 : 0);
  for (const [grow, colour] of [[1.5, INK], [0, '#2f7dc0']]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(left - grow, BED.y + 15 + grow);
    ctx.quadraticCurveTo(left - 3 - grow, top - grow, left + 22, top - grow);
    if (!awake) { ctx.lineTo(178, top + 3 - grow); ctx.quadraticCurveTo(186, BED.y - 50 - grow, 202, BED.y - 49 - grow); }
    ctx.quadraticCurveTo(BED.x + BED.w - 40, top + (awake ? -3 : 6) - grow, BED.x + BED.w - 6 + grow, BED.y - 2);
    ctx.lineTo(BED.x + BED.w - 5 + grow, BED.y + 17 + grow);
    ctx.fill();
  }
  for (const k of [0.25, 0.5, 0.75]) { const x = left + (BED.x + BED.w - left) * k; line(ctx, '#ffffff4d', 4, [x, BED.y - puffed * 0.8], [x - 4, BED.y + 13]); }
  if (awake) (gone > 0 ? runner : riser)();

  drawClock(ctx, t > 0.2 && t < LEAVES && !still, t);
  if (!awake) {
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    for (const i of [0, 1, 2]) {
      const k = (t * 0.7 + i / 3) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI);
      ctx.font = `700 ${9 + k * 12}px Bahnschrift, 'Segoe UI', sans-serif`;
      ctx.fillText('z', 104 + k * 26 + Math.sin(k * 6) * 4, 150 - k * 44);
    }
    ctx.globalAlpha = 1;
  }
  const shout = clamp((t - WAKES - 0.2) / 0.16);
  if (shout > 0 && t < LEAVES + 0.35) bubble(ctx, 296, 82, (0.7 + shout * 0.36) * (shout < 1 ? 1.1 : 1) + (still ? 0 : Math.sin(t * 30) * 0.012), GAME_TITLE.toUpperCase());
}

// ---- The street ----

function house(c, x, w, h, wall, top, door) {
  const y = 208 - h;
  box(c, x, y, w, h, fade(c, x, 0, x + w, 0, wall, '#fff4dc'));
  poly(c, top, [x - 8, y + 3], [x + 10, y - 20], [x + w - 10, y - 20], [x + w + 8, y + 3]);
  for (let i = 0; i < w - 14; i += 7) line(c, '#00000022', 1, [x + 9 + i, y - 18], [x + i * 1.1 - 2, y + 1]);
  box(c, x - 8, y + 1.6, w + 16, 2.4, '#00000040', 1);
  box(c, x + w - 24, 208 - 38, 16, 38, door, 1);
  oval(c, x + w - 11.6, 208 - 18, 1.1, 1.1, GOLD);
  box(c, x + 8, y + 14, 26, 20, '#5b7d92', 1);
  for (let i = 0; i < 5; i++) box(c, x + 9.4, y + 15.6 + i * 3.7, 23.2, 2.4, '#cdeaf0', 0.6);
  box(c, x + 6, y + 34, 30, 2.4, '#fffaf0', 0.8);
  for (let i = 0; i < 3; i++) { oval(c, x + 12 + i * 9, y + 33, 4.6, 3.6, '#3f9463'); oval(c, x + 12 + i * 9, y + 31, 1.5, 1.5, ['#ff7d9c', '#ffd35c', '#ffffff'][i]); }
}

function store(c, x) {
  box(c, x, 142, 84, 66, '#f7dca8');
  box(c, x + 6, 164, 72, 26, '#4a3530', 1);
  for (let i = 0; i < 9; i++) box(c, x + 9 + i * 7.6, 164, 5, 7 + (i * 5) % 6, ['#ffd35c', '#ff7d5c', '#7dc9ff', '#9be08a'][i % 4], 0.8);
  for (let i = 0; i < 5; i++) { box(c, x + 10 + i * 13, 180, 8, 10, ['#d9483b', '#fff1c9', '#3f9463'][i % 3], 2); box(c, x + 9 + i * 13, 178, 10, 3, '#8b97ad', 1); }
  box(c, x + 2, 190, 80, 5, '#8a5a3a', 1);
  for (let i = 0; i < 8; i++) poly(c, i % 2 ? '#ffffff' : '#d9483b', [x - 4 + i * 11.5, 164], [x + 2 + i * 10, 146], [x + 12 + i * 10, 146], [x + 7.5 + i * 11.5, 164]);
  box(c, x + 6, 124, 72, 20, INK, 2);
  box(c, x + 7.4, 125.4, 69.2, 17.2, '#1f6fd6', 1.4);
  c.fillStyle = '#ffffff';
  c.font = "700 10px Bahnschrift, 'Segoe UI', sans-serif";
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('SARI-SARI', x + 42, 134.6);
}

// One strip as wide as the world that repeats, so nothing may cross its edges except the wires.
function paintStreet(c) {
  const rng = createRng(8), leaves = ['#2f7d54', '#4da262', '#8ccc6c'];
  box(c, 0, 196, W, 14, '#5aa565');
  palm(c, 116, 208, 92, '#6b4a38', '#3b7d4a', '#7dbb5c');
  tree(c, 268, 208, 86, leaves, rng, 0.5);
  palm(c, 438, 208, 82, '#6b4a38', '#3b7d4a', '#7dbb5c');
  house(c, 18, 82, 62, '#8fc9c4', '#c9553c', '#7a4a30');
  store(c, 146);
  house(c, 316, 92, 72, '#f2b8a0', '#4f7f9c', '#3f5f7a');
  for (const x of [128, 368]) { box(c, x - 1.6, 66, 3.2, 142, '#7b6654'); box(c, x - 13, 74, 26, 2.6, '#7b6654'); for (const dx of [-11, 0, 11]) box(c, x + dx - 1, 70, 2, 4, '#dfe6ee', 0.6); }
  c.strokeStyle = '#2b3550b3';
  c.lineWidth = 0.8;
  for (const from of [-112, 128, 368]) for (const dx of [-11, 0, 11]) { c.beginPath(); c.moveTo(from + dx, 71); c.quadraticCurveTo(from + 120 + dx, 96, from + 240 + dx, 71); c.stroke(); }
}

function jeepney(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 40) * 0.6);
  box(ctx, -76, -58, 122, 46, INK, 7);
  box(ctx, -74.4, -56.4, 118.8, 42.8, '#dfe6f0', 6);
  box(ctx, -98, -36, 40, 24, INK, 5);
  box(ctx, -96.4, -34.4, 40, 21, '#dfe6f0', 4);
  box(ctx, -96.4, -24, 140.8, 5, '#d9483b');
  box(ctx, -96.4, -19, 140.8, 3, GOLD);
  for (let i = 0; i < 4; i++) box(ctx, -42 + i * 21, -47, 17, 16, '#3d5a75', 2);
  poly(ctx, '#9fd2e8', [-70, -47], [-50, -47], [-50, -32], [-74, -32]);
  box(ctx, -78, -63, 126, 7, INK, 3);
  box(ctx, -76.6, -61.6, 123, 4.2, '#1f6fd6', 2);
  for (let i = 0; i < 6; i++) box(ctx, -70 + i * 20, -61.6, 8, 4.2, GOLD, 1);
  oval(ctx, -95, -27, 3, 3.6, '#fff3b0');
  for (const wx of [-74, 24]) { oval(ctx, wx, -9, 11.4, 11.4, INK); oval(ctx, wx, -9, 5.4, 5.4, '#b9c3d6'); line(ctx, '#5c6780', 1.6, [wx - Math.cos(t * 20) * 4.4, -9 + Math.sin(t * 20) * 4.4], [wx + Math.cos(t * 20) * 4.4, -9 - Math.sin(t * 20) * 4.4]); }
  ctx.restore();
}

function street(ctx, t, layer, still) {
  const u = t - WAKE_ENDS, moved = u * 250;
  ctx.drawImage(layer('s0', c => paintSky(c, 0)), 0, 0, W, H);
  ctx.drawImage(layer('c0', c => paintClouds(c, 0)), -((u * 12) % W), 0, W, H);
  ctx.drawImage(layer('c0', c => paintClouds(c, 0)), W - ((u * 12) % W), 0, W, H);
  const strip = layer('intro-street', paintStreet), at = moved % W;
  ctx.drawImage(strip, -at, 0, W, H);
  ctx.drawImage(strip, W - at, 0, W, H);
  box(ctx, 0, 208, W, 9, '#d8cfbd');
  box(ctx, 0, 216, W, 2, '#8f8778');
  box(ctx, 0, 218, W, H - 218, fade(ctx, 0, 218, 0, H, '#5d6678', '#3f4759'));
  for (let i = 0; i < 8; i++) box(ctx, ((i * 80 - moved) % 640 + 640) % 640 - 80, 233, 38, 3, '#f4e6b0', 1);
  jeepney(ctx, 640 - u * 420, 240, t);
  if (!still) for (let i = 0; i < 9; i++) { const x = ((i * 131 - moved * 2.6) % 700 + 700) % 700 - 110, y = 60 + (i * 47) % 150; line(ctx, '#ffffff8c', 1.4, [x, y], [x + 46 + (i % 3) * 18, y]); }
  const x = 206 + Math.sin(u * 2.2) * 16, y = 258, stride = u * 15;
  oval(ctx, x, y, 34, 4, '#0a0e2059');
  for (let i = 0; i < 5; i++) { const k = (u * 2.4 + i / 5) % 1; ctx.globalAlpha = (1 - k) * 0.7; oval(ctx, x - 22 - k * 74, y - 4 - k * 13, 4 + k * 9, 3.4 + k * 7, '#f3ead6'); }
  ctx.globalAlpha = 1;
  student(ctx, x, y, 6.6, { stride, speed: 1, time: t });
  // Breakfast: a pandesal held between the teeth.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(6.6, 6.6);
  ctx.rotate(0.1);
  ctx.translate(4, -11.7 - Math.abs(Math.cos(stride)) * 0.7);
  oval(ctx, 0, 0, 1.95, 1.35, INK);
  oval(ctx, 0, 0, 1.55, 0.95, '#d99a4e');
  oval(ctx, 0.2, -0.3, 1, 0.42, '#f3c886');
  ctx.restore();
}

// ---- The chosen place ----

function chase(ctx, t, ground, still) {
  const u = t - STREET_ENDS, floor = 225;
  ctx.drawImage(ground, 0, 0, W, H);
  const flees = u - 1.15, doorX = 338 + (flees > 0 ? 70 * flees + 260 * flees * flees : 0);
  oval(ctx, doorX, floor, 34, 4, '#080a1e52');
  ctx.save();
  ctx.translate(doorX, floor - (flees > 0 && !still ? Math.abs(Math.sin(u * 16)) * 7 : 0));
  ctx.scale(3.3, 3.3);
  drawDoor(ctx, -8, -32, u > 0.9, u);
  ctx.restore();

  const again = u - 1.4, arrives = 0.8;
  const x = again > 0 ? 186 + 90 * again + 190 * again * again : -50 + 236 * ease(u / arrives), running = u < arrives * 0.7 || again > 0;
  oval(ctx, x, floor, 32, 4, '#080a1e52');
  student(ctx, x, floor, 6.6, running ? { stride: u * 15, speed: 1, time: t } : { air: u > 0.9 ? 1 : 0, time: t });
  if (u > 0.95 && again < 0.1) {
    const pop = clamp((u - 0.95) / 0.12);
    ctx.save();
    ctx.translate(x + 6, 92);
    ctx.scale(pop, pop);
    for (const [grow, colour] of [[1.8, INK], [0, GOLD]]) { box(ctx, -3.4 - grow, -24 - grow, 6.8 + grow * 2, 17 + grow * 2, colour, 3); oval(ctx, 0, -1, 3.7 + grow, 3.7 + grow, colour); }
    ctx.restore();
  }
}

// `ground` is the strip of floor drawn under the title screen of this place.
export function drawIntro(ctx, t, { layer, ground, still, shade = INK }) {
  if (t < WAKE_ENDS) bedroom(ctx, t, layer, still);
  else if (t < STREET_ENDS) street(ctx, t, layer, still);
  else chase(ctx, t, ground, still);
  // A quick blink of light between places, and a closing circle at the end.
  const cut = Math.min(...[0, WAKE_ENDS, STREET_ENDS].map(at => Math.abs(t - at)));
  if (cut < 0.14) { ctx.globalAlpha = 1 - cut / 0.14; ctx.fillStyle = still ? INK : '#fffdf6'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  const shut = clamp((t - INTRO_SECONDS + 0.45) / 0.4);
  if (shut > 0) {
    ctx.fillStyle = shade; // The colour around the picture.
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.arc(330, 170, 330 * (1 - shut), 0, Math.PI * 2, true);
    ctx.fill();
  }
}
