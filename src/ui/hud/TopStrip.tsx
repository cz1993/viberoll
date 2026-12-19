import { AGES, DEBT_NAMES, EVENT, NODES, chaptersFor, eraProgress } from '../../engine';
import { CHAPTER_MOODS } from '../../game/copy';
import { selectDerived, selectHud, useGame } from '../../game/store';
import { useAppear } from './useAppear';
import { alpha, fmtC, secs, tierVar } from '../format';
import { Icon } from '../Icon';
import { Counter } from '../Counter';
import { Wordmark } from '../art/Wordmark';

import { motionOff } from '../anim';
import { debtColor } from '../format';

/** Seed line and the CODEX button (top-left). */
export function SeedLine() {
  const g = useGame((s) => s.g);
  const seed = g.seedPrompt;
  const d = useGame(selectDerived);
  const codex = useGame(selectHud).codex;
  const freshCodex = useAppear('codex', codex);
  return (
    <div className="world-name">
      <Wordmark />
      <span className="seed-line" title={seed}>
        <Icon name="terminal" size={17} />
        <b>{seed}</b>
      </span>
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
          <Icon name="book-open" size={15} color="var(--gold)" />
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
      className={`chapter slab${freshCh ? ' rise-in' : ''}`}
      onClick={() => useGame.getState().openPanel('road')}
      title="The road ahead"
    >
      <div className="age-line">
        <Icon name="map" size={16} />
        {AGES[g.age].name} · {ch.n}
        <Icon name="chevron-right" size={16} />
      </div>
      <span className="px chapter-name">{ch.name}</span>
      <div className="chapter-track">
        <span className="bar">
          <i style={{ width: Math.max(2, ep.chFrac * 100) + '%' }} />
        </span>
        <span>{word}</span>
        {ep.omens.map((o) => (
          <i
            className="omen"
            key={o.id}
            style={{
              background: o.met ? tierVar('mythic') : 'transparent',
              borderColor: o.met
                ? tierVar('mythic')
                : o.state === 'stirring'
                  ? tierVar('ssr')
                  : 'var(--bevel-light)',
              borderStyle: o.state === 'sealed' ? 'dashed' : 'solid',
            }}
          />
        ))}
      </div>
    </button>
  );
}

/** Resource plaque (top-right): tokens (pips until Tally marks), insight, debt + stage, sound. */
export function ResourcePlaque() {
  const g = useGame((s) => s.g);
  const sound = useGame((s) => s.sound);
  const reduceMotion = useGame((s) => s.reduceMotion) ?? motionOff();
  const nudged = useGame((s) => s.now - s.nudgeAt < 1000);
  const d = useGame(selectDerived);
  const hud = useGame(selectHud),
    rv = g.review;
  const pips = Math.max(0, Math.min(5, Math.floor(g.compute / Math.max(1, d.passCost))));
  const low = nudged;
  return (
    <div data-hud="res" className="resources slab">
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
                  width: 16,
                  height: 14,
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
            fontSize: 12,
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
            style={{ fontSize: 12, color: 'var(--text-sec)', display: 'flex', gap: 6, alignItems: 'center' }}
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
              fontSize: 12,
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
        aria-label="Reduce motion"
        aria-pressed={reduceMotion}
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
      className="conditions"
      style={{
        position: 'absolute',
        width: 300,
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
              fontSize: 12,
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
          <span style={{ fontSize: 12, color: 'var(--text-sec)', letterSpacing: 1 }}>
            +{chips.length - 3} MORE
          </span>
        </div>
      )}
    </div>
  );
}
