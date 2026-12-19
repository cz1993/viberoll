// Content lint: checks for the engine's content tables and the
// client's copy. Run with `pnpm content:lint`; the vitest suite asserts the blocking rules.
import { AGENTS, FACETS, LEGEND, NODES, RELICS, SETS, SET_AFFIXES, SET_ORDER, TREE } from '../engine';
import * as COPY from './copy';

export interface LintIssue {
  rule: 'banned-word' | 'name-length' | 'effect-length' | 'effect-count' | 'flavour-length' | 'no-flavour';
  where: string;
  text: string;
  /** Blocking issues fail the test suite; the rest are reported by the CLI. */
  blocking: boolean;
}

/** Player-facing nouns that were retired: the game says hallucination and model. */
export const BANNED = /\b(bugs?|quirks?|agents?|bots?)\b/i;
export const NAME_MAX = 18;
export const EFFECT_LINE_MAX = 60;
export const FLAVOUR_MAX = 90;

const banned = (where: string, text: string | undefined, out: LintIssue[]) => {
  if (text && BANNED.test(text)) out.push({ rule: 'banned-word', where, text, blocking: true });
};

export function lintContent(): LintIssue[] {
  const out: LintIssue[] = [];
  for (const n of NODES) {
    banned(`artifact ${n.id} name`, n.name, out);
    banned(`artifact ${n.id} blurb`, n.blurb, out);
    if (n.name.length > NAME_MAX)
      out.push({ rule: 'name-length', where: `artifact ${n.id}`, text: n.name, blocking: false });
    if (!n.blurb && n.tier !== 'common')
      out.push({ rule: 'no-flavour', where: `artifact ${n.id}`, text: n.name, blocking: false });
    if (n.blurb && n.blurb.length > FLAVOUR_MAX)
      out.push({ rule: 'flavour-length', where: `artifact ${n.id}`, text: n.blurb, blocking: false });
  }
  for (const a of AGENTS) {
    banned(`model ${a.id} name`, a.name, out);
    banned(`model ${a.id} line`, a.line, out);
    banned(`model ${a.id} skill`, a.skillText, out);
    banned(`model ${a.id} short`, a.short, out);
    banned(`model ${a.id} size`, a.size, out);
    if (a.name.length > NAME_MAX)
      out.push({ rule: 'name-length', where: `model ${a.id}`, text: a.name, blocking: false });
  }
  for (const k of SET_ORDER) {
    const S = SETS[k];
    banned(`set ${k} name`, S.name, out);
    for (const [stage, t] of Object.entries(S.text)) {
      banned(`set ${k} stage ${stage}`, t, out);
      if (t.length > EFFECT_LINE_MAX)
        out.push({ rule: 'effect-length', where: `set ${k} stage ${stage}`, text: t, blocking: false });
      if (t.split('·').length > 2)
        out.push({ rule: 'effect-count', where: `set ${k} stage ${stage}`, text: t, blocking: false });
    }
    for (const o of SET_AFFIXES[k] ?? []) {
      banned(`affix ${k}/${o.name}`, o.text, out);
      if (o.text.length > EFFECT_LINE_MAX)
        out.push({ rule: 'effect-length', where: `affix ${k}/${o.name}`, text: o.text, blocking: false });
    }
  }
  for (const [br, slots] of Object.entries(FACETS))
    slots.forEach((pair, i) =>
      pair.forEach((o) => {
        banned(`facet ${br}/${i}/${o.name}`, o.text, out);
        if (o.text.length > EFFECT_LINE_MAX)
          out.push({
            rule: 'effect-length',
            where: `facet ${br}/${i}/${o.name}`,
            text: o.text,
            blocking: false,
          });
      }),
    );
  for (const r of RELICS) {
    banned(`relic ${r.id} name`, r.name, out);
    banned(`relic ${r.id} text`, r.text, out);
    banned(`relic ${r.id} blurb`, r.blurb, out);
    if (r.name.length > NAME_MAX)
      out.push({ rule: 'name-length', where: `relic ${r.id}`, text: r.name, blocking: false });
    if (r.blurb.length > FLAVOUR_MAX)
      out.push({ rule: 'flavour-length', where: `relic ${r.id}`, text: r.blurb, blocking: false });
  }
  for (const [br, L] of Object.entries(LEGEND)) {
    banned(`legend ${br}`, L.text, out);
    if (L.text.length > EFFECT_LINE_MAX)
      out.push({ rule: 'effect-length', where: `legend ${br}`, text: L.text, blocking: false });
  }
  for (const n of TREE) {
    banned(`node ${n.id} name`, n.name, out);
    banned(`node ${n.id} text`, n.text, out);
    if (n.name.length > NAME_MAX)
      out.push({ rule: 'name-length', where: `node ${n.id}`, text: n.name, blocking: false });
  }
  const walk = (where: string, v: unknown) => {
    if (typeof v === 'string') banned(where, v, out);
    else if (Array.isArray(v)) v.forEach((x, i) => walk(`${where}[${i}]`, x));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(`${where}.${k}`, x);
  };
  for (const [k, v] of Object.entries(COPY)) if (typeof v !== 'function') walk(`copy.${k}`, v);
  return out;
}
