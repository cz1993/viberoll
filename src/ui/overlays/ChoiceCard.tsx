import { CHOICE_WINDOW, EVENT, shipGain } from '../../engine';
import { selectDerived, useGame } from '../../game/store';
import { fmtC } from '../format';

/** A choice event: The Deal returns / Ship it tonight. 30 s to answer. */
export function ChoiceCard() {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const p = g.pendingChoice;
  if (!p) return null;
  const def = EVENT[p.id];
  const left = Math.max(0, p.until - g.clock);
  const lead = d.members.find((m) => m.agent.id !== 'apprentice')?.agent;
  const odds =
    p.id === 'deal'
      ? `Win chance = your verifier: ${Math.round(d.catchRate * 100)}% · Bet: half of your tokens (${fmtC(Math.floor(g.compute / 2))})`
      : p.id === 'audit'
        ? `Pay ${fmtC(Math.floor(g.compute * 0.2))} tokens now · or a 50% chance of 3 hallucinations`
        : p.id === 'benchmark'
          ? `Entry: ${fmtC(Math.floor(g.compute * 0.3))} tokens · ${lead?.name ?? 'your lead model'} places with your verifier’s odds: ${Math.round(d.catchRate * 100)}% · win = skill +25% for good`
          : `+${fmtC(shipGain(d))} tokens now · 4 new hallucinations`;
  return (
    <section
      className="drop-in"
      style={{
        position: 'absolute',
        left: '50%',
        top: 200,
        transform: 'translateX(-50%)',
        width: 480,
        padding: '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        textAlign: 'center',
        background: '#1a1020',
        boxShadow: 'inset 3px 3px 0 #cf99ff, inset -3px -3px 0 #0d0810, 0 0 60px #cf99ff33',
      }}
    >
      <span className="px" style={{ fontSize: 9, letterSpacing: 1, color: '#cf99ff' }}>
        A CHOICE
      </span>
      <span className="px" style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--text)' }}>
        {def.name}
      </span>
      <p style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--text-2)' }}>{def.text}</p>
      <p style={{ fontSize: 10, lineHeight: 1.5, color: 'var(--text-sec)' }}>{odds}</p>
      <div style={{ display: 'flex', gap: 10 }}>
        <button
          onClick={() => useGame.getState().resolveChoice(true)}
          style={{
            flex: 1,
            padding: 11,
            fontSize: 11,
            letterSpacing: 0.5,
            color: '#171411',
            background: '#cf99ff',
          }}
        >
          {def.yes}
        </button>
        <button
          onClick={() => useGame.getState().resolveChoice(false)}
          style={{
            flex: 1,
            padding: 11,
            fontSize: 11,
            letterSpacing: 0.5,
            color: 'var(--text)',
            background: 'var(--well)',
          }}
        >
          {def.no}
        </button>
      </div>
      <div style={{ height: 3, background: 'var(--well)' }}>
        <div
          style={{
            height: '100%',
            width: `${(left / CHOICE_WINDOW) * 100}%`,
            background: '#cf99ff',
            transition: 'width .3s linear',
          }}
        />
      </div>
    </section>
  );
}
