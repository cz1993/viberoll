import { ArtifactArt } from './art/ArtifactArt';
import { cellOf } from './art/catalog';
import type { CSSProperties } from 'react';
import paths from './icon-paths.json';

const PATHS = paths as Record<string, string>;
const iconPath = (name: string): string => PATHS[name] ?? PATHS.cpu ?? '';

interface IconProps {
  name: string;
  size?: number;
  color?: string;
  style?: CSSProperties;
  className?: string;
}
/** Inventory entries use their illustrated sprite even in mixed UI lists like the log. */
export function Icon({ name, size = 16, color, style, className }: IconProps) {
  if (cellOf.has(name)) return <ArtifactArt name={name} size={size} />;
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      style={{ width: size, height: size, flexShrink: 0, fill: color ?? 'currentColor', ...style }}
    >
      <path d={iconPath(name)} />
    </svg>
  );
}
