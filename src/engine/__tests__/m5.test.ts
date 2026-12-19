import { describe, expect, it } from 'vitest';
import {
  AGENT,
  CATCH_BASE_14,
  SPREAD_CHANCE_14,
  FINE_TUNE_BENCH,
  FINE_TUNE_CAP,
  FINE_TUNE_MIN,
  FINE_TUNE_SECONDS,
  HEAT_CAP,
  HEAT_FLOOR,
  INCOME_BASE_14,
  benchOf,
  crossAge,
  derive,
  fineTune,
  fineTuneCost,
  fixCost,
  stoke,
  tick,
} from '..';
import { allOwned, mk } from './helpers';

describe('M5 · the stoking economy (rules 14)', () => {
  it('fast clicks heat the fire and pay less, down to the floor; heat decays with time', () => {
    let s = mk({ compute: 0, heat: 0 });
    const full = derive(s).stokeValue;
    expect(full).toBe(3);
    for (let i = 0; i < 20; i++) s = stoke(s);
    expect(s.heat).toBe(HEAT_CAP);
    expect(derive(s).stokeValue).toBeCloseTo(full * HEAT_FLOOR);
    expect(s.compute).toBeLessThan(20 * full);
    expect(s.compute).toBeGreaterThan(20 * full * HEAT_FLOOR);
    s = tick(s, 16).state;
    expect(s.heat).toBe(0);
    expect(derive(s).stokeValue).toBe(full);
    const v13 = stoke({ ...mk({ compute: 0, rules: 13 }), heat: HEAT_CAP });
    expect(v13.compute).toBe(3);
  });
  it('passive income is 0.8 tokens per second under rules 14 (0.5 under v13)', () => {
    expect(derive(mk()).incomeRaw).toBeCloseTo(INCOME_BASE_14);
    expect(derive(mk({ rules: 13 })).incomeRaw).toBeCloseTo(0.5);
  });
});

describe('M5 · the bug trap (rules 14)', () => {
  it('an old bug costs at most ×3 to fix (×5 under v13)', () => {
    const q = { id: 'q', name: 'x', fam: 'nature' as const, w: 4, e: 4, at: [0, 0] as const, born: 0 };
    expect(fixCost(q, 10000, 14)).toBe(72);
    expect(fixCost(q, 10000, 13)).toBe(120);
  });
  it('spread checks succeed half as often: over many windows a Messy world spawns fewer children', () => {
    const base = mk({
      debt: 40,
      clock: 100,
      quirks: Array.from({ length: 4 }, (_, i) => ({
        id: `q${i}`,
        name: 'x',
        fam: 'nature' as const,
        w: 2,
        e: 2,
        at: [300 + i * 20, 300] as const,
        born: 0,
      })),
    });
    const spawnedWith = (rules: number) => {
      let n = 0;
      for (let seed = 1; seed <= 60; seed++) n += tick({ ...base, rules, seed }, 20).spawned?.length ?? 0;
      return n;
    };
    expect(spawnedWith(14)).toBeLessThan(spawnedWith(13));
  });
  it('under rules 14 bugs breed only from Fragile debt, and the verifier starts at CATCH_BASE_14 (65% after P2)', () => {
    const messy = mk({
      debt: 15,
      clock: 100,
      quirks: [{ id: 'q', name: 'x', fam: 'nature' as const, w: 2, e: 2, at: [300, 300] as const, born: 0 }],
    });
    let n = 0;
    for (let seed = 1; seed <= 40; seed++) n += tick({ ...messy, seed }, 20).spawned?.length ?? 0;
    expect(n).toBe(0);
    expect(derive(mk()).catchRate).toBeCloseTo(CATCH_BASE_14);
    expect(CATCH_BASE_14).toBe(0.65);
    expect(SPREAD_CHANCE_14).toEqual({ messy: 0.08, brittle: 0.15 });
  });
});

describe('M5 · duos cancel one price each (rules 14)', () => {
  it('Batch Inference lifts the pass cap but keeps the doubled leaks; Prior Check waives the tithe but keeps the tick', () => {
    const batch = derive(mk({ tree: { core: 1, iK: 1, sK: 1 } }));
    expect(batch.ks.passCap).toBeGreaterThan(1);
    expect(batch.ks.leakMult).toBe(2);
    const prior = derive(mk({ tree: { core: 1, cK: 1, vK: 1 } }));
    expect(prior.ks.insightTithe).toBe(0);
    expect(prior.ks.catchCost).toBeGreaterThan(0);
  });
});

describe('fine-tuning · the late token sink (rules 14)', () => {
  const base = mk({ rules: 14, agents: { ember: 1, loom8: 1 }, squad: ['loom8', 'ember'], compute: 1e9 });
  it('costs a minute of income × 2^level, lifts skill 10% and benchmark 2% a level, and caps at five', () => {
    const d = derive(base);
    expect(fineTuneCost(base, 'loom8')).toBe(
      Math.round(Math.max(FINE_TUNE_MIN, FINE_TUNE_SECONDS * d.income)),
    );
    const r1 = fineTune(base, 'loom8');
    expect(r1.error).toBeUndefined();
    expect(r1.level).toBe(1);
    expect(base.compute - r1.state.compute).toBe(r1.cost);
    expect(fineTuneCost(r1.state, 'loom8')).toBe(
      Math.round(Math.max(FINE_TUNE_MIN, FINE_TUNE_SECONDS * derive(r1.state).income) * 2),
    );
    expect(benchOf(r1.state, 'loom8')).toBe(Math.round(AGENT.loom8.bench * (1 + FINE_TUNE_BENCH)));
    const m0 = derive(base).members.find((m) => m.id === 'loom8')!,
      m1 = derive(r1.state).members.find((m) => m.id === 'loom8')!;
    // Scout's skill is a cost discount: a higher multiplier means a cheaper pass.
    expect(m1.cost).toBeLessThan(m0.cost);
    let s = r1.state;
    for (let i = 1; i < FINE_TUNE_CAP; i++) s = fineTune(s, 'loom8').state;
    expect(s.tune.loom8).toBe(FINE_TUNE_CAP);
    expect(fineTune(s, 'loom8').error).toBe('cap');
  });
  it('refuses a benched or unknown model, a short purse, and v13 rules', () => {
    expect(fineTune(base, 'nobody').error).toBe('unfielded');
    expect(fineTune({ ...base, squad: ['ember'] }, 'loom8').error).toBe('unfielded');
    expect(fineTune({ ...base, compute: 1 }, 'loom8').error).toBe('cost');
    expect(fineTune({ ...base, rules: 13 }, 'loom8').error).toBe('rules');
    expect(
      derive({ ...base, rules: 13, tune: { loom8: 5 } }).members.find((m) => m.id === 'loom8')!.cost,
    ).toBe(derive({ ...base, rules: 13 }).members.find((m) => m.id === 'loom8')!.cost);
  });
  it('levels retire with the models at a crossing, and stay when the Probe seed keeps the roster', () => {
    const owned = allOwned();
    const ready = { ...base, owned, chapterReached: 4, tune: { loom8: 3 } };
    expect(crossAge(ready).state.tune).toEqual({});
    expect(crossAge({ ...ready, relics: { probe: 1 } }).state.tune).toEqual({ loom8: 3 });
  });
});
