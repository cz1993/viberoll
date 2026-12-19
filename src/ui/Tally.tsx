/** Progress as carved tally strokes grouped in fives; the fifth stroke of a group is the diagonal cut. */
export function Tally({
  frac,
  strokes = 10,
  color = 'var(--gold)',
  height = 10,
  title,
}: {
  frac: number;
  strokes?: number;
  color?: string;
  height?: number;
  title?: string;
}) {
  const filled = Math.round(Math.max(0, Math.min(1, frac)) * strokes);
  return (
    <span
      title={title}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 3, height, verticalAlign: 'middle' }}
    >
      {Array.from({ length: strokes }, (_, i) => {
        const on = i < filled,
          fifth = (i + 1) % 5 === 0;
        return (
          <i
            key={i}
            style={{
              display: 'block',
              width: 2,
              height: fifth ? height + 2 : height,
              marginRight: fifth && i + 1 < strokes ? 4 : 0,
              background: on ? color : 'var(--well)',
              boxShadow: on ? `0 0 4px ${color}` : 'inset 1px 1px 0 var(--bevel-dark)',
              transform: fifth ? 'rotate(-28deg)' : undefined,
              transition: 'background .3s',
            }}
          />
        );
      })}
    </span>
  );
}
