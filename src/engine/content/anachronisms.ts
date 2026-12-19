// Anachronisms: the Mythic tier (rules 14). Unique artifacts from no era, dropped here by accident: a Mythic draw
// finds one not yet owned, in any age. Each carries one rule of its own rather than a number, is always active,
// never sits in context and survives every crossing. Decided 2026-10-22.
import type { Fx } from './fx';

export interface Relic {
  id: string;
  name: string;
  /** Effect line (style guide: one effect, no verbs where possible). */
  text: string;
  blurb: string;
  art: string;
  fx: Fx;
}
export const RELICS: readonly Relic[] = [
  {
    id: 'monolith',
    name: 'Black monolith',
    text: 'The first sample of every prompt is at least Rare.',
    blurb: 'Smooth, cold, and exactly 1 : 4 : 9. The models refuse to sample near it unless asked nicely.',
    art: 'relic-monolith',
    fx: { firstSampleRare: true },
  },
  {
    id: 'oracle',
    name: 'Pocket oracle',
    text: 'The age’s breakthrough lands in half the prompts · recipes attune twice as fast.',
    blurb: 'A slab of glass that answers questions. 2% battery, and it has been 2% for a very long time.',
    art: 'relic-oracle',
    fx: { breakFast: true, attuneSpeed: 1 },
  },
  {
    id: 'probe',
    name: 'Probe seed',
    text: '+1 squad slot · models never retire at a crossing.',
    blurb:
      'It was meant to copy itself across a galaxy. It settled for copying your roster into the next age.',
    art: 'relic-probe',
    fx: { agents: 1, keepModels: true },
  },
  {
    id: 'rosetta',
    name: 'Rosetta chip',
    text: 'Set bonuses of earlier ages stay live.',
    blurb: 'Three scripts etched at a scale no eye can read. One of them is a changelog.',
    art: 'relic-rosetta',
    fx: { legacySetsLive: true },
  },
  {
    id: 'starfall',
    name: 'Starfall alloy',
    text: 'Every leaked hallucination also arms one grounding charge.',
    blurb: 'Fell on a Tuesday. Does not rust, does not ring, does not belong to the periodic table yet.',
    art: 'relic-starfall',
    fx: { leaksGround: true },
  },
  {
    id: 'engine',
    name: 'Dreaming engine',
    text: 'Auto-prompt may run twice as fast · auto 25% faster.',
    blurb: 'It hums at night and the prompts keep coming. Nobody has found the off switch, or the on switch.',
    art: 'relic-engine',
    fx: { autoFloorHalf: true, autoPct: 0.25 },
  },
  {
    id: 'coin',
    name: 'Time-worn coin',
    text: 'When the tokens run dry, the coin pays one pass a minute.',
    blurb: 'A face no one recognises on one side, a date that has not happened on the other.',
    art: 'relic-coin',
    fx: { freePassCoin: true },
  },
  {
    id: 'compiler',
    name: 'The last compiler',
    text: 'Code reviews cost half and finish at once.',
    blurb: 'Compiles anything, including intentions. The warnings are in a language that does not exist yet.',
    art: 'relic-compiler',
    fx: { reviewDiscount: 0.5, reviewSpeed: 99 },
  },
];
export const RELIC: Readonly<Record<string, Relic>> = Object.fromEntries(RELICS.map((r) => [r.id, r]));
/** How relics are drawn around the fire, by index. */
export const RELIC_RING = { rx: 92, ry: 44, cx: 720, cy: 404 } as const;
export const relicPos = (i: number): readonly [number, number] => {
  const a = -Math.PI / 2 + (i / RELICS.length) * Math.PI * 2;
  return [
    Math.round(RELIC_RING.cx + Math.cos(a) * RELIC_RING.rx),
    Math.round(RELIC_RING.cy + Math.sin(a) * RELIC_RING.ry),
  ];
};
