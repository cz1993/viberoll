import { describe, expect, it } from 'vitest';
import { EVENT, EVENTS, EVENT_MIN_PROMPTS, createState, derive, resolveChoice, tick, type State } from '..';
import { mk, scramble } from './helpers';

const ready = (seed: number, over: Partial<State> = {}): State =>
  mk({ seed: scramble(seed), prompts: 10, clock: 69.9, nextEventAt: 70, compute: 1000, ...over });
const firstEvent = (id: string, over: Partial<State> = {}) => {
  for (let seed = 1; seed <= 500; seed++) {
    const s = ready(seed, over),
      t = tick(s, 0.2);
    if (t.event?.id === id) return { s, t };
  }
  throw new Error('no ' + id);
};

describe('events: scheduling', () => {
  it('weights sum as designed: 7 good, 5 bad, 2 choices', () => {
    const v13 = EVENTS.filter((e) => !e.v);
    expect(v13.filter((e) => e.good)).toHaveLength(7);
    expect(v13.filter((e) => e.good === false)).toHaveLength(5);
    expect(v13.filter((e) => e.choice)).toHaveLength(2);
    expect(EVENTS.filter((e) => e.v === 14)).toHaveLength(9);
    expect(EVENT_MIN_PROMPTS).toBe(10);
  });
  it('nothing fires before 10 prompts or before the scheduled time', () => {
    expect(createState().nextEventAt).toBe(70);
    for (let seed = 1; seed <= 50; seed++) {
      expect(tick(ready(seed, { prompts: 9 }), 0.2).event).toBeNull();
      expect(tick(ready(seed, { clock: 60 }), 0.2).event).toBeNull();
    }
  });
  it('fires at the scheduled time and books the next one 45–90 s later', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const t = tick(ready(seed), 0.2);
      expect(t.event).not.toBeNull();
      expect(t.state.nextEventAt).toBeGreaterThanOrEqual(70.1 + 45);
      expect(t.state.nextEventAt).toBeLessThan(70.1 + 90);
    }
  });
  it('Accepted answer is never drawn when there are no bugs', () => {
    for (let seed = 1; seed <= 300; seed++) expect(tick(ready(seed), 0.2).event?.id).not.toBe('answer');
  });
});

describe('events: effects', () => {
  it('timed events add their effect until they expire', () => {
    const { t } = firstEvent('lucky');
    expect(t.state.events).toEqual([{ id: 'lucky', until: expect.closeTo(110.1, 5) }]);
    expect(derive(t.state).luck).toBeCloseTo(1);
    expect(derive(tick(t.state, 41).state).luck).toBe(0);
  });
  it('Token rain pays 40 + 45 s of income + 3 passes', () => {
    const { s, t } = firstEvent('tokenRain');
    const d = derive(s);
    expect(t.event?.amount).toBe(Math.round(40 + d.income * 45 + d.passCost * 3));
    expect(t.state.compute).toBeCloseTo(s.compute + d.income * 0.2 + t.event!.amount!, 6);
  });
  it('Eureka makes the next 3 samples Rare or better', () => {
    const { t } = firstEvent('eureka');
    expect(t.state.eureka).toBe(3);
  });
  it('Dependency hell spawns three bugs; Accepted answer fixes the two oldest', () => {
    const { t } = firstEvent('depHell');
    expect(t.event?.bugs).toHaveLength(3);
    expect(t.state.quirks).toHaveLength(3);
    expect(t.state.leaked).toBe(3);
    const q = (i: number) => ({
      id: 'q' + i,
      name: 'x',
      fam: 'nature' as const,
      w: 2,
      e: 3,
      at: [i, i] as const,
      born: 0,
    });
    const { t: fixed } = firstEvent('answer', { quirks: [q(1), q(2), q(3)], debt: 9 });
    expect(fixed.state.quirks.map((x) => x.id)).toEqual(['q3']);
    expect(fixed.state.debt).toBe(3);
    expect(fixed.event?.fixed).toEqual([
      [1, 1],
      [2, 2],
    ]);
  });
});

describe('events: choices', () => {
  it('a choice waits 30 s, blocks other events, then expires unanswered', () => {
    const { t } = firstEvent('deal');
    expect(t.state.pendingChoice).toEqual({ id: 'deal', until: expect.closeTo(100.1, 5) });
    const later = tick({ ...t.state, nextEventAt: 0 }, 10);
    expect(later.event).toBeNull();
    expect(later.state.pendingChoice).not.toBeNull();
    expect(tick({ ...later.state, nextEventAt: 1e9 }, 25).state.pendingChoice).toBeNull();
  });
  it('The Deal: bet half, win chance = verifier catch rate', () => {
    const { t } = firstEvent('deal');
    const base = { ...t.state, compute: 1000, rules: 13 };
    expect(resolveChoice(base, false)).toMatchObject({
      result: { id: 'deal', yes: false },
      state: { compute: 1000, pendingChoice: null },
    });
    let wins = 0,
      n = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const r = resolveChoice({ ...base, seed: scramble(seed) }, true);
      expect(r.result).toMatchObject({ bet: 500, odds: 0.5 });
      expect(r.state.compute).toBe(r.result!.win ? 1500 : 500);
      n++;
      if (r.result!.win) wins++;
    }
    expect(wins / n).toBeCloseTo(0.5, 1);
  });
  it('Ship it tonight: tokens now (60 s of income + 20), four new bugs', () => {
    const { t } = firstEvent('shipIt');
    const d = derive(t.state),
      r = resolveChoice(t.state, true);
    expect(r.result?.gain).toBe(Math.round(60 * d.income + 20));
    expect(r.result?.bugs).toHaveLength(4);
    expect(r.state.quirks).toHaveLength(4);
    expect(r.state.compute).toBeCloseTo(t.state.compute + r.result!.gain!);
  });
  it('resolving with no pending choice is a no-op', () => {
    const s = createState();
    expect(resolveChoice(s, true).state).toBe(s);
  });
});

describe('events v14: chains, legendary events, boosts', () => {
  const v13 = (over: Partial<State> = {}) => ready(1, { rules: 13, ...over });
  it('v13 rules never draw a v14 event; v14 rules do', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const id = tick(ready(seed, { rules: 13 }), 0.2).event?.id;
      expect(EVENT[id!].v ?? 13).toBe(13);
    }
    let seen = 0;
    for (let seed = 1; seed <= 600; seed++)
      if ((EVENT[tick(ready(seed), 0.2).event!.id].v ?? 13) === 14) seen++;
    expect(seen).toBeGreaterThan(60);
    expect(derive(v13())).toBeDefined();
  });
  it('a chain schedules its follow-up, which fires at its time even before the next regular event', () => {
    let chained: ReturnType<typeof tick> | null = null,
      src: State | null = null;
    for (let seed = 1; seed <= 2000 && !chained; seed++) {
      const s = ready(seed),
        t = tick(s, 0.2);
      if (t.event?.id === 'rateLimit' && t.state.nextForced) {
        chained = t;
        src = s;
      }
    }
    expect(chained).not.toBeNull();
    expect(src).not.toBeNull();
    expect(chained!.state.nextForced).toMatchObject({ id: 'quotaReset' });
    expect(chained!.state.nextForced!.at).toBeCloseTo(chained!.state.clock + 40, 5);
    const later = tick({ ...chained!.state, nextEventAt: 1e9 }, 40.1);
    expect(later.event?.id).toBe('quotaReset');
    expect(later.state.nextForced).toBeNull();
    expect(later.state.compute).toBeGreaterThan(chained!.state.compute + 40);
  });
  it('a regression wave spawns two regression-named bugs', () => {
    const { t } = firstEvent('regressWave');
    expect(t.state.quirks).toHaveLength(2);
    expect(t.state.quirks.every((q) => q.regression)).toBe(true);
  });
  it('Festival makes every set count owned pieces for its duration', () => {
    const { t } = firstEvent('festival', { owned: { stone: 1, flint: 1 }, context: [] });
    expect(derive(t.state).sets.find((x) => x.id === 'pair')).toMatchObject({
      rule: 'owned',
      count: 2,
      stage: 1,
    });
    expect(derive(tick(t.state, 61).state).sets.find((x) => x.id === 'pair')!.count).toBe(0);
  });
  it('The audit: paying costs 20%; letting it look is a coin flip for three bugs', () => {
    const { t } = firstEvent('audit');
    const base = { ...t.state, compute: 1000 };
    const paid = resolveChoice(base, true);
    expect(paid.result?.paid).toBe(200);
    expect(paid.state.compute).toBe(800);
    let bugged = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const r = resolveChoice({ ...base, seed: scramble(seed) }, false);
      if (r.result?.bugs?.length) {
        bugged++;
        expect(r.result.bugs).toHaveLength(3);
      }
      expect(r.state.compute).toBe(1000);
    }
    expect(bugged / 200).toBeCloseTo(0.5, 1);
  });
  it('The Benchmark: pay 30%; a win (chance = verifier) boosts the lead model’s skill, capped at +100%', () => {
    const { t } = firstEvent('benchmark');
    const base = { ...t.state, compute: 1000, agentBoost: { ember: 0.9 } };
    let wins = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const r = resolveChoice({ ...base, seed: scramble(seed) }, true);
      expect(r.result?.paid).toBe(300);
      expect(r.state.compute).toBe(700);
      if (r.result?.win) {
        wins++;
        expect(r.result.boosted).toBe('ember');
        expect(r.state.agentBoost.ember).toBe(1);
      }
    }
    expect(wins / 200).toBeCloseTo(derive(base).catchRate, 1);
    const d = derive({ ...base, agentBoost: { ember: 1 } });
    expect(d.members[0].dist.slop).toBeLessThan(derive(base).members[0].dist.slop);
  });
});
