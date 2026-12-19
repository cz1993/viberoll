// Crossing into the next age: the omens open the door; the old age's models retire into legacy.
import { AGES, BAG_START, GUIDE_ID, RELIC } from './content';
import { eraProgress } from './era';
import { settle } from './squad';
import type { State } from './types';

export interface Crossing {
  from: number;
  to: number;
  insightCarried: number;
  retired: string[];
}
export const canCrossAge = (s: State): boolean => s.age + 1 < AGES.length && eraProgress(s).open && !s.review;

/** Advance to the next age. Artifacts, sets, the tree, tokens and context stay; insight, chapters, debt and bugs reset;
 *  every model of the old age except the guide retires into a permanent legacy bonus. */
export function crossAge(state: State): { state: State; crossing?: Crossing; error?: 'closed' } {
  if (!canCrossAge(state)) return { state, error: 'closed' };
  const s = structuredClone(state),
    from = s.age,
    to = s.age + 1;
  const keep = s.rules >= 14 && Object.keys(s.relics || {}).some((id) => RELIC[id]?.fx.keepModels);
  const retired = keep ? [] : Object.keys(s.agents).filter((id) => id !== GUIDE_ID);
  for (const id of retired) delete s.agents[id];
  s.legacy = { insight: s.legacy.insight + s.insight, models: [...s.legacy.models, ...retired] };
  s.age = to;
  s.insight = 0;
  s.chapterReached = 0;
  s.pity = 0;
  s.agentPity = 0;
  s.debt = 0;
  s.quirks = [];
  s.repairPool = 0;
  s.events = [];
  s.pendingChoice = null;
  s.nextForced = null;
  s.eureka = 0;
  s.attune = {};
  s.context = [];
  s.bag = { ...BAG_START };
  s.bagCarry = { ...BAG_START };
  s.breakMiss = 0;
  s.relicCh = null;
  s.relicsAge = 0;
  s.squad = keep ? s.squad : [GUIDE_ID];
  if (!keep) s.tune = {};
  s.auto = false;
  return { state: settle(s), crossing: { from, to, insightCarried: state.insight, retired } };
}
