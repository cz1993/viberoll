// The Harness skill tree: points, costs, status (locked / gated / open / max) and learning.
import {
  KEYSTONE_GATE_14,
  POINT_BUDGET_BASE,
  POINT_BUDGET_PER_AGE,
  POINT_BUDGET_PER_CHAPTER,
  POINT_BUDGET_PER_MASTERED,
  REWIRE_REFUND,
  SETS,
  SET_ORDER,
  TNODE,
  TREE_ADJ,
  TREE_POINT_TAX,
  TREE_RANK_MULT,
  type TreeBranch,
  type TreeNode,
} from './content';
import { bestSeen } from './rules';
import { settle } from './squad';
import type { State } from './types';

export const treePoints = (s: State): number =>
  Object.entries(s.tree).reduce((a, [id, r]) => a + (id === 'core' ? 0 : r), 0);
export const branchPoints = (s: State, br: TreeBranch): number =>
  Object.entries(s.tree).reduce((a, [id, r]) => a + (TNODE[id] && TNODE[id].br === br ? r : 0), 0);
/** base × 1.5^rank × (1 + 2.5% per point learned anywhere). */
export const nodeCost = (s: State, id: string): number => {
  const n = TNODE[id],
    rk = s.tree[id] || 0;
  return Math.round(n.base * Math.pow(TREE_RANK_MULT, rk) * (1 + TREE_POINT_TAX * treePoints(s)));
};
export type NodeState = 'max' | 'locked' | 'gated' | 'open' | 'excluded' | 'budget';

/** Rules 14: points a player may hold: base + per age crossed + per chapter reached + per two sets mastered. */
export const pointBudget = (s: State): number => {
  if (s.rules < 14) return Infinity;
  const mastered = SET_ORDER.filter((k) => SETS[k].pieces.every((p) => s.owned[p])).length;
  return (
    POINT_BUDGET_BASE +
    POINT_BUDGET_PER_AGE * s.age +
    POINT_BUDGET_PER_CHAPTER * s.chapterReached +
    Math.floor(POINT_BUDGET_PER_MASTERED * mastered)
  );
};
/** Points still free to learn: the budget less the tree's points (the core is free). */
export const pointsLeft = (s: State): number => Math.max(0, pointBudget(s) - treePoints(s));
export interface NodeStatus {
  st: NodeState;
  rk: number;
  chOk?: boolean;
  ptsOk?: boolean;
  linked?: boolean;
}
export function nodeStatus(s: State, id: string): NodeStatus {
  const n = TNODE[id],
    rk = s.tree[id] || 0;
  if (rk >= n.max) return { st: 'max', rk };
  if (n.gate.exclusive && (s.tree[n.gate.exclusive] || 0) > 0) return { st: 'excluded', rk };
  const linked = id === 'core' || rk > 0 || [...(TREE_ADJ[id] || [])].some((x) => (s.tree[x] || 0) > 0);
  const need =
    n.gate.pts && s.rules >= 14 && n.type === 'keystone'
      ? Math.min(n.gate.pts, KEYSTONE_GATE_14)
      : n.gate.pts;
  const chOk = !n.gate.ch || s.chapterReached >= n.gate.ch,
    ptsOk = !need || branchPoints(s, n.br) >= need;
  const st: NodeState = !linked
    ? 'locked'
    : !(chOk && ptsOk)
      ? 'gated'
      : pointsLeft(s) <= 0
        ? 'budget'
        : 'open';
  return { st, rk, chOk, ptsOk, linked };
}
export function buyNode(
  state: State,
  id: string,
): { state: State; error?: NodeState | 'cost'; node?: TreeNode; rank?: number; cost?: number } {
  const ns = nodeStatus(state, id);
  if (ns.st !== 'open') return { state, error: ns.st };
  const cost = nodeCost(state, id);
  if (state.review || state.compute < cost) return { state, error: 'cost' };
  const s = structuredClone(state),
    n = TNODE[id];
  s.compute -= cost;
  s.treeSpent += cost;
  s.tree = { ...s.tree, [id]: ns.rk + 1 };
  if (n.br && n.br !== 'bridge') s.harness[n.br]++;
  if (n.fx.int8 && s.quant === 'FP16') s.quant = 'INT8';
  if (n.fx.stop && (s.target === 'any' || !s.seen[s.target])) s.target = bestSeen(s);
  return { state: settle(s), node: n, rank: ns.rk + 1, cost };
}

/** Rewire: forget every node but the core and get REWIRE_REFUND of the tokens spent on the tree back. */
export function rewire(state: State): {
  state: State;
  refund: number;
  points: number;
  error?: 'none' | 'review';
} {
  const points = treePoints(state);
  if (!points) return { state, refund: 0, points: 0, error: 'none' };
  if (state.review) return { state, refund: 0, points, error: 'review' };
  const s = structuredClone(state),
    refund = Math.round(s.treeSpent * REWIRE_REFUND);
  s.compute += refund;
  s.treeSpent = 0;
  s.tree = { core: 1 };
  s.harness = { context: 0, inference: 0, swarm: 0, verifier: 0 };
  s.quant = 'FP16';
  s.auto = false;
  s.target = 'any';
  return { state: settle(s), refund, points };
}
