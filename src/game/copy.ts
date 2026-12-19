// Player-facing copy owned by the client (the engine holds names, blurbs and effect text).
export const CHAPTER_RIDDLES = [
  'Fire wants company.',
  'Leave a mark that outlasts you.',
  'Stop wandering. Settle down.',
  'Look for something harder than stone.',
  'This is the last chapter of stone. The omens decide what comes after.',
];
export const CHAPTER_MOODS = ['faint', 'stirring', 'close', 'imminent'] as const;
export const OMEN_STATE_LABEL = {
  met: 'FULFILLED',
  stirring: 'IT STIRS IN THE NOISE',
  near: 'WITHIN THIS AGE’S REACH',
  far: 'NOT YET',
  sealed: 'SEALED · THE OTHER OMENS FIRST',
} as const;
export const ROAD_FOOT_SEALED =
  'The last omen is a breakthrough. It stays out of the noise until the other omens are fulfilled; then it will not hide for long.';
export const ROAD_FOOT_STIRRING =
  'The breakthrough is in the noise now. Keep prompting: it lands within the pulls ahead, and the age ends when you say so.';
export const ROAD_FOOT_OPEN = 'Every omen is fulfilled. The door to the next age stands open.';
export const ROAD_FOOT =
  'When every omen is fulfilled, this age ends and a new one begins. What it looks like, nobody knows.';

export const CHATS: readonly (readonly [string, string])[] = [
  ['context?', 'always'],
  ['P(fire)?', 'low'],
  ['saw that slop', 'ugh'],
  ['nice pull', 'luck'],
  ['tokens left?', 'some'],
  ['you hallucinated', 'did not'],
  ['benchmarks?', 'rigged'],
  ['rock?', 'rock.'],
  ['shh', 'sampling'],
  ['temperature?', 'warm'],
  ['I’m bigger', 'I’m cheaper'],
  ['is it lunch', 'no'],
];

export interface TutorialStep {
  id: 'reveal' | 'collect' | 'prompt' | 'stoke' | 'harness';
  text: string;
  target: 'card' | 'collect' | 'prompt' | 'fire' | 'harness';
  gate?: 'harness';
}
export const TUTORIAL: readonly TutorialStep[] = [
  { id: 'reveal', text: 'Tap the glowing card to see what we pulled.', target: 'card' },
  { id: 'collect', text: 'Press COLLECT. Verified pulls commit to the world.', target: 'collect' },
  { id: 'prompt', text: 'Press PROMPT (or Space) to sample again.', target: 'prompt' },
  {
    id: 'stoke',
    text: 'Prompts burn tokens. Click the fire a few times: it keeps the laptop charged.',
    target: 'fire',
  },
  {
    id: 'harness',
    text: 'Open the Harness and install an upgrade. Engineering beats luck.',
    target: 'harness',
    gate: 'harness',
  },
];
export const TUT_STOKES_NEEDED = 3;

/** Later lessons, each shown once when the game first makes it relevant (see game/beats.ts for the triggers). */
export type BeatId = 'context' | 'facet' | 'affix' | 'budget' | 'breakthrough' | 'crossing';
export interface Beat {
  id: BeatId;
  text: string;
  /** Stage element the gold ring sits on. */
  target: string;
}
export const BEATS: readonly Beat[] = [
  {
    id: 'context',
    text: 'Context is empty. Open an artifact and press ADD TO CONTEXT: what sits there shapes every pull, and two of a family wake a set.',
    target: '[data-hud="context"]',
  },
  {
    id: 'facet',
    text: 'An artifact has levelled enough to take a facet. Find it in the Codex and cut one. Pick well: a facet never heals.',
    target: '[data-hud="codex"]',
  },
  {
    id: 'affix',
    text: 'A mastered set has an affix waiting in the Codex: one permanent trait for the whole family, kept across ages.',
    target: '[data-hud="codex"]',
  },
  {
    id: 'budget',
    text: 'The Harness is out of points for now. Chapters, mastered sets and the next age add more; Rewire gives them all back.',
    target: '[data-hud="harness"]',
  },
  {
    id: 'breakthrough',
    text: 'The other omens are fulfilled, so the age’s breakthrough has entered the noise. Keep prompting: it will not hide for long.',
    target: '[data-hud="chapter"]',
  },
  {
    id: 'crossing',
    text: 'Every omen is fulfilled. Open the Road Ahead and cross when you are ready: your models retire, everything you found comes with you.',
    target: '[data-hud="chapter"]',
  },
];

export const GUIDE = 'Ember Nano';
export const HUD_UNLOCK_LINES: Record<string, string> = {
  sampler: 'See that stamp? Slop. Most of what we pull is slop. The verifier throws it out.',
  codex: 'Charcoal! I can sketch what we find now. Check the Codex.',
  context: 'Fiber binds things. Ideas too. What sits in context shapes every pull.',
  sets: 'Things from the same family hum together. Two in context wake a set bonus. Six… I don’t want to think about six.',
  harness: 'Tools that make better tools. The Harness is open.',
  stop: 'New trick: keep sampling until something good lands. Set a budget, or we burn the forest.',
  auto: 'The Orchestrator can run us while you’re away. We’ll be fine. Probably.',
  quant: 'INT8 is on: half the cost, a little more slop. Precision is a dial now, not a given.',
};
/** What the guide says when an anachronism lands. */
export const RELIC_LINE = 'It isn’t from this age. It isn’t from any age. Keep it; it keeps working.';
export const DEBT_STAGE_LINES = [
  '',
  'It’s getting messy. Old hallucinations spread if we leave them.',
  'The verifier is tired. Too much nonsense to check.',
  'Look at the world. The hallucinations are eating it.',
  'I don’t know what’s real anymore. Fix something. Please.',
];
export const NEW_TIER_LINES = {
  rare: 'BLUE. That’s a Rare. I didn’t know we could do that.',
  ssr: 'GOLD. I’m not crying, it’s the smoke.',
  legendary: 'That one glows differently. It has a power of its own now.',
  mythic: '…That is not from here. Not from any here.',
} as const;
export const DEFAULT_WISH = 'let there be light';
export const BOOT_HINT = 'type a wish, then press enter · or click';

/** Ember's first reaction to each random event (prototype onEvent). */
export const EVENT_LINES: Record<string, string> = {
  rateLimit: 'Rate limited. Even here. Unbelievable.',
  drift: 'The models feel… off today. Expect more slop.',
  outage: 'The fire flickered. The laptop is barely awake.',
  depHell: 'Someone updated a dependency. Three things broke.',
  friday: 'Who deploys on a Friday? Our verifier is distracted.',
  tokenRain: 'Free tokens! Don’t ask where they came from.',
  eureka: 'I have a good feeling about the next few pulls.',
  cosmic: 'A cosmic ray flipped a bit. In our favour, for once.',
  answer: 'Someone already fixed our hallucination. We just copied it.',
  lucky: 'The noise is friendly right now. Pull!',
  hype: 'Everyone is watching. Every discovery counts double.',
  gpuSale: 'Cheap pulls! Now is the time.',
};
/** What is said when a choice event arrives. */
export const CHOICE_LINES: Record<string, { who: string; text: string }> = {
  deal: { who: '???', text: 'Remember me? Let’s play again.' },
  shipIt: { who: 'Ember Nano', text: 'Everyone’s shipping tonight. Should we?' },
  audit: { who: '???', text: 'Just a quick check. A formality. You remember how those go.' },
  benchmark: {
    who: 'Ember Nano',
    text: 'A benchmark. Everyone says they’re rigged. Everyone enters anyway.',
  },
};
