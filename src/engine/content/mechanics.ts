// Rules-14 mechanics: scarce points per age, keystone drawbacks and
// duo recipes, the noise bag, the breakthrough plateau, duplicates as grounding. Rules 13 ignores all of them.
import type { Fx } from './fx';
import type { Tier } from './tiers';
import type { BranchName } from './nodes';

/** Harness points a player may hold: a base of 16, +10 per age crossed (decided 2026-10-22: the budget accumulates
 *  instead of refreshing, so a branch left alone stays foreclosed), +2 per chapter reached, +1 per two sets mastered.
 *  Spent points are the tree's points; Rewire gives them all back. */
export const POINT_BUDGET_BASE = 16;
export const POINT_BUDGET_PER_AGE = 10;
export const POINT_BUDGET_PER_CHAPTER = 2;
/** One extra point per two sets mastered this age (the first run gave +1 per set, which refilled the budget). */
export const POINT_BUDGET_PER_MASTERED = 0.5;
/** Keystone branch-point gates under rules 14 (content keeps v13's 12/14 for parity). */
export const KEYSTONE_GATE_14 = 8;

export const KEYSTONES = { context: 'cK', inference: 'iK', swarm: 'sK', verifier: 'vK' } as const;
/** Each keystone's rules-14 edge and its price. */
export const KEYSTONE_DRAWBACK: Record<string, { gain: string; cost: string }> = {
  cK: { gain: 'Slop tilt doubled.', cost: 'Every prompt costs 1% of your insight.' },
  iK: { gain: 'Every sample costs half.', cost: 'One pass per prompt: the stop rule cannot retry.' },
  sK: {
    gain: 'Every model samples three times per pass.',
    cost: 'Slop leaks past the verifier twice as often.',
  },
  vK: { gain: 'Verifier +10%.', cost: 'Each catch costs a second of token income.' },
};
export interface DuoDef {
  id: 'batch' | 'prior';
  name: string;
  keys: readonly [string, string];
  text: string;
}
/** Two keystones together cancel both their prices (Hades-style duo recipe). */
export const DUOS: readonly DuoDef[] = [
  {
    id: 'batch',
    name: 'Batch Inference',
    keys: ['iK', 'sK'],
    text: 'Cheap and parallel: the pass cap is gone (the extra leaks stay).',
  },
  {
    id: 'prior',
    name: 'Prior Check',
    keys: ['cK', 'vK'],
    text: 'Checked before it counts: no insight tithe (the token tick per catch stays).',
  },
];
/** Hard cap on passes per prompt (mirrors prompt.ts MAX_PASSES). */
export const MAX_PASSES_CONTENT = 300;
export const CONTEXT_TITHE = 0.01;
export const INFERENCE_DISCOUNT = 0.5;
export const SWARM_SAMPLES = 3;
/** Keystone pass A (2026-10-22): Fine-tuned prior adds one sample per prompt for every CONTEXT_SAMPLES_PER context
 *  items, up to CONTEXT_SAMPLES_MAX. */
export const CONTEXT_SAMPLES_PER = 4;
export const CONTEXT_SAMPLES_MAX = 3;
/** Keystone pass D (2026-10-22): later ages' model context is scaled by CTX_SCALE_14 (floor 4) and the window caps at
 *  CTX_CAP_14, so context stays a choice. */
export const CTX_SCALE_14 = 0.6;
export const CTX_CAP_14 = 16;
export const VERIFIER_BONUS = 0.1;

/** The noise bag: tier draws sample without replacement (Cook's loot table). The bag holds BAG_BALLS balls split
 *  by the current odds; each draw removes one; when fewer than BAG_REFILL_AT remain it is topped up at the odds of
 *  that moment. Long-run frequencies equal the odds; streaks get shorter. (A first version multiplied weights and
 *  turned into a permanent slop nerf.) */
export const BAG_BALLS = 200;
export const BAG_REFILL_AT = 40;
export const BAG_START: Record<Tier, number> = {
  slop: 0,
  common: 0,
  rare: 0,
  ssr: 0,
  legendary: 0,
  mythic: 0,
};

/** The age's breakthrough artifact lands within this many prompts once it is in the pool (chance = misses / N). */
export const BREAKTHROUGH_N = 40;

/** Rules-14 odds for the two top tiers (v13 keeps Mythic at 0.0001 and has no Legendary). */
export const LEGENDARY_BASE_14 = 0.0006;
export const MYTHIC_BASE_14 = 0.00005;
/** A basic artifact at Legendary grade (or above) adds its branch's power while it sits in context: a feature,
 *  not a percentage. */
export const LEGEND: Record<BranchName, { name: string; text: string; fx: Fx }> = {
  Fire: { name: 'Self-tending', text: 'The fire stokes itself.', fx: { autoStoke: 1 } },
  Tools: { name: 'Salvage', text: 'Caught slop refunds its cost.', fx: { recycle: true } },
  Food: {
    name: 'Granary',
    text: 'Context keeps its items when the window shrinks · tokens +25%.',
    fx: { keepContext: true, incomePct: 0.25 },
  },
  Art: { name: 'Muse', text: 'Slop is re-rolled twice per prompt.', fx: { rerank: 2 } },
  Number: {
    name: 'Ledger',
    text: 'The stop rule is open · the feedback loop pays out 15 sooner.',
    fx: { stop: true, pity: -15 },
  },
  Language: {
    name: 'Lingua franca',
    text: 'Models join twice as often · skills +25%.',
    fx: { agentDrop: 1, agentSkill: 0.25 },
  },
  Society: {
    name: 'Commons',
    text: '+1 squad slot · every model after the first costs 30% less.',
    fx: { agents: 1, squadDiscount: 0.3 },
  },
  Matter: {
    name: 'Transmutation',
    text: 'Hallucinations can’t spread · leaks carry half the debt.',
    fx: { noSpread: true, guard: 0.5 },
  },
};

/** M5 (2026-10-22) · the stoking economy. The fire can only be fed so fast: each stoke adds a point of heat that
 *  decays HEAT_DECAY per second; a stoke pays base × max(HEAT_FLOOR, 1 − HEAT_STEP × heat). Two clicks a second
 *  settle near the floor, half a click a second keeps full value. Passive income rises so a non-clicker is not twelve
 *  times slower than a clicker. */
/** Late token sink (2026-10-22): fine-tune a fielded model. Cost = FINE_TUNE_SECONDS of income × 2^level (a floor of
 *  FINE_TUNE_MIN tokens before income exists), capped at FINE_TUNE_CAP levels; each level adds FINE_TUNE_SKILL to the
 *  model's skill multiplier and FINE_TUNE_BENCH to its benchmark. Levels retire with the model at a crossing unless the
 *  Probe seed keeps the roster. Anchored on income rather than passCost the same day (finding 32). */
export const FINE_TUNE_SECONDS = 60;
export const FINE_TUNE_MIN = 40;
export const FINE_TUNE_CAP = 5;
export const FINE_TUNE_SKILL = 0.1;
export const FINE_TUNE_BENCH = 0.02;

export const HEAT_CAP = 8;
export const HEAT_DECAY = 0.5;
export const HEAT_STEP = 0.12;
export const HEAT_FLOOR = 0.25;
export const INCOME_BASE_14 = 0.8;

/** M5 · the 16-bug trap. Spread checks succeed half as often, fixing an old bug costs at most ×3 (was ×5), and a
 *  full review costs 1.5× the one-by-one sum (was 2×). */
/** P2 (2026-10-22, after the Legendary powers stopped stacking): 8% / 15%, were 10% / 20%. */
export const SPREAD_CHANCE_14 = { messy: 0.08, brittle: 0.15 } as const;
export const FIX_AGE_CAP_14 = 3;
/** The verifier starts at 60% under rules 14 (50% in v13), and bugs breed only from Fragile debt, not Messy: the
 *  active player, who prompts most, was walking into sixteen bugs in three minutes. */
/** P2 (2026-10-22): 65%, was 60%. */
export const CATCH_BASE_14 = 0.65;
export const SPREAD_STAGE_14 = 2;
export const REVIEW_MULT_14 = 1.5;

/** Copies of an artifact at or above this level become grounding instead of levels. */
export const GROUNDING_LV = 10;
/** Keystone pass B2/B3 (2026-10-22): a Legendary copy raises only an artifact of base Rare or better that is already at
 *  LEGEND_LV; Commons top out at Epic. */
export const LEGEND_MIN_TV = 2;
export const LEGEND_LV = 20;
/** Charges held at most: grounding is a buffer against a bad streak, not immunity (the first run swallowed every leak). */
export const GROUNDING_CAP = 5;

/** Rules-15 learning window (approved 2026-10-25, report item 5): protect prompts 1–40 until the first
 *  Harness purchase, closing before prompt 41 or at 300 seconds, whichever comes first. */
export const LEARNING_WINDOW_PROMPTS = 40;
export const LEARNING_WINDOW_S = 300;

/** Rules 16, approved by the owner on 2026-10-25 (report item 8, option 2): one banked prompt
 *  per BANKED_PROMPT_AWAY_S away, holding at most BANKED_PROMPTS_MAX; each plays as a free single-pass manual
 *  prompt outside the stop rule. Banking and maintenance keep the eight-hour replay window. */
export const BANKED_PROMPT_AWAY_S = 7200;
export const BANKED_PROMPTS_MAX = 4;
export const AWAY_CAP_BASE_S = 28800;
/** Time away that can increase the token balance, including fire and event payouts. */
export const AWAY_TOKEN_CAP_S = 4 * 3600;
