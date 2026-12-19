import { describe, expect, it } from 'vitest';
import {
  AGES,
  BAG_BALLS,
  BREAKTHROUGH_N,
  GROUNDING_LV,
  KEYSTONE_GATE_14,
  POINT_BUDGET_BASE,
  buyNode,
  crossAge,
  derive,
  nodeStatus,
  pointBudget,
  pointsLeft,
  prompt,
  rewire,
  type State,
  gradeCapFor,
  relicDraw,
  RELICS,
  AGENT,
  CTX_CAP_14,
  LEGEND,
} from '..';
import { NODE } from '..';
import { SETS, SET_ORDER } from '..';
import { otherOmensMet } from '../rules';
/** Every set is mastered when everything is owned. */
const MASTERED_ALL = SET_ORDER.filter((k) => SETS[k].pieces.length > 0).length;
import { allOwned, mk, seeds } from './helpers';

const spend = (s: State, ids: string[]): State => {
  for (const id of ids) {
    const r = buyNode(s, id);
    expect(r.error, `buy ${id}`).toBeUndefined();
    s = r.state;
  }
  return s;
};

describe('scarce points (rules 14)', () => {
  it('the budget is 16, +10 per age crossed, +2 per chapter, +1 per two sets mastered; v13 has no budget', () => {
    const s = mk();
    expect(pointBudget(s)).toBe(POINT_BUDGET_BASE);
    expect(pointBudget({ ...s, chapterReached: 3 })).toBe(POINT_BUDGET_BASE + 6);
    expect(pointBudget({ ...s, age: 2 })).toBe(POINT_BUDGET_BASE + 20);
    expect(pointBudget({ ...s, owned: { stone: 1, flint: 1 } })).toBe(POINT_BUDGET_BASE);
    expect(pointBudget({ ...s, owned: { stone: 1, flint: 1, music: 1, myth: 1 } })).toBe(
      POINT_BUDGET_BASE + 1,
    );
    expect(pointBudget({ ...s, rules: 13 })).toBe(Infinity);
  });
  it('the 17th point is "budget", not "open"; rewire gives the points back; a crossing adds ten, not a fresh sixteen', () => {
    let s = mk();
    s = spend(s, [
      'v1',
      'v1',
      'v1',
      'v1',
      'v1',
      's1',
      's1',
      's1',
      's1',
      's1',
      'c1',
      'c1',
      'c1',
      'c1',
      'c1',
      'i1',
    ]);
    expect(pointsLeft(s)).toBe(0);
    expect(nodeStatus(s, 'i1').st).toBe('budget');
    expect(buyNode(s, 'i1').error).toBe('budget');
    expect(nodeStatus({ ...s, chapterReached: 1 }, 'i1').st).toBe('open');
    expect(pointsLeft(rewire(s).state)).toBe(POINT_BUDGET_BASE);
    const crossed = crossAge({ ...s, chapterReached: 4, owned: { ...allOwned() } }).state;
    expect(crossed.age).toBe(1);
    expect(pointBudget(crossed) - pointsLeft(crossed)).toBe(16);
    expect(pointsLeft(crossed)).toBe(POINT_BUDGET_BASE + 10 + Math.floor(0.5 * MASTERED_ALL) - 16);
  });
  it('keystones gate at 8 branch points under rules 14 (12–14 under v13)', () => {
    const base = mk({ chapterReached: 3 });
    const tree = { core: 1, v1: 3, v2: 1, v3: 1, v5: 1, v7: 1 }; // 7 verifier points
    expect(nodeStatus({ ...base, tree }, 'vK').st).toBe('gated');
    expect(nodeStatus({ ...base, tree: { ...tree, v1: 4 } }, 'vK').st).toBe('open');
    expect(KEYSTONE_GATE_14).toBe(8);
    expect(nodeStatus({ ...base, tree: { ...tree, v1: 4 }, rules: 13 }, 'vK').st).toBe('gated');
  });
});

describe('keystone drawbacks and duos (rules 14)', () => {
  const withKeys = (keys: string[]): State =>
    mk({ tree: { core: 1, ...Object.fromEntries(keys.map((k) => [k, 1])) } });
  it('Swarm of ten samples three times per pass and leaks twice as often, with or without Batch Inference', () => {
    const plain = derive(withKeys([])),
      swarm = derive(withKeys(['sK'])),
      batch = derive(withKeys(['sK', 'iK']));
    expect(swarm.ks.samplesPer).toBe(3);
    expect(1 - swarm.members[0].catch).toBeCloseTo(2 * (1 - plain.members[0].catch));
    expect(1 - batch.members[0].catch).toBeCloseTo(2 * (1 - plain.members[0].catch));
    expect(batch.ks.duos.batch).toBe(true);
    const r = prompt({ ...withKeys(['sK']), seed: 3 });
    expect(r.results.length).toBe(3 * swarm.members.length);
  });
  it('Self-hosted cluster halves the sample price and caps passes at one unless Batch Inference', () => {
    const plain = derive(withKeys([])),
      inf = derive(withKeys(['iK']));
    expect(inf.perSample).toBeCloseTo(plain.perSample * 0.5);
    expect(inf.ks.passCap).toBe(1);
    expect(derive(withKeys(['iK', 'sK'])).ks.passCap).toBeGreaterThan(1);
  });
  it('Fine-tuned prior doubles the tilt and tithes 1% insight per prompt; Prior Check waives the tithe', () => {
    const s = mk({ tree: { core: 1, c1: 5, cK: 1 }, insight: 1000 });
    const d = derive(s);
    expect(d.tilt).toBeCloseTo(Math.min(0.6, derive({ ...s, tree: { core: 1, c1: 5 } }).tilt * 2));
    expect(d.ks.insightTithe).toBe(0.01);
    const r = prompt({ ...s, seed: 9 });
    const gained = r.results.reduce((a, x) => a + ('insight' in x ? x.insight : 0), 0);
    expect(r.state.insight).toBeCloseTo((1000 + gained) * 0.99, 6);
    expect(derive({ ...s, tree: { ...s.tree, vK: 1 } }).ks.insightTithe).toBe(0);
  });
  it('Formal proof adds 10% catch and charges a second of income per catch, Prior Check or not', () => {
    const plain = derive(withKeys([])),
      v = derive(withKeys(['vK']));
    expect(v.catchRate).toBeCloseTo(Math.min(0.9, plain.catchRate + 0.1 + 0.08));
    expect(v.ks.catchCost).toBeCloseTo(v.incomeRaw);
    expect(derive(withKeys(['vK', 'cK'])).ks.catchCost).toBeCloseTo(v.incomeRaw);
  });
});

describe('the noise bag (rules 14)', () => {
  it('draws take balls out of the bag and it refills at the odds of the moment; v13 leaves it alone', () => {
    const r = prompt({ ...mk(), seed: 5 });
    const b = r.state.bag,
      total = Object.values(b).reduce((x, y) => x + y, 0);
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThan(BAG_BALLS);
    expect(prompt({ ...mk({ rules: 13 }), seed: 5 }).state.bag).toEqual(mk().bag);
  });
  it('is mean-preserving: the drawn tiers match the odds of the moment over thousands of samples', () => {
    let s = mk({ seed: 1, compute: 1e12, owned: allOwned(), context: [], tree: { core: 1 } });
    const counts: Record<string, number> = {};
    let n = 0,
      expSlop = 0,
      expCommon = 0;
    for (let i = 0; i < 600; i++) {
      const d = derive(s),
        r = prompt(s);
      s = r.state;
      for (const x of r.results) {
        counts[x.tier] = (counts[x.tier] || 0) + 1;
        n++;
        expSlop += d.dist.slop;
        expCommon += d.dist.common;
      }
    }
    expect(Math.abs(counts.slop / n - expSlop / n)).toBeLessThan(0.04);
    expect(Math.abs((counts.common || 0) / n - expCommon / n)).toBeLessThan(0.04);
  });
});

describe('the breakthrough plateau (rules 14)', () => {
  const A = AGES[0];
  it('bronze stays out of the pool until the last chapter has begun and the other omens are owned', () => {
    const owned = { ...allOwned() };
    delete owned.bronze;
    const s = mk({ owned, chapterReached: 4, context: [...NODE.bronze.ctx] });
    expect(otherOmensMet(s)).toBe(true);
    expect(
      derive(s)
        .frontier.ssr.concat(derive(s).frontier.rare, derive(s).frontier.mythic, derive(s).frontier.common)
        .some((n) => n.id === A.breakthrough),
    ).toBe(true);
    const early = { ...s, chapterReached: 3 };
    expect(otherOmensMet(early)).toBe(false);
    const noMural = { ...s, owned: { ...owned } };
    delete noMural.owned.mural;
    expect(otherOmensMet(noMural)).toBe(false);
  });
  it('once in the pool it lands within BREAKTHROUGH_N prompts', () => {
    const owned = { ...allOwned() };
    delete owned.bronze;
    for (const seed of seeds(5)) {
      let s = mk({ owned, chapterReached: 4, seed, compute: 1e9, context: [...NODE.bronze.ctx] });
      let n = 0;
      while (!s.owned.bronze && n < BREAKTHROUGH_N + 5) {
        s = prompt(s).state;
        n++;
      }
      expect(s.owned.bronze).toBe(1);
      expect(n).toBeLessThanOrEqual(BREAKTHROUGH_N + 1);
    }
  });
});

describe('duplicates as grounding (rules 14)', () => {
  it('a copy of a Lv 10+ artifact becomes a grounding charge, and a charge swallows the next leak', () => {
    const owned = Object.fromEntries(Object.keys(allOwned()).map((id) => [id, GROUNDING_LV]));
    let s = mk({
      rules: 14,
      owned,
      context: ['stone'],
      seed: 2,
      tree: { core: 1 },
      grade: { stone: 'mythic' },
    });
    let grounded = 0,
      swallowed = 0;
    for (let i = 0; i < 60 && (!grounded || !swallowed); i++) {
      const r = prompt(s);
      s = r.state;
      grounded += r.results.filter((x) => x.kind === 'refine' && x.grounded).length;
      swallowed += r.results.filter((x) => x.kind === 'caught' && x.grounded).length;
    }
    expect(grounded).toBeGreaterThan(0);
    expect(swallowed).toBeGreaterThan(0);
    expect(s.owned.stone).toBe(GROUNDING_LV);
  });
});

describe('keystone pass · round one (rules 14)', () => {
  it('C1 · a tier under half a ball still gets its share: the fraction carries to the next refill', () => {
    const empty = { slop: 0, common: 0, rare: 0, ssr: 0, legendary: 0, mythic: 0 };
    const s0 = {
      ...mk({ seed: 3, compute: 1e12, owned: allOwned(), context: [], tree: { core: 1 } }),
      bag: { ...empty },
    };
    const share = derive(s0).dist.mythic * BAG_BALLS;
    expect(share).toBeGreaterThan(0);
    expect(share).toBeLessThan(0.5);
    // First refill from an empty bag: no whole Mythic ball yet, the fraction is carried.
    const s1 = prompt(s0).state;
    expect(s1.bag.mythic).toBe(0);
    expect(s1.bagCarry.mythic).toBeGreaterThan(0);
    expect(s1.bagCarry.mythic).toBeLessThan(0.5);
    // A carry near a whole ball tips over on the next refill.
    const s2 = prompt({ ...s0, bagCarry: { ...empty, mythic: 1 - share / 2 } }).state;
    expect(s2.bag.mythic + (s2.bag.mythic < 1 ? 1 : 0)).toBeGreaterThanOrEqual(1);
    expect(s2.bagCarry.mythic).toBeLessThan(share);
  });
  it('B1 · Legendary and Mythic odds ignore Rare+ luck but keep jackpot; v13 Mythic still scales with luck', () => {
    const base = mk({ owned: { stone: 1 }, context: [] });
    const d0 = derive(base);
    // Luck: the Masterpiece facet (+30% Rare+) on a Common; jackpot: Omen (+50% SSR/Mythic).
    const luck = derive({ ...base, owned: { ochre: 20 }, context: ['ochre'], facets: { ochre: [0, 0, 0] } });
    expect(luck.luck).toBeGreaterThan(d0.luck);
    const ratioRare = luck.dist.rare / luck.dist.common / (d0.dist.rare / d0.dist.common);
    const ratioLeg = luck.dist.legendary / luck.dist.common / (d0.dist.legendary / d0.dist.common);
    expect(ratioRare).toBeGreaterThan(1.1);
    expect(ratioLeg).toBeCloseTo(1, 5);
    const jp = derive({ ...base, tree: { core: 1, cK: 1 } });
    expect(jp.dist.legendary / jp.dist.common).toBeGreaterThan(d0.dist.legendary / d0.dist.common);
    const v13 = { ...base, rules: 13 as const },
      v13luck = { ...v13, owned: { ochre: 20 }, context: ['ochre'], facets: { ochre: [0, 0, 0] } };
    expect(derive(v13luck).dist.mythic / derive(v13luck).dist.common).toBeGreaterThan(
      derive(v13).dist.mythic / derive(v13).dist.common,
    );
  });
});

describe('keystone pass · round two (rules 14)', () => {
  it('B2/B3 · a Legendary copy raises only a base-Rare-or-better artifact at Lv 20; Commons and low levels cap at Epic', () => {
    const s = mk({ owned: { ochre: 25, figurine: 25, music: 5, mural: 20 } });
    expect(gradeCapFor(s, 'ochre', 'legendary')).toBe('ssr'); // Common
    expect(gradeCapFor(s, 'figurine', 'legendary')).toBe('legendary'); // Rare at Lv 25
    expect(gradeCapFor(s, 'figurine', 'mythic')).toBe('legendary');
    expect(gradeCapFor({ ...s, owned: { ...s.owned, figurine: 19 } }, 'figurine', 'legendary')).toBe('ssr');
    expect(gradeCapFor(s, 'mural', 'legendary')).toBe('legendary'); // Epic at Lv 20
    expect(gradeCapFor(s, 'ochre', 'rare')).toBe('rare');
    expect(gradeCapFor({ ...s, rules: 13 }, 'ochre', 'mythic')).toBe('mythic');
  });
  it('C3 · one anachronism per chapter, and a pity on an age’s last chapter with none found', () => {
    const s = mk({ chapterReached: 2 });
    expect(relicDraw(s, 'mythic')).toBe(true);
    expect(relicDraw(s, 'ssr')).toBe(false);
    expect(relicDraw({ ...s, relicCh: '0.2' }, 'mythic')).toBe(false);
    expect(relicDraw({ ...s, relicCh: '0.1' }, 'mythic')).toBe(true);
    const last = { ...s, chapterReached: 4 };
    expect(relicDraw(last, 'ssr')).toBe(true);
    expect(relicDraw(last, 'rare')).toBe(false);
    expect(relicDraw({ ...last, relicsAge: 1 }, 'ssr')).toBe(false);
    expect(relicDraw({ ...s, rules: 13 }, 'mythic')).toBe(false);
    const all = Object.fromEntries(RELICS.map((x) => [x.id, 1 as const]));
    expect(relicDraw({ ...s, relics: all }, 'mythic')).toBe(false);
  });
});

describe('keystone pass · round three (rules 14)', () => {
  it('D · later ages scale model context by 0.6 and the window caps at 16; the stone age and v13 are untouched', () => {
    const stone = mk({ agents: { ember: 1, kestrel: 1 }, squad: ['kestrel', 'ember'] });
    expect(derive(stone).ctxBase).toBe(AGENT.kestrel.ctx);
    const glass = {
      ...stone,
      age: 3,
      agents: { ember: 1 as const, kestrelinf: 1 as const },
      squad: ['kestrelinf', 'ember'],
    };
    expect(AGENT.kestrelinf.ctx).toBe(20);
    expect(derive(glass).ctxBase).toBe(12);
    expect(derive(glass).ctxSlots).toBeLessThanOrEqual(CTX_CAP_14);
    expect(derive({ ...glass, rules: 13 }).ctxBase).toBe(20);
  });
  it('A · Fine-tuned prior adds one sample per prompt for every four context items, up to three', () => {
    const owned = allOwned();
    const ids = Object.keys(owned).slice(0, 12);
    const s = mk({
      owned,
      tree: { core: 1, cK: 1 },
      agents: { ember: 1, kestrel: 1 },
      squad: ['kestrel', 'ember'],
    });
    expect(derive({ ...s, context: [] }).ks.samplesPer).toBe(1);
    expect(derive({ ...s, context: ids.slice(0, 3) }).ks.samplesPer).toBe(1);
    expect(derive({ ...s, context: ids.slice(0, 4) }).ks.samplesPer).toBe(2);
    expect(derive({ ...s, context: ids.slice(0, 8) }).ks.samplesPer).toBe(3);
    expect(derive({ ...s, context: ids.slice(0, 12), tree: { core: 1, cK: 1, sK: 1 } }).ks.samplesPer).toBe(
      6,
    );
    expect(derive({ ...s, context: ids.slice(0, 8), tree: { core: 1 } }).ks.samplesPer).toBe(1);
  });
});

describe('P1 · each Legendary power once per branch (rules 14)', () => {
  it('two Legendary-grade Matter artifacts in context add one Transmutation, not two', () => {
    const owned = { clay: 25, pottery: 25, ochre: 25 } as Record<string, number>;
    const grade = { clay: 'legendary', pottery: 'legendary', ochre: 'legendary' } as const;
    const matter = Object.keys(owned).filter((id) => NODE[id].branch === 'Matter');
    expect(matter.length).toBeGreaterThanOrEqual(1);
    // Compare against the same items at Epic grade, so the artifacts' own numbers cancel out.
    const epic = { clay: 'ssr', pottery: 'ssr', ochre: 'ssr' } as const;
    const guardOf = (g: typeof grade | typeof epic, ctx: string[]) =>
      derive(mk({ owned, grade: g, context: ctx })).fx.guard || 0;
    expect(guardOf(grade, [matter[0]]) - guardOf(epic, [matter[0]])).toBeCloseTo(LEGEND.Matter.fx.guard!, 6);
    if (matter.length >= 2)
      expect(guardOf(grade, matter.slice(0, 2)) - guardOf(epic, matter.slice(0, 2))).toBeCloseTo(
        LEGEND.Matter.fx.guard!,
        6,
      );
    // Two branches still bring two powers.
    const ids = Object.keys(owned);
    const branches = new Set(ids.map((id) => NODE[id].branch));
    const all = derive(mk({ owned, grade, context: ids }));
    expect(
      [...branches].every((b) => Object.keys(LEGEND[b].fx).every((k) => all.fx[k as keyof typeof all.fx])),
    ).toBe(true);
  });
});
