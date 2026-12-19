import { describe, expect, it } from 'vitest';
import { CATCH_BASE_14, AUTO_INTERVAL_FLOOR, DEBT_NAMES, DEBT_STAGES, TIERS, createState, derive } from '..';
import { mk } from './helpers';

describe('derive: odds', () => {
  it('every member distribution and the average sum to 1', () => {
    for (const st of [
      createState('fresh'),
      createState('sandbox'),
      mk({ debt: 80, quant: 'INT4', tree: { core: 1, i2: 1, i5: 1, c3b: 5 } }),
    ]) {
      const d = derive(st);
      expect(TIERS.reduce((a, t) => a + d.dist[t], 0)).toBeCloseTo(1, 12);
      for (const m of d.members) expect(TIERS.reduce((a, t) => a + m.dist[t], 0)).toBeCloseTo(1, 12);
    }
  });
  it('slop is clamped between 5% and 95% and tilt caps at 60% (70% with model skill)', () => {
    const lo = derive(mk({ tree: { core: 1, c1: 5, c2: 1, c5: 5 }, context: [], owned: {} }));
    expect(lo.tilt).toBeLessThanOrEqual(0.6);
    const hi = derive(mk({ debt: 1e6, quant: 'INT4', tree: { core: 1, i2: 1, i5: 1 } }));
    expect(hi.dist.slop).toBeLessThanOrEqual(0.95);
    expect(hi.dist.slop).toBeGreaterThanOrEqual(0.05);
  });
});

describe('derive: verifier', () => {
  it('starts at 50% under v13 (CATCH_BASE_14 under rules 14) and caps at 90%; a model with its own catch skill caps at 97%', () => {
    expect(derive(mk()).catchRate).toBeCloseTo(CATCH_BASE_14);
    expect(derive({ ...createState(), rules: 13 }).catchRate).toBe(0.5);
    const st = mk({
      tree: { core: 1, v1: 5, v2: 1, v3: 1, v5: 1, v7: 1, vK: 1, bSV: 3, bVC: 3 },
      agents: { ember: 1, lumenpro: 1 },
      squad: ['lumenpro'],
    });
    const d = derive(st);
    expect(d.catchRate).toBe(0.9);
    expect(d.members[0].catch).toBe(0.97);
  });
  it('never drops below 5% under debt', () => {
    expect(derive(mk({ debt: 1000 })).catchRate).toBeGreaterThanOrEqual(0.05);
  });
});

describe('derive: tech debt stages and effects', () => {
  it('stages at 10/25/50/75 named Clean → Crisis', () => {
    expect(DEBT_STAGES).toEqual([10, 25, 50, 75]);
    expect(DEBT_NAMES).toEqual(['Clean', 'Messy', 'Fragile', 'Brittle', 'Crisis']);
    for (const [debt, stage] of [
      [0, 0],
      [9.9, 0],
      [10, 1],
      [25, 2],
      [50, 3],
      [75, 4],
      [500, 4],
    ] as const)
      expect(derive(mk({ debt })).debtStage).toBe(stage);
  });
  it('per point: slop +0.4%, cost +2%, verifier −0.4%, insight −0.8% (each capped)', () => {
    const d20 = derive(mk({ debt: 20, rules: 13 }));
    expect(d20.debtSlop).toBeCloseTo(0.08);
    expect(d20.costMult).toBeCloseTo(1.4);
    expect(d20.catchRate).toBeCloseTo(0.42);
    expect(d20.confusion).toBeCloseTo(0.16);
    expect(d20.insightMult).toBeCloseTo(0.84);
    const big = derive(mk({ debt: 500 }));
    expect(big.debtSlop).toBeCloseTo(0.35);
    expect(big.costMult).toBeCloseTo(4);
    expect(big.confusion).toBeCloseTo(0.6);
  });
  it('a debt shield scales every debt effect down', () => {
    const d = derive(mk({ debt: 20, tree: { core: 1, v7: 1, vK: 1 } }));
    expect(d.debtSlop).toBeCloseTo(0.08 * 0.68);
    expect(d.confusion).toBeCloseTo(0.16 * 0.68);
  });
  it('bug families form bug sets at 2 and 3 of a kind with their own debuffs', () => {
    const q = (i: number, fam: 'physics' | 'luck') => ({
      id: 'q' + i,
      name: 'x',
      fam,
      w: 2,
      e: 2,
      at: [0, 0] as const,
      born: 0,
    });
    const d = derive(
      mk({ rules: 13, quirks: [q(1, 'physics'), q(2, 'physics'), q(3, 'luck'), q(4, 'luck'), q(5, 'luck')] }),
    );
    expect(d.bugSets.find((b) => b.id === 'physics')?.stage).toBe(2);
    expect(d.bugSets.find((b) => b.id === 'luck')?.stage).toBe(3);
    expect(d.fx.bugCost).toBeCloseTo(0.15);
    expect(d.fx.bugCatch).toBeCloseTo(0.2);
    expect(d.costMult).toBeCloseTo(1.15);
    expect(d.catchRate).toBeCloseTo(0.3);
  });
});

describe('derive: squad, context window and costs', () => {
  it('the context window is the best deployed model window plus slot bonuses', () => {
    expect(derive(createState()).ctxSlots).toBe(4);
    const d = derive(
      mk({
        agents: { ember: 1, kestrel: 1 },
        squad: ['ember', 'kestrel'],
        tree: { core: 1, s1: 1, s2: 1, c3a: 1 },
      }),
    );
    expect(d.ctxBase).toBe(8);
    expect(d.ctxSource.id).toBe('kestrel');
    expect(d.ctxSlots).toBe(9);
  });
  it('empty squad slots are filled by the untuned base model (3-slot window, no skill)', () => {
    const d = derive(mk({ tree: { core: 1, s1: 1, s2: 1 } }));
    expect(d.slots).toBe(2);
    expect(d.members.map((m) => m.id)).toEqual(['ember', 'apprentice1']);
  });
  it('a pass costs 10 tokens per model at FP16, scaled by quantization, discounts and model cost multipliers', () => {
    expect(derive(createState()).passCost).toBe(10);
    const d = derive(
      mk({
        agents: { ember: 1, loom8: 1, lumenmax: 1 },
        squad: ['loom8', 'lumenmax'],
        tree: { core: 1, s1: 1, s2: 1, i1: 5, i2: 1 },
        quant: 'INT8',
      }),
    );
    expect(d.perSample).toBeCloseTo(10 * 0.5 * 0.85);
    expect(d.passCost).toBeCloseTo(d.perSample * 0.4 + d.perSample * 4);
  });
  it('quantization only applies once unlocked, and INT4 adds 15% slop except for immune models', () => {
    expect(derive(mk({ quant: 'INT4' })).quant).toBe('FP16');
    const d = derive(
      mk({
        quant: 'INT4',
        tree: { core: 1, i1: 1, i2: 1, i3: 1, i5: 1, s1: 1, s2: 1 },
        agents: { ember: 1, galethink: 1 },
        squad: ['ember', 'galethink'],
      }),
    );
    expect(d.quant).toBe('INT4');
    expect(d.members[0].dist.slop).toBeGreaterThan(d.members[1].dist.slop);
  });
  it('token income is 0.5/s base under v13 (0.8 under rules 14), plus flat and percentage bonuses, minus bug-set penalties', () => {
    expect(derive({ ...createState(), rules: 13 }).income).toBe(0.5);
    expect(derive(createState()).income).toBe(0.8);
    const d = derive(mk({ owned: { charcoal: 1, fiber: 1 }, context: ['charcoal', 'fiber'], rules: 13 }));
    expect(d.income).toBeCloseTo(1.5 * 1.1);
  });
  it('stoking gives 3 tokens, +1 per Fire discovery, doubled by the Hearthfire set', () => {
    expect(derive(createState()).stokeValue).toBe(3);
    expect(derive(mk({ owned: { charcoal: 1, ember: 1 }, context: [] })).stokeValue).toBe(5);
    expect(derive(mk({ owned: { charcoal: 1, ember: 1 }, context: ['charcoal', 'ember'] })).stokeValue).toBe(
      10,
    );
  });
});

describe('derive: HUD unlock order', () => {
  it('each HUD piece appears with its discovery', () => {
    const base = createState();
    expect(derive(base).hud).toEqual({
      squad: false,
      codex: false,
      log: false,
      context: false,
      harness: false,
      numbers: false,
      sampler: false,
      debt: false,
      maint: false,
      stop: false,
      auto: false,
      quant: false,
    });
    expect(derive({ ...base, prompts: 1 }).hud.squad).toBe(true);
    expect(derive({ ...base, owned: { charcoal: 1 } }).hud.codex).toBe(true);
    expect(derive({ ...base, owned: { ochre: 1 } }).hud.log).toBe(true);
    expect(derive({ ...base, owned: { fiber: 1 } }).hud.context).toBe(true);
    expect(derive({ ...base, owned: { flint: 1 } }).hud.harness).toBe(true);
    expect(derive({ ...base, owned: { tally: 1 } }).hud.numbers).toBe(true);
    expect(derive({ ...base, seen: { slop: true } }).hud.sampler).toBe(true);
    const leaked = derive({ ...base, leaked: 1 }).hud;
    expect(leaked.debt).toBe(true);
    expect(leaked.maint).toBe(true);
    expect(derive({ ...base, tree: { core: 1, s3: 1 } }).hud.stop).toBe(true);
    expect(derive({ ...base, tree: { core: 1, s5: 1 } }).hud.auto).toBe(true);
    expect(derive({ ...base, tree: { core: 1, i2: 1 } }).hud.quant).toBe(true);
  });
});

describe('derive: sets, milestones and the feedback loop', () => {
  it('set bonuses count pieces in context; Wonders counts owned pieces; mastery adds +5% insight', () => {
    const owned = { stone: 1, flint: 1 };
    expect(derive(mk({ owned, context: [] })).sets.find((s) => s.id === 'pair')).toMatchObject({
      count: 0,
      owned: 2,
      stage: 0,
      mastered: true,
    });
    const d = derive(mk({ owned, context: ['stone', 'flint'] }));
    expect(d.sets.find((s) => s.id === 'pair')).toMatchObject({ count: 2, stage: 1, mastered: true });
    expect(d.fx.tilt).toBeCloseTo(0.05);
    expect(d.fx.insightPct).toBeCloseTo(0.05 + 0.05 + 0.1);
    const w = derive(mk({ owned: { mural: 1, zero: 1, feast: 1, village: 1 }, context: [] }));
    expect(w.sets.find((s) => s.id === 'wonders')).toMatchObject({ count: 4, stage: 1, rule: 'owned' });
  });
  it('codex milestones unlock at 10/25/40/60/80/100% of discoveries', () => {
    const six = Object.fromEntries(
      ['stone', 'flint', 'charcoal', 'fiber', 'ochre', 'gesture'].map((id) => [id, 1]),
    );
    const d = derive(mk({ owned: six, context: [] }));
    expect(d.milestones.map((m) => m.need)).toEqual([6, 15, 24, 35, 47, 58]);
    expect(d.milestones[0].got).toBe(true);
    expect(d.ctxSlots).toBe(5);
  });
  it('the feedback loop pays out at 50 samples, 40 with LLM-as-judge, never below 10', () => {
    expect(derive(createState()).pityMax).toBe(50);
    expect(derive(mk({ tree: { core: 1, v5: 1 } })).pityMax).toBe(40);
    expect(
      derive(mk({ tree: { core: 1, v5: 1 }, owned: { story: 1, shelter: 1 }, context: ['story', 'shelter'] }))
        .pityMax,
    ).toBe(30);
  });
});

describe('derive: auto interval floor (v14)', () => {
  it('stacked speed bonuses never push auto-prompt below the floor under v14 rules; v13 states keep the raw formula', () => {
    const fast = mk({
      tree: { core: 1, i6: 2, iCN: 1, s1: 5 },
      owned: { music: 1, smoke: 1, songs: 1 },
      context: ['music', 'smoke', 'songs'],
    });
    expect(derive(fast).autoInterval).toBe(AUTO_INTERVAL_FLOOR);
    expect(derive({ ...fast, rules: 13 }).autoInterval).toBeLessThan(AUTO_INTERVAL_FLOOR);
    expect(derive(mk()).autoInterval).toBe(3);
  });
});
