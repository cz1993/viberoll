import { describe, expect, it } from 'vitest';
import {
  BAG_START,
  LEARNING_WINDOW_PROMPTS,
  LEARNING_WINDOW_S,
  createState,
  derive,
  prompt,
  rewire,
  tick,
} from '..';
import { learningWindowOpen } from '../rules';
import { migrateState } from '../../game/save';
import { mk, seeds } from './helpers';

const slop = () => mk({ rules: 15, bag: { ...BAG_START, slop: 200 }, seen: {}, prompts: 5 });

describe('rules-15 learning window', () => {
  it('catches every sampled slop before a purchase, preserving Sampler and caught accounting', () => {
    for (const seed of seeds(100)) {
      const r = prompt({ ...slop(), seed });
      expect(r.results).toHaveLength(1);
      expect(r.results[0]).toMatchObject({ kind: 'caught', tier: 'slop', newTier: true });
      expect(r.state).toMatchObject({ caught: 1, leaked: 0, debt: 0, quirks: [], samples: 1 });
      expect(derive(r.state).hud.sampler).toBe(true);
    }
  });
  it('after a purchase is exactly rules 14 for the same state and seed, including ordinary leaks', () => {
    let leaks = 0;
    for (const seed of seeds(200)) {
      const s = { ...slop(), seed, treeSpent: 100, tree: { core: 1, v1: 1 } };
      const after = prompt(s),
        baseline = prompt({ ...s, rules: 14 });
      expect({ ...after, state: { ...after.state, rules: 14 } }).toEqual(baseline);
      leaks += after.state.leaked;
    }
    expect(leaks).toBeGreaterThan(30);
    expect(leaks).toBeLessThan(90);
  });
  it('protects the first 40 prompts and stops at the exact prompt/time cap', () => {
    expect(
      learningWindowOpen({
        ...slop(),
        prompts: LEARNING_WINDOW_PROMPTS - 1,
        clock: LEARNING_WINDOW_S - 0.25,
      }),
    ).toBe(true);
    for (const patch of [{ prompts: LEARNING_WINDOW_PROMPTS }, { clock: LEARNING_WINDOW_S }]) {
      const s = { ...slop(), ...patch };
      expect(learningWindowOpen(s)).toBe(false);
      const r = prompt(s),
        baseline = prompt({ ...s, rules: 14 });
      expect({ ...r, state: { ...r.state, rules: 14 } }).toEqual(baseline);
    }
  });
  it('never applies the window under rules 14', () => {
    let leaks = 0;
    for (const seed of seeds(50)) {
      const s = { ...slop(), seed, rules: 14 };
      expect(learningWindowOpen(s)).toBe(false);
      leaks += prompt(s).state.leaked;
    }
    expect(leaks).toBeGreaterThan(0);
  });
  it('preserves regression and event hallucinations during the window', () => {
    let regressions = 0;
    for (const seed of seeds(200)) {
      const s = { ...slop(), seed, prompts: 20, owned: { stone: 1, flint: 1, charcoal: 1 } };
      regressions += prompt(s).results.filter((r) => r.kind === 'leak' && r.regression).length;
    }
    expect(regressions).toBeGreaterThan(0);
    const s = { ...slop(), prompts: 20, nextForced: { id: 'depHell' as const, at: 0 } };
    // Every existing tick effect is identical for an otherwise identical rules-14 state.
    const r = tick(s, 80),
      baseline = tick({ ...s, rules: 14 }, 80);
    expect({ ...r, state: { ...r.state, rules: 14 } }).toEqual(baseline);
    expect(r.state.quirks).toHaveLength(3);
  });
  it('stays closed after a Rewire: the prompt and time caps outlast the reset of treeSpent', () => {
    for (const patch of [{ clock: 600 }, { prompts: 60 }]) {
      const s = rewire({ ...slop(), tree: { core: 1, v1: 1 }, treeSpent: 100, ...patch }).state;
      expect(s.treeSpent).toBe(0);
      expect(learningWindowOpen(s)).toBe(false);
    }
  });
  it('starts fresh games on 16 and does not upgrade saved rules', () => {
    expect(createState().rules).toBe(16);
    for (const rules of [13, 14, 15]) expect(migrateState({ ...createState(), rules }).rules).toBe(rules);
  });
});
