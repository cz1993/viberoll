import { describe, expect, it } from 'vitest';
import { CHAPTERS, NODE, OMENS, createState, eraProgress } from '..';
import { allOwned, mk } from './helpers';

describe('omens and chapter progress', () => {
  it('four omens: final chapter, Cave mural, First village, Bronze', () => {
    expect(OMENS.map((o) => o.id)).toEqual(['lastch', 'mural', 'village', 'bronze']);
  });
  it('a fresh universe: the final chapter is near, every artifact omen is far', () => {
    const p = eraProgress({ ...createState(), rules: 13 });
    expect(p.omens.map((o) => o.state)).toEqual(['near', 'far', 'far', 'far']);
    expect(p.met).toBe(0);
    expect(p.open).toBe(false);
    expect(p.chFrac).toBe(0);
    expect(p.next).toEqual(CHAPTERS[1]);
  });
  it('chapter progress is the fraction of insight toward the next chapter, 1 in the last', () => {
    // v13 thresholds (60 / 250 / 800 / 2,500); rules 14 plays the retuned table, see chaptersFor.
    expect(eraProgress(mk({ insight: 30, chapterReached: 0, rules: 13 })).chFrac).toBeCloseTo(0.5);
    expect(eraProgress(mk({ insight: 525, chapterReached: 2, rules: 13 })).chFrac).toBeCloseTo(0.5);
    expect(eraProgress(mk({ insight: 2500, chapterReached: 4, rules: 13 })).chFrac).toBe(1);
    const last = eraProgress(mk({ insight: 10000, chapterReached: 4 }));
    expect(last.chFrac).toBe(1);
    expect(last.next).toBeNull();
  });
  it('an artifact omen is near once its chapter is in reach, stirring when its recipe is gathering or eligible, met when owned', () => {
    expect(eraProgress(mk({ chapterReached: 2 })).omens[1].state).toBe('near');
    expect(
      eraProgress(mk({ chapterReached: 2, owned: { flint: 1 }, context: ['flint'] })).omens[1].state,
    ).toBe('stirring');
    expect(
      eraProgress(
        mk({
          chapterReached: 2,
          owned: { flint: 1, ochre: 1, charcoal: 1 },
          context: ['flint', 'ochre', 'charcoal'],
        }),
      ).omens[1].state,
    ).toBe('stirring');
    expect(eraProgress(mk({ chapterReached: 2, owned: { mural: 1 } })).omens[1]).toMatchObject({
      state: 'met',
      met: true,
    });
    expect(eraProgress(mk({ chapterReached: 3, rules: 13 })).omens[3].state).toBe('far');
    expect(eraProgress(mk({ chapterReached: 4, rules: 13 })).omens[3].state).toBe('near');
  });
  it('the final-chapter omen stirs one chapter early and is met in chapter 0.5', () => {
    expect(eraProgress(mk({ chapterReached: 3 })).omens[0].state).toBe('stirring');
    expect(eraProgress(mk({ chapterReached: 4 })).omens[0].state).toBe('met');
  });
  it('the era opens only when all four omens are met', () => {
    const p = eraProgress(mk({ chapterReached: 4, owned: { mural: 1, village: 1, bronze: 1 } }));
    expect(p.met).toBe(4);
    expect(p.open).toBe(true);
  });
});

describe('the sealed breakthrough (rules 14)', () => {
  it('bronze reads sealed until the other omens are met, stirring once it is in the pool, met when owned', () => {
    const owned = { ...allOwned() };
    delete owned.bronze;
    const fresh = mk({ rules: 14 });
    expect(eraProgress(fresh).omens[3].state).toBe('sealed');
    const early = mk({ rules: 14, owned, chapterReached: 3, context: [...NODE.bronze.ctx] });
    expect(eraProgress(early).omens[3].state).toBe('sealed');
    const ready = { ...early, chapterReached: 4 };
    expect(eraProgress(ready).omens[3].state).toBe('stirring');
    expect(eraProgress({ ...ready, owned: allOwned() }).omens[3].state).toBe('met');
    // v13 keeps its three unmet states.
    expect(eraProgress({ ...fresh, rules: 13 }).omens[3].state).toBe('far');
  });
});
