// Read-only measurement of the accepted rules-16 banked prompts (report item 8): pnpm sim:away [--seeds 10]
// [--schedule all|commuter|once-a-day|minute-every-2h|continuous] [--json /path/to/metrics.json]
import { writeFileSync } from 'node:fs';
import { AWAY_CAP_BASE_S, TV } from '../engine';
import { cell, medianRange, number, wallTime } from './format';
import { SCHEDULES } from './schedules';
import { simSeeds } from './seeds';
import { simulate, type SessionRecord, type SimOptions, type SimResult } from './simulate';

const arg = (key: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${key}`);
  return i < 0 ? fallback : process.argv[i + 1];
};
const seeds = simSeeds(Number(arg('seeds', '10'))),
  chosen = arg('schedule', 'all'),
  casual = { stokeRate: 0.5, idleAfterAuto: true };
const cap = (s: number) => `${s / 3600} h`;
const CAP_8 = cap(AWAY_CAP_BASE_S);
interface Variant {
  id: string;
  label: string;
  opt: Partial<SimOptions>;
}
const VARIANTS: Variant[] = [
  { id: '15', label: `Rules 15 (previous, ${CAP_8} cap)`, opt: { rules: 15 } },
  { id: '16-banked', label: `Rules 16 · banked, ${CAP_8} cap`, opt: { rules: 16 } },
];
const RUNS = [
  { id: 'commuter', label: 'Commuter: 8 min play · 2 h away · 8 min play · 8 h away, 3 days', hours: 72 },
  { id: 'once-a-day', label: 'Once a day: 10 min play · 24 h away, 7 days', hours: 168 },
  {
    id: 'minute-every-2h',
    label: 'Closing the game to bank prompts: 1 min play every 2 h, 3 days',
    hours: 72,
    variants: ['15', '16-banked'],
  },
] as const;

const compact = (n: number): string =>
  n >= 1e6 ? `${number(n / 1e6)}M` : n >= 1e3 ? `${number(n / 1e3)}k` : number(n);
const share = (k: number, n: number) => (n ? `${k}/${n} (${Math.round((100 * k) / n)}%)` : '—');
const returns = (r: SimResult): SessionRecord[] => r.sessions.slice(1);
const pooled = (runs: SimResult[], get: (x: SessionRecord) => number, fmt: (n: number) => string) => {
  const v = runs.flatMap((r) => returns(r).map(get));
  return `${medianRange(v, fmt)} (${v.length} returns)`;
};
/** The Codex across every age: the in-game counter shows only the current age's artifacts. */
const codexAtEnd = (r: SimResult) => Object.keys(r.final.owned).length;
const bankedTiers = (runs: SimResult[]) => runs.flatMap((r) => r.sessions.flatMap((x) => x.bankedTiers));
const rows: { label: string; get: (runs: SimResult[]) => string }[] = [
  {
    label: 'Brass & Paper · wall clock',
    get: (g) =>
      cell(
        g.map((r) => r.ageWallAt[1]),
        wallTime,
      ),
  },
  {
    label: 'Terminal · wall clock',
    get: (g) =>
      cell(
        g.map((r) => r.ageWallAt[2]),
        wallTime,
      ),
  },
  {
    label: 'Glass · wall clock',
    get: (g) =>
      cell(
        g.map((r) => r.ageWallAt[3]),
        wallTime,
      ),
  },
  { label: 'Brass & Paper · play clock', get: (g) => cell(g.map((r) => r.ageAt[1])) },
  { label: 'Terminal · play clock', get: (g) => cell(g.map((r) => r.ageAt[2])) },
  { label: 'Glass · play clock', get: (g) => cell(g.map((r) => r.ageAt[3])) },
  { label: 'Tokens earned per return', get: (g) => pooled(g, (x) => x.tokensAway, compact) },
  { label: 'Tokens held on return', get: (g) => pooled(g, (x) => x.tokensOnReturn, compact) },
  {
    label: 'Tokens earned per return, in passes',
    get: (g) => pooled(g, (x) => x.tokensAway / x.passCost, compact),
  },
  { label: 'Hallucinations spread per away block', get: (g) => pooled(g, (x) => x.spread, number) },
  {
    label: 'Away cap bit (cap per column)',
    get: (g) => share(g.flatMap(returns).filter((x) => x.capped).length, g.flatMap(returns).length),
  },
  { label: 'Banked prompts played per return', get: (g) => pooled(g, (x) => x.bankedTiers.length, number) },
  {
    label: 'Banked prompts landing Rare or better',
    get: (g) => {
      const t = bankedTiers(g);
      return share(t.filter((x) => TV[x] >= TV.rare).length, t.length);
    },
  },
  {
    label: 'Fragile share of each return’s first 10:00',
    get: (g) =>
      pooled(
        g,
        (x) => (100 * x.fragileSeconds) / x.observedSeconds,
        (n) => `${number(n)}%`,
      ),
  },
  {
    label: 'Returns that reach Fragile',
    get: (g) =>
      share(g.flatMap(returns).filter((x) => x.fragileSeconds > 0).length, g.flatMap(returns).length),
  },
  { label: 'Codex at end of run (artifacts, all ages)', get: (g) => cell(g.map(codexAtEnd), number) },
  {
    label: 'Age at end of run (0 Stone … 3 Glass)',
    get: (g) =>
      cell(
        g.map((r) => r.finalAge),
        number,
      ),
  },
  {
    label: 'Prompts per run',
    get: (g) =>
      cell(
        g.map((r) => r.totals.prompts),
        number,
      ),
  },
  {
    label: 'Sessions · play time per run',
    get: (g) =>
      `${cell(
        g.map((r) => r.sessions.length),
        number,
      )} · ${cell(g.map((r) => r.sessions.reduce((a, x) => a + x.playSeconds, 0)))}`,
  },
];

const records: unknown[] = [];
console.log(
  `${seeds.length} paired seeds: ${seeds.join(', ')}. Casual stoking (0.5 clicks/s until auto-prompt, idle after). Tick 0.25 s; offline replay in 5 s chunks.`,
);
console.log(
  '\nCells: median [min–max] (reached/seeds) per run, or pooled over every return of every seed. Play clock m:ss, wall clock h:mm (away time included). — means not reached, not zero. A return is a session after time away; its Fragile share covers the first 10:00 of play (all 8:00 of a commuter session). Rules 16 is the default for fresh games; both variants replay up to 8 h and earn tokens for up to 4 h.\n',
);
if (chosen === 'all' || chosen === 'continuous') {
  const runs = seeds.map((seed) => {
    console.error(`continuous / 15 / ${seed}`);
    return simulate({ seed, hours: 8, rules: 15, stopAtAge: 3, bot: casual });
  });
  records.push(...runs.map((r) => ({ schedule: 'continuous', variant: '15', seed: r.seed, ageAt: r.ageAt })));
  console.log('### Reference: one continuous casual session (rules 15, up to 8 h, stops at Glass)\n');
  console.log('| Crossing | Play clock |\n| --- | --- |');
  ['Brass & Paper', 'Terminal', 'Glass'].forEach((name, i) =>
    console.log(`| ${name} | ${cell(runs.map((r) => r.ageAt[i + 1]))} |`),
  );
  console.log('');
}
for (const run of RUNS.filter((x) => chosen === 'all' || x.id === chosen)) {
  const variants = VARIANTS.filter(
    (v) => !('variants' in run) || (run.variants as readonly string[]).includes(v.id),
  );
  const groups = variants.map((v) => ({
    ...v,
    runs: seeds.map((seed) => {
      console.error(`${run.id} / ${v.id} / ${seed}`);
      const r = simulate({ seed, hours: run.hours, bot: casual, schedule: [...SCHEDULES[run.id]], ...v.opt });
      records.push({
        schedule: run.id,
        variant: v.id,
        seed,
        ageAt: r.ageAt,
        ageWallAt: r.ageWallAt,
        codex: codexAtEnd(r),
        totals: r.totals,
        sessions: r.sessions,
      });
      return r;
    }),
  }));
  console.log(`### ${run.label}\n`);
  console.log(`| Metric | ${groups.map((g) => g.label).join(' | ')} |`);
  console.log(`| --- | ${groups.map(() => '---').join(' | ')} |`);
  for (const row of rows) console.log(`| ${row.label} | ${groups.map((g) => row.get(g.runs)).join(' | ')} |`);
  console.log('');
}
const json = arg('json', '');
if (json) writeFileSync(json, `${JSON.stringify(records, null, 2)}\n`);
