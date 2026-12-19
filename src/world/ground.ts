// Dynamic settlement layer over the island illustration. The ground beneath stays still while sites grow.
import { Brush, PALETTES } from './kits';
import { drawSite } from './kits';
import type { Scene } from './scene';

const W = 1440,
  H = 900;
export const GROUND_REFRESH_MS = 80;
/** Draw the whole ground into `target` (1440×900). The pixel look paints a quarter-size canvas and blits it up. */
export function drawGround(
  target: CanvasRenderingContext2D,
  scratch: HTMLCanvasElement,
  scene: Scene,
  now: number,
  accent: string,
): void {
  const pal = PALETTES[Math.min(PALETTES.length - 1, scene.age)];
  const pixel = scene.look === 'pixel';
  const c = pixel ? scratch.getContext('2d')! : target;
  c.save();
  if (pixel) {
    c.setTransform(0.25, 0, 0, 0.25, 0, 0);
    c.imageSmoothingEnabled = false;
  }
  c.clearRect(0, 0, W, H);
  const b = new Brush(c, scene.look, pal);
  // Paths to the hearth.
  c.lineCap = 'round';
  for (const [a, z] of scene.paths) {
    c.strokeStyle = pixel ? '#ffe0a6' : pal.path;
    c.lineWidth = pixel ? 4 : 6;
    c.setLineDash(pixel ? [9, 8] : []);
    c.globalAlpha = pixel ? 0.45 : 0.7;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.quadraticCurveTo((a[0] + z[0]) / 2 + 20, (a[1] + z[1]) / 2 + 20, z[0], z[1]);
    c.stroke();
    c.globalAlpha = 1;
  }
  c.setLineDash([]);
  // The hearth's base grows with the age: ring of stones → brick furnace → core housing → light well.
  {
    const x = 720,
      y = 418;
    b.ellipse(x, y, 54, 16, '#31132e', 0.45);
    if (scene.age === 0) {
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2,
          sx = x + Math.cos(a) * 48,
          sy = y + Math.sin(a) * 16;
        b.rect(sx - 6, sy - 4, 12, 8, '#714057');
        b.rect(sx - 6, sy - 4, 8, 4, '#f99d67');
      }
    } else if (scene.age === 1) {
      b.rect(x - 34, y - 24, 68, 26, pal.wallDark, true);
      b.rect(x - 28, y - 18, 56, 14, pal.roofDark);
      b.rect(x - 8, y - 44, 16, 20, pal.stoneDark, true);
    } else if (scene.age === 2) {
      b.rect(x - 40, y - 26, 80, 28, pal.wallDark, true);
      for (let i = 0; i < 5; i++) b.glow(x - 28 + i * 14, y - 12, 4, pal.window, now, true);
    } else {
      b.ellipse(x, y - 4, 44, 18, pal.wall, 0.5);
      b.glow(x, y - 10, 10, pal.window, now, true);
    }
  }
  // The old quarter: earlier ages' sites, small and dim.
  c.globalAlpha = 0.75;
  for (const s of scene.old)
    drawSite(b, { ...s, found: Math.min(s.found, 2), stage: Math.min(1, s.stage) }, now, accent, 0.7);
  c.globalAlpha = 1;
  // Sites, back to front.
  for (const s of [...scene.sites].sort((p, q) => p.y - q.y)) drawSite(b, s, now, accent);
  c.restore();
  if (pixel) {
    target.clearRect(0, 0, W, H);
    target.imageSmoothingEnabled = false;
    target.drawImage(scratch, 0, 0, W / 4, H / 4, 0, 0, W, H);
  }
}
