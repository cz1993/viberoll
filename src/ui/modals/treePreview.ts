// "If learned": what the next ten pulls look like with and without a node, from derive() on a copy of the state.
import { TNODE, derive, settle, type State } from '../../engine';

export interface PreviewRow {
  label: string;
  before: string;
  after: string;
  good: boolean;
}
const PULLS = 10;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const n1 = (x: number) => (Math.abs(x) >= 100 ? `${Math.round(x)}` : `${Math.round(x * 10) / 10}`);

/** Rows that change when `id` gains one rank; empty when nothing the player can see would change. */
export function previewNode(g: State, id: string): PreviewRow[] {
  const n = TNODE[id];
  if (!n) return [];
  const s = structuredClone(g);
  s.tree = { ...s.tree, [id]: (s.tree[id] || 0) + 1 };
  if (n.br && n.br !== 'bridge') s.harness[n.br]++;
  if (n.fx.int8 && s.quant === 'FP16') s.quant = 'INT8';
  const a = derive(g),
    b = derive(settle(s));
  const rows: PreviewRow[] = [];
  const row = (label: string, x: number, y: number, fmt: (v: number) => string, higherIsGood = true) => {
    if (Math.abs(x - y) < 1e-6) return;
    rows.push({ label, before: fmt(x), after: fmt(y), good: higherIsGood ? y > x : y < x });
  };
  const samples = (d: typeof a) => d.members.length * PULLS;
  row('tokens spent', a.passCost * PULLS, b.passCost * PULLS, n1, false);
  row('samples', samples(a), samples(b), n1);
  row('slop among them', samples(a) * a.dist.slop, samples(b) * b.dist.slop, n1, false);
  row('slop caught', a.catchRate, b.catchRate, pct);
  row(
    'rare or better',
    samples(a) * (1 - a.dist.slop - a.dist.common),
    samples(b) * (1 - b.dist.slop - b.dist.common),
    n1,
  );
  row('insight per find', a.insightMult, b.insightMult, (v) => `×${v.toFixed(2)}`);
  row('context slots', a.ctxSlots, b.ctxSlots, n1);
  if (a.autoUnlocked || b.autoUnlocked)
    row('auto every', a.autoInterval, b.autoInterval, (v) => `${v.toFixed(1)} s`, false);
  return rows;
}
