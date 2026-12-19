// The ground layer: sky, sea, island, paths, hearth and sites, drawn from the scene model in the age's look.
import { Brush, PALETTES } from './kits';
import { drawSite } from './kits';
import type { Scene } from './scene';

const W = 1440,
  H = 900;
export const GROUND_REFRESH_MS = 80;
/** Island outline: an ellipse with a stable wobble, large enough to hold every cluster. */
function islandPath(c: CanvasRenderingContext2D, grow: number): void {
  const cx = 720,
    cy = 450,
    rx = 560 * grow,
    ry = 330 * grow;
  c.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2,
      w = 1 + 0.06 * Math.sin(a * 3 + 0.7) + 0.04 * Math.sin(a * 7 + 2.1),
      x = cx + Math.cos(a) * rx * w,
      y = cy + Math.sin(a) * ry * w;
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  c.closePath();
}
const lerp = (a: string, b: string, t: number): string => {
  const pa = hex(a),
    pb = hex(b);
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
};
const hex = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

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
  const day = scene.day;
  // Sky.
  const top = lerp(pal.sky[0], pal.skyDay[0], day),
    hor = lerp(pal.sky[1], pal.skyDay[1], day);
  if (pixel) {
    const bands = 6;
    for (let i = 0; i < bands; i++) {
      c.fillStyle = lerp(top, hor, i / (bands - 1));
      c.fillRect(0, (i * H) / bands, W, H / bands + 1);
    }
  } else {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, hor);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }
  // Stars fade with the day.
  if (day < 0.9) {
    c.globalAlpha = (1 - day) * 0.9;
    c.fillStyle = pal.flame;
    for (let i = 0; i < 70; i++) {
      const x = ((i * 977) % W) + 7,
        y = ((i * 613) % 300) + 10,
        tw = 0.5 + 0.5 * Math.sin(now / 700 + i);
      c.globalAlpha = (1 - day) * (0.35 + 0.55 * tw);
      c.fillRect(x, y, pixel ? 4 : 2, pixel ? 4 : 2);
    }
    c.globalAlpha = 1;
  }
  // Sun or moon on an arc.
  {
    const a = Math.PI * (1 - day * 0.9) * 0.85 + 0.15,
      x = 720 + Math.cos(a) * 560,
      y = 330 - Math.sin(a) * 250;
    b.ellipse(x, y, 18, 18, day > 0.5 ? pal.flame : pal.monument, pixel ? 1 : 0.9);
  }
  // Sea.
  c.fillStyle = pal.sea;
  c.fillRect(0, 300, W, H - 300);
  if (!pixel) {
    const g = c.createLinearGradient(0, 300, 0, H);
    g.addColorStop(0, pal.seaLight);
    g.addColorStop(1, pal.sea);
    c.fillStyle = g;
    c.fillRect(0, 300, W, H - 300);
  }
  for (let i = 0; i < 26; i++) {
    const y = 320 + ((i * 97) % (H - 340)),
      x = ((i * 433 + now / 40) % (W + 80)) - 40;
    b.rect(x, y, pixel ? 12 : 22, pixel ? 4 : 2, pal.seaLight);
  }
  // Island: grows a little with what has been found.
  const grow = 0.86 + Math.min(0.14, scene.found * 0.004);
  c.save();
  islandPath(c, grow * 1.03);
  c.fillStyle = pal.groundDark;
  c.fill();
  islandPath(c, grow);
  c.fillStyle = pal.ground;
  c.fill();
  if (!pixel) {
    const g = c.createRadialGradient(720, 420, 60, 720, 450, 560);
    g.addColorStop(0, pal.groundLight);
    g.addColorStop(1, pal.ground);
    c.fillStyle = g;
    c.fill();
  }
  c.restore();
  // Paths to the hearth.
  c.lineCap = 'round';
  for (const [a, z] of scene.paths) {
    c.strokeStyle = pal.path;
    c.lineWidth = pixel ? 6 : 7;
    c.globalAlpha = pixel ? 1 : 0.7;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.quadraticCurveTo((a[0] + z[0]) / 2 + 20, (a[1] + z[1]) / 2 + 20, z[0], z[1]);
    c.stroke();
    c.globalAlpha = 1;
  }
  // The hearth's base grows with the age: ring of stones → brick furnace → core housing → light well.
  {
    const x = 720,
      y = 418;
    b.ellipse(x, y, 54, 22, pal.groundDark, pixel ? 1 : 0.8);
    if (scene.age === 0)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        b.rect(x + Math.cos(a) * 40 - 3, y + Math.sin(a) * 16 - 3, 6, 6, pal.stone);
      }
    else if (scene.age === 1) {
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
