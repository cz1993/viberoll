import { useGame } from '../../game/store';

/** Short notices, stacked below the event/banner slot. */
export function Toasts() {
  const toasts = useGame((s) => s.toasts).slice(-1);
  if (!toasts.length) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: 168,
        transform: 'translateX(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        pointerEvents: 'none',
      }}
    >
      {toasts.map((t) => (
        <div
          key={t.key}
          style={{
            minWidth: 300,
            maxWidth: 560,
            padding: '10px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            background: '#1d1a17f2',
            boxShadow: `inset 2px 2px 0 ${t.color}, inset -2px -2px 0 #000`,
          }}
        >
          <span style={{ fontSize: 11, letterSpacing: 1, color: t.color }}>{t.title}</span>
          <span style={{ fontSize: 10, lineHeight: 1.5, color: 'var(--text)' }}>{t.sub}</span>
        </div>
      ))}
    </div>
  );
}
