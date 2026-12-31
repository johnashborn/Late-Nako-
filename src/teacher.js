import { pen } from './pen.js';

const C = {
  blazer: '#8f2f4f', blazerShade: '#6d2140', blouse: '#fff7ea', skirt: '#35406b', skirtShade: '#27305a',
  skin: '#d9a679', skinShade: '#b9855a', hair: '#3b2a30', shine: '#6f545e', shoes: '#2a1c2c', gold: '#f0c14b', lips: '#b8324a',
};

// Draws the teacher with their feet at (0, 0), about 21 units tall, facing right.
// pose: { stride: radians, speed: 0..1, time: seconds, angry, talk, raise: 0 ruler down .. 1 ruler up }
export function drawTeacher(ctx, pose) {
  ctx.save();
  ctx.rotate(pose.speed * 0.1 + (pose.talk && pose.angry ? 0.07 : 0));
  figure(ctx, pose, true);
  figure(ctx, pose, false);
  ctx.restore();
}

function figure(ctx, { stride, speed, time, angry, talk, raise }, ink) {
  const { limb, blob, path } = pen(ctx, ink);
  const swing = Math.sin(stride) * speed, bob = speed ? Math.abs(Math.cos(stride)) * 0.6 * speed : Math.sin(time * 2.4) * 0.15;
  const hip = -8, shoulder = -14;
  ctx.save();
  ctx.translate(0, -bob);

  for (const s of [-1, 1]) {
    const x = s * swing * 3.4 + s * (1 - speed) * 1.1, y = -0.9 - Math.max(0, Math.cos(stride) * s) * 1.6 * speed + bob;
    limb(s * 0.8, hip, x * 0.6 + 0.5 * speed, (hip + y) / 2, x, y - 0.6, 1.5, s < 0 ? C.skinShade : C.skin);
    blob(x - 1.1, y - 0.7, 3.2, 1.4, 0.6, C.shoes);
    blob(x - 1.1, y, 0.7, 1, 0.1, C.shoes);
  }
  // One hand on the hip, behind.
  limb(-0.8, shoulder + 0.8, -4, shoulder + 3.2, -1.8, hip + 0.4, 2, C.blazerShade);
  path(C.skirt, () => { ctx.moveTo(-2.7, hip - 1.6); ctx.lineTo(2.9, hip - 1.6); ctx.lineTo(3.3 + swing * 0.5, -4.4); ctx.lineTo(-3.3 - swing * 0.5, -4.4); });
  blob(-2.9, shoulder - 0.6, 5.9, 6.2, 1.5, C.blazer);
  if (!ink) {
    path(C.skirtShade, () => { ctx.moveTo(-2.7, hip - 0.6); ctx.lineTo(-1.2, hip - 0.6); ctx.lineTo(-1.6, -4.4); ctx.lineTo(-3.3, -4.4); });
    blob(-2.9, shoulder - 0.6, 1.7, 6.2, 1.1, C.blazerShade);
    path(C.blouse, () => { ctx.moveTo(-0.4, shoulder - 0.8); ctx.lineTo(2.7, shoulder - 0.8); ctx.lineTo(1.6, shoulder + 2.6); });
    limb(1.6, shoulder + 2.7, 1.7, shoulder + 4, 1.7, shoulder + 5.3, 0.3, C.blazerShade);
    for (const y of [3.6, 4.7]) blob(1.1, shoulder + y, 0.5, 0.5, 0.25, C.gold);
    blob(-0.9, shoulder + 0.9, 0.9, 0.9, 0.45, C.gold);
  }

  // Head, with the hair in a bun.
  blob(-6.1, -21.2, 3.8, 3.8, 1.9, C.hair);
  if (!ink) { blob(-5.4, -20.7, 1.6, 0.5, 0.25, C.shine); blob(-3.3, -20.3, 0.8, 2, 0.3, C.gold); }
  blob(-0.8, shoulder - 1.7, 1.9, 1.9, 0.6, C.skinShade);
  blob(-3.1, -21.6, 6.8, 6.8, 2.9, angry && !ink ? '#e2906c' : C.skin);
  blob(-3.3, -18.3, 1.4, 1.8, 0.7, C.skin);
  if (!ink) { blob(-3, -16.6, 0.8, 0.8, 0.4, C.gold); blob(1.9, -17.2, 1.3, 0.8, 0.4, '#e0605a99'); }
  path(C.hair, () => {
    ctx.moveTo(-3.6, -17.8);
    ctx.quadraticCurveTo(-4.7, -23, -0.2, -23);
    ctx.quadraticCurveTo(4.6, -22.9, 4, -19.3);
    ctx.quadraticCurveTo(1.6, -19.6, 0.3, -21);
    ctx.quadraticCurveTo(-0.8, -19.3, -2.3, -19);
    ctx.lineTo(-2.5, -17.4);
  });
  if (!ink) {
    limb(-2.5, -21.4, -1.2, -22.2, 0.6, -22.2, 0.5, C.shine);
    const blink = !angry && time % 3.1 < 0.12;
    for (const x of [0.45, 2.45]) {
      blob(x, blink ? -17.9 : -18.7, 0.95, blink ? 0.3 : 1.4, 0.45, '#1c1418');
      if (!blink) blob(x + 0.45, -18.5, 0.36, 0.42, 0.2, '#ffffff');
      // Glasses.
      ctx.strokeStyle = '#2b2233';
      ctx.lineWidth = 0.28;
      ctx.beginPath(); ctx.roundRect(x - 0.45, -19.2, 1.8, 2.2, 0.7); ctx.stroke();
    }
    limb(-2.6, -18.4, -1, -18.3, 0, -18.2, 0.28, '#2b2233');
    if (angry) { limb(-0.1, -20.4, 0.8, -20, 1.7, -19.5, 0.6, C.hair); limb(2.3, -19.5, 3, -20, 3.7, -20.4, 0.6, C.hair); }
    else { limb(0.1, -19.9, 0.8, -20.1, 1.5, -19.9, 0.4, C.hair); limb(2.3, -19.9, 2.9, -20.1, 3.5, -19.9, 0.4, C.hair); }
    if (talk) { const gape = 1.1 + Math.abs(Math.sin(time * 16)) * (angry ? 1 : 0.4); blob(0.9, -16.4, 2, gape, 0.6, '#5a1f2a'); blob(1.1, -16.4, 1.6, 0.4, 0.15, '#ffffff'); }
    else if (angry) limb(0.9, -15.7, 1.7, -16.1, 2.5, -15.7, 0.5, C.lips);
    else limb(1, -16, 1.7, -15.7, 2.4, -16, 0.5, C.lips);
  }

  // The other hand holds a ruler.
  const wag = talk && angry ? Math.sin(time * 18) * 0.22 : 0, hand = { x: 2.9 + raise * 2.1 - swing, y: shoulder + 4.4 - raise * 5.4 };
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(0.75 - raise * 1.5 + wag);
  blob(-0.8, -0.7, 8.6, 1.4, 0.2, '#f3c14f');
  if (!ink) for (let i = 0; i < 9; i++) blob(0.6 + i * 0.8, -0.7, 0.16, i % 2 ? 0.45 : 0.75, 0, '#8a5a1f');
  ctx.restore();
  limb(0.2, shoulder + 0.8, (hand.x + 0.4) / 2, (shoulder + 0.8 + hand.y) / 2 + 0.8, hand.x, hand.y, 1.5, C.skin);
  limb(0.2, shoulder + 0.8, (hand.x + 0.4) / 4, shoulder + 1.6 - raise * 0.4, (hand.x + 0.4) / 2 + 0.6, (shoulder + 0.8 + hand.y) / 2 + 0.7, 2.2, C.blazer);
  ctx.restore();
}
