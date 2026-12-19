// The lesson queue for the first minutes (report 2026-10-24, item 4): the engine unlocks HUD pieces the moment their
// artifact lands, but the client shows one new thing at a time. A lesson is a HUD piece grinding into place with its
// guide line, or an onboarding beat. Lessons wait for a slot: at least LESSON_GAP_MS since the last one, fewer than
// LESSONS_PER_MINUTE in the rolling minute, and never while the tray or the spotlight is open.
import type { Derived, HudFlags } from '../engine';
import type { Say } from './feed';

/** HUD pieces that wait for a lesson slot, in the order the game teaches them when several are due at once. */
export const LESSON_PIECES = [
  'sampler',
  'debt',
  'context',
  'codex',
  'harness',
  'log',
  'numbers',
  'stop',
  'auto',
  'quant',
] as const satisfies readonly (keyof HudFlags)[];
export type LessonPiece = (typeof LESSON_PIECES)[number];

export const LESSON_GAP_MS = 15_000;
export const LESSONS_PER_MINUTE = 3;
/** A lesson line stays in the bubble at least this long. */
export const LESSON_HOLD_MS = 5_000;
/** When more lines than this wait behind the current one, the oldest waiting chatter is dropped. */
export const WAITING_LINES_MAX = 3;

/** The HUD as the player sees it: engine flags masked by the pieces the queue has released (hudSeen). */
export function shownHud(d: Derived, hudSeen: readonly string[]): HudFlags {
  const h: HudFlags = { ...d.hud };
  for (const k of LESSON_PIECES) h[k] = d.hud[k] && hudSeen.includes(k);
  // The Maintain slider arrives with the debt plaque: both answer the first leak.
  h.maint = d.hud.maint && hudSeen.includes('debt');
  return h;
}

/** The next HUD piece the engine has unlocked and the queue has not shown yet. */
export function duePiece(d: Derived, hudSeen: readonly string[]): LessonPiece | null {
  for (const k of LESSON_PIECES) if (d.hud[k] && !hudSeen.includes(k)) return k;
  return null;
}

/** Whether a new lesson may start now, given when the earlier ones started (store clock, ms). */
export function slotFree(lessonAt: readonly number[], now: number): boolean {
  const last = lessonAt[lessonAt.length - 1];
  if (last != null && now - last < LESSON_GAP_MS) return false;
  return lessonAt.filter((t) => now - t < 60_000).length < LESSONS_PER_MINUTE;
}

/**
 * Add a line to the bubble queue. The first entry is the line on screen. A lesson goes ahead of waiting chatter
 * (behind earlier lessons) and is never dropped; when more than WAITING_LINES_MAX lines wait, the oldest waiting
 * chatter goes.
 */
export function pushSay(says: readonly Say[], line: Say): Say[] {
  const out = [...says];
  if (line.lesson && out.length) {
    let at = 1;
    while (at < out.length && out[at].lesson) at++;
    out.splice(at, 0, line);
  } else out.push(line);
  while (out.length - 1 > WAITING_LINES_MAX) {
    const drop = out.findIndex((x, i) => i > 0 && !x.lesson);
    if (drop < 0) break;
    out.splice(drop, 1);
  }
  return out;
}
