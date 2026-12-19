// Markdown balance report across seeds.
import { AGENT, AGES, MILESTONES, RELICS, SET_ORDER, SETS, TNODE, chaptersFor } from '../engine';
import type { SimResult } from './simulate';

const hms = (t: number | null): string => {
  if (t == null) return '—';
  const h = Math.floor(t / 3600),
    m = Math.floor((t % 3600) / 60),
    s = Math.floor(t % 60);
  return h ? `${h}h${String(m).padStart(2, '0')}m` : m ? `${m}m${String(s).padStart(2, '0')}s` : `${s}s`;
};
const median = (xs: (number | null)[]): number | null => {
  const v = xs.filter((x): x is number => x != null).sort((a, b) => a - b);
  return v.length ? v[Math.floor((v.length - 1) / 2)] : null;
};
const reached = (xs: (number | null)[]): string => `${xs.filter((x) => x != null).length}/${xs.length}`;
const fmt = (x: number, d = 0): string => x.toLocaleString('en-US', { maximumFractionDigits: d });
const row = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`;
const table = (head: string[], rows: (string | number)[][]) =>
  [row(head), row(head.map(() => '---')), ...rows.map(row)].join('\n');

export function renderReport(runs: SimResult[], title: string, notes: string[]): string {
  const hours = runs[0].hours,
    n = runs.length;
  const L: string[] = [
    `## ${title}`,
    '',
    `${n} seeds × ${hours} simulated hours, engine tick 0.25 s. Times are medians across seeds; "reached" counts seeds that got there within the run.`,
    '',
  ];
  for (const age of AGES) {
    L.push(
      `### ${age.name} · time to each chapter`,
      '',
      table(
        ['Chapter', 'Insight needed', 'Median time', 'Reached'],
        chaptersFor(age.id, 14).map((c, i) => [
          `${c.n} ${c.name}`,
          c.at,
          hms(median(runs.map((r) => r.chapterAt[age.id][i]))),
          reached(runs.map((r) => r.chapterAt[age.id][i])),
        ]),
      ),
      '',
    );
    L.push(
      `### ${age.name} · omens`,
      '',
      table(
        ['Omen', 'Median time', 'Reached'],
        age.omens.map((o) => [
          o.riddle,
          hms(median(runs.map((r) => r.omenAt[age.id][o.id]))),
          reached(runs.map((r) => r.omenAt[age.id][o.id])),
        ]),
      ),
      '',
    );
  }
  L.push(
    '### Age crossings',
    '',
    table(
      ['Age', 'Median time begun', 'Reached'],
      AGES.map((a) => [
        a.name,
        hms(median(runs.map((r) => r.ageAt[a.id]))),
        reached(runs.map((r) => r.ageAt[a.id])),
      ]),
    ),
    '',
  );
  const hudKeys = [
    'squad',
    'codex',
    'log',
    'context',
    'harness',
    'numbers',
    'sampler',
    'debt',
    'quant',
    'stop',
    'auto',
  ] as const;
  L.push(
    '### HUD unlocks',
    '',
    table(
      ['Piece', 'Median time', 'Reached'],
      hudKeys.map((k) => [k, hms(median(runs.map((r) => r.hudAt[k]))), reached(runs.map((r) => r.hudAt[k]))]),
    ),
    '',
  );
  L.push(
    '### Harness keystones',
    '',
    table(
      ['Node', 'Median time', 'Reached'],
      Object.keys(runs[0].keystoneAt).map((k) => [
        `${TNODE[k].name} (${k})`,
        hms(median(runs.map((r) => r.keystoneAt[k]))),
        reached(runs.map((r) => r.keystoneAt[k])),
      ]),
    ),
    '',
  );
  L.push(
    '### Sets mastered (all pieces found)',
    '',
    table(
      ['Set', 'Size', 'Median time', 'Reached'],
      SET_ORDER.map((k) => [
        SETS[k].name,
        SETS[k].pieces.length,
        hms(median(runs.map((r) => r.masteredAt[k]))),
        reached(runs.map((r) => r.masteredAt[k])),
      ]),
    ),
    '',
  );
  L.push(
    '### Codex milestones',
    '',
    table(
      ['Milestone', 'Discoveries', 'Median time', 'Reached'],
      MILESTONES.map((m, i) => [
        m.text,
        `${Math.ceil(m.pct * 58)} / ${Math.ceil(m.pct * 51)}`,
        hms(median(runs.map((r) => r.milestoneAt[i]))),
        reached(runs.map((r) => r.milestoneAt[i])),
      ]),
    ),
    '',
  );
  L.push(
    '### Legendary grades and anachronisms',
    '',
    table(
      ['Event', 'Median time', 'Reached'],
      [
        [
          'First artifact at Legendary grade',
          hms(median(runs.map((r) => r.legendGradeAt))),
          reached(runs.map((r) => r.legendGradeAt)),
        ],
        [
          'First legendary power live in context',
          hms(median(runs.map((r) => r.legendPowerAt))),
          reached(runs.map((r) => r.legendPowerAt)),
        ],
        ...RELICS.map((x) => [
          `Anachronism · ${x.name}`,
          hms(median(runs.map((r) => r.relicAt[x.id]))),
          reached(runs.map((r) => r.relicAt[x.id])),
        ]),
      ],
    ),
    '',
  );
  L.push(
    '### Models recruited',
    '',
    table(
      ['Model', 'Tier', 'Median time', 'Reached'],
      Object.keys(AGENT).map((a) => [
        AGENT[a].name,
        AGENT[a].tier,
        hms(median(runs.map((r) => r.agentAt[a] ?? null))),
        reached(runs.map((r) => r.agentAt[a] ?? null)),
      ]),
    ),
    '',
  );
  // Curves: median across seeds at fixed checkpoints.
  const checkpoints = [
    1, 2, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 480, 600, 720, 960, 1200, 1440,
  ].filter((m) => m <= hours * 60);
  const at = (r: SimResult, min: number) =>
    r.samples.find((s) => s.t >= min * 60 - 1e-6) ?? r.samples[r.samples.length - 1];
  const med = (min: number, f: (s: ReturnType<typeof at>) => number) =>
    median(runs.map((r) => f(at(r, min))))!;
  L.push(
    '### Curves (median across seeds)',
    '',
    table(
      [
        'Minute',
        'Tokens',
        'Insight',
        'Age.Ch',
        'Debt',
        'Stage',
        'Bugs',
        'Codex',
        'Tree pts',
        'Income/s',
        'Pass cost',
        'Verifier',
        'Squad',
        'Ctx',
        'Mastered',
        'Legendary',
        'Powers',
        'Relics',
        'Tune lv',
        'Prompts',
      ],
      checkpoints.map((m) => [
        m,
        fmt(med(m, (s) => s.compute)),
        fmt(med(m, (s) => s.insight)),
        `${med(m, (s) => s.age)}.${med(m, (s) => s.chapter)}`,
        fmt(
          med(m, (s) => s.debt),
          1,
        ),
        med(m, (s) => s.debtStage),
        med(m, (s) => s.bugs),
        med(m, (s) => s.codexN),
        med(m, (s) => s.treePoints),
        fmt(
          med(m, (s) => s.income),
          2,
        ),
        fmt(
          med(m, (s) => s.passCost),
          1,
        ),
        `${fmt(med(m, (s) => s.catchRate) * 100)}%`,
        med(m, (s) => s.slots),
        med(m, (s) => s.ctxSlots),
        med(m, (s) => s.mastered),
        med(m, (s) => s.legendary),
        med(m, (s) => s.powers),
        med(m, (s) => s.relics),
        med(m, (s) => s.tuneLv),
        fmt(med(m, (s) => s.prompts)),
      ]),
    ),
    '',
  );
  // Debt over time: share of samples per stage.
  const stageShare = runs.flatMap((r) => r.samples.map((s) => s.debtStage));
  const share = (st: number) =>
    `${fmt((100 * stageShare.filter((x) => x === st).length) / stageShare.length)}%`;
  L.push(
    '### Debt over time (share of minutes spent in each stage, all seeds)',
    '',
    table(
      ['Clean', 'Messy', 'Fragile', 'Brittle', 'Crisis'],
      [[share(0), share(1), share(2), share(3), share(4)]],
    ),
    '',
  );
  L.push(
    '### Totals per seed',
    '',
    table(
      [
        'Seed',
        'Prompts',
        'Samples',
        'Caught',
        'Leaked',
        'Stokes',
        'Fixes',
        'Reviews',
        'Tunes (tokens)',
        'Final tokens',
        'Final insight',
        'Codex',
        'Legendary',
        'Relics',
        'Tree pts',
        'Events',
      ],
      runs.map((r) => [
        r.seed,
        r.totals.prompts,
        r.totals.samples,
        r.totals.caught,
        r.totals.leaked,
        r.totals.stokes,
        r.totals.fixes,
        r.totals.reviews,
        `${r.totals.tunes} (${fmt(r.totals.tuneSpent)})`,
        fmt(r.final.compute),
        fmt(r.final.insight),
        `${Object.keys(r.final.owned).length}/109 · age ${r.finalAge}`,
        r.samples[r.samples.length - 1].legendary,
        Object.keys(r.final.relics).length,
        Object.entries(r.final.tree).reduce((a, [k, v]) => a + (k === 'core' ? 0 : v), 0),
        Object.values(r.totals.events).reduce((a, b) => a + b, 0),
      ]),
    ),
    '',
  );
  if (notes.length) L.push('### Notes', '', ...notes.map((x) => `- ${x}`), '');
  return L.join('\n');
}
