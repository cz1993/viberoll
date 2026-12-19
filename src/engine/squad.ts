// Squad housekeeping shared by discoveries, agent drops and the actions.
import { AGENTS } from './content';
import { derive } from './derive';
import type { State } from './types';

/** Deploys owned-but-benched models, in roster order, until the slots are full. */
export function fillSquad(s: State, slots: number): void {
  for (const a of AGENTS) {
    if (s.squad.length >= slots) break;
    if (s.agents[a.id] && !s.squad.includes(a.id)) s.squad.push(a.id);
  }
}
/** Drops unowned models, refills the squad, and trims context to the window. */
export function settle(s: State): State {
  s.squad = s.squad.filter((id) => s.agents[id]);
  fillSquad(s, derive(s).slots);
  const d = derive(s);
  // keepContext (Cave mural, Retrieval Maestro): under v14 rules a shrinking window never drops what is already in context.
  if (s.context.length > d.ctxSlots && !(s.rules >= 14 && d.fx.keepContext))
    s.context = s.context.slice(0, d.ctxSlots);
  return s;
}
