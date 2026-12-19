// The current look of the world's small moving things (particles, motes, orbiters): squares in the stone age,
// round and soft from Brass & Paper on. Set once per frame by the world loop.
import type { Look } from './scene';

let LOOK: Look = 'pixel';
export const setLook = (l: Look): void => {
  LOOK = l;
};
export const look = (): Look => LOOK;
/** A dot: a square block in the pixel look, a filled circle in the painted look. */
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.fillStyle = color;
  if (LOOK === 'pixel') {
    ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
    return;
  }
  ctx.beginPath();
  ctx.arc(x, y, size / 2, 0, Math.PI * 2);
  ctx.fill();
}
/** A ring: a square outline in the pixel look, a circle in the painted look. */
export function ringShape(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  if (LOOK === 'pixel') ctx.rect(Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2));
  else ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}
/** A soft glow behind a dot (painted look only). */
export function soft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  a: number,
): void {
  if (LOOK !== 'paint') return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * a;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = prev;
}
