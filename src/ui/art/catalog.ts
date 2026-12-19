import { AGENTS, APPRENTICE, NODES, RELICS } from '../../engine/content';

// Share the order between the build-time painter and the lightweight browser renderer.
export const inventory = [
  ...NODES.map((n) => n.art),
  ...RELICS.map((r) => r.art),
  ...[...AGENTS, APPRENTICE].map((a) => 'model-' + a.id),
];
export const columns = 16;
export const rows = Math.ceil(inventory.length / columns);
export const cellOf = new Map(inventory.map((name, i) => [name, i]));
