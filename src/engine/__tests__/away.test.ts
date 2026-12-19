import { describe, expect, it } from 'vitest';
import { AWAY_CAP_BASE_S, BANKED_PROMPTS_MAX, BANKED_PROMPT_AWAY_S, awayCapS, derive, prompt } from '..';
import { applyOffline } from '../../game/offline';
import { migrateState } from '../../game/save';
import { mk, seeds } from './helpers';

const r16 = (over = {}) => mk({ rules: 16, ...over });

describe('away cap', () => {
  it.each([13, 14, 15, 16])(
    'freezes the token balance at four hours without truncating other progress in rules %i',
    (rules) => {
      const state = mk({ rules, compute: 50, prompts: 45 });
      const full = applyOffline(state, 14400);
      expect(applyOffline(state, 14399).state.compute).toBeLessThan(full.state.compute);
      for (const away of [14400.1, 14401, 28800, 86400]) {
        const result = applyOffline(state, away);
        expect(result.report.tokenSeconds).toBe(14400);
        expect(result.report.tokens).toBe(full.report.tokens);
        expect(result.state.compute).toBe(full.state.compute);
        expect(result.state.clock).toBeCloseTo(state.clock + Math.min(away, 28800));
      }
    },
  );
  it.each([13, 14, 15, 16])('keeps the 8 h cap under rules %i', (rules) => {
    const s = mk({ rules });
    expect(AWAY_CAP_BASE_S).toBe(8 * 3600);
    expect(awayCapS(s)).toBe(AWAY_CAP_BASE_S);
    expect(applyOffline(s, 24 * 3600).report).toMatchObject({ seconds: 8 * 3600, capped: true });
  });
});

describe('rules-16 banked prompts', () => {
  it('banks one prompt per two hours away, at most four held, and none under rules 15', () => {
    const banked = (h: number, over = {}) => applyOffline(r16(over), h * 3600);
    expect(BANKED_PROMPT_AWAY_S).toBe(7200);
    expect([1.9, 2, 5, 8, 24].map((h) => banked(h).report.banked)).toEqual([0, 1, 2, 4, 4]);
    expect(banked(8).state.banked).toBe(4);
    let s = r16();
    for (const expected of [1, 2, 3, 4, 4]) {
      const next = applyOffline(s, 2 * 3600);
      expect(next.report.banked).toBe(expected - (s.banked ?? 0));
      s = next.state;
      expect(s.banked).toBe(expected);
    }
    expect(s.banked).toBe(BANKED_PROMPTS_MAX);
    expect(banked(4, { banked: 3 })).toMatchObject({ report: { banked: 1 }, state: { banked: 4 } });
    const today = applyOffline(mk({ rules: 15 }), 8 * 3600);
    expect(today.report.banked).toBe(0);
    expect('banked' in today.state).toBe(false);
  });

  it('a manual prompt spends one: no tokens, one pass, outside the stop rule', () => {
    for (const seed of seeds(50)) {
      const s = r16({ seed, banked: 2, compute: 0, target: 'ssr', budget: 10, seen: { ssr: true } });
      expect(derive(s).stopUnlocked).toBe(false);
      const stop = { ...s, tree: { ...s.tree, s3: 1 } };
      expect(derive(stop).stopUnlocked).toBe(true);
      for (const st of [s, stop]) {
        const r = prompt(st, null, true);
        expect(r.error).toBeUndefined();
        expect(r).toMatchObject({ banked: true, passes: 1, spent: 0, target: 'any' });
        expect(r.state.banked).toBe(1);
        expect(r.state.prompts).toBe(st.prompts + 1);
        expect(r.state.compute).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('auto-prompt and rules 15 never spend a banked prompt', () => {
    for (const seed of seeds(50)) {
      const s = r16({ seed, banked: 2 });
      const auto = prompt(s);
      expect(auto.state.banked).toBe(2);
      expect(auto.banked).toBeUndefined();
      expect(auto.spent).toBeGreaterThan(0);
      const r15 = { ...s, rules: 15 };
      expect(prompt(r15, null, true)).toEqual(prompt(r15));
    }
    expect(prompt(r16({ banked: 1, compute: 0 })).error).toBe('compute');
  });

  it('a review in progress blocks the prompt and keeps the banked prompt', () => {
    const s = r16({ banked: 1, review: { t0: 0, dur: 10, cost: 0, n: 0 } as never });
    expect(prompt(s, null, true)).toMatchObject({ error: 'review', state: { banked: 1 } });
  });

  it.each([14, 15, 16])(
    'loads rules %i saves without changing their version or losing banked prompts',
    (rules) => {
      const old = mk({ rules });
      expect(migrateState(old)).toMatchObject({ rules, banked: 0 });
      expect(migrateState({ ...old, banked: 3 })).toMatchObject({ rules, banked: 3 });
    },
  );
});
