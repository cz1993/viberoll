// Omens toward the next era and progress within the current chapter.
import { AGES, NODE, chaptersFor, type Chapter, type Omen, type OmenState } from './content';
import { derive } from './derive';
import { otherOmensMet, tierOf } from './rules';
import type { Derived, State } from './types';

export interface OmenView extends Omen {
  met: boolean;
  state: OmenState;
}
export interface EraProgress {
  chFrac: number;
  next: Chapter | null;
  omens: OmenView[];
  met: number;
  open: boolean;
}
const lastChapterBegun = (s: State): boolean => s.chapterReached >= AGES[s.age].chapters.length - 1;

export function eraProgress(s: State, d: Derived = derive(s)): EraProgress {
  const CHAPTERS = chaptersFor(s.age, s.rules),
    OMENS = AGES[s.age].omens;
  const ch = s.chapterReached,
    C = CHAPTERS[ch],
    N = CHAPTERS[ch + 1];
  const chFrac = N ? Math.max(0, Math.min(1, (s.insight - C.at) / (N.at - C.at))) : 1;
  const omens = OMENS.map((o): OmenView => {
    let state: OmenState;
    if (!o.node) state = lastChapterBegun(s) ? 'met' : ch >= CHAPTERS.length - 2 ? 'stirring' : 'near';
    else {
      const n = NODE[o.node];
      state = s.owned[o.node]
        ? 'met'
        : s.rules >= 14 && o.node === AGES[s.age].breakthrough && !otherOmensMet(s)
          ? 'sealed'
          : d.frontier[tierOf(s, n)].includes(n) || d.hints.some((h) => h.node.id === n.id)
            ? 'stirring'
            : n.ch <= ch + 1
              ? 'near'
              : 'far';
    }
    return { ...o, met: state === 'met', state };
  });
  return {
    chFrac,
    next: N || null,
    omens,
    met: omens.filter((o) => o.met).length,
    open: omens.every((o) => o.met),
  };
}
