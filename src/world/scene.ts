// The living island: a scene model built from the engine state each frame, drawn by ground.ts in one of two looks.
// A site per set grows as pieces land, lights up while the bonus is active, and becomes a monument when mastered.
import { AGES, SETS, SET_ORDER, chaptersFor, type Derived, type SetId, type State } from '../engine';
import type { Pt } from './parts';
import { clusterOf } from './pos';

export type Look = 'pixel' | 'paint';
export type KitId =
  | 'cave'
  | 'camp'
  | 'field'
  | 'village'
  | 'stones'
  | 'workshop'
  | 'scriptorium'
  | 'harbour'
  | 'market'
  | 'glass'
  | 'stage'
  | 'tower';

export interface Site {
  id: SetId;
  x: number;
  y: number;
  /** Pieces found and visible. */
  found: number;
  size: number;
  /** Bonus stage reached (0 none). */
  stage: number;
  mastered: boolean;
  /** The set bonus is live: enough pieces sit in context. */
  active: boolean;
  kit: KitId;
  age: number;
  /** Footprint radius in stage px. */
  r: number;
  /** 0–1 build-up: found / size. */
  built: number;
}
export interface Scene {
  look: Look;
  age: number;
  /** 0 night → 1 full day, by chapter. */
  day: number;
  fog: number;
  heat: number;
  sites: Site[];
  /** Earlier ages, shrunk toward the fire. */
  old: Site[];
  paths: [Pt, Pt][];
  wonders: { found: number; size: number; stage: number; mastered: boolean };
  found: number;
}

/** What each set's site looks like. */
export const KIT: Record<SetId, KitId> = {
  firebearers: 'camp',
  painters: 'cave',
  rhythm: 'cave',
  words: 'scriptorium',
  tales: 'camp',
  farm: 'field',
  tribe: 'village',
  reckon: 'stones',
  ore: 'workshop',
  wonders: 'tower',
  pair: 'camp',
  hearth: 'camp',
  kit: 'camp',
  gather: 'field',
  scribes: 'scriptorium',
  forge: 'workshop',
  harvest: 'field',
  navigators: 'harbour',
  lawgivers: 'village',
  geometers: 'stones',
  stagecraft: 'stage',
  glassworks: 'glass',
  engines: 'workshop',
  merchants: 'market',
  wonders1: 'tower',
  coders: 'scriptorium',
  logic: 'stones',
  silicon: 'workshop',
  power: 'workshop',
  storage: 'glass',
  pixels: 'stage',
  terminals: 'glass',
  scene: 'village',
  canteen: 'market',
  wonders2: 'tower',
  browsers: 'scriptorium',
  mobile: 'glass',
  cloud: 'harbour',
  social: 'market',
  data: 'stones',
  learning: 'stage',
  makers: 'workshop',
  security: 'village',
  wonders3: 'tower',
} as Record<SetId, KitId>;

export const lookOf = (age: number): Look => (age === 0 ? 'pixel' : 'paint');

export function buildScene(g: State, d: Derived, hidden: Record<string, unknown>): Scene {
  const chapters = chaptersFor(g.age, g.rules),
    day = chapters.length > 1 ? Math.min(1, g.chapterReached / (chapters.length - 1)) : 1;
  const mk = (id: SetId, age: number): Site | null => {
    const S = SETS[id],
      st = d.sets.find((x) => x.id === id);
    if (!st) return null;
    const found = S.pieces.filter((p) => g.owned[p] && !hidden[p]).length;
    if (!found) return null;
    const [x, y] = clusterOf(id, g.age);
    return {
      id,
      x,
      y,
      found,
      size: S.pieces.length,
      stage: st.stage,
      mastered: st.mastered,
      active: st.stage > 0 && st.count >= 2,
      kit: KIT[id] ?? 'camp',
      age,
      r: S.pieces.length >= 6 ? 62 : S.pieces.length >= 4 ? 54 : 44,
      built: found / S.pieces.length,
    };
  };
  const sites: Site[] = [],
    old: Site[] = [];
  let wonders = { found: 0, size: 1, stage: 0, mastered: false },
    found = 0;
  for (const id of SET_ORDER) {
    const S = SETS[id],
      site = mk(id, S.age);
    if (!site) continue;
    found += site.found;
    if (S.ultimate) {
      if (S.age === g.age)
        wonders = { found: site.found, size: site.size, stage: site.stage, mastered: site.mastered };
      continue;
    }
    if (S.age === g.age) sites.push(site);
    else if (S.age < g.age) old.push({ ...site, r: Math.round(site.r * 0.42) });
  }
  const paths: [Pt, Pt][] = [];
  const hearth: Pt = [720, 418];
  for (const s of sites) if (s.found >= 2) paths.push([[s.x, s.y + s.r * 0.6], hearth]);
  return {
    look: lookOf(g.age),
    age: g.age,
    day,
    fog: AGES[g.age]?.chapters[g.chapterReached]?.fog ?? 0.87,
    heat: g.heat ?? 0,
    sites,
    old,
    paths,
    wonders,
    found,
  };
}
