// Things the HUD shows briefly: log marks, toasts, event cards, banners, set rewards, Ember's lines.
import type { ChoiceOutcome, EventOutcome, Quirk, SampleResult, Tier } from '../engine';

export type LogEntry =
  | { key: string; type: 'result'; res: SampleResult }
  | { key: string; type: 'spread'; quirk: Quirk }
  | { key: string; type: 'repair'; quirk: Quirk }
  | { key: string; type: 'review'; n: number }
  | { key: string; type: 'event'; ev: EventOutcome; name: string; color: string }
  | { key: string; type: 'choice'; out: ChoiceOutcome }
  | { key: string; type: 'offline'; seconds: number; tokens: number };

export interface Toast {
  key: string;
  title: string;
  sub: string;
  color: string;
  until: number;
}
export interface EventCard {
  key: string;
  id: string;
  kicker: string;
  title: string;
  sub: string;
  color: string;
  until: number;
}
export interface Banner {
  key: string;
  eyebrow: string;
  title: string;
  sub: string;
  until: number;
}
export interface Reward {
  key: string;
  kind: 'stage' | 'mastered' | 'meta' | 'milestone';
  setId?: string;
  eyebrow: string;
  title: string;
  text: string;
  color: string;
  /** A full-set or final reward: fanfare, rays, a longer hold. */
  full?: boolean;
  pieces: string[];
  until: number;
}
export interface Say {
  key: string;
  who: string;
  text: string;
  /** A teaching line: goes ahead of waiting chatter, is never dropped, and stays at least LESSON_HOLD_MS. */
  lesson?: boolean;
}
export type Tint = Tier;
