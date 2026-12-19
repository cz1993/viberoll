// VibeRoll Era 0 engine: pure, seeded, JSON-serialisable. Numbers match design v13.
export * from './content';
export * from './types';
export { rng, type Rng } from './rng';
export { createState, DEFAULT_SEED } from './state';
export {
  derive,
  LEGACY_INSIGHT_PER_MODEL,
  LEGACY_INSIGHT_PER_ARTIFACT,
  LEGACY_INCOME_PER_ARTIFACT,
  AUTO_INTERVAL_FLOOR,
} from './derive';
export { prompt, MAX_PASSES, REGRESSION_MIN_PROMPTS } from './prompt';
export { tick, SPREAD_AGE, SPREAD_WINDOW } from './tick';
export * from './actions';
export * from './harness';
export * from './era';
export * from './ages';
export {
  awayCapS,
  learningWindowOpen,
  eligible,
  frontierOf,
  bestSeen,
  gradeOf,
  itemMult,
  fixCost,
  refactorCost,
  reviewCost,
  reviewDuration,
  breakthroughInPool,
  gradeCapFor,
  relicDraw,
  otherOmensMet,
  LV_CAP,
} from './rules';
export { fillSquad, settle } from './squad';
