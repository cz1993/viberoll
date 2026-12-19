import { AGENTS, NODES, createState } from '../src/engine';

// A full three-pass budget. Seed 188 draws Starfall alloy between eight rejections.
export function starfallState() {
  const g = createState('sandbox', 188);
  g.nextEventAt = 1e7;
  g.compute = 20000;
  g.squad = ['ember', 'orrery', 'galethink'];
  g.agents.galethink = 1;
  g.pity = 0;
  g.grounding = 8;
  g.seen.mythic = true;
  g.target = 'mythic';
  g.budget = 3;
  g.bag.slop = 90;
  g.bag.mythic = 10;
  return g;
}

export function copiesState() {
  const g = starfallState();
  g.seed = 1;
  for (const a of AGENTS.filter((a) => a.age === 0 && a.tier === 'common')) g.agents[a.id] = 1;
  for (const n of NODES.filter((n) => n.age === 0 && n.tier === 'common')) g.owned[n.id] = 1;
  g.bag.slop = 0;
  g.bag.mythic = 0;
  g.bag.common = 180;
  return g;
}
