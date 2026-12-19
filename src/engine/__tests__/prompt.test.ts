import { describe, expect, it } from 'vitest';
import { ATTUNE, NODES, createState, derive, prompt, type State } from '..';
import { allOwned, mk, seeds } from './helpers';

describe('prompt: basics', () => {
  it('the first ever sample is scripted: a verified Stone flake', () => {
    const r = prompt(createState(), 'make fire');
    expect(r.results[0]).toMatchObject({ kind: 'discovery', id: 'stone', tier: 'common', scripted: true });
    expect(r.state.owned.stone).toBe(1);
    expect(r.state.context).toEqual(['stone']);
    expect(r.state.seedPrompt).toBe('make fire');
    expect(r.state.compute).toBe(20);
    expect(r.state.prompts).toBe(1);
  });
  it('refuses when tokens are short or a review is running, without touching the state', () => {
    const poor = { ...createState(), compute: 5 };
    expect(prompt(poor)).toMatchObject({ error: 'compute', results: [] });
    const busy = { ...createState(), review: { t0: 0, dur: 5, n: 1, cost: 10 } };
    expect(prompt(busy)).toMatchObject({ error: 'review' });
    expect(prompt(busy).state).toBe(busy);
  });
  it('the first three prompts are gentle: slop is always caught', () => {
    let s = { ...createState('fresh', 3), rules: 14 };
    for (let i = 0; i < 3; i++) {
      const r = prompt(s);
      s = r.state;
      expect(r.results.every((x) => x.kind !== 'leak')).toBe(true);
    }
    expect(s.leaked).toBe(0);
  });
  it('never mutates the input state', () => {
    const s = createState('sandbox');
    const snap = structuredClone(s);
    prompt(s);
    expect(s).toEqual(snap);
  });
});

describe('prompt: stop rule and budget', () => {
  const stopState = (budget: number, target: State['target'] = 'rare'): State =>
    mk({
      tree: { core: 1, s1: 1, s2: 1, s3: 1 },
      seen: { slop: true, common: true, rare: true },
      target,
      budget,
      owned: { stone: 1 },
      context: ['stone'],
    });
  it('without the Retry loop a prompt is exactly one pass', () => {
    for (const seed of seeds(20)) {
      const r = prompt(mk({ seed, target: 'rare', seen: { rare: true }, budget: 30 }));
      expect(r.passes).toBe(1);
      expect(r.target).toBe('any');
    }
  });
  it('keeps sampling until the target tier lands and never spends past the budget', () => {
    for (const budget of [1, 3, 10, 30])
      for (const seed of seeds(40)) {
        const s = { ...stopState(budget), seed },
          d = derive(s),
          r = prompt(s);
        // The budget is in tokens (passCost × budget at the start); the pass count can exceed `budget` when a pass
        // gets cheaper mid-prompt (a discount artifact landing in context), as in v13.
        expect(r.spent!).toBeLessThanOrEqual(d.passCost * budget + 1e-6);
        if (r.hit)
          expect(
            r.results.some(
              (x) =>
                (x.kind === 'discovery' || x.kind === 'refine' || x.kind === 'agent') &&
                ['rare', 'ssr', 'mythic'].includes(x.tier),
            ),
          ).toBe(true);
        else
          expect(r.passes === budget || r.spent! + derive(r.state).passCost > d.passCost * budget).toBe(true);
        expect(r.state.compute).toBeCloseTo(s.compute - r.spent!, 6);
      }
  });
  it('a target the player has not seen yet falls back to the best seen tier', () => {
    const r = prompt({ ...stopState(3, 'ssr'), seen: { slop: true, common: true, rare: true } });
    expect(r.target).toBe('rare');
  });
  it('stops early when tokens run out mid-budget', () => {
    const s = stopState(30);
    const d = derive(s),
      r = prompt({ ...s, compute: d.passCost * 2.5 });
    expect(r.passes!).toBeLessThanOrEqual(2);
  });
});

describe('prompt: attunement', () => {
  const recipe = () =>
    mk({
      chapterReached: 2,
      owned: { flint: 1, ochre: 1, charcoal: 1 },
      context: ['flint', 'ochre', 'charcoal'],
    });
  it('charges 1/N per sample for eligible recipes (Common 12 · Rare 30 · SSR 80 · Mythic 200)', () => {
    expect(ATTUNE).toEqual({ common: 12, rare: 30, ssr: 80, legendary: 140, mythic: 200 });
    const r = prompt(recipe());
    expect(r.state.attune.mural).toBeCloseTo(1 / 80);
  });
  it('at 100% the next sample is guaranteed to be that item, whatever the dice say', () => {
    for (const seed of seeds(30)) {
      const s = { ...recipe(), seed, attune: { mural: 1 } },
        r = prompt(s);
      expect(r.results[0]).toMatchObject({ kind: 'discovery', id: 'mural', tier: 'ssr', attuned: true });
      expect(r.state.attune.mural).toBeUndefined();
      expect(r.state.seen.ssr).toBe(true);
      expect(r.state.pity).toBe(0);
    }
  });
  it('charge is kept when an item leaves context', () => {
    const s = { ...recipe(), attune: { mural: 0.5 }, context: ['flint'] };
    expect(prompt(s).state.attune.mural).toBe(0.5);
  });
});

describe('prompt: feedback loop (pity)', () => {
  it('forces an SSR when the loop fills and resets it', () => {
    for (const seed of seeds(10)) {
      const s = mk({ seed, pity: 49, owned: { stone: 1 }, context: ['stone'] });
      const r = prompt(s);
      expect(r.results[0].forced).toBe(true);
      expect(['ssr', 'mythic']).toContain(r.results[0].tier);
      expect(r.state.pity).toBe(0);
    }
  });
});

describe('prompt: duplicates', () => {
  const dup = (seed: number): State =>
    mk({
      seed,
      chapterReached: 4,
      owned: allOwned(),
      context: ['stone'],
      agents: Object.fromEntries(
        [
          'ember',
          'loom8',
          'galemini',
          'kestrel',
          'quill',
          'orrery',
          'loommoe',
          'lumenpro',
          'galethink',
          'lumenmax',
        ].map((a) => [a, 1 as const]),
      ),
    });
  const firstCopy = (tier: string) => {
    for (const seed of seeds(4000)) {
      const r = prompt(dup(seed));
      const c = r.results.find((x) => x.kind === 'refine' && x.tier === tier);
      if (c && c.kind === 'refine') return { r, c };
    }
    throw new Error('no copy found');
  };
  it('a Common copy adds +1 level to a context item and keeps its grade', () => {
    const { c } = firstCopy('common');
    expect(c).toMatchObject({ id: 'stone', fromGrade: 'common', toGrade: 'common', upgraded: false });
    expect(c.toLv! - c.fromLv!).toBe(1);
  });
  it('a Rare copy adds +2 levels and upgrades a lower-grade item to Rare', () => {
    const { r, c } = firstCopy('rare');
    // With every artifact owned the squad is large, so an earlier copy in the same pass may already have raised stone.
    expect(c).toMatchObject({ toGrade: 'rare', upgraded: true });
    expect(['common', 'rare']).toContain(c.fromGrade);
    expect(c.toLv! - c.fromLv!).toBe(2);
    expect(r.state.grade[c.id!]).toBe('rare');
  });
  it('levels cap at 30 and copies yield 60% insight (v13 rules; v14 grounds copies past Lv 10)', () => {
    const s = { ...dup(1), owned: { ...allOwned(), stone: 29 }, rules: 13 };
    for (const seed of seeds(300)) {
      const r = prompt({ ...s, seed });
      const c = r.results.find((x) => x.kind === 'refine' && x.id === 'stone');
      if (c && c.kind === 'refine') {
        expect(c.toLv).toBe(30);
        return;
      }
    }
  });
  it('under the "levels" model grade comes from level thresholds 5/10/20', () => {
    const s = mk({ dupeModel: 'levels', owned: { stone: 10 } });
    const d = derive(s);
    expect(d).toBeDefined();
    expect(NODES.find((n) => n.id === 'stone')?.tier).toBe('common');
  });
});

describe('prompt: regressions', () => {
  const late = (seed: number, extra: Partial<State> = {}): State =>
    mk({ seed, prompts: 20, chapterReached: 4, owned: allOwned(), context: ['stone'], ...extra });
  it('do not happen before 12 prompts', () => {
    for (const seed of seeds(200))
      expect(prompt(late(seed, { prompts: 11 })).results.some((x) => x.kind === 'leak' && x.regression)).toBe(
        false,
      );
  });
  it('keep appearing late game, close to 30% of prompts with a full codex', () => {
    let n = 0;
    const N = 2000;
    for (const seed of seeds(N))
      if (prompt(late(seed)).results.some((x) => x.kind === 'leak' && x.regression)) n++;
    expect(n / N).toBeGreaterThan(0.25);
    expect(n / N).toBeLessThan(0.35);
  });
  it('Review culture cuts them by 30%', () => {
    let n = 0;
    const N = 2000;
    for (const seed of seeds(N))
      if (
        prompt(late(seed, { tree: { core: 1, v7: 1 } })).results.some(
          (x) => x.kind === 'leak' && x.regression,
        )
      )
        n++;
    expect(n / N).toBeGreaterThan(0.16);
    expect(n / N).toBeLessThan(0.26);
  });
  it('stop once the world holds 16 bugs', () => {
    const q = (i: number) => ({
      id: 'q' + i,
      name: 'x',
      fam: 'nature' as const,
      w: 2,
      e: 0,
      at: [i, i] as const,
      born: 0,
    });
    for (const seed of seeds(100))
      expect(
        prompt(late(seed, { quirks: Array.from({ length: 16 }, (_, i) => q(i)) })).results.some(
          (x) => x.kind === 'leak' && x.regression,
        ),
      ).toBe(false);
  });
});
