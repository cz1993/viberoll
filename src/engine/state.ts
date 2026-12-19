// createState: the fresh universe and the chapter 0.3 sandbox.
import { SPOTS, TNODE, BAG_START } from './content';
import type { Preset, State } from './types';

export const DEFAULT_SEED = 20261020;
export const RULES_VERSION = 16;

export function createState(preset: Preset = 'fresh', seed: number = DEFAULT_SEED): State {
  const s: State = {
    seed,
    compute: 30,
    clock: 0,
    stokes: 0,
    insight: 0,
    debt: 0,
    owned: {},
    grade: {},
    context: [],
    quirks: [],
    quant: 'FP16',
    auto: false,
    pity: 0,
    harness: { context: 0, inference: 0, swarm: 0, verifier: 0 },
    chapterReached: 0,
    prompts: 0,
    samples: 0,
    caught: 0,
    leaked: 0,
    quirkSerial: 0,
    agents: { ember: 1 },
    squad: ['ember'],
    target: 'any',
    budget: 3,
    maint: 0,
    repairPool: 0,
    seen: {},
    agentPity: 0,
    seedPrompt: '',
    setRule: 'context',
    dupeModel: 'hybrid',
    review: null,
    tree: { core: 1 },
    treeSpent: 0,
    facets: {},
    affixes: {},
    rules: RULES_VERSION,
    agentBoost: {},
    tune: {},
    nextForced: null,
    age: 0,
    legacy: { insight: 0, models: [] },
    bag: { ...BAG_START },
    bagCarry: { ...BAG_START },
    breakMiss: 0,
    grounding: 0,
    relics: {},
    relicCh: null,
    relicsAge: 0,
    coinAt: -1e9,
    heat: 0,
    attune: {},
    events: [],
    nextEventAt: 70,
    pendingChoice: null,
    eureka: 0,
  };
  if (preset === 'sandbox') {
    for (const id of [
      'stone',
      'flint',
      'charcoal',
      'ember',
      'hearth',
      'fiber',
      'ochre',
      'cordage',
      'spear',
      'music',
      'tally',
      'torch',
      'handaxe',
      'stencil',
      'pebbles',
      'gesture',
      'seeds',
    ])
      s.owned[id] = 1;
    s.owned.flint = 3;
    s.owned.charcoal = 3;
    s.grade = { flint: 'rare' };
    s.context = ['stone', 'flint', 'charcoal', 'ember', 'ochre'];
    Object.assign(s, {
      compute: 1400,
      insight: 262,
      debt: 13,
      pity: 31,
      chapterReached: 2,
      prompts: 64,
      samples: 96,
      caught: 30,
      leaked: 3,
      maint: 0,
      agents: { ember: 1, loom8: 1, orrery: 1, galemini: 1 },
      squad: ['ember', 'orrery'],
      seen: { slop: true, common: true, rare: true },
      seedPrompt: 'make fire',
      target: 'rare',
      budget: 10,
    } satisfies Partial<State>);
    s.quirks = [
      { id: 'q1', name: 'Rocks are shy', fam: 'nature', w: 4, e: 4, at: SPOTS[2], born: -60 },
      { id: 'q2', name: 'Counting stops at three', fam: 'counting', w: 5, e: 5, at: SPOTS[5], born: -30 },
      { id: 'q3', name: 'Clouds are escaped sheep', fam: 'nature', w: 4, e: 4, at: SPOTS[1], born: -10 },
    ];
    s.quirkSerial = 3;
    for (const id of ['c1', 'c1', 'c2', 'i1', 'i2', 's1', 's2', 's3', 'v1', 'v2']) {
      s.tree[id] = (s.tree[id] || 0) + 1;
      const br = TNODE[id].br;
      if (br && br !== 'bridge') s.harness[br]++;
    }
    s.nextEventAt = 20;
  }
  if (preset === 'brass') {
    // Early in the Brass & Paper age: the whole stone age behind you, a few new finds, a legacy of retired models.
    for (const id of [
      'stone',
      'flint',
      'charcoal',
      'ember',
      'hearth',
      'fiber',
      'ochre',
      'cordage',
      'spear',
      'music',
      'tally',
      'torch',
      'handaxe',
      'stencil',
      'pebbles',
      'gesture',
      'seeds',
      'mural',
      'village',
      'bronze',
      'copper',
      'tin',
      'shelter',
      'cultivation',
      'pottery',
      'clay',
    ])
      s.owned[id] = 1;
    s.owned.flint = 6;
    s.owned.charcoal = 12;
    s.grade = { flint: 'rare', charcoal: 'ssr' };
    for (const id of ['tablet', 'stylus', 'furnace', 'abacus', 'fresco', 'papyrus']) s.owned[id] = 1;
    s.context = ['tablet', 'stylus', 'furnace', 'abacus', 'fresco'];
    Object.assign(s, {
      age: 1,
      compute: 4200,
      insight: 180,
      debt: 6,
      pity: 12,
      chapterReached: 1,
      prompts: 420,
      samples: 1300,
      caught: 500,
      leaked: 80,
      quirkSerial: 40,
      agents: { ember: 1, cogmk1: 1, tapestry: 1 },
      squad: ['ember', 'tapestry'],
      seen: { slop: true, common: true, rare: true, ssr: true },
      seedPrompt: 'make fire',
      target: 'rare',
      budget: 10,
      legacy: { insight: 7200, models: ['loom8', 'galemini', 'kestrel', 'orrery'] },
      facets: { charcoal: [0, 1] },
      affixes: { pair: 0, hearth: 1 },
    } satisfies Partial<State>);
    s.quirks = [
      { id: 'q41', name: 'Pots leak only on Tuesdays', fam: 'physics', w: 3, e: 3, at: SPOTS[4], born: -20 },
    ];
    for (const id of [
      'c1',
      'c1',
      'c1',
      'c2',
      'c3a',
      'i1',
      'i1',
      'i2',
      's1',
      's1',
      's2',
      's3',
      's5',
      'v1',
      'v1',
      'v2',
      'v3',
      'bSV',
    ]) {
      s.tree[id] = (s.tree[id] || 0) + 1;
      const br = TNODE[id].br;
      if (br && br !== 'bridge') s.harness[br]++;
    }
    s.treeSpent = 6400;
    s.quant = 'INT8';
    s.nextEventAt = 30;
  }
  return s;
}
