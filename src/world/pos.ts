// Stage positions for world objects: artifacts of earlier ages sit in the old quarter near the fire (worldPos).
import {
  RELICS,
  relicPos,
  type SampleResult,
  CLUSTERS,
  NODE,
  NODE_AT,
  SETS,
  WORLD,
  worldPos,
  type State,
} from '../engine';
import type { Pt } from './parts';

export const posOf = (g: State, id: string): Pt => {
  const p = worldPos(NODE_AT[id], NODE[id].age, g.age);
  return [p[0], p[1]];
};
/** A constellation's centre; ultimate sets ring the fire. */
export const clusterOf = (setId: string, viewAge = 0): Pt => {
  const S = SETS[setId as keyof typeof SETS];
  if (!S || S.ultimate) return [WORLD.cx, WORLD.cy];
  const c = CLUSTERS[setId as keyof typeof CLUSTERS] ?? [WORLD.cx, WORLD.cy];
  const p = worldPos(c, S.age, viewAge);
  return [p[0], p[1]];
};

/** Relics orbit the fire. Their IDs can also be ordinary node IDs (coin and compiler). */
export function pullDestination(g: State, result: SampleResult): readonly [number, number] {
  switch (result.kind) {
    case 'relic': {
      const slot = RELICS.findIndex((r) => r.id === result.id);
      if (slot >= 0) return relicPos(slot);
      break;
    }
    case 'leak':
      return result.quirk.at;
    case 'discovery':
    case 'refine':
      if (result.id && NODE[result.id]) return posOf(g, result.id);
  }
  return [720, 392];
}
