// VibeRoll v11 — Era 0 engine (pure, seeded).
// PROMPT → squad samples (stop rule within a budget) → VERIFIER → COMMIT.
// v11: constellation world (each set is a constellation), sets of 2–6 + meta-sets + a 10-piece ultimate set,
// codex milestone rewards, context window sized by the squad's models, bug families + age-scaled fix costs, code review.
export const TIERS = ['slop', 'common', 'rare', 'ssr', 'mythic'];
export const TIER = {
  slop: { label: 'Slop', color: '#bac1d1', base: .70, insight: 0 },
  common: { label: 'Common', color: '#8ce3bf', base: .245, insight: 8 },
  rare: { label: 'Rare', color: '#8bcaff', base: .049, insight: 40 },
  ssr: { label: 'SSR', color: '#ffde86', base: .0059, insight: 250 },
  mythic: { label: 'Mythic', color: '#cf99ff', base: .0001, insight: 2000 },
};
export const TV = { slop: 0, common: 1, rare: 2, ssr: 3, mythic: 4 };
export const QUANT = { FP16: { label: 'FP16', cost: 1, slop: 0 }, INT8: { label: 'INT8', cost: .5, slop: .06 }, INT4: { label: 'INT4', cost: .25, slop: .15 } };
export const CHAPTERS = [
  { n: '0.1', name: 'The First Spark', at: 0, fog: .87 }, { n: '0.2', name: 'Hearth & Hunt', at: 60, fog: .8 }, { n: '0.3', name: 'Marks & Meaning', at: 250, fog: .72 },
  { n: '0.4', name: 'Settlement', at: 800, fog: .63 }, { n: '0.5', name: 'Bronze & Number', at: 2500, fog: .54 },
];
export const LABS = {
  hearth: { name: 'Hearth', color: '#ff9a4a', icon: 'fire' }, loom: { name: 'Open Loom', color: '#8fd16a', icon: 'git-branch' }, northwind: { name: 'Northwind', color: '#5fd4c4', icon: 'wind' },
  quill: { name: 'Quill', color: '#ffd36b', icon: 'terminal' }, orrery: { name: 'Orrery', color: '#ff86c1', icon: 'eye' }, kestrel: { name: 'Kestrel', color: '#7aa8ff', icon: 'feather' },
  lumen: { name: 'Lumen', color: '#b59cff', icon: 'sparkles' }, base: { name: 'Untuned', color: '#5a5047', icon: 'cpu' },
};
export const BENCH = [['mythic', 90], ['ssr', 80], ['rare', 65], ['common', 0]];
export const tierOfBench = b => BENCH.find(([, t]) => b >= t)[0];
export const AGENTS = [
  { id: 'ember', name: 'Ember Nano', short: 'Ember', lab: 'hearth', bench: 41, size: 'NANO', ctx: 4, skill: { tilt: .05 }, skillText: 'Slop −5% · your guide', line: 'Small, warm, mostly right. I’ll keep the fire going.' },
  { id: 'loom8', name: 'Loom 8B', short: 'Loom 8B', lab: 'loom', bench: 52, size: '8B', ctx: 4, skill: { costMult: .4 }, skillText: 'Open weights · samples cost 40%', line: 'Open weights, open mind. Mostly empty.' },
  { id: 'galemini', name: 'Gale Mini', short: 'Gale Mini', lab: 'northwind', bench: 58, size: 'MINI', ctx: 5, skill: { costMult: .6, catch: .2 }, skillText: 'Cheap · catches +20% of its own slop', line: 'Fast. Tidy. Double-checks everything twice.' },
  { id: 'kestrel', name: 'Kestrel Long', short: 'Kestrel', lab: 'kestrel', bench: 68, size: '1M', ctx: 8, skill: {}, skillText: 'Huge context window (8 slots)', line: 'I remember everything you ever said. Everything.' },
  { id: 'quill', name: 'Quill Coder', short: 'Quill', lab: 'quill', bench: 71, size: 'CODE', ctx: 5, skill: { tilt: .1, branch: 'Tools', branchMult: 2, costMult: 1.2 }, skillText: 'Slop −10% · Tools insight ×2 · cost ×1.2', line: 'I write the tests first. Then the rock.' },
  { id: 'orrery', name: 'Orrery Vision', short: 'Orrery', lab: 'orrery', bench: 74, size: 'VIS', ctx: 5, skill: { luck: .6, costMult: 1.3 }, skillText: 'Rare+ weight +60% · cost ×1.3', line: 'I see patterns in the noise. Some are real.' },
  { id: 'loommoe', name: 'Loom MoE', short: 'Loom MoE', lab: 'loom', bench: 77, size: 'MOE', ctx: 6, skill: { pity: 2 }, skillText: 'Fills the feedback loop ×2', line: 'Sixty-four experts. One opinion. Eventually.' },
  { id: 'lumenpro', name: 'Lumen Pro', short: 'Lumen Pro', lab: 'lumen', bench: 84, size: 'PRO', ctx: 6, skill: { catch: 1, guard: .5, costMult: 2 }, skillText: 'Catches nearly all its slop · cost ×2', line: 'Careful. Expensive. Rarely wrong.' },
  { id: 'galethink', name: 'Gale Think', short: 'Gale Think', lab: 'northwind', bench: 87, size: 'THINK', ctx: 6, skill: { quantImmune: true, luck: .3, tilt: .1, costMult: 2.5 }, skillText: 'Ignores precision slop · Rare+ +30% · cost ×2.5', line: 'Let me think about that. …Okay. Rock.' },
  { id: 'lumenmax', name: 'Lumen Max', short: 'Lumen Max', lab: 'lumen', bench: 93, size: 'MAX', ctx: 7, skill: { tilt: .2, luck: 1, catch: .3, costMult: 4 }, skillText: 'Slop −20% · Rare+ ×2 · cost ×4', line: 'The frontier. Bring a bigger fire.' },
];
for (const a of AGENTS) { a.tier = tierOfBench(a.bench); a.role = LABS[a.lab].name; }
export const AGENT = Object.fromEntries(AGENTS.map(a => [a.id, a]));
export const APPRENTICE = { id: 'apprentice', name: 'Base model', short: 'Base', lab: 'base', bench: 20, size: 'BASE', ctx: 3, tier: 'slop', role: 'Untuned', skill: {}, skillText: 'No skill · fills an empty slot' };
export const PILLARS = {
  context: { name: 'Context', thesis: 'Tilt the odds', icon: 'database', analog: 'Prompting, retrieval and fine-tuning reshape P(y | x). The base window comes from your best-context model.', steps: [
    { name: 'System prompt', fx: { tilt: .06 }, cost: 40, note: 'Condition the prior. Slop −6%.' },
    { name: 'Few-shot examples', fx: { slots: 1 }, cost: 120, note: '+1 context slot on top of the model window.' },
    { name: 'RAG index', fx: { tilt: .08, refine: 1 }, cost: 400, note: 'Slop −8%. Copies yield double insight.' },
    { name: 'Long context', fx: { slots: 1 }, cost: 1200, note: '+1 context slot.' },
    { name: 'Fine-tuned prior', fx: { luck: .5 }, cost: 3600, note: 'Rare and above +50% weight.' },
  ] },
  inference: { name: 'Inference', thesis: 'Cheaper pulls', icon: 'speed-fast', analog: 'Quantization and caching make each pull cheaper. Lower precision samples more slop.', steps: [
    { name: 'INT8 quantization', fx: { unlock: 'INT8' }, cost: 50, note: 'Half cost per sample. Slop +6%.' },
    { name: 'Prompt caching', fx: { discount: .25 }, cost: 150, note: 'Reuse the shared prefix. Cost −25%.' },
    { name: 'INT4 quantization', fx: { unlock: 'INT4' }, cost: 450, note: 'Quarter cost. Slop +15%.' },
    { name: 'Speculative decoding', fx: { autoSpeed: 1 }, cost: 1300, note: 'Draft, then verify. Auto prompts 2× faster.' },
    { name: 'KV-cache paging', fx: { discount: .2 }, cost: 4000, note: 'Less wasted memory. Cost −20%.' },
  ] },
  swarm: { name: 'Swarm', thesis: 'More pulls at once', icon: 'users', analog: 'One prompt, many models. P(hit) = 1 − (1 − p)^N.', steps: [
    { name: 'Second slot', fx: { agents: 1 }, cost: 60, note: 'Deploy two models per prompt.' },
    { name: 'Retry loop', fx: { stop: true }, cost: 150, note: 'Stop rule: keep sampling until a target tier lands, within a budget.' },
    { name: 'Orchestrator', fx: { auto: true, income: 2 }, cost: 400, note: 'Unlocks auto-prompt. Models tend the fire: +2 tokens/s.' },
    { name: 'Worker pool', fx: { agents: 2 }, cost: 1200, note: '+2 squad slots.' },
    { name: 'Best-of-N rerank', fx: { rerank: 1 }, cost: 3500, note: 'Re-sample one slop per pass.' },
  ] },
  verifier: { name: 'Verifier', thesis: 'Check the pulls', icon: 'check-double', analog: 'Generating is hard; checking is cheap. Only verified samples commit to reality.', steps: [
    { name: 'Unit tests', fx: { catch: .15 }, cost: 40, note: 'Catch 65% of slop.' },
    { name: 'Type checker', fx: { catch: .1 }, cost: 140, note: 'Catch 75%.' },
    { name: 'LLM-as-judge', fx: { catch: .1, pity: -10 }, cost: 500, note: 'Catch 85%. Breakthrough pity 50 → 40.' },
    { name: 'Reward model', fx: { catch: .07 }, cost: 1500, note: 'Catch 92%.' },
    { name: 'Formal proof', fx: { catch: .07 }, cost: 4500, note: 'Catch 99%.' },
  ] },
};
const n = (id, name, tier, branch, ch, req, ctx, fx, art, blurb) => ({ id, name, tier, branch, ch, req, ctx, fx, art, blurb });
export const NODES = [
  n('stone', 'Stone flake', 'common', 'Tools', 1, [], [], { insightPct: .05 }, 'diamond-gem', 'An ordinary sharp edge. Everything starts somewhere.'),
  n('flint', 'Flint knapping', 'common', 'Tools', 1, ['stone'], [], { insightPct: .1 }, 'zap', 'Strike stone with stone. Shape the edge.'),
  n('charcoal', 'Charcoal dust', 'common', 'Fire', 1, [], [], { income: 1 }, 'drop', 'What the lightning left behind.'),
  n('ember', 'Friction ember', 'rare', 'Fire', 1, ['charcoal', 'fiber'], [], { income: 3 }, 'fire', 'Fire on demand, not by luck.'),
  n('hearth', 'Controlled hearth', 'rare', 'Fire', 1, ['ember'], [], { incomePct: .25, guard: .1 }, 'sun', 'A circle of stones. A place to return to.'),
  n('torch', 'Torch', 'common', 'Fire', 2, ['ember'], [], { income: 1 }, 'lightbulb', 'Fire you can carry. The night shrinks.'),
  n('smoke', 'Smoke signal', 'common', 'Fire', 3, ['torch'], [], { autoPct: .1 }, 'wind', 'Long-distance messaging. Latency: one hill.'),
  n('pouch', 'Ember pouch', 'rare', 'Fire', 3, ['torch', 'cordage'], [], { income: 2, guard: .05 }, 'package', 'Carry a spark in a leaf. Light anywhere.'),
  n('cordage', 'Woven cordage', 'common', 'Tools', 2, ['fiber'], [], { incomePct: .08 }, 'link', 'Twist fiber into strength.'),
  n('spear', 'Hafted spear', 'common', 'Tools', 2, ['flint', 'cordage'], [], { insightPct: .1 }, 'sword', 'Point, shaft, binding. Reach.'),
  n('handaxe', 'Hand axe', 'common', 'Tools', 2, ['flint'], [], { catch: .05 }, 'tool-case', 'One tool for everything. Badly.'),
  n('needle', 'Bone needle', 'rare', 'Tools', 3, ['cordage', 'spear'], [], { incomePct: .15 }, 'feather', 'Clothes that fit. Winter, solved-ish.'),
  n('fiber', 'Plant fiber', 'common', 'Food', 1, [], [], { incomePct: .1 }, 'tree', 'Strands that bend instead of break.'),
  n('seeds', 'Wild grain gathering', 'common', 'Food', 2, ['fiber'], [], { incomePct: .1 }, 'leaf', 'Seeds that fall can be gathered.'),
  n('weir', 'Fish weir', 'common', 'Food', 3, ['cordage'], [], { income: 1 }, 'fish', 'A fence the fish forget to avoid.'),
  n('cooking', 'Cooked meals', 'rare', 'Food', 2, ['hearth', 'hunt'], [], { slots: 1 }, 'mug', 'More calories, bigger brains. +1 context slot.'),
  n('cultivation', 'Crop cultivation', 'rare', 'Food', 4, ['seeds', 'cooking'], [], { incomePct: .4 }, 'tree-pine', 'Plant on purpose. Harvest on schedule.'),
  n('irrigation', 'Irrigation channel', 'rare', 'Food', 4, ['cultivation'], [], { incomePct: .3, tilt: .03 }, 'waves', 'Guide the river where it is needed.'),
  n('ochre', 'Ochre pigment', 'common', 'Art', 1, [], [], { luck: .1 }, 'colors-swatch', 'Red earth. Useless, until it is not.'),
  n('stencil', 'Hand stencil', 'common', 'Art', 2, ['ochre'], [], { luck: .08 }, 'image', 'I was here. Signed, a hand.'),
  n('beads', 'Shell beads', 'common', 'Art', 2, ['stone'], [], { luck: .06 }, 'coins', 'Pretty, useless, and suddenly valuable.'),
  n('figurine', 'Carved figurine', 'rare', 'Art', 3, ['flint', 'ochre'], [], { jackpot: .2 }, 'human', 'Small, round, and somehow important.'),
  n('music', 'Bone flute', 'common', 'Art', 2, ['stone'], [], { autoPct: .1 }, 'music', 'Five holes. A rhythm for work.'),
  n('myth', 'Shared myth', 'rare', 'Art', 3, ['syntax'], [], { guard: .25 }, 'star', 'A story that holds the group together.'),
  n('tally', 'Tally marks', 'common', 'Number', 2, ['flint'], [], { insightPct: .08 }, 'hash', 'Notches on bone. Memory outside the head.'),
  n('pebbles', 'Pebble counters', 'common', 'Number', 2, ['stone'], [], { insightPct: .06 }, 'blocks', 'One pebble per goat. Do not shake the bag.'),
  n('base10', 'Finger counting', 'rare', 'Number', 3, ['tally'], ['tally', 'syntax'], { insightPct: .2 }, 'hand', 'Group by ten. Count further with less memory.'),
  n('calendar', 'Lunar calendar', 'common', 'Number', 3, ['tally'], [], { insightPct: .1 }, 'moon', 'Thirty notches, then the moon starts over.'),
  n('quipu', 'Knotted cords', 'rare', 'Number', 3, ['cordage', 'tally'], [], { refine: .5 }, 'git-merge', 'Data storage, knot-based. Read with fingers.'),
  n('rod', 'Measuring rod', 'common', 'Number', 4, ['base10'], [], { catch: .05 }, 'scale', 'Everything is now exactly one rod long.'),
  n('gesture', 'Gesture signs', 'common', 'Language', 2, [], [], { tilt: .02 }, 'human-arms-up', 'Point, wave, glare. The first API.'),
  n('words', 'Proto-words', 'common', 'Language', 3, ['hunt'], [], { tilt: .03 }, 'comment', 'Mah. Kaa. Ugg. Meaning, roughly.'),
  n('syntax', 'Subject–verb–object', 'rare', 'Language', 3, ['words'], [], { tilt: .08 }, 'languages', 'Who did what to whom. Fewer misunderstandings.'),
  n('naming', 'Naming things', 'common', 'Language', 3, ['words'], [], { tilt: .03 }, 'notebook', 'One of the two hard problems. Already.'),
  n('songs', 'Work songs', 'common', 'Language', 3, ['music', 'words'], [], { autoPct: .1 }, 'drum', 'Lift on the beat. Nobody drops the mammoth.'),
  n('story', 'Storytelling', 'rare', 'Language', 3, ['syntax'], [], { insightPct: .15, guard: .05 }, 'book-open', 'Compression for knowledge. Lossy, but it travels.'),
  n('shelter', 'Thatched shelter', 'common', 'Society', 3, ['cordage'], [], { guard: .1 }, 'home', 'A roof against the rain.'),
  n('hunt', 'Cooperative hunt', 'rare', 'Society', 2, ['spear'], ['spear', 'hearth'], { agents: 1 }, 'target', 'Many hands, one plan. +1 squad slot.'),
  n('wolf', 'Wolf companion', 'rare', 'Society', 2, ['hunt'], [], { catch: .08 }, 'dog', 'A watchful friend at the edge of the fire.'),
  n('circle', 'Campfire circle', 'common', 'Society', 2, ['hearth'], [], { guard: .05 }, 'tent', 'Everyone faces the fire. And each other.'),
  n('gifts', 'Gift exchange', 'common', 'Society', 3, ['beads'], [], { agentDrop: .25 }, 'gift', 'I give you a bead, you owe me forever.'),
  n('council', 'Elders’ council', 'rare', 'Society', 4, ['story', 'shelter'], [], { catch: .08 }, 'teach', 'Code review, but for decisions.'),
  n('clay', 'Clay vessel', 'common', 'Matter', 4, ['hearth'], [], { income: 1 }, 'box', 'Earth that holds water.'),
  n('pottery', 'Fired pottery', 'rare', 'Matter', 4, ['clay', 'hearth'], [], { incomePct: .2 }, 'potion', 'Heat turns earth into stone you can shape.'),
  n('kiln', 'Kiln', 'rare', 'Matter', 4, ['pottery'], [], { incomePct: .15 }, 'factory', 'A fire with walls. Hotter, steadier, smokier.'),
  n('copper', 'Copper', 'rare', 'Matter', 5, ['pottery'], [], { catch: .05 }, 'el:Cu:29', 'Element 29. Green stone that bleeds metal.'),
  n('tin', 'Tin', 'rare', 'Matter', 5, ['copper'], [], { catch: .05 }, 'el:Sn:50', 'Element 50. Soft, until it is mixed.'),
  n('smelting', 'Smelting', 'common', 'Matter', 5, ['copper'], [], { income: 3 }, 'drop', 'Rocks melt if you insist.'),
  n('mural', 'Cave mural of the hunt', 'ssr', 'Art', 3, [], ['flint', 'ochre', 'charcoal'], { insightPct: .5, tilt: .05, keepContext: true }, 'spray-image', 'The first external memory. If reality collapses, the cave remembers.'),
  n('zero', 'The placeholder zero', 'mythic', 'Number', 3, ['base10'], [], { insightPct: 9 }, 'circle', 'Nothing, written down. Every calculation ×10.'),
  n('feast', 'The great feast', 'rare', 'Food', 3, ['cooking', 'hunt'], [], { incomePct: .3 }, 'trophy', 'Everyone eats. Everyone remembers who brought the mammoth.'),
  n('village', 'First village', 'ssr', 'Society', 4, ['shelter'], ['shelter', 'cultivation', 'pottery'], { agents: 2, slots: 1 }, 'building-community', 'Strangers become neighbours. +2 squad slots, +1 context slot.'),
  n('standing', 'Standing stones', 'ssr', 'Society', 4, ['shelter'], ['calendar', 'circle'], { tilt: .06 }, 'buildings', 'Rocks, but on purpose. The sun agrees.'),
  n('trade', 'Long-distance trade', 'ssr', 'Society', 4, ['gifts', 'beads'], [], { agentDrop: .5 }, 'shuffle', 'Your beads, their obsidian. Ideas travel with them.'),
  n('bronze', 'Bronze alloy', 'ssr', 'Matter', 5, [], ['copper', 'tin', 'hearth'], { income: 10, catch: .1 }, 'tools', 'Two weak metals, one strong age.'),
  n('astro', 'Sky calendar', 'ssr', 'Number', 5, ['calendar', 'base10'], [], { insightPct: .4 }, 'globe', 'The stars repeat. Write it down. Predict the floods.'),
  n('glyph', 'First glyphs', 'mythic', 'Language', 5, ['tally', 'stencil', 'naming'], [], { insightPct: 2, tilt: .05 }, 'script', 'Marks that mean words. Memory that outlives you.'),
  n('wheel', 'The wheel', 'mythic', 'Matter', 5, ['pottery'], ['copper', 'cordage'], { incomePct: 1, autoPct: .3 }, 'settings-cog', 'Round, at last. Not triangular. Not square.'),
];
const SET_OF = { stone: 'pair', flint: 'pair', charcoal: 'hearth', ember: 'hearth', hearth: 'hearth', torch: 'firebearers', smoke: 'firebearers', pouch: 'firebearers', cordage: 'kit', spear: 'kit', handaxe: 'kit', needle: 'kit', fiber: 'gather', seeds: 'gather', weir: 'gather', cooking: 'farm', cultivation: 'farm', irrigation: 'farm', ochre: 'painters', stencil: 'painters', beads: 'painters', figurine: 'painters', music: 'rhythm', myth: 'rhythm', tally: 'reckon', pebbles: 'reckon', base10: 'reckon', calendar: 'reckon', quipu: 'reckon', rod: 'reckon', gesture: 'words', words: 'words', syntax: 'words', naming: 'words', songs: 'words', story: 'tales', shelter: 'tales', hunt: 'tribe', wolf: 'tribe', circle: 'tribe', gifts: 'tribe', council: 'tribe', clay: 'ore', pottery: 'ore', kiln: 'ore', copper: 'ore', tin: 'ore', smelting: 'ore', mural: 'wonders', zero: 'wonders', feast: 'wonders', village: 'wonders', standing: 'wonders', trade: 'wonders', bronze: 'wonders', astro: 'wonders', glyph: 'wonders', wheel: 'wonders' };
for (const x of NODES) x.set = SET_OF[x.id];
export const NODE = Object.fromEntries(NODES.map(x => [x.id, x]));
export const SETS = {
  pair: { name: 'Knapper’s Pair', short: 'PAIR', icon: 'zap', meta: 'survival', stages: [2], fx: { 2: { tilt: .05 } }, text: { 2: 'Slop −5%.' } },
  kit: { name: 'Hunter’s Kit', short: 'KIT', icon: 'tools', meta: 'survival', stages: [2, 4], fx: { 2: { catch: .1 }, 4: { recycle: true, catch: .1 } }, text: { 2: 'Verifier +10%.', 4: 'Verifier +10% more · caught slop refunds its cost.' } },
  gather: { name: 'Gatherers', short: 'GATHER', icon: 'leaf', meta: 'survival', stages: [2, 3], fx: { 2: { income: 1 }, 3: { repairMult: 1 } }, text: { 2: '+1 token per second.', 3: 'Repairs twice as fast.' } },
  hearth: { name: 'Hearthfire', short: 'HEARTH', icon: 'fire', meta: 'firem', stages: [2, 3], fx: { 2: { stokeMult: 1 }, 3: { incomePct: .5 } }, text: { 2: 'Stoking gives double tokens.', 3: '+50% token income.' } },
  firebearers: { name: 'Firebearers', short: 'FIREBEAR', icon: 'lightbulb', meta: 'firem', stages: [2, 3], fx: { 2: { income: 2 }, 3: { autoStoke: 1 } }, text: { 2: '+2 tokens per second.', 3: 'The fire stokes itself every second.' } },
  painters: { name: 'Cave Painters', short: 'PAINT', icon: 'brush', meta: 'culture', stages: [2, 4], fx: { 2: { luck: .25 }, 4: { jackpot: 1 } }, text: { 2: 'Rare+ weight +25%.', 4: 'SSR and Mythic weight ×2.' } },
  rhythm: { name: 'Rhythm & Myth', short: 'RHYTHM', icon: 'music', meta: 'culture', stages: [2], fx: { 2: { autoPct: .25, guard: .1 } }, text: { 2: 'Auto 25% faster · leaks −10% debt.' } },
  words: { name: 'First Words', short: 'WORDS', icon: 'message', meta: 'culture', stages: [3, 5], fx: { 3: { slots: 1 }, 5: { agentSkill: .5 } }, text: { 3: '+1 context slot.', 5: 'Every model’s skill +50%.' } },
  tales: { name: 'Hearth Tales', short: 'TALES', icon: 'book-open', meta: 'culture', stages: [2], fx: { 2: { pity: -10 } }, text: { 2: 'Breakthrough 10 samples sooner.' } },
  farm: { name: 'First Farmers', short: 'FARM', icon: 'tree-pine', meta: 'civ', stages: [2, 3], fx: { 2: { incomePct: .3 }, 3: { agents: 1 } }, text: { 2: '+30% tokens.', 3: '+1 squad slot.' } },
  tribe: { name: 'The Tribe', short: 'TRIBE', icon: 'users', meta: 'civ', stages: [3, 5], fx: { 3: { agentDrop: 1 }, 5: { agents: 1, auto: true } }, text: { 3: 'Models join twice as often.', 5: '+1 squad slot · auto-prompt.' } },
  reckon: { name: 'The Reckoners', short: 'RECKON', icon: 'calculator', meta: 'civ', stages: [2, 4, 6], fx: { 2: { insightPct: .2 }, 4: { levelBonus: 1 }, 6: { insightPct: .8 } }, text: { 2: '+20% insight.', 4: 'Every copy gives +1 extra level.', 6: '+80% insight.' } },
  ore: { name: 'Earth & Ore', short: 'ORE', icon: 'wall', meta: 'civ', stages: [2, 4, 6], fx: { 2: { guard: .3 }, 4: { noSpread: true }, 6: { debtShield: .5, repairMult: 1 } }, text: { 2: 'Leaks add 30% less debt.', 4: 'Bugs can’t spread.', 6: 'Debt effects halved · repairs ×2.' } },
  wonders: { name: 'Wonders of the Stone Age', short: 'WONDERS', icon: 'crown', ultimate: true, rule: 'owned', stages: [4, 7, 10], fx: { 4: { insightPct: .5 }, 7: { slots: 1, agents: 1 }, 10: { tilt: .15, luck: 1 } }, text: { 4: '+50% insight.', 7: '+1 context slot · +1 squad slot.', 10: 'Slop −15% · Rare+ ×2.' } },
};
export const SET_ORDER = ['pair', 'kit', 'gather', 'hearth', 'firebearers', 'painters', 'rhythm', 'words', 'tales', 'farm', 'tribe', 'reckon', 'ore', 'wonders'];
for (const k of SET_ORDER) SETS[k].pieces = NODES.filter(x => x.set === k).map(x => x.id);
export const META = {
  survival: { name: 'Survival', sets: ['pair', 'kit', 'gather'], fx: { tilt: .08 }, text: 'Slop −8%, forever.' },
  firem: { name: 'Fire Mastery', sets: ['hearth', 'firebearers'], fx: { stokeMult: 1, income: 3 }, text: 'Stoking ×2 and +3 tokens/s, forever.' },
  culture: { name: 'Culture', sets: ['painters', 'rhythm', 'words', 'tales'], fx: { luck: .5, slots: 1 }, text: 'Rare+ +50% and +1 context slot, forever.' },
  civ: { name: 'Civilization', sets: ['farm', 'tribe', 'reckon', 'ore'], fx: { agents: 1, insightPct: .5 }, text: '+1 squad slot and +50% insight, forever.' },
};
export const MILESTONES = [
  { pct: .1, fx: { slots: 1 }, text: '+1 context slot' }, { pct: .25, fx: { agents: 1 }, text: '+1 squad slot' }, { pct: .4, fx: { pity: -10 }, text: 'Breakthrough 10 samples sooner' },
  { pct: .6, fx: { insightPct: .5 }, text: '+50% insight' }, { pct: .8, fx: { slots: 1, incomePct: .25 }, text: '+1 context slot · +25% tokens' }, { pct: 1, fx: { luck: 1 }, text: 'Stone age complete · Rare+ ×2' },
];
export const MASTERY_FX = { insightPct: .05 };
export const BUG_FAMILIES = {
  physics: { name: 'Bad physics', short: 'PHYSICS', fx: { 2: { bugCost: .15 }, 3: { bugCost: .4 } }, text: { 2: 'Costs +15%.', 3: 'Costs +40%.' } },
  luck: { name: 'Superstition', short: 'SUPERSTITION', fx: { 2: { bugCatch: .08 }, 3: { bugCatch: .2 } }, text: { 2: 'Verifier −8%.', 3: 'Verifier −20%.' } },
  counting: { name: 'Bad math', short: 'BAD MATH', fx: { 2: { bugInsight: .15 }, 3: { bugInsight: .35 } }, text: { 2: 'Insight −15%.', 3: 'Insight −35%.' } },
  nature: { name: 'Nature myths', short: 'MYTHS', fx: { 2: { bugIncome: .15 }, 3: { bugIncome: .35 } }, text: { 2: 'Token income −15%.', 3: 'Token income −35%.' } },
};
const QUIRKS = [['Triangular cart rollers', 'physics'], ['Square wheel prototype', 'physics'], ['Water flows uphill on feast days', 'physics'], ['Phlogiston fire theory', 'physics'], ['Throw spears backwards for luck', 'luck'], ['Trial by crab combat', 'luck'], ['Ochre cures everything', 'luck'], ['Sleep under the waterfall', 'luck'], ['Counting stops at three', 'counting'], ['Name every pebble', 'counting'], ['Two plus two is fish', 'counting'], ['Zero is a myth', 'counting'], ['Rocks are shy', 'nature'], ['The moon is a hole in the sky', 'nature'], ['Clouds are escaped sheep', 'nature'], ['Mammoths are a rumour', 'nature'], ['Fire is a small angry animal', 'nature'], ['Eat the glowing berries', 'nature']];
// World: constellations grouped into four meta regions around the campfire; the ultimate set rings the fire.
export const WORLD = { cx: 720, cy: 404, wrx: 132, wry: 72 };
export const CLUSTERS = { painters: [400, 160], words: [580, 168], rhythm: [372, 280], tales: [500, 290], reckon: [862, 158], ore: [1042, 168], farm: [810, 288], tribe: [960, 285], kit: [400, 444], pair: [522, 472], gather: [604, 560], hearth: [880, 532], firebearers: [1010, 545] };
export const REGIONS = { culture: { x: 318, y: 96, align: 'left' }, civ: { x: 1122, y: 96, align: 'right' }, survival: { x: 318, y: 376, align: 'left' }, firem: { x: 1122, y: 470, align: 'right' } };
const SHAPE = { 2: [[-18, 0], [18, 0]], 3: [[0, -21], [21, 12], [-21, 12]], 4: [[0, -26], [26, 0], [0, 26], [-26, 0]], 5: [0, 1, 2, 3, 4].map(i => [Math.round(Math.cos((-90 + i * 72) * Math.PI / 180) * 30), Math.round(Math.sin((-90 + i * 72) * Math.PI / 180) * 30)]), 6: [0, 1, 2, 3, 4, 5].map(i => [Math.round(Math.cos((-90 + i * 60) * Math.PI / 180) * 33), Math.round(Math.sin((-90 + i * 60) * Math.PI / 180) * 33)]) };
for (const k of SET_ORDER) { const S = SETS[k]; S.pieces.forEach((id, i) => { if (k === 'wonders') { const a = (-90 + i * 36) * Math.PI / 180; NODE[id].at = [Math.round(WORLD.cx + Math.cos(a) * WORLD.wrx), Math.round(WORLD.cy + Math.sin(a) * WORLD.wry)]; } else { const c = CLUSTERS[k], o = SHAPE[S.pieces.length][i]; NODE[id].at = [c[0] + o[0], c[1] + o[1]]; } }); }
const SPOTS = [[560, 342], [880, 340], [548, 410], [892, 410], [654, 500], [786, 506], [480, 395], [990, 418], [700, 230], [740, 590], [300, 450], [1100, 440], [660, 120], [760, 112], [690, 626], [930, 618]];

const rng = s => () => { s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0; return s.seed / 4294967296; };
export const chapterOf = insight => CHAPTERS.reduce((c, ch, i) => insight >= ch.at ? i : c, 0);
export const BUDGETS = [1, 3, 10, 30];
export const DEBT_STAGES = [10, 25, 50, 75];
export const DEBT_NAMES = ['Clean', 'Messy', 'Fragile', 'Brittle', 'Crisis'];
export const LV_GAIN = { slop: 0, common: 1, rare: 2, ssr: 5, mythic: 10 };
export const ASCEND = [5, 10, 20];
export const LV_CAP = 30;
export function gradeOf(s, id) { const x = NODE[id]; if (!x) return 'common'; if (s.dupeModel === 'levels') return TIERS[Math.min(4, TV[x.tier] + ASCEND.filter(k => (s.owned[id] || 1) >= k).length)]; return (s.grade && s.grade[id]) || x.tier; }
export function itemMult(s, id) { const lv = s.owned[id] || 1, steps = TV[gradeOf(s, id)] - TV[NODE[id].tier]; return (1 + .1 * (lv - 1)) * (1 + .5 * steps); }
export const fixCost = (q, clock = 0) => Math.round(q.w * 6 * Math.min(5, 1 + Math.max(0, clock - (q.born || 0)) / 45));
export const refactorCost = fixCost;
export const reviewCost = s => 2 * s.quirks.reduce((a, q) => a + fixCost(q, s.clock || 0), 0);
export const reviewDuration = s => Math.round((4 + 1.2 * s.quirks.length) * 10) / 10;

function createState0(preset = 'fresh', seed = 20261020) {
  const s = { seed, compute: 30, clock: 0, stokes: 0, insight: 0, debt: 0, owned: {}, grade: {}, context: [], quirks: [], quant: 'FP16', auto: false, pity: 0, harness: { context: 0, inference: 0, swarm: 0, verifier: 0 }, chapterReached: 0, prompts: 0, samples: 0, caught: 0, leaked: 0, quirkSerial: 0, agents: { ember: 1 }, squad: ['ember'], target: 'any', budget: 3, maint: 0, repairPool: 0, seen: {}, agentPity: 0, seedPrompt: '', setRule: 'context', dupeModel: 'hybrid', review: null };
  if (preset === 'sandbox') {
    for (const id of ['stone', 'flint', 'charcoal', 'ember', 'hearth', 'fiber', 'ochre', 'cordage', 'spear', 'music', 'tally', 'torch', 'handaxe', 'stencil', 'pebbles', 'gesture', 'seeds']) s.owned[id] = 1;
    s.owned.flint = 3; s.owned.charcoal = 3; s.grade = { flint: 'rare' };
    s.context = ['stone', 'flint', 'charcoal', 'ember', 'ochre'];
    Object.assign(s, { compute: 1400, insight: 262, debt: 13, pity: 31, harness: { context: 2, inference: 1, swarm: 2, verifier: 1 }, chapterReached: 2, prompts: 64, samples: 96, caught: 30, leaked: 3, maint: 0, agents: { ember: 1, loom8: 1, orrery: 1, galemini: 1 }, squad: ['ember', 'orrery'], seen: { slop: true, common: true, rare: true }, seedPrompt: 'make fire', target: 'rare', budget: 10 });
    s.quirks = [{ id: 'q1', name: 'Rocks are shy', fam: 'nature', w: 4, e: 4, at: SPOTS[2], born: -60 }, { id: 'q2', name: 'Counting stops at three', fam: 'counting', w: 5, e: 5, at: SPOTS[5], born: -30 }, { id: 'q3', name: 'Clouds are escaped sheep', fam: 'nature', w: 4, e: 4, at: SPOTS[1], born: -10 }];
    s.quirkSerial = 3;
  }
  return s;
}

const eligible = (s, x) => !s.owned[x.id] && x.ch <= s.chapterReached + 1 && x.req.every(r => s.owned[r]) && x.ctx.every(c => s.context.includes(c));
export const frontierOf = (s, tier) => NODES.filter(x => x.tier === tier && eligible(s, x));
export const bestSeen = s => ['mythic', 'ssr', 'rare', 'common'].find(t => s.seen[t]) || 'common';
const fillSquad = (s, slots) => { for (const a of AGENTS) { if (s.squad.length >= slots) break; if (s.agents[a.id] && !s.squad.includes(a.id)) s.squad.push(a.id); } };
const settle = s => { s.squad = s.squad.filter(id => s.agents[id]); fillSquad(s, derive(s).slots); const d = derive(s); if (s.context.length > d.ctxSlots) s.context = s.context.slice(0, d.ctxSlots); return s; };
const NOMULT = new Set(['agents', 'slots', 'pity', 'rerank', 'levelBonus']);

export function derive(s) {
  const fx = {};
  const add = (o, k = 1) => { for (const [key, v] of Object.entries(o || {})) { if (typeof v === 'number') fx[key] = (fx[key] || 0) + (NOMULT.has(key) ? v : v * k); else fx[key] = fx[key] || v; } };
  for (const [id, rk] of Object.entries(s.tree || {})) { const nd = TNODE[id]; if (nd && rk > 0) add(scaleFx(nd.fx, rk)); }
  for (const ev of (s.events || [])) if (ev.until > (s.clock || 0) && EVENT[ev.id] && EVENT[ev.id].fx) add(EVENT[ev.id].fx);
  for (const id of s.context) if (s.owned[id]) add(NODE[id].fx, itemMult(s, id));
  const sets = SET_ORDER.map(k => {
    const S = SETS[k], owned = S.pieces.filter(p => s.owned[p]).length, rule = S.rule || s.setRule;
    const count = rule === 'owned' ? owned : S.pieces.filter(p => s.owned[p] && s.context.includes(p)).length;
    for (const x of S.stages) if (count >= x) add(S.fx[x]);
    const mastered = owned === S.pieces.length; if (mastered) add(MASTERY_FX);
    return { id: k, count, owned, size: S.pieces.length, stage: S.stages.filter(x => count >= x).length, mastered, rule };
  });
  const mset = new Set(sets.filter(x => x.mastered).map(x => x.id));
  const metas = Object.entries(META).map(([k, M]) => { const done = M.sets.filter(x => mset.has(x)).length, full = done === M.sets.length; if (full) add(M.fx); return { id: k, done, total: M.sets.length, full, found: M.sets.some(x => SETS[x].pieces.some(p => s.owned[p])) }; });
  const codexN = Object.keys(s.owned).length, codexPct = codexN / NODES.length;
  const milestones = MILESTONES.map((m, i) => { const got = codexN >= Math.ceil(m.pct * NODES.length); if (got) add(m.fx); return { i, ...m, got, need: Math.ceil(m.pct * NODES.length) }; });
  const fam = {}; for (const q of s.quirks) fam[q.fam] = (fam[q.fam] || 0) + 1;
  const bugSets = Object.entries(BUG_FAMILIES).map(([k, F]) => { const c = fam[k] || 0, top = c >= 3 ? 3 : c >= 2 ? 2 : 0; if (top) add(F.fx[top]); return { id: k, count: c, stage: top }; });
  const unlocked = { FP16: true, INT8: !!fx.int8, INT4: !!fx.int4 };
  const quant = unlocked[s.quant] ? s.quant : 'FP16';
  const tilt = Math.min(.6, fx.tilt || 0), luck = fx.luck || 0, jackpot = fx.jackpot || 0;
  const shield = 1 - Math.min(.9, fx.debtShield || 0);
  const debtSlop = Math.min(.35, s.debt * .004) * shield, costMult = (1 + Math.min(3, s.debt * .02) * shield) * (1 + (fx.bugCost || 0)), debtCatch = Math.min(.3, s.debt * .004) * shield + (fx.bugCatch || 0), confusion = Math.min(.6, s.debt * .008) * shield, debtStage = DEBT_STAGES.filter(x => s.debt >= x).length;
  const distFor = (xt = 0, xl = 0, immune = false) => {
    const t = Math.min(.7, tilt + xt), l = luck + xl;
    const slop = Math.max(.05, Math.min(.95, TIER.slop.base * (1 - t) + (immune ? 0 : QUANT[quant].slop) + debtSlop));
    const raw = { common: TIER.common.base, rare: TIER.rare.base * (1 + l), ssr: TIER.ssr.base * (1 + l) * (1 + jackpot), mythic: TIER.mythic.base * (1 + l) * (1 + jackpot) * (1 + (fx.mythic || 0)) };
    const sum = Object.values(raw).reduce((a, b) => a + b, 0), dist = { slop };
    for (const k of ['common', 'rare', 'ssr', 'mythic']) dist[k] = raw[k] / sum * (1 - slop);
    return dist;
  };
  const discount = Math.min(.6, fx.discount || 0), perSample = 10 * QUANT[quant].cost * (1 - discount) * costMult * Math.max(.2, 1 + (fx.evCost || 0));
  const slots = 1 + (fx.agents || 0);
  const named = s.squad.filter(id => s.agents[id]).slice(0, slots).map(id => AGENT[id]);
  const crew = [...named]; while (crew.length < slots) crew.push(APPRENTICE);
  const ctxSource = crew.reduce((b, a) => (a.ctx || 3) > (b.ctx || 3) ? a : b, crew[0]);
  const ctxBase = ctxSource.ctx || 3, ctxSlots = ctxBase + (fx.slots || 0);
  const baseCatch = Math.max(.05, Math.min(.9, .5 + (fx.catch || 0)) - debtCatch), guard = Math.min(.8, fx.guard || 0), sk = 1 + (fx.agentSkill || 0);
  const members = crew.map((a, i) => { const k = a.skill; return { id: a.id === 'apprentice' ? 'apprentice' + i : a.id, agent: a, dist: distFor((k.tilt || 0) * sk, (k.luck || 0) * sk, !!k.quantImmune), cost: perSample * (k.costMult && k.costMult < 1 ? Math.max(.1, 1 - (1 - k.costMult) * sk) : (k.costMult || 1)), catch: Math.min(.97, baseCatch + (k.catch || 0) * sk), guard: Math.min(.9, (k.guard || 0) * sk), pity: k.pity ? 1 + (k.pity - 1) * sk : 1, branch: k.branch, branchMult: k.branchMult ? 1 + (k.branchMult - 1) * sk : 1 }; });
  const avg = { slop: 0, common: 0, rare: 0, ssr: 0, mythic: 0 };
  members.forEach(m => TIERS.forEach(t => avg[t] += m.dist[t] / members.length));
  const frontier = { common: [], rare: [], ssr: [], mythic: [] };
  for (const x of NODES) if (eligible(s, x)) frontier[x.tier].push(x);
  const hints = NODES.filter(x => !s.owned[x.id] && x.ctx.length && x.ch <= s.chapterReached + 1 && x.req.every(r => s.owned[r])).map(x => ({ node: x, have: x.ctx.filter(c => s.context.includes(c)).length, need: x.ctx.length, missing: x.ctx.filter(c => !s.context.includes(c)) })).filter(h => h.have > 0 && h.have < h.need).sort((a, b) => b.have / b.need - a.have / a.need);
  const passCost = members.reduce((a, m) => a + m.cost, 0);
  const attuning = NODES.filter(x => x.ctx.length && eligible(s, x)).map(x => ({ node: x, charge: (s.attune || {})[x.id] || 0 })).sort((a, b) => b.charge - a.charge);
  const incomeRaw = (.5 + (fx.income || 0)) * (1 + (fx.incomePct || 0));
  return {
    fx, attuning, unlocked, quant, tilt, luck, jackpot, debtSlop, costMult, dist: avg, members, frontier, hints, slots, ctxSlots, ctxBase, ctxSource, perSample, passCost, sets, metas, milestones, codexN, codexPct, bugSets,
    catchRate: baseCatch, guard, income: incomeRaw * (1 - Math.min(.8, fx.bugIncome || 0)), incomeRaw,
    stokeValue: (3 + NODES.filter(x => x.branch === 'Fire' && s.owned[x.id]).length) * (1 + (fx.stokeMult || 0)),
    autoStoke: fx.autoStoke || 0, recycle: !!fx.recycle, repairMult: 1 + (fx.repairMult || 0), noSpread: !!fx.noSpread, agentDrop: .05 * (1 + (fx.agentDrop || 0)), levelBonus: fx.levelBonus || 0,
    debtCatch, confusion, debtStage, insightMult: (1 + (fx.insightPct || 0)) * (1 - confusion) * (1 - Math.min(.8, fx.bugInsight || 0)), refineMult: 1 + (fx.refine || 0), rerank: fx.rerank || 0,
    pityMax: Math.max(10, 50 + (fx.pity || 0)), autoInterval: 3 / (1 + (fx.autoSpeed || 0)) / (1 + (fx.autoPct || 0)), stopUnlocked: !!fx.stop, autoUnlocked: !!fx.auto, reviewing: !!s.review,
    hud: { squad: s.prompts > 0, codex: !!s.owned.charcoal, log: !!s.owned.ochre, context: !!s.owned.fiber, harness: !!s.owned.flint, numbers: !!s.owned.tally, sampler: !!s.seen.slop, debt: s.leaked > 0, maint: s.leaked > 0, stop: !!fx.stop, auto: !!fx.auto, quant: unlocked.INT8 },
  };
}

function drawTier(dist, r) { let x = r(); for (const t of TIERS) { x -= dist[t]; if (x < 0) return t; } return 'common'; }
function discover(s, d, node, tier, m) {
  s.owned[node.id] = 1;
  const insight = TIER[tier].insight * d.insightMult * (m.branch && m.branch === node.branch ? m.branchMult : 1);
  s.insight += insight;
  const slotted = s.context.length < d.ctxSlots; if (slotted) s.context.push(node.id);
  if (node.fx.agents) fillSquad(s, derive(s).slots);
  return { kind: 'discovery', tier, id: node.id, insight, slotted };
}
function copyOf(s, d, tier, r) {
  const owned = Object.keys(s.owned), ids = (s.context.length ? s.context : owned).filter(id => s.owned[id]);
  const insight = TIER[tier].insight * .6 * d.insightMult * d.refineMult; s.insight += insight;
  if (!ids.length) return { kind: 'refine', tier, id: null, insight };
  const gradeMode = s.dupeModel !== 'levels', canUp = id => gradeMode && TV[gradeOf(s, id)] < TV[tier];
  let cands = ids.filter(canUp); if (!cands.length && gradeMode && TV[tier] >= 2) cands = owned.filter(canUp); if (!cands.length) cands = ids;
  const low = Math.min(...cands.map(id => TV[gradeOf(s, id)])); cands = cands.filter(id => TV[gradeOf(s, id)] === low);
  const id = cands[Math.floor(r() * cands.length)], fromLv = s.owned[id], fromGrade = gradeOf(s, id);
  s.owned[id] = Math.min(LV_CAP, fromLv + (s.dupeModel === 'grade' ? 0 : LV_GAIN[tier] + d.levelBonus));
  if (gradeMode && TV[tier] > TV[fromGrade]) s.grade = { ...(s.grade || {}), [id]: tier };
  const toGrade = gradeOf(s, id);
  return { kind: 'refine', tier, id, insight, fromLv, toLv: s.owned[id], fromGrade, toGrade, upgraded: toGrade !== fromGrade };
}
function newQuirk(s, r, at, fam, w, e) {
  const pool = QUIRKS.filter(q => !fam || q[1] === fam), [name, f] = pool[Math.floor(r() * pool.length)];
  return { id: 'q' + (++s.quirkSerial), name, fam: f, w, e, at, born: s.clock || 0 };
}
function sampleOne(s, d, m, r, rerankFn, gentle) {
  s.pity += m.pity; s.samples++;
  const rdy = s.attune && NODES.find(x => x.ctx.length && s.attune[x.id] >= 1 && eligible(s, x));
  if (rdy) { delete s.attune[rdy.id]; const nt = !s.seen[rdy.tier]; s.seen[rdy.tier] = true; if (TV[rdy.tier] >= 3) s.pity = 0; return { ...discover(s, d, rdy, rdy.tier, m), newTier: nt, attuned: true }; }
  const forced = s.pity >= d.pityMax;
  let tier = forced ? 'ssr' : drawTier(m.dist, r);
  if (tier === 'slop' && rerankFn()) tier = drawTier(m.dist, r);
  if ((s.eureka || 0) > 0) { s.eureka--; if (TV[tier] < 2) tier = 'rare'; }
  const newTier = !s.seen[tier]; s.seen[tier] = true;
  if (tier === 'ssr' || tier === 'mythic') s.pity = 0;
  if (tier === 'slop') {
    if (gentle || r() < m.catch) { s.caught++; if (d.recycle) s.compute += m.cost; return { kind: 'caught', tier, newTier, refunded: d.recycle }; }
    const used = new Set(s.quirks.map(q => q.at.join())), spot = SPOTS.find(p => !used.has(p.join())) || SPOTS[Math.floor(r() * SPOTS.length)];
    const w = 2 + Math.floor(r() * 4), e = Math.round(w * (1 - d.guard) * (1 - m.guard) * 10) / 10;
    if (s.quirks.length >= 16) { const q = s.quirks[Math.floor(r() * s.quirks.length)]; q.w += 1; q.e = Math.round((q.e + e) * 10) / 10; s.debt += e; s.leaked++; return { kind: 'leak', tier, quirk: q, newTier, merged: true }; }
    const q = newQuirk(s, r, spot, null, w, e); s.quirks.push(q); s.debt += e; s.leaked++;
    return { kind: 'leak', tier, quirk: q, newTier };
  }
  s.agentPity++;
  let pool = AGENTS.filter(a => !s.agents[a.id] && a.tier === tier);
  if (!pool.length && tier === 'mythic') pool = AGENTS.filter(a => !s.agents[a.id] && a.tier === 'ssr');
  const commonsLeft = AGENTS.filter(a => !s.agents[a.id] && a.tier === 'common'), forceAgent = s.agentPity >= 22 && tier === 'common' && commonsLeft.length > 0 && s.prompts >= 5;
  if (forceAgent || (pool.length && r() < d.agentDrop)) {
    const list = forceAgent ? commonsLeft : pool, a = list[Math.floor(r() * list.length)];
    s.agents[a.id] = 1; s.agentPity = 0; if (s.squad.length < d.slots) s.squad.push(a.id);
    return { kind: 'agent', tier: a.tier, agentId: a.id, newTier, deployed: s.squad.includes(a.id), forced };
  }
  const pool2 = frontierOf(s, tier);
  if (pool2.length) return { ...discover(s, d, pool2[Math.floor(r() * pool2.length)], tier, m), newTier, forced };
  return { ...copyOf(s, d, tier, r), newTier, forced };
}
export function prompt(state, seedPrompt) {
  if (state.review) return { state, results: [], error: 'review' };
  const s = structuredClone(state), r = rng(s); s.grade = s.grade || {}; s.attune = s.attune || {};
  let d = derive(s);
  if (s.compute < d.passCost) return { state, results: [], error: 'compute' };
  if (seedPrompt != null && !s.seedPrompt) s.seedPrompt = seedPrompt;
  const target = !d.stopUnlocked || s.target === 'any' ? 'any' : (s.seen[s.target] ? s.target : bestSeen(s));
  const budget = target === 'any' ? d.passCost : d.passCost * s.budget;
  let spent = 0, passes = 0, hit = false; const results = [];
  while (passes < 300) {
    d = derive(s); const cost = d.passCost;
    if (s.compute < cost) break; if (passes > 0 && spent + cost > budget + 1e-9) break;
    s.compute -= cost; spent += cost; passes++;
    let rerank = d.rerank;
    d.members.forEach((m, mi) => {
      let res;
      if (s.prompts === 0 && passes === 1 && mi === 0) { s.samples++; s.pity++; s.seen.common = true; res = { ...discover(s, d, NODE.stone, 'common', m), newTier: true, scripted: true }; }
      else res = sampleOne(s, d, m, r, () => rerank > 0 ? (rerank--, true) : false, s.prompts < 3);
      res.member = m.id; res.agentId = res.agentId || m.agent.id; res.memberName = m.agent.short; res.pass = passes;
      if (res.kind !== 'agent') res.agentId = m.agent.id;
      results.push(res);
      for (const t of ['common', 'rare', 'ssr', 'mythic']) for (const x of frontierOf(s, t)) if (x.ctx.length) s.attune[x.id] = Math.min(1, (s.attune[x.id] || 0) + 1 / ATTUNE[x.tier]);
      if (target !== 'any' && (res.kind === 'discovery' || res.kind === 'refine' || res.kind === 'agent') && TV[res.tier] >= TV[target]) hit = true;
    });
    if (target === 'any' || hit) break;
  }
  const dz = derive(s), cxp = Math.min(.3, Object.keys(s.owned).length * .005) * (1 - Math.min(.8, dz.fx.regressGuard || 0));
  if (s.prompts >= 12 && s.quirks.length < 16 && r() < cxp) { const used = new Set(s.quirks.map(q => q.at.join())), spot = SPOTS.find(p => !used.has(p.join())) || SPOTS[Math.floor(r() * SPOTS.length)], w = 2 + Math.floor(r() * 3), e = Math.round(w * (1 - dz.guard) * 10) / 10, q = newQuirk(s, r, spot, null, w, e); q.name = REGRESSIONS[Math.floor(r() * REGRESSIONS.length)]; q.regression = true; s.quirks.push(q); s.debt = Math.round((s.debt + e) * 10) / 10; s.leaked = (s.leaked || 0) + 1; const m0 = dz.members[0]; results.push({ kind: 'leak', tier: 'slop', quirk: q, regression: true, member: m0.id, agentId: m0.agent.id, memberName: 'complexity', pass: passes }); }
  s.prompts++; s.chapterReached = Math.max(s.chapterReached, chapterOf(s.insight));
  return { state: s, results, passes, spent, hit, target };
}
export function tick(state, seconds) {
  const s = { ...state }, prevClock = s.clock || 0; s.clock = prevClock + seconds;
  if (s.review) {
    if (s.clock >= s.review.t0 + s.review.dur) { const n = s.quirks.length, at = s.quirks.map(q => q.at); return { state: { ...s, quirks: [], debt: 0, review: null, repairPool: 0 }, reviewDone: { n, at } }; }
    return { state: s };
  }
  const d = derive(s), inc = d.income * seconds, r = rng(s), m = d.hud.maint && s.quirks.length ? s.maint : 0;
  s.compute = Math.min(1e12, s.compute + inc * (1 - m) + d.stokeValue * d.autoStoke * seconds);
  let repaired = null; const spawned = [];
  if (m > 0) {
    s.repairPool = (s.repairPool || 0) + inc * m * d.repairMult;
    const q = s.quirks[0], c = fixCost(q, s.clock);
    if (s.repairPool >= c) { s.repairPool -= c; s.quirks = s.quirks.slice(1); s.debt = Math.max(0, Math.round((s.debt - q.e) * 10) / 10); repaired = q; }
  } else if (!s.quirks.length) s.repairPool = 0;
  if (!d.noSpread && d.debtStage >= 1 && Math.floor(s.clock / 20) > Math.floor(prevClock / 20)) {
    const chance = d.debtStage >= 3 ? .35 : .2, quirks = s.quirks.slice();
    for (const p of s.quirks.filter(q => s.clock - (q.born || 0) >= 20)) {
      if (quirks.length >= 16 || r() >= chance) continue;
      const w = 2 + Math.floor(r() * 3), e = Math.round(w * (1 - d.guard) * 10) / 10;
      const at = [Math.round(Math.max(320, Math.min(1120, p.at[0] + (r() - .5) * 120))), Math.round(Math.max(110, Math.min(610, p.at[1] + (r() - .5) * 90)))];
      const q = { ...newQuirk(s, r, at, p.fam, w, e), parent: p.name }; quirks.push(q); s.debt = Math.round((s.debt + e) * 10) / 10; spawned.push(q);
    }
    s.quirks = quirks;
  }
  let event = null;
  if (s.pendingChoice && s.clock > s.pendingChoice.until) s.pendingChoice = null;
  if ((s.prompts || 0) >= 10 && !s.pendingChoice && s.clock >= (s.nextEventAt || 0)) {
    const pool = EVENTS.filter(e => !(e.instant === 'fix2' && !s.quirks.length)), tot = pool.reduce((a, e) => a + e.w, 0);
    let x = r() * tot, ev = pool[0]; for (const e of pool) { x -= e.w; if (x < 0) { ev = e; break; } }
    s.nextEventAt = s.clock + 45 + r() * 45; event = fireEvent(s, ev, d, r);
  }
  return { state: s, repaired, spawned, event };
}
export function stoke(state) { if (state.review) return state; const d = derive(state); return { ...state, compute: state.compute + d.stokeValue, stokes: (state.stokes || 0) + 1 }; }
export function refactor(state, id) {
  const q = state.quirks.find(x => x.id === id), c = q && fixCost(q, state.clock || 0);
  if (!q || state.review || state.compute < c) return { state, error: 'cost' };
  return { state: { ...state, compute: state.compute - c, debt: Math.max(0, Math.round((state.debt - q.e) * 10) / 10), quirks: state.quirks.filter(x => x.id !== id) } };
}
export function startReview(state) {
  if (!state.quirks.length || state.review) return { state, error: 'none' };
  const cost = reviewCost(state); if (state.compute < cost) return { state, error: 'cost' };
  return { state: { ...state, compute: state.compute - cost, auto: false, review: { t0: state.clock || 0, dur: reviewDuration(state), n: state.quirks.length, cost } } };
}
export function toggleContext(state, id, swapOut) {
  const s = structuredClone(state), d = derive(s);
  if (s.context.includes(id)) { s.context = s.context.filter(x => x !== id); return { state: settle(s) }; }
  if (!s.owned[id]) return { state, error: 'unowned' };
  if (swapOut) { const i = s.context.indexOf(swapOut); if (i >= 0) { s.context[i] = id; return { state: settle(s) }; } }
  if (s.context.length >= d.ctxSlots) return { state, error: 'full' };
  s.context.push(id); return { state: settle(s) };
}
export function assignSquad(state, id, slot) {
  const s = structuredClone(state), d = derive(s);
  if (!s.agents[id] || slot < 0 || slot >= d.slots) return { state, error: 'invalid' };
  s.squad = s.squad.filter(x => s.agents[x]).slice(0, d.slots);
  const cur = s.squad.indexOf(id); let out = null;
  if (cur === slot) return { state };
  if (cur >= 0) { if (slot >= s.squad.length) { s.squad.splice(cur, 1); s.squad.push(id); } else { const o = s.squad[slot]; s.squad[slot] = id; s.squad[cur] = o; } }
  else if (slot < s.squad.length) { out = s.squad[slot]; s.squad[slot] = id; } else s.squad.push(id);
  const before = d.ctxSlots, after = derive(s).ctxSlots, dropped = s.context.length > after ? s.context.slice(after) : [];
  if (dropped.length) s.context = s.context.slice(0, after);
  return { state: s, out, ctxFrom: before, ctxTo: after, dropped };
}
export function benchAgent(state, id) {
  const named = state.squad.filter(x => state.agents[x]);
  if (!named.includes(id) || named.length <= 1) return { state, error: 'last' };
  const s = structuredClone(state); s.squad = named.filter(x => x !== id); return { state: settle(s) };
}
export function upgrade(state, pillar) {
  const s = structuredClone(state), lv = s.harness[pillar], step = PILLARS[pillar].steps[lv];
  if (!step || s.compute < step.cost) return { state, error: 'cost' };
  s.compute -= step.cost; s.harness[pillar]++;
  if (step.fx.unlock) s.quant = step.fx.unlock;
  if (step.fx.stop && (s.target === 'any' || !s.seen[s.target])) s.target = bestSeen(s);
  return { state: settle(s), step };
}
export function setQuant(state, q) { const d = derive(state); return d.unlocked[q] ? { ...state, quant: q } : state; }
export function setAuto(state, on) { return derive(state).autoUnlocked && !state.review ? { ...state, auto: on } : state; }
export function setTarget(state, t) { return (t === 'any' || state.seen[t]) ? { ...state, target: t } : state; }
export function setBudget(state, b) { return BUDGETS.includes(b) ? { ...state, budget: b } : state; }
export function setMaint(state, m) { return { ...state, maint: Math.max(0, Math.min(.8, m)) }; }
export function setRules(state, setRule, dupeModel) { return settle({ ...structuredClone(state), setRule, dupeModel }); }

// ---------- v12: attunement, regressions, random events, harness skill tree ----------
export const ATTUNE = { common: 12, rare: 30, ssr: 80, mythic: 200 };
const REGRESSIONS = ['Fire now needs two rocks', 'Spears point backwards since the update', 'Counting skips the number four', 'Pots leak only on Tuesdays', 'The wheel is square again', 'Ochre turned everyone blue', 'Flint stopped sparking after a refactor', 'Hunts start before breakfast', 'The tally reset itself', 'Wolves forgot their names'];
export const EVENTS = [
  { id: 'tokenRain', good: true, w: 3, name: 'Token rain', icon: 'coins', text: 'A cached response hit. Free tokens.', instant: 'tokens' },
  { id: 'lucky', good: true, w: 2, name: 'Lucky streak', icon: 'sparkles', text: 'Rare+ weight ×2 for 40s.', dur: 40, fx: { luck: 1 } },
  { id: 'hype', good: true, w: 2, name: 'Benchmark hype', icon: 'trending-up', text: 'Insight ×2 for 40s.', dur: 40, fx: { insightPct: 1 } },
  { id: 'gpuSale', good: true, w: 2, name: 'GPU fire sale', icon: 'gpu', text: 'Pulls cost half for 30s.', dur: 30, fx: { evCost: -.5 } },
  { id: 'eureka', good: true, w: 2, name: 'Eureka', icon: 'lightbulb', text: 'Your next 3 samples are Rare or better.', instant: 'eureka' },
  { id: 'cosmic', good: true, w: 1, name: 'Cosmic ray', icon: 'zap', text: 'A bit flipped in your favour. SSR and Mythic ×5 for 20s.', dur: 20, fx: { jackpot: 4 } },
  { id: 'answer', good: true, w: 2, name: 'Accepted answer', icon: 'check', text: 'Someone already solved it. Your 2 oldest bugs are fixed.', instant: 'fix2' },
  { id: 'rateLimit', good: false, w: 3, name: 'Rate limited', icon: 'hourglass', text: 'Pulls cost ×2 for 25s.', dur: 25, fx: { evCost: 1 } },
  { id: 'drift', good: false, w: 2, name: 'Model drift', icon: 'wind', text: 'Slop ×1.25 for 30s.', dur: 30, fx: { tilt: -.25 } },
  { id: 'outage', good: false, w: 2, name: 'Power flicker', icon: 'zap-off', text: 'Token income −80% for 30s.', dur: 30, fx: { incomePct: -.8 } },
  { id: 'depHell', good: false, w: 2, name: 'Dependency hell', icon: 'package', text: 'An update broke three things.', instant: 'bugs3' },
  { id: 'friday', good: false, w: 1, name: 'Friday deploy', icon: 'bug', text: 'Verifier −20% for 30s.', dur: 30, fx: { catch: -.2 } },
  { id: 'deal', choice: true, w: 2, name: 'The Deal returns', icon: 'diamond-gem', text: 'The voice is back. “Bet half your tokens? Your odds are your verifier.”', yes: 'BET HALF', no: 'WALK AWAY' },
  { id: 'shipIt', choice: true, w: 2, name: 'Ship it tonight?', icon: 'flag', text: 'Skip review and ship now: a burst of tokens, but 4 new bugs.', yes: 'SHIP IT', no: 'NOT TONIGHT' },
];
export const EVENT = Object.fromEntries(EVENTS.map(e => [e.id, e]));
const spawnBugs = (s, d, r, n) => { const made = []; for (let i = 0; i < n && s.quirks.length < 16; i++) { const used = new Set(s.quirks.map(q => q.at.join())), spot = SPOTS.find(p => !used.has(p.join())) || SPOTS[Math.floor(r() * SPOTS.length)], w = 2 + Math.floor(r() * 3), e = Math.round(w * (1 - d.guard) * 10) / 10, q = newQuirk(s, r, spot, null, w, e); s.quirks = [...s.quirks, q]; made.push(q); s.debt = Math.round((s.debt + e) * 10) / 10; s.leaked = (s.leaked || 0) + 1; } return made; };
function fireEvent(s, ev, d, r) {
  const out = { id: ev.id }; s.events = (s.events || []).filter(e => e.until > s.clock);
  if (ev.choice) { s.pendingChoice = { id: ev.id, until: s.clock + 30 }; return out; }
  if (ev.dur) s.events = [...s.events, { id: ev.id, until: s.clock + ev.dur }];
  if (ev.instant === 'tokens') { const amt = Math.round(40 + d.income * 45 + d.passCost * 3); s.compute += amt; out.amount = amt; }
  if (ev.instant === 'eureka') s.eureka = 3;
  if (ev.instant === 'fix2') { const fx = s.quirks.slice(0, 2); s.quirks = s.quirks.slice(2); s.debt = Math.max(0, Math.round((s.debt - fx.reduce((a, q) => a + q.e, 0)) * 10) / 10); out.fixed = fx.map(q => q.at); }
  if (ev.instant === 'bugs3') out.bugs = spawnBugs(s, d, r, 3);
  return out;
}
export function resolveChoice(state, yes) {
  const p = state.pendingChoice; if (!p) return { state };
  const s = structuredClone(state), d = derive(s), r = rng(s), out = { id: p.id, yes }; s.pendingChoice = null;
  if (yes && p.id === 'deal') { const bet = Math.floor(s.compute / 2), win = r() < d.catchRate; s.compute += win ? bet : -bet; Object.assign(out, { bet, win, odds: d.catchRate }); }
  if (yes && p.id === 'shipIt') { const gain = Math.round(60 * d.income + 20); s.compute += gain; out.gain = gain; out.bugs = spawnBugs(s, d, r, 4); }
  return { state: s, result: out };
}
export const shipGain = d => Math.round(60 * d.income + 20);
export const BRANCHES = {
  context: { name: 'Context', thesis: 'Tilt the odds', color: '#7aa8ff', icon: 'database', ang: -90 },
  inference: { name: 'Inference', thesis: 'Cheaper pulls', color: '#ffb454', icon: 'speed-fast', ang: 0 },
  swarm: { name: 'Swarm', thesis: 'More pulls at once', color: '#c792ea', icon: 'users', ang: 90 },
  verifier: { name: 'Verifier', thesis: 'Check the pulls', color: '#5fd4c4', icon: 'check-double', ang: 180 },
};
const TN = (id, br, type, name, max, base, fx, pos, links, text, gate, ic) => ({ id, br, type, name, max, base, fx, pos, links, text, gate: gate || {}, ic: ic || (type === 'minor' ? 'plus' : BRANCHES[br] ? BRANCHES[br].icon : 'tools') });
const BR = (id, name, ang, links, fx, text) => ({ id, br: 'bridge', type: 'minor', name, max: 3, base: 200, fx, abs: [ang, 175], links, text, gate: {}, ic: 'link' });
export const TREE = [
  TN('core', null, 'core', 'Harness core', 1, 0, {}, [0, 0], [], 'Where every habit starts. Learn nodes next to anything you own.', {}, 'tools'),
  TN('c1', 'context', 'minor', 'Prompt hygiene', 5, 25, { tilt: .012 }, [70, 0], ['core'], 'Slop −1.2% per rank.'),
  TN('c2', 'context', 'notable', 'System prompt', 1, 90, { tilt: .05 }, [135, 0], ['c1'], 'Condition the prior. Slop −5%.', {}, 'script'),
  TN('c3a', 'context', 'notable', 'Few-shot examples', 1, 260, { slots: 1 }, [198, -64], ['c2'], '+1 context slot.', {}, 'notebook'),
  TN('c3b', 'context', 'minor', 'Retrieval', 5, 60, { luck: .06 }, [198, 64], ['c2'], 'Rare+ weight +6% per rank.'),
  TN('c4a', 'context', 'notable', 'Long context', 1, 900, { slots: 1 }, [262, -64], ['c3a'], '+1 context slot.', { ch: 2 }, 'library'),
  TN('c4b', 'context', 'notable', 'RAG index', 3, 500, { refine: .33 }, [262, 64], ['c3b'], 'Copies give +33% insight per rank.', {}, 'database'),
  TN('cM', 'context', 'notable', 'Long-tail sampling', 3, 1600, { mythic: 1 }, [300, 140], ['c4b'], 'Mythic weight +100% per rank.', { ch: 2 }, 'infinity'),
  TN('c5', 'context', 'minor', 'Grounding', 5, 140, { tilt: .012 }, [322, 0], ['c4a', 'c4b'], 'Slop −1.2% per rank.'),
  TN('cK', 'context', 'keystone', 'Fine-tuned prior', 1, 6000, { luck: .5, jackpot: .3 }, [390, 0], ['c5'], 'Rare+ weight +50% · SSR and Mythic +30%.', { ch: 3, pts: 12 }, 'star'),
  TN('i1', 'inference', 'minor', 'Batching', 5, 30, { discount: .03 }, [70, 0], ['core'], 'Pull cost −3% per rank.'),
  TN('i2', 'inference', 'notable', 'INT8 quantization', 1, 120, { int8: true }, [135, 0], ['i1'], 'Unlocks INT8: half cost, +6% slop.', {}, 'speed-fast'),
  TN('i3', 'inference', 'notable', 'Prompt caching', 2, 300, { discount: .1 }, [198, -64], ['i2'], 'Pull cost −10% per rank.', {}, 'archive'),
  TN('i4', 'inference', 'minor', 'Distillation', 5, 70, { income: .25 }, [198, 64], ['i2'], '+0.25 tokens/s per rank.'),
  TN('i5', 'inference', 'notable', 'INT4 quantization', 1, 1100, { int4: true }, [262, -64], ['i3'], 'Unlocks INT4: quarter cost, +15% slop.', { ch: 2 }, 'speed-fast'),
  TN('i6', 'inference', 'notable', 'Speculative decoding', 2, 700, { autoSpeed: .5 }, [262, 64], ['i4'], 'Auto-prompt 50% faster per rank.', {}, 'zap'),
  TN('i7', 'inference', 'minor', 'KV-cache paging', 5, 160, { discount: .02 }, [322, 0], ['i5', 'i6'], 'Pull cost −2% per rank.'),
  TN('iK', 'inference', 'keystone', 'Self-hosted cluster', 1, 6500, { incomePct: .5, autoStoke: 1 }, [395, 0], ['i7'], 'Token income +50% · the fire stokes itself.', { ch: 3, pts: 12 }, 'cpu'),
  TN('s1', 'swarm', 'minor', 'Orchestration', 5, 30, { autoPct: .08 }, [70, 0], ['core'], 'Auto-prompt 8% faster per rank.'),
  TN('s2', 'swarm', 'notable', 'Second slot', 1, 150, { agents: 1 }, [135, 0], ['s1'], '+1 squad slot.', {}, 'users'),
  TN('s3', 'swarm', 'notable', 'Retry loop', 1, 320, { stop: true }, [198, -64], ['s2'], 'Stop rule: keep sampling until a target tier lands, within a budget.', {}, 'refresh'),
  TN('s4', 'swarm', 'minor', 'Model scouting', 5, 80, { agentDrop: .008 }, [198, 64], ['s2'], 'Model drops +0.8% per rank.'),
  TN('s5', 'swarm', 'keystone', 'Orchestrator', 1, 900, { auto: true, income: 2 }, [262, -64], ['s3'], 'Unlocks auto-prompt · models tend the fire: +2 tokens/s.', { pts: 6 }, 'robot'),
  TN('s6', 'swarm', 'notable', 'Worker pool', 2, 1400, { agents: 1 }, [262, 64], ['s4'], '+1 squad slot per rank.', { ch: 2 }, 'users'),
  TN('s7', 'swarm', 'notable', 'Best-of-N rerank', 2, 1800, { rerank: 1 }, [322, 0], ['s5', 's6'], 'Re-sample one slop per pass, per rank.', {}, 'shuffle'),
  TN('sK', 'swarm', 'keystone', 'Swarm of ten', 1, 9000, { agents: 3 }, [390, 0], ['s7'], '+3 squad slots.', { ch: 3, pts: 14 }, 'users'),
  TN('v1', 'verifier', 'minor', 'Assertions', 5, 25, { catch: .02 }, [70, 0], ['core'], 'Verifier +2% per rank.'),
  TN('v2', 'verifier', 'notable', 'Unit tests', 1, 100, { catch: .08 }, [135, 0], ['v1'], 'Verifier +8%.', {}, 'check'),
  TN('v3', 'verifier', 'notable', 'Type checker', 1, 280, { catch: .06 }, [198, -64], ['v2'], 'Verifier +6%.', {}, 'check-double'),
  TN('v4', 'verifier', 'minor', 'Linting', 5, 60, { guard: .04 }, [198, 64], ['v2'], 'Leaked bugs carry −4% debt per rank.'),
  TN('v5', 'verifier', 'notable', 'LLM-as-judge', 1, 800, { catch: .06, pity: -10 }, [262, -64], ['v3'], 'Verifier +6% · feedback loop 50 → 40.', {}, 'eye'),
  TN('v6', 'verifier', 'minor', 'Refactor habits', 5, 150, { repairMult: .12 }, [262, 64], ['v4'], 'Maintenance repairs +12% faster per rank.'),
  TN('v7', 'verifier', 'notable', 'Review culture', 1, 1200, { debtShield: .12, regressGuard: .3 }, [322, 0], ['v5', 'v6'], 'Debt effects −12% · regressions −30%.', {}, 'git-merge'),
  TN('vK', 'verifier', 'keystone', 'Formal proof', 1, 7000, { catch: .08, debtShield: .2 }, [395, 0], ['v7'], 'Verifier +8% · debt effects −20%. The verifier still caps at 90%.', { ch: 3, pts: 12 }, 'trophy'),
  BR('bCI', 'Prompt compression', -45, ['c2', 'i2'], { discount: .02, tilt: .006 }, 'Pull cost −2% · slop −0.6% per rank.'),
  BR('bIS', 'Parallel decoding', 45, ['i2', 's2'], { autoPct: .05, discount: .01 }, 'Auto 5% faster · cost −1% per rank.'),
  BR('bSV', 'Peer review', 135, ['s2', 'v2'], { catch: .015 }, 'Verifier +1.5% per rank.'),
  BR('bVC', 'Spec-first', -135, ['v2', 'c2'], { tilt: .006, catch: .01 }, 'Slop −0.6% · verifier +1% per rank.'),
];
for (const n of TREE) {
  if (n.id === 'core') { n.x = 0; n.y = 0; continue; }
  if (n.abs) { const a = n.abs[0] * Math.PI / 180; n.x = Math.round(Math.cos(a) * n.abs[1]); n.y = Math.round(Math.sin(a) * n.abs[1]); continue; }
  const a = BRANCHES[n.br].ang * Math.PI / 180, [dd, lat] = n.pos; n.x = Math.round(Math.cos(a) * dd - Math.sin(a) * lat); n.y = Math.round(Math.sin(a) * dd + Math.cos(a) * lat);
}
export const TNODE = Object.fromEntries(TREE.map(n => [n.id, n]));
const ADJ = {}; for (const n of TREE) for (const l of n.links) { (ADJ[n.id] = ADJ[n.id] || new Set()).add(l); (ADJ[l] = ADJ[l] || new Set()).add(n.id); }
export const TREE_EDGES = TREE.flatMap(n => n.links.map(l => [l, n.id]));
function scaleFx(fx, k) { const o = {}; for (const [key, v] of Object.entries(fx)) o[key] = typeof v === 'number' ? v * k : v; return o; }
export const treePoints = s => Object.entries(s.tree || {}).reduce((a, [id, r]) => a + (id === 'core' ? 0 : r), 0);
export const branchPoints = (s, br) => Object.entries(s.tree || {}).reduce((a, [id, r]) => a + (TNODE[id] && TNODE[id].br === br ? r : 0), 0);
export const nodeCost = (s, id) => { const n = TNODE[id], rk = (s.tree || {})[id] || 0; return Math.round(n.base * Math.pow(1.5, rk) * (1 + .025 * treePoints(s))); };
export function nodeStatus(s, id) {
  const n = TNODE[id], t = s.tree || {}, rk = t[id] || 0;
  if (rk >= n.max) return { st: 'max', rk };
  const linked = id === 'core' || rk > 0 || [...(ADJ[id] || [])].some(x => t[x] > 0);
  const chOk = !n.gate.ch || s.chapterReached >= n.gate.ch, ptsOk = !n.gate.pts || branchPoints(s, n.br) >= n.gate.pts;
  return { st: !linked ? 'locked' : chOk && ptsOk ? 'open' : 'gated', rk, chOk, ptsOk, linked };
}
export function buyNode(state, id) {
  const ns = nodeStatus(state, id); if (ns.st !== 'open') return { state, error: ns.st };
  const cost = nodeCost(state, id); if (state.review || state.compute < cost) return { state, error: 'cost' };
  const s = structuredClone(state), n = TNODE[id];
  s.compute -= cost; s.tree = { ...(s.tree || {}), [id]: ns.rk + 1 };
  if (n.br && s.harness && s.harness[n.br] != null) s.harness[n.br]++;
  if (n.fx.int8 && s.quant === 'FP16') s.quant = 'INT8';
  if (n.fx.stop && (s.target === 'any' || !s.seen[s.target])) s.target = bestSeen(s);
  return { state: settle(s), node: n, rank: ns.rk + 1, cost };
}
export function createState(preset = 'fresh', seed = 20261020) {
  const s = createState0(preset, seed);
  s.tree = { core: 1 }; s.harness = { context: 0, inference: 0, swarm: 0, verifier: 0 }; s.attune = {}; s.events = []; s.nextEventAt = 70; s.pendingChoice = null; s.eureka = 0;
  if (preset === 'sandbox') { for (const id of ['c1', 'c1', 'c2', 'i1', 'i2', 's1', 's2', 's3', 'v1', 'v2']) { s.tree[id] = (s.tree[id] || 0) + 1; s.harness[TNODE[id].br]++; } s.nextEventAt = 20; }
  return s;
}

// ---------- v13: omens toward the next era ----------
export const OMENS = [
  { id: 'lastch', riddle: 'Walk the age to its final chapter.', done: 'The last chapter of stone has begun.', test: s => s.chapterReached >= CHAPTERS.length - 1 },
  { id: 'mural', node: 'mural', riddle: 'Paint what isn’t there yet.', done: 'Cave mural: memory outside the head.' },
  { id: 'village', node: 'village', riddle: 'Many fires become one.', done: 'First village: strangers became neighbours.' },
  { id: 'bronze', node: 'bronze', riddle: 'Two soft metals, one hard age.', done: 'Bronze: metal from stone.' },
];
export function eraProgress(s, d = derive(s)) {
  const ch = s.chapterReached, C = CHAPTERS[ch], N = CHAPTERS[ch + 1];
  const chFrac = N ? Math.max(0, Math.min(1, (s.insight - C.at) / (N.at - C.at))) : 1;
  const omens = OMENS.map(o => {
    let state;
    if (o.test) state = o.test(s) ? 'met' : (ch >= CHAPTERS.length - 2 ? 'stirring' : 'near');
    else { const n = NODE[o.node]; state = s.owned[o.node] ? 'met' : (d.frontier[n.tier].includes(n) || d.hints.some(h => h.node.id === n.id)) ? 'stirring' : n.ch <= ch + 1 ? 'near' : 'far'; }
    return { ...o, met: state === 'met', state };
  });
  return { chFrac, next: N || null, omens, met: omens.filter(o => o.met).length, open: omens.every(o => o.met) };
}
