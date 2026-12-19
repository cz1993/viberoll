// Player actions other than PROMPT. Each returns a new state (and never mutates the input).
import {
  AGENT,
  AGENT_BOOST_CAP,
  AGENT_BOOST_STEP,
  AUDIT_BUGS,
  AUDIT_SHARE,
  BENCHMARK_SHARE,
  BUDGETS,
  FACET_LEVELS,
  FACETS,
  FINE_TUNE_BENCH,
  FINE_TUNE_CAP,
  FINE_TUNE_MIN,
  FINE_TUNE_SECONDS,
  HEAT_CAP,
  NODE,
  SET_AFFIXES,
  SETS,
  type Budget,
  type QuantId,
  type SetId,
  type SetRule,
} from './content';
import { derive } from './derive';
import { spawnBugs } from './bugs';
import { rng } from './rng';
import { fixCost, reviewCost, reviewDuration } from './rules';
import { settle } from './squad';
import type { ChoiceOutcome, Derived, DupeModel, State, Target } from './types';

export function stoke(state: State): State {
  if (state.review) return state;
  const d = derive(state);
  return {
    ...state,
    compute: state.compute + d.stokeValue,
    stokes: state.stokes + 1,
    heat: state.rules >= 14 ? Math.min(HEAT_CAP, state.heat + 1) : state.heat,
  };
}
/** Fix one bug now. Cost grows with its age. */
export function refactor(state: State, id: string): { state: State; error?: 'cost' } {
  const q = state.quirks.find((x) => x.id === id),
    c = q && fixCost(q, state.clock, state.rules);
  if (!q || state.review || state.compute < c!) return { state, error: 'cost' };
  return {
    state: {
      ...state,
      compute: state.compute - c!,
      debt: Math.max(0, Math.round((state.debt - q.e) * 10) / 10),
      quirks: state.quirks.filter((x) => x.id !== id),
    },
  };
}
/** Architecture & code review: pay 2× the summed fix cost, pause everything, then all bugs and debt clear. */
export function startReview(state: State): { state: State; error?: 'none' | 'cost' } {
  if (!state.quirks.length || state.review) return { state, error: 'none' };
  const cost = reviewCost(state);
  if (state.compute < cost) return { state, error: 'cost' };
  return {
    state: {
      ...state,
      compute: state.compute - cost,
      auto: false,
      review: { t0: state.clock, dur: reviewDuration(state), n: state.quirks.length, cost },
    },
  };
}
export function toggleContext(
  state: State,
  id: string,
  swapOut?: string,
): { state: State; error?: 'unowned' | 'full' | 'legacy' } {
  const s = structuredClone(state),
    d = derive(s);
  if (s.context.includes(id)) {
    s.context = s.context.filter((x) => x !== id);
    return { state: settle(s) };
  }
  if (!s.owned[id]) return { state, error: 'unowned' };
  if (NODE[id].age < s.age) return { state, error: 'legacy' };
  if (swapOut) {
    const i = s.context.indexOf(swapOut);
    if (i >= 0) {
      s.context[i] = id;
      return { state: settle(s) };
    }
  }
  if (s.context.length >= d.ctxSlots) return { state, error: 'full' };
  s.context.push(id);
  return { state: settle(s) };
}
export interface SquadChange {
  state: State;
  error?: 'invalid';
  out?: string | null;
  ctxFrom?: number;
  ctxTo?: number;
  dropped?: string[];
}
/** Put a model into a squad slot (swap, replace, or append). The context window may shrink. */
export function assignSquad(state: State, id: string, slot: number): SquadChange {
  const s = structuredClone(state),
    d = derive(s);
  if (!s.agents[id] || slot < 0 || slot >= d.slots) return { state, error: 'invalid' };
  s.squad = s.squad.filter((x) => s.agents[x]).slice(0, d.slots);
  const cur = s.squad.indexOf(id);
  let out: string | null = null;
  if (cur === slot) return { state };
  if (cur >= 0) {
    if (slot >= s.squad.length) {
      s.squad.splice(cur, 1);
      s.squad.push(id);
    } else {
      const o = s.squad[slot];
      s.squad[slot] = id;
      s.squad[cur] = o;
    }
  } else if (slot < s.squad.length) {
    out = s.squad[slot];
    s.squad[slot] = id;
  } else s.squad.push(id);
  const before = d.ctxSlots,
    d2 = derive(s),
    after = d2.ctxSlots,
    keep = s.rules >= 14 && !!d2.fx.keepContext,
    dropped = s.context.length > after && !keep ? s.context.slice(after) : [];
  if (dropped.length) s.context = s.context.slice(0, after);
  return { state: s, out, ctxFrom: before, ctxTo: after, dropped };
}
/** Bench a deployed model. At least one named model must stay deployed. */
export function benchAgent(state: State, id: string): { state: State; error?: 'last' } {
  const named = state.squad.filter((x) => state.agents[x]);
  if (!named.includes(id) || named.length <= 1) return { state, error: 'last' };
  const s = structuredClone(state);
  s.squad = named.filter((x) => x !== id);
  return { state: settle(s) };
}
/** Tokens to buy a fielded model's next fine-tuning level (rules 14): a minute of income × 2^level. */
export const fineTuneCost = (state: State, id: string, d: Derived = derive(state)): number =>
  Math.round(Math.max(FINE_TUNE_MIN, FINE_TUNE_SECONDS * d.income) * Math.pow(2, state.tune[id] ?? 0));
/** Benchmark score as shown: the model's base score lifted FINE_TUNE_BENCH per level. */
export const benchOf = (state: State, id: string): number =>
  Math.round(AGENT[id].bench * (1 + FINE_TUNE_BENCH * (state.tune[id] ?? 0)));
export function fineTune(
  state: State,
  id: string,
): { state: State; cost: number; level: number; error?: 'rules' | 'unfielded' | 'cap' | 'cost' } {
  const level = state.tune[id] ?? 0;
  if (state.rules < 14) return { state, cost: 0, level, error: 'rules' };
  if (!state.agents[id] || !state.squad.includes(id)) return { state, cost: 0, level, error: 'unfielded' };
  if (level >= FINE_TUNE_CAP) return { state, cost: 0, level, error: 'cap' };
  const cost = fineTuneCost(state, id);
  if (state.compute < cost) return { state, cost, level, error: 'cost' };
  return {
    state: settle({
      ...structuredClone(state),
      compute: state.compute - cost,
      tune: { ...state.tune, [id]: level + 1 },
    }),
    cost,
    level: level + 1,
  };
}
export function setQuant(state: State, q: QuantId): State {
  return derive(state).unlocked[q] ? { ...state, quant: q } : state;
}
export function setAuto(state: State, on: boolean): State {
  return derive(state).autoUnlocked && !state.review ? { ...state, auto: on } : state;
}
export function setTarget(state: State, t: Target): State {
  return t === 'any' || state.seen[t] ? { ...state, target: t } : state;
}
export function setBudget(state: State, b: number): State {
  return (BUDGETS as readonly number[]).includes(b) ? { ...state, budget: b as Budget } : state;
}
export function setMaint(state: State, m: number): State {
  return { ...state, maint: Math.max(0, Math.min(0.8, m)) };
}
export function setRules(state: State, setRule: SetRule, dupeModel: DupeModel): State {
  return settle({ ...structuredClone(state), setRule, dupeModel });
}
/** Facet slots an artifact has opened (by level) and which are still uncut. */
export function facetSlots(
  state: State,
  id: string,
): { slot: number; level: number; open: boolean; choice: number | null }[] {
  const lv = state.owned[id] || 0,
    cuts = state.facets[id] ?? [];
  return FACET_LEVELS.map((level, slot) => ({ slot, level, open: lv >= level, choice: cuts[slot] ?? null }));
}
/** Cut a facet into an artifact: permanent, one option per opened slot. */
export function cutFacet(
  state: State,
  id: string,
  slot: number,
  choice: number,
): { state: State; error?: 'unowned' | 'locked' | 'cut' | 'invalid' } {
  const n = NODE[id];
  if (!n || !state.owned[id]) return { state, error: 'unowned' };
  if (slot < 0 || slot >= FACET_LEVELS.length || (choice !== 0 && choice !== 1) || !FACETS[n.branch][slot])
    return { state, error: 'invalid' };
  if (state.owned[id] < FACET_LEVELS[slot]) return { state, error: 'locked' };
  const cuts = [...(state.facets[id] ?? [])];
  if (cuts[slot] != null) return { state, error: 'cut' };
  cuts[slot] = choice;
  return { state: { ...state, facets: { ...state.facets, [id]: cuts } } };
}
/** Choose a set affix once every piece of the set is found. Permanent. */
export function chooseAffix(
  state: State,
  setId: SetId,
  choice: number,
): { state: State; error?: 'unmastered' | 'chosen' | 'invalid' } {
  const S = SETS[setId];
  if (!S || (choice !== 0 && choice !== 1)) return { state, error: 'invalid' };
  if (!S.pieces.every((p) => state.owned[p])) return { state, error: 'unmastered' };
  if (state.affixes[setId] != null) return { state, error: 'chosen' };
  void SET_AFFIXES;
  return { state: { ...state, affixes: { ...state.affixes, [setId]: choice } } };
}
export const shipGain = (d: Derived): number => Math.round(60 * d.income + 20);
/** Answer a choice event. The Deal: bet half, win chance = verifier catch rate. Ship it: tokens now, 4 bugs. */
export function resolveChoice(state: State, yes: boolean): { state: State; result?: ChoiceOutcome } {
  const p = state.pendingChoice;
  if (!p) return { state };
  const s = structuredClone(state),
    d = derive(s),
    r = rng(s),
    out: ChoiceOutcome = { id: p.id, yes };
  s.pendingChoice = null;
  if (yes && p.id === 'deal') {
    const bet = Math.floor(s.compute / 2),
      win = r() < d.catchRate;
    s.compute += win ? bet : -bet;
    Object.assign(out, { bet, win, odds: d.catchRate });
  }
  if (p.id === 'audit') {
    if (yes) {
      const paid = Math.floor(s.compute * AUDIT_SHARE);
      s.compute -= paid;
      out.paid = paid;
    } else if (r() < 0.5) out.bugs = spawnBugs(s, d, r, AUDIT_BUGS);
  }
  if (yes && p.id === 'benchmark') {
    const paid = Math.floor(s.compute * BENCHMARK_SHARE),
      lead = s.squad.find((id) => s.agents[id]);
    s.compute -= paid;
    out.paid = paid;
    const win = r() < d.catchRate;
    Object.assign(out, { win, odds: d.catchRate });
    if (win && lead) {
      s.agentBoost = {
        ...s.agentBoost,
        [lead]: Math.min(AGENT_BOOST_CAP, (s.agentBoost[lead] ?? 0) + AGENT_BOOST_STEP),
      };
      out.boosted = lead;
      out.boost = s.agentBoost[lead];
    }
  }
  if (yes && p.id === 'shipIt') {
    const gain = shipGain(d);
    s.compute += gain;
    out.gain = gain;
    out.bugs = spawnBugs(s, d, r, 4);
  }
  return { state: s, result: out };
}
