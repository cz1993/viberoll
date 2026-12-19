import { BUG_FAMILIES, fixCost } from '../../engine';
import { selectHud, useGame } from '../../game/store';
import { amt } from '../format';
import { DialogLayer } from '../DialogLayer';
import { Icon } from '../Icon';

/** One hallucination bug: what it is, how old, and the fix-it-now button. */
export function QuirkModal() {
  const g = useGame((s) => s.g);
  const hud = useGame(selectHud);
  const detail = useGame((s) => s.detail);
  if (!detail || detail.kind !== 'quirk') return null;
  const q = g.quirks.find((x) => x.id === detail.id);
  if (!q) return null;
  const cost = fixCost(q, g.clock, g.rules),
    ok = g.compute >= cost && !g.review;
  const age = Math.round(Math.max(0, g.clock - q.born));
  const close = () => useGame.getState().openDetail(null);
  return (
    <DialogLayer name="hallucination">
      <div className="backdrop" onClick={close} style={{ background: '#0a08079e' }} />
      <section
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%,-50%)',
          width: 380,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          background: 'var(--bad-well)',
          border: '2px solid var(--bad)',
          boxShadow: '0 24px 90px #0009',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="px" style={{ fontSize: 9, color: 'var(--bad)' }}>
            {q.regression ? 'REGRESSION' : 'HALLUCINATION'}
          </span>
          <button className="close-x" onClick={close} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        <h3 style={{ fontSize: 18, lineHeight: 1.4, color: 'var(--text)' }}>{q.name}</h3>
        <p style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--text-sec)' }}>
          {BUG_FAMILIES[q.fam].name}. Adds {q.e} debt and has existed for {age}s. The longer it stays, the
          more it costs to fix. Hallucinations of the same family form sets with stronger side effects.
          {q.parent ? ` It spread from “${q.parent}”.` : ''}
        </p>
        <button
          onClick={() => ok && useGame.getState().refactor(q.id)}
          style={{
            padding: 12,
            fontSize: 12,
            color: 'var(--on-tier)',
            background: 'var(--good)',
            opacity: ok ? 1 : 0.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            cursor: ok ? 'pointer' : 'default',
          }}
        >
          <Icon name="check" size={15} />
          Fix it now · {amt(cost, hud)}
        </button>
      </section>
    </DialogLayer>
  );
}
