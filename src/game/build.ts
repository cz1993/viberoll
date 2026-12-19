// Build identity: a name for the harness the player has grown, from the branch point split (roadmap "Build identity").
import { BRANCH_IDS, branchPoints, type BranchId, type State } from '../engine';

export const BUILD_WORD: Record<BranchId, string> = {
  context: 'Jackpot',
  inference: 'Cheap',
  swarm: 'Fan-out',
  verifier: 'Clean',
};
/** Points before a build has a name. */
export const BUILD_MIN_POINTS = 6;

/** "Clean Fan-out", "Jackpot build", or null before the tree says anything. */
export function buildName(g: State): string | null {
  const pts = BRANCH_IDS.map((b) => [b, branchPoints(g, b)] as const).sort((a, b) => b[1] - a[1]);
  const total = pts.reduce((a, [, n]) => a + n, 0);
  if (total < BUILD_MIN_POINTS || pts[0][1] === 0) return null;
  const [top, second] = pts;
  if (second[1] >= top[1] * 0.6) return `${BUILD_WORD[second[0]]} ${BUILD_WORD[top[0]]}`;
  return `${BUILD_WORD[top[0]]} build`;
}
