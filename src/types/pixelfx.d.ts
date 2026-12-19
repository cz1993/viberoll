// Types for the parts of pixelfx (github:patch-gg/pixelfx, MIT) that VibeRoll uses. The library ships plain ES
// modules without declarations; these follow src/core/fx.js and src/core/color.js at the pinned commit.
declare module 'pixelfx' {
  /** A colour as a 32-bit integer laid out like ImageData bytes (R, G, B, A in memory). */
  export type Color = number;
  /** w × h pixels whose top-left sits at (ox, oy); `color` holds pixels, `light` additive glow. */
  export interface Frame {
    w: number;
    h: number;
    ox: number;
    oy: number;
    color: Uint32Array;
    light: Uint32Array;
  }
  export interface FxMeta {
    name: string;
    size: [number, number];
    origin: [number, number];
    duration: number;
    loop: boolean;
    options?: Record<string, unknown>;
  }
  /** An effect module, `pixelfx/fx/<category>/<name>`. */
  export interface FxModule {
    meta: FxMeta;
  }
  /** A live effect: `options` is the resolved option object its draw reads every frame. */
  export interface FxInstance {
    readonly meta: FxMeta;
    readonly options: Record<string, unknown>;
    readonly t: number;
    update(dt: number): void;
    draw(frame: Frame, layer?: 'back' | 'front'): void;
    /** Loops fade out over 0.3 s; one-shots are cut short the same way. */
    stop(): void;
    done(): boolean;
  }
  export function createFrame(w: number, h: number, ox?: number, oy?: number): Frame;
  export function clearFrame(f: Frame): Frame;
  export function createFx(mod: FxModule, o?: Record<string, unknown>): FxInstance;
  /** Colour over a background (null: transparent) plus light, into RGBA bytes. */
  export function composite(
    f: Frame,
    out: Uint8ClampedArray,
    bg?: Color | Uint32Array | null,
    lightK?: number,
  ): Uint8ClampedArray;
  export function hex(h: string | Color): Color;
  export function toHex(c: Color): string;
  export function mix(a: Color, b: Color, t: number): Color;
  export function luma(c: Color): number;
  /** Resample a ramp to n steps, keeping its ends. */
  export function fit(r: readonly (string | Color)[], n: number): Color[];
  /** Blended colour along a ramp, t in 0..1. */
  export function blend(r: readonly Color[], t: number): Color;
}

declare module 'pixelfx/fx/*' {
  export const meta: import('pixelfx').FxMeta;
}
