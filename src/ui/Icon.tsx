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
/** A pixelarticons glyph. Element art ("el:Cu:29") renders as a symbol badge instead. */
export function Icon({ name, size = 16, color, style, className }: IconProps) {
  if (name.startsWith('el:')) return <Element art={name} size={size} color={color} style={style} />;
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
export function Element({
  art,
  size = 16,
  color,
  style,
}: {
  art: string;
  size?: number;
  color?: string;
  style?: CSSProperties;
}) {
  const [, sym, num] = art.split(':');
  return (
    <span
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
        gap: Math.max(1, size / 12),
        color,
        fontFamily: 'var(--mono)',
        ...style,
      }}
    >
      <b style={{ fontSize: Math.max(8, size * 0.55) }}>{sym}</b>
      <small style={{ fontSize: Math.max(6, size * 0.3) }}>{num}</small>
    </span>
  );
}
