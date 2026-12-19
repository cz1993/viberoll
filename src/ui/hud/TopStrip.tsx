import { AGES, DEBT_NAMES, EVENT, NODES, chaptersFor, eraProgress } from '../../engine';
import { CHAPTER_MOODS } from '../../game/copy';
import { selectDerived, selectHud, useGame } from '../../game/store';
import { useAppear } from './useAppear';
import { alpha, fmtC, secs, tierVar } from '../format';
import { Icon } from '../Icon';
import { Counter } from '../Counter';
import { Tally } from '../Tally';

import { debtColor } from '../format';

/** Seed line and the CODEX button (top-left). */
export function SeedLine() {
  const g = useGame((s) => s.g);
  const seed = g.seedPrompt;
  const d = useGame(selectDerived);
  const codex = useGame(selectHud).codex;
  const freshCodex = useAppear('codex', codex);
  const text = seed.length > 13 ? `${seed.slice(0, 13)}…` : seed;
  return (
    <div
      style={{
        position: 'absolute',
        left: 28,
        top: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        alignItems: 'flex-start',
      }}
    >
      <div
        className="px plate"
        style={{
          fontSize: 12,
          lineHeight: 1.4,
          letterSpacing: 0.5,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        &gt; {text}
        <span
          className="blink"
          style={{
            display: 'inline-block',
            width: 10,
            height: 13,
            background: 'var(--on-world)',
            marginLeft: 4,
          }}
        />
      </div>
      {codex && (
        <button
          data-hud="codex"
          className={`slab-btn${freshCodex ? ' rise-in' : ''}`}
          onClick={() => useGame.getState().openPanel('codex')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            padding: '10px 14px',
            fontSize: 11,
            letterSpacing: 1,
            color: 'var(--text)',
          }}
        >
          <Icon name="chart-bar-big" size={15} color="var(--gold)" />
          CODEX · {d.codexN}/{NODES.filter((n) => n.age === g.age).length}
        </button>
      )}
    </div>
  );
}

/** Chapter plaque (top-centre): name, progress bar without numbers, a mood word and four omen diamonds. */
export function ChapterPlaque() {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const freshCh = useAppear('chapter', d.hud.squad);
  if (!d.hud.squad) return null;
  const ep = eraProgress(g, d),
    ch = chaptersFor(g.age, g.rules)[g.chapterReached];
  const word = ep.next ? CHAPTER_MOODS[Math.min(3, Math.floor(ep.chFrac * 4))] : 'final chapter';
  return (
    <button
      data-hud="chapter"
      className={`slab slab-5${freshCh ? ' rise-in' : ''}`}
      onClick={() => useGame.getState().openPanel('road')}
      title="The road ahead"
      style={{
        position: 'absolute',
        left: '50%',
        top: 22,
        transform: 'translateX(-50%)',
        padding: '12px 22px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
      }}
    >
      <div
        className="px"
        style={{
          fontSize: 12,
          lineHeight: 1.5,
          color: 'var(--gold)',
          textShadow: '0 2px var(--bevel-dark)',
          textTransform: 'uppercase',
          letterSpacing: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {ch.name}
      </div>
      {g.age > 0 && (
        <span style={{ fontSize: 9, letterSpacing: 1.5, color: 'var(--text-muted)', marginTop: -4 }}>
          {AGES[g.age].name.toUpperCase()}
        </span>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Tally frac={ep.chFrac} strokes={15} title="This chapter" />
        <span style={{ fontSize: 9, letterSpacing: 1, color: 'var(--text-sec)', whiteSpace: 'nowrap' }}>
          {word}
        </span>
        <span style={{ display: 'flex', gap: 5, marginLeft: 2 }}>
          {ep.omens.map((o) => (
            <i
              key={o.id}
              style={{
                width: 7,
                height: 7,
                transform: 'rotate(45deg)',
                background: o.met ? tierVar('mythic') : 'transparent',
                border: `1px ${o.state === 'sealed' ? 'dashed' : 'solid'} ${o.met ? tierVar('mythic') : o.state === 'stirring' ? tierVar('ssr') : 'var(--bevel-light)'}`,
              }}
            />
          ))}
        </span>
      </div>
    </button>
  );
}

/** Resource plaque (top-right): tokens (pips until Tally marks), insight, debt + stage, sound. */
export function ResourcePlaque() {
  const g = useGame((s) => s.g);
  const sound = useGame((s) => s.sound);
  const reduceMotion = useGame((s) => s.reduceMotion);
  const nudged = useGame((s) => s.now - s.nudgeAt < 1000);
  const d = useGame(selectDerived);
  const hud = useGame(selectHud),
    rv = g.review;
  const pips = Math.max(0, Math.min(5, Math.floor(g.compute / Math.max(1, d.passCost))));
  const low = nudged;
  return (
    <div
      data-hud="res"
      className="slab slab-5"
      style={{
        position: 'absolute',
        right: 24,
        top: 22,
        display: 'flex',
        alignItems: 'stretch',
        padding: '12px 6px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: 6,
          padding: '0 14px',
          minWidth: 120,
        }}
      >
        {hud.numbers ? (
          <strong
            data-hud="numbers"
            style={{
              fontSize: 19,
              lineHeight: 1,
              color: low ? 'var(--bad)' : 'var(--text)',
              textShadow: '0 2px var(--bevel-dark)',
            }}
          >
            <Counter value={g.compute} format={fmtC} />
          </strong>
        ) : (
          <span style={{ display: 'flex', gap: 4 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <i
                key={i}
                style={{
                  width: 10,
                  height: 10,
                  background: i < pips ? 'var(--gold)' : 'var(--well)',
                  boxShadow:
                    i < pips ? `0 0 6px ${alpha('var(--gold)', 0.53)}` : 'inset 1px 1px 0 var(--bevel-dark)',
                }}
              />
            ))}
          </span>
        )}
        <span
          style={{
            fontSize: 10,
            color: 'var(--text-sec)',
            display: 'flex',
            gap: 6,
            alignItems: 'center',
            whiteSpace: 'nowrap',
          }}
        >
          <Icon name="coins" size={11} color="var(--ember)" />
          {rv
            ? 'paused · code review'
            : hud.numbers
              ? `tokens · ${d.income >= 10 ? Math.round(d.income) : d.income.toFixed(1)}/s`
              : pips >= 5
                ? 'plenty of tokens'
                : pips >= 3
                  ? 'some tokens'
                  : pips >= 1
                    ? 'a few tokens'
                    : 'no tokens'}
        </span>
      </div>
      {hud.numbers && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: 6,
            padding: '0 14px',
            borderLeft: '2px solid var(--well)',
            boxShadow: '-2px 0 0 var(--stone-speck-a)',
          }}
        >
          <strong style={{ fontSize: 19, lineHeight: 1, textShadow: '0 2px var(--bevel-dark)' }}>
            <Counter value={g.insight} format={fmtC} />
          </strong>
          <span
            style={{ fontSize: 10, color: 'var(--text-sec)', display: 'flex', gap: 6, alignItems: 'center' }}
          >
            <Icon name="sparkles" size={11} color={tierVar('mythic')} />
            insight
          </span>
        </div>
      )}
      {hud.debt && (
        <button
          data-hud="debt"
          onClick={() => useGame.getState().openPanel('debt')}
          title="Tech debt from leaked hallucinations"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: 6,
            padding: '0 14px',
            borderLeft: '2px solid var(--well)',
            boxShadow: '-2px 0 0 var(--stone-speck-a)',
            textAlign: 'right',
          }}
        >
          <strong
            style={{
              fontSize: 19,
              lineHeight: 1,
              color: debtColor(d.debtStage),
              textShadow: '0 2px var(--bevel-dark)',
            }}
          >
            <Counter value={hud.numbers ? g.debt : g.quirks.length} format={(n) => `${Math.round(n)}`} />
          </strong>
          <span
            style={{
              fontSize: 10,
              color: 'var(--text-sec)',
              display: 'flex',
              gap: 6,
              alignItems: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            <Icon name="bug" size={11} color={debtColor(d.debtStage)} />
            {g.grounding > 0 && (
              <b
                style={{ fontWeight: 400, color: 'var(--good)' }}
                title="Grounding charges: each swallows one leak"
              >
                ⌁{g.grounding} ·{' '}
              </b>
            )}
            {hud.numbers ? 'debt' : 'hallucinations'} ·{' '}
            <b style={{ fontWeight: 400, color: debtColor(d.debtStage) }}>{DEBT_NAMES[d.debtStage]}</b>
          </span>
        </button>
      )}
      <button
        onClick={() => useGame.getState().toggleSound()}
        aria-label={sound ? 'Mute' : 'Unmute'}
        title={sound ? 'Sound on' : 'Sound off'}
        className="hover-gold"
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '0 10px 0 12px',
          borderLeft: '2px solid var(--well)',
          boxShadow: '-2px 0 0 var(--stone-speck-a)',
          color: 'var(--text-sec)',
        }}
      >
        <Icon name={sound ? 'volume-3' : 'volume-x'} size={18} />
      </button>
      <button
        onClick={() => useGame.getState().toggleMotion()}
        aria-label={reduceMotion ? 'Motion reduced' : 'Reduce motion'}
        title={reduceMotion ? 'Motion reduced · click for full motion' : 'Full motion · click to reduce'}
        className="hover-gold"
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '0 10px 0 8px',
          color: reduceMotion ? 'var(--gold)' : 'var(--text-sec)',
        }}
      >
        <Icon name={reduceMotion ? 'zap-off' : 'zap'} size={16} />
      </button>
    </div>
  );
}

/** Status pills (top strip): timed events, pending review, choices. The 4th pill becomes "+N MORE". */
export function StatusPills() {
  const g = useGame((s) => s.g);
  const chips: { key: string; name: string; color: string; left: number; total: number; icon: string }[] = [];
  for (const e of g.events) {
    const def = EVENT[e.id];
    if (!def?.dur || e.until <= g.clock) continue;
    chips.push({
      key: e.id,
      name: def.name,
      color: def.good ? 'var(--good)' : 'var(--bad)',
      left: e.until - g.clock,
      total: def.dur,
      icon: def.icon,
    });
  }
  if (g.eureka > 0)
    chips.push({
      key: 'eureka',
      name: `Eureka ×${g.eureka}`,
      color: 'var(--good)',
      left: 1,
      total: 1,
      icon: 'lightbulb',
    });
  if (g.review)
    chips.push({
      key: 'review',
      name: 'Code review',
      color: 'var(--good)',
      left: g.review.t0 + g.review.dur - g.clock,
      total: g.review.dur,
      icon: 'check-double',
    });
  if (!chips.length) return null;
  const vis = chips.length > 4 ? chips.slice(0, 3) : chips;
  return (
    <div
      style={{
        position: 'absolute',
        left: 240,
        top: 20,
        width: 340,
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: '6px 8px',
      }}
    >
      {vis.map((c) => (
        <div
          key={c.key}
          className="pill pill-pop"
          title={c.name}
          style={{ boxShadow: `inset 3px 0 0 ${c.color}, inset -2px -2px 0 #000` }}
        >
          <Icon name={c.icon} size={13} color={c.color} />
          <span
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: 10,
              letterSpacing: 0.5,
              color: c.color,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {c.name}
          </span>
          {c.total > 1 && (
            <b className="px" style={{ fontSize: 8, color: c.left < 5 ? 'var(--bad)' : 'var(--text)' }}>
              {secs(c.left)}
            </b>
          )}
          <span
            style={{
              position: 'absolute',
              left: 3,
              right: 0,
              bottom: 0,
              height: 2,
              background: 'var(--well)',
            }}
          >
            <span
              style={{
                display: 'block',
                height: '100%',
                width: `${(c.left / c.total) * 100}%`,
                background: c.color,
                transition: 'width .3s linear',
              }}
            />
          </span>
        </div>
      ))}
      {chips.length > 4 && (
        <div
          className="pill pill-pop"
          style={{ boxShadow: 'inset 3px 0 0 var(--text-sec), inset -2px -2px 0 #000' }}
        >
          <span style={{ fontSize: 10, color: 'var(--text-sec)', letterSpacing: 1 }}>
            +{chips.length - 3} MORE
          </span>
        </div>
      )}
    </div>
  );
}
