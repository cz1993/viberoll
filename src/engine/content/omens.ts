// Omens toward the next era: riddles only; the UI never shows thresholds.
export interface Omen {
  id:
    | 'lastch'
    | 'mural'
    | 'village'
    | 'bronze'
    | 'press'
    | 'parliament'
    | 'steam'
    | 'transistor'
    | 'compiler'
    | 'web'
    | 'search'
    | 'smartphone'
    | 'attention';
  riddle: string;
  done: string;
  /** Artifact that fulfils the omen, when it is an artifact. */
  node?: string;
}
export const OMENS: readonly Omen[] = [
  {
    id: 'lastch',
    riddle: 'Walk the age to its final chapter.',
    done: 'The last chapter of stone has begun.',
  },
  {
    id: 'mural',
    node: 'mural',
    riddle: 'Paint what isn’t there yet.',
    done: 'Cave mural: memory outside the head.',
  },
  {
    id: 'village',
    node: 'village',
    riddle: 'Many fires become one.',
    done: 'First village: strangers became neighbours.',
  },
  {
    id: 'bronze',
    node: 'bronze',
    riddle: 'Two soft metals, one hard age.',
    done: 'Bronze: metal from stone.',
  },
];
/** `sealed`: the age's breakthrough while the other omens are unmet (rules 14): it cannot enter the noise yet. */
export type OmenState = 'met' | 'stirring' | 'near' | 'far' | 'sealed';
