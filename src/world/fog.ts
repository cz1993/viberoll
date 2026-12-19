// The denoise fog: a 180×113 canvas of noise pixels scaled ×8, with soft holes punched where the world is known
// (the fire, found constellations, each artifact) and red-tinted patches over the bugs. Prototype drawFog, 1:1.
import type { Pt } from './parts';

export const FOG_W = 180;
export const FOG_H = 113;
export const FOG_PALETTE = ['#0e101c', '#121626', '#181a2c', '#1d2034', '#101420', '#141828'];
/** The painted look (Brass & Paper on) draws mist, not static. */
export const MIST = ['#0b1326', '#1a2340'];
export const HOLE_GROW_MS = 1100;
export const REVEAL_ANIM_MS = 1800;
export const FOG_REFRESH_MS = 400;
/** Hole radius per grade when an artifact lands (prototype addHole). */
export const HOLE_R: Record<string, number> = { slop: 40, common: 52, rare: 66, ssr: 96, mythic: 150 };

export interface Hole {
  x: number;
  y: number;
  r: number;
  t0: number;
}
export interface RevealAnim {
  from: number;
  to: number;
  t0: number;
}
export interface FogInputs {
  now: number;
  /** Nothing found yet: thick fog, a small circle around the fire. */
  fresh: boolean;
  chapter: number;
  /** The chapter's fog level (0–1) from the age table. */
  fogLevel: number;
  boiling: boolean;
  revealAnim: RevealAnim | null;
  /** Found constellations: centre and size. */
  clusters: { at: Pt; size: number }[];
  holes: Iterable<Hole>;
  quirks: { at: readonly [number, number]; w: number }[];
  /** Painted look: smooth mist instead of noise tiles. */
  mist?: boolean;
}

/** Fog opacity: almost solid before the first find, then thinner chapter by chapter; a prompt makes it boil. */
export const fogAlpha = (fresh: boolean, fogLevel: number, boiling: boolean, mist = false): number =>
  Math.min(0.95, (fresh ? 0.95 : (mist ? 0.4 : 0.48) + fogLevel * 0.35) + (boiling ? 0.04 : 0));
/** The clearing around the fire grows 18 px per chapter, animated when a chapter banner shows. */
export const fireClearing = (fresh: boolean, chapter: number, ra: RevealAnim | null, now: number): number => {
  const target = fresh ? 40 : 110 + chapter * 18,
    rt = ra ? Math.min(1, (now - ra.t0) / REVEAL_ANIM_MS) : 1;
  return ra && rt < 1 ? ra.from + (ra.to - ra.from) * (1 - Math.pow(1 - rt, 3)) : target;
};
export const holeRadiusAt = (h: Hole, now: number): number => {
  const t = Math.min(1, Math.max(0, (now - h.t0) / HOLE_GROW_MS));
  return h.r * (1 - Math.pow(1 - t, 3));
};
export const clusterHoleRadius = (size: number): number => (size >= 5 ? 96 : size >= 4 ? 86 : 74);

/** Four frames of static, generated once; needs a DOM canvas. */
export function makeNoiseTiles(): HTMLCanvasElement[] {
  return [0, 1, 2, 3].map(() => {
    const o = document.createElement('canvas');
    o.width = FOG_W;
    o.height = FOG_H;
    const x = o.getContext('2d')!;
    x.fillStyle = '#0d0b0a';
    x.fillRect(0, 0, FOG_W, FOG_H);
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = FOG_PALETTE[(Math.random() * FOG_PALETTE.length) | 0];
      x.globalAlpha = 0.5 + Math.random() * 0.5;
      x.fillRect((Math.random() * FOG_W) | 0, (Math.random() * FOG_H) | 0, 1, 1);
    }
    for (let i = 0; i < 40; i++) {
      x.globalAlpha = 0.4 + Math.random() * 0.4;
      x.fillStyle = '#4a3f5c';
      x.fillRect((Math.random() * FOG_W) | 0, (Math.random() * FOG_H) | 0, 1, 1);
    }
    x.globalAlpha = 1;
    return o;
  });
}

export function drawFog(
  ctx: CanvasRenderingContext2D,
  tiles: HTMLCanvasElement[],
  frame: number,
  inp: FogInputs,
): void {
  const { now } = inp;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, FOG_W, FOG_H);
  ctx.globalAlpha = fogAlpha(inp.fresh, inp.fogLevel, inp.boiling, !!inp.mist);
  if (inp.mist) {
    const g = ctx.createLinearGradient(0, 0, 0, FOG_H);
    g.addColorStop(0, MIST[0]);
    g.addColorStop(1, MIST[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FOG_W, FOG_H);
  } else ctx.drawImage(tiles[frame % 4], 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'destination-out';
  const hole = (x: number, y: number, r: number, sx = 1, sy = 1) => {
    if (r <= 1) return;
    ctx.save();
    ctx.translate(x / 8, y / 8);
    ctx.scale(sx, sy);
    const R = r / 8,
      gr = ctx.createRadialGradient(0, 0, R * 0.35, 0, 0, R);
    gr.addColorStop(0, 'rgba(0,0,0,1)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  hole(720, 404, fireClearing(inp.fresh, inp.chapter, inp.revealAnim, now), 1.5, 0.85);
  const k = inp.mist ? 1.6 : 1;
  for (const c of inp.clusters) hole(c.at[0], c.at[1] + 6, clusterHoleRadius(c.size) * k);
  for (const h of inp.holes) hole(h.x, h.y, holeRadiusAt(h, now) * k);
  ctx.globalCompositeOperation = 'source-over';
  for (const q of inp.quirks) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(q.at[0] / 8, q.at[1] / 8, (28 + Math.min(8, q.w) * 7) / 8, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.7;
    if (inp.mist) {
      ctx.fillStyle = MIST[0];
      ctx.fillRect(0, 0, FOG_W, FOG_H);
    } else ctx.drawImage(tiles[(frame + 1) % 4], 0, 0);
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#ff5f7a';
    ctx.fillRect(0, 0, FOG_W, FOG_H);
    ctx.restore();
  }
}
