import type { SampleResult } from '../engine';

/** Check every pass, including results that will not fit in the tray. */
export function repeatsOnly(results: readonly SampleResult[]) {
  return (
    results.length > 0 &&
    results.every((r) => r.kind === 'refine' || r.kind === 'caught' || r.kind === 'leak')
  );
}

export function repeatSummary(results: readonly SampleResult[]) {
  let copies = 0,
    upgrades = 0,
    grounded = 0,
    rejected = 0,
    leaks = 0,
    insight = 0;
  for (const r of results) {
    if (r.kind === 'refine') {
      if (r.id) copies++;
      if (r.upgraded) upgrades++;
      if (r.grounded) grounded++;
      insight += r.insight;
    } else if (r.kind === 'caught') rejected++;
    else if (r.kind === 'leak') leaks++;
  }
  return [
    copies && (copies === 1 ? '1 copy' : copies + ' copies'),
    upgrades && upgrades + ' upgraded',
    grounded && grounded + ' grounding',
    insight && '+' + Math.round(insight).toLocaleString('en-US') + ' insight',
    rejected && rejected + ' rejected',
    leaks && leaks + ' leaked',
  ]
    .filter(Boolean)
    .join(' · ');
}
