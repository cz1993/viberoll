import { useGame } from '../../game/store';

/** Chapter banner: a gold-edged slab at top 168 for a few seconds. */
export function Banner() {
  const b = useGame((s) => s.banner);
  if (!b) return null;
  return (
    <div
      key={b.key}
      className="banner-in"
      style={{
        position: 'absolute',
        left: '50%',
        top: 168,
        transform: 'translateX(-50%)',
        width: 560,
        padding: '20px 24px',
        textAlign: 'center',
        pointerEvents: 'none',
        backgroundColor: 'var(--stone)',
        backgroundImage:
          'radial-gradient(var(--stone-speck-a) 1px, transparent 1.5px), radial-gradient(var(--stone-speck-b) 1px, transparent 1.5px)',
        backgroundSize: '7px 7px, 11px 11px',
        backgroundPosition: '0 0, 3px 5px',
        boxShadow: 'inset 4px 4px 0 var(--gold), inset -4px -4px 0 var(--bevel-dark)',
      }}
    >
      <div style={{ fontSize: 10, letterSpacing: 2, color: 'var(--text-sec)' }}>{b.eyebrow}</div>
      <div
        className="px"
        style={{
          fontSize: 16,
          color: 'var(--gold)',
          marginTop: 12,
          lineHeight: 1.5,
          textTransform: 'uppercase',
        }}
      >
        {b.title}
      </div>
      <p style={{ fontSize: 11, lineHeight: 1.7, color: 'var(--text)', marginTop: 8 }}>{b.sub}</p>
    </div>
  );
}
