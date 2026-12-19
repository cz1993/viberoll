// Persistence: the whole engine state plus a little client state, in localStorage.
import { BAG_START, derive, type State } from '../engine';
import { LESSON_PIECES } from './lessons';

export const SAVE_KEY = 'viberoll.save.v1';
export const SAVE_VERSION = 1;

export interface SaveFile {
  v: number;
  savedAt: number;
  g: State;
  phase: 'story' | 'boot' | 'play';
  /** HUD pieces the lesson queue has released (they show, and do not re-animate). */
  hudSeen: string[];
  /** Set once hudSeen lists released pieces; files without it listed only the pieces that had animated. */
  hudReleased?: true;
  sound: boolean;
  /** Player's motion preference; null follows the OS setting. */
  reduceMotion?: boolean | null;
  skipRepeats?: boolean;
  tutorialDone: boolean;
  tutorialStep?: number;
  tutStokes?: number;
  /** Onboarding beats already acted on or dismissed (game/beats.ts). */
  beatsDone?: string[];
}

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Fill fields that newer rules added to the state, so older saves keep loading. Older saves keep their rules version. */
export function migrateState(g: Partial<State> & Pick<State, 'seed'>): State {
  const s = g as State;
  s.treeSpent ??= 0;
  s.facets ??= {};
  s.affixes ??= {};
  s.rules ??= 13;
  s.agentBoost ??= {};
  s.tune ??= {};
  s.nextForced ??= null;
  s.age ??= 0;
  s.legacy ??= { insight: 0, models: [] };
  s.attune ??= {};
  s.events ??= [];
  s.tree ??= { core: 1 };
  delete (s as unknown as Record<string, unknown>).agePoints;
  s.bag ??= { ...BAG_START };
  s.bagCarry ??= { ...BAG_START };
  s.breakMiss ??= 0;
  s.grounding ??= 0;
  s.relics ??= {};
  s.relicCh ??= null;
  s.relicsAge ??= 0;
  s.coinAt ??= -1e9;
  s.heat ??= 0;
  s.banked ??= 0;
  return s;
}
export function loadSave(storage: SaveStorage | null): SaveFile | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<SaveFile>;
    if (data.v !== SAVE_VERSION || !data.g || typeof data.savedAt !== 'number') return null;
    const g = migrateState(data.g);
    let hudSeen = data.hudSeen ?? [];
    if (!data.hudReleased) {
      // Before the lesson queue, hudSeen held only the pieces that had animated in (debt, numbers, auto and
      // precision never did). Everything the engine had unlocked was on screen, so it counts as released.
      const hud = derive(g).hud;
      hudSeen = [...hudSeen, ...LESSON_PIECES.filter((k) => hud[k] && !hudSeen.includes(k))];
    }
    return {
      v: SAVE_VERSION,
      savedAt: data.savedAt,
      g,
      phase: data.phase === 'play' ? 'play' : data.phase === 'boot' ? 'boot' : 'story',
      hudSeen,
      hudReleased: true,
      sound: data.sound ?? true,
      reduceMotion: data.reduceMotion ?? null,
      skipRepeats: data.skipRepeats === true,
      tutorialDone: data.tutorialDone ?? false,
      tutorialStep: data.tutorialStep,
      tutStokes: data.tutStokes,
      beatsDone: data.beatsDone ?? [],
    };
  } catch {
    return null;
  }
}
export function writeSave(storage: SaveStorage | null, file: SaveFile): void {
  if (!storage) return;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(file));
  } catch {
    // Storage full or blocked: the game keeps running without persistence.
  }
}
export function clearSave(storage: SaveStorage | null): void {
  try {
    storage?.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}
export function browserStorage(): SaveStorage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}
