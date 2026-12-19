import { useGame } from '../../game/store';

/** Architecture & code review in progress: everything pauses until the bar fills. */
export function ReviewOverlay() {
  const g = useGame((s) => s.g);
  const rv = g.review;
  if (!rv) return null;
  const elapsed = Math.max(0, g.clock - rv.t0),
    frac = Math.min(1, elapsed / rv.dur),
    left = Math.max(0, rv.dur - elapsed);
  return (
    <>
      <div style={{ position: 'absolute', inset: 'var(--cover)', background: '#0a080770' }} />
      <div
        className="slab fade-in"
        style={{
          position: 'absolute',
          left: '50%',
          top: 92,
          transform: 'translateX(-50%)',
          width: 520,
          padding: '18px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          textAlign: 'center',
        }}
      >
        <span className="px" style={{ fontSize: 9, color: '#8ce3bf', textShadow: '0 2px var(--bevel-dark)' }}>
          ARCHITECTURE &amp; CODE REVIEW
        </span>
        <span
          className="px"
          style={{ fontSize: 13, color: 'var(--text)', textShadow: '0 2px var(--bevel-dark)' }}
        >
          EVERYTHING IS PAUSED
        </span>
        <div
          style={{ height: 10, background: 'var(--well)', boxShadow: 'inset 2px 2px 0 var(--bevel-dark)' }}
        >
          <div
            style={{
              height: '100%',
              width: `${frac * 100}%`,
              background: '#8ce3bf',
              transition: 'width .25s linear',
            }}
          />
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-sec)' }}>
          {rv.n} bug{rv.n === 1 ? '' : 's'} · {left.toFixed(1)}s left
        </span>
      </div>
    </>
  );
}
