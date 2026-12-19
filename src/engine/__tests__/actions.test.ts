import { describe, expect, it } from 'vitest';
import {
  assignSquad,
  benchAgent,
  createState,
  derive,
  setAuto,
  setBudget,
  setMaint,
  setQuant,
  setTarget,
  stoke,
  toggleContext,
} from '..';
import { mk } from './helpers';

describe('actions: stoke and dials', () => {
  it('stoking adds the stoke value and counts the click, but not during a review', () => {
    const s = createState();
    expect(stoke(s)).toMatchObject({ compute: 33, stokes: 1 });
    const busy = { ...s, review: { t0: 0, dur: 5, n: 1, cost: 1 } };
    expect(stoke(busy)).toBe(busy);
  });
  it('dials only accept unlocked or seen values; maintain clamps to 0–0.8', () => {
    const s = createState();
    expect(setQuant(s, 'INT8')).toBe(s);
    expect(setAuto(s, true)).toBe(s);
    expect(setTarget(s, 'rare')).toBe(s);
    expect(setTarget({ ...s, seen: { rare: true } }, 'rare').target).toBe('rare');
    expect(setBudget(s, 7)).toBe(s);
    expect(setBudget(s, 30).budget).toBe(30);
    expect(setMaint(s, 2).maint).toBe(0.8);
    expect(setMaint(s, -1).maint).toBe(0);
  });
});

describe('actions: context', () => {
  it('adds, removes and swaps owned items within the window', () => {
    const s = mk({
      owned: { stone: 1, flint: 1, ochre: 1, fiber: 1, charcoal: 1 },
      context: ['stone', 'flint', 'ochre', 'fiber'],
    });
    expect(toggleContext(s, 'charcoal').error).toBe('full');
    expect(toggleContext(s, 'wheel').error).toBe('unowned');
    expect(toggleContext(s, 'charcoal', 'stone').state.context).toEqual([
      'charcoal',
      'flint',
      'ochre',
      'fiber',
    ]);
    expect(toggleContext(s, 'stone').state.context).toEqual(['flint', 'ochre', 'fiber']);
  });
});

describe('actions: squad', () => {
  const s = mk({
    agents: { ember: 1, loom8: 1, kestrel: 1 },
    squad: ['ember', 'loom8'],
    tree: { core: 1, s1: 1, s2: 1 },
    owned: { stone: 1, flint: 1, ochre: 1, fiber: 1, charcoal: 1 },
    context: ['stone', 'flint', 'ochre', 'fiber'],
  });
  it('replaces, swaps, or appends; a smaller window drops trailing context items', () => {
    expect(derive(s).slots).toBe(2);
    const r = assignSquad(s, 'kestrel', 1);
    expect(r.state.squad).toEqual(['ember', 'kestrel']);
    expect(r.out).toBe('loom8');
    expect(r.ctxTo).toBe(8);
    const back = assignSquad(r.state, 'loom8', 1);
    expect(back.dropped).toEqual([]);
    const narrow = assignSquad(
      { ...s, squad: ['kestrel'], context: ['stone', 'flint', 'ochre', 'fiber', 'charcoal'] },
      'ember',
      0,
    );
    expect(narrow.state.squad).toEqual(['ember']);
    expect(narrow.dropped).toEqual(['charcoal']);
    expect(narrow.state.context).toHaveLength(4);
    expect(assignSquad(s, 'orrery', 0).error).toBe('invalid');
    expect(assignSquad(s, 'ember', 5).error).toBe('invalid');
  });
  it('benching keeps at least one named model; a free slot refills in roster order (v13: the benched model can return at once)', () => {
    expect(benchAgent(s, 'ember').state.squad).toEqual(['loom8', 'ember']);
    expect(
      benchAgent({ ...s, squad: ['ember', 'kestrel'], agents: { ember: 1, kestrel: 1 } }, 'ember').state
        .squad,
    ).toEqual(['kestrel', 'ember']);
    expect(benchAgent({ ...s, tree: { core: 1 }, squad: ['ember'] }, 'ember').error).toBe('last');
    expect(benchAgent({ ...s, squad: ['ember'] }, 'ember').error).toBe('last');
  });
});

describe('keepContext (v14)', () => {
  it('a shrinking window keeps its items when the Cave mural (or Retrieval Maestro) is in context', () => {
    const base = mk({
      agents: { ember: 1, kestrel: 1 },
      squad: ['kestrel'],
      chapterReached: 3,
      owned: { mural: 1, stone: 1, flint: 1, ochre: 1, fiber: 1, charcoal: 1, seeds: 1 },
      context: ['mural', 'stone', 'flint', 'ochre', 'fiber', 'charcoal', 'seeds'],
    });
    const r = assignSquad(base, 'ember', 0);
    expect(derive(r.state).ctxSlots).toBe(5);
    expect(r.dropped).toEqual([]);
    expect(r.state.context).toHaveLength(7);
    const v13 = assignSquad({ ...base, rules: 13 }, 'ember', 0);
    expect(v13.dropped).toHaveLength(2);
  });
});
