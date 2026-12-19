import type { CSSProperties, ReactElement } from 'react';
import { Fox, Traveller } from '../art/Companions';
import {
  AGES,
  META,
  NODES,
  NODE,
  REGIONS,
  SETS,
  SET_ORDER,
  TIER,
  TV,
  WORLD,
  gradeOf,
  metasOfAge,
  type SetId,
} from '../../engine';
import { selectDerived, useGame } from '../../game/store';
import { WorldCanvas } from '../../world/Canvases';
import { hashPh } from '../../world/artifactFx';
import { clusterOf, posOf } from '../../world/pos';
import { RELICS, relicPos } from '../../engine';
import { Icon } from '../Icon';
import { TierFrame } from '../TierFrame';
import { tierVar } from '../format';

const LIME = '#b9f26b';

/** The world behind the HUD, laid out as in the design prototype: the fire's glow, the fog and landmark canvases,
 *  constellation edges and sockets, region and set labels, artifact pins, bug glyphs and the stoke button. */
export function World() {
  const g = useGame((s) => s.g);
  const hidden = useGame((s) => s.hidden);
  const d = useGame(selectDerived);
  const own = (id: string) => !!g.owned[id] && !hidden[id];
  const at = (id: string) => posOf(g, id);
  const isOld = (id: string) => NODE[id].age < g.age;
  const setById = Object.fromEntries(d.sets.map((s) => [s.id, s]));
  const visN = (k: SetId) => SETS[k].pieces.filter(own).length;
  const edges: ReactElement[] = [],
    sockets: ReactElement[] = [],
    clusterLabels: ReactElement[] = [],
    rings: ReactElement[] = [];
  for (const k of SET_ORDER) {
    const Sd = SETS[k],
      st0 = setById[k],
      vn = visN(k);
    if (!vn || !st0) continue;
    const mastered = st0.mastered && vn === st0.size,
      pcs = Sd.pieces,
      col = mastered ? 'var(--lime)' : st0.stage ? 'var(--gold)' : 'var(--text-sec)',
      tip = Sd.stages.map((x) => `(${x}) ${Sd.text[x]}`).join('  '),
      current = Sd.age === g.age;
    if (!Sd.ultimate) {
      const loop = pcs.length > 2 ? pcs.length : 1;
      for (let i = 0; i < loop; i++) {
        const a = pcs[i],
          b = pcs[(i + 1) % pcs.length],
          lit = own(a) && own(b),
          pa = at(a),
          pb = at(b);
        edges.push(
          <line
            key={k + i}
            x1={pa[0]}
            y1={pa[1]}
            x2={pb[0]}
            y2={pb[1]}
            stroke={lit ? (mastered ? LIME : '#ffcf77') : '#a5b3ea'}
            strokeWidth={lit ? 2 : 1.5}
            strokeDasharray={lit ? undefined : '3 5'}
            opacity={current ? 1 : 0.55}
          />,
        );
      }
      if (current) {
        const c = clusterOf(k, g.age),
          below = Math.max(...pcs.map((p) => at(p)[1])) - c[1];
        clusterLabels.push(
          <button
            key={k}
            onClick={() => useGame.getState().openPanel('codex', k)}
            title={tip}
            className="hover-gold"
            data-cluster-label="1"
            style={{
              position: 'absolute',
              left: c[0],
              top: c[1] + below + 21,
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 9,
              letterSpacing: 0.5,
              color: col,
              whiteSpace: 'nowrap',
              textShadow: '0 2px #000',
            }}
          >
            <Icon name={Sd.icon} size={10} />
            {mastered ? `${Sd.name.toUpperCase()} ★` : `${Sd.name.toUpperCase()} ${vn}/${st0.size}`}
          </button>,
        );
      }
    } else if (current) {
      const rx = k === 'wonders' ? WORLD.wrx : WORLD.wrx1,
        ry = k === 'wonders' ? WORLD.wry : WORLD.wry1;
      rings.push(
        <ellipse
          key={k}
          cx={WORLD.cx}
          cy={WORLD.cy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke={mastered ? LIME : '#4a443d'}
          strokeWidth={2}
          strokeDasharray="2 8"
        />,
      );
      clusterLabels.push(
        <button
          key={k}
          onClick={() => useGame.getState().openPanel('codex', k)}
          title={tip}
          className="hover-gold"
          style={{
            position: 'absolute',
            left: WORLD.cx,
            top: WORLD.cy - ry - 34,
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 9,
            letterSpacing: 0.5,
            color: col,
            whiteSpace: 'nowrap',
            textShadow: '0 2px #000',
          }}
        >
          <Icon name={Sd.icon} size={10} />
          {mastered ? `${Sd.short.toUpperCase()} ★` : `${Sd.short.toUpperCase()} ${vn}/${st0.size}`}
        </button>,
      );
    }
    if (current)
      for (const p of pcs)
        if (!own(p)) {
          const pp = at(p);
          sockets.push(
            <span
              key={'so' + p}
              data-socket="1"
              style={{
                position: 'absolute',
                left: pp[0] - 10,
                top: pp[1] - 10,
                width: 20,
                height: 20,
                border: '2px dashed #b6c2edaa',
                background: '#0d14329c',
              }}
            />,
          );
        }
  }
  // Same-family bugs are linked by a dashed red thread.
  const rv = g.review,
    rvi = rv ? Math.floor(((g.clock - rv.t0) / rv.dur) * g.quirks.length) : -1;
  const vis = g.quirks.filter((q) => !hidden[q.id]);
  const byFam: Record<string, typeof vis> = {};
  for (const q of vis) (byFam[q.fam] ??= []).push(q);
  const bugLinks: ReactElement[] = [];
  for (const list of Object.values(byFam))
    for (let i = 1; i < list.length; i++)
      bugLinks.push(
        <line
          key={list[i].id}
          x1={list[i - 1].at[0]}
          y1={list[i - 1].at[1]}
          x2={list[i].at[0]}
          y2={list[i].at[1]}
          stroke="#ff8a80"
          strokeWidth={2}
          strokeDasharray="3 5"
          opacity={0.7}
        />,
      );
  const day = g.chapterReached / Math.max(1, AGES[g.age].chapters.length - 1);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        filter: d.debtStage
          ? `saturate(${1 - d.debtStage * 0.13}) brightness(${1 - d.debtStage * 0.05})`
          : 'none',
        transition: 'filter 1.2s',
      }}
    >
      <div className="island" style={{ '--day': day } as CSSProperties} />
      <WorldCanvas layer="ground" />
      <WorldCanvas layer="fog" />
      <WorldCanvas layer="land" />
      {g.age === 0 && (
        <div className="campers" aria-hidden="true">
          <Traveller />
          {g.squad.includes('ember') && <Fox />}
        </div>
      )}
      <svg
        data-edges="1"
        width={1440}
        height={900}
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
      >
        {rings}
        {edges}
        {bugLinks}
      </svg>
      {sockets}
      {d.metas
        .filter((m) => metasOfAge(g.age).includes(m.id) && META[m.id].sets.some((x) => visN(x as SetId) > 0))
        .map((m) => {
          const R = REGIONS[m.id],
            M = META[m.id];
          return (
            <div
              key={m.id}
              className="px plate"
              data-region="1"
              style={{
                position: 'absolute',
                left: R.x,
                top: R.y,
                transform: R.align === 'right' ? 'translateX(-100%)' : 'none',
                fontSize: 8,
                color: m.full ? 'var(--lime)' : 'var(--on-world)',
                letterSpacing: 1,
                whiteSpace: 'nowrap',
              }}
            >
              {m.full ? `${M.name.toUpperCase()} ★` : `${M.name.toUpperCase()} · ${m.done}/${m.total} SETS`}
            </div>
          );
        })}
      {clusterLabels}
      {NODES.filter((n) => own(n.id) && !isOld(n.id)).map((n) => {
        const [x, y] = at(n.id),
          gr = gradeOf(g, n.id),
          col = tierVar(gr),
          old = isOld(n.id),
          big = TV[gr] >= 3 || !!SETS[n.set]?.ultimate || n.art.startsWith('el:'),
          size = big ? 40 : 32,
          iconSize = big ? 24 : 12,
          lv = g.owned[n.id],
          bob = 2600 + (hashPh(n.id) / 5000) * 1600;
        return (
          <button
            key={n.id}
            aria-label={`${n.name} · Lv ${lv} · ${TIER[gr].label}`}
            data-pin={n.id}
            onClick={() => useGame.getState().openDetail({ kind: 'node', id: n.id })}
            title={`${n.name} · Lv ${lv} · ${TIER[gr].label}`}
            className="pin-bob"
            style={{
              position: 'absolute',
              left: x - size / 2,
              top: y - size / 2,
              width: size,
              height: size,
              opacity: old ? 0.55 : 1,
              animationDuration: `${bob}ms`,
              animationDelay: `-${(hashPh(n.id + 'd') / 5000) * bob}ms`,
            }}
          >
            <span data-pin-inner="1">
              <TierFrame tier={gr} art={n.art} size={size} glyphSize={iconSize} />
            </span>
            {g.context.includes(n.id) && (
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
            {lv > 1 && (
              <span
                className="px"
                style={{
                  position: 'absolute',
                  right: -7,
                  bottom: -6,
                  padding: '2px 3px',
                  fontSize: 6,
                  lineHeight: 1,
                  color: 'var(--on-tier)',
                  background: col,
                }}
              >
                {lv}
              </span>
            )}
          </button>
        );
      })}
      {RELICS.map((rl, i) =>
        g.relics?.[rl.id] ? (
          <button
            key={rl.id}
            aria-label={rl.name}
            data-relic={rl.id}
            onClick={() => useGame.getState().openDetail({ kind: 'relic', id: rl.id })}
            title={`${rl.name} · not from here`}
            className="pin-bob"
            style={{
              position: 'absolute',
              left: relicPos(i)[0] - 16,
              top: relicPos(i)[1] - 16,
              width: 32,
              height: 32,
              animationDuration: `${3000 + i * 230}ms`,
            }}
          >
            <span data-pin-inner="1">
              <TierFrame tier="mythic" art={rl.art} size={32} glyphSize={12} />
            </span>
          </button>
        ) : null,
      )}
      {vis.map((q, i) => (
        <button
          key={q.id}
          aria-label={`Hallucination · ${q.name}`}
          data-quirk={q.id}
          onClick={() => useGame.getState().openDetail({ kind: 'quirk', id: q.id })}
          title={`Hallucination: ${q.name}`}
          style={{
            position: 'absolute',
            left: q.at[0] - 12,
            top: q.at[1] - 12,
            width: 24,
            height: 24,
            opacity: rv && i < rvi ? 0 : 1,
            transition: 'opacity .4s',
          }}
        >
          <span
            data-quirk-inner="1"
            className="quirk-jitter"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#2a1216',
              border: '2px solid #ff8a80',
              color: '#ff8a80',
            }}
          >
            <Icon name="bug" size={14} />
          </span>
        </button>
      ))}
      <button
        data-tut="fire"
        onClick={(e) => {
          if (e.detail) e.currentTarget.blur();
          useGame.getState().stoke();
        }}
        title="Stoke the fire"
        aria-label="Stoke the fire"
        className="hearth-action"
      >
        <span>
          <Icon name="fire" size={17} />
          {d.autoStoke > 0 ? 'Self-stoking' : g.heat >= 6 ? 'Roaring' : 'Stoke fire'}
        </span>
      </button>
    </div>
  );
}
