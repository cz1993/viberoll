import { describe, expect, it } from 'vitest';
import {
  AGES,
  LEGACY_INCOME_PER_ARTIFACT,
  LEGACY_INSIGHT_PER_ARTIFACT,
  LEGACY_INSIGHT_PER_MODEL,
  agentsOfAge,
  canCrossAge,
  createState,
  crossAge,
  derive,
  eraProgress,
  nodesOfAge,
  prompt,
  setsOfAge,
  toggleContext,
  worldPos,
} from '..';
import { mk } from './helpers';

const stoneDone = () =>
  mk({
    chapterReached: 4,
    owned: { mural: 1, village: 1, bronze: 1, stone: 1, flint: 1 },
    context: ['stone', 'flint'],
    insight: 3000,
    debt: 30,
    agents: { ember: 1, loom8: 1, orrery: 1 },
    squad: ['ember', 'orrery'],
    quirks: [{ id: 'q1', name: 'x', fam: 'nature', w: 2, e: 2, at: [0, 0], born: 0 }],
  });

describe('ages', () => {
  it('the brass preset is a playable age-1 state', () => {
    const s = createState('brass', 3),
      d = derive(s);
    expect(s.age).toBe(1);
    expect(d.codexN).toBe(6);
    expect(d.frontier.common.every((n) => n.age === 1)).toBe(true);
    expect(d.fx.insightPct).toBeGreaterThan(0.2);
    expect(prompt(s).results.length).toBeGreaterThan(0);
    expect(worldPos([400, 160], 0, 1)[0]).toBeLessThan(720);
    expect(worldPos([400, 160], 1, 1)).toEqual([400, 160]);
  });
  it('two ages, each with five chapters and four omens; the stone age is design v13', () => {
    expect(AGES).toHaveLength(4);
    for (const a of AGES) {
      expect(a.chapters).toHaveLength(5);
      expect(a.omens).toHaveLength(4);
    }
    expect(nodesOfAge(1)).toHaveLength(51);
    expect(setsOfAge(1)).toHaveLength(11);
    expect(agentsOfAge(1)).toHaveLength(8);
    expect(nodesOfAge(2)).toHaveLength(52);
    expect(setsOfAge(2)).toHaveLength(10);
    expect(agentsOfAge(2)).toHaveLength(8);
    expect(nodesOfAge(3)).toHaveLength(47);
    expect(setsOfAge(3)).toHaveLength(9);
    expect(agentsOfAge(3)).toHaveLength(8);
  });
  it('only the current age’s artifacts and models are in play', () => {
    const d0 = derive(mk({ age: 0 })),
      d1 = derive(mk({ age: 1 }));
    expect(d0.frontier.common.every((n) => n.age === 0)).toBe(true);
    expect(d1.frontier.common.every((n) => n.age === 1)).toBe(true);
    expect(d1.frontier.common.map((n) => n.id)).toEqual(
      expect.arrayContaining(['tablet', 'stylus', 'furnace', 'abacus', 'fresco']),
    );
    expect(d1.codexN).toBe(0);
    expect(d1.milestones[0].need).toBe(Math.ceil(0.1 * 51));
  });
  it('the door opens when every omen is met; crossing resets the age and retires models into legacy', () => {
    const s = stoneDone();
    expect(eraProgress(s).open).toBe(true);
    expect(canCrossAge(s)).toBe(true);
    const r = crossAge(s);
    expect(r.crossing).toMatchObject({ from: 0, to: 1, insightCarried: 3000, retired: ['loom8', 'orrery'] });
    const g = r.state;
    expect(g.age).toBe(1);
    expect(g.insight).toBe(0);
    expect(g.chapterReached).toBe(0);
    expect(g.debt).toBe(0);
    expect(g.quirks).toEqual([]);
    expect(g.agents).toEqual({ ember: 1 });
    expect(g.squad).toEqual(['ember']);
    expect(g.legacy).toEqual({ insight: 3000, models: ['loom8', 'orrery'] });
    expect(g.owned.mural).toBe(1);
    expect(g.context).toEqual([]);
    // 5 stone-age artifacts owned → legacy +5% insight/+5% income; Knapper's Pair mastery +5% stays; two retired models +10%.
    expect(derive(g).fx.insightPct).toBeCloseTo(
      5 * LEGACY_INSIGHT_PER_ARTIFACT + 0.05 + 2 * LEGACY_INSIGHT_PER_MODEL,
    );
    expect(derive(g).fx.incomePct).toBeCloseTo(5 * LEGACY_INCOME_PER_ARTIFACT);
    expect(toggleContext(g, 'stone').error).toBe('legacy');
    expect(crossAge(g).error).toBe('closed');
    expect(crossAge(mk()).error).toBe('closed');
  });
  it('in the new age prompts discover brass-and-paper artifacts and chapters follow the new thresholds', () => {
    let g = crossAge(stoneDone()).state;
    g = { ...g, compute: 1e6 };
    let found = 0;
    for (let i = 0; i < 100; i++) {
      const r = prompt(g);
      g = r.state;
      found += r.results.filter((x) => x.kind === 'discovery').length;
    }
    expect(found).toBeGreaterThanOrEqual(4); // higher chapter thresholds keep later tiers locked longer
    expect(Object.keys(g.owned).some((id) => nodesOfAge(1).some((n) => n.id === id))).toBe(true);
    expect(g.chapterReached).toBeLessThanOrEqual(2);
    expect(eraProgress(g).omens.map((o) => o.id)).toEqual(['lastch', 'press', 'parliament', 'steam']);
  });
  it('age-1 models drop in age 1 only', () => {
    let g = { ...crossAge(stoneDone()).state, compute: 1e6, agentPity: 30, prompts: 10 };
    let got: string[] = [];
    for (let i = 0; i < 40 && !got.length; i++) {
      const r = prompt(g);
      g = r.state;
      got = r.results.filter((x) => x.kind === 'agent').map((x) => (x.kind === 'agent' ? x.agentId : ''));
    }
    expect(got.length).toBeGreaterThan(0);
    expect(agentsOfAge(1).some((a) => a.id === got[0])).toBe(true);
  });
});

describe('carry-over: earlier ages go dormant', () => {
  it('old-age set stage bonuses stop, mastery and affixes persist', () => {
    const owned = Object.fromEntries(
      ['stone', 'flint', 'mural', 'zero', 'feast', 'village'].map((id) => [id, 1]),
    );
    const s0 = mk({ owned, context: ['stone', 'flint'], affixes: { pair: 0 } });
    expect(derive(s0).fx.tilt).toBeCloseTo(0.05 + 0.03);
    const s1 = { ...s0, age: 1, context: [] as string[] };
    const d1 = derive(s1);
    expect(d1.fx.tilt).toBeCloseTo(0.03);
    expect(d1.fx.insightPct).toBeCloseTo(0.05 + 6 * LEGACY_INSIGHT_PER_ARTIFACT);
  });
});
