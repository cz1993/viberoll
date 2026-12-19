import { describe, expect, it } from 'vitest';
import {
  BRANCH_NAMES,
  FACETS,
  FACET_LEVELS,
  NODES,
  SETS,
  SET_AFFIXES,
  SET_ORDER,
  chooseAffix,
  cutFacet,
  derive,
  facetSlots,
} from '..';
import { mk } from './helpers';

describe('artifact facets', () => {
  it('every branch offers three slots of two options; slots open at Lv 5 / 10 / 20', () => {
    expect(FACET_LEVELS).toEqual([5, 10, 20]);
    for (const b of BRANCH_NAMES) {
      expect(FACETS[b]).toHaveLength(3);
      for (const pair of FACETS[b]) expect(pair).toHaveLength(2);
    }
    expect(facetSlots(mk({ owned: { stone: 7 } }), 'stone').map((x) => x.open)).toEqual([true, false, false]);
  });
  it('a facet is cut once, only on an opened slot, and applies while the artifact is in context', () => {
    const s = mk({ owned: { stone: 10 }, context: ['stone'] });
    expect(cutFacet(s, 'stone', 2, 0).error).toBe('locked');
    expect(cutFacet(s, 'stone', 0, 2).error).toBe('invalid');
    expect(cutFacet(s, 'flint', 0, 0).error).toBe('unowned');
    const a = cutFacet(s, 'stone', 0, 1).state;
    expect(cutFacet(a, 'stone', 0, 0).error).toBe('cut');
    expect(derive(a).fx.catch).toBeCloseTo(0.03);
    expect(derive({ ...a, context: [] }).fx.catch).toBeUndefined();
    const b = cutFacet(a, 'stone', 1, 0).state;
    expect(derive(b).fx.insightPct).toBeCloseTo(0.05 * (1 + 0.1 * 9) + 0.1);
  });
  it('facets are flat: artifact power does not scale them', () => {
    const s = cutFacet(mk({ owned: { charcoal: 20 }, context: ['charcoal'] }), 'charcoal', 2, 0).state;
    expect(derive(s).fx.income).toBeCloseTo(1 * (1 + 0.1 * 19) + 4);
  });
});

describe('set affixes', () => {
  it('every set has two affix options', () => {
    for (const k of SET_ORDER) expect(SET_AFFIXES[k]).toHaveLength(2);
  });
  it('an affix can be chosen once a set is mastered, once, and then applies forever', () => {
    const s = mk({ owned: { stone: 1 }, context: [] });
    expect(chooseAffix(s, 'pair', 0).error).toBe('unmastered');
    const m = { ...s, owned: { stone: 1, flint: 1 } };
    const a = chooseAffix(m, 'pair', 0).state;
    expect(derive(a).fx.tilt).toBeCloseTo(0.03);
    expect(chooseAffix(a, 'pair', 1).error).toBe('chosen');
    expect(chooseAffix(a, 'pair', 5).error).toBe('invalid');
    const b = chooseAffix(m, 'pair', 1).state;
    expect(derive(b).fx.insightPct).toBeCloseTo(0.1 + 0.05);
  });
  it('the Mason affix stops spreading like the six-piece Earth & Ore bonus', () => {
    const owned = Object.fromEntries(SETS.ore.pieces.map((p) => [p, 1]));
    const s = chooseAffix(mk({ owned, context: [] }), 'ore', 1).state;
    expect(derive(s).noSpread).toBe(true);
    expect(NODES.filter((n) => n.set === 'ore')).toHaveLength(6);
  });
});
