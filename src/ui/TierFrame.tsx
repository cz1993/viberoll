import type { CSSProperties } from 'react';
import type { Tier } from '../engine';
import { ArtifactArt } from './art/ArtifactArt';
import { tierVar } from './format';

const RING = 'M50 3 A47 47 0 1 1 50 97 A47 47 0 1 1 50 3 Z';
const SHAPES = {
  slop: RING,
  common: RING,
  // Two inward bites at noon and six; the rest of the rim remains a ring.
  rare: 'M42 4 L42 14 H58 V4 A47 47 0 0 1 58 96 V86 H42 V96 A47 47 0 0 1 42 4 Z',
  ssr: 'M30 3 H70 L97 30 V70 L70 97 H30 L3 70 V30 Z',
  legendary:
    'M50 3 L63 15 L83 17 L85 37 L97 50 L85 63 L83 83 L63 85 L50 97 L37 85 L17 83 L15 63 L3 50 L15 37 L17 17 L37 15 Z',
  mythic: 'M50 3 L97 50 L50 97 L3 50 Z',
} as const satisfies Record<Tier, string>;

/** One shape code for pins, context, Codex and portraits. Slop falls back to the plain ring. */
// Keep the pure geometry beside its only renderer so every surface shares one shape code.
// eslint-disable-next-line react-refresh/only-export-components
export const tierShape = (tier: Tier): string => SHAPES[tier];

export function TierFrame({
  tier,
  art,
  size,
  glyphSize,
}: {
  tier: Tier;
  art: string;
  size: number;
  glyphSize: 12 | 24 | 48;
}) {
  // Element badges contain two text rows; their smallest well must contain both rows.
  const plateSize = art.startsWith('el:') ? Math.max(16, glyphSize) : glyphSize;
  // Enlarge the diamond, never the glyph: its inner stroke must clear the square's corners.
  // Round up to an even size to keep the overflowing rim centred on whole pixels (44 → 56).
  const rimSize =
    tier === 'mythic' ? Math.max(size, 2 * Math.ceil((plateSize + Math.SQRT2) / 0.47 / 2)) : size;
  // Even a circular painted well contains the entire square glyph, plus a 1px margin.
  const wellSize = 2 * Math.ceil((Math.SQRT2 * plateSize) / 2) + 2;
  return (
    <span
      className="artifact-medallion"
      data-tier={tier}
      style={
        {
          width: size,
          height: size,
          color: tierVar(tier),
          '--glyph-size': `${plateSize}px`,
          '--rim-size': `${rimSize}px`,
          '--glyph-well-size': `${wellSize}px`,
        } as CSSProperties
      }
    >
      <svg className="tier-rim" viewBox="0 0 100 100" aria-hidden="true">
        <path
          d={tierShape(tier)}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="artifact-glyph">
        <ArtifactArt name={art} size={glyphSize} />
      </span>
    </span>
  );
}
