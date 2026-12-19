/** Shared deterministic sequence used by both simulator reports. */
export const simSeeds = (count: number): number[] =>
  Array.from({ length: count }, (_, i) => 20261020 + i * 7919);
