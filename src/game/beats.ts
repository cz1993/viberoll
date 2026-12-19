// Onboarding beats: one-shot lessons after the five-step tutorial, each shown when the game first makes it relevant
// and marked done once the player acts on it, dismisses it, or the moment passes.
import {
  breakthroughInPool,
  canCrossAge,
  facetSlots,
  pointBudget,
  pointsLeft,
  type Derived,
  type State,
} from '../engine';
import { BEATS, type Beat, type BeatId } from './copy';

const WHEN: Record<BeatId, (g: State, d: Derived) => boolean> = {
  context: (g, d) => d.hud.context && g.context.length === 0 && Object.keys(g.owned).length >= 2,
  facet: (g) => Object.keys(g.owned).some((id) => facetSlots(g, id).some((f) => f.open && f.choice == null)),
  affix: (g, d) => d.sets.some((x) => x.mastered && g.affixes[x.id] == null),
  budget: (g, d) => d.hud.harness && Number.isFinite(pointBudget(g)) && pointsLeft(g) === 0,
  breakthrough: (g) => !!breakthroughInPool(g),
  crossing: (g) => canCrossAge(g),
};

/** The first beat whose moment has come and which the player has not finished. */
export function nextBeat(g: State, d: Derived, done: readonly string[]): Beat | null {
  for (const b of BEATS) if (!done.includes(b.id) && WHEN[b.id](g, d)) return b;
  return null;
}
export const beatActive = (g: State, d: Derived, id: BeatId): boolean => WHEN[id](g, d);
