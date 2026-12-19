import { BUG_FAMILIES, DEBT_NAMES, DEBT_STAGES, fixCost, reviewCost, reviewDuration } from '../../engine';
import { REVIEW_MULT_14 } from '../../engine/content/mechanics';
import { selectDerived, selectHud, useGame } from '../../game/store';
import { amt, debtColor } from '../format';
import { Icon } from '../Icon';

const DEBT_COLORS = [0, 1, 2, 3, 4].map(debtColor);

/** Tech debt panel: stage, effects, bug sets, the bug list, and Architecture & code review. */
export function DebtPanel() {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const { closeAll, openDetail, startReview } = useGame.getState();
  const color = DEBT_COLORS[d.debtStage] ?? DEBT_COLORS[4];
  const next = DEBT_STAGES[d.debtStage];
  const rc = reviewCost(g),
    canReview = g.quirks.length > 0 && g.compute >= rc && !g.review;
  const hud = useGame(selectHud),
    num = hud.numbers;
  return (
    <>
      <div className="backdrop" onClick={closeAll} />
      <section
        className="slab scroll"
        style={{
          position: 'absolute',
          right: 24,
          top: 96,
          width: 350,
          maxHeight: 780,
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 9,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            className="px"
            style={{ fontSize: 9, color: 'var(--bad)', textShadow: '0 2px var(--bevel-dark)' }}
          >
            TECH DEBT
          </span>
          <span style={{ fontSize: 10, color: 'var(--text-sec)' }}>
            {g.quirks.length} hallucination{g.quirks.length === 1 ? '' : 's'}
          </span>
          <button aria-label="Close debt" className="close-x" onClick={closeAll}>
            <Icon name="close" size={20} />
          </button>
        </div>
        <p style={{ fontSize: 11, lineHeight: 1.6, color }}>
          {DEBT_NAMES[d.debtStage]}
          {num ? ` · debt ${Math.round(g.debt * 10) / 10}` : ''}
          {num && next !== undefined ? ` · next stage at ${next}` : ''}
        </p>
        <p style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--text)' }}>
          Slop +{(d.debtSlop * 100).toFixed(1)}% · costs ×{d.costMult.toFixed(2)} · verifier −
          {Math.round(d.debtCatch * 100)}% · insight −{Math.round(d.confusion * 100)}%. Nothing is lost,
          everything rots.
        </p>
        <p style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--gold)' }}>
          {d.noSpread
            ? 'Earth & Ore: hallucinations can’t spread.'
            : d.debtStage >= 1
              ? 'Hallucinations older than 20 s spread into new ones.'
              : 'Past 10 debt, old hallucinations start to spread.'}
        </p>
        {d.bugSets
          .filter((b) => b.stage >= 2)
          .map((b) => (
            <div
              key={b.id}
              className="well"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 8px',
                fontSize: 10,
                color: 'var(--bad)',
              }}
            >
              <b style={{ fontWeight: 400, flex: 1 }}>
                {BUG_FAMILIES[b.id].name} ×{b.count}
              </b>
              <span>{BUG_FAMILIES[b.id].text[b.stage]}</span>
            </div>
          ))}
        {g.quirks.map((q) => (
          <button
            key={q.id}
            onClick={() => openDetail({ kind: 'quirk', id: q.id })}
            className="hover-gold"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '7px 0',
              borderTop: '2px solid var(--well)',
              textAlign: 'left',
            }}
          >
            <Icon name="bug" size={14} color="var(--bad)" />
            <span style={{ flex: 1, fontSize: 11, lineHeight: 1.4 }}>
              {q.name}
              <small style={{ display: 'block', fontSize: 9, color: 'var(--text-muted)' }}>
                {num ? `+${q.e} debt · ` : ''}age {Math.round(Math.max(0, g.clock - q.born))}s
                {q.regression ? ' · regression' : ''}
              </small>
            </span>
            <span style={{ fontSize: 10, color: 'var(--gold)', whiteSpace: 'nowrap' }}>
              {amt(fixCost(q, g.clock, g.rules), hud)}
            </span>
          </button>
        ))}
        <div
          className="well"
          style={{ marginTop: 4, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}
        >
          <span
            className="px"
            style={{ fontSize: 8, color: 'var(--good)', textShadow: '0 2px var(--bevel-dark)' }}
          >
            ARCHITECTURE &amp; CODE REVIEW
          </span>
          <p style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--text-sec)' }}>
            {g.quirks.length
              ? `Stop everything for ${reviewDuration(g)}s, fix all ${g.quirks.length} hallucination${g.quirks.length === 1 ? '' : 's'} and clear all debt. Costs ${g.rules >= 14 ? REVIEW_MULT_14 : 2}× the one-by-one price.`
              : 'Nothing to review. The world is clean.'}
          </p>
          <button
            onClick={() => canReview && startReview()}
            style={{
              padding: 10,
              fontSize: 11,
              letterSpacing: 0.5,
              color: canReview ? 'var(--on-tier)' : 'var(--text-muted)',
              background: canReview ? 'var(--good)' : 'var(--stone-speck-a)',
              cursor: canReview ? 'pointer' : 'default',
            }}
          >
            {g.quirks.length ? `REVIEW · ${amt(rc, hud)}` : 'NOTHING TO FIX'}
          </button>
        </div>
        <p style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--text-muted)' }}>
          Or slide the squad toward MAINTAIN, or click a bug to fix just that one. Old bugs cost more to fix.
        </p>
      </section>
    </>
  );
}
