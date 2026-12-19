// Read-only comparison: pnpm sim:first [--hours 8] [--variant all|14|15]
// [--profile all|active|casual|never-clicks|no-purchase] [--json /path/to/metrics.json]
import { writeFileSync } from 'node:fs';
import type { BotOptions } from './bot';
import { cell, number, percent } from './format';
import { simSeeds } from './seeds';
import { simulate, type SimResult } from './simulate';

const arg = (key: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${key}`);
  return i < 0 ? fallback : process.argv[i + 1];
};
const hours = Number(arg('hours', '8'));
if (!Number.isFinite(hours) || hours < 1 / 6) throw new Error('--hours must be at least 1/6 (ten minutes)');
const variants = [
  { id: '14', label: 'Rules 14', rules: 14 },
  { id: '15', label: 'Rules 15', rules: 15 },
];
const profiles: { id: string; label: string; bot: Partial<BotOptions> }[] = [
  { id: 'active', label: 'Active', bot: { stokeRate: 2, idleAfterAuto: false } },
  { id: 'casual', label: 'Casual', bot: { stokeRate: 0.5, idleAfterAuto: true } },
  { id: 'never-clicks', label: 'Never clicks (no stoking)', bot: { stokeRate: 0 } },
  {
    id: 'no-purchase',
    label: 'No stoking or Harness purchases (10-minute stress case)',
    bot: { stokeRate: 0, buyHarness: false },
  },
];
const chosenVariant = arg('variant', 'all'),
  chosenProfile = arg('profile', 'all');
if (chosenVariant !== 'all' && !variants.some((v) => v.id === chosenVariant))
  throw new Error('Unknown variant');
if (chosenProfile !== 'all' && !profiles.some((p) => p.id === chosenProfile))
  throw new Error('Unknown profile');
const seeds = simSeeds(10);
const metrics: { label: string; get: (r: SimResult) => number | null; fmt?: (n: number) => string }[] = [
  { label: 'First leak / debt HUD', get: (r) => r.hudAt.debt },
  { label: 'First Harness node', get: (r) => r.firstNodeAt },
  { label: 'Learning window closes', get: (r) => r.learningWindowEndAt },
  { label: 'First Rare', get: (r) => r.tierSeenAt.rare },
  { label: 'First Epic', get: (r) => r.tierSeenAt.ssr },
  { label: 'Stop rule', get: (r) => r.hudAt.stop },
  { label: 'Auto-prompt', get: (r) => r.hudAt.auto },
  { label: 'Brass & Paper · ageAt[1]', get: (r) => r.ageAt[1] },
  { label: 'Terminal · ageAt[2]', get: (r) => r.ageAt[2] },
  { label: 'Glass · ageAt[3]', get: (r) => r.ageAt[3] },
  { label: 'Hallucinations at 5:00', get: (r) => r.opening.hallucinations5, fmt: number },
  { label: 'Hallucinations at 10:00', get: (r) => r.opening.hallucinations10, fmt: number },
  { label: 'First 10:00 at Fragile or worse', get: (r) => r.opening.fragileSeconds / 6, fmt: percent },
];
const records: unknown[] = [];
console.log(
  `10 paired seeds: ${seeds.join(', ')}. Tick 0.25 s; maximum ${hours * 60}:00 per full-arc run, stopping at Glass after at least 10:00. Stress case: 10:00.`,
);
console.log(
  '\nCells: median [min–max] (reached/10); times are play-clock m:ss, rounded to nearest second. Medians use reached seeds only; — means not reached, not zero. Fragile exposure integrates tick observations. Auto/stop may occur in any age. Rules 14 has no learning window.\n',
);
for (const profile of profiles.filter((p) => chosenProfile === 'all' || p.id === chosenProfile)) {
  const groups = variants
    .filter((v) => chosenVariant === 'all' || v.id === chosenVariant)
    .map((variant) => {
      const runs = seeds.map((seed) => {
        console.error(`${profile.id} / ${variant.id} / ${seed}`);
        const r = simulate({
          seed,
          hours: profile.id === 'no-purchase' ? 1 / 6 : hours,
          rules: variant.rules,
          stopAtAge: 3,
          bot: profile.bot,
        });
        records.push({
          profile: profile.id,
          variant: variant.id,
          seed,
          end: r.final.clock,
          firstNodeAt: r.firstNodeAt,
          windowEndAt: r.learningWindowEndAt,
          hudAt: r.hudAt,
          tierSeenAt: r.tierSeenAt,
          ageAt: r.ageAt,
          opening: r.opening,
        });
        return r;
      });
      return { ...variant, runs };
    });
  console.log(`### ${profile.label}\n`);
  console.log(`| Metric | ${groups.map((g) => g.label).join(' | ')} |`);
  console.log(`| --- | ${groups.map(() => '---').join(' | ')} |`);
  for (const m of metrics)
    console.log(`| ${m.label} | ${groups.map((g) => cell(g.runs.map(m.get), m.fmt)).join(' | ')} |`);
  console.log(
    `| Fragile opening · any reach by 10:00 | ${groups.map((g) => `${g.runs.filter((r) => r.opening.reachedFragile).length}/10`).join(' | ')} |`,
  );
  console.log(
    `| Fragile or worse for ≥5:00 of first 10:00 | ${groups.map((g) => `${g.runs.filter((r) => r.opening.fragileSeconds >= 300).length}/10`).join(' | ')} |`,
  );
  console.log(
    `| First leak before first node | ${groups.map((g) => `${g.runs.filter((r) => r.hudAt.debt != null && (r.firstNodeAt == null || r.hudAt.debt < r.firstNodeAt)).length}/10`).join(' | ')} |\n`,
  );
}
const json = arg('json', '');
if (json) writeFileSync(json, `${JSON.stringify(records, null, 2)}\n`);
