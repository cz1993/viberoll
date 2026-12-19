import { describe, expect, it } from 'vitest';
import { NODE, SETS, createState, derive, type State } from '../../engine';
import { allOwned, mk } from '../../engine/__tests__/helpers';
import { nextBeat } from '../beats';
import { BEATS } from '../copy';

const beat = (s: State, done: string[] = []) => nextBeat(s, derive(s), done)?.id ?? null;

describe('onboarding beats', () => {
  it('a fresh universe has no beat; context is the first once fiber is owned and context is empty', () => {
    expect(beat(mk({ rules: 14 }))).toBeNull();
    const s = mk({ rules: 14, owned: { stone: 1, fiber: 1 } });
    expect(beat(s)).toBe('context');
    expect(beat({ ...s, context: ['stone'] })).toBeNull();
    expect(beat(s, ['context'])).toBeNull();
  });
  it('a facet beat when an owned artifact has an open, uncut slot; it clears once cut', () => {
    const s = mk({ rules: 14, owned: { stone: 5, fiber: 1 }, context: ['stone'] });
    expect(beat(s)).toBe('facet');
    expect(beat({ ...s, facets: { stone: [0] } })).toBeNull();
  });
  it('an affix beat when a set is mastered and no affix is chosen yet', () => {
    const pieces = SETS.pair.pieces;
    const owned = Object.fromEntries(pieces.map((p) => [p, 1]));
    const s = mk({ rules: 14, owned: { ...owned, fiber: 1 }, context: [pieces[0]] });
    expect(beat(s)).toBe('affix');
    expect(beat({ ...s, affixes: { pair: 0 } })).toBeNull();
  });
  it('a budget beat the first time the Harness has no points left (rules 14)', () => {
    const s = mk({ rules: 14, owned: { flint: 1, fiber: 1 }, context: ['flint'] });
    expect(derive(s).hud.harness).toBe(true);
    // The budget counts rank points outside the core; sixteen is the stone-age budget at chapter 0.1.
    const full = { ...s, tree: { core: 1, swarm1: 16 } };
    expect(beat(full, ['context', 'facet'])).toBe('budget');
    expect(beat({ ...s, tree: { core: 1, swarm1: 15 } }, ['context', 'facet'])).toBeNull();
    expect(beat({ ...full, rules: 13 }, ['context', 'facet'])).toBeNull();
  });
  it('the breakthrough beat when the last omen is in the noise, then the crossing beat when every omen is met', () => {
    const owned = { ...allOwned() };
    delete owned.bronze;
    const s = mk({ rules: 14, owned, chapterReached: 4, context: [...NODE.bronze.ctx] });
    expect(beat(s, ['context', 'facet', 'affix', 'budget'])).toBe('breakthrough');
    expect(beat({ ...s, owned: allOwned() }, ['context', 'facet', 'affix', 'budget'])).toBe('crossing');
    expect(
      beat(
        { ...s, owned: allOwned() },
        BEATS.map((b) => b.id),
      ),
    ).toBeNull();
  });
  it('beats are rules-14 only where they describe rules-14 mechanics', () => {
    const owned = { ...allOwned() };
    delete owned.bronze;
    const s = {
      ...createState('fresh', 1),
      rules: 13,
      owned,
      chapterReached: 4,
      context: [...NODE.bronze.ctx],
    };
    expect(beat(s, ['context', 'facet', 'affix'])).not.toBe('breakthrough');
  });
});
