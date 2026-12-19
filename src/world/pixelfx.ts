// Pixel art effects from pixelfx (github:patch-gg/pixelfx, MIT; notice in public/licenses/pixelfx.txt). The effects
// draw into low-resolution frames that are composited to RGBA, put on an offscreen canvas and drawn scaled onto a
// world canvas with smoothing off. Three surfaces: `world` (the fx canvas, 2 px pixels), `top` (the top canvas, above
// the HUD) and `screen` (a 320 × 180 frame stretched over the whole stage, for transitions and weather). Only the box
// the live effects cover is cleared, composited and drawn each frame.
import { blend, clearFrame, composite, createFrame, createFx, hex, mix, toHex } from 'pixelfx';
import type { Frame, FxInstance, FxModule } from 'pixelfx';
import { TIER, type Tier } from '../engine';

type Ctx = CanvasRenderingContext2D;
export type Surface = 'world' | 'top' | 'screen';

/** Stage size in CSS px, and the screen surface's frame size (pixelfx's transition size). */
export const STAGE_W = 1440;
export const STAGE_H = 900;
export const SCREEN_W = 320;
export const SCREEN_H = 180;
/** Live one-shots across all surfaces; spawns beyond this are dropped. */
export const MAX_ONE_SHOTS = 12;
/** Under reduced motion a reveal's impact keeps only its flash. */
const IMPACT_FLASH_S = 0.1;

export interface SpawnOpts {
  /** Stage px. */
  x: number;
  y: number;
  palette?: readonly string[];
  seed?: number;
  flip?: boolean;
  angle?: number;
  light?: number;
  /** Frame px the effect's origin sits below (x, y), so its focal point lands on the point. */
  lift?: number;
  on?: Surface;
  /** Draw only what the effect puts behind or in front of a character. */
  layer?: 'back' | 'front';
  /** Seconds before the layer stops it (a loop becomes a one-shot). */
  life?: number;
  /** Seconds to fast-forward at spawn. */
  skip?: number;
  /** A reveal's impact: plays under reduced motion, cut to its flash. */
  impact?: boolean;
  /** The effect's own options (height, reach, actor…). */
  [option: string]: unknown;
}
export interface LoopOpts extends SpawnOpts {
  /** Under reduced motion hold a still frame instead of leaving. */
  still?: boolean;
}
export interface Handle {
  stop(): void;
  /** The options the effect reads each frame (light can change while it plays). */
  readonly options: Record<string, unknown>;
}
/** What a dropped spawn returns. */
const none = (): Handle => ({ stop() {}, options: {} });

interface Live {
  fx: FxInstance;
  on: Surface;
  layer?: 'back' | 'front';
  /** Frame-px box the effect can draw in: x0, y0, x1, y1. */
  box: [number, number, number, number];
  life: number;
  age: number;
  id?: string;
  impact: boolean;
  still: boolean;
}

/** An offscreen canvas and its context; injected so tests can stub them. */
export type MakeCanvas = (w: number, h: number) => { canvas: CanvasImageSource; ctx: Ctx };
const domCanvas: MakeCanvas = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') as Ctx };
};

class Target {
  readonly frame: Frame;
  private readonly color: Uint32Array;
  private readonly light: Uint32Array;
  private readonly rgba: Uint8ClampedArray;
  private out: { canvas: CanvasImageSource; ctx: Ctx; img: ImageData } | null = null;
  constructor(
    readonly w: number,
    readonly h: number,
    /** Stage px per frame px. */
    readonly sx: number,
    readonly sy: number,
  ) {
    this.frame = createFrame(w, h);
    this.color = this.frame.color;
    this.light = this.frame.light;
    this.rgba = new Uint8ClampedArray(w * h * 4);
  }
  /** Draws the live effects inside `box` and puts that part of the frame on `ctx`. */
  render(ctx: Ctx, lives: Live[], box: [number, number, number, number], make: MakeCanvas): void {
    const x0 = Math.max(0, box[0]),
      y0 = Math.max(0, box[1]),
      x1 = Math.min(this.w, box[2]),
      y1 = Math.min(this.h, box[3]),
      bw = x1 - x0,
      bh = y1 - y0;
    if (bw <= 0 || bh <= 0) return;
    // One frame object, resized to the box: pixelfx's painter re-reads w, h, ox, oy and the buffers on each draw.
    const f = this.frame;
    f.w = bw;
    f.h = bh;
    f.ox = x0;
    f.oy = y0;
    f.color = this.color.subarray(0, bw * bh);
    f.light = this.light.subarray(0, bw * bh);
    clearFrame(f);
    for (const l of lives) l.fx.draw(f, l.layer);
    const px = composite(f, this.rgba.subarray(0, bw * bh * 4), null);
    if (!this.out) {
      const o = make(this.w, this.h);
      this.out = { ...o, img: o.ctx.createImageData(this.w, this.h) };
    }
    const { canvas, ctx: octx, img } = this.out;
    for (let r = 0; r < bh; r++)
      img.data.set(px.subarray(r * bw * 4, (r + 1) * bw * 4), ((y0 + r) * this.w + x0) * 4);
    octx.putImageData(img, 0, 0, x0, y0, bw, bh);
    const smooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, x0, y0, bw, bh, x0 * this.sx, y0 * this.sy, bw * this.sx, bh * this.sy);
    ctx.imageSmoothingEnabled = smooth;
  }
}

export class PixelFx {
  private lives: Live[] = [];
  private readonly targets: Record<Surface, Target>;
  constructor(
    /** Stage px per world-frame px. */
    readonly scale = 2,
    private readonly motionOff: () => boolean = () => false,
    private readonly make: MakeCanvas = domCanvas,
  ) {
    const w = Math.ceil(STAGE_W / scale),
      h = Math.ceil(STAGE_H / scale);
    this.targets = {
      world: new Target(w, h, scale, scale),
      top: new Target(w, h, scale, scale),
      screen: new Target(SCREEN_W, SCREEN_H, STAGE_W / SCREEN_W, STAGE_H / SCREEN_H),
    };
  }

  /** Stage px to a surface's frame px. */
  toFrame(on: Surface, x: number, y: number): [number, number] {
    const t = this.targets[on];
    return [x / t.sx, y / t.sy];
  }
  /** Live one-shots (loops excluded). */
  get oneShots(): number {
    return this.lives.filter((l) => l.id === undefined).length;
  }
  get size(): number {
    return this.lives.length;
  }

  /** A one-shot (or a loop with a `life`). Dropped under reduced motion (except an impact) and beyond the cap. */
  spawn(effect: FxModule, opts: SpawnOpts): Handle {
    const off = this.motionOff();
    if (off && !opts.impact) return none();
    if (this.oneShots >= MAX_ONE_SHOTS) return none();
    const life = off ? Math.min(opts.life ?? Infinity, IMPACT_FLASH_S) : opts.life;
    return this.add(effect, { ...opts, life });
  }
  /** One named loop; a loop with the same id is replaced. Not started under reduced motion unless `still`. */
  loop(id: string, effect: FxModule, opts: LoopOpts): Handle {
    this.lives = this.lives.filter((l) => l.id !== id);
    if (this.motionOff() && !opts.still) return none();
    return this.add(effect, opts, id);
  }
  has(id: string): boolean {
    return this.lives.some((l) => l.id === id);
  }
  /** Fades a named loop out. */
  end(id: string): void {
    for (const l of this.lives) if (l.id === id) l.fx.stop();
  }
  reset(): void {
    this.lives = [];
  }

  private add(effect: FxModule, opts: LoopOpts, id?: string): Handle {
    const {
      x,
      y,
      lift = 0,
      on = 'world',
      layer,
      life = Infinity,
      skip = 0,
      impact = false,
      still = false,
      palette,
      ...rest
    } = opts;
    const [fx0, fy0] = this.toFrame(on, x, y),
      fy = fy0 + lift;
    const fxOpts: Record<string, unknown> = { ...rest, x: fx0, y: fy };
    if (palette) fxOpts.palette = [...palette];
    const fx = createFx(effect, fxOpts);
    if (skip > 0) fx.update(skip);
    const live: Live = { fx, on, layer, box: boxOf(effect, fx0, fy, opts), life, age: 0, id, impact, still };
    this.lives.push(live);
    return { stop: () => fx.stop(), options: fx.options };
  }

  /** Steps every live effect and prunes the finished ones. */
  update(dt: number): void {
    const off = this.motionOff();
    this.lives = this.lives.filter((l) => {
      if (off && !l.impact && !l.still) return false;
      if (!(off && l.still)) {
        l.fx.update(dt);
        l.age += dt;
        if (l.age >= l.life) l.fx.stop();
      }
      return !l.fx.done();
    });
  }

  /** Draws the world and screen surfaces on the fx canvas and the top surface on the top canvas. */
  draw(fx: Ctx | null, top: Ctx | null): void {
    for (const [on, ctx] of [
      ['world', fx],
      ['screen', fx],
      ['top', top],
    ] as const) {
      if (!ctx) continue;
      const lives = this.lives.filter((l) => l.on === on);
      if (!lives.length) continue;
      const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const l of lives) {
        box[0] = Math.min(box[0], l.box[0]);
        box[1] = Math.min(box[1], l.box[1]);
        box[2] = Math.max(box[2], l.box[2]);
        box[3] = Math.max(box[3], l.box[3]);
      }
      this.targets[on].render(ctx, lives, box, this.make);
    }
  }
}

/** The frame-px box an effect can draw in: its canvas around the anchor, mirrored by flip, a circle when rotated. */
function boxOf(effect: FxModule, x: number, y: number, o: SpawnOpts): [number, number, number, number] {
  const [w, h] = effect.meta.size,
    [ox, oy] = effect.meta.origin;
  if (o.angle && Math.abs(Math.sin(o.angle)) + Math.abs(Math.cos(o.angle) - 1) > 1e-6) {
    const r = Math.ceil(
      Math.max(
        Math.hypot(ox, oy),
        Math.hypot(w - ox, oy),
        Math.hypot(ox, h - oy),
        Math.hypot(w - ox, h - oy),
      ),
    );
    return [Math.floor(x) - r, Math.floor(y) - r, Math.ceil(x) + r, Math.ceil(y) + r];
  }
  const left = o.flip ? w - ox : ox;
  return [
    Math.floor(x - left) - 1,
    Math.floor(y - oy) - 1,
    Math.ceil(x - left + w) + 1,
    Math.ceil(y - oy + h) + 1,
  ];
}

// ---- palettes -------------------------------------------------------------------------------------------------
/** Steps in every ramp. */
export const RAMP_STEPS = 8;
const INK = hex('#0b0a10'),
  WHITE = hex('#ffffff');
/** A dark-to-bright ramp through `base`: ink-shaded below it, washed toward white above it. */
export function rampOf(base: string): string[] {
  const c = hex(base),
    anchors = [mix(INK, c, 0.18), mix(INK, c, 0.55), c, mix(c, WHITE, 0.5), WHITE];
  return Array.from({ length: RAMP_STEPS }, (_, i) => toHex(blend(anchors, i / (RAMP_STEPS - 1))));
}
/** A ramp through explicit stops, dark to bright. */
function rampThrough(stops: readonly string[]): string[] {
  const anchors = stops.map((s) => hex(s));
  return Array.from({ length: RAMP_STEPS }, (_, i) => toHex(blend(anchors, i / (RAMP_STEPS - 1))));
}

/** Every palette the placements use: tier colours, the good / bad / lime of the HUD, the ages' fires. */
export const RAMPS = {
  slop: rampOf(TIER.slop.color),
  common: rampOf(TIER.common.color),
  rare: rampOf(TIER.rare.color),
  ssr: rampOf(TIER.ssr.color),
  legendary: rampOf(TIER.legendary.color),
  mythic: rampOf(TIER.mythic.color),
  good: rampOf('#8ce3bf'),
  bad: rampOf('#ff8a80'),
  lime: rampOf('#b9f26b'),
  /** The stone fire's own colours (the old hand-drawn flames). */
  fire: rampThrough(['#2a0d08', '#ff5a1f', '#ff9a4a', '#ffcf77', '#fff0ad', '#ffffff']),
  /** The stone fire's logs. */
  wood: rampThrough(['#0e080a', '#24130f', '#4a2e18', '#6b4424', '#7a5230', '#a07a4c']),
  /** Brass & Paper: furnace fire, roof red, crop gold. */
  brass: rampOf('#ff8a3a'),
  brassRed: rampOf('#b4452e'),
  brassGold: rampOf('#d6b94f'),
  /** The Terminal's phosphor and the Glass Age's cyan. */
  terminal: rampOf('#7dff9a'),
  glass: rampOf('#5ff0ff'),
} satisfies Record<string, string[]>;
export type RampName = keyof typeof RAMPS;
export const tierRamp = (t: Tier): string[] => RAMPS[t];
