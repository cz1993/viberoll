import { describe, expect, it } from 'vitest';
import { derive } from '../../engine';
import { mk } from '../../engine/__tests__/helpers';
import type { Say } from '../feed';
import {
  LESSON_GAP_MS,
  LESSONS_PER_MINUTE,
  WAITING_LINES_MAX,
  duePiece,
  pushSay,
  shownHud,
  slotFree,
} from '../lessons';

const say = (key: string, lesson = false): Say => ({ key, who: 'x', text: key, lesson });

describe('lesson queue', () => {
  it('shows a HUD piece only once the queue has released it; Maintain follows the debt plaque', () => {
    const d = derive(mk({ rules: 14, owned: { stone: 1, fiber: 1, flint: 1, charcoal: 1 }, leaked: 1 }));
    expect(d.hud.context && d.hud.harness && d.hud.codex && d.hud.debt && d.hud.maint).toBe(true);
    const none = shownHud(d, []);
    expect(none.context || none.harness || none.codex || none.debt || none.maint).toBe(false);
    expect(none.squad).toBe(d.hud.squad);
    const some = shownHud(d, ['context', 'debt']);
    expect(some).toMatchObject({ context: true, debt: true, maint: true, harness: false, codex: false });
  });
  it('releases due pieces in teaching order, skipping ones already shown', () => {
    const d = derive(mk({ rules: 14, owned: { stone: 1, fiber: 1, flint: 1, charcoal: 1, ochre: 1 } }));
    expect(duePiece(d, [])).toBe('context');
    expect(duePiece(d, ['context'])).toBe('codex');
    expect(duePiece(d, ['context', 'codex', 'harness'])).toBe('log');
    expect(duePiece(d, ['context', 'codex', 'harness', 'log'])).toBeNull();
  });
  it('a slot opens 15 s after the last lesson and at most three times in a rolling minute', () => {
    expect(slotFree([], 0)).toBe(true);
    expect(slotFree([0], LESSON_GAP_MS - 1)).toBe(false);
    expect(slotFree([0], LESSON_GAP_MS)).toBe(true);
    const three = [0, 15_000, 30_000];
    expect(three).toHaveLength(LESSONS_PER_MINUTE);
    expect(slotFree(three, 45_000)).toBe(false);
    expect(slotFree(three, 59_999)).toBe(false);
    expect(slotFree(three, 60_000)).toBe(true);
  });
  it('a lesson line goes ahead of waiting chatter but never interrupts the line on screen', () => {
    const q = [say('cur'), say('chat1'), say('chat2')];
    expect(pushSay(q, say('L1', true)).map((x) => x.key)).toEqual(['cur', 'L1', 'chat1', 'chat2']);
    // A second lesson lines up behind the first; four lines now wait, so the oldest chatter goes.
    const q2 = pushSay(q, say('L1', true));
    expect(pushSay(q2, say('L2', true)).map((x) => x.key)).toEqual(['cur', 'L1', 'L2', 'chat2']);
    expect(pushSay([], say('L1', true)).map((x) => x.key)).toEqual(['L1']);
  });
  it('drops the oldest waiting chatter when more than three lines wait, and never a lesson', () => {
    let q: Say[] = [say('cur')];
    for (const k of ['c1', 'c2', 'c3', 'c4']) q = pushSay(q, say(k));
    expect(q.length - 1).toBe(WAITING_LINES_MAX);
    expect(q.map((x) => x.key)).toEqual(['cur', 'c2', 'c3', 'c4']);
    q = pushSay(q, say('L1', true));
    expect(q.map((x) => x.key)).toEqual(['cur', 'L1', 'c3', 'c4']);
    let all: Say[] = [say('cur', true)];
    for (const k of ['L1', 'L2', 'L3', 'L4', 'L5']) all = pushSay(all, say(k, true));
    expect(all.map((x) => x.key)).toEqual(['cur', 'L1', 'L2', 'L3', 'L4', 'L5']);
  });
});
