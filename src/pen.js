export const OUTLINE = '#141a2e', EDGE = 0.5;

// The brushes the characters are drawn with. Every figure is drawn twice: first with `ink`, a little larger
// and all in one dark colour, then in its own colours. That leaves one clean outline.
export function pen(ctx, ink) {
  const grow = ink ? EDGE : 0;
  return {
    limb(x1, y1, x2, y2, x3, y3, width, colour) {
      ctx.strokeStyle = ink ? OUTLINE : colour;
      ctx.lineWidth = width + grow * 2;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.stroke();
    },
    blob(x, y, w, h, r, colour) {
      ctx.fillStyle = ink ? OUTLINE : colour;
      ctx.beginPath();
      ctx.roundRect(x - grow, y - grow, w + grow * 2, h + grow * 2, r === undefined ? 0 : r + grow);
      ctx.fill();
    },
    path(colour, draw) {
      ctx.beginPath();
      draw();
      ctx.closePath();
      if (ink) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = EDGE * 2; ctx.lineJoin = 'round'; ctx.stroke(); }
      ctx.fillStyle = ink ? OUTLINE : colour;
      ctx.fill();
    },
  };
}
