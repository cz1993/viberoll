// Offline progress: replay the idle part of the engine (income, maintenance, spread, events) in chunks.
// Auto-prompt does not run while away; the fire and the slider do. Capped at awayCapS (8 h).
// Rules 16 also banks prompts for the return.
import {
  AWAY_TOKEN_CAP_S,
  BANKED_PROMPT_AWAY_S,
  BANKED_PROMPTS_MAX,
  awayCapS,
  tick,
  type Quirk,
  type State,
} from '../engine';

export const OFFLINE_CHUNK_S = 5;
export interface OfflineReport {
  seconds: number;
  capped: boolean;
  tokenSeconds: number;
  tokens: number;
  repaired: Quirk[];
  spawned: Quirk[];
  events: number;
  reviewDone: boolean;
  /** Prompts banked by this absence (rules 16). */
  banked: number;
}
export function applyOffline(g: State, awaySeconds: number): { state: State; report: OfflineReport } {
  const cap = awayCapS(g),
    seconds = Math.max(0, Math.min(cap, awaySeconds));
  const report: OfflineReport = {
    seconds,
    capped: awaySeconds > cap,
    tokenSeconds: Math.min(seconds, AWAY_TOKEN_CAP_S),
    tokens: 0,
    repaired: [],
    spawned: [],
    events: 0,
    reviewDone: false,
    banked: 0,
  };
  if (seconds < 1) return { state: g, report };
  const start = g.compute;
  let s = g,
    elapsed = 0;
  while (elapsed < seconds) {
    // Keep simulating repairs, events and prompt banking after the last payable second.
    const paying = elapsed < report.tokenSeconds;
    const end = paying ? report.tokenSeconds : seconds;
    const dt = Math.min(OFFLINE_CHUNK_S, end - elapsed);
    const t = tick(s, dt);
    if (!paying) t.state.compute = s.compute;
    s = t.state;
    elapsed += dt;
    if (t.repaired) report.repaired.push(t.repaired);
    if (t.spawned?.length) report.spawned.push(...t.spawned);
    if (t.event) report.events++;
    if (t.reviewDone) report.reviewDone = true;
    // Choice events cannot be answered while away: let them lapse.
    if (s.pendingChoice) s = { ...s, pendingChoice: null };
  }
  report.tokens = s.compute - start;
  if (s.rules >= 16) {
    // One prompt per two hours replayed; the player holds at most BANKED_PROMPTS_MAX.
    const held = s.banked ?? 0,
      banked = Math.min(BANKED_PROMPTS_MAX, held + Math.floor(seconds / BANKED_PROMPT_AWAY_S));
    report.banked = banked - held;
    s = { ...s, banked };
  }
  return { state: s, report };
}
