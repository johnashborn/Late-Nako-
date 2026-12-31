import { UNIFORM as U } from './theme.js';

function limb(ctx, x1, y1, x2, y2, x3, y3, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
}

function blob(ctx, x, y, w, h, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

// Draws the student with their feet at (0, 0), about 17 units tall, facing right.
// pose: { stride: radians, speed: 0..1, air: -1 rising | 0 grounded | 1 falling, time: seconds }
export function drawStudent(ctx, { stride, speed, air, time }) {
  const swing = air ? 0 : Math.sin(stride) * speed;
  const bob = air ? 0 : speed ? Math.abs(Math.cos(stride)) * 0.7 * speed : Math.sin(time * 3) * 0.2;
  ctx.save();
  ctx.translate(0, -bob);
  ctx.rotate(speed * 0.1);

  const hip = -5.6, shoulder = -9.6;
  const leg = (s, colour) => {
    const foot = air ? { x: s * 2.2 - (air < 0 ? 1 : 0), y: -1.4 - (s > 0 ? 1.3 : 0) } : { x: s * swing * 3.6 + s * (1 - speed) * 0.9, y: -0.8 - Math.max(0, Math.cos(stride) * s) * 1.8 * speed + bob };
    limb(ctx, s * 0.6, hip, foot.x * 0.6 + 0.9 * speed, (hip + foot.y) / 2, foot.x, foot.y, 2.3, colour);
    blob(ctx, foot.x - 1.1, foot.y - 0.5, 3, 1.4, 0.6, U.shoes);
  };
  const arm = (s, sleeve, skin) => {
    const hand = air ? { x: s * 3.6, y: air < 0 ? shoulder - 1.6 : shoulder + 0.4 } : { x: -s * swing * 3.4 + 0.3, y: shoulder + 3.9 - Math.abs(swing) };
    const elbow = { x: hand.x * 0.45 - 0.5 * speed, y: (shoulder + hand.y) / 2 + 0.6 };
    limb(ctx, 0, shoulder + 0.6, elbow.x, elbow.y, hand.x, hand.y, 1.5, skin);
    limb(ctx, 0, shoulder + 0.6, elbow.x * 0.5, (shoulder + 0.6 + elbow.y) / 2, elbow.x * 0.9, elbow.y - 0.2, 2.1, sleeve);
  };

  arm(-1, U.poloShade, U.skinShade);
  leg(-1, U.slacksShade);
  blob(ctx, -4.9, shoulder - 0.2, 3.4, 5, 1.2, U.backpack);
  blob(ctx, -4.9, shoulder + 2.6, 1.9, 2, 0.7, U.backpackShade);
  leg(1, U.slacks);

  // Polo, collar, lanyard and ID.
  blob(ctx, -2.6, shoulder - 0.5, 5.2, 4.4, 1.3, U.polo);
  blob(ctx, -2.6, shoulder - 0.5, 1.7, 4.4, 1, U.poloShade);
  blob(ctx, -2.4, hip - 0.6, 4.8, 1, 0.4, U.slacksShade);
  limb(ctx, -0.6, shoulder - 0.4, 0.9, shoulder + 2, 2, shoulder - 0.3, 0.5, U.lanyard);
  blob(ctx, 0.2, shoulder + 1.8, 1.5, 1.9, 0.3, U.idCard);
  blob(ctx, 0.5, shoulder + 2.1, 0.9, 0.7, 0.2, U.lanyard);
  arm(1, U.polo, U.skin);

  // Head.
  blob(ctx, -0.8, shoulder - 1.6, 1.9, 2, 0.6, U.skinShade);
  blob(ctx, -3, -17, 6.4, 6.6, 2.8, U.skin);
  blob(ctx, -3.2, -13.9, 1.4, 1.6, 0.7, U.skinShade);
  ctx.fillStyle = U.hair;
  ctx.beginPath();
  ctx.moveTo(-3.5, -13.2);
  ctx.quadraticCurveTo(-4.4, -18.2, 0.2, -18);
  ctx.quadraticCurveTo(3.9, -18, 3.7, -14.9);
  ctx.quadraticCurveTo(2.2, -15.3, 1.2, -16);
  ctx.quadraticCurveTo(-0.4, -14.7, -1.9, -14.9);
  ctx.lineTo(-2.2, -13.2);
  ctx.closePath();
  ctx.fill();
  const blink = time % 3.4 < 0.12;
  blob(ctx, 0.5, blink ? -13.4 : -14.1, 0.9, blink ? 0.3 : 1.4, 0.4, U.hair);
  blob(ctx, 2.3, blink ? -13.4 : -14.1, 0.8, blink ? 0.3 : 1.4, 0.4, U.hair);
  if (air || speed > 0.5) blob(ctx, 1.4, -12.2, 1.1, air ? 1 : 0.6, 0.4, '#5a2a22');
  else limb(ctx, 1, -11.9, 1.6, -11.6, 2.3, -11.9, 0.4, '#5a2a22');
  ctx.restore();
}
