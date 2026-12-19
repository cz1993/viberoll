// Tier odds, quantization presets, duplicate levelling and attunement thresholds (v13 numbers).
// Rules 14 (2026-10-22): Legendary sits between Epic (the tier still called `ssr` in code) and Mythic; Mythic is the
// anachronisms' tier. Under v13 rules Legendary never draws (base 0 here; the rules-14 odds live in mechanics.ts).
export const TIERS = ['slop', 'common', 'rare', 'ssr', 'legendary', 'mythic'] as const;
export type Tier = (typeof TIERS)[number];
export type HitTier = Exclude<Tier, 'slop'>;
export const HIT_TIERS = [
  'common',
  'rare',
  'ssr',
  'legendary',
  'mythic',
] as const satisfies readonly HitTier[];

export interface TierInfo {
  label: string;
  color: string;
  base: number;
  insight: number;
}
export const TIER: Record<Tier, TierInfo> = {
  slop: { label: 'Slop', color: '#bac1d1', base: 0.7, insight: 0 },
  common: { label: 'Common', color: '#8ce3bf', base: 0.245, insight: 8 },
  rare: { label: 'Rare', color: '#8bcaff', base: 0.049, insight: 40 },
  ssr: { label: 'Epic', color: '#ffde86', base: 0.0059, insight: 250 },
  legendary: { label: 'Legendary', color: '#ff86c1', base: 0, insight: 800 },
  mythic: { label: 'Mythic', color: '#cf99ff', base: 0.0001, insight: 2000 },
};
/** Tier rank: slop 0 … mythic 5. */
export const TV: Record<Tier, number> = { slop: 0, common: 1, rare: 2, ssr: 3, legendary: 4, mythic: 5 };

export const QUANT_IDS = ['FP16', 'INT8', 'INT4'] as const;
export type QuantId = (typeof QUANT_IDS)[number];
export const QUANT: Record<QuantId, { label: string; cost: number; slop: number }> = {
  FP16: { label: 'FP16', cost: 1, slop: 0 },
  INT8: { label: 'INT8', cost: 0.5, slop: 0.06 },
  INT4: { label: 'INT4', cost: 0.25, slop: 0.15 },
};

/** Benchmark score → model tier (first threshold the score reaches). */
export const BENCH: readonly (readonly [HitTier, number])[] = [
  ['mythic', 90],
  ['ssr', 80],
  ['rare', 65],
  ['common', 0],
];
export const tierOfBench = (b: number): HitTier => BENCH.find(([, t]) => b >= t)![0];

/** Levels a duplicate adds, by the tier of the copy pulled. */
export const LV_GAIN: Record<Tier, number> = {
  slop: 0,
  common: 1,
  rare: 2,
  ssr: 5,
  legendary: 8,
  mythic: 10,
};
/** Level thresholds for the alternative "levels → ascension" duplicate model. */
export const ASCEND = [5, 10, 20] as const;
export const LV_CAP = 30;
/** Samples needed to attune a recipe item, by its tier. */
export const ATTUNE: Record<HitTier, number> = { common: 12, rare: 30, ssr: 80, legendary: 140, mythic: 200 };
