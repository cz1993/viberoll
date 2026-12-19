// Small pure rules shared by derive, prompt and the actions.
import {
  AGES,
  ASCEND,
  AWAY_CAP_BASE_S,
  FIX_AGE_CAP_14,
  LEARNING_WINDOW_PROMPTS,
  LEARNING_WINDOW_S,
  LEGEND_LV,
  LEGEND_MIN_TV,
  RELICS,
  REVIEW_MULT_14,
  LV_CAP,
  chaptersFor,
  NODE,
  NODES,
  TIERS,
  TNODE,
  TV,
  type HitTier,
  type Node,
  type Tier,
} from './content';
import type { Quirk, State } from './types';

export { LV_CAP };
export const eligible = (s: State, x: Node): boolean =>
  x.age === s.age &&
  !s.owned[x.id] &&
  x.ch <= s.chapterReached + 1 &&
  x.req.every((r) => s.owned[r]) &&
  x.ctx.every((c) => s.context.includes(c)) &&
  (s.rules < 14 || x.id !== AGES[s.age].breakthrough || otherOmensMet(s));
/** Rules 14: the age's breakthrough enters the pool only once the last chapter has begun and the other omen artifacts are owned. */
export const otherOmensMet = (s: State): boolean => {
  const A = AGES[s.age];
  if (s.chapterReached < A.chapters.length - 1) return false;
  return A.omens.every((o) => !o.node || o.node === A.breakthrough || !!s.owned[o.node]);
};
/** The breakthrough artifact, when it is in the pool right now. */
export const breakthroughInPool = (s: State): Node | null => {
  const n = NODE[AGES[s.age].breakthrough];
  return n && s.rules >= 14 && eligible(s, n) ? n : null;
};
/** Keystone pass B2/B3 (rules 14): the grade a copy of `tier` may raise `id` to. Mythic copies cap at Legendary; a
 *  Legendary grade needs base Rare or better and Lv ≥ LEGEND_LV, otherwise the copy caps at Epic. */
export function gradeCapFor(s: State, id: string, tier: Tier): Tier {
  if (s.rules < 14) return tier;
  const cap: Tier = tier === 'mythic' ? 'legendary' : tier;
  if (TV[cap] >= TV.legendary && (TV[NODE[id].tier] < LEGEND_MIN_TV || (s.owned[id] || 0) < LEGEND_LV))
    return 'ssr';
  return cap;
}
/** Keystone pass C3 (rules 14): does this hit become an anachronism? A Mythic draw does, at most once per chapter; in an
 *  age's last chapter with none found yet, the next Epic-or-better hit does (pity). */
export function relicDraw(s: State, tier: Tier): boolean {
  if (s.rules < 14 || !RELICS.some((x) => !s.relics[x.id])) return false;
  if (s.relicCh === `${s.age}.${s.chapterReached}`) return false;
  if (tier === 'mythic') return true;
  const last = s.chapterReached >= chaptersFor(s.age, s.rules).length - 1;
  return last && s.relicsAge === 0 && TV[tier] >= TV.ssr;
}
/** The tier a node draws and counts as: under v13 rules the re-tiered Legendary basics are still Mythic. */
export const tierOf = (s: State, x: Node): HitTier =>
  s.rules < 14 && x.tier === 'legendary' ? 'mythic' : x.tier;
/** Under v13 rules the old Mythic basics (now Legendary) still answer a Mythic draw. */
export const frontierOf = (s: State, tier: HitTier): Node[] =>
  NODES.filter((x) => tierOf(s, x) === tier && eligible(s, x));
export const bestSeen = (s: State): HitTier =>
  (['mythic', 'legendary', 'ssr', 'rare', 'common'] as const).find((t) => s.seen[t]) || 'common';

export function gradeOf(s: State, id: string): Tier {
  const x = NODE[id];
  if (!x) return 'common';
  if (s.dupeModel === 'levels')
    return TIERS[Math.min(4, TV[x.tier] + ASCEND.filter((k) => (s.owned[id] || 1) >= k).length)];
  return s.grade[id] || x.tier;
}
/** Power multiplier of an owned artifact: (1 + 0.1·(Lv−1)) × (1 + 0.5·grade steps). */
export function itemMult(s: State, id: string): number {
  const lv = s.owned[id] || 1,
    steps = TV[gradeOf(s, id)] - TV[NODE[id].tier];
  return (1 + 0.1 * (lv - 1)) * (1 + 0.5 * steps);
}
/** Fixing a bug costs 6 tokens per weight, growing with age up to ×5 after 180 s (×3 under rules 14, M5). */
export const fixCost = (q: Quirk, clock = 0, rules = 13): number =>
  Math.round(q.w * 6 * Math.min(rules >= 14 ? FIX_AGE_CAP_14 : 5, 1 + Math.max(0, clock - q.born) / 45));
export const refactorCost = fixCost;
/** Architecture & code review: twice the summed one-by-one cost (1.5× under rules 14, M5). */
export const reviewCost = (s: State): number =>
  Math.round(
    (s.rules >= 14 ? REVIEW_MULT_14 : 2) *
      s.quirks.reduce((a, q) => a + fixCost(q, s.clock, s.rules), 0) *
      (1 - reviewMods(s).discount),
  );
export const reviewDuration = (s: State): number =>
  Math.round(((4 + 1.2 * s.quirks.length) / reviewMods(s).speed) * 10) / 10;
/** Path effects on reviews, read from the tree directly so this module stays free of derive(). */
function reviewMods(s: State): { discount: number; speed: number } {
  let discount = 0,
    speed = 0;
  for (const [id, rk] of Object.entries(s.tree)) {
    const n = TNODE[id];
    if (!n || rk <= 0) continue;
    discount += (n.fx.reviewDiscount ?? 0) * rk;
    speed += (n.fx.reviewSpeed ?? 0) * rk;
  }
  return { discount: Math.min(0.8, discount), speed: 1 + speed };
}

/** Rules 15: rules 14 plus caught slop while no tokens are spent on the Harness, for the first
 * 40 prompts and 300 seconds of play. Rewire resets treeSpent; the caps keep the window closed after it.
 * Other leak sources are unchanged. */
export const learningWindowOpen = (s: State): boolean =>
  s.rules >= 15 && s.treeSpent === 0 && s.prompts < LEARNING_WINDOW_PROMPTS && s.clock < LEARNING_WINDOW_S;

/** Seconds of offline progress replayed on return: eight hours for every rules version. */
export const awayCapS = (_s: State): number => AWAY_CAP_BASE_S;
