import { BRANCHES, TIER, type BranchId, type HudFlags, type Tier } from '../engine';

/** Compact token formatting: 1.2K, 3.4M. */
export function fmtC(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toFixed(a >= 1e10 ? 0 : 1)}B`;
  if (a >= 1e6) return `${(n / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e4) return `${(n / 1e3).toFixed(0)}K`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return `${Math.floor(n)}`;
}
/** Before Tally marks the player sees pips, not numbers. */
export function amt(n: number, hud: HudFlags): string {
  if (hud.numbers) return `${fmtC(n)} tokens`;
  const k = Math.max(1, Math.ceil(n / 10));
  return k > 10 ? `■×${k}` : '■'.repeat(k);
}
export function pct(x: number): string {
  const n = x * 100;
  return `${n.toFixed(n < 0.01 ? 2 : n < 0.1 ? 1 : n < 10 ? 1 : 0).replace(/\.0$/, '')}%`;
}
export const secs = (s: number): string => (s >= 10 ? `${Math.ceil(s)}s` : `${Math.max(0, s).toFixed(1)}s`);

const DEBT_COLORS = ['#f3ead9', '#ffcf77', '#ffb27a', '#ff9a97', '#ff5f7a'];
/** Debt stage colour ramp, Clean → Crisis, as the age's --debt-<n> token (hud.css) with the stone hex as fallback. */
export const debtColor = (stage: number): string => {
  const i = Math.max(0, Math.min(4, stage));
  return `var(--debt-${i}, ${DEBT_COLORS[i]})`;
};
/** Harness branch colour as the age's --branch-<id> token. */
export const branchVar = (br: BranchId): string => `var(--branch-${br}, ${BRANCHES[br].color})`;
/** A CSS colour (token or hex) at partial opacity, for glows and tints. */
export const alpha = (color: string, a: number): string =>
  `color-mix(in srgb, ${color} ${Math.round(a * 100)}%, transparent)`;

/** Tier colour as a CSS value: an age can deepen tiers through --tier-<name> (see hud.css); otherwise the design hex. */
export const tierVar = (tier: Tier): string => `var(--tier-${tier}, ${TIER[tier].color})`;
