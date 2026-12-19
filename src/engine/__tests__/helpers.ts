import { NODE, createState, type State } from '..';

/** A fresh state with overrides applied; `prompts` defaults past the scripted first pull. */
export function mk(over: Partial<State> = {}): State {
  return { ...createState('fresh', 1), prompts: 5, compute: 1e6, ...over };
}
export const allOwned = (): Record<string, number> =>
  Object.fromEntries(Object.keys(NODE).map((id) => [id, 1]));
/** Consecutive LCG seeds give near-identical first draws, so statistical loops use scrambled seeds. */
export const scramble = (i: number): number => (Math.imul(i, 2654435761) + 97) >>> 0;
export const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => scramble(i + 1));
