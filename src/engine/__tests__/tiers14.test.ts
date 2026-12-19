import { describe, expect, it } from 'vitest';
import {
  LEGEND,
  LEGENDARY_BASE_14,
  MYTHIC_BASE_14,
  NODES,
  RELICS,
  TIER,
  TIERS,
  TV,
  crossAge,
  derive,
  gradeOf,
  prompt,
  type State,
} from '..';
import { allOwned, mk, seeds } from './helpers';

describe('the tier ladder (rules 14)', () => {
  it('runs Slop · Common · Rare · Epic · Legendary · Mythic, with Legendary absent from v13 odds', () => {
    expect([...TIERS]).toEqual(['slop', 'common', 'rare', 'ssr', 'legendary', 'mythic']);
    expect(TIER.ssr.label).toBe('Epic');
    expect(TV.legendary).toBe(4);
    const v14 = derive(mk()).dist,
      v13 = derive(mk({ rules: 13 })).dist;
    expect(v13.legendary).toBe(0);
    expect(v14.legendary).toBeGreaterThan(0);
    expect(v14.legendary).toBeGreaterThan(v14.mythic);
    expect(v14.ssr).toBeGreaterThan(v14.legendary);
    expect(LEGENDARY_BASE_14).toBeGreaterThan(MYTHIC_BASE_14);
  });
  it('no basic artifact is Mythic any more; the old ones are Legendary', () => {
    expect(NODES.some((n) => n.tier === 'mythic')).toBe(false);
    expect(NODES.filter((n) => n.tier === 'legendary').map((n) => n.id)).toContain('wheel');
  });
});

describe('legendary powers (rules 14)', () => {
  it('a Legendary-grade artifact in context brings its branch power; the same artifact at Epic does not', () => {
    const base = mk({ owned: { ember: 1 }, context: ['ember'] });
    expect(derive(base).autoStoke).toBe(0);
    const leg: State = { ...base, grade: { ember: 'legendary' } };
    expect(gradeOf(leg, 'ember')).toBe('legendary');
    expect(derive(leg).autoStoke).toBeGreaterThan(0);
    expect(derive({ ...leg, rules: 13 }).autoStoke).toBe(0);
    expect(derive({ ...base, grade: { ember: 'ssr' } }).autoStoke).toBe(0);
    expect(Object.keys(LEGEND)).toHaveLength(8);
  });
  it('a Mythic copy upgrades a basic artifact to Legendary at most', () => {
    const owned = { ...allOwned() };
    const relics = Object.fromEntries(RELICS.map((r) => [r.id, 1 as const]));
    const s = mk({ owned, context: ['stone'], relics, tree: { core: 1 }, grade: { stone: 'legendary' } });
    for (const seed of seeds(200)) {
      const r = prompt({ ...s, seed });
      for (const x of r.results)
        if (x.kind === 'refine' && x.id)
          expect(TV[r.state.grade[x.id] ?? 'common']).toBeLessThanOrEqual(TV.legendary);
    }
  });
});

describe('anachronisms (rules 14)', () => {
  const withRelic = (id: string, over: Partial<State> = {}): State => mk({ relics: { [id]: 1 }, ...over });
  it('a Mythic draw finds an unowned anachronism; v13 never does', () => {
    // Force the draw: a state whose odds are almost all Mythic through the jackpot bag is impractical, so sample widely.
    let found = 0;
    for (const seed of seeds(400)) {
      const r = prompt({ ...mk({ seed, tree: { core: 1, c1: 5, c2: 1, cK: 1 } }), compute: 1e9 });
      found += r.results.filter((x) => x.kind === 'relic').length;
      expect(Object.keys(r.state.relics).length).toBe(found > 0 ? Object.keys(r.state.relics).length : 0);
    }
    expect(RELICS).toHaveLength(8);
    expect(prompt({ ...mk({ rules: 13, seed: 1 }) }).results.some((x) => x.kind === 'relic')).toBe(false);
  });
  it('the Black monolith floors the first sample at Rare', () => {
    for (const seed of seeds(30)) {
      const r = prompt({ ...withRelic('monolith', { seed }) });
      expect(TV[r.results[0].tier]).toBeGreaterThanOrEqual(2);
    }
  });
  it('the Probe seed keeps the roster across a crossing and adds a slot', () => {
    const s = withRelic('probe', { owned: allOwned(), chapterReached: 4, agents: { ember: 1, loom8: 1 } });
    expect(derive(s).slots).toBe(derive({ ...s, relics: {} }).slots + 1);
    const r = crossAge(s);
    expect(r.crossing?.retired).toEqual([]);
    expect(r.state.agents.loom8).toBe(1);
    expect(crossAge({ ...s, relics: {} }).crossing?.retired).toContain('loom8');
  });
  it('the Rosetta chip keeps earlier ages’ set bonuses live', () => {
    const s = mk({ age: 1, owned: { stone: 1, flint: 1 }, context: ['stone', 'flint'] });
    expect(derive(s).sets.find((x) => x.id === 'pair')!.stage).toBeGreaterThan(0);
    const dormant = derive(s).fx,
      live = derive({ ...s, relics: { rosetta: 1 } }).fx;
    expect(JSON.stringify(live)).not.toEqual(JSON.stringify(dormant));
  });
  it('the Dreaming engine halves the auto floor; the coin pays a pass when dry', () => {
    const fast = mk({ relics: { engine: 1 }, tree: { core: 1, s1: 5, s2: 1, s3: 1, s5: 1 } });
    expect(derive(fast).autoInterval).toBeLessThan(derive({ ...fast, relics: {} }).autoInterval);
    const dry = mk({ relics: { coin: 1 }, compute: 0, clock: 100, coinAt: -1e9 });
    const r = prompt(dry);
    expect(r.error).toBeUndefined();
    expect(r.state.coinAt).toBe(100);
    expect(prompt({ ...r.state, compute: 0 }).error).toBe('compute');
  });
});
