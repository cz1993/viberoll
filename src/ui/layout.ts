import { createContext } from 'react';

export const STAGE_W = 1440,
  STAGE_H = 900;
export const CompactLayout = createContext(false);

/** Keep all world positions in artboard units, including the margins available for controls. */
export function stageFit(w: number, h: number, story = false) {
  const compact = !story && w / h < 1.12;
  const scale = compact ? Math.min(w / 960, h / 1480) : Math.min(w / STAGE_W, h / STAGE_H);
  const x = (w / scale - STAGE_W) / 2,
    y = (h / scale - STAGE_H) / 2;
  // Give map pins at least 37 CSS pixels in the enlarged view.
  const zoom = Math.max(1.65, 1.18 / scale, w / scale / STAGE_W, h / scale / STAGE_H);
  return { scale, x, y, compact, zoom };
}
