import { describe, expect, it } from 'vitest';
import {
  REWIRE_REFUND,
  TREE,
  V13_TREE_SIZE,
  branchPoints,
  buyNode,
  createState,
  nodeCost,
  nodeStatus,
  rewire,
  treePoints,
} from '..';
import { mk } from './helpers';
import { derive, reviewCost, reviewDuration } from '..';

describe('harness tree: adjacency and gates', () => {
  it('only nodes next to something owned are open; the four roots are open at the start', () => {
    const s = createState();
    expect(
      TREE.filter((n) => nodeStatus(s, n.id).st === 'open')
        .map((n) => n.id)
        .sort(),
    ).toEqual(['c1', 'i1', 's1', 'v1']);
    expect(nodeStatus(s, 'c2').st).toBe('locked');
    expect(nodeStatus(s, 'core').st).toBe('max');
  });
  it('learning a node opens its neighbours, including bridges from either side', () => {
    let s = mk({ compute: 1e6 });
    s = buyNode(s, 'c1').state;
    expect(nodeStatus(s, 'c2').st).toBe('open');
    s = buyNode(s, 'c2').state;
    expect(nodeStatus(s, 'bCI').st).toBe('open');
    expect(nodeStatus(s, 'bVC').st).toBe('open');
    expect(nodeStatus(s, 'i2').st).toBe('locked');
    s = buyNode(s, 'bCI').state;
    expect(nodeStatus(s, 'i2').st).toBe('open');
  });
  it('keystones are gated by branch points and chapter', () => {
    let s = mk({ compute: 1e6, chapterReached: 0 });
    for (const id of ['s1', 's2', 's3']) s = buyNode(s, id).state;
    expect(nodeStatus(s, 's5')).toMatchObject({ st: 'gated', ptsOk: false, chOk: true });
    for (let i = 0; i < 4; i++) s = buyNode(s, 's1').state;
    expect(branchPoints(s, 'swarm')).toBe(7);
    expect(nodeStatus(s, 's5').st).toBe('open');
    expect(nodeStatus(s, 's6')).toMatchObject({ st: 'locked' });
    s = buyNode(s, 's4').state;
    expect(nodeStatus(s, 's6')).toMatchObject({ st: 'gated', chOk: false });
    expect(nodeStatus({ ...s, chapterReached: 2 }, 's6').st).toBe('open');
    expect(buyNode(s, 's6').error).toBe('gated');
  });
  it('a node at max rank cannot be learned again', () => {
    let s = mk({ compute: 1e6 });
    for (let i = 0; i < 5; i++) s = buyNode(s, 'c1').state;
    expect(nodeStatus(s, 'c1').st).toBe('max');
    expect(buyNode(s, 'c1').error).toBe('max');
  });
});

describe('harness tree: cost scaling', () => {
  it('cost is base × 1.5 per rank × (1 + 2.5% per point learned)', () => {
    const s = createState();
    expect(nodeCost(s, 'c1')).toBe(25);
    expect(nodeCost(s, 'v1')).toBe(25);
    expect(nodeCost(s, 'cK')).toBe(6000);
    const one = buyNode({ ...s, compute: 1e6 }, 'c1').state;
    expect(treePoints(one)).toBe(1);
    expect(nodeCost(one, 'c1')).toBe(Math.round(25 * 1.5 * 1.025));
    expect(nodeCost(one, 'i1')).toBe(Math.round(30 * 1.025));
    const two = buyNode(one, 'c1').state;
    expect(nodeCost(two, 'c1')).toBe(Math.round(25 * 2.25 * 1.05));
  });
  it('the whole tree costs about 70K tokens in base prices (sum of base × 1.5^rank)', () => {
    const total = TREE.slice(0, V13_TREE_SIZE).reduce(
      (a, n) =>
        a + Array.from({ length: n.max }, (_, r) => n.base * Math.pow(1.5, r)).reduce((x, y) => x + y, 0),
      0,
    );
    expect(total).toBeGreaterThan(60000);
    expect(total).toBeLessThan(80000);
  });
  it('buying deducts the cost, counts branch points, and refuses when short or in review', () => {
    const s = mk({ compute: 25 });
    const r = buyNode(s, 'c1');
    expect(r).toMatchObject({ cost: 25, rank: 1 });
    expect(r.state.compute).toBe(0);
    expect(r.state.harness.context).toBe(1);
    expect(buyNode(r.state, 'c2').error).toBe('cost');
    expect(buyNode({ ...s, review: { t0: 0, dur: 5, n: 1, cost: 1 } }, 'c1').error).toBe('cost');
  });
  it('INT8 switches precision on, and the Retry loop picks the best seen tier as target', () => {
    let s = mk({ compute: 1e6, seen: { slop: true, common: true, rare: true } });
    s = buyNode(buyNode(s, 'i1').state, 'i2').state;
    expect(s.quant).toBe('INT8');
    for (const id of ['s1', 's2', 's3']) s = buyNode(s, id).state;
    expect(s.target).toBe('rare');
  });
  it('bridges count toward no branch', () => {
    let s = mk({ compute: 1e6 });
    for (const id of ['c1', 'c2', 'bCI']) s = buyNode(s, id).state;
    expect(s.harness).toEqual({ context: 2, inference: 0, swarm: 0, verifier: 0 });
    expect(treePoints(s)).toBe(3);
  });
});

describe('harness tree v14: paths and rewire', () => {
  const beyond = (br: 'context' | 'swarm', key: string, first: string) => {
    const tree =
      br === 'context'
        ? { core: 1, c1: 5, c2: 1, c3a: 1, c3b: 5, c4a: 1, c4b: 3, c5: 5, [key]: 1 }
        : { core: 1, s1: 5, s2: 1, s3: 1, s4: 5, s5: 1, s6: 2, s7: 2, [key]: 1 };
    // Age 1 lifts the point budget (+10) so the path cluster fits beside the 22 points already learned.
    const s = mk({ compute: 1e9, chapterReached: 4, age: 1, tree });
    expect(nodeStatus(s, first).st).toBe('open');
    return s;
  };
  it('path nodes open only beyond the keystone and the path notables of a branch exclude each other', () => {
    let s = beyond('context', 'cK', 'cS1');
    expect(nodeStatus(s, 'cSN').st).toBe('locked');
    for (const id of ['cS1', 'cS2', 'cSN', 'cM1', 'cM2']) s = buyNode(s, id).state;
    expect(s.tree.cSN).toBe(1);
    expect(nodeStatus(s, 'cMN').st).toBe('excluded');
    expect(buyNode(s, 'cMN').error).toBe('excluded');
  });
  it('path notables wait for chapter 0.5', () => {
    let s = beyond('context', 'cK', 'cS1');
    for (const id of ['cS1', 'cS2']) s = buyNode(s, id).state;
    expect(nodeStatus({ ...s, chapterReached: 3 }, 'cSN')).toMatchObject({ st: 'gated', chOk: false });
  });
  it('Specialists trades a squad slot for skill; slots never drop below one', () => {
    let s = beyond('swarm', 'sK', 'sS1');
    for (const id of ['sS1', 'sS2', 'sSN']) s = buyNode(s, id).state;
    const d = derive(s);
    expect(d.fx.agentSkill).toBeCloseTo(0.55);
    expect(d.slots).toBe(1 + 1 + 2 + 3 - 1);
    expect(derive(mk({ tree: { core: 1, sSN: 1 } })).slots).toBe(1);
  });
  it('new effects reach derive: attune speed, quant guard, squad discount, review discount and speed', () => {
    const d = derive(
      mk({
        tree: { core: 1, cMN: 1, iZN: 1, sHN: 1, vRN: 1, i1: 1, i2: 1, s1: 1, s2: 1 },
        quant: 'INT8',
        agents: { ember: 1, loom8: 1 },
        squad: ['ember', 'loom8'],
      }),
    );
    expect(d.attuneMult).toBe(2);
    expect(d.members[0].dist.slop).toBeCloseTo(0.7 * (1 - 0.05) + 0.06 * 0.5, 6);
    expect(d.members[1].cost).toBeCloseTo(d.perSample * 0.4 * 0.85, 6);
    expect(d.reviewDiscount).toBe(0.5);
    expect(d.reviewSpeed).toBe(1.5);
    const q = { id: 'q1', name: 'x', fam: 'nature' as const, w: 4, e: 4, at: [0, 0] as const, born: 0 };
    const s = mk({ tree: { core: 1, vRN: 1 }, quirks: [q, q] });
    expect(reviewCost(s)).toBe(Math.round(1.5 * 48 * 0.5)); // rules 14: 1.5× the one-by-one sum (M5)
    expect(reviewDuration(s)).toBe(Math.round(((4 + 2.4) / 1.5) * 10) / 10);
  });
  it('rewire forgets the tree, refunds 80% of what was spent, and resets precision, auto and target', () => {
    let s = mk({ compute: 10000, seen: { slop: true, common: true, rare: true } });
    for (const id of ['i1', 'i2', 's1', 's2', 's3']) s = buyNode(s, id).state;
    const spent = 10000 - s.compute;
    expect(s.treeSpent).toBe(spent);
    expect(s.quant).toBe('INT8');
    const r = rewire(s);
    expect(r.refund).toBe(Math.round(spent * REWIRE_REFUND));
    expect(r.state.compute).toBe(s.compute + r.refund);
    expect(r.state.tree).toEqual({ core: 1 });
    expect(r.state.harness).toEqual({ context: 0, inference: 0, swarm: 0, verifier: 0 });
    expect(r.state.quant).toBe('FP16');
    expect(treePoints(r.state)).toBe(0);
    expect(rewire(r.state).error).toBe('none');
  });
});
