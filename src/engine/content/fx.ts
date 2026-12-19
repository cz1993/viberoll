// The effect vocabulary shared by artifacts, sets, milestones, tree nodes, events and bug sets.
export interface Fx {
  tilt?: number;
  luck?: number;
  jackpot?: number;
  mythic?: number;
  insightPct?: number;
  income?: number;
  incomePct?: number;
  slots?: number;
  agents?: number;
  catch?: number;
  guard?: number;
  pity?: number;
  refine?: number;
  autoPct?: number;
  autoSpeed?: number;
  discount?: number;
  evCost?: number;
  stokeMult?: number;
  autoStoke?: number;
  repairMult?: number;
  debtShield?: number;
  regressGuard?: number;
  agentDrop?: number;
  agentSkill?: number;
  levelBonus?: number;
  rerank?: number;
  bugCost?: number;
  bugCatch?: number;
  bugInsight?: number;
  bugIncome?: number;
  /** Recipes attune this much faster (fraction). */
  attuneSpeed?: number;
  /** Fraction of the quantization slop penalty removed. */
  quantGuard?: number;
  /** Every deployed model after the first costs this fraction less. */
  squadDiscount?: number;
  /** Architecture & code review costs this fraction less. */
  reviewDiscount?: number;
  /** Reviews finish this fraction faster. */
  reviewSpeed?: number;
  /** Every set counts owned pieces instead of context pieces (Festival). */
  setsOwned?: boolean;
  recycle?: boolean;
  noSpread?: boolean;
  keepContext?: boolean;
  int8?: boolean;
  int4?: boolean;
  stop?: boolean;
  auto?: boolean;
  /** Anachronisms (rules 14): one rule each, see content/anachronisms. */
  firstSampleRare?: boolean;
  breakFast?: boolean;
  keepModels?: boolean;
  legacySetsLive?: boolean;
  leaksGround?: boolean;
  autoFloorHalf?: boolean;
  freePassCoin?: boolean;
}
export type FxKey = keyof Fx;
/** Effects that stack as flat counts and never scale with item power or rank. */
export const NOMULT: ReadonlySet<FxKey> = new Set<FxKey>(['agents', 'slots', 'pity', 'rerank', 'levelBonus']);

export function scaleFx(fx: Fx, k: number): Fx {
  const o: Record<string, number | boolean> = {};
  for (const [key, v] of Object.entries(fx)) o[key] = typeof v === 'number' ? v * k : v;
  return o as Fx;
}
