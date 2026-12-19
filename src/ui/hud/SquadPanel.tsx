import { useEffect, useState } from 'react';
import { LABS } from '../../engine';
import { CHATS } from '../../game/copy';
import { selectDerived, selectHud, useGame } from '../../game/store';
import { useAppear } from './useAppear';
import { worldFx } from '../../world/worldFx';
import { Fox } from '../art/Companions';
import { Icon } from '../Icon';
import { tierVar } from '../format';

const MAINT_STEPS = [0, 0.2, 0.4, 0.6, 0.8];

/** Squad (bottom-left): model tiles with statuses, Build ↔ Maintain slider, MANAGE. */
export function SquadPanel() {
  const g = useGame((s) => s.g);
  const act = useGame((s) => s.act);
  const chips = useGame((s) => s.chips);
  const now = useGame((s) => s.now);
  const d = useGame(selectDerived);
  const hud = useGame(selectHud);
  const fresh = useAppear('squad', hud.squad);
  const [chat, setChat] = useState<{
    a: string;
    b: string;
    line: readonly [string, string];
    t0: number;
  } | null>(null);
  // Idle chatter between two deployed models every 9–16 s.
  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(
        () => {
          const ms = useGame.getState();
          const dd = selectDerived(ms);
          const named = dd.members.filter((m) => m.agent.id !== 'apprentice');
          if (named.length >= 2 && !ms.reveal) {
            const [a, b] = [...named].sort(() => Math.random() - 0.5);
            setChat({ a: a.id, b: b.id, line: CHATS[Math.floor(Math.random() * CHATS.length)], t0: ms.now });
          }
          schedule();
        },
        9000 + Math.random() * 7000,
      );
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);
  if (!hud.squad) return null;
  const wide = d.members.length <= 6;
  const chatAge = chat ? now - chat.t0 : 1e9;
  return (
    <section
      data-hud="squad"
      className={`slab${fresh ? ' rise-in' : ''}`}
      style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 6 }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="title">
          <Icon name="users" size={18} /> SQUAD ·{' '}
          {d.members.filter((m) => m.agent.id !== 'apprentice').length}
        </span>
        <button className="link" onClick={() => useGame.getState().openPanel('squad')}>
          {Object.keys(g.agents).length > d.members.filter((m) => m.agent.id !== 'apprentice').length
            ? 'MANAGE · BENCH'
            : 'MANAGE'}
        </button>
      </div>
      <div className="crew" data-count={d.members.length}>
        {d.members.map((m, i) => {
          const a = m.agent,
            app = a.id === 'apprentice',
            lab = LABS[a.lab];
          const st = act[m.id];
          const fixing = !!worldFx.motes[m.id]?.fix;
          const status =
            st && st.until > now
              ? st.text
              : fixing
                ? 'fixing'
                : app
                  ? 'idle'
                  : a.id === 'ember'
                    ? 'tending fire'
                    : ['thinking', 'idle', 'indexing'][(Math.floor(now / 7000) + i) % 3];
          const busy = ['sampling', 'fixing', 'thinking', 'indexing', 'chatting'].includes(status);
          const dots = ['.', '..', '...'][Math.floor(now / 300) % 3];
          const statusColor =
            status === 'fixing' || status === 'fixed it!'
              ? 'var(--good)'
              : status === 'oh no'
                ? 'var(--bad)'
                : status === 'cheering' || status === 'high five!'
                  ? 'var(--gold)'
                  : 'var(--text-muted)';
          const chip = chips[m.id],
            chipOn = !!chip && chip.until > now;
          const bubble =
            chat && chatAge < 3600
              ? chat.a === m.id && chatAge < 1800
                ? chat.line[0]
                : chat.b === m.id && chatAge >= 1600
                  ? chat.line[1]
                  : null
              : null;
          return (
            <button
              key={m.id}
              data-tile={m.id}
              onClick={() =>
                app
                  ? useGame.getState().openPanel('squad')
                  : useGame.getState().openDetail({ kind: 'agent', id: a.id })
              }
              title={app ? 'Empty slot · base model' : `${a.name} · ${a.skillText}`}
              className="hover-gold"
              style={{
                position: 'relative',
                width: wide ? 64 : 46,
                flexShrink: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                textAlign: 'center',
              }}
            >
              <span
                style={{
                  width: d.members.length < 3 ? 52 : wide ? 42 : 34,
                  height: d.members.length < 3 ? 52 : wide ? 42 : 34,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  color: app ? 'var(--text-muted)' : lab.color,
                  background: 'var(--well)',
                  boxShadow: `0 0 0 2px var(--stone), 0 0 0 4px ${app ? '#2a2520' : tierVar(a.tier)}`,
                }}
              >
                {a.id === 'ember' ? <Fox /> : <Icon name={app ? 'plus' : lab.icon} size={wide ? 26 : 20} />}
                {wide && a.id !== 'ember' && (
                  <small style={{ fontSize: 7, fontWeight: 700, letterSpacing: 0.5, lineHeight: 1 }}>
                    {a.size}
                  </small>
                )}
              </span>
              <span
                className="member-name"
                style={{
                  fontSize: 12,
                  lineHeight: 1.2,
                  color: 'var(--text)',
                  whiteSpace: 'nowrap',
                  marginTop: 3,
                }}
              >
                {d.members.length < 3 ? a.name : wide ? a.short : a.short.split(' ')[0]}
              </span>
              <span
                className="member-status"
                style={{
                  fontSize: 11,
                  lineHeight: 1.35,
                  color: statusColor,
                  minHeight: 16,
                  textWrap: 'balance',
                }}
              >
                {busy ? status + dots : status}
              </span>
              {chipOn && chip && (
                <span
                  key={chip.key}
                  data-chip={chip.key}
                  className="px chip-pop"
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: -21,
                    transform: 'translateX(-50%)',
                    padding: '3px 5px',
                    fontSize: 7,
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
                    color: '#171411',
                    background: chip.color,
                  }}
                >
                  {chip.text}
                </span>
              )}
              {bubble && !chipOn && (
                <span
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: -25,
                    transform: 'translateX(-50%)',
                    padding: '4px 7px',
                    fontSize: 10,
                    lineHeight: 1.2,
                    whiteSpace: 'nowrap',
                    color: 'var(--bubble-ink)',
                    background: 'var(--bubble-bg)',
                  }}
                >
                  {bubble}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {hud.maint && (
        <div
          data-hud="maint"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginTop: 4,
            fontSize: 10,
            color: 'var(--text-sec)',
          }}
        >
          <span style={{ letterSpacing: 1 }}>BUILD</span>
          <div style={{ display: 'flex', gap: 3 }}>
            {MAINT_STEPS.map((m) => (
              <button
                key={m}
                aria-pressed={g.maint === m}
                onClick={() => useGame.getState().setMaint(m)}
                title={
                  m === 0
                    ? 'All hands on prompts'
                    : `${Math.round(m * 100)}% of income repairs hallucinations`
                }
                style={{
                  width: 26,
                  height: 22,
                  background:
                    g.maint >= m && (m > 0 || g.maint === 0)
                      ? m === 0
                        ? 'var(--gold)'
                        : 'var(--good)'
                      : 'var(--well)',
                  boxShadow: 'inset 2px 2px 0 var(--bevel-dark)',
                }}
              />
            ))}
          </div>
          <span style={{ letterSpacing: 1 }}>MAINTAIN</span>
          <span style={{ marginLeft: 'auto', color: g.maint > 0 ? 'var(--good)' : 'var(--text-muted)' }}>
            {g.maint > 0 ? `${Math.round(g.maint * 100)}% repairing` : 'building'}
          </span>
          {g.quirks.length >= 3 && (
            <button
              onClick={() => useGame.getState().openPanel('debt')}
              title="Architecture & code review"
              style={{
                padding: '3px 6px',
                fontSize: 9,
                letterSpacing: 1,
                color: 'var(--on-tier)',
                background: 'var(--good)',
              }}
            >
              REVIEW
            </button>
          )}
        </div>
      )}
    </section>
  );
}
