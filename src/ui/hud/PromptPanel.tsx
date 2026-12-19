import { useContext } from 'react';
import { CompactLayout } from '../layout';
import { BUDGETS, BUG_FAMILIES, EVENT, QUANT, QUANT_IDS, TIER, type Target } from '../../engine';
import { selectDerived, selectHud, useGame } from '../../game/store';
import { useAppear } from './useAppear';
import { Icon } from '../Icon';
import { amt, tierVar } from '../format';

/** Buffs and debuffs as the prototype lists them (v11Vals): sets, slop tilt, luck, attuning, eureka, events; cost, debt slop, bug sets. */
function modLists(d: ReturnType<typeof selectDerived>, g: ReturnType<typeof useGame.getState>['g']) {
  const buffs: string[] = [],
    debuffs: string[] = [],
    act = d.sets.filter((s) => s.stage > 0).length;
  if (act) buffs.push(`${act} SET${act > 1 ? 'S' : ''} ACTIVE`);
  if (d.tilt >= 0.01) buffs.push(`SLOP −${Math.round(d.tilt * 100)}%`);
  if (d.luck >= 0.05) buffs.push(`RARE+ +${Math.round(d.luck * 100)}%`);
  if (d.costMult >= 1.05) debuffs.push(`COST ×${d.costMult.toFixed(1)}`);
  if (d.debtSlop >= 0.005) debuffs.push(`SLOP +${Math.round(d.debtSlop * 100)}%`);
  for (const b of d.bugSets) if (b.stage) debuffs.push(`${BUG_FAMILIES[b.id].short} ×${b.count}`);
  if (d.attuning[0]) buffs.unshift(`ATTUNING ${Math.floor(d.attuning[0].charge * 100)}%`);
  if (g.eureka > 0) buffs.unshift(`EUREKA ×${g.eureka}`);
  for (const e of g.events) {
    if (e.until <= g.clock) continue;
    const ev = EVENT[e.id];
    if (ev) (ev.good ? buffs : debuffs).unshift(`${ev.name.toUpperCase()} ${Math.ceil(e.until - g.clock)}s`);
  }
  return { buffs, debuffs };
}

/** PROMPT (bottom-centre): the stone button with cost, buff/debuff chips, stop rule, auto and precision. */
export function PromptPanel() {
  const g = useGame((s) => s.g);
  const reveal = useGame((s) => s.reveal);
  const d = useGame(selectDerived);
  const hud = useGame(selectHud);
  const compact = useContext(CompactLayout);
  const { buffs, debuffs } = modLists(d, g);
  const target: Target = !d.stopUnlocked || g.target === 'any' ? 'any' : g.target;
  const nM = d.members.length;
  const banked = (g.banked ?? 0) > 0;
  const can = (banked || g.compute >= d.passCost) && !g.review && !reveal;
  const sub = banked
    ? `banked ×${g.banked} · free single${target !== 'any' ? ' · Until saved' : ''}`
    : (target !== 'any'
        ? `until ${TIER[target].label}+ · up to ${amt(d.passCost * g.budget, hud)}`
        : `${nM > 1 ? `${nM} models sample` : `${d.members[0].agent.short} samples reality`} · ${amt(d.passCost, hud)}`) +
      (d.costMult >= 1.1 ? ` · debt ×${d.costMult.toFixed(1)}` : '');
  return (
    <section className="command">
      {(buffs.length > 0 || debuffs.length > 0) && (
        <div className="modifiers">
          {[
            ...buffs.slice(0, 2).map((text) => ({ text, color: 'var(--lime)' })),
            ...debuffs.slice(0, 2).map((text) => ({ text, color: 'var(--bad)' })),
          ].map((x, i) => (
            <span className="chip" key={i} style={{ color: x.color }}>
              {x.text}
            </span>
          ))}
        </div>
      )}
      {!g.review && !can && !reveal && <span className="plate refuel">Stoke the fire for tokens</span>}
      <button
        className="prompt-button sun-button"
        data-tut="prompt"
        aria-keyshortcuts="Space"
        onClick={() => useGame.getState().doPrompt(false)}
        style={{ opacity: can ? 1 : 0.6, position: 'relative' }}
      >
        <span className="prompt-label">
          <Icon name={g.review ? 'hourglass' : 'terminal'} size={26} />
          {g.review ? 'REVIEWING' : 'PROMPT'}
          {!g.review && <kbd>Space</kbd>}
        </span>
        <small>{g.review ? 'Paused for code review' : sub}</small>
      </button>
      {!compact && <PromptOptions />}
    </section>
  );
}

export function PromptOptions() {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const hud = useGame(selectHud);
  const skip = useGame((s) => s.skipRepeats);
  const canSkip = useGame((s) => s.tutorialDone);
  const freshS = useAppear('stop', hud.stop);
  const target: Target = d.stopUnlocked ? g.target : 'any';
  const targets: Target[] = ['any', 'common', 'rare', 'ssr', 'legendary', 'mythic'];
  return (
    <div className="prompt-options">
      {hud.stop && !g.banked && (
        <div
          data-hud="stop"
          className={freshS ? 'rules rise-in' : 'rules'}
          style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 10,
              color: 'var(--text-sec)',
            }}
          >
            <span className="plate" style={{ width: 52, letterSpacing: 1 }}>
              UNTIL
            </span>
            {targets
              .filter((t) => t === 'any' || g.seen[t])
              .map((t) => {
                const on = target === t;
                return (
                  <button
                    key={t}
                    className="seg"
                    aria-pressed={on}
                    onClick={() => useGame.getState().setTarget(t)}
                    style={{
                      color: on
                        ? t === 'any'
                          ? 'var(--stone)'
                          : 'var(--on-tier)'
                        : t === 'any'
                          ? 'var(--text)'
                          : tierVar(t),
                      background: on ? (t === 'any' ? 'var(--text)' : tierVar(t)) : 'var(--well)',
                      boxShadow: on ? 'none' : 'inset 2px 2px 0 var(--bevel-dark)',
                    }}
                  >
                    {t === 'any' ? 'ANY' : TIER[t].label.toUpperCase()}
                  </button>
                );
              })}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 10,
              color: 'var(--text-sec)',
            }}
          >
            <span className="plate" style={{ width: 52, letterSpacing: 1 }}>
              BUDGET
            </span>
            {BUDGETS.map((b) => {
              const on = g.budget === b;
              return (
                <button
                  key={b}
                  className="seg"
                  aria-pressed={on}
                  title={`Up to ${amt(d.passCost * b, hud)} per prompt`}
                  onClick={() => useGame.getState().setBudget(b)}
                  style={{
                    color: on ? 'var(--on-gold)' : 'var(--text)',
                    background: on ? 'var(--gold)' : 'var(--well)',
                    boxShadow: on ? 'none' : 'inset 2px 2px 0 var(--bevel-dark)',
                  }}
                >
                  ×{b}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {canSkip && (
        <button
          className="repeat-option"
          type="button"
          aria-pressed={skip}
          title="Skip the reveal when there are no new artifacts, relics or models. All rewards still count."
          onClick={() => useGame.getState().toggleSkipRepeats()}
        >
          <span className="check-slot">{skip && <Icon name="check" size={16} />}</span>
          Skip repeat pulls
          <span>Keep all rewards</span>
        </button>
      )}
      {(hud.auto || hud.quant) && (
        <div
          className="automation"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
        >
          {hud.auto && (
            <button
              data-hud="auto"
              aria-pressed={g.auto}
              onClick={() => useGame.getState().setAuto(!g.auto)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 10,
                letterSpacing: 1,
                color: g.auto ? 'var(--gold)' : 'var(--text)',
              }}
            >
              <span className="plate" style={{ color: g.auto ? 'var(--gold)' : 'var(--on-world)' }}>
                {g.auto ? `AUTO · ${d.autoInterval.toFixed(1)}s` : 'AUTO'}
              </span>
              <span
                style={{
                  width: 34,
                  height: 18,
                  padding: 2,
                  background: 'var(--well)',
                  boxShadow: 'inset 2px 2px 0 var(--bevel-dark)',
                }}
              >
                <span
                  style={{
                    display: 'block',
                    width: 14,
                    height: 14,
                    background: g.auto ? 'var(--gold)' : 'var(--btn-bevel-light)',
                    transform: g.auto ? 'translateX(16px)' : 'none',
                    transition: 'transform .2s',
                  }}
                />
              </span>
            </button>
          )}
          {hud.quant && (
            <div data-hud="quant" style={{ display: 'flex', gap: 3, marginLeft: 'auto' }}>
              {QUANT_IDS.filter((q) => d.unlocked[q]).map((q) => {
                const on = d.quant === q;
                return (
                  <button
                    aria-pressed={on}
                    key={q}
                    title={`${QUANT[q].cost}× cost · +${Math.round(QUANT[q].slop * 100)}% slop`}
                    onClick={() => useGame.getState().setQuant(q)}
                    style={{
                      padding: '4px 8px',
                      fontSize: 10,
                      color: on ? 'var(--on-gold)' : 'var(--text)',
                      background: on ? 'var(--gold)' : 'var(--well)',
                      boxShadow: on ? 'none' : 'inset 2px 2px 0 var(--bevel-dark)',
                    }}
                  >
                    {q}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
