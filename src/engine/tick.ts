// tick(state, seconds): income, maintenance repairs, bug spread, review completion and random events.
import {
  CHOICE_WINDOW,
  EVENT,
  EVENTS,
  EVENT_GAP_MIN,
  EVENT_GAP_SPAN,
  EVENT_MIN_PROMPTS,
  HEAT_DECAY,
  MAX_BUGS,
  SPREAD_BOUNDS,
  SPREAD_CHANCE_14,
  SPREAD_STAGE_14,
  type EventDef,
} from './content';
import { derive } from './derive';
import { newQuirk, spawnBugs } from './bugs';
import { rng, type Rng } from './rng';
import { fixCost } from './rules';
import type { Derived, EventOutcome, Quirk, State, TickOutcome } from './types';

/** Bugs older than this many seconds may spread, checked once per 20 s window. */
export const SPREAD_AGE = 20;
export const SPREAD_WINDOW = 20;

function fireEvent(s: State, ev: EventDef, d: Derived, r: Rng): EventOutcome {
  const out: EventOutcome = { id: ev.id };
  s.events = s.events.filter((e) => e.until > s.clock);
  if (ev.choice) {
    s.pendingChoice = { id: ev.id as 'deal' | 'shipIt', until: s.clock + CHOICE_WINDOW };
    return out;
  }
  if (ev.dur) s.events = [...s.events, { id: ev.id, until: s.clock + ev.dur }];
  if (ev.instant === 'tokens') {
    const amt = Math.round(40 + d.income * 45 + d.passCost * 3);
    s.compute += amt;
    out.amount = amt;
  }
  if (ev.instant === 'eureka') s.eureka = 3;
  if (ev.instant === 'fix2') {
    const fixed = s.quirks.slice(0, 2);
    s.quirks = s.quirks.slice(2);
    s.debt = Math.max(0, Math.round((s.debt - fixed.reduce((a, q) => a + q.e, 0)) * 10) / 10);
    out.fixed = fixed.map((q) => q.at);
  }
  if (ev.instant === 'bugs3') out.bugs = spawnBugs(s, d, r, 3);
  if (ev.instant === 'tokens2') {
    const amt = 2 * Math.round(40 + d.income * 45 + d.passCost * 3);
    s.compute += amt;
    out.amount = amt;
  }
  if (ev.instant === 'regress2') out.bugs = spawnBugs(s, d, r, 2, true);
  if (s.rules >= 14 && ev.follow && r() < ev.follow.chance)
    s.nextForced = { id: ev.follow.id, at: s.clock + ev.follow.delay };
  return out;
}

export function tick(state: State, seconds: number): TickOutcome {
  const s: State = { ...state },
    prevClock = s.clock;
  s.clock = prevClock + seconds;
  if (s.rules >= 14 && s.heat > 0) s.heat = Math.max(0, s.heat - HEAT_DECAY * seconds);
  if (s.review) {
    if (s.clock >= s.review.t0 + s.review.dur) {
      const n = s.quirks.length,
        at = s.quirks.map((q) => q.at);
      return { state: { ...s, quirks: [], debt: 0, review: null, repairPool: 0 }, reviewDone: { n, at } };
    }
    return { state: s };
  }
  const d = derive(s),
    inc = d.income * seconds,
    r = rng(s),
    m = d.hud.maint && s.quirks.length ? s.maint : 0;
  s.compute = Math.min(1e12, s.compute + inc * (1 - m) + d.stokeValue * d.autoStoke * seconds);
  let repaired: Quirk | null = null;
  const spawned: Quirk[] = [];
  if (m > 0) {
    s.repairPool = s.repairPool + inc * m * d.repairMult;
    const q = s.quirks[0],
      c = fixCost(q, s.clock, s.rules);
    if (s.repairPool >= c) {
      s.repairPool -= c;
      s.quirks = s.quirks.slice(1);
      s.debt = Math.max(0, Math.round((s.debt - q.e) * 10) / 10);
      repaired = q;
    }
  } else if (!s.quirks.length) s.repairPool = 0;
  if (
    !d.noSpread &&
    d.debtStage >= (s.rules >= 14 ? SPREAD_STAGE_14 : 1) &&
    Math.floor(s.clock / SPREAD_WINDOW) > Math.floor(prevClock / SPREAD_WINDOW)
  ) {
    const chance =
        s.rules >= 14
          ? d.debtStage >= 3
            ? SPREAD_CHANCE_14.brittle
            : SPREAD_CHANCE_14.messy
          : d.debtStage >= 3
            ? 0.35
            : 0.2,
      quirks = s.quirks.slice();
    for (const p of s.quirks.filter((q) => s.clock - q.born >= SPREAD_AGE)) {
      // (fixCost reads the rules for its age cap; spread uses the chance above)
      if (quirks.length >= MAX_BUGS || r() >= chance) continue;
      const w = 2 + Math.floor(r() * 3),
        e = Math.round(w * (1 - d.guard) * 10) / 10;
      const at: [number, number] = [
        Math.round(Math.max(SPREAD_BOUNDS.x[0], Math.min(SPREAD_BOUNDS.x[1], p.at[0] + (r() - 0.5) * 120))),
        Math.round(Math.max(SPREAD_BOUNDS.y[0], Math.min(SPREAD_BOUNDS.y[1], p.at[1] + (r() - 0.5) * 90))),
      ];
      const q: Quirk = { ...newQuirk(s, r, at, p.fam, w, e), parent: p.name };
      quirks.push(q);
      s.debt = Math.round((s.debt + e) * 10) / 10;
      spawned.push(q);
    }
    s.quirks = quirks;
  }
  let event: EventOutcome | null = null;
  if (s.pendingChoice && s.clock > s.pendingChoice.until) s.pendingChoice = null;
  if (s.nextForced && !s.pendingChoice && s.clock >= s.nextForced.at) {
    const forced = EVENT[s.nextForced.id];
    s.nextForced = null;
    event = fireEvent(s, forced, d, r);
  } else if (s.prompts >= EVENT_MIN_PROMPTS && !s.pendingChoice && s.clock >= s.nextEventAt) {
    const pool = EVENTS.filter(
        (e) => (e.v ?? 13) <= s.rules && e.w > 0 && !(e.instant === 'fix2' && !s.quirks.length),
      ),
      tot = pool.reduce((a, e) => a + e.w, 0);
    let x = r() * tot,
      ev = pool[0];
    for (const e of pool) {
      x -= e.w;
      if (x < 0) {
        ev = e;
        break;
      }
    }
    s.nextEventAt = s.clock + EVENT_GAP_MIN + r() * EVENT_GAP_SPAN;
    event = fireEvent(s, ev, d, r);
  }
  return { state: s, repaired, spawned, event };
}
