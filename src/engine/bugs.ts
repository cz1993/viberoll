// Bug (quirk) creation shared by prompt, tick and events.
import { MAX_BUGS, QUIRK_NAMES, REGRESSIONS, SPOTS, type BugFamily } from './content';
import type { Rng } from './rng';
import type { Derived, Quirk, State } from './types';

export function newQuirk(
  s: State,
  r: Rng,
  at: readonly [number, number],
  fam: BugFamily | null,
  w: number,
  e: number,
): Quirk {
  const pool = QUIRK_NAMES.filter((q) => !fam || q[1] === fam),
    [name, f] = pool[Math.floor(r() * pool.length)];
  return { id: 'q' + ++s.quirkSerial, name, fam: f, w, e, at, born: s.clock };
}
/** First free spot, else a random one. Draws from the RNG only when every spot is taken. */
export function freeSpot(s: State, r: Rng): readonly [number, number] {
  const used = new Set(s.quirks.map((q) => q.at.join()));
  return SPOTS.find((p) => !used.has(p.join())) || SPOTS[Math.floor(r() * SPOTS.length)];
}
/** Instant bug bursts (events, Ship it): weight 2–4, debt scaled by guard, rounded. */
export function spawnBugs(s: State, d: Derived, r: Rng, n: number, regression = false): Quirk[] {
  const made: Quirk[] = [];
  for (let i = 0; i < n && s.quirks.length < MAX_BUGS; i++) {
    const spot = freeSpot(s, r),
      w = 2 + Math.floor(r() * 3),
      e = Math.round(w * (1 - d.guard) * 10) / 10,
      q = newQuirk(s, r, spot, null, w, e);
    if (regression) {
      q.name = REGRESSIONS[Math.floor(r() * REGRESSIONS.length)];
      q.regression = true;
    }
    s.quirks = [...s.quirks, q];
    made.push(q);
    s.debt = Math.round((s.debt + e) * 10) / 10;
    s.leaked++;
  }
  return made;
}
