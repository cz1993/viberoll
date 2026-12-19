import { describe, expect, it } from 'vitest';
import { hex, luma } from 'pixelfx';
import * as campfire from 'pixelfx/fx/fire/campfire';
import * as hitSpark from 'pixelfx/fx/impacts/hit-spark';
import { MAX_ONE_SHOTS, PixelFx, RAMP_STEPS, RAMPS, type MakeCanvas } from '../pixelfx';

/** Offscreen canvases that keep their ImageData in memory and count puts. */
function stubCanvas(): MakeCanvas & { puts: number } {
  const make = ((w: number, h: number) => ({
    canvas: {} as CanvasImageSource,
    ctx: {
      createImageData: () => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
      putImageData: () => {
        make.puts++;
      },
    } as unknown as CanvasRenderingContext2D,
  })) as MakeCanvas & { puts: number };
  make.puts = 0;
  return make;
}
/** A target context that records drawImage calls and the smoothing they ran with. */
function targetStub() {
  const draws: { args: number[]; smooth: boolean }[] = [];
  const ctx = {
    imageSmoothingEnabled: true,
    drawImage(_src: unknown, ...args: number[]) {
      draws.push({ args, smooth: ctx.imageSmoothingEnabled });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, draws };
}

describe('pixelfx layer', () => {
  it('maps stage px to frame px at 2 px and 4 px pixels, and the screen surface to 320 × 180', () => {
    const two = new PixelFx(2, () => false, stubCanvas()),
      four = new PixelFx(4, () => false, stubCanvas());
    expect(two.toFrame('world', 720, 450)).toEqual([360, 225]);
    expect(two.toFrame('top', 1440, 900)).toEqual([720, 450]);
    expect(four.toFrame('world', 720, 450)).toEqual([180, 112.5]);
    expect(four.toFrame('world', 1440, 900)).toEqual([360, 225]);
    for (const L of [two, four]) expect(L.toFrame('screen', 1440, 900)).toEqual([320, 180]);
    // The effect is placed at the mapped point, its origin `lift` frame px lower.
    const h = two.spawn(hitSpark, { x: 100, y: 60, lift: 20 });
    expect([h.options.x, h.options.y]).toEqual([50, 50]);
    const h4 = four.spawn(hitSpark, { x: 100, y: 60 });
    expect([h4.options.x, h4.options.y]).toEqual([25, 15]);
  });

  it(`keeps at most ${MAX_ONE_SHOTS} live one-shots and drops the spawns beyond`, () => {
    const L = new PixelFx(2, () => false, stubCanvas());
    L.loop('fire', campfire, { x: 720, y: 400 });
    const handles = Array.from({ length: MAX_ONE_SHOTS + 3 }, (_, i) =>
      L.spawn(hitSpark, { x: i * 10, y: 100 }),
    );
    expect(L.oneShots).toBe(MAX_ONE_SHOTS);
    expect(L.size).toBe(MAX_ONE_SHOTS + 1);
    expect(handles[MAX_ONE_SHOTS].options).toEqual({});
    expect(handles[0].options.x).toBe(0);
  });

  it('prunes finished one-shots, and loops given a life once they fade', () => {
    const L = new PixelFx(2, () => false, stubCanvas());
    L.spawn(hitSpark, { x: 0, y: 0 });
    L.spawn(campfire, { x: 0, y: 0, life: 0.5 });
    L.loop('fire', campfire, { x: 0, y: 0 });
    L.update(0.4);
    expect(L.size).toBe(3);
    L.update(0.2); // the hit spark (0.5 s) is over; the timed campfire starts to fade
    expect(L.size).toBe(2);
    L.update(0.35);
    expect(L.size).toBe(1);
    expect(L.has('fire')).toBe(true);
    L.end('fire');
    L.update(0.35);
    expect(L.has('fire')).toBe(false);
  });

  it('replaces a loop with the same id and leaves other loops alone', () => {
    const L = new PixelFx(2, () => false, stubCanvas());
    const a = L.loop('fire', campfire, { x: 100, y: 100 });
    L.loop('ambience', campfire, { x: 300, y: 300 });
    const b = L.loop('fire', campfire, { x: 200, y: 100 });
    expect(L.size).toBe(2);
    expect(L.oneShots).toBe(0);
    expect(a).not.toBe(b);
    expect(b.options.x).toBe(100);
  });

  it('under reduced motion drops bursts and loops, holds still loops, and cuts an impact to its flash', () => {
    let off = true;
    const L = new PixelFx(2, () => off, stubCanvas());
    expect(L.spawn(hitSpark, { x: 0, y: 0 }).options).toEqual({});
    expect(L.loop('ambience', campfire, { x: 0, y: 0 }).options).toEqual({});
    L.loop('fire', campfire, { x: 0, y: 0, still: true });
    L.spawn(hitSpark, { x: 0, y: 0, impact: true });
    expect(L.size).toBe(2);
    L.update(0.12); // the impact passes its 0.1 s flash and starts to fade
    L.update(0.3);
    expect(L.size).toBe(1);
    expect(L.has('fire')).toBe(true);
    // Motion back on: loops start; turned off again, only the still one stays.
    off = false;
    L.loop('ambience', campfire, { x: 0, y: 0 });
    L.spawn(hitSpark, { x: 0, y: 0 });
    expect(L.size).toBe(3);
    off = true;
    L.update(0.016);
    expect(L.size).toBe(1);
    expect(L.has('fire')).toBe(true);
  });

  it('draws only the box the live effects cover, scaled up with smoothing off', () => {
    const make = stubCanvas(),
      L = new PixelFx(2, () => false, make),
      fx = targetStub(),
      top = targetStub();
    L.draw(fx.ctx, top.ctx);
    expect(fx.draws).toHaveLength(0);
    L.loop('fire', campfire, { x: 720, y: 400 }); // 128 × 128 canvas, origin (64, 112)
    L.update(0.1);
    L.draw(fx.ctx, top.ctx);
    expect(top.draws).toHaveLength(0);
    expect(fx.draws).toHaveLength(1);
    const [sx, sy, sw, sh, dx, dy, dw, dh] = fx.draws[0].args;
    expect(fx.draws[0].smooth).toBe(false);
    expect(fx.ctx.imageSmoothingEnabled).toBe(true);
    expect([sx, sy, sw, sh]).toEqual([360 - 64 - 1, 200 - 112 - 1, 130, 130]);
    expect([dx, dy, dw, dh]).toEqual([sx * 2, sy * 2, sw * 2, sh * 2]);
    expect(make.puts).toBe(1);
  });
});

describe('pixelfx palettes', () => {
  it.each(Object.entries(RAMPS))('%s is a dark-to-bright ramp', (_name, ramp) => {
    expect(ramp).toHaveLength(RAMP_STEPS);
    for (const c of ramp) expect(c).toMatch(/^#[0-9a-f]{6}$/);
    const l = ramp.map((c) => luma(hex(c)));
    for (let i = 1; i < l.length; i++) expect(l[i]).toBeGreaterThanOrEqual(l[i - 1]);
    expect(l[0]).toBeLessThan(0.25);
    expect(l[l.length - 1] - l[0]).toBeGreaterThan(0.3);
  });
});
