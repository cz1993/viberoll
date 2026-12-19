import { describe, expect, it } from 'vitest';
import { simulate } from '../simulate';

describe('simulator', () => {
  it('is deterministic for a seed and makes progress in a short session', () => {
    const a = simulate({ hours: 0.25, seed: 11 }),
      b = simulate({ hours: 0.25, seed: 11 });
    expect(a.final).toEqual(b.final);
    expect(a.totals.prompts).toBeGreaterThan(20);
    expect(a.final.insight).toBeGreaterThan(0);
    expect(a.samples.length).toBe(16);
    expect(a.chapterAt[0][0]).toBe(0);
    expect(a.ageAt[0]).toBe(0);
    const last = a.samples[a.samples.length - 1];
    expect(last.legendary).toBeGreaterThanOrEqual(0);
    expect(last.relics).toBe(Object.keys(a.final.relics).length);
    expect(Object.keys(a.relicAt)).toHaveLength(8);
  }, 30000);
  it('different seeds diverge', () => {
    expect(simulate({ hours: 0.1, seed: 1 }).final).not.toEqual(simulate({ hours: 0.1, seed: 2 }).final);
  });
});
