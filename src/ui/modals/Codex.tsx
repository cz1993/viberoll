import { useEffect, useRef, useState } from 'react';
import {
  AGES,
  META,
  MILESTONES,
  NODE,
  SETS,
  SET_AFFIXES,
  RELICS,
  facetSlots,
  gradeOf,
  metasOfAge,
  nodesOfAge,
  setsOfAge,
  type SetId,
} from '../../engine';
import { selectDerived, useGame } from '../../game/store';
import { Icon } from '../Icon';
import { TierFrame } from '../TierFrame';
import { tierVar } from '../format';

/** Codex: one row per constellation, milestones and meta regions, one age at a time. */
export function Codex() {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const focus = useGame((s) => s.codexFocus);
  const { closeAll, openDetail, chooseAffix } = useGame.getState();
  const [affixOpen, setAffixOpen] = useState<SetId | null>(null);
  const [ageTab, setAgeTab] = useState(g.age);
  const [filter, setFilter] = useState('All sets');
  const age = Math.min(ageTab, g.age);
  const ageNodes = nodesOfAge(age),
    codexN = ageNodes.filter((n) => g.owned[n.id]).length,
    codexPct = codexN / ageNodes.length;
  const visibleSets = setsOfAge(age).filter((k) => {
    const pieces = SETS[k].pieces;
    if (filter === 'In context') return pieces.some((id) => g.context.includes(id));
    if (filter === 'Discovered') return pieces.some((id) => g.owned[id]);
    if (filter === 'Mastered') return d.sets.some((s) => s.id === k && s.mastered);
    return true;
  });
  const showRelics =
    g.rules >= 14 &&
    (filter === 'All sets' || (filter === 'Discovered' && RELICS.some((rl) => g.relics?.[rl.id])));
  const milestones = MILESTONES.map((m, i) => {
    const need = Math.ceil(m.pct * ageNodes.length);
    return { i, ...m, need, got: codexN >= need };
  });
  const metas = metasOfAge(age)
    .map((k) => d.metas.find((m) => m.id === k))
    .filter((m): m is NonNullable<typeof m> => !!m);
  const rows = useRef<Record<string, HTMLDivElement | null>>({});
  useEffect(() => {
    if (focus) rows.current[focus]?.scrollIntoView({ block: 'center' });
  }, [focus]);
  return (
    <>
      <div className="backdrop" onClick={closeAll} style={{ background: '#0a0807d9' }} />
      <section
        className="slab"
        style={{
          position: 'absolute',
          left: 100,
          right: 100,
          top: 36,
          bottom: 36,
          display: 'flex',
          flexDirection: 'column',
          clipPath: 'none',
        }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '16px 24px',
            borderBottom: '2px solid var(--bevel-dark)',
          }}
        >
          <h2
            className="px"
            style={{
              fontSize: 13,
              color: 'var(--gold)',
              textShadow: '0 2px var(--bevel-dark)',
              fontWeight: 400,
            }}
          >
            {AGES[age].codexTitle}
          </h2>
          <span style={{ fontSize: 13, color: 'var(--text-sec)' }}>
            {codexN} / {ageNodes.length} discovered
          </span>
          {g.age > 0 && (
            <div style={{ display: 'flex', gap: 4, marginLeft: 8 }}>
              {AGES.filter((a) => a.id <= g.age).map((a) => (
                <button
                  key={a.id}
                  aria-pressed={age === a.id}
                  onClick={() => {
                    setAgeTab(a.id);
                    setFilter('All sets');
                  }}
                  style={{
                    padding: '5px 9px',
                    fontSize: 11,
                    letterSpacing: 1,
                    color: age === a.id ? 'var(--on-gold)' : 'var(--text-sec)',
                    background: age === a.id ? 'var(--gold)' : 'var(--well)',
                    boxShadow: age === a.id ? 'none' : 'inset 2px 2px 0 var(--bevel-dark)',
                  }}
                >
                  {a.name.toUpperCase()}
                </button>
              ))}
            </div>
          )}
          <div style={{ flex: 1 }} />
          <button className="close-x" onClick={closeAll} aria-label="Close codex" style={{ padding: 6 }}>
            <Icon name="close" size={20} />
          </button>
        </header>
        <div
          style={{
            padding: '14px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            borderBottom: '2px solid var(--bevel-dark)',
          }}
        >
          <div className="well" style={{ position: 'relative', height: 10 }}>
            <div
              style={{
                height: '100%',
                width: `${codexPct * 100}%`,
                background: 'var(--gold)',
                transition: 'width .6s',
              }}
            />
            {milestones.map((m) => (
              <i
                key={m.i}
                style={{
                  position: 'absolute',
                  left: `${m.pct * 100}%`,
                  top: -4,
                  width: 3,
                  height: 18,
                  marginLeft: -2,
                  background: m.got ? 'var(--gold)' : 'var(--text-muted)',
                }}
              />
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0,1fr))', gap: 10 }}>
            {milestones.map((m) => (
              <div
                key={m.i}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  fontSize: 11,
                  lineHeight: 1.4,
                  color: m.got ? 'var(--gold)' : 'var(--text-muted)',
                }}
              >
                <b className="px" style={{ fontSize: 9, fontWeight: 400 }}>
                  {Math.round(MILESTONES[m.i].pct * 100)}%
                </b>
                <span>{m.text}</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {metas.map((m) => (
              <div
                key={m.id}
                className="well"
                title={META[m.id].text}
                style={{
                  padding: '6px 10px',
                  fontSize: 12,
                  color: m.full ? 'var(--lime)' : m.found ? 'var(--text)' : 'var(--text-muted)',
                }}
              >
                {META[m.id].name} · {m.done}/{m.total}
              </div>
            ))}
          </div>
        </div>
        <nav className="codex-filters" aria-label="Filter sets">
          {['All sets', 'Discovered', 'In context', 'Mastered'].map((label) => (
            <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
              {label}
            </button>
          ))}
        </nav>
        <div
          key={age + filter}
          className="scroll"
          style={{
            flex: 1,
            minHeight: 0,
            padding: '4px 24px 20px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {!visibleSets.length && !showRelics && (
            <p className="empty-results" role="status">
              No matching sets in this age yet.
            </p>
          )}
          {visibleSets.map((k) => {
            const S = SETS[k],
              st = d.sets.find((x) => x.id === k)!;
            const found = st.owned > 0;
            const color = st.mastered
              ? 'var(--lime)'
              : st.stage > 0
                ? 'var(--gold)'
                : found
                  ? 'var(--text)'
                  : 'var(--text-muted)';
            const region = S.meta ? META[S.meta].name : 'around the fire';
            return (
              <div
                key={k}
                ref={(el) => {
                  rows.current[k] = el;
                }}
                data-set-row={k}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '250px auto minmax(0,1fr)',
                  gap: 22,
                  alignItems: 'center',
                  padding: '12px 10px',
                  borderBottom: '2px solid var(--well)',
                  background: focus === k ? '#4a443d55' : 'transparent',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color }}>
                    <Icon name={S.icon} size={15} />
                    <span className="px" style={{ fontSize: 10, lineHeight: 1.6 }}>
                      {found ? S.name : '???'}
                    </span>
                    {st.mastered && <span style={{ fontSize: 11, color: 'var(--lime)' }}>★ MASTERED</span>}
                  </div>
                  <span style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--text-muted)' }}>
                    {S.pieces.length} pieces · {region}
                    {st.rule === 'owned' ? ' · counts owned pieces' : ''}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', maxWidth: 510 }}>
                  {S.pieces.map((p) => {
                    const n = NODE[p],
                      own = !!g.owned[p];
                    const c = own ? tierVar(gradeOf(g, p)) : 'var(--stone-speck-a)';
                    return (
                      <button
                        key={p}
                        disabled={!own}
                        aria-label={own ? n.name : 'Undiscovered'}
                        onClick={() => own && openDetail({ kind: 'node', id: p })}
                        title={own ? n.name : 'Undiscovered'}
                        style={{
                          position: 'relative',
                          width: 44,
                          height: 44,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: c,
                          background: own ? 'var(--well)' : 'var(--bevel-dark)',
                          border: own ? 'none' : `2px ${found ? 'dashed' : 'solid'} var(--stone-speck-a)`,
                          cursor: own ? 'pointer' : 'default',
                        }}
                      >
                        {own ? (
                          <TierFrame tier={gradeOf(g, p)} art={n.art} size={44} glyphSize={24} />
                        ) : (
                          <span className="px" style={{ fontSize: 12 }}>
                            ?
                          </span>
                        )}
                        {own && g.owned[p] > 1 && (
                          <span
                            className="px"
                            style={{
                              position: 'absolute',
                              right: -6,
                              bottom: -6,
                              padding: '2px 3px',
                              fontSize: 6,
                              lineHeight: 1,
                              color: 'var(--on-tier)',
                              background: c,
                            }}
                          >
                            {g.owned[p]}
                          </span>
                        )}
                        {own && (
                          <span
                            style={{
                              position: 'absolute',
                              left: 4,
                              bottom: 2,
                              display: 'flex',
                              gap: 2,
                            }}
                          >
                            {facetSlots(g, p)
                              .filter((f) => f.open)
                              .map((f) => (
                                <i
                                  key={f.slot}
                                  title={f.choice != null ? 'Facet cut' : 'A facet can be cut'}
                                  style={{
                                    width: 3,
                                    height: 3,
                                    background: f.choice != null ? 'var(--gold)' : 'transparent',
                                    boxShadow: 'inset 0 0 0 1px var(--gold)',
                                  }}
                                />
                              ))}
                          </span>
                        )}
                        {own && g.context.includes(p) && (
                          <span
                            style={{
                              position: 'absolute',
                              top: -4,
                              left: -4,
                              width: 7,
                              height: 7,
                              background: 'var(--gold)',
                            }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {S.stages.map((n) => (
                    <span
                      key={n}
                      style={{
                        fontSize: 12,
                        lineHeight: 1.45,
                        color:
                          st.count >= n
                            ? st.mastered
                              ? 'var(--lime)'
                              : 'var(--gold)'
                            : found
                              ? 'var(--text-sec)'
                              : 'var(--text-muted)',
                      }}
                    >
                      {n} pieces: {S.text[n]}
                    </span>
                  ))}
                  {st.mastered ? (
                    <span style={{ fontSize: 12, color: 'var(--lime)' }}>
                      Mastered: +5% insight, forever.
                    </span>
                  ) : found ? (
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Find every piece: +5% insight, forever.
                    </span>
                  ) : null}
                  {st.mastered && g.affixes[k] != null && (
                    <span style={{ fontSize: 12, lineHeight: 1.45, color: 'var(--lime)' }}>
                      AFFIX · {SET_AFFIXES[k][g.affixes[k]!].name} — {SET_AFFIXES[k][g.affixes[k]!].text}
                    </span>
                  )}
                  {st.mastered && g.affixes[k] == null && affixOpen !== k && (
                    <button
                      onClick={() => setAffixOpen(k)}
                      style={{
                        alignSelf: 'flex-start',
                        marginTop: 2,
                        padding: '4px 8px',
                        fontSize: 11,
                        letterSpacing: 1,
                        color: 'var(--on-tier)',
                        background: 'var(--lime)',
                      }}
                    >
                      CHOOSE AFFIX
                    </button>
                  )}
                  {st.mastered && g.affixes[k] == null && affixOpen === k && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                      {SET_AFFIXES[k].map((opt, i) => (
                        <button
                          key={opt.name}
                          onClick={() => {
                            chooseAffix(k, i);
                            setAffixOpen(null);
                          }}
                          className="well"
                          style={{
                            flex: 1,
                            padding: '6px 8px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 3,
                            textAlign: 'left',
                            boxShadow: 'inset 0 0 0 1px #b9f26b, inset 2px 2px 0 var(--bevel-dark)',
                          }}
                        >
                          <span style={{ fontSize: 12, color: 'var(--lime)' }}>{opt.name}</span>
                          <span style={{ fontSize: 11, lineHeight: 1.4, color: 'var(--text-sec)' }}>
                            {opt.text}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {showRelics && (
            <div
              data-set-row="relics"
              style={{
                display: 'grid',
                gridTemplateColumns: '250px auto minmax(0,1fr)',
                gap: 22,
                alignItems: 'center',
                padding: '12px 10px',
                borderBottom: '2px solid var(--well)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: tierVar('mythic') }}>
                  <Icon name="sparkles" size={15} />
                  <span className="px" style={{ fontSize: 10, lineHeight: 1.6 }}>
                    ANACHRONISMS
                  </span>
                </div>
                <span style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--text-muted)' }}>
                  {Object.keys(g.relics ?? {}).length}/{RELICS.length} found · from no era · always on
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', maxWidth: 510 }}>
                {RELICS.map((rl) => {
                  const own = !!g.relics?.[rl.id];
                  return (
                    <button
                      key={rl.id}
                      onClick={() => own && openDetail({ kind: 'relic', id: rl.id })}
                      title={own ? rl.name : 'Not from here · not found'}
                      style={{
                        position: 'relative',
                        width: 44,
                        height: 44,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: own ? tierVar('mythic') : 'var(--text-muted)',
                        background: 'var(--well)',
                        border: own ? 'none' : '2px dashed var(--text-muted)',
                        margin: 4,
                      }}
                    >
                      <span style={{ display: 'flex' }}>
                        {own ? (
                          <TierFrame tier="mythic" art={rl.art} size={44} glyphSize={24} />
                        ) : (
                          <span className="px" style={{ fontSize: 12 }}>
                            ?
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {RELICS.filter((rl) => g.relics?.[rl.id]).map((rl) => (
                  <span key={rl.id} style={{ fontSize: 12, lineHeight: 1.45, color: tierVar('mythic') }}>
                    {rl.name} · {rl.text}
                  </span>
                ))}
                {!Object.keys(g.relics ?? {}).length && (
                  <span style={{ fontSize: 12, lineHeight: 1.45, color: 'var(--text-muted)' }}>
                    Things that should not be here, sometimes are.
                  </span>
                )}
              </div>
            </div>
          )}
          <p style={{ padding: '18px 10px', fontSize: 13, color: 'var(--text-muted)' }}>
            More constellations hide in the noise.
          </p>
        </div>
      </section>
    </>
  );
}
