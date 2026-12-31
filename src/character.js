import { UNIFORM as U } from './theme.js';

const OUTLINE = '#141a2e', EDGE = 0.5;

// Draws the student with their feet at (0, 0), about 17 units tall, facing right.
// pose: { stride: radians, speed: 0..1, air: -1 rising | 0 grounded | 1 falling, time: seconds,
//         squash: above 0 flattened by a landing, below 0 stretched by a jump }
export function drawStudent(ctx, pose) {
  const { speed, squash = 0 } = pose;
  ctx.save();
  ctx.scale(1 + squash, 1 - squash);
  ctx.rotate(speed * 0.1);
  // Every shape is drawn twice: first a little larger in ink, which leaves one clean outline.
  figure(ctx, pose, true);
  figure(ctx, pose, false);
  ctx.restore();
}

function figure(ctx, { stride, speed, air, time }, ink) {
  const grow = ink ? EDGE : 0;
  const limb = (x1, y1, x2, y2, x3, y3, width, colour) => {
    ctx.strokeStyle = ink ? OUTLINE : colour;
    ctx.lineWidth = width + grow * 2;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
  };
  const blob = (x, y, w, h, r, colour) => {
    ctx.fillStyle = ink ? OUTLINE : colour;
    ctx.beginPath();
    ctx.roundRect(x - grow, y - grow, w + grow * 2, h + grow * 2, r === undefined ? 0 : r + grow);
    ctx.fill();
  };
  const path = (colour, draw) => {
    ctx.beginPath();
    draw();
    ctx.closePath();
    if (ink) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = EDGE * 2; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.fillStyle = ink ? OUTLINE : colour;
    ctx.fill();
  };

  const swing = air ? 0 : Math.sin(stride) * speed;
  const bob = air ? 0 : speed ? Math.abs(Math.cos(stride)) * 0.7 * speed : Math.sin(time * 3) * 0.2;
  const loose = air ? -air * 0.9 : Math.sin(stride * 2) * 0.35 * speed; // Hair, bag and ID lag behind.
  ctx.save();
  ctx.translate(0, -bob);

  const hip = -5.6, shoulder = -9.6;
  const leg = (s, colour) => {
    const foot = air ? { x: s * 2.4 - (air < 0 ? 1 : 0), y: -1.4 - (s > 0 ? 1.6 : 0) } : { x: s * swing * 3.8 + s * (1 - speed) * 1.1, y: -0.9 - Math.max(0, Math.cos(stride) * s) * 2 * speed + bob };
    limb(s * 0.7, hip, foot.x * 0.6 + 0.9 * speed, (hip + foot.y) / 2, foot.x, foot.y - 0.3, 2.3, colour);
    blob(foot.x - 1.2, foot.y - 0.7, 3.3, 1.6, 0.7, U.shoes);
    if (!ink) blob(foot.x - 1.1, foot.y + 0.45, 3.1, 0.45, 0.2, '#e9eef7');
  };
  const arm = (s, sleeve, skin) => {
    const hand = air ? { x: s * 3.8, y: air < 0 ? shoulder - 1.8 : shoulder + 0.2 } : { x: -s * swing * 3.6 + 0.3, y: shoulder + 3.9 - Math.abs(swing) };
    const elbow = { x: hand.x * 0.45 - 0.5 * speed, y: (shoulder + hand.y) / 2 + 0.6 };
    if (!ink && s > 0) limb(0, shoulder + 1, elbow.x, elbow.y, hand.x, hand.y, 2.2, '#1d274455');
    limb(0, shoulder + 0.6, elbow.x, elbow.y, hand.x, hand.y, 1.5, skin);
    limb(0, shoulder + 0.6, elbow.x * 0.5, (shoulder + 0.6 + elbow.y) / 2, elbow.x * 0.9, elbow.y - 0.2, 2.2, sleeve);
  };

  arm(-1, U.poloShade, U.skinShade);
  leg(-1, U.slacksShade);
  // Backpack.
  const bag = shoulder - 0.4 - loose * 0.5;
  blob(-5.4, bag, 3.9, 5.6, 1.4, U.backpack);
  if (!ink) {
    blob(-5.4, bag, 3.9, 1.9, 1, '#f27a4d');
    blob(-5.5, bag + 2.8, 2.4, 2.3, 0.8, U.backpackShade);
    blob(-5, bag + 3.3, 1.4, 0.35, 0.1, '#ffb27d');
  }
  leg(1, U.slacks);

  // Polo, belt, strap, collar, lanyard and ID.
  blob(-2.7, shoulder - 0.5, 5.4, 4.6, 1.3, U.polo);
  if (!ink) {
    blob(-2.7, shoulder - 0.5, 1.8, 4.6, 1, U.poloShade);
    limb(-1.7, shoulder - 0.1, -1.3, shoulder + 1.6, -1.9, shoulder + 3, 0.8, U.backpackShade);
    blob(-2.5, hip - 0.7, 5, 1.1, 0.4, U.slacksShade);
    blob(1, hip - 0.6, 0.9, 0.8, 0.2, '#e3c46a');
    const swingId = loose * 0.6 + swing * 0.5;
    limb(-0.6, shoulder - 0.4, 0.9 + swingId * 0.5, shoulder + 1.8, 2, shoulder - 0.3, 0.5, U.lanyard);
    blob(0.1 + swingId, shoulder + 1.6, 1.7, 2.1, 0.3, U.idCard);
    blob(0.4 + swingId, shoulder + 1.9, 1.1, 0.8, 0.2, U.lanyard);
    path('#ffffff', () => { ctx.moveTo(-0.9, shoulder - 0.8); ctx.lineTo(0.6, shoulder + 0.5); ctx.lineTo(2.5, shoulder - 0.8); });
  }
  arm(1, U.polo, U.skin);

  // Head.
  blob(-0.8, shoulder - 1.6, 1.9, 1.8, 0.6, U.skinShade);
  blob(-3.1, -17.1, 6.7, 6.8, 2.9, U.skin);
  blob(-3.6, -13.9, 1.5, 1.8, 0.8, U.skin);
  if (!ink) {
    blob(-3.2, -13.4, 0.7, 0.9, 0.4, U.skinShade);
    blob(-1.2, -10.9, 3.4, 0.6, 0.3, `${U.skinShade}88`);
    blob(2, -12.7, 1.2, 0.7, 0.35, '#e98a6a88');
  }
  path(U.hair, () => {
    ctx.moveTo(-3.7, -13);
    ctx.quadraticCurveTo(-4.9, -18.4, -0.4, -18.5 + loose * 0.1);
    ctx.quadraticCurveTo(-1, -19 + loose * 0.3, -1.7 - speed * 0.4, -19.2 + loose * 0.4);
    ctx.quadraticCurveTo(0.3, -19.7 + loose * 0.2, 1.1, -18.5);
    ctx.quadraticCurveTo(4.4, -18.1, 4, -14.7);
    ctx.quadraticCurveTo(2.6, -15.1, 1.5, -16.1);
    ctx.quadraticCurveTo(-0.2, -14.6, -1.9, -14.8);
    ctx.lineTo(-2.3, -13);
  });
  if (!ink) {
    limb(-2.6, -16.4, -1.4, -17.6, 0.6, -17.6, 0.5, '#574540');
    const blink = time % 3.4 < 0.12, worried = air > 0 || speed > 0.5;
    for (const [x, w] of [[0.4, 1.15], [2.35, 1]]) {
      blob(x, blink ? -13.2 : -14.2, w, blink ? 0.35 : 1.75, 0.5, '#1c1418');
      if (!blink) blob(x + w * 0.45, -13.95, 0.42, 0.5, 0.2, '#ffffff');
    }
    limb(0.3, worried ? -15 : -15.1, 0.9, worried ? -15.2 : -15.3, 1.5, worried ? -15.4 : -15.2, 0.4, U.hair);
    limb(2.3, worried ? -15.4 : -15.2, 2.8, worried ? -15.3 : -15.3, 3.3, worried ? -15 : -15.1, 0.4, U.hair);
    if (air || speed > 0.5) { blob(1.4, -12.1, 1.3, air ? 1.2 : 0.8, 0.5, '#5a2a22'); blob(1.6, -11.7 + (air ? 0.3 : 0), 0.9, 0.4, 0.2, '#e07a6b'); }
    else limb(1, -11.9, 1.7, -11.5, 2.4, -11.9, 0.45, '#5a2a22');
  }
  ctx.restore();
}
