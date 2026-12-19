// Parity: the TypeScript port must produce the same states as the v13 reference engine, step for step,
// when both run the same scripted session on the same seed. This is what "numbers identical to v13" means.
import { describe, expect, it } from 'vitest';
import * as REF from '../../../tests/fixtures/viberoll-v13-engine.js';
import * as TS from '..';
import type { State } from '..';

type Engine = typeof TS;
/** v14 added fields the reference engine does not have; they are zero/neutral in a v13-shaped session. */
const v13State = (st: State) => {
  const {
    treeSpent: _t,
    facets: _f,
    affixes: _a,
    rules: _r,
    agentBoost: _b,
    tune: _tu,
    bag: _bag,
    bagCarry: _bc,
    breakMiss: _bm,
    grounding: _gr,
    relics: _rl,
    relicCh: _rc,
    relicsAge: _ra,
    coinAt: _co,
    heat: _he,
    nextForced: _n,
    age: _g,
    legacy: _l,
    ...rest
  } = st;
  return rest;
};
/* eslint-disable @typescript-eslint/no-explicit-any */
const ref = REF as any as Engine;
/** Untyped view for comparing raw content objects. */
const raw = REF as any;

/** Deterministic scheduler, independent of the engines' RNG, so both get identical action scripts. */
function script(
  E: Engine,
  preset: 'fresh' | 'sandbox',
  seed: number,
  steps: number,
): { states: State[]; log: string[] } {
  let s: State = { ...E.createState(preset, seed), rules: 13 };
  const states: State[] = [],
    log: string[] = [];
  const order = [
    'v1',
    'c1',
    'i1',
    's1',
    'v2',
    'c2',
    'i2',
    's2',
    's3',
    'bSV',
    'v3',
    'c3a',
    'i3',
    's4',
    'v4',
    'c3b',
    'i4',
    's5',
    'v5',
    'bCI',
    'bIS',
    'bVC',
  ];
  for (let i = 1; i <= steps; i++) {
    s = E.tick(s, 0.25).state;
    if (i % 3 === 0) s = E.stoke(s);
    if (s.pendingChoice) {
      s = E.resolveChoice(s, i % 2 === 0).state;
      log.push(`${i}:choice`);
    }
    if (i % 7 === 0) {
      const d = E.derive(s);
      if (s.compute >= d.passCost) {
        const r = E.prompt(s, 'make fire');
        s = r.state;
        log.push(`${i}:prompt:${r.passes}:${r.results.map((x) => x.kind[0]).join('')}`);
      }
    }
    if (i % 11 === 0) {
      for (const id of order) {
        const r = E.buyNode(s, id);
        if (!r.error) {
          s = r.state;
          log.push(`${i}:buy:${id}`);
          break;
        }
      }
    }
    if (i % 13 === 0) {
      const owned = Object.keys(s.owned);
      if (owned.length) {
        s = E.toggleContext(s, owned[i % owned.length]).state;
      }
    }
    if (i % 17 === 0) {
      const ids = Object.keys(s.agents);
      s = E.assignSquad(s, ids[i % ids.length], i % 3).state;
    }
    if (i % 19 === 0) s = E.setMaint(s, ((i / 19) % 4) * 0.2);
    if (i % 23 === 0) {
      s = E.setTarget(s, 'rare');
      s = E.setBudget(s, 10);
    }
    if (i % 29 === 0 && s.quirks.length) {
      s = E.refactor(s, s.quirks[0].id).state;
    }
    if (i % 101 === 0 && s.quirks.length >= 3) {
      const r = E.startReview(s);
      if (!r.error) {
        s = r.state;
        log.push(`${i}:review`);
      }
    }
    if (i % 37 === 0 && s.quirks.length) s = E.setQuant(s, 'INT8');
    if (i % 41 === 0) s = E.setAuto(s, true);
    if (i % 50 === 0) states.push(structuredClone(s));
  }
  states.push(structuredClone(s));
  return { states, log };
}

describe('parity with the v13 reference engine', () => {
  it('createState matches for both presets', () => {
    expect(v13State(TS.createState('fresh', 7))).toEqual(ref.createState('fresh', 7));
    expect(v13State(TS.createState('sandbox', 7))).toEqual(ref.createState('sandbox', 7));
  });

  it.each([
    ['fresh', 20261020, 2400],
    ['fresh', 1, 2400],
    ['fresh', 99991, 1600],
    ['sandbox', 20261020, 2400],
    ['sandbox', 42, 2400],
  ] as const)('scripted session stays identical (%s, seed %i, %i steps)', (preset, seed, steps) => {
    const a = script(TS, preset, seed, steps),
      b = script(ref, preset, seed, steps);
    expect(a.log).toEqual(b.log);
    a.states.forEach((st, i) => expect(v13State(st)).toEqual(v13State(b.states[i])));
  });

  it('derive matches on the sampled states (numbers and flags)', () => {
    const { states } = script(TS, 'sandbox', 5, 1200);
    // Legendary (rules 14) is a zero-weight key under v13 rules: drop it everywhere before comparing.
    const noLegendary = <T>(v: T): T =>
      JSON.parse(JSON.stringify(v, (k, x) => (k === 'legendary' ? undefined : x)));
    const strip = ({ ks: _ks, ...d0 }: ReturnType<typeof TS.derive>) => {
      const d = noLegendary(d0) as typeof d0;
      return {
        ...d,
        sets: d.sets
          .filter((x) => (x.age ?? 0) === 0)
          .map((x) => {
            const { age: _a, ...rest } = x;
            return rest;
          }),
        metas: d.metas.filter((x) => TS.META[x.id].age === 0),
        attuneMult: undefined,
        reviewDiscount: undefined,
        reviewSpeed: undefined,
        frontier: Object.fromEntries(Object.entries(d.frontier).map(([k, v]) => [k, v.map((n) => n.id)])),
        hints: d.hints.map((h) => ({ id: h.node.id, have: h.have, need: h.need, missing: h.missing })),
        attuning: d.attuning.map((a) => ({ id: a.node.id, charge: a.charge })),
        members: d.members.map((m) => ({ ...m, agent: m.agent.id })),
        ctxSource: d.ctxSource.id,
      };
    };
    for (const st of states) expect(strip(TS.derive(st))).toEqual(strip(ref.derive(st)));
  });

  it('eraProgress and tree helpers match', () => {
    const { states } = script(TS, 'fresh', 3, 2000);
    for (const st of states) {
      const r = raw.eraProgress(st);
      expect(TS.eraProgress(st)).toEqual({
        ...r,
        omens: r.omens.map((o: Record<string, unknown>) => {
          const { test: _t, ...rest } = o;
          return rest;
        }),
      });
      expect(TS.treePoints(st)).toBe(ref.treePoints(st));
      for (const n of TS.TREE.slice(0, TS.V13_TREE_SIZE)) {
        expect(TS.nodeStatus(st, n.id)).toEqual(ref.nodeStatus(st, n.id));
        expect(TS.nodeCost(st, n.id)).toBe(ref.nodeCost(st, n.id));
      }
      expect(TS.reviewCost(st)).toBe(ref.reviewCost(st));
    }
  });

  const noLegendaryKey = <T extends object>(o: T): Partial<T> =>
    Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'legendary')) as Partial<T>;
  it('content tables carry the same numbers', () => {
    // Rules 14 adds Legendary and relabels SSR as Epic; the v13 numbers (odds, insight) must still match.
    expect(
      Object.fromEntries(
        Object.entries(TS.TIER)
          .filter(([k]) => k !== 'legendary')
          .map(([k, v]) => [k, { ...v, label: k === 'ssr' ? 'SSR' : v.label }]),
      ),
    ).toEqual(ref.TIER);
    expect(TS.QUANT).toEqual(ref.QUANT);
    expect(TS.CHAPTERS).toEqual(ref.CHAPTERS);
    expect(noLegendaryKey(TS.ATTUNE)).toEqual(ref.ATTUNE);
    expect(TS.MILESTONES).toEqual(ref.MILESTONES);
    expect(
      Object.fromEntries(
        TS.metasOfAge(0).map((k) => {
          const { age: _a, ...rest } = TS.META[k];
          return [k, rest];
        }),
      ),
    ).toEqual(ref.META);
    expect(TS.BUG_FAMILIES).toEqual(ref.BUG_FAMILIES);
    expect(
      // Event text is copy (it now says "hallucination" where v13 said "bug"); the numbers must match.
      TS.EVENTS.filter((e) => !e.v).map((e) => {
        const { follow: _f, text: _t, ...rest } = e;
        return rest;
      }),
    ).toEqual(ref.EVENTS.map(({ text: _t, ...rest }: { text?: string }) => rest));
    expect(
      // The old Mythic basics are Legendary under rules 14; v13 knew them as Mythic.
      // UI glyph identities evolve independently; all gameplay fields and copy still match.
      TS.nodesOfAge(0).map((n) => {
        const { age: _a, art: _art, ...rest } = n;
        return { ...rest, tier: rest.tier === 'legendary' ? 'mythic' : rest.tier };
      }),
    ).toEqual(
      raw.NODES.map((n: Record<string, unknown>) => {
        const { at: _at, art: _art, ...rest } = n;
        return rest;
      }),
    );
    expect(Object.fromEntries(TS.nodesOfAge(0).map((n) => [n.id, TS.NODE_AT[n.id]]))).toEqual(
      Object.fromEntries(raw.NODES.map((n: { id: string; at: number[] }) => [n.id, n.at])),
    );
    const sets = (S: Record<string, object>) =>
      Object.fromEntries(
        Object.entries(S)
          .filter(([, v]) => ((v as { age?: number }).age ?? 0) === 0)
          .map(([k, v]) => {
            // Stage text is copy ("hallucination" where v13 said "bug"); the pieces, stages and effects must match.
            const { age: _a, text: _t, ...rest } = v as { age?: number; text?: unknown };
            return [k, rest];
          }),
      );
    expect(sets(TS.SETS)).toEqual(sets(ref.SETS));
    expect(
      TS.agentsOfAge(0).map((a) => {
        const { age: _a, ...rest } = a;
        return rest;
      }),
    ).toEqual(ref.AGENTS);
    expect(
      // Node text is copy ("hallucination" where v13 said "bug"); ids, links, gates, costs and effects must match.
      TS.TREE.slice(0, TS.V13_TREE_SIZE).map((n) => {
        const { path: _p, text: _t, ...rest } = n;
        return rest;
      }),
    ).toEqual(
      raw.TREE.map((n: Record<string, unknown>) => {
        const { pos: _p, abs: _a, text: _t, ...rest } = n;
        return rest;
      }),
    );
  });
});
