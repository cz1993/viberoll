import { describe, expect, it } from 'vitest';
import {
  AGENTS,
  BENCH,
  CHAPTERS,
  META,
  NODE,
  NODES,
  NODE_AT,
  SETS,
  SET_ORDER,
  TIER,
  TIERS,
  TNODE,
  TREE,
  TREE_ADJ,
  V13_TREE_SIZE,
  chapterOf,
  tierOfBench,
} from '..';

describe('content tables', () => {
  it('base tier odds sum to 1', () => {
    expect(TIERS.reduce((a, t) => a + TIER[t].base, 0)).toBeCloseTo(1, 12);
  });
  it('models get their tier from the benchmark score (<65 Common, 65–79 Rare, 80–89 SSR, 90+ Mythic)', () => {
    expect(tierOfBench(64)).toBe('common');
    expect(tierOfBench(65)).toBe('rare');
    expect(tierOfBench(80)).toBe('ssr');
    expect(tierOfBench(90)).toBe('mythic');
    expect(BENCH.map(([t]) => t)).toEqual(['mythic', 'ssr', 'rare', 'common']);
    expect(AGENTS.find((a) => a.id === 'lumenmax')?.tier).toBe('mythic');
    expect(AGENTS.find((a) => a.id === 'ember')?.tier).toBe('common');
  });
  it('every artifact requirement and recipe item exists, and every artifact has a set and a world position', () => {
    for (const n of NODES) {
      for (const r of n.req) expect(NODE[r], `${n.id} req ${r}`).toBeDefined();
      for (const c of n.ctx) expect(NODE[c], `${n.id} ctx ${c}`).toBeDefined();
      expect(SETS[n.set].pieces).toContain(n.id);
      expect(NODE_AT[n.id]).toHaveLength(2);
    }
    expect(NODES.filter((n) => n.age === 0)).toHaveLength(58);
    expect(NODES.filter((n) => n.age === 1)).toHaveLength(51);
    expect(NODES.filter((n) => n.age === 2)).toHaveLength(52);
    expect(NODES.filter((n) => n.age === 3)).toHaveLength(47);
  });
  it('sets are 2–6 pieces, Wonders is 10, every stage is reachable, and meta-sets partition the regular sets', () => {
    for (const k of SET_ORDER) {
      const S = SETS[k];
      if (k === 'wonders') expect(S.pieces).toHaveLength(10);
      else if (S.ultimate) expect(S.pieces).toHaveLength(9);
      else {
        expect(S.pieces.length).toBeGreaterThanOrEqual(2);
        expect(S.pieces.length).toBeLessThanOrEqual(6);
      }
      for (const st of S.stages) {
        expect(st).toBeLessThanOrEqual(S.pieces.length);
        expect(S.fx[st]).toBeDefined();
        expect(S.text[st]).toBeDefined();
      }
    }
    const inMeta = Object.values(META)
      .flatMap((m) => m.sets)
      .sort();
    expect(inMeta).toEqual(SET_ORDER.filter((k) => !SETS[k].ultimate).sort());
  });
  it('chapters are ordered by insight and chapterOf picks the last reached', () => {
    for (let i = 1; i < CHAPTERS.length; i++) expect(CHAPTERS[i].at).toBeGreaterThan(CHAPTERS[i - 1].at);
    expect(chapterOf(0)).toBe(0);
    expect(chapterOf(59.9)).toBe(0);
    expect(chapterOf(60)).toBe(1);
    expect(chapterOf(2500)).toBe(4);
    expect(chapterOf(1e9)).toBe(4);
  });
  it('the harness tree has the 38 v13 nodes plus 24 path nodes, every link resolves, and all connect to the core', () => {
    expect(TREE.slice(0, V13_TREE_SIZE)).toHaveLength(38);
    expect(TREE).toHaveLength(62);
    for (const n of TREE) for (const l of n.links) expect(TNODE[l], `${n.id} → ${l}`).toBeDefined();
    const seen = new Set<string>(['core']),
      queue = ['core'];
    while (queue.length)
      for (const x of TREE_ADJ[queue.shift()!] ?? [])
        if (!seen.has(x)) {
          seen.add(x);
          queue.push(x);
        }
    expect(seen.size).toBe(62);
  });
});
