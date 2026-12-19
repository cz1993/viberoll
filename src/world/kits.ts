// Site kits: procedural buildings per set theme, drawn growing with the pieces found. One drawing code for both
// looks: the pixel look draws on a quarter-size canvas (so fills quantise to a 4-px grid) with flat colours; the
// painted look draws at full size with gradients, shadows and outlines.
import type { KitId, Look, Site } from './scene';
import { SIGNATURE } from './signatures';

export interface Palette {
  sky: [string, string];
  skyDay: [string, string];
  sea: string;
  seaLight: string;
  ground: string;
  groundLight: string;
  groundDark: string;
  path: string;
  wood: string;
  woodDark: string;
  roof: string;
  roofDark: string;
  stone: string;
  stoneDark: string;
  wall: string;
  wallDark: string;
  leaf: string;
  leafDark: string;
  crop: string;
  window: string;
  fire: string;
  flame: string;
  monument: string;
  outline: string;
  shadow: string;
}
/** One palette per age; the Terminal and Glass ages keep the island but in their own light. */
export const PALETTES: Palette[] = [
  {
    sky: ['#0a0d1c', '#1b1a2e'],
    skyDay: ['#5f7fb6', '#c9b58d'],
    sea: '#13213a',
    seaLight: '#23385c',
    ground: '#3a4a35',
    groundLight: '#4c5e42',
    groundDark: '#2c3829',
    path: '#6b5a44',
    wood: '#7a5230',
    woodDark: '#4f3620',
    roof: '#9a7a4a',
    roofDark: '#6b5230',
    stone: '#8b8577',
    stoneDark: '#5d584d',
    wall: '#a08a66',
    wallDark: '#74634a',
    leaf: '#4f7a3c',
    leafDark: '#36562a',
    crop: '#b2a052',
    window: '#ffcf77',
    fire: '#ff9a4a',
    flame: '#ffde86',
    monument: '#d8d0bc',
    outline: '#000000',
    shadow: '#000000',
  },
  {
    sky: ['#1a1f36', '#3a3550'],
    skyDay: ['#7fa7d8', '#f1dcb0'],
    sea: '#1f4f7a',
    seaLight: '#3a76a8',
    ground: '#6f7f45',
    groundLight: '#8a9a55',
    groundDark: '#55653a',
    path: '#b89d6c',
    wood: '#8a5a32',
    woodDark: '#5a3a1e',
    roof: '#b4452e',
    roofDark: '#7c2f1e',
    stone: '#bfb6a2',
    stoneDark: '#8c836f',
    wall: '#e3d3b0',
    wallDark: '#b7a687',
    leaf: '#4f8a3c',
    leafDark: '#355f28',
    crop: '#d6b94f',
    window: '#ffd27a',
    fire: '#ff8a3a',
    flame: '#ffe6a0',
    monument: '#f2e9d2',
    outline: '#2b1d12',
    shadow: '#1a1208',
  },
  {
    sky: ['#020a06', '#06180e'],
    skyDay: ['#0c3a22', '#2d7a4a'],
    sea: '#04211a',
    seaLight: '#0a3a2c',
    ground: '#0f2e1c',
    groundLight: '#174228',
    groundDark: '#0a1f13',
    path: '#2f8a4f',
    wood: '#1d6a3c',
    woodDark: '#124a28',
    roof: '#3ec76a',
    roofDark: '#1f8a44',
    stone: '#2a9a5a',
    stoneDark: '#176a3a',
    wall: '#1a5c38',
    wallDark: '#113f26',
    leaf: '#2fbf63',
    leafDark: '#1b8a44',
    crop: '#7ddc8a',
    window: '#b9ffcf',
    fire: '#7dff9a',
    flame: '#e6ffe6',
    monument: '#c9ffd8',
    outline: '#031a0c',
    shadow: '#021008',
  },
  {
    sky: ['#070c1c', '#101a36'],
    skyDay: ['#2d5a9a', '#9ecbe8'],
    sea: '#0c2a4a',
    seaLight: '#1a4a7a',
    ground: '#243a4a',
    groundLight: '#2f4d5f',
    groundDark: '#182a36',
    path: '#5a8aa8',
    wood: '#4a6a86',
    woodDark: '#2d4458',
    roof: '#8fd8ff',
    roofDark: '#3f8cb8',
    stone: '#9ab6c8',
    stoneDark: '#5f7f94',
    wall: '#dfeefb',
    wallDark: '#9fbbd1',
    leaf: '#3f9a7a',
    leafDark: '#2a6a54',
    crop: '#7fd8c8',
    window: '#5ff0ff',
    fire: '#5ff0ff',
    flame: '#ffffff',
    monument: '#ffffff',
    outline: '#0a1a2a',
    shadow: '#061018',
  },
];

/** A brush that knows the look: flat blocks or painted shapes. */
export class Brush {
  constructor(
    public ctx: CanvasRenderingContext2D,
    public look: Look,
    public pal: Palette,
  ) {}
  private grid(v: number): number {
    return this.look === 'pixel' ? Math.round(v / 4) * 4 : v;
  }
  rect(x: number, y: number, w: number, h: number, color: string, outline = false): void {
    const c = this.ctx;
    c.fillStyle = color;
    if (this.look === 'pixel') {
      c.fillRect(this.grid(x), this.grid(y), Math.max(4, this.grid(w)), Math.max(4, this.grid(h)));
      return;
    }
    c.fillRect(x, y, w, h);
    if (outline) {
      c.strokeStyle = this.pal.outline;
      c.globalAlpha *= 0.55;
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      c.globalAlpha /= 0.55;
    }
  }
  /** A filled polygon (stage coordinates). */
  poly(pts: [number, number][], color: string, outline = false): void {
    const c = this.ctx;
    c.beginPath();
    pts.forEach(([x, y], i) =>
      i ? c.lineTo(this.grid(x), this.grid(y)) : c.moveTo(this.grid(x), this.grid(y)),
    );
    c.closePath();
    c.fillStyle = color;
    c.fill();
    if (outline && this.look === 'paint') {
      c.strokeStyle = this.pal.outline;
      c.globalAlpha *= 0.55;
      c.lineWidth = 1;
      c.stroke();
      c.globalAlpha /= 0.55;
    }
  }
  ellipse(x: number, y: number, rx: number, ry: number, color: string, alpha = 1): void {
    const c = this.ctx;
    c.globalAlpha *= alpha;
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha /= alpha;
  }
  /** Soft ground shadow under a thing (painted look only). */
  shadow(x: number, y: number, rx: number, ry: number): void {
    if (this.look !== 'paint') return;
    this.ellipse(x + 3, y + 2, rx, ry, this.pal.shadow, 0.28);
  }
  /** Lit window or torch: steady by day, flickering when the site is active. */
  glow(x: number, y: number, r: number, color: string, now: number, flicker: boolean): void {
    const f = flicker ? 0.75 + 0.25 * Math.sin(now / 90 + x) : 1;
    if (this.look === 'paint') {
      const c = this.ctx,
        g = c.createRadialGradient(x, y, 0, x, y, r * 3);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha *= 0.45 * f;
      c.fillStyle = g;
      c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
      c.globalAlpha /= 0.45 * f;
    }
    this.rect(x - r / 2, y - r / 2, r, r, color);
  }
}

// ---- building primitives ----------------------------------------------------------------------------------
export function hut(
  b: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  lit: boolean,
  now: number,
  roofColor?: string,
): void {
  const p = b.pal;
  b.shadow(x, y + 2, w * 0.7, h * 0.25);
  b.rect(x - w / 2, y - h, w, h, p.wall, true);
  b.rect(x - w / 2, y - h, 4, h, p.wallDark);
  b.poly(
    [
      [x - w / 2 - 4, y - h],
      [x, y - h - h * 0.8],
      [x + w / 2 + 4, y - h],
    ],
    roofColor ?? p.roof,
    true,
  );
  b.poly(
    [
      [x - w / 2 - 4, y - h],
      [x, y - h - h * 0.8],
      [x, y - h],
    ],
    roofColor ? p.roofDark : p.roofDark,
  );
  if (lit) b.glow(x, y - h / 2, 4, p.window, now, true);
  else b.rect(x - 2, y - h / 2 - 2, 4, 4, p.woodDark);
}
export function tent(b: Brush, x: number, y: number, w: number, h: number, lit: boolean, now: number): void {
  const p = b.pal;
  b.shadow(x, y, w * 0.6, h * 0.2);
  b.poly(
    [
      [x - w / 2, y],
      [x, y - h],
      [x + w / 2, y],
    ],
    p.wall,
    true,
  );
  b.poly(
    [
      [x - w / 2, y],
      [x, y - h],
      [x, y],
    ],
    p.wallDark,
  );
  if (lit) b.glow(x, y - 4, 4, p.window, now, true);
}
export function tree(b: Brush, x: number, y: number, s: number): void {
  const p = b.pal;
  b.shadow(x, y, s * 0.5, s * 0.18);
  b.rect(x - 2, y - s * 0.5, 4, s * 0.5, p.woodDark);
  b.ellipse(x, y - s * 0.75, s * 0.42, s * 0.46, p.leafDark);
  b.ellipse(x - s * 0.1, y - s * 0.85, s * 0.3, s * 0.32, p.leaf);
}
export function stone(b: Brush, x: number, y: number, w: number, h: number): void {
  const p = b.pal;
  b.shadow(x, y, w * 0.7, h * 0.2);
  b.rect(x - w / 2, y - h, w, h, p.stone, true);
  b.rect(x - w / 2, y - h, w * 0.35, h, p.stoneDark);
}
export function tower(b: Brush, x: number, y: number, w: number, h: number, lit: boolean, now: number): void {
  const p = b.pal;
  b.shadow(x, y + 2, w * 0.8, w * 0.3);
  b.rect(x - w / 2, y - h, w, h, p.stone, true);
  b.rect(x - w / 2, y - h, w * 0.3, h, p.stoneDark);
  for (let i = -1; i <= 1; i++) b.rect(x + i * (w / 3) - 2, y - h - 6, 4, 6, p.stone);
  if (lit) b.glow(x, y - h * 0.6, 4, p.window, now, true);
}
export function wallSeg(b: Brush, x1: number, y1: number, x2: number, y2: number, h: number): void {
  const p = b.pal,
    n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 10));
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = x1 + (x2 - x1) * t,
      y = y1 + (y2 - y1) * t;
    b.rect(x - 3, y - h, 6, h, i % 2 ? p.woodDark : p.wood);
  }
}
export function fieldRows(
  b: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  rows: number,
  crop: boolean,
): void {
  const p = b.pal;
  b.rect(x - w / 2, y - h / 2, w, h, p.groundDark);
  for (let i = 0; i < rows; i++) {
    const yy = y - h / 2 + 4 + (i * (h - 8)) / Math.max(1, rows - 1);
    b.rect(x - w / 2 + 4, yy - 2, w - 8, 4, crop ? p.crop : p.groundLight);
  }
}
export function boat(b: Brush, x: number, y: number, s: number, lit: boolean, now: number): void {
  const p = b.pal;
  b.poly(
    [
      [x - s, y],
      [x + s, y],
      [x + s * 0.7, y + s * 0.4],
      [x - s * 0.7, y + s * 0.4],
    ],
    p.woodDark,
    true,
  );
  b.rect(x - 2, y - s * 1.2, 4, s * 1.2, p.wood);
  b.poly(
    [
      [x + 2, y - s * 1.2],
      [x + s * 0.9, y - s * 0.4],
      [x + 2, y - s * 0.3],
    ],
    p.wall,
    true,
  );
  if (lit) b.glow(x - s * 0.5, y - 4, 3, p.window, now, true);
}
export function smoke(b: Brush, x: number, y: number, now: number): void {
  for (let i = 0; i < 3; i++) {
    const t = (now / 1400 + i / 3) % 1,
      yy = y - t * 26,
      xx = x + Math.sin(t * 6 + i) * 4;
    b.ellipse(xx, yy, 3 + t * 5, 3 + t * 4, b.pal.monument, (1 - t) * 0.35);
  }
}
export function banner(b: Brush, x: number, y: number, color: string): void {
  b.rect(x - 1, y - 30, 2, 30, b.pal.woodDark);
  b.poly(
    [
      [x + 1, y - 30],
      [x + 14, y - 26],
      [x + 1, y - 20],
    ],
    color,
  );
}

/** Spots around a site centre for its n pieces, in a stable pattern. */
function spots(site: Site): [number, number][] {
  const out: [number, number][] = [];
  const n = site.size;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2 + 0.4,
      rx = site.r * 0.78,
      ry = site.r * 0.42;
    out.push([site.x + Math.cos(a) * rx, site.y + 10 + Math.sin(a) * ry]);
  }
  return out;
}

/** Draw one site. Growth: a marker at 1 piece, structures per piece, a central building from stage 1, a monument when mastered. */
export const SITE_SCALE = 1.4;
export function drawSite(b: Brush, site0: Site, now: number, accent: string, scale = SITE_SCALE): void {
  const c = b.ctx;
  c.save();
  c.translate(site0.x, site0.y);
  c.scale(scale, scale);
  c.translate(-site0.x, -site0.y);
  drawSiteScaled(b, site0, now, accent);
  c.restore();
}
function drawSiteScaled(b: Brush, site: Site, now: number, accent: string): void {
  const p = b.pal,
    lit = site.active || site.mastered;
  // A shallow contact shadow preserves the texture of the meadow beneath the site.
  b.ellipse(site.x, site.y + 10, site.r * 0.9, site.r * 0.4, '#111532', 0.26);
  const pts = spots(site),
    n = Math.min(site.found, pts.length);
  const kit: KitId = site.kit;
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i];
    switch (kit) {
      case 'camp':
        if (i % 2) tent(b, x, y, 18, 16, lit, now);
        else hut(b, x, y, 16, 10, lit, now);
        break;
      case 'cave':
        if (i === 0) stone(b, x, y, 26, 18);
        else if (i % 2) tree(b, x, y, 20);
        else stone(b, x, y, 10, 12);
        break;
      case 'field':
        if (i % 3 === 2) hut(b, x, y, 16, 10, lit, now);
        else fieldRows(b, x, y, 26, 14, 3, lit);
        break;
      case 'village':
        hut(b, x, y, 18, 12, lit, now);
        break;
      case 'stones':
        stone(b, x, y, 8, 18 + (i % 3) * 4);
        break;
      case 'workshop':
        if (i % 2) hut(b, x, y, 20, 14, lit, now, p.stoneDark);
        else stone(b, x, y, 14, 10);
        if (lit && i % 2) smoke(b, x + 6, y - 24, now);
        break;
      case 'scriptorium':
        hut(b, x, y, 16, 14, lit, now, p.wallDark);
        break;
      case 'harbour':
        if (i % 2) boat(b, x, y + 6, 10, lit, now);
        else b.rect(x - 14, y - 2, 28, 4, p.wood);
        break;
      case 'market':
        tent(b, x, y, 20, 12, lit, now);
        banner(b, x + 10, y, accent);
        break;
      case 'glass':
        b.shadow(x, y, 10, 4);
        b.rect(x - 7, y - 20, 14, 20, p.wall, true);
        if (lit) b.glow(x, y - 12, 6, p.window, now, false);
        break;
      case 'stage':
        if (i === 0) {
          b.shadow(x, y, 16, 6);
          b.rect(x - 16, y - 6, 32, 6, p.wood, true);
        } else hut(b, x, y, 14, 10, lit, now, p.roof);
        break;
      case 'tower':
        tower(b, x, y, 12, 22 + i * 2, lit, now);
        break;
    }
  }
  // The set's signature: small from the first piece, full size from the first bonus stage.
  const sig = SIGNATURE[site.id];
  if (sig) {
    const c = b.ctx,
      k = site.stage >= 1 ? 1 : 0.6;
    c.save();
    c.translate(site.x, site.y + 4);
    c.scale(k, k);
    sig(b, 0, 0, lit, now, accent);
    c.restore();
  }
  if (site.mastered) {
    const cx = site.x,
      top = site.y - site.r * 0.9;
    b.rect(cx - 2, top - 18, 4, 22, p.monument);
    b.glow(cx, top - 20, 6, accent, now, true);
    banner(b, cx + 3, top - 2, accent);
  }
}
