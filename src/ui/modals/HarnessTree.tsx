import {
  BRANCHES,
  DUOS,
  KEYSTONE_DRAWBACK,
  PATHS,
  pointBudget,
  pointsLeft,
  QUANT,
  QUANT_IDS,
  TNODE,
  TREE,
  TREE_ADJ,
  TREE_EDGES,
  branchPoints,
  nodeCost,
  nodeStatus,
  treePoints,
  type TreeNode,
} from '../../engine';
import { buildName } from '../../game/build';
import { selectDerived, selectHud, useGame } from '../../game/store';
import { previewNode } from './treePreview';
import { alpha, amt, branchVar } from '../format';
import { Icon } from '../Icon';
import type React from 'react';
import { fxText } from './fxText';

const nodeColor = (n: TreeNode): string =>
  n.br === 'bridge' ? 'var(--text-sec)' : n.br ? branchVar(n.br) : 'var(--gold)';
/** Prototype sizes: the core is the biggest square, minors the smallest. */
const SIZES: Record<TreeNode['type'], number> = { core: 52, minor: 26, notable: 38, keystone: 44 };
const CX = 500,
  CY = 410;
/** Where a path's label sits: on the side away from the branch spine, so it never crosses the tree. */
const pathLabelStyle = (n: TreeNode): React.CSSProperties => {
  const B = n.br && n.br !== 'bridge' ? BRANCHES[n.br] : null;
  if (!B) return {};
  const vertical = B.ang === -90 || B.ang === 90;
  if (vertical) {
    const left = n.x < 0;
    return left
      ? { right: 1000 - (CX + n.x) + 26, top: CY + n.y, transform: 'translateY(-50%)' }
      : { left: CX + n.x + 26, top: CY + n.y, transform: 'translateY(-50%)' };
  }
  const up = n.y < 0;
  return { left: CX + n.x, top: CY + n.y + (up ? -32 : 32), transform: 'translate(-50%,-50%)' };
};

/** The Harness skill tree: core, four branches, four bridges, and a side panel for the selected node. */
export function HarnessTree() {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const hud = useGame(selectHud);
  const sel = useGame((s) => s.treeSel) ?? 'core';
  const { closeAll, selectTree, buyNode, setQuant, rewire } = useGame.getState();
  const armed = useGame((s) => s.rewireArmed);
  const owned = (id: string) => (g.tree[id] ?? 0) > 0;
  const pts = treePoints(g),
    budget = pointBudget(g),
    left = pointsLeft(g);
  const node = TNODE[sel],
    ns = nodeStatus(g, sel),
    cost = nodeCost(g, sel),
    color = nodeColor(node);
  const kicker = node.path
    ? `PATH · ${PATHS[node.path].name.toUpperCase()}`
    : node.type === 'keystone'
      ? 'KEYSTONE'
      : node.br === 'bridge'
        ? 'BRIDGE'
        : node.br
          ? BRANCHES[node.br].name.toUpperCase()
          : 'CORE';
  const reqs: { text: string; ok: boolean }[] = [];
  const neighbours = [...(TREE_ADJ[node.id] ?? [])];
  if (node.gate.ch)
    reqs.push({
      text: ns.chOk === false ? 'Needs a later chapter.' : 'Chapter reached.',
      ok: ns.chOk !== false,
    });
  if (node.gate.pts && node.br && node.br !== 'bridge')
    reqs.push({
      text: `${branchPoints(g, node.br)}/${node.gate.pts} points in ${BRANCHES[node.br].name}`,
      ok: ns.ptsOk !== false,
    });
  if (ns.st === 'locked')
    reqs.push({
      text: `Learn a connected node first: ${neighbours.map((x) => TNODE[x].name).join(' or ')}.`,
      ok: false,
    });
  else if (node.id !== 'core' && ns.rk === 0)
    reqs.push({
      text: `Connected to ${neighbours
        .filter((x) => owned(x))
        .map((x) => TNODE[x].name)
        .join(', ')}.`,
      ok: true,
    });
  if (ns.st === 'budget')
    reqs.push({
      text: `No points left (${pts}/${budget}). Chapters, mastered sets and the next age add more; Rewire gives them back.`,
      ok: false,
    });
  if (ns.st === 'excluded')
    reqs.push({
      text: `You chose the other path (${TNODE[node.gate.exclusive!].name}). Rewire to change.`,
      ok: false,
    });
  else if (node.gate.exclusive)
    reqs.push({ text: `Choosing this locks ${TNODE[node.gate.exclusive].name}.`, ok: true });
  const preview = previewNode(g, sel);
  const build = buildName(g);
  const affordable = g.compute >= cost && !g.review;
  const canBuy = ns.st === 'open' && affordable;
  const btnText = ns.st === 'max' ? 'MAXED' : `${ns.rk > 0 ? 'RANK UP' : 'LEARN'} · ${amt(cost, hud)}`;
  return (
    <>
      <div className="backdrop" onClick={closeAll} style={{ background: '#030715d9' }} />
      <section
        style={{
          position: 'absolute',
          left: 40,
          right: 40,
          top: 30,
          bottom: 30,
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) 340px',
          backgroundColor: 'var(--stone)',
          backgroundImage:
            'radial-gradient(var(--stone) 1px,transparent 1.5px),radial-gradient(var(--stone-speck-b) 1px,transparent 1.5px)',
          backgroundSize: '7px 7px,11px 11px',
          boxShadow:
            'inset 4px 4px 0 var(--bevel-light),inset -4px -4px 0 var(--bevel-dark),0 24px 90px #0009',
        }}
      >
        <div className="harness-board" style={{ position: 'relative', minWidth: 0, overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              left: 22,
              top: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
              zIndex: 1,
            }}
          >
            <span
              className="px"
              style={{ fontSize: 13, color: 'var(--gold)', textShadow: '0 2px var(--bevel-dark)' }}
            >
              HARNESS
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-sec)' }}>
              {pts} point{pts === 1 ? '' : 's'} learned · prices +{(pts * 2.5).toFixed(1)}%
              {Number.isFinite(budget) ? (
                <>
                  {' · '}
                  <b style={{ fontWeight: 400, color: left ? 'var(--gold)' : 'var(--bad)' }}>
                    {left} of {budget} left
                  </b>
                </>
              ) : null}
            </span>
          </div>
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 1000,
              height: 820,
              margin: '-397px 0 0 -500px',
              transform: 'scale(.91)',
            }}
          >
            <svg
              width={1000}
              height={820}
              style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}
            >
              {TREE_EDGES.map(([a, b]) => {
                const A = TNODE[a],
                  B = TNODE[b],
                  oa = owned(a),
                  ob = owned(b),
                  c = nodeColor(B.br === 'bridge' ? A : B),
                  half = (oa && nodeStatus(g, b).st === 'open') || (ob && nodeStatus(g, a).st === 'open');
                return (
                  <line
                    key={`${a}-${b}`}
                    x1={CX + A.x}
                    y1={CY + A.y}
                    x2={CX + B.x}
                    y2={CY + B.y}
                    stroke={oa && ob ? c : half ? alpha('var(--gold)', 0.6) : 'var(--bevel-light)'}
                    strokeWidth={oa && ob ? 3 : 2}
                    strokeDasharray={oa && ob ? undefined : half ? '6 4' : '3 6'}
                  />
                );
              })}
            </svg>
            {(Object.keys(BRANCHES) as (keyof typeof BRANCHES)[]).map((k) => {
              const B = BRANCHES[k],
                a = (B.ang * Math.PI) / 180;
              return (
                <div
                  key={k}
                  style={{
                    position: 'absolute',
                    left: CX + Math.cos(a) * 190 + Math.sin(a) * 200,
                    top: CY + Math.sin(a) * 190 - Math.cos(a) * 200,
                    transform: 'translate(-50%,-50%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    textAlign: 'center',
                    pointerEvents: 'none',
                  }}
                >
                  <span className="px" style={{ fontSize: 10, color: B.color }}>
                    {B.name.toUpperCase()}
                  </span>
                  <span style={{ fontSize: 10, color: '#b3a897', whiteSpace: 'nowrap' }}>
                    {B.thesis} · {branchPoints(g, k)} pts
                  </span>
                </div>
              );
            })}
            {TREE.filter((n) => n.path && n.type === 'notable').map((n) => {
              const chosen = owned(n.id),
                excluded = nodeStatus(g, n.id).st === 'excluded';
              return (
                <div
                  key={`pl-${n.id}`}
                  className="px"
                  style={{
                    position: 'absolute',
                    fontSize: 7,
                    letterSpacing: 0.5,
                    lineHeight: 1.4,
                    color: chosen
                      ? nodeColor(n)
                      : excluded
                        ? 'var(--stone-speck-a)'
                        : 'var(--btn-bevel-light)',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                    ...pathLabelStyle(n),
                  }}
                >
                  {PATHS[n.path!].name.toUpperCase()}
                </div>
              );
            })}
            {TREE.map((n) => {
              const st = nodeStatus(g, n.id),
                c = nodeColor(n),
                sz = SIZES[n.type],
                isOwned = st.rk > 0,
                aff = st.st === 'open' && g.compute >= nodeCost(g, n.id),
                isKey = n.type === 'keystone',
                selected = n.id === sel;
              let bg = 'var(--well)',
                border = 'var(--bevel-light)',
                bs = 'solid',
                color = 'var(--text-muted)',
                op = 1,
                shadow = 'none';
              if (isOwned) {
                bg = `color-mix(in srgb, ${c} ${st.st === 'max' ? 42 : 24}%,var(--well))`;
                border = c;
                color = st.st === 'max' ? 'var(--text)' : c;
                op = 1;
                shadow = `0 0 14px ${alpha(c, 0.33)}`;
              } else if (st.st === 'open') {
                bg = 'var(--well)';
                border = aff ? 'var(--gold)' : 'var(--btn-bevel-light)';
                bs = 'dashed';
                color = 'var(--text-2)';
                op = 1;
                shadow = aff ? `0 0 16px ${alpha('var(--gold)', 0.53)}` : 'none';
              } else if (st.st === 'budget') {
                bg = 'var(--well)';
                border = 'var(--btn-bevel-light)';
                bs = 'dashed';
                color = 'var(--text-sec)';
                op = 0.9;
              } else if (st.st === 'gated') {
                border = 'var(--bevel-light)';
                bs = 'dotted';
                color = 'var(--btn-bevel-light)';
                op = 0.85;
              } else if (st.st === 'excluded') op = 0.35;
              if (selected) shadow = (shadow === 'none' ? '' : shadow + ',') + '0 0 0 3px var(--text)';
              const showRank = n.max > 1 && (isOwned || st.st === 'open');
              return (
                <button
                  key={n.id}
                  data-tnode={n.id}
                  aria-label={n.name}
                  aria-pressed={selected}
                  onClick={() => selectTree(n.id)}
                  title={
                    st.st === 'excluded' ? `${n.name} · the other path was chosen` : `${n.name} · ${n.text}`
                  }
                  style={{
                    position: 'absolute',
                    left: CX + n.x - sz / 2,
                    top: CY + n.y - sz / 2,
                    width: sz,
                    height: sz,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color,
                    background: bg,
                    border: `${n.type === 'minor' ? 2 : 3}px ${bs} ${border}`,
                    borderRadius: n.type === 'core' ? '50%' : 2,
                    transform: isKey ? 'rotate(45deg)' : undefined,
                    boxShadow: shadow,
                    opacity: op,
                  }}
                >
                  <Icon
                    name={n.ic}
                    size={n.type === 'minor' ? 12 : n.type === 'core' ? 26 : 20}
                    style={{ transform: isKey ? 'rotate(-45deg)' : undefined }}
                  />
                  {showRank && (
                    <span
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '100%',
                        marginTop: 5,
                        transform: `translateX(-50%)${isKey ? ' rotate(-45deg)' : ''}`,
                        fontSize: 10,
                        lineHeight: 1,
                        color: isOwned ? c : '#b3a897',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {st.rk}/{n.max}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <aside
          className="scroll"
          style={{
            padding: '22px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            borderLeft: '2px solid var(--bevel-dark)',
            boxShadow: 'inset 2px 0 0 var(--stone-speck-a)',
            minHeight: 0,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, letterSpacing: 1.5, color }}>{kicker}</span>
            <button className="close-x" onClick={closeAll} aria-label="Close harness">
              <Icon name="close" size={18} />
            </button>
          </div>
          <h3 className="px" style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--text)', fontWeight: 400 }}>
            {node.name}
          </h3>
          <div style={{ display: 'flex', gap: 4 }}>
            {Array.from({ length: node.max }, (_, i) => (
              <i
                key={i}
                style={{ width: 16, height: 6, background: i < ns.rk ? color : 'var(--bevel-dark)' }}
              />
            ))}
          </div>
          <p style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--text-2)' }}>{node.text}</p>
          {KEYSTONE_DRAWBACK[node.id] && (
            <div
              className="well"
              style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}
            >
              <span style={{ fontSize: 11, lineHeight: 1.5, color: 'var(--tier-common, #8ce3bf)' }}>
                + {KEYSTONE_DRAWBACK[node.id].gain}
              </span>
              <span style={{ fontSize: 11, lineHeight: 1.5, color: 'var(--bad)' }}>
                − {KEYSTONE_DRAWBACK[node.id].cost}
              </span>
              {DUOS.filter((x) => x.keys.includes(node.id)).map((x) => {
                const other = x.keys.find((k) => k !== node.id)!,
                  on = x.keys.every((k) => owned(k));
                return (
                  <span
                    key={x.id}
                    style={{ fontSize: 11, lineHeight: 1.5, color: on ? 'var(--gold)' : 'var(--text-muted)' }}
                  >
                    {on ? '★' : '○'} {x.name} with {TNODE[other].name}: {x.text}
                  </span>
                );
              })}
            </div>
          )}
          {ns.rk > 0 && node.id !== 'core' && (
            <p style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--tier-common, #8ce3bf)' }}>
              Now: {fxText(node.fx, ns.rk).join(' · ') || 'learned'}
            </p>
          )}
          {reqs.map((r, i) => (
            <span
              key={i}
              style={{
                fontSize: 11,
                lineHeight: 1.5,
                color: r.ok ? 'var(--tier-common, #8ce3bf)' : 'var(--bad)',
              }}
            >
              {r.text}
            </span>
          ))}
          {preview && ns.st !== 'max' && (
            <div
              className="well"
              style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}
            >
              <span style={{ fontSize: 10, letterSpacing: 1, color: 'var(--text-sec)' }}>
                IF LEARNED · NEXT 10 PULLS
              </span>
              {preview.map((r) => (
                <div
                  key={r.label}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 11,
                    color: 'var(--text-2)',
                  }}
                >
                  <span>{r.label}</span>
                  <span>
                    <b style={{ fontWeight: 400, color: 'var(--text-muted)' }}>{r.before}</b> →{' '}
                    <b
                      style={{
                        fontWeight: 400,
                        color: r.good ? 'var(--tier-common, #8ce3bf)' : 'var(--bad)',
                      }}
                    >
                      {r.after}
                    </b>
                  </span>
                </div>
              ))}
            </div>
          )}
          {node.id !== 'core' && (
            <button
              onClick={() => canBuy && buyNode(node.id)}
              style={{
                padding: '12px 8px',
                fontSize: 12,
                letterSpacing: 0.5,
                color: canBuy ? 'var(--bevel-dark)' : 'var(--text-muted)',
                background: canBuy ? 'var(--gold)' : 'var(--stone-speck-a)',
                boxShadow: 'inset 2px 2px 0 #fff0ad66,inset -2px -2px 0 #00000055',
                cursor: canBuy ? 'pointer' : 'default',
              }}
            >
              {btnText}
            </button>
          )}
          {hud.quant && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 11,
                color: 'var(--text-2)',
                marginTop: 4,
              }}
            >
              <span style={{ letterSpacing: 1 }}>PRECISION</span>
              <div style={{ display: 'flex', gap: 3 }}>
                {QUANT_IDS.map((q) => {
                  const on = d.quant === q,
                    un = d.unlocked[q];
                  return (
                    <button
                      key={q}
                      onClick={() => un && setQuant(q)}
                      title={`${QUANT[q].cost}× cost · +${Math.round(QUANT[q].slop * 100)}% slop`}
                      style={{
                        padding: '5px 9px',
                        fontSize: 11,
                        color: on ? 'var(--on-gold)' : un ? 'var(--text)' : 'var(--bevel-light)',
                        background: on ? 'var(--gold)' : 'var(--well)',
                        cursor: un ? 'pointer' : 'default',
                      }}
                    >
                      {q}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {pts > 0 && (
            <div className="well" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 11, letterSpacing: 1, color: 'var(--text-sec)' }}>REWIRE</span>
              <span style={{ fontSize: 11, lineHeight: 1.5, color: 'var(--text-muted)' }}>
                Forget every node and get {amt(Math.round(g.treeSpent * 0.8), hud)} back (80% of what you
                spent).
              </span>
              <button
                onClick={rewire}
                style={{
                  padding: '8px 10px',
                  fontSize: 12,
                  letterSpacing: 0.5,
                  color: armed ? 'var(--on-gold)' : 'var(--bad)',
                  background: armed ? 'var(--bad)' : 'var(--stone)',
                  boxShadow: 'inset 2px 2px 0 var(--bevel-dark)',
                }}
              >
                {armed ? 'CLICK AGAIN TO CONFIRM' : `REWIRE · ${pts} point${pts === 1 ? '' : 's'}`}
              </button>
            </div>
          )}
          <div className="well" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontSize: 11, letterSpacing: 1, color: 'var(--text-sec)' }}>RECIPES</span>
            {DUOS.map((x) => {
              const on = x.keys.every((k) => owned(k));
              return (
                <span
                  key={x.id}
                  style={{ fontSize: 11, lineHeight: 1.5, color: on ? 'var(--gold)' : 'var(--text-muted)' }}
                >
                  {on ? '★' : '○'} {x.name} · {x.keys.map((k) => TNODE[k].name).join(' + ')}
                </span>
              );
            })}
          </div>
          <div className="well" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontSize: 11, letterSpacing: 1, color: 'var(--text-sec)' }}>
              YOUR BUILD
              {build ? <b style={{ fontWeight: 400, color: 'var(--gold)' }}> · {build.toUpperCase()}</b> : ''}
            </span>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '3px 10px',
                fontSize: 11,
                lineHeight: 1.5,
                color: 'var(--text-2)',
              }}
            >
              <span>slop tilt</span>
              <b style={{ fontWeight: 400, color: 'var(--text)' }}>−{Math.round(d.tilt * 100)}%</b>
              <span>verifier</span>
              <b style={{ fontWeight: 400, color: 'var(--text)' }}>{Math.round(d.catchRate * 100)}%</b>
              <span>rare+ weight</span>
              <b style={{ fontWeight: 400, color: 'var(--text)' }}>×{(1 + d.luck).toFixed(2)}</b>
              <span>pull cost</span>
              <b style={{ fontWeight: 400, color: 'var(--text)' }}>{amt(d.passCost, hud)}</b>
              <span>squad · context</span>
              <b style={{ fontWeight: 400, color: 'var(--text)' }}>
                {d.slots} · {d.ctxSlots}
              </b>
              <span>insight</span>
              <b style={{ fontWeight: 400, color: 'var(--text)' }}>×{d.insightMult.toFixed(2)}</b>
              {d.autoUnlocked && (
                <>
                  <span>auto every</span>
                  <b style={{ fontWeight: 400, color: 'var(--text)' }}>{d.autoInterval.toFixed(1)}s</b>
                </>
              )}
            </div>
            {TREE.filter((n) => n.path && n.type === 'notable' && (g.tree[n.id] ?? 0) > 0).length > 0 && (
              <span style={{ fontSize: 11, color: 'var(--gold)' }}>
                Paths:{' '}
                {TREE.filter((n) => n.path && n.type === 'notable' && (g.tree[n.id] ?? 0) > 0)
                  .map((n) => PATHS[n.path!].name)
                  .join(' · ')}
              </span>
            )}
          </div>
          <div
            style={{
              marginTop: 'auto',
              paddingTop: 12,
              borderTop: '2px solid var(--bevel-dark)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              fontSize: 11,
              lineHeight: 1.5,
              color: 'var(--text-muted)',
            }}
          >
            <span>
              <b style={{ color: 'var(--text)', fontWeight: 400 }}>Small squares</b> scale numbers, up to 5
              ranks.
            </span>
            <span>
              <b style={{ color: 'var(--text)', fontWeight: 400 }}>Large squares</b> add effects.
            </span>
            <span>
              <b style={{ color: 'var(--text)', fontWeight: 400 }}>Diamonds</b> are keystones: whole new
              features.
            </span>
            <span>
              Learn next to anything you own. Some nodes wait for a later chapter. Every point makes the next
              2.5% pricier.
            </span>
          </div>
        </aside>
      </section>
    </>
  );
}
