import { cellOf, columns, rows } from './catalog';
import sheet from './inventory.png';

/** One baked, pixel-aligned atlas for pins, cards and portraits at every size. */
export function ArtifactArt({ name, size }: { name: string; size: number }) {
  const index = cellOf.get(name);
  if (index === undefined) return null;
  return (
    <span
      className="craft"
      data-art={name}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        display: 'inline-block',
        flexShrink: 0,
        imageRendering: 'pixelated',
        backgroundImage: `url("${sheet}")`,
        backgroundSize: `${columns * 100}% ${rows * 100}%`,
        backgroundPosition: `${((index % columns) / (columns - 1)) * 100}% ${(Math.floor(index / columns) / (rows - 1)) * 100}%`,
      }}
    />
  );
}
