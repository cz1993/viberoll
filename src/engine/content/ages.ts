// Ages of Era 0 (the island): the stone age (age 0, design v13) and the brass & paper age (age 1, v14).
// Each age has its own chapters, omens, artifacts, sets, regions and models; the HUD material changes with it.
import type { Chapter } from './chapters';
import type { Omen } from './omens';

export interface AgeDef {
  id: number;
  name: string;
  /** HUD material, see the style ladder. */
  material: 'stone' | 'brass' | 'crt' | 'glass';
  chapters: readonly Chapter[];
  /** Rules-14 thresholds (M5 multi-session tuning); `chapters` keeps v13's for parity. */
  chapters14?: readonly Chapter[];
  omens: readonly Omen[];
  /** Codex heading. */
  codexTitle: string;
  /** What the guide says when the age opens. */
  arrival: string;
  /** The age's breakthrough: it enters the pool only once every other omen is met, and lands within BREAKTHROUGH_N prompts. */
  breakthrough: string;
}
export const AGES: readonly AgeDef[] = [
  {
    id: 0,
    name: 'The Stone Age',
    material: 'stone',
    breakthrough: 'bronze',
    codexTitle: 'CODEX · ERA 0',
    arrival: '',
    chapters: [
      { n: '0.1', name: 'The First Spark', at: 0, fog: 0.87 },
      { n: '0.2', name: 'Hearth & Hunt', at: 60, fog: 0.8 },
      { n: '0.3', name: 'Marks & Meaning', at: 250, fog: 0.72 },
      { n: '0.4', name: 'Settlement', at: 800, fog: 0.63 },
      { n: '0.5', name: 'Bronze & Number', at: 2500, fog: 0.54 },
    ],
    chapters14: [
      { n: '0.1', name: 'The First Spark', at: 0, fog: 0.87 },
      { n: '0.2', name: 'Hearth & Hunt', at: 130, fog: 0.8 },
      { n: '0.3', name: 'Marks & Meaning', at: 800, fog: 0.72 },
      { n: '0.4', name: 'Settlement', at: 3300, fog: 0.63 },
      { n: '0.5', name: 'Bronze & Number', at: 13000, fog: 0.54 },
    ],
    omens: [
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
    ],
  },
  {
    id: 1,
    name: 'Brass & Paper',
    material: 'brass',
    breakthrough: 'steam',
    codexTitle: 'CODEX · BRASS & PAPER',
    arrival: 'The fire is a furnace now. People write things down. That changes everything, including me.',
    chapters: [
      { n: '1.1', name: 'Clay & Reed', at: 0, fog: 0.85 },
      { n: '1.2', name: 'Law & Coin', at: 60000, fog: 0.78 },
      { n: '1.3', name: 'Sail & Star', at: 240000, fog: 0.7 },
      { n: '1.4', name: 'Press & Lens', at: 750000, fog: 0.62 },
      { n: '1.5', name: 'Steam & Iron', at: 2250000, fog: 0.54 },
    ],
    omens: [
      {
        id: 'lastch',
        riddle: 'Walk the age to its final chapter.',
        done: 'The last chapter of brass has begun.',
      },
      {
        id: 'press',
        node: 'press',
        riddle: 'Say it once, a thousand times.',
        done: 'Printing press: words that travel without you.',
      },
      {
        id: 'parliament',
        node: 'parliament',
        riddle: 'Let the room decide.',
        done: 'Parliament: the council that outgrew the fire.',
      },
      {
        id: 'steam',
        node: 'steam',
        riddle: 'Boil water. Move the world.',
        done: 'Steam engine: fire that works.',
      },
    ],
  },
  {
    id: 2,
    name: 'The Terminal Age',
    material: 'crt',
    breakthrough: 'web',
    codexTitle: 'CODEX · TERMINAL AGE',
    arrival: 'Phosphor. Everything glows green now and hums. The noise finally has a frequency.',
    chapters: [
      { n: '2.1', name: 'Relay & Valve', at: 0, fog: 0.85 },
      { n: '2.2', name: 'Transistor', at: 5000000, fog: 0.78 },
      { n: '2.3', name: 'Mainframe', at: 20000000, fog: 0.7 },
      { n: '2.4', name: 'Network', at: 60000000, fog: 0.62 },
      { n: '2.5', name: 'Home Computer', at: 180000000, fog: 0.54 },
    ],
    omens: [
      {
        id: 'lastch',
        riddle: 'Walk the age to its final chapter.',
        done: 'The last chapter of the terminal age has begun.',
      },
      {
        id: 'transistor',
        node: 'transistor',
        riddle: 'A switch with no moving parts.',
        done: 'Transistor: the valve, shrunk until it vanished.',
      },
      {
        id: 'compiler',
        node: 'compiler',
        riddle: 'Teach the machine to read your words.',
        done: 'Compiler: words into wires.',
      },
      {
        id: 'web',
        node: 'web',
        riddle: 'Everything, linked to everything.',
        done: 'The Web: every page a door.',
      },
    ],
  },
  {
    id: 3,
    name: 'The Glass Age',
    material: 'glass',
    breakthrough: 'attention',
    codexTitle: 'CODEX · GLASS AGE',
    arrival: 'Frosted glass, soft light, everything in a pocket. This is where you came in. Careful now.',
    chapters: [
      { n: '3.1', name: 'Dial-up', at: 0, fog: 0.85 },
      { n: '3.2', name: 'Search', at: 16000000, fog: 0.78 },
      { n: '3.3', name: 'Pocket', at: 60000000, fog: 0.7 },
      { n: '3.4', name: 'Cloud', at: 190000000, fog: 0.62 },
      { n: '3.5', name: 'Attention', at: 580000000, fog: 0.54 },
    ],
    omens: [
      {
        id: 'lastch',
        riddle: 'Walk the age to its final chapter.',
        done: 'The last chapter of glass has begun.',
      },
      {
        id: 'search',
        node: 'search',
        riddle: 'Ask the world a question. Get ten blue answers.',
        done: 'Search: the index of everything.',
      },
      {
        id: 'smartphone',
        node: 'smartphone',
        riddle: 'The whole age, in a pocket.',
        done: 'Smartphone: glass that answers.',
      },
      {
        id: 'attention',
        node: 'attention',
        riddle: 'Weigh every word against every other.',
        done: 'Attention: the mechanism that learned to read.',
      },
    ],
  },
];
export const AGE_COUNT = AGES.length;
/** The chapter table an age plays under: rules 14 uses the retuned thresholds where an age has them. */
export const chaptersFor = (age: number, rules: number): readonly Chapter[] =>
  (rules >= 14 && AGES[age].chapters14) || AGES[age].chapters;
