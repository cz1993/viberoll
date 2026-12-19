import { describe, expect, it } from 'vitest';
import {
  createState,
  derive,
  fixCost,
  refactor,
  reviewCost,
  reviewDuration,
  startReview,
  tick,
  type Quirk,
} from '..';
import { mk, scramble } from './helpers';

const bug = (i: number, over: Partial<Quirk> = {}): Quirk => ({
  id: 'q' + i,
  name: 'Rocks are shy',
  fam: 'nature',
  w: 4,
  e: 4,
  at: [100 + i, 200],
  born: 0,
  ...over,
});

describe('bugs: fix cost', () => {
  it('is 6 tokens per weight and grows with age up to ×5 after 180 s', () => {
    const q = bug(1);
    expect(fixCost(q, 0)).toBe(24);
    expect(fixCost(q, 45)).toBe(48);
    expect(fixCost(q, 90)).toBe(72);
    expect(fixCost(q, 180)).toBe(120);
    expect(fixCost(q, 10000)).toBe(120);
  });
  it('refactor pays the aged cost and removes the bug and its debt', () => {
    const s = mk({ clock: 45, quirks: [bug(1), bug(2)], debt: 8, compute: 100 });
    const r = refactor(s, 'q1');
    expect(r.error).toBeUndefined();
    expect(r.state.compute).toBe(52);
    expect(r.state.debt).toBe(4);
    expect(r.state.quirks.map((q) => q.id)).toEqual(['q2']);
    expect(refactor({ ...s, compute: 10 }, 'q1').error).toBe('cost');
  });
});

describe('bugs: architecture & code review', () => {
  it('costs 2× the summed one-by-one cost under v13 (1.5× under rules 14) and lasts 4 s + 1.2 s per bug', () => {
    const s = mk({ clock: 45, quirks: [bug(1), bug(2, { w: 2 })], rules: 13 });
    expect(reviewCost(s)).toBe(2 * (48 + 24));
    expect(reviewCost({ ...s, rules: 14 })).toBe(Math.round(1.5 * (48 + 24)));
    expect(reviewDuration(s)).toBe(6.4);
  });
  it('pauses prompting, then clears every bug and all debt when the timer ends', () => {
    const s = mk({ clock: 10, quirks: [bug(1), bug(2)], debt: 30, compute: 500, auto: true, repairPool: 7 });
    const r = startReview(s);
    expect(r.state.review).toEqual({ t0: 10, dur: 6.4, n: 2, cost: reviewCost(s) });
    expect(r.state.auto).toBe(false);
    const mid = tick(r.state, 3);
    expect(mid.state.quirks).toHaveLength(2);
    expect(mid.state.compute).toBe(r.state.compute);
    const done = tick(mid.state, 3.4);
    expect(done.reviewDone).toEqual({
      n: 2,
      at: [
        [101, 200],
        [102, 200],
      ],
    });
    expect(done.state).toMatchObject({ quirks: [], debt: 0, review: null, repairPool: 0 });
  });
  it('refuses with no bugs or too few tokens', () => {
    expect(startReview(mk({ quirks: [] })).error).toBe('none');
    expect(startReview(mk({ quirks: [bug(1)], compute: 1 })).error).toBe('cost');
  });
});

describe('bugs: spread', () => {
  // v13 spread rules (bugs breed from Messy debt); rules 14 breeds from Fragile, see m5.test.ts.
  const spreadable = (seed: number, over = {}) =>
    mk({ seed: scramble(seed), clock: 19.9, debt: 12, quirks: [bug(1, { born: -5 })], rules: 13, ...over });
  it('old bugs breed a same-family child once per 20 s window from Messy debt, adding debt', () => {
    let spawned = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const t = tick(spreadable(seed), 0.2);
      if (t.spawned?.length) {
        spawned++;
        expect(t.spawned[0]).toMatchObject({ fam: 'nature', parent: 'Rocks are shy' });
        expect(t.state.debt).toBeGreaterThan(12);
        expect(t.state.quirks).toHaveLength(2);
      }
    }
    expect(spawned).toBeGreaterThan(5);
    expect(spawned).toBeLessThan(40);
  });
  it('never spreads below 10 debt, outside a window boundary, for young bugs, or past 16 bugs', () => {
    for (let seed = 1; seed <= 60; seed++) {
      expect(tick(spreadable(seed, { debt: 9 }), 0.2).spawned).toHaveLength(0);
      expect(tick(spreadable(seed, { clock: 20.1 }), 0.2).spawned).toHaveLength(0);
      expect(tick(spreadable(seed, { quirks: [bug(1, { born: 5 })] }), 0.2).spawned).toHaveLength(0);
      expect(
        tick(spreadable(seed, { quirks: Array.from({ length: 16 }, (_, i) => bug(i, { born: -5 })) }), 0.2)
          .spawned,
      ).toHaveLength(0);
    }
  });
  it('spreads more often at Brittle debt (35% vs 20% under v13; half that under rules 14)', () => {
    const rate = (debt: number) => {
      let n = 0;
      for (let seed = 1; seed <= 600; seed++)
        if (tick({ ...spreadable(seed, { debt }), rules: 13 }, 0.2).spawned?.length) n++;
      return n / 600;
    };
    expect(rate(12)).toBeCloseTo(0.2, 1);
    expect(rate(60)).toBeCloseTo(0.35, 1);
  });
  it('the Earth & Ore set at 4 pieces stops spreading entirely', () => {
    for (let seed = 1; seed <= 60; seed++)
      expect(
        tick(
          spreadable(seed, {
            owned: { clay: 1, pottery: 1, kiln: 1, copper: 1 },
            context: ['clay', 'pottery', 'kiln', 'copper'],
          }),
          0.2,
        ).spawned,
      ).toHaveLength(0);
  });
});

describe('bugs: maintenance slider', () => {
  it('diverts a share of income into a repair pool and fixes the oldest bug when it can afford it', () => {
    const s = mk({ leaked: 1, maint: 0.5, quirks: [bug(1, { w: 1 })], debt: 4, compute: 0, rules: 13 });
    const d = derive(s);
    expect(d.income).toBe(0.5);
    const a = tick(s, 10);
    expect(a.state.compute).toBeCloseTo(2.5);
    expect(a.state.repairPool).toBeCloseTo(2.5);
    expect(a.repaired).toBeNull();
    // The bug ages while the pool fills: at 60 s it costs 14 and the pool holds 15.
    const b = tick(a.state, 50);
    expect(b.repaired?.id).toBe('q1');
    expect(b.state.repairPool).toBeCloseTo(1);
    expect(b.state.quirks).toHaveLength(0);
    expect(b.state.debt).toBe(0);
  });
  it('ignores the slider until the first leak', () => {
    const s = mk({ leaked: 0, maint: 0.5, quirks: [bug(1)], compute: 0, rules: 13 });
    expect(tick(s, 10).state.compute).toBeCloseTo(5);
  });
  it('income is unaffected and the pool resets when there is nothing to fix', () => {
    const s = createState();
    expect(tick({ ...s, repairPool: 3 }, 1).state.repairPool).toBe(0);
  });
});
