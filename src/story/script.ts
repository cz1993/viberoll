// The story intro script: a lazy night with an agent, the deal, the audit, the verdict. Copy from design v13.
export type LineKind = 'sys' | 'user' | 'agent' | 'ask' | 'err';
export const TERMINAL_LINES: readonly (readonly [number, LineKind, string])[] = [
  [300, 'sys', 'agent session · ~/startup-idea-final-v7 · branch main · 2,114 uncommitted files'],
  [1500, 'user', 'build me a saas like notion but better'],
  [3200, 'agent', 'Planning a workspace app: docs, auth, billing, realtime sync…'],
  [4300, 'agent', 'Editing 23 files   +3,912  −0'],
  [5100, 'ask', 'Apply changes?   [y] yes   [a] yes to all   [n] no'],
  [5900, 'user', 'a'],
  [7100, 'err', 'npm run dev  →  Error: Cannot find module "./db"'],
  [8400, 'user', 'fix'],
  [9400, 'agent', 'Editing 9 files   +611  −402'],
  [10000, 'user', 'a'],
  [11100, 'err', 'TypeError: Cannot read properties of undefined (reading "user")'],
  [12300, 'user', 'still broken. fix it. dont explain'],
  [13600, 'agent', 'Rewriting auth from scratch (attempt 7)   +1,204  −1,187'],
  [14200, 'user', 'a'],
  [15300, 'user', 'make it better'],
  [16300, 'agent', 'Better how? Faster, safer, easier to read?'],
  [17200, 'user', 'idk. better'],
  [18300, 'agent', 'Running tests… no tests found. Want me to write some?'],
  [19300, 'user', 'no. ship it'],
  [20300, 'agent', 'git push --force origin main'],
  [21300, 'user', 'again'],
  [22000, 'user', 'again'],
  [22700, 'user', 'pls'],
];
export const OUT_OF_TOKENS_LINE: readonly [number, LineKind, string] = [
  0,
  'err',
  'Out of tokens. Daily limit reached · resets in 23h 13m',
];
export const LINE_STYLE: Record<LineKind, { p: string; pc: string; color: string }> = {
  user: { p: '›', pc: '#5eead4', color: '#e6edf3' },
  agent: { p: '•', pc: '#7aa2f7', color: '#a9b1c7' },
  ask: { p: '?', pc: '#ffb454', color: '#ffb454' },
  err: { p: '✕', pc: '#ff6b6b', color: '#ff8f8f' },
  sys: { p: ' ', pc: '#5c6680', color: '#5c6680' },
};
export const AUDIT: readonly (readonly [string, string, string])[] = [
  ['Prompts sent tonight', '1,206', 'average length: 3 words · “fix” · “again” · “pls”'],
  ['Diffs you opened before accepting', '0 of 47', '[a] yes to all  ×47'],
  ['Tests written', '0', '3 deleted for failing · “we’ll add tests later”'],
  [
    'Same error pasted back to the AI',
    '9×',
    'TypeError: Cannot read properties of undefined (reading "user")',
  ],
  ['Commit messages', '5', 'fix · fix2 · final · final-final · pls work'],
  ['“Make it better” without saying how', '23×', 'you: “idk. better”'],
  ['Lines in production you have never read', '18,940', '// TODO: understand this later  ×84'],
  ['Secrets pushed to a public repo', '1', '.env  ·  STRIPE_SECRET_KEY=sk_live_…'],
];
export const AUDIT_PER_MS = 3400;
/** Step durations in ms; null = waits (the deal for the player, the penthouse for its 3D scene: see StoryMachine.intro). */
export const STEP_DUR: Record<number, number | null> = {
  0: null,
  1: 24200,
  2: 2800,
  3: null,
  4: 8 * AUDIT_PER_MS + 2200,
  5: 2800,
  6: 3800,
  7: 4400,
  8: 2800,
  9: 5800,
};
export const CAPTIONS_PENTHOUSE: readonly (readonly [number, string])[] = [
  [0, 'Downtown. Fifty-second floor. 00:47.'],
  [5200, 'Three monitors. A chair that costs more than a car. One more idea.'],
  [9400, ''],
];
/** How long the 3D establishing shot runs when it loads, and how long we wait for it before skipping ahead. */
export const INTRO_3D_MS = 11400;
export const INTRO_LOAD_TIMEOUT_MS = 6000;
export const CAPTIONS_TERMINAL: readonly (readonly [number, string])[] = [
  [0, '00:47. Your seventh startup idea this month.'],
  [7400, 'You stopped reading the diffs around 11 p.m.'],
  [14000, 'You stopped writing full sentences around midnight.'],
  [19800, 'And you never wrote a single test.'],
];
export const CAPTION_OUT = 'Then the tokens ran out.';
export const CAPTION_DEAL = 'But instead of the usual warning, something… nice popped up.';
export const CAPTION_DECLINES = [
  '',
  'Are you sure? It’s free!',
  'Really? Everything back, for free!',
  'Pretty please?',
];
export const CAPTION_AUDIT = (dark: number) =>
  dark < 0.45
    ? 'It just wanted to check something first. A formality.'
    : dark < 0.85
      ? 'It kept going.'
      : 'It had seen everything.';
export const CAPTION_END =
  'When the noise settled, the city was gone. The laptop wasn’t. And somehow, the models still answered.';
export const DEAL_HEAD = [
  'GOOD NEWS!',
  'Out of tokens? Oh no! Here’s a little gift.',
  'A free RESET: all your tokens back, every bug gone, every idea shipped. You totally deserve it!',
  'Eligibility depends on your building habits. We’re sure it’s fine!',
] as const;
export const AUDIT_HEAD = (dark: number): readonly [string, string] =>
  dark < 0.35
    ? ['JUST A QUICK CHECK!', 'Let’s look at your session together!']
    : dark < 0.7
      ? ['CHECKING…', 'Let’s keep looking.']
      : ['HM.', 'Oh.'];
export const DECLINE_TEXT = ['No thanks', 'Hmm, no?', 'It’s free though!', 'Okay, yes!'] as const;
export const DECLINE_DODGE: readonly (readonly [number, number])[] = [
  [0, 0],
  [80, -36],
  [-96, 28],
  [56, -48],
];
export const VERDICTS: Record<number, readonly [string, string, string]> = {
  5: ['VERDICT', 'YOU WEREN’T BUILDING.', ''],
  6: ['VERDICT', 'YOU WERE GAMBLING.', 'Rolling dice. Pulling the lever. Hoping for a jackpot.'],
  7: ['RESET DENIED', 'PENALTY: START OVER.', 'Not the project. Everything.'],
};
export const CONFETTI_COLORS = ['#ff8fb8', '#ffd166', '#7bdff2', '#b8f2a0', '#c3a6ff'];
export const SHARD_COLORS = ['#ff2d3a', '#3a0008', '#ff5c66', '#160003', '#00e5ff', '#ffb3b8'];
