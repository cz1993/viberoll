import { useState } from 'react';
import { useGame } from '../../game/store';

/** Dev tweaks drawer (⚙ in the corner): demo speed, sandbox start, new game. Not part of the shipped HUD. */
export function Settings() {
  const [open, setOpen] = useState(false);
  const demo = useGame((s) => s.demo);
  const pityPaid = useGame((s) => s.pityPaid);
  const tutorialDone = useGame((s) => s.tutorialDone);
  if (!import.meta.env.DEV) return null;
  return (
    <div
      style={{
        position: 'absolute',
        right: 8,
        bottom: 4,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 6,
        zIndex: 50,
      }}
    >
      {open && (
        <div
          className="well"
          style={{
            padding: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            fontSize: 10,
            color: 'var(--text-sec)',
            minWidth: 220,
          }}
        >
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ width: 70 }}>demo speed</span>
            {[1, 3, 10].map((x) => (
              <button
                key={x}
                onClick={() => useGame.getState().setDemo(x)}
                style={{
                  padding: '3px 8px',
                  color: demo === x ? 'var(--bevel-dark)' : 'var(--text)',
                  background: demo === x ? 'var(--gold)' : 'var(--stone)',
                }}
              >
                {x}×
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ width: 70 }}>reveal</span>
            <span>{!tutorialDone ? 'tutorial' : pityPaid ? 'auto' : 'semi-auto'}</span>
            {!pityPaid && (
              <button
                onClick={() => useGame.setState({ pityPaid: true, tutorialDone: true, tutorialStep: 5 })}
                style={{ padding: '3px 8px', color: 'var(--text)', background: 'var(--stone)' }}
              >
                make auto
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={() => useGame.getState().newGame('brass')}
              style={{ padding: '4px 8px', color: '#f3ead9', background: '#3b3631' }}
            >
              Brass & Paper
            </button>
            <button
              onClick={() => useGame.getState().newGame('sandbox')}
              style={{ padding: '4px 8px', color: 'var(--text)', background: 'var(--stone)' }}
            >
              Chapter 0.3 sandbox
            </button>
            <button
              onClick={() => {
                if (confirm('Start a fresh universe? The current save is erased.'))
                  useGame.getState().reset();
              }}
              style={{ padding: '4px 8px', color: 'var(--bad)', background: 'var(--stone)' }}
            >
              New universe
            </button>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen(!open)}
        title="Tweaks"
        style={{ width: 22, height: 22, fontSize: 12, color: 'var(--bevel-light)', opacity: 0.7 }}
      >
        ⚙
      </button>
    </div>
  );
}
