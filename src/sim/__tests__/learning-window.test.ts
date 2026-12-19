import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { simulate } from '../simulate';
import { LEARNING_WINDOW_S } from '../../engine';
import baseline from './rules14-baseline.json';

describe('learning-window measurement', () => {
  // Final states generated from unmodified main f336bf3, ten minutes at dt=0.25.
  it.each(baseline)(
    'keeps rules 14 byte-identical to main for seed $seed / $bot',
    ({ seed, bot, sha256 }) => {
      const r = simulate({ hours: 1 / 6, seed, rules: 14, bot });
      expect(r.final.rules).toBe(14);
      expect(createHash('sha256').update(JSON.stringify(r.final)).digest('hex')).toBe(sha256);
    },
    30000,
  );

  it('measures opening exposure at tick resolution independently of snapshot frequency', () => {
    const o = { hours: 1 / 6, seed: 20292696, rules: 15, bot: { stokeRate: 0 } };
    const a = simulate(o),
      b = simulate({ ...o, sampleEvery: 0.25 });
    expect(a.final).toEqual(b.final);
    expect(a.opening).toEqual(b.opening);
    expect(a.opening.hallucinations5).toBe(b.samples.find((s) => s.t === 300)!.bugs);
    expect(a.opening.hallucinations10).toBe(b.samples.find((s) => s.t === 600)!.bugs);
    const fragileSeconds = b.samples.filter((s) => s.t < 600 && s.debtStage >= 2).length * 0.25;
    expect(a.opening.fragileSeconds).toBe(fragileSeconds);
    expect(a.opening.reachedFragile).toBe(b.samples.some((s) => s.debtStage >= 2));
    expect(a.firstNodeAt).toBe(b.samples.find((s) => s.treePoints > 0)?.t ?? null);
  }, 30000);

  it('closes the window by five minutes even when the Harness is never bought', () => {
    const r = simulate({ hours: 1 / 6, seed: 20261020, rules: 15, bot: { stokeRate: 0, buyHarness: false } });
    expect(r.final.rules).toBe(15);
    expect(r.firstNodeAt).toBeNull();
    expect(r.learningWindowEndAt).not.toBeNull();
    expect(r.learningWindowEndAt!).toBeLessThanOrEqual(LEARNING_WINDOW_S);
  }, 30000);
});
