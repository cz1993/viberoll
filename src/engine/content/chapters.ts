// Era 0 chapters and the global tuning constants that pace them.
export interface Chapter {
  n: string;
  name: string;
  at: number;
  fog: number;
}
export const CHAPTERS: readonly Chapter[] = [
  { n: '0.1', name: 'The First Spark', at: 0, fog: 0.87 },
  { n: '0.2', name: 'Hearth & Hunt', at: 60, fog: 0.8 },
  { n: '0.3', name: 'Marks & Meaning', at: 250, fog: 0.72 },
  { n: '0.4', name: 'Settlement', at: 800, fog: 0.63 },
  { n: '0.5', name: 'Bronze & Number', at: 2500, fog: 0.54 },
];
export const chapterOf = (insight: number): number =>
  CHAPTERS.reduce((c, ch, i) => (insight >= ch.at ? i : c), 0);
/** Chapter index within a list of chapters (an age's). */
export const chapterIn = (chapters: readonly Chapter[], insight: number): number =>
  chapters.reduce((c, ch, i) => (insight >= ch.at ? i : c), 0);

/** Stop-rule budget multipliers (× one pass). */
export const BUDGETS = [1, 3, 10, 30] as const;
export type Budget = (typeof BUDGETS)[number];
/** Debt thresholds for Messy / Fragile / Brittle / Crisis. */
export const DEBT_STAGES = [10, 25, 50, 75] as const;
export const DEBT_NAMES = ['Clean', 'Messy', 'Fragile', 'Brittle', 'Crisis'] as const;
