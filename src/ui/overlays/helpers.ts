import type { SampleResult } from '../../engine';

export { fxText } from './fxText';

/** Results that survived the verifier, with their original indexes (the tray's card identity). */
export const hitResults = (results: SampleResult[]): { res: SampleResult; idx: number }[] =>
  results
    .map((res, idx) => ({ res, idx }))
    .filter(({ res }) => res.kind === 'discovery' || res.kind === 'refine' || res.kind === 'agent');
