// Constellation sets, meta-sets, codex milestones and mastery.
import type { Fx } from './fx';
import { NODES, type NodeId, type SetId } from './nodes';

export type SetRule = 'context' | 'owned';
export interface SetDef {
  name: string;
  short: string;
  icon: string;
  meta?: MetaId;
  ultimate?: boolean;
  /** 'owned' forces the collection rule regardless of the player's set rule. */
  rule?: SetRule;
  stages: readonly number[];
  fx: Record<number, Fx>;
  text: Record<number, string>;
  pieces: readonly NodeId[];
  /** Age the set belongs to. */
  age: number;
}
export type MetaId =
  | 'survival'
  | 'firem'
  | 'culture'
  | 'civ'
  | 'letters'
  | 'craft'
  | 'fields'
  | 'civitas'
  | 'code'
  | 'hardware'
  | 'screen'
  | 'campus'
  | 'web'
  | 'devices'
  | 'infra'
  | 'mind';

const piecesOf = (k: SetId): NodeId[] => NODES.filter((x) => x.set === k).map((x) => x.id);
const S = (k: SetId, d: Omit<SetDef, 'pieces' | 'age'>): SetDef => ({ ...d, pieces: piecesOf(k), age: 0 });
const S1 = (k: SetId, d: Omit<SetDef, 'pieces' | 'age'>): SetDef => ({ ...d, pieces: piecesOf(k), age: 1 });
const S2 = (k: SetId, d: Omit<SetDef, 'pieces' | 'age'>): SetDef => ({ ...d, pieces: piecesOf(k), age: 2 });
const S3 = (k: SetId, d: Omit<SetDef, 'pieces' | 'age'>): SetDef => ({ ...d, pieces: piecesOf(k), age: 3 });

export const SETS: Record<SetId, SetDef> = {
  pair: S('pair', {
    name: 'Knapper’s Pair',
    short: 'PAIR',
    icon: 'zap',
    meta: 'survival',
    stages: [2],
    fx: { 2: { tilt: 0.05 } },
    text: { 2: 'Slop −5%.' },
  }),
  kit: S('kit', {
    name: 'Hunter’s Kit',
    short: 'KIT',
    icon: 'tools',
    meta: 'survival',
    stages: [2, 4],
    fx: { 2: { catch: 0.1 }, 4: { recycle: true, catch: 0.1 } },
    text: { 2: 'Verifier +10%.', 4: 'Verifier +10% more · caught slop refunds its cost.' },
  }),
  gather: S('gather', {
    name: 'Gatherers',
    short: 'GATHER',
    icon: 'leaf',
    meta: 'survival',
    stages: [2, 3],
    fx: { 2: { income: 1 }, 3: { repairMult: 1 } },
    text: { 2: '+1 token per second.', 3: 'Repairs twice as fast.' },
  }),
  hearth: S('hearth', {
    name: 'Hearthfire',
    short: 'HEARTH',
    icon: 'fire',
    meta: 'firem',
    stages: [2, 3],
    fx: { 2: { stokeMult: 1 }, 3: { incomePct: 0.5 } },
    text: { 2: 'Stoking gives double tokens.', 3: '+50% token income.' },
  }),
  firebearers: S('firebearers', {
    name: 'Firebearers',
    short: 'FIREBEAR',
    icon: 'lightbulb',
    meta: 'firem',
    stages: [2, 3],
    fx: { 2: { income: 2 }, 3: { autoStoke: 1 } },
    text: { 2: '+2 tokens per second.', 3: 'The fire stokes itself every second.' },
  }),
  painters: S('painters', {
    name: 'Cave Painters',
    short: 'PAINT',
    icon: 'brush',
    meta: 'culture',
    stages: [2, 4],
    fx: { 2: { luck: 0.25 }, 4: { jackpot: 1 } },
    text: { 2: 'Rare+ weight +25%.', 4: 'SSR and Mythic weight ×2.' },
  }),
  rhythm: S('rhythm', {
    name: 'Rhythm & Myth',
    short: 'RHYTHM',
    icon: 'music',
    meta: 'culture',
    stages: [2],
    fx: { 2: { autoPct: 0.25, guard: 0.1 } },
    text: { 2: 'Auto 25% faster · leaks −10% debt.' },
  }),
  words: S('words', {
    name: 'First Words',
    short: 'WORDS',
    icon: 'message',
    meta: 'culture',
    stages: [3, 5],
    fx: { 3: { slots: 1 }, 5: { agentSkill: 0.5 } },
    text: { 3: '+1 context slot.', 5: 'Every model’s skill +50%.' },
  }),
  tales: S('tales', {
    name: 'Hearth Tales',
    short: 'TALES',
    icon: 'book-open',
    meta: 'culture',
    stages: [2],
    fx: { 2: { pity: -10 } },
    text: { 2: 'Breakthrough 10 samples sooner.' },
  }),
  farm: S('farm', {
    name: 'First Farmers',
    short: 'FARM',
    icon: 'tree-pine',
    meta: 'civ',
    stages: [2, 3],
    fx: { 2: { incomePct: 0.3 }, 3: { agents: 1 } },
    text: { 2: '+30% tokens.', 3: '+1 squad slot.' },
  }),
  tribe: S('tribe', {
    name: 'The Tribe',
    short: 'TRIBE',
    icon: 'users',
    meta: 'civ',
    stages: [3, 5],
    fx: { 3: { agentDrop: 1 }, 5: { agents: 1, auto: true } },
    text: { 3: 'Models join twice as often.', 5: '+1 squad slot · auto-prompt.' },
  }),
  reckon: S('reckon', {
    name: 'The Reckoners',
    short: 'RECKON',
    icon: 'calculator',
    meta: 'civ',
    stages: [2, 4, 6],
    fx: { 2: { insightPct: 0.2 }, 4: { levelBonus: 1 }, 6: { insightPct: 0.8 } },
    text: { 2: '+20% insight.', 4: 'Every copy gives +1 extra level.', 6: '+80% insight.' },
  }),
  ore: S('ore', {
    name: 'Earth & Ore',
    short: 'ORE',
    icon: 'wall',
    meta: 'civ',
    stages: [2, 4, 6],
    fx: { 2: { guard: 0.3 }, 4: { noSpread: true }, 6: { debtShield: 0.5, repairMult: 1 } },
    text: {
      2: 'Leaks add 30% less debt.',
      4: 'Hallucinations can’t spread.',
      6: 'Debt effects halved · repairs ×2.',
    },
  }),
  wonders: S('wonders', {
    name: 'Wonders of the Stone Age',
    short: 'WONDERS',
    icon: 'crown',
    ultimate: true,
    rule: 'owned',
    stages: [4, 7, 10],
    fx: { 4: { insightPct: 0.5 }, 7: { slots: 1, agents: 1 }, 10: { tilt: 0.15, luck: 1 } },
    text: { 4: '+50% insight.', 7: '+1 context slot · +1 squad slot.', 10: 'Slop −15% · Rare+ ×2.' },
  }),
  // ---- Age 1 · Brass & Paper ----
  scribes: S1('scribes', {
    name: 'The Scribes',
    short: 'SCRIBES',
    icon: 'script',
    meta: 'letters',
    stages: [2, 4],
    fx: { 2: { insightPct: 0.15 }, 4: { refine: 0.5, slots: 1 } },
    text: { 2: '+15% insight.', 4: 'Copies +50% insight · +1 context slot.' },
  }),
  forge: S1('forge', {
    name: 'The Forge',
    short: 'FORGE',
    icon: 'fire',
    meta: 'craft',
    stages: [2, 4],
    fx: { 2: { income: 3 }, 4: { incomePct: 0.4, stokeMult: 1 } },
    text: { 2: '+3 tokens/s.', 4: '+40% tokens · stoking ×2.' },
  }),
  harvest: S1('harvest', {
    name: 'The Harvest',
    short: 'HARVEST',
    icon: 'leaf',
    meta: 'fields',
    stages: [2, 3],
    fx: { 2: { incomePct: 0.3 }, 3: { income: 5 } },
    text: { 2: '+30% tokens.', 3: '+5 tokens/s.' },
  }),
  navigators: S1('navigators', {
    name: 'The Navigators',
    short: 'NAVIG',
    icon: 'globe',
    meta: 'fields',
    stages: [2, 4],
    fx: { 2: { luck: 0.3 }, 4: { agentDrop: 0.5, autoPct: 0.2 } },
    text: { 2: 'Rare+ +30%.', 4: 'Models join 50% more often · auto 20% faster.' },
  }),
  lawgivers: S1('lawgivers', {
    name: 'The Lawgivers',
    short: 'LAW',
    icon: 'scale',
    meta: 'civitas',
    stages: [2, 4],
    fx: { 2: { guard: 0.2 }, 4: { catch: 0.1, debtShield: 0.15 } },
    text: { 2: 'Leaks −20% debt.', 4: 'Verifier +10% · debt effects −15%.' },
  }),
  geometers: S1('geometers', {
    name: 'The Geometers',
    short: 'GEOM',
    icon: 'hash',
    meta: 'letters',
    stages: [2, 4],
    fx: { 2: { insightPct: 0.25 }, 4: { insightPct: 0.5, levelBonus: 1 } },
    text: { 2: '+25% insight.', 4: '+50% insight · copies give +1 extra level.' },
  }),
  stagecraft: S1('stagecraft', {
    name: 'Stagecraft',
    short: 'STAGE',
    icon: 'drum',
    meta: 'letters',
    stages: [2, 4],
    fx: { 2: { luck: 0.25 }, 4: { jackpot: 1 } },
    text: { 2: 'Rare+ +25%.', 4: 'SSR and Mythic ×2.' },
  }),
  glassworks: S1('glassworks', {
    name: 'Glassworks',
    short: 'GLASS',
    icon: 'potion',
    meta: 'craft',
    stages: [2, 4],
    fx: { 2: { catch: 0.08 }, 4: { tilt: 0.08, catch: 0.07 } },
    text: { 2: 'Verifier +8%.', 4: 'Slop −8% · verifier +7% more.' },
  }),
  engines: S1('engines', {
    name: 'The Engines',
    short: 'ENGINE',
    icon: 'settings-cog',
    meta: 'craft',
    stages: [2, 4],
    fx: { 2: { autoPct: 0.2 }, 4: { autoStoke: 1, incomePct: 0.5 } },
    text: { 2: 'Auto 20% faster.', 4: 'The fire stokes itself · +50% tokens.' },
  }),
  merchants: S1('merchants', {
    name: 'The Merchants',
    short: 'TRADE',
    icon: 'coins',
    meta: 'civitas',
    stages: [2, 3],
    fx: { 2: { income: 4 }, 3: { agents: 1 } },
    text: { 2: '+4 tokens/s.', 3: '+1 squad slot.' },
  }),
  wonders1: S1('wonders1', {
    name: 'Wonders of Brass & Paper',
    short: 'WONDERS',
    icon: 'crown',
    ultimate: true,
    rule: 'owned',
    stages: [3, 6, 9],
    fx: { 3: { insightPct: 0.75 }, 6: { slots: 1, agents: 1 }, 9: { tilt: 0.15, luck: 1, insightPct: 1 } },
    text: {
      3: '+75% insight.',
      6: '+1 context slot · +1 squad slot.',
      9: 'Slop −15% · Rare+ ×2 · +100% insight.',
    },
  }),
  // ---- Age 2 · The Terminal Age ----
  coders: S2('coders', {
    name: 'The Coders',
    short: 'CODE',
    icon: 'terminal',
    meta: 'code',
    stages: [2, 4],
    fx: { 2: { tilt: 0.05 }, 4: { tilt: 0.05, insightPct: 0.3 } },
    text: { 2: 'Slop −5%.', 4: 'Slop −5% more · +30% insight.' },
  }),
  logic: S2('logic', {
    name: 'Pure Logic',
    short: 'LOGIC',
    icon: 'hash',
    meta: 'code',
    stages: [2, 4],
    fx: { 2: { insightPct: 0.3 }, 4: { insightPct: 0.6, refine: 0.5 } },
    text: { 2: '+30% insight.', 4: '+60% insight · copies +50%.' },
  }),
  silicon: S2('silicon', {
    name: 'Silicon Valley',
    short: 'SILICON',
    icon: 'cpu',
    meta: 'hardware',
    stages: [2, 4, 6],
    fx: { 2: { income: 6 }, 4: { incomePct: 0.5 }, 6: { autoStoke: 1, income: 12 } },
    text: { 2: '+6 tokens/s.', 4: '+50% tokens.', 6: 'The fire stokes itself · +12 tokens/s.' },
  }),
  power: S2('power', {
    name: 'Power Grid',
    short: 'POWER',
    icon: 'zap',
    meta: 'hardware',
    stages: [2, 4],
    fx: { 2: { stokeMult: 1 }, 4: { incomePct: 0.4, autoStoke: 1 } },
    text: { 2: 'Stoking ×2.', 4: '+40% tokens · the fire stokes itself.' },
  }),
  storage: S2('storage', {
    name: 'Storage',
    short: 'DISK',
    icon: 'database',
    meta: 'hardware',
    stages: [2, 4],
    fx: { 2: { refine: 0.5 }, 4: { slots: 2, refine: 0.5 } },
    text: { 2: 'Copies +50% insight.', 4: '+2 context slots · copies +50% more.' },
  }),
  pixels: S2('pixels', {
    name: 'Pixel Pushers',
    short: 'PIXEL',
    icon: 'image',
    meta: 'screen',
    stages: [2, 4],
    fx: { 2: { luck: 0.3 }, 4: { jackpot: 1, luck: 0.3 } },
    text: { 2: 'Rare+ +30%.', 4: 'SSR and Mythic ×2 · Rare+ +30% more.' },
  }),
  terminals: S2('terminals', {
    name: 'Terminals',
    short: 'TTY',
    icon: 'terminal',
    meta: 'screen',
    stages: [2, 4],
    fx: { 2: { autoPct: 0.25 }, 4: { autoSpeed: 0.5, slots: 1 } },
    text: { 2: 'Auto 25% faster.', 4: 'Auto 50% faster · +1 context slot.' },
  }),
  scene: S2('scene', {
    name: 'The Scene',
    short: 'SCENE',
    icon: 'users',
    meta: 'campus',
    stages: [2, 4],
    fx: { 2: { agentDrop: 0.5 }, 4: { agents: 1, agentSkill: 0.25 } },
    text: { 2: 'Models join 50% more often.', 4: '+1 squad slot · model skills +25%.' },
  }),
  canteen: S2('canteen', {
    name: 'The Canteen',
    short: 'CANTEEN',
    icon: 'mug',
    meta: 'campus',
    stages: [2, 3],
    fx: { 2: { incomePct: 0.25 }, 3: { autoPct: 0.2, repairMult: 0.5 } },
    text: { 2: '+25% tokens.', 3: 'Auto 20% faster · repairs +50%.' },
  }),
  wonders2: S2('wonders2', {
    name: 'Wonders of the Terminal Age',
    short: 'WONDERS',
    icon: 'crown',
    ultimate: true,
    rule: 'owned',
    stages: [3, 6, 9],
    fx: { 3: { insightPct: 1 }, 6: { slots: 1, agents: 1 }, 9: { tilt: 0.15, luck: 1, insightPct: 1.5 } },
    text: {
      3: '+100% insight.',
      6: '+1 context slot · +1 squad slot.',
      9: 'Slop −15% · Rare+ ×2 · +150% insight.',
    },
  }),
  // ---- Age 3 · The Glass Age ----
  browsers: S3('browsers', {
    name: 'The Open Web',
    short: 'WEB',
    icon: 'globe',
    meta: 'web',
    stages: [2, 4],
    fx: { 2: { tilt: 0.06 }, 4: { slots: 1, insightPct: 0.4 } },
    text: { 2: 'Slop −6%.', 4: '+1 context slot · +40% insight.' },
  }),
  mobile: S3('mobile', {
    name: 'Pocket Glass',
    short: 'POCKET',
    icon: 'sparkles',
    meta: 'devices',
    stages: [2, 4],
    fx: { 2: { autoPct: 0.3 }, 4: { agentDrop: 0.6, income: 10 } },
    text: { 2: 'Auto 30% faster.', 4: 'Models join 60% more often · +10 tokens/s.' },
  }),
  cloud: S3('cloud', {
    name: 'The Cloud',
    short: 'CLOUD',
    icon: 'wind',
    meta: 'infra',
    stages: [2, 4],
    fx: { 2: { incomePct: 0.5 }, 4: { discount: 0.15, autoStoke: 1 } },
    text: { 2: '+50% tokens.', 4: 'Pull cost −15% · the fire stokes itself.' },
  }),
  social: S3('social', {
    name: 'The Feed',
    short: 'FEED',
    icon: 'message',
    meta: 'web',
    stages: [2, 4],
    fx: { 2: { agentDrop: 0.6 }, 4: { luck: 0.4, jackpot: 0.4 } },
    text: { 2: 'Models join 60% more often.', 4: 'Rare+ +40% · SSR/Mythic +40%.' },
  }),
  data: S3('data', {
    name: 'Data',
    short: 'DATA',
    icon: 'database',
    meta: 'infra',
    stages: [2, 4],
    fx: { 2: { insightPct: 0.4 }, 4: { refine: 1, insightPct: 0.4 } },
    text: { 2: '+40% insight.', 4: 'Copies +100% insight · +40% insight more.' },
  }),
  learning: S3('learning', {
    name: 'Machine Learning',
    short: 'ML',
    icon: 'sparkles',
    meta: 'mind',
    stages: [2, 4],
    fx: { 2: { insightPct: 0.6 }, 4: { tilt: 0.1, agentSkill: 0.4 } },
    text: { 2: '+60% insight.', 4: 'Slop −10% · model skills +40%.' },
  }),
  makers: S3('makers', {
    name: 'The Makers',
    short: 'MAKE',
    icon: 'tool-case',
    meta: 'devices',
    stages: [2, 4],
    fx: { 2: { repairMult: 0.5 }, 4: { income: 12, catch: 0.06 } },
    text: { 2: 'Repairs +50%.', 4: '+12 tokens/s · verifier +6%.' },
  }),
  security: S3('security', {
    name: 'Security',
    short: 'SEC',
    icon: 'shield',
    meta: 'infra',
    stages: [2, 4],
    fx: { 2: { guard: 0.25 }, 4: { debtShield: 0.25, catch: 0.1 } },
    text: { 2: 'Leaks −25% debt.', 4: 'Debt effects −25% · verifier +10%.' },
  }),
  wonders3: S3('wonders3', {
    name: 'Wonders of the Glass Age',
    short: 'WONDERS',
    icon: 'crown',
    ultimate: true,
    rule: 'owned',
    stages: [3, 6, 9],
    fx: { 3: { insightPct: 1.5 }, 6: { slots: 1, agents: 1 }, 9: { tilt: 0.15, luck: 1.5, insightPct: 2 } },
    text: {
      3: '+150% insight.',
      6: '+1 context slot · +1 squad slot.',
      9: 'Slop −15% · Rare+ ×2.5 · +200% insight.',
    },
  }),
};
export const SET_ORDER: readonly SetId[] = [
  'pair',
  'kit',
  'gather',
  'hearth',
  'firebearers',
  'painters',
  'rhythm',
  'words',
  'tales',
  'farm',
  'tribe',
  'reckon',
  'ore',
  'wonders',
  'scribes',
  'forge',
  'harvest',
  'navigators',
  'lawgivers',
  'geometers',
  'stagecraft',
  'glassworks',
  'engines',
  'merchants',
  'wonders1',
  'coders',
  'logic',
  'silicon',
  'power',
  'storage',
  'pixels',
  'terminals',
  'scene',
  'canteen',
  'wonders2',
  'browsers',
  'mobile',
  'cloud',
  'social',
  'data',
  'learning',
  'makers',
  'security',
  'wonders3',
];

export interface MetaDef {
  age: number;
  name: string;
  sets: readonly SetId[];
  fx: Fx;
  text: string;
}
export const META: Record<MetaId, MetaDef> = {
  survival: {
    age: 0,
    name: 'Survival',
    sets: ['pair', 'kit', 'gather'],
    fx: { tilt: 0.08 },
    text: 'Slop −8%, forever.',
  },
  firem: {
    age: 0,
    name: 'Fire Mastery',
    sets: ['hearth', 'firebearers'],
    fx: { stokeMult: 1, income: 3 },
    text: 'Stoking ×2 and +3 tokens/s, forever.',
  },
  culture: {
    age: 0,
    name: 'Culture',
    sets: ['painters', 'rhythm', 'words', 'tales'],
    fx: { luck: 0.5, slots: 1 },
    text: 'Rare+ +50% and +1 context slot, forever.',
  },
  civ: {
    age: 0,
    name: 'Civilization',
    sets: ['farm', 'tribe', 'reckon', 'ore'],
    fx: { agents: 1, insightPct: 0.5 },
    text: '+1 squad slot and +50% insight, forever.',
  },
  letters: {
    age: 1,
    name: 'Letters',
    sets: ['scribes', 'geometers', 'stagecraft'],
    fx: { insightPct: 0.5, refine: 0.5 },
    text: '+50% insight and copies +50%, forever.',
  },
  craft: {
    age: 1,
    name: 'Craft',
    sets: ['forge', 'glassworks', 'engines'],
    fx: { incomePct: 0.5, catch: 0.05 },
    text: '+50% tokens and verifier +5%, forever.',
  },
  fields: {
    age: 1,
    name: 'Fields & Seas',
    sets: ['harvest', 'navigators'],
    fx: { luck: 0.5, income: 5 },
    text: 'Rare+ +50% and +5 tokens/s, forever.',
  },
  civitas: {
    age: 1,
    name: 'Civitas',
    sets: ['lawgivers', 'merchants'],
    fx: { agents: 1, guard: 0.2 },
    text: '+1 squad slot and leaks −20% debt, forever.',
  },
  code: {
    age: 2,
    name: 'Code',
    sets: ['coders', 'logic'],
    fx: { tilt: 0.1, insightPct: 0.5 },
    text: 'Slop −10% and +50% insight, forever.',
  },
  hardware: {
    age: 2,
    name: 'Hardware',
    sets: ['silicon', 'power', 'storage'],
    fx: { incomePct: 0.75, slots: 1 },
    text: '+75% tokens and +1 context slot, forever.',
  },
  screen: {
    age: 2,
    name: 'The Screen',
    sets: ['pixels', 'terminals'],
    fx: { luck: 0.75, autoPct: 0.25 },
    text: 'Rare+ +75% and auto 25% faster, forever.',
  },
  campus: {
    age: 2,
    name: 'Campus',
    sets: ['scene', 'canteen'],
    fx: { agents: 1, agentDrop: 0.5 },
    text: '+1 squad slot and models join 50% more often, forever.',
  },
  web: {
    age: 3,
    name: 'The Web',
    sets: ['browsers', 'social'],
    fx: { luck: 0.75, slots: 1 },
    text: 'Rare+ +75% and +1 context slot, forever.',
  },
  devices: {
    age: 3,
    name: 'Devices',
    sets: ['mobile', 'makers'],
    fx: { autoPct: 0.4, income: 15 },
    text: 'Auto 40% faster and +15 tokens/s, forever.',
  },
  infra: {
    age: 3,
    name: 'Infrastructure',
    sets: ['cloud', 'data', 'security'],
    fx: { incomePct: 1, debtShield: 0.2 },
    text: '+100% tokens and debt effects −20%, forever.',
  },
  mind: {
    age: 3,
    name: 'Mind',
    sets: ['learning'],
    fx: { insightPct: 1, agentSkill: 0.5 },
    text: '+100% insight and model skills +50%, forever.',
  },
};
export const META_ORDER: readonly MetaId[] = [
  'survival',
  'firem',
  'culture',
  'civ',
  'letters',
  'craft',
  'fields',
  'civitas',
  'code',
  'hardware',
  'screen',
  'campus',
  'web',
  'devices',
  'infra',
  'mind',
];
export const setsOfAge = (age: number): SetId[] => SET_ORDER.filter((k) => SETS[k].age === age);
export const metasOfAge = (age: number): MetaId[] => META_ORDER.filter((k) => META[k].age === age);

export interface Milestone {
  pct: number;
  fx: Fx;
  text: string;
}
export const MILESTONES: readonly Milestone[] = [
  { pct: 0.1, fx: { slots: 1 }, text: '+1 context slot' },
  { pct: 0.25, fx: { agents: 1 }, text: '+1 squad slot' },
  { pct: 0.4, fx: { pity: -10 }, text: 'Breakthrough 10 samples sooner' },
  { pct: 0.6, fx: { insightPct: 0.5 }, text: '+50% insight' },
  { pct: 0.8, fx: { slots: 1, incomePct: 0.25 }, text: '+1 context slot · +25% tokens' },
  { pct: 1, fx: { luck: 1 }, text: 'Stone age complete · Rare+ ×2' },
];
export const MASTERY_FX: Fx = { insightPct: 0.05 };
