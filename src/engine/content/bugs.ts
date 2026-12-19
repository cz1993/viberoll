// Hallucination bugs ("quirks"): families with set debuffs, names, and late-game regressions.
import type { Fx } from './fx';

export const BUG_FAMILY_IDS = ['physics', 'luck', 'counting', 'nature'] as const;
export type BugFamily = (typeof BUG_FAMILY_IDS)[number];
export const BUG_FAMILIES: Record<
  BugFamily,
  { name: string; short: string; fx: Record<number, Fx>; text: Record<number, string> }
> = {
  physics: {
    name: 'Bad physics',
    short: 'PHYSICS',
    fx: { 2: { bugCost: 0.15 }, 3: { bugCost: 0.4 } },
    text: { 2: 'Costs +15%.', 3: 'Costs +40%.' },
  },
  luck: {
    name: 'Superstition',
    short: 'SUPERSTITION',
    fx: { 2: { bugCatch: 0.08 }, 3: { bugCatch: 0.2 } },
    text: { 2: 'Verifier −8%.', 3: 'Verifier −20%.' },
  },
  counting: {
    name: 'Bad math',
    short: 'BAD MATH',
    fx: { 2: { bugInsight: 0.15 }, 3: { bugInsight: 0.35 } },
    text: { 2: 'Insight −15%.', 3: 'Insight −35%.' },
  },
  nature: {
    name: 'Nature myths',
    short: 'MYTHS',
    fx: { 2: { bugIncome: 0.15 }, 3: { bugIncome: 0.35 } },
    text: { 2: 'Token income −15%.', 3: 'Token income −35%.' },
  },
};
export const QUIRK_NAMES: readonly (readonly [string, BugFamily])[] = [
  ['Triangular cart rollers', 'physics'],
  ['Square wheel prototype', 'physics'],
  ['Water flows uphill on feast days', 'physics'],
  ['Phlogiston fire theory', 'physics'],
  ['Throw spears backwards for luck', 'luck'],
  ['Trial by crab combat', 'luck'],
  ['Ochre cures everything', 'luck'],
  ['Sleep under the waterfall', 'luck'],
  ['Counting stops at three', 'counting'],
  ['Name every pebble', 'counting'],
  ['Two plus two is fish', 'counting'],
  ['Zero is a myth', 'counting'],
  ['Rocks are shy', 'nature'],
  ['The moon is a hole in the sky', 'nature'],
  ['Clouds are escaped sheep', 'nature'],
  ['Mammoths are a rumour', 'nature'],
  ['Fire is a small angry animal', 'nature'],
  ['Eat the glowing berries', 'nature'],
];
export const REGRESSIONS: readonly string[] = [
  'Fire now needs two rocks',
  'Spears point backwards since the update',
  'Counting skips the number four',
  'Pots leak only on Tuesdays',
  'The wheel is square again',
  'Ochre turned everyone blue',
  'Flint stopped sparking after a refactor',
  'Hunts start before breakfast',
  'The tally reset itself',
  'Wolves forgot their names',
];
/** Bugs stop multiplying past this many. */
export const MAX_BUGS = 16;
