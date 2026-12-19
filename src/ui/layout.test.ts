import { describe, expect, it } from 'vitest';
import { stageFit, STAGE_W, STAGE_H } from './layout';

describe('game layout', () => {
  it.each([
    [320, 568],
    [390, 844],
    [768, 1024],
    [1024, 1024],
    [1366, 768],
    [1440, 900],
    [2560, 1080],
  ])('centres stage and keeps the enlarged map reachable at %i × %i', (w, h) => {
    const { scale, x, y, zoom, compact } = stageFit(w, h);
    expect((STAGE_W / 2 + x) * scale).toBeCloseTo(w / 2);
    expect((STAGE_H / 2 + y) * scale).toBeCloseTo(h / 2);
    expect(STAGE_W + 2 * x).toBeGreaterThanOrEqual((compact ? 960 : 1440) - 0.01);
    expect(STAGE_H + 2 * y).toBeGreaterThanOrEqual((compact ? 1480 : 900) - 0.01);
    expect(zoom * scale * 32).toBeGreaterThanOrEqual(37);
    expect(zoom * scale * STAGE_W).toBeGreaterThanOrEqual(w - 0.01);
    expect(zoom * scale * STAGE_H).toBeGreaterThanOrEqual(h - 0.01);
  });
  it('keeps the whole prologue frame visible on a portrait phone', () => {
    expect(stageFit(390, 844).compact).toBe(true);
    expect(stageFit(390, 844, true)).toMatchObject({ compact: false, scale: 390 / 1440 });
  });
});
