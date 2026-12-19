// Seeded linear congruential generator. It advances the seed stored on the object it is given,
// so every action that draws randomness leaves the next seed in the returned state.
export type Rng = () => number;
export function rng(s: { seed: number }): Rng {
  return () => {
    s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0;
    return s.seed / 4294967296;
  };
}
