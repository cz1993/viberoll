// Table cells shared by the simulator's Markdown reports.

/** Play clock as m:ss, rounded to the nearest second (minutes keep counting past an hour). */
export const time = (n: number): string => {
  const seconds = Math.round(n);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};
/** Wall clock as h:mm, rounded to the nearest minute. */
export const wallTime = (n: number): string => {
  const minutes = Math.round(n / 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
};
export const number = (n: number): string => String(Math.round(n * 10) / 10);
export const percent = (n: number): string => `${number(n)}%`;
/** Median [min–max] of the values, or — when there are none. The median averages the middle two for an even count. */
export const medianRange = (values: number[], fmt = time): string => {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return '—';
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return `${fmt(median)} [${fmt(sorted[0])}–${fmt(sorted[sorted.length - 1])}]`;
};
/** Median [min–max] (reached/total); missing values count in the denominator only. */
export const cell = (values: (number | null)[], fmt = time): string => {
  const reached = values.filter((v): v is number => v != null);
  return `${medianRange(reached, fmt)} (${reached.length}/${values.length})`;
};
