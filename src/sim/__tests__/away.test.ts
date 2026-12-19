import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { simulate } from '../simulate';
import { SCHEDULES } from '../schedules';
import baseline from './rules15-baseline.json';

const hash = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex');

describe('away measurement', () => {
  // Final states generated before rules 16 existed (main 58dd722 engine), ten minutes at dt=0.25.
  it.each(baseline.continuous)(
    'keeps a continuous rules-15 run byte-identical for seed $seed / $bot',
    ({ seed, bot, sha256 }) => {
      const r = simulate({ hours: 1 / 6, seed, rules: 15, bot });
      expect(hash(r.final)).toBe(sha256);
    },
    30000,
  );

  // Generated with the v0.1.3 simulation. For long absences, take the token balance at
  // four hours and all other state from the full replay before starting the next session.
  it.each(baseline.schedule)(
    'matches the four-hour token baseline in rules 15 for $schedule / $hours h / seed $seed',
    ({ schedule, hours, seed, bot, sha256 }) => {
      const r = simulate({
        hours,
        seed,
        rules: 15,
        bot,
        schedule: [...SCHEDULES[schedule as keyof typeof SCHEDULES]],
      });
      expect(hash(r.final)).toBe(sha256);
    },
    30000,
  );

  it('plays sessions on the wall clock and replays the time away', () => {
    const r = simulate({
      hours: 12,
      seed: 20261020,
      bot: { stokeRate: 0.5, idleAfterAuto: true },
      schedule: [...SCHEDULES.commuter],
    });
    // Sessions start at 0:00, 2:08 and 10:16; the 2 h block after the third would end past 12 h.
    expect(r.sessions.map((x) => x.wallAt)).toEqual([0, 7680, 36960]);
    expect(r.sessions.map((x) => x.playAt)).toEqual([0, 480, 960]);
    expect(r.sessions.map((x) => x.away)).toEqual([0, 7200, 28800]);
    expect(r.sessions.every((x) => !x.capped && x.observedSeconds === 480)).toBe(true);
    expect(r.sessions[1].tokensAway).toBeGreaterThan(0);
    expect(r.final.clock).toBe(24 * 60 + 7200 + 28800);
  }, 30000);

  it('under rules 16 banks prompts while away and plays them first on return', () => {
    const casual = { stokeRate: 0.5, idleAfterAuto: true },
      run = (rules: number) =>
        simulate({
          hours: 12,
          seed: 20261020,
          rules,
          bot: casual,
          schedule: [...SCHEDULES.commuter],
        });
    const banked = run(16);
    expect(banked.sessions.map((x) => x.banked)).toEqual([0, 1, 4]);
    expect(banked.sessions.map((x) => x.bankedTiers.length)).toEqual([0, 1, 4]);
    expect(banked.final.banked).toBe(0);
    const previous = run(15);
    expect(previous.sessions.every((x) => x.banked === 0 && !x.bankedTiers.length)).toBe(true);
    const daily = simulate({
      hours: 26,
      seed: 20261020,
      rules: 16,
      bot: casual,
      schedule: [...SCHEDULES['once-a-day']],
    });
    expect(daily.sessions[1]).toMatchObject({
      away: 24 * 3600,
      awayApplied: 8 * 3600,
      capped: true,
      banked: 4,
    });
  }, 30000);
});
