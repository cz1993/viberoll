import { NODE, TIER, TIERS, type Tier } from '../../engine';
import { selectDerived, selectHud, useGame } from '../../game/store';
import { useAppear } from './useAppear';
import { pct, tierVar } from '../format';
import { Icon } from '../Icon';
import { Tally } from '../Tally';

/** The noise bag's word for a tier: its share of the balls left against the odds (rules 14). */
function bagWord(bag: Record<Tier, number>, t: Tier, odds: number, rules: number): string {
  if (rules < 14) return '';
  const total = Object.values(bag).reduce((a, b) => a + b, 0);
  if (total < 20 || odds <= 0) return '';
  const share = bag[t] / total;
  return share < odds * 0.6 ? 'thin' : share > odds * 1.4 ? 'rich' : '';
}
/** Sampler (left): tier rows for tiers already seen, a "???" teaser after the first SSR, the feedback loop, and the recipe hint. */
export function Sampler() {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const hud = useGame(selectHud);
  const fresh = useAppear('sampler', hud.sampler);
  if (!hud.sampler) return null;
  const rows = TIERS.filter((t) => g.seen[t]).map((t: Tier) => ({
    t,
    label: TIER[t].label,
    color: tierVar(t),
    p: d.dist[t],
    // The noise bag (rules 14): a tier drawn often thins, one left alone grows rich.
    bag: bagWord(g.bag, t, d.dist[t], g.rules),
  }));
  const teaser = g.seen.ssr && !g.seen.mythic;
  const hint = d.hints[0],
    att = d.attuning[0];
  const hp = hint ? `${hint.have}/${hint.need}` : '';
  return (
    <aside
      data-hud="sampler"
      className={`slab${fresh ? ' rise-in' : ''}`}
      style={{ position: 'absolute', left: 24, top: 132, width: 248, padding: '16px 18px' }}
    >
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}
      >
        <span className="title">SAMPLER</span>
        <span style={{ fontSize: 10, color: 'var(--text-sec)' }}>what we pull</span>
      </div>
      {rows.map((r) => (
        <div key={r.t} style={{ marginBottom: 10, color: r.color }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
            <i style={{ display: 'block', width: 4, height: 14, background: 'currentColor' }} />
            <span style={{ flex: 1 }}>
              {r.label}
              {r.bag && (
                <small style={{ marginLeft: 6, fontSize: 9, letterSpacing: 1, opacity: 0.8 }}>{r.bag}</small>
              )}
            </span>
            <b style={{ fontWeight: 400, minWidth: 52, textAlign: 'right' }}>{pct(r.p)}</b>
          </div>
          <div className="bar" style={{ margin: '5px 0 0 14px' }}>
            <i style={{ width: `${Math.max(1, r.p * 100)}%`, background: 'currentColor' }} />
          </div>
        </div>
      ))}
      {teaser && (
        <div style={{ marginBottom: 10, color: 'var(--bevel-light)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
            <i style={{ display: 'block', width: 4, height: 14, background: 'currentColor' }} />
            <span style={{ flex: 1 }}>???</span>
            <b style={{ fontWeight: 400, minWidth: 52, textAlign: 'right' }}>?</b>
          </div>
        </div>
      )}
      {d.debtSlop > 0.005 && (
        <p style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--bad)', margin: '-2px 0 6px' }}>
          Debt adds +{(d.debtSlop * 100).toFixed(1)}% slop.
        </p>
      )}
      {att && att.charge > 0 ? (
        <div style={{ marginTop: 6, fontSize: 10, lineHeight: 1.6, color: tierVar('ssr') }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <Icon name="sparkles" size={12} style={{ marginTop: 2 }} />
            <span>Attuning · {Math.round(att.charge * 100)}%. Every sample brings it closer.</span>
          </div>
          <div className="bar" style={{ margin: '6px 0 0 20px', height: 5 }}>
            <i
              style={{ width: `${att.charge * 100}%`, background: tierVar('ssr'), transition: 'width .4s' }}
            />
          </div>
        </div>
      ) : hint ? (
        <div
          style={{
            marginTop: 6,
            fontSize: 10,
            lineHeight: 1.6,
            color: tierVar('ssr'),
            display: 'flex',
            gap: 8,
          }}
        >
          <Icon name="sparkles" size={12} style={{ marginTop: 2 }} />
          <span>
            {hint.missing.every((m) => g.owned[m])
              ? `Something stirs (${hp}). Try ${hint.missing.map((m) => NODE[m].name).join(' + ')} in context.`
              : `Something stirs (${hp}). One piece is still out there.`}
            <span style={{ display: 'inline-flex', gap: 3, marginLeft: 6, verticalAlign: 'middle' }}>
              {Array.from({ length: hint.need }, (_, i) => (
                <i
                  key={i}
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    background: i < hint.have ? tierVar('ssr') : 'transparent',
                    border: '1px solid #ffde86',
                  }}
                />
              ))}
            </span>
          </span>
        </div>
      ) : null}
      <div style={{ marginTop: 10, paddingTop: 10, borderTop: '2px solid var(--well)' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10,
            color: 'var(--text-sec)',
            marginBottom: 7,
          }}
        >
          <span>FEEDBACK LOOP</span>
          <span style={{ color: '#d6c3ee' }}>
            {hud.numbers
              ? `${Math.min(g.pity, d.pityMax)}/${d.pityMax}`
              : g.pity >= d.pityMax * 0.8
                ? 'almost'
                : g.pity >= d.pityMax * 0.4
                  ? 'building'
                  : 'faint'}
          </span>
        </div>
        <Tally
          frac={Math.min(1, g.pity / d.pityMax)}
          strokes={Math.min(20, Math.max(5, Math.round(d.pityMax)))}
          color={tierVar('mythic')}
          height={8}
          title="Feedback loop"
        />
        <p style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--text-sec)', marginTop: 7 }}>
          Every miss sharpens the next prompt.
        </p>
      </div>
    </aside>
  );
}
