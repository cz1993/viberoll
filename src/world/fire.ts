// The hearth fire. The stone age burns pixelfx's campfire (worldFx's pixel effects layer); from Brass & Paper on
// the painted hearth below draws soft flame tongues in the age's light. A stoke boosts either for 600 ms.
export const FIRE_X = 720;
export const FIRE_Y = 400;

/** The painted hearth (Brass & Paper on): soft flame tongues in the age's light, taller with a stoke. */
export function drawFirePainted(
  ctx: CanvasRenderingContext2D,
  now: number,
  stokeAt: number,
  colors: { fire: string; flame: string },
): void {
  const cx = FIRE_X,
    cy = FIRE_Y + 2,
    boost = Math.max(0, 1 - (now - stokeAt) / 600);
  const glow = ctx.createRadialGradient(cx, cy - 10, 4, cx, cy - 10, 70 + boost * 30);
  glow.addColorStop(0, colors.fire);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.28 + Math.sin(now / 130) * 0.04 + boost * 0.15;
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 110, cy - 120, 220, 170);
  ctx.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {
    const c = i - 2,
      h = 22 - Math.abs(c) * 6 + Math.sin(now / 110 + i * 1.7) * 4 + Math.sin(now / 53 + i) * 2 + boost * 12,
      w = 7 - Math.abs(c) * 1.2,
      x = cx + c * 7 + Math.sin(now / 90 + i) * 1.5;
    const g = ctx.createLinearGradient(0, cy, 0, cy - h);
    g.addColorStop(0, colors.fire);
    g.addColorStop(0.6, colors.flame);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w, cy);
    ctx.quadraticCurveTo(x - w, cy - h * 0.55, x, cy - h);
    ctx.quadraticCurveTo(x + w, cy - h * 0.55, x + w, cy);
    ctx.closePath();
    ctx.fill();
  }
}
