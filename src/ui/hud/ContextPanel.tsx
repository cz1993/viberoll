import { useContext } from 'react';
import { CompactLayout } from '../layout';
import { BRANCH_IDS, BRANCHES, NODE, SETS, branchPoints, gradeOf } from '../../engine';
import { buildName } from '../../game/build';
import { selectDerived, selectHud, useGame } from '../../game/store';
import { useAppear } from './useAppear';
import { Icon } from '../Icon';
import { TierFrame } from '../TierFrame';
import { branchVar, tierVar } from '../format';

/** HARNESS button and the Context window (bottom-right): slots, set rows, hint. */
export function ContextPanel() {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const hud = useGame(selectHud);
  const compact = useContext(CompactLayout);
  const freshH = useAppear('harness', hud.harness && !compact);
  const freshC = useAppear('context', hud.context);
  const openTree = TREE_OPEN(g, d);
  const build = buildName(g);
  const slotSize = d.ctxSlots > 7 ? 44 : 48,
    gap = d.ctxSlots > 7 ? 6 : 8;
  const hint = d.hints[0],
    live = d.attuning.some((a) => a.charge > 0);
  const rows = d.sets.filter((s) => s.id !== 'wonders' && s.count >= 2 && s.stage > 0).slice(0, 3);
  return (
    <div className="loadout">
      {hud.harness && !compact && (
        <button
          data-hud="harness"
          data-tut="harness"
          className={`slab-btn${freshH ? ' rise-in' : ''}`}
          onClick={() => useGame.getState().openPanel('harness')}
          style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px' }}
        >
          <Icon name="tools" size={24} color="var(--gold)" />
          <span
            className="px"
            style={{ fontSize: 12, color: 'var(--text)', textShadow: '0 2px var(--bevel-dark)' }}
          >
            HARNESS
          </span>
          {build && (
            <span style={{ fontSize: 9, letterSpacing: 1, color: 'var(--gold)', whiteSpace: 'nowrap' }}>
              {build.toUpperCase()}
            </span>
          )}
          <span style={{ display: 'flex', gap: 12, marginLeft: 'auto', fontSize: 10 }}>
            {BRANCH_IDS.map((b) => (
              <span key={b} style={{ display: 'flex', alignItems: 'center', gap: 5, color: branchVar(b) }}>
                <Icon name={BRANCHES[b].icon} size={13} />
                {branchPoints(g, b)}
              </span>
            ))}
          </span>
          {openTree && (
            <span
              style={{ width: 8, height: 8, background: 'var(--gold)', boxShadow: '0 0 8px var(--gold)' }}
            />
          )}
        </button>
      )}
      {hud.context && (
        <section
          data-hud="context"
          className={`slab${freshC ? ' rise-in' : ''}`}
          style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="title">
              <Icon name="grid-3x2" size={18} /> CONTEXT
            </span>
            <span style={{ fontSize: 10, color: 'var(--gold)', whiteSpace: 'nowrap', flexShrink: 0 }}>
              {g.context.length}/{d.ctxSlots}{' '}
              <small style={{ color: 'var(--text-sec)' }}>
                · {d.ctxSource.short} window{d.ctxSlots > d.ctxBase ? ` +${d.ctxSlots - d.ctxBase}` : ''}
              </small>
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap, rowGap: 12, paddingBottom: 4 }}>
            {Array.from({ length: d.ctxSlots }, (_, i) => {
              const id = g.context[i];
              if (!id)
                return (
                  <button
                    key={i}
                    onClick={() => useGame.getState().openPanel('codex')}
                    title="Empty slot · pick an artifact from the Codex or the world"
                    style={{
                      width: slotSize,
                      height: slotSize,
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--bevel-light)',
                      background: 'var(--well)',
                      boxShadow: 'inset 3px 3px 0 var(--bevel-dark), inset -2px -2px 0 var(--stone-speck-a)',
                    }}
                  >
                    <Icon name="plus" size={14} />
                  </button>
                );
              const n = NODE[id],
                col = tierVar(gradeOf(g, id)),
                S = SETS[n.set],
                st = d.sets.find((x) => x.id === n.set)!,
                lit = st.stage > 0 && st.count >= 2;
              return (
                <button
                  key={id}
                  data-ctx-set={n.set}
                  onClick={() => useGame.getState().openDetail({ kind: 'node', id })}
                  title={`${n.name} · ${S.name}`}
                  style={{
                    position: 'relative',
                    width: slotSize,
                    height: slotSize,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: col,
                  }}
                >
                  <TierFrame tier={gradeOf(g, id)} art={n.art} size={slotSize} glyphSize={24} />
                  {g.owned[id] > 1 && (
                    <span
                      className="px"
                      style={{
                        position: 'absolute',
                        top: 3,
                        right: 4,
                        fontSize: 6,
                        lineHeight: 1,
                        color: col,
                      }}
                    >
                      {g.owned[id]}
                    </span>
                  )}
                  <span style={{ position: 'absolute', left: 3, bottom: 3 }}>
                    <Icon name={S.icon} size={10} color={lit ? 'var(--lime)' : 'var(--bevel-light)'} />
                  </span>
                  {lit && (
                    <span
                      style={{
                        position: 'absolute',
                        left: -2,
                        right: -2,
                        bottom: -7,
                        height: 3,
                        background: 'var(--lime)',
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
          {rows.map((sr) => {
            const S = SETS[sr.id],
              col = sr.mastered ? 'var(--lime)' : 'var(--gold)';
            return (
              <button
                key={sr.id}
                className="well"
                onClick={() => useGame.getState().openPanel('codex', sr.id)}
                title="Open this set in the Codex"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 8px',
                  textAlign: 'left',
                }}
              >
                <Icon name={S.icon} size={13} color={col} />
                <span style={{ fontSize: 10, letterSpacing: 0.5, color: col, whiteSpace: 'nowrap' }}>
                  {S.short}
                </span>
                <span style={{ display: 'flex', flexShrink: 0 }}>
                  {S.pieces.map((p, i) => (
                    <i
                      key={p}
                      style={{
                        width: 7,
                        height: 7,
                        marginRight: S.stages.includes(i + 1) ? 6 : 2,
                        background: g.context.includes(p)
                          ? col
                          : g.owned[p]
                            ? 'var(--bevel-light)'
                            : 'transparent',
                        boxShadow: g.context.includes(p) ? 'none' : 'inset 0 0 0 1px var(--stone-speck-a)',
                      }}
                    />
                  ))}
                </span>
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                    fontSize: 11,
                    color: 'var(--text-sec)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {S.text[S.stages[sr.stage - 1]]}
                </span>
              </button>
            );
          })}
          <div
            style={{
              fontSize: 10,
              lineHeight: 1.4,
              color: live ? tierVar('ssr') : 'var(--text-muted)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {live
              ? 'a resonance is live in the noise'
              : hint
                ? `${hint.have}/${hint.need} toward something`
                : 'Add artifacts here to use their effects.'}
          </div>
        </section>
      )}
    </div>
  );
}
import { TREE, nodeCost, nodeStatus, type Derived, type State } from '../../engine';
/** Something in the tree is open and affordable. */
function TREE_OPEN(g: State, d: Derived): boolean {
  void d;
  return TREE.some((n) => nodeStatus(g, n.id).st === 'open' && g.compute >= nodeCost(g, n.id));
}
