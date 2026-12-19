import {
  AGENT,
  FACETS,
  LEGEND,
  RELIC,
  LABS,
  NODE,
  SETS,
  TIER,
  TIERS,
  TV,
  facetSlots,
  gradeOf,
  itemMult,
  type Tier,
} from '../../engine';
import { selectDerived, useGame } from '../../game/store';
import { Icon } from '../Icon';
import { TierFrame } from '../TierFrame';
import { tierVar, alpha } from '../format';
import { fxText } from './fxText';

const GRADES: Tier[] = ['common', 'rare', 'ssr', 'mythic'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Artifact and model detail cards. */
export function DetailModal() {
  const detail = useGame((s) => s.detail);
  if (!detail || detail.kind === 'quirk') return null;
  if (detail.kind === 'relic') return <RelicDetail id={detail.id} />;
  return detail.kind === 'node' ? <NodeDetail id={detail.id} /> : <AgentDetail id={detail.id} />;
}

function Frame({ kicker, children }: { kicker: string; children: React.ReactNode }) {
  const close = () => useGame.getState().openDetail(null);
  return (
    <>
      <div className="backdrop" onClick={close} style={{ background: '#0a0807c4' }} />
      <section
        className="slab scroll"
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%,-50%)',
          width: 460,
          maxHeight: 860,
          padding: '22px 26px 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <span className="px" style={{ fontSize: 9, color: 'var(--gold)' }}>
            {kicker}
          </span>
          <button className="close-x" onClick={close} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        {children}
      </section>
    </>
  );
}

function NodeDetail({ id }: { id: string }) {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const { toggleContext, cutFacet } = useGame.getState();
  const n = NODE[id];
  if (!n) return null;
  const owned = !!g.owned[id],
    grade = gradeOf(g, id),
    color = tierVar(grade),
    lv = g.owned[id] || 1,
    mult = owned ? itemMult(g, id) : 1;
  const legacy = owned && NODE[id].age < g.age,
    inCtx = g.context.includes(id),
    full = g.context.length >= d.ctxSlots;
  const S = SETS[n.set],
    st = d.sets.find((x) => x.id === n.set)!;
  const chips = fxText(n.fx, mult);
  return (
    <Frame kicker="ARTIFACT">
      <TierFrame tier={grade} art={n.art} size={112} glyphSize={48} />
      <span style={{ fontSize: 10, letterSpacing: 1.5, color, marginTop: 14 }}>
        {TIER[grade].label.toUpperCase()} · {n.branch.toUpperCase()}
      </span>
      <h3 style={{ fontSize: 20, lineHeight: 1.3, color: 'var(--text)', margin: '8px 0' }}>{n.name}</h3>
      {owned && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <span className="px" style={{ fontSize: 10, color }}>
            LV {lv}
          </span>
          <span style={{ display: 'flex', gap: 4 }}>
            {GRADES.map((t) => (
              <i
                key={t}
                style={{
                  width: 10,
                  height: 10,
                  background: TV[t] <= TV[grade] ? tierVar(t) : 'var(--well)',
                  boxShadow:
                    TV[t] <= TV[grade]
                      ? `0 0 6px ${alpha(tierVar(t), 0.53)}`
                      : 'inset 1px 1px 0 var(--bevel-dark)',
                }}
              />
            ))}
          </span>
          <span style={{ fontSize: 10, color: 'var(--text-sec)' }}>power ×{mult.toFixed(2)}</span>
        </div>
      )}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '6px 8px',
          margin: '6px 0 4px',
        }}
      >
        {chips.map((c) => (
          <span
            key={c}
            className="well"
            style={{ fontSize: 11, padding: '5px 8px', color: 'var(--tier-common, #8ce3bf)' }}
          >
            {c}
          </span>
        ))}
      </div>
      {g.rules >= 14 && (
        <div
          className="well"
          style={{
            width: '100%',
            marginTop: 8,
            padding: '8px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
            textAlign: 'left',
            opacity: TV[grade] >= TV.legendary ? 1 : 0.6,
          }}
        >
          <span className="px" style={{ fontSize: 7, color: tierVar('legendary'), letterSpacing: 1 }}>
            LEGENDARY POWER · {LEGEND[n.branch].name.toUpperCase()}
            {TV[grade] >= TV.legendary ? '' : ' · at Legendary grade'}
          </span>
          <span style={{ fontSize: 10, lineHeight: 1.5, color: 'var(--text-2)' }}>
            {LEGEND[n.branch].text}
          </span>
        </div>
      )}
      {n.blurb && (
        <p
          style={{
            fontSize: 12,
            lineHeight: 1.7,
            color: 'var(--text-sec)',
            fontStyle: 'italic',
            margin: '10px 0 2px',
            maxWidth: 380,
          }}
        >
          {owned ? n.blurb : 'Somewhere in the noise. Keep prompting.'}
        </p>
      )}
      {owned && (
        <div
          className="well"
          style={{
            width: '100%',
            marginTop: 10,
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            textAlign: 'left',
          }}
        >
          <span
            className="px"
            style={{ fontSize: 8, color: 'var(--text-2)', textShadow: '0 2px var(--bevel-dark)' }}
          >
            FACETS
          </span>
          {facetSlots(g, id).map((f) => {
            const pair = FACETS[n.branch][f.slot];
            if (!f.open)
              return (
                <div
                  key={f.slot}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 10,
                    color: 'var(--bevel-light)',
                  }}
                >
                  <Icon name="lock" size={11} />
                  <span>Lv {f.level} · a facet can be cut here</span>
                </div>
              );
            if (f.choice != null) {
              const opt = pair[f.choice];
              return (
                <div
                  key={f.slot}
                  style={{
                    padding: '6px 8px',
                    fontSize: 10,
                    lineHeight: 1.5,
                    color,
                    background: 'var(--bevel-dark)',
                    boxShadow: `inset 2px 0 0 ${color}`,
                  }}
                >
                  ✓ {opt.name} — {opt.text}
                </div>
              );
            }
            return (
              <div key={f.slot} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {pair.map((opt, i) => (
                    <button
                      key={opt.name}
                      onClick={() => cutFacet(id, f.slot, i)}
                      className="hover-gold"
                      style={{
                        flex: 1,
                        padding: '7px 8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                        textAlign: 'left',
                        background: 'var(--bevel-dark)',
                        boxShadow: 'inset 2px 2px 0 #000, inset -1px -1px 0 var(--stone-speck-a)',
                      }}
                    >
                      <span style={{ fontSize: 10, letterSpacing: 0.5, color: 'var(--gold)' }}>
                        {opt.name}
                      </span>
                      <span style={{ fontSize: 10, lineHeight: 1.4, color: 'var(--text-sec)' }}>
                        {opt.text}
                      </span>
                    </button>
                  ))}
                </div>
                <span style={{ fontSize: 9, lineHeight: 1.5, color: 'var(--text-muted)' }}>
                  Lv {f.level} · Permanent. Choose what this stone will mean.
                </span>
              </div>
            );
          })}
        </div>
      )}
      <span style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--text-sec)', marginTop: 4 }}>
        {owned
          ? `Lv ${lv} · copies add levels; a rarer copy upgrades the grade. Effects apply while it sits in context.`
          : 'Not discovered yet.'}
      </span>
      {TIERS.indexOf(grade) < TIERS.length - (g.rules >= 14 ? 2 : 1) && owned && (
        <p style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--text-muted)', marginTop: 6 }}>
          Base {TIER[n.tier].label}. A {TIER[TIERS[TV[grade] + 1]].label} copy would make it{' '}
          {TIER[TIERS[TV[grade] + 1]].label}.
        </p>
      )}
      <div
        className="well"
        style={{
          width: '100%',
          marginTop: 14,
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
          textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon name={S.icon} size={14} color="#b9f26b" />
          <span style={{ fontSize: 10, letterSpacing: 1, color: 'var(--lime)' }}>{S.name.toUpperCase()}</span>
          <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-sec)' }}>
            {st.count}/{st.size} {st.rule === 'owned' ? 'owned' : 'in context'}
            {st.mastered ? ' · mastered' : ''}
          </span>
        </div>
        {S.stages.map((k) => (
          <span
            key={k}
            style={{
              fontSize: 10,
              lineHeight: 1.5,
              color: st.count >= k ? 'var(--gold)' : 'var(--text-sec)',
            }}
          >
            {k} pieces: {S.text[k]}
          </span>
        ))}
      </div>
      {owned && inCtx && (
        <button
          onClick={() => toggleContext(id)}
          style={{
            width: '100%',
            marginTop: 16,
            padding: 12,
            fontSize: 12,
            letterSpacing: 0.5,
            color: 'var(--text)',
            background: 'var(--well)',
          }}
        >
          REMOVE FROM CONTEXT
        </button>
      )}
      {owned && !legacy && !inCtx && !full && (
        <button
          onClick={() => toggleContext(id)}
          style={{
            width: '100%',
            marginTop: 16,
            padding: 12,
            fontSize: 12,
            letterSpacing: 0.5,
            color: 'var(--on-gold)',
            background: 'var(--gold)',
          }}
        >
          ADD TO CONTEXT
        </button>
      )}
      {legacy && (
        <div
          className="well"
          style={{
            width: '100%',
            marginTop: 14,
            padding: '10px 12px',
            fontSize: 10,
            lineHeight: 1.6,
            color: 'var(--text-sec)',
            textAlign: 'left',
          }}
        >
          <span style={{ letterSpacing: 1, color: 'var(--gold)' }}>LEGACY</span> · from an earlier age. It no
          longer sits in context; it pays +1% insight and +1% tokens from the old quarter, forever.
        </div>
      )}
      {owned && !legacy && !inCtx && full && (
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
          <span style={{ fontSize: 10, letterSpacing: 1, color: 'var(--gold)', textAlign: 'left' }}>
            CONTEXT IS FULL · SWAP WITH
          </span>
          {g.context.map((c) => (
            <button
              key={c}
              onClick={() => toggleContext(id, c)}
              className="well hover-gold"
              style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 12px', fontSize: 11 }}
            >
              <span>{NODE[c].name}</span>
              <span style={{ color: 'var(--text-muted)' }}>swap</span>
            </button>
          ))}
        </div>
      )}
    </Frame>
  );
}

function AgentDetail({ id }: { id: string }) {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const { assignSquad, benchAgent } = useGame.getState();
  const a = AGENT[id];
  if (!a || !g.agents[id]) return null;
  const lab = LABS[a.lab],
    color = tierVar(a.tier);
  const deployed = g.squad.includes(id);
  const named = g.squad.filter((x) => g.agents[x]);
  const free = named.length < d.slots;
  return (
    <Frame kicker="MODEL">
      <div
        style={{
          width: 104,
          height: 104,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color,
          background: 'var(--well)',
          boxShadow: `inset 3px 3px 0 var(--bevel-dark),inset -3px -3px 0 ${color},0 0 30px ${alpha(color, 0.33)}`,
        }}
      >
        <span
          style={{
            width: 84,
            height: 84,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            color: '#171411',
            background: lab.color,
          }}
        >
          <Icon name={`model-${a.id}`} size={68} />
          <small style={{ fontSize: 9, fontWeight: 700, lineHeight: 1 }}>{a.size}</small>
        </span>
      </div>
      <span style={{ fontSize: 10, letterSpacing: 1.5, color, marginTop: 14 }}>
        {TIER[a.tier].label.toUpperCase()} · {lab.name.toUpperCase()}
      </span>
      <h3 style={{ fontSize: 20, lineHeight: 1.3, color: 'var(--text)', margin: '8px 0' }}>{a.name}</h3>
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          marginBottom: 12,
          textAlign: 'left',
        }}
      >
        <div
          style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-sec)' }}
        >
          <span>BENCHMARK</span>
          <b style={{ color }}>{a.bench}</b>
        </div>
        <div style={{ position: 'relative', height: 8, background: 'var(--well)' }}>
          <div style={{ height: '100%', width: `${a.bench}%`, background: color }} />
          <i
            style={{
              position: 'absolute',
              left: '65%',
              top: -3,
              width: 1,
              height: 14,
              background: '#8bcaff',
            }}
          />
          <i
            style={{
              position: 'absolute',
              left: '80%',
              top: -3,
              width: 1,
              height: 14,
              background: tierVar('ssr'),
            }}
          />
          <i
            style={{
              position: 'absolute',
              left: '90%',
              top: -3,
              width: 1,
              height: 14,
              background: tierVar('mythic'),
            }}
          />
        </div>
        <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>
          Tier by score: 65 Rare · 80 SSR · 90 Mythic
        </span>
      </div>
      <p style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--text)' }}>“{a.line}”</p>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '6px 8px',
          margin: '14px 0 4px',
        }}
      >
        <span
          className="well"
          style={{ fontSize: 11, padding: '5px 8px', color: 'var(--tier-common, #8ce3bf)' }}
        >
          {a.skillText}
        </span>
        <span
          className="well"
          style={{ fontSize: 11, padding: '5px 8px', color: 'var(--tier-common, #8ce3bf)' }}
        >
          Context window · {a.ctx} slots
        </span>
      </div>
      <span style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--text-sec)', marginTop: 4 }}>
        {deployed
          ? 'Deployed. Samples every prompt with its own odds and skill.'
          : 'On the bench. Deploy it to sample with the squad.'}
      </span>
      {deployed && (
        <button
          onClick={() => benchAgent(id)}
          style={{
            width: '100%',
            marginTop: 16,
            padding: 12,
            fontSize: 12,
            letterSpacing: 0.5,
            color: named.length > 1 ? 'var(--text)' : 'var(--bevel-light)',
            background: 'var(--well)',
          }}
        >
          {named.length > 1 ? 'BENCH' : 'THE LAST ONE WORKING'}
        </button>
      )}
      {!deployed && free && (
        <button
          onClick={() => assignSquad(id, named.length)}
          style={{
            width: '100%',
            marginTop: 16,
            padding: 12,
            fontSize: 12,
            letterSpacing: 0.5,
            color: 'var(--on-gold)',
            background: 'var(--gold)',
          }}
        >
          DEPLOY
        </button>
      )}
      {!deployed && !free && (
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
          <span style={{ fontSize: 10, letterSpacing: 1, color: 'var(--gold)', textAlign: 'left' }}>
            SQUAD IS FULL · REPLACE
          </span>
          {named.map((m, i) => (
            <button
              key={m}
              onClick={() => assignSquad(id, i)}
              className="well hover-gold"
              style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 12px', fontSize: 11 }}
            >
              <span>Replace {AGENT[m].name}</span>
              <span style={{ color: 'var(--text-muted)' }}>{cap(AGENT[m].tier)}</span>
            </button>
          ))}
        </div>
      )}
    </Frame>
  );
}

/** An anachronism: from no era, always on, never in context. */
function RelicDetail({ id }: { id: string }) {
  const rl = RELIC[id];
  if (!rl) return null;
  const color = tierVar('mythic');
  return (
    <Frame kicker="ANACHRONISM">
      <TierFrame tier="mythic" art={rl.art} size={112} glyphSize={48} />
      <span style={{ fontSize: 10, letterSpacing: 1.5, color, marginTop: 18 }}>MYTHIC · NOT FROM HERE</span>
      <h3 style={{ fontSize: 20, lineHeight: 1.3, color: 'var(--text)', margin: '8px 0' }}>{rl.name}</h3>
      <span
        className="well"
        style={{ fontSize: 11, padding: '6px 10px', color: 'var(--tier-common, #8ce3bf)' }}
      >
        {rl.text}
      </span>
      <p
        style={{
          fontSize: 12,
          lineHeight: 1.7,
          color: 'var(--text-sec)',
          fontStyle: 'italic',
          margin: '12px 0 2px',
          maxWidth: 380,
        }}
      >
        {rl.blurb}
      </p>
      <span style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--text-muted)', marginTop: 8 }}>
        Always on. Needs no context slot. Comes with you across every crossing.
      </span>
    </Frame>
  );
}
