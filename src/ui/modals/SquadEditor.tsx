import { useState, type DragEvent } from 'react';
import {
  AGENT,
  FINE_TUNE_BENCH,
  FINE_TUNE_CAP,
  FINE_TUNE_SKILL,
  LABS,
  TIER,
  benchOf,
  fineTuneCost,
} from '../../engine';
import { fmtC, tierVar } from '../format';
import { selectDerived, useGame } from '../../game/store';
import { Icon } from '../Icon';

/** Squad editor: tap a slot then a model, or drag a model onto a slot. */
export function SquadEditor() {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const { closeAll, assignSquad, benchAgent, fineTune } = useGame.getState();
  const [sel, setSel] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const named = g.squad.filter((x) => g.agents[x]);
  const bench = Object.keys(g.agents).filter((id) => !g.squad.includes(id));
  const place = (id: string, slot: number) => {
    assignSquad(id, slot);
    setSel(null);
    setOver(null);
  };
  const onDrop = (e: DragEvent, slot: number) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/agent');
    if (id && g.agents[id]) place(id, slot);
  };
  return (
    <>
      <div className="backdrop" onClick={closeAll} style={{ background: '#0a0807b0' }} />
      <section
        className="slab"
        style={{
          position: 'absolute',
          left: 24,
          bottom: 22,
          width: 680,
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="px" style={{ fontSize: 11, color: 'var(--gold)' }}>
            SQUAD
          </span>
          <button className="close-x" onClick={closeAll} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        <p style={{ fontSize: 11, lineHeight: 1.6, color: 'var(--text-sec)' }}>
          {sel !== null
            ? `Slot ${sel + 1} selected. Tap a model on the bench to put it there.`
            : 'Tap a slot, then a model. Or drag a model onto a slot.'}
        </p>
        <div style={{ display: 'flex', gap: 10, paddingTop: 8 }}>
          {d.members.map((m, i) => {
            const app = m.agent.id === 'apprentice',
              a = m.agent,
              lab = LABS[a.lab],
              color = app ? 'var(--bevel-light)' : tierVar(a.tier);
            const active = sel === i || over === i;
            return (
              <div
                key={m.id}
                data-edslot={i}
                title={app ? 'Empty slot' : a.name}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(i);
                }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => onDrop(e, i)}
                style={{
                  position: 'relative',
                  width: 98,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  padding: '12px 6px 8px',
                  cursor: 'pointer',
                  background: active ? 'var(--stone-speck-a)' : 'var(--well)',
                  boxShadow: `inset 3px 3px 0 ${active ? 'var(--gold)' : 'var(--bevel-dark)'},inset -3px -3px 0 var(--bevel-dark)`,
                }}
              >
                <button
                  aria-label={`Select slot ${i + 1} · ${app ? 'Empty' : a.name}`}
                  aria-pressed={sel === i}
                  onClick={() => setSel(sel === i ? null : i)}
                  style={{
                    width: 52,
                    height: 52,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    color: '#171411',
                    background: lab.color,
                    boxShadow: `0 0 0 2px var(--stone),0 0 0 4px ${color}`,
                  }}
                >
                  <Icon name={lab.icon} size={24} />
                  <small style={{ fontSize: 7, fontWeight: 700, lineHeight: 1 }}>{a.size}</small>
                </button>
                <span style={{ fontSize: 10, color: 'var(--text)', whiteSpace: 'nowrap', marginTop: 3 }}>
                  {app ? 'empty' : a.short}
                </span>
                <span style={{ fontSize: 9, color, whiteSpace: 'nowrap' }}>
                  {app ? 'base model' : a.role}
                </span>
                {i === 0 && !app && (
                  <span
                    className="px"
                    style={{
                      position: 'absolute',
                      top: -9,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      padding: '3px 5px',
                      fontSize: 7,
                      lineHeight: 1,
                      color: 'var(--on-gold)',
                      background: 'var(--gold)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    LEAD
                  </span>
                )}
                {!app && g.rules >= 14 && (
                  <button
                    data-tune={a.id}
                    disabled={(g.tune[a.id] ?? 0) >= FINE_TUNE_CAP}
                    title={
                      (g.tune[a.id] ?? 0) >= FINE_TUNE_CAP
                        ? 'Fully tuned'
                        : `Fine-tune: skill +${Math.round(FINE_TUNE_SKILL * 100)}%, benchmark +${Math.round(FINE_TUNE_BENCH * 100)}% · retires with the model`
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      fineTune(a.id);
                    }}
                    className="hover-gold"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 3,
                      fontSize: 9,
                      letterSpacing: 1,
                      padding: '3px 4px',
                      color: (g.tune[a.id] ?? 0) >= FINE_TUNE_CAP ? 'var(--text-muted)' : 'var(--gold)',
                    }}
                  >
                    <span style={{ display: 'flex', gap: 2 }}>
                      {Array.from({ length: FINE_TUNE_CAP }, (_, k) => (
                        <i
                          key={k}
                          style={{
                            width: 6,
                            height: 6,
                            background: k < (g.tune[a.id] ?? 0) ? 'var(--gold)' : 'var(--bevel-dark)',
                          }}
                        />
                      ))}
                    </span>
                    {(g.tune[a.id] ?? 0) >= FINE_TUNE_CAP
                      ? 'TUNED'
                      : `FINE-TUNE · ${fmtC(fineTuneCost(g, a.id, d))}`}
                  </button>
                )}
                {!app && named.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      benchAgent(a.id);
                    }}
                    style={{ fontSize: 9, letterSpacing: 1, color: 'var(--text-muted)', padding: '2px 4px' }}
                    className="hover-gold"
                  >
                    BENCH
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 10, letterSpacing: 1.5, color: 'var(--text-muted)', marginTop: 4 }}>
          BENCH · {bench.length}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
          {bench.map((id) => {
            const a = AGENT[id],
              lab = LABS[a.lab],
              color = tierVar(a.tier);
            return (
              <button
                key={id}
                onClick={() => place(id, sel ?? Math.min(named.length, d.slots - 1))}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/agent', id)}
                title="Drag onto a slot, or tap"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 8,
                  cursor: 'grab',
                  background: 'var(--well)',
                  boxShadow: `inset 2px 2px 0 ${sel !== null ? 'var(--gold)' : 'var(--bevel-dark)'},inset -2px -2px 0 var(--bevel-dark)`,
                }}
              >
                <span
                  style={{
                    width: 42,
                    height: 42,
                    flexShrink: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 2,
                    color: '#171411',
                    background: lab.color,
                    boxShadow: `0 0 0 2px var(--stone),0 0 0 4px ${color}`,
                  }}
                >
                  <Icon name={lab.icon} size={20} />
                  <small style={{ fontSize: 6, fontWeight: 700, lineHeight: 1 }}>{a.size}</small>
                </span>
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                    marginLeft: 4,
                  }}
                >
                  <span style={{ fontSize: 11, color: 'var(--text)' }}>
                    {a.name}{' '}
                    <small style={{ fontSize: 9, color }}>
                      · {TIER[a.tier].label} · bench {benchOf(g, a.id)}
                    </small>
                  </span>
                  <span style={{ fontSize: 9, lineHeight: 1.4, color: 'var(--text-sec)' }}>
                    {a.skillText}
                  </span>
                </span>
                <span style={{ fontSize: 9, letterSpacing: 1, color: 'var(--gold)', whiteSpace: 'nowrap' }}>
                  {sel !== null ? `TO SLOT ${sel + 1}` : named.length < d.slots ? 'DEPLOY' : 'REPLACE'}
                </span>
              </button>
            );
          })}
        </div>
        {!bench.length && (
          <p style={{ fontSize: 11, lineHeight: 1.6, color: 'var(--text-muted)' }}>
            No one on the bench. New models drop from prompts, rarely.
          </p>
        )}
        {g.legacy.models.length > 0 && (
          <div
            style={{
              fontSize: 10,
              letterSpacing: 1,
              color: 'var(--text-muted)',
              borderTop: '2px solid var(--well)',
              paddingTop: 8,
            }}
          >
            LEGACY · {g.legacy.models.length} retired model{g.legacy.models.length === 1 ? '' : 's'} · insight
            +{g.legacy.models.length * 5}%
          </div>
        )}
      </section>
    </>
  );
}
