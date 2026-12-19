import { EVENT, type EventId } from '../../engine';
import { useGame } from '../../game/store';
import { Icon } from '../Icon';

/** A random event card: 4.2 s at top 168, then it becomes a status pill. */
export function EventCard() {
  const ev = useGame((s) => s.eventCard);
  if (!ev) return null;
  const def = EVENT[ev.id as EventId];
  return (
    <div
      key={ev.key}
      className="drop-in"
      style={{
        position: 'absolute',
        left: '50%',
        top: 168,
        transform: 'translateX(-50%)',
        minWidth: 360,
        maxWidth: 540,
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        pointerEvents: 'none',
        background: '#1d1a17f5',
        boxShadow: `inset 3px 3px 0 ${ev.color}, inset -3px -3px 0 #000, 0 0 40px ${ev.color}44`,
      }}
    >
      <span
        style={{
          width: 38,
          height: 38,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: ev.color,
          color: '#171411',
        }}
      >
        <Icon name={def?.icon ?? 'zap'} size={22} />
      </span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, textAlign: 'left' }}>
        <span className="px" style={{ fontSize: 9, lineHeight: 1.4, color: ev.color }}>
          {ev.kicker} · {ev.title}
        </span>
        <span style={{ fontSize: 11, lineHeight: 1.5, color: '#efe6d6' }}>{ev.sub}</span>
      </div>
    </div>
  );
}
