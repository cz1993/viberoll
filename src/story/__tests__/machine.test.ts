import { describe, expect, it } from 'vitest';
import { StoryMachine } from '../machine';
import { AUDIT_PER_MS, INTRO_3D_MS, INTRO_LOAD_TIMEOUT_MS, STEP_DUR, TERMINAL_LINES } from '../script';

describe('story machine', () => {
  it('walks the steps on their durations and ends after the last', () => {
    const m = new StoryMachine(0);
    expect(m.step).toBe(0);
    // The penthouse waits for its 3D scene (up to 6 s), then plays it in full.
    expect(m.tick(5000)).toEqual([]);
    m.introReady(5000);
    expect(m.tick(5000 + INTRO_3D_MS - 1)).toEqual([]);
    m.tick(5000 + INTRO_3D_MS);
    expect(m.step).toBe(1);
    const t1 = m.stepAt;
    m.tick(t1 + STEP_DUR[1]!);
    expect(m.step).toBe(2);
    m.tick(m.stepAt + STEP_DUR[2]!);
    expect(m.step).toBe(3);
    // The deal waits for the player.
    expect(m.tick(m.stepAt + 1e6)).toEqual([]);
    expect(m.step).toBe(3);
  });
  it('without a 3D scene the penthouse is skipped: at once on failure, after the load timeout otherwise', () => {
    const a = new StoryMachine(0);
    a.introFailed();
    a.tick(1);
    expect(a.step).toBe(1);
    const b = new StoryMachine(0);
    expect(b.tick(INTRO_LOAD_TIMEOUT_MS)).toEqual([]);
    b.tick(INTRO_LOAD_TIMEOUT_MS + 1);
    expect(b.step).toBe(1);
  });
  it('the terminal types its lines in order and the token bar drains', () => {
    const m = new StoryMachine(0);
    m.go(1, 0);
    const early = m.view(2000),
      late = m.view(23000);
    expect(early.last.length).toBeLessThan(late.last.length);
    expect(late.last.length).toBe(Math.min(17, TERMINAL_LINES.length));
    expect(early.tok).toBeGreaterThan(late.tok);
    expect(late.cap).toBe('And you never wrote a single test.');
  });
  it('declining the deal dodges three times, then the fourth decline accepts', () => {
    const m = new StoryMachine(0);
    m.go(3, 0);
    for (let i = 1; i <= 3; i++) {
      expect(m.decline(10 * i).map((f) => f.type)).toEqual(['sfx']);
      expect(m.decl).toBe(i);
      expect(m.view(10 * i).declineText).toBeDefined();
    }
    const fx = m.decline(40);
    expect(fx.some((f) => f.type === 'sfx' && f.name === 'accept')).toBe(true);
    expect(m.step).toBe(4);
  });
  it('the audit lands one finding per 3.4 s with a sound, shakes from the fourth, flashes on the eighth', () => {
    const m = new StoryMachine(0);
    m.go(4, 0);
    const kinds = (t: number) => m.tick(t).map((f) => f.type);
    expect(kinds(10)).toEqual(expect.arrayContaining(['sfx', 'auditPop']));
    expect(m.view(10).audit.filter((a) => a.shown)).toHaveLength(1);
    expect(kinds(3 * AUDIT_PER_MS + 10)).toContain('dealShake');
    expect(kinds(7 * AUDIT_PER_MS + 10)).toContain('flash');
    expect(m.view(7 * AUDIT_PER_MS + 10).audit.every((a) => a.shown)).toBe(true);
    expect(m.view(7 * AUDIT_PER_MS + 10).night).toBe(true);
  });
  it('clicking speeds up the long scenes and advances the short ones', () => {
    const m = new StoryMachine(0);
    m.go(1, 0);
    const before = m.stepAt;
    m.click(100);
    expect(m.stepAt).toBe(before - 2600);
    m.go(5, 0);
    m.click(1);
    expect(m.step).toBe(6);
    m.go(9, 0);
    expect(m.click(1).map((f) => f.type)).toEqual(['end']);
  });
  it('shatter fills shards from a rectangle', () => {
    const m = new StoryMachine(0);
    m.shatter(100, 100, 50, 30, 0);
    expect(m.shards.length).toBe(5 * 3);
  });
});
