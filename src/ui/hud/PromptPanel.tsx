import { BUDGETS, BUG_FAMILIES, EVENT, QUANT, QUANT_IDS, TIER, type Target } from '../../engine';
import { selectDerived, selectHud, useGame } from '../../game/store';
import { useAppear } from './useAppear';
import { alpha, amt, tierVar } from '../format';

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
  const freshS = useAppear('stop', hud.stop);
  const { buffs, debuffs } = modLists(d, g),
    bS = buffs.length,
    dS = debuffs.length + (d.debtStage >= 2 ? 1 : 0),
    net = bS - dS;
  const target: Target = !d.stopUnlocked || g.target === 'any' ? 'any' : g.target;
  const nM = d.members.length;
  const banked = (g.banked ?? 0) > 0;
  const can = (banked || g.compute >= d.passCost) && !g.review && !(reveal && !reveal.auto);
  const sub = banked
    ? `banked ×${g.banked} · free`
    : (target !== 'any'
        ? `until ${TIER[target].label}+ · up to ${amt(d.passCost * g.budget, hud)}`
        : `${nM > 1 ? `${nM} models sample` : `${d.members[0].agent.short} samples reality`} · ${amt(d.passCost, hud)}`) +
      (d.costMult >= 1.1 ? ` · debt ×${d.costMult.toFixed(1)}` : '');
  const targets: Target[] = ['any', 'common', 'rare', 'ssr', 'legendary', 'mythic'];
  return (
    <section
      style={{
        position: 'absolute',
        left: '50%',
        bottom: 22,
        transform: 'translateX(-50%)',
        width: 340,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 10,
      }}
    >
      <div title="Buffs (green) vs debuffs (red)" style={{ display: 'flex', gap: 2, height: 5 }}>
        <span style={{ flex: bS, background: 'var(--lime)' }} />
        <span style={{ flex: bS + dS ? 0 : 1, background: 'var(--well)' }} />
        <span style={{ flex: dS, background: 'var(--bad)' }} />
      </div>
      <button
        data-tut="prompt"
        onClick={() => useGame.getState().doPrompt(false)}
        style={{
          position: 'relative',
          height: 100,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
          backgroundColor:
            net < 0
              ? 'color-mix(in srgb, var(--btn-stone) 88%, var(--bad))'
              : net > 0
                ? 'color-mix(in srgb, var(--btn-stone) 88%, var(--lime))'
                : 'var(--btn-stone)',
          backgroundImage:
            'radial-gradient(var(--btn-bevel-light) 1px, transparent 1.5px), radial-gradient(var(--bevel-dark) 1px, transparent 1.5px)',
          backgroundSize: '7px 7px, 11px 11px',
          backgroundPosition: '0 0, 3px 5px',
          boxShadow: `inset 5px 5px 0 ${net < 0 ? 'color-mix(in srgb, var(--btn-bevel-light) 70%, var(--bad))' : net > 0 ? 'color-mix(in srgb, var(--btn-bevel-light) 70%, var(--lime))' : 'var(--btn-bevel-light)'}, inset -5px -7px 0 var(--bevel-dark)`,
          clipPath:
            'polygon(0 8px, 8px 8px, 8px 0, calc(100% - 8px) 0, calc(100% - 8px) 8px, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 8px calc(100% - 8px), 0 calc(100% - 8px))',
          opacity: can ? 1 : 0.6,
          transition: 'opacity .2s, background-color .5s',
        }}
      >
        <span
          className="px"
          style={{
            fontSize: 22,
            lineHeight: 1,
            color: g.review ? 'var(--good)' : 'var(--gold)',
            textShadow: `0 2px var(--bevel-dark), 0 0 14px ${net < 0 ? alpha('var(--bad)', 0.53) : alpha('var(--ember)', 0.53)}`,
          }}
        >
          {g.review ? 'REVIEWING' : 'PROMPT'}
        </span>
        <small style={{ fontSize: 11, color: 'var(--text)' }}>
          {g.review ? 'paused for code review' : sub}
        </small>
        <span
          style={{
            display: 'flex',
            gap: 4,
            flexWrap: 'nowrap',
            overflow: 'hidden',
            justifyContent: 'center',
            maxWidth: 316,
          }}
        >
          {[
            ...buffs.slice(0, 2).map((t) => ({ text: t, color: 'var(--lime)' })),
            ...debuffs.slice(0, 2).map((t) => ({ text: t, color: 'var(--bad)' })),
          ].map((x, i) => (
            <span
              key={i}
              className="chip"
              style={{ color: x.color, boxShadow: `inset 0 0 0 1px ${x.color}` }}
            >
              {x.text}
            </span>
          ))}
        </span>
      </button>
      {hud.stop && !banked && (
        <div
          data-hud="stop"
          className={freshS ? 'rise-in' : undefined}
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
      {(hud.auto || hud.quant) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          {hud.auto && (
            <button
              data-hud="auto"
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
    </section>
  );
}
