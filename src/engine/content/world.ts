// World layout in stage px (1440×900 artboard): constellation clusters, the Wonders ring, bug spots.
import { NODE, type NodeId, type SetId } from './nodes';
import { SETS, SET_ORDER, type MetaId } from './sets';

export const WORLD = { cx: 720, cy: 404, wrx: 132, wry: 72, wrx1: 215, wry1: 118 } as const;
/** Artifacts of earlier ages shrink toward the fire: the old quarter of a growing town. */
export const OLD_AGE_SCALE = 0.42;
export const worldPos = (
  at: readonly [number, number],
  nodeAge: number,
  viewAge: number,
): readonly [number, number] =>
  nodeAge >= viewAge
    ? at
    : [
        Math.round(WORLD.cx + (at[0] - WORLD.cx) * OLD_AGE_SCALE),
        Math.round(WORLD.cy + (at[1] - WORLD.cy) * OLD_AGE_SCALE),
      ];
export const CLUSTERS: Record<
  Exclude<SetId, 'wonders' | 'wonders1' | 'wonders2' | 'wonders3'>,
  readonly [number, number]
> = {
  painters: [400, 160],
  words: [580, 168],
  rhythm: [372, 280],
  tales: [500, 290],
  reckon: [862, 158],
  ore: [1042, 168],
  farm: [810, 288],
  tribe: [960, 285],
  kit: [400, 444],
  pair: [522, 472],
  gather: [604, 560],
  hearth: [880, 532],
  firebearers: [1010, 545],
  // Age 1
  scribes: [360, 150],
  geometers: [560, 140],
  stagecraft: [420, 280],
  forge: [880, 140],
  glassworks: [1080, 150],
  engines: [980, 285],
  harvest: [380, 470],
  navigators: [540, 590],
  lawgivers: [900, 560],
  merchants: [1060, 460],
  // Age 2 (same stage positions; earlier ages shrink toward the fire)
  coders: [360, 150],
  logic: [560, 140],
  terminals: [420, 280],
  silicon: [880, 140],
  power: [1080, 150],
  storage: [980, 285],
  pixels: [380, 470],
  scene: [540, 590],
  canteen: [900, 560],
  // Age 3
  browsers: [360, 150],
  social: [560, 140],
  learning: [420, 280],
  cloud: [880, 140],
  data: [1080, 150],
  security: [980, 285],
  mobile: [380, 470],
  makers: [540, 590],
};
export const REGIONS: Record<MetaId, { x: number; y: number; align: 'left' | 'right' }> = {
  culture: { x: 318, y: 96, align: 'left' },
  civ: { x: 1122, y: 96, align: 'right' },
  survival: { x: 318, y: 376, align: 'left' },
  firem: { x: 1122, y: 470, align: 'right' },
  letters: { x: 318, y: 96, align: 'left' },
  craft: { x: 1122, y: 96, align: 'right' },
  fields: { x: 318, y: 390, align: 'left' },
  civitas: { x: 1122, y: 400, align: 'right' },
  code: { x: 318, y: 96, align: 'left' },
  hardware: { x: 1122, y: 96, align: 'right' },
  screen: { x: 318, y: 390, align: 'left' },
  campus: { x: 1122, y: 400, align: 'right' },
  web: { x: 318, y: 96, align: 'left' },
  infra: { x: 1122, y: 96, align: 'right' },
  devices: { x: 318, y: 390, align: 'left' },
  mind: { x: 1122, y: 400, align: 'right' },
};

const ring = (count: number, radius: number, step: number): [number, number][] =>
  Array.from({ length: count }, (_, i) => [
    Math.round(Math.cos(((-90 + i * step) * Math.PI) / 180) * radius),
    Math.round(Math.sin(((-90 + i * step) * Math.PI) / 180) * radius),
  ]);
/** Constellation shapes by set size: pair, triangle, diamond, pentagon, hexagon. */
export const SHAPE: Record<number, readonly (readonly [number, number])[]> = {
  2: [
    [-18, 0],
    [18, 0],
  ],
  3: [
    [0, -21],
    [21, 12],
    [-21, 12],
  ],
  4: [
    [0, -26],
    [26, 0],
    [0, 26],
    [-26, 0],
  ],
  5: ring(5, 30, 72),
  6: ring(6, 33, 60),
};
/** Stage position of every artifact. */
export const NODE_AT: Readonly<Record<NodeId, readonly [number, number]>> = (() => {
  const at: Record<string, [number, number]> = {};
  for (const k of SET_ORDER) {
    SETS[k].pieces.forEach((id, i) => {
      if (SETS[k].ultimate) {
        const nP = SETS[k].pieces.length,
          rx = k === 'wonders' ? WORLD.wrx : WORLD.wrx1,
          ry = k === 'wonders' ? WORLD.wry : WORLD.wry1;
        const a = ((-90 + (i * 360) / nP) * Math.PI) / 180;
        at[id] = [Math.round(WORLD.cx + Math.cos(a) * rx), Math.round(WORLD.cy + Math.sin(a) * ry)];
      } else {
        const c = CLUSTERS[k as keyof typeof CLUSTERS],
          o = SHAPE[SETS[k].pieces.length][i];
        at[id] = [c[0] + o[0], c[1] + o[1]];
      }
    });
  }
  for (const id of Object.keys(NODE)) if (!at[id]) throw new Error(`no world position for ${id}`);
  return at;
})();
/** Where leaked bugs land, in order of preference. */
export const SPOTS: readonly (readonly [number, number])[] = [
  [560, 342],
  [880, 340],
  [548, 410],
  [892, 410],
  [654, 500],
  [786, 506],
  [480, 395],
  [990, 418],
  [700, 230],
  [740, 590],
  [300, 450],
  [1100, 440],
  [660, 120],
  [760, 112],
  [690, 626],
  [930, 618],
];
/** Bounds for spread bugs. */
export const SPREAD_BOUNDS = { x: [320, 1120], y: [110, 610] } as const;
