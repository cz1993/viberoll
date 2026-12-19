import { useEffect, useRef } from 'react';
import { NODE, SETS, SET_AFFIXES, gradeOf, type SetId } from '../../engine';
import { sfx } from '../../audio/sfx';
import { useGame } from '../../game/store';
import { DialogLayer } from '../DialogLayer';
import { animateAll, motionOff } from '../anim';
import { posOf } from '../../world/pos';
import { worldFx } from '../../world/worldFx';
import { Icon } from '../Icon';
import { tierVar } from '../format';

/** Set bonus / mastery / region / milestone card, auto-dismissed; a mastery card waits for the affix choice. */
export function RewardCard() {
  const rw = useGame((s) => s.rewards[0]);
  const affixes = useGame((s) => s.g.affixes);
  const setId = rw?.kind === 'mastered' && rw.setId ? (rw.setId as SetId) : null;
  const choosing = setId != null && affixes[setId] == null;
  const key = rw?.key,
    full = !!rw?.full,
    rwSet = rw?.setId;
  const card = useRef<HTMLDivElement>(null);
  const g = useGame((s) => s.g);
  // Prototype nextReward: a sound, the card pops, two sheens, the context slots of the set bounce, its pins ring.
  useEffect(() => {
    if (!key) return;
    sfx(full ? 'fanfare' : 'setOn', full ? 'mythic' : undefined);
    const el = card.current;
    if (el && !motionOff()) {
      worldFx.sheen(el);
      el.animate(
        [
          { scale: '.6', opacity: 0 },
          { scale: '1.06', opacity: 1, offset: 0.7 },
          { scale: '1', opacity: 1 },
        ],
        { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' },
      );
    }
    if (rwSet) {
      animateAll(
        `[data-ctx-set="${rwSet}"]`,
        [
          { translate: '0 0', filter: 'brightness(1)' },
          { translate: '0 -8px', filter: 'brightness(1.8)' },
          { translate: '0 0', filter: 'brightness(1)' },
        ],
        { duration: 420 },
        80,
      );
      const gg = useGame.getState().g;
      SETS[rwSet as SetId].pieces.forEach((pid, i) => {
        if (!gg.owned[pid]) return;
        const at = posOf(gg, pid);
        setTimeout(() => worldFx.ring(at[0], at[1], '#b9f26b', 6, 34, 520), i * 70);
      });
    }
  }, [key, full, rwSet]);
  useEffect(() => {
    if (!key || choosing) return;
    const t = setTimeout(() => useGame.getState().dismissReward(), full ? 3800 : 2600);
    return () => clearTimeout(t);
  }, [key, choosing, full]);
  if (!rw) return null;
  const rays = full;
  const S = rw.setId ? SETS[rw.setId as SetId] : null;
  const icon = S ? S.icon : rw.kind === 'meta' ? 'crown' : 'library';
  const pieceOn = (pid: string) =>
    rw.kind === 'mastered' || S?.rule === 'owned' ? !!g.owned[pid] : g.context.includes(pid);
  return (
    <DialogLayer name="reward" onDismiss={() => useGame.getState().dismissReward()}>
      <div
        key={rw.key}
        onClick={() => !choosing && useGame.getState().dismissReward()}
        style={{
          position: 'absolute',
          inset: 'var(--cover)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          overflow: 'hidden',
          cursor: choosing ? 'default' : 'pointer',
        }}
      >
        {rays && (
          <div
            className="rays-spin"
            style={{
              position: 'absolute',
              left: '50%',
              top: '30%',
              width: 1500,
              height: 1500,
              margin: '-750px 0 0 -750px',
              background: `repeating-conic-gradient(${rw.color}44 0deg 5deg, transparent 5deg 15deg)`,
              WebkitMaskImage: 'radial-gradient(circle, #000 0, #000 16%, transparent 60%)',
              maskImage: 'radial-gradient(circle, #000 0, #000 16%, transparent 60%)',
              pointerEvents: 'none',
            }}
          />
        )}
        <div
          ref={card}
          className="bonus-card"
          style={{
            position: 'relative',
            marginTop: 92,
            width: 470,
            padding: '20px 22px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
            textAlign: 'center',
            backgroundColor: 'var(--stone)',
            backgroundImage:
              'radial-gradient(var(--stone-speck-a) 1px, transparent 1.5px), radial-gradient(var(--stone-speck-b) 1px, transparent 1.5px)',
            backgroundSize: '7px 7px, 11px 11px',
            backgroundPosition: '0 0, 3px 5px',
            boxShadow: `inset 4px 4px 0 ${rw.color}, inset -4px -4px 0 var(--bevel-dark), 0 0 50px ${rw.color}66`,
          }}
        >
          <span
            className="px"
            style={{ fontSize: 9, color: rw.color, textShadow: '0 2px var(--bevel-dark)', letterSpacing: 1 }}
          >
            {rw.eyebrow}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Icon name={icon} size={22} color={rw.color} />
            <span
              className="px"
              style={{
                fontSize: 12,
                color: 'var(--text)',
                textShadow: '0 2px var(--bevel-dark)',
                lineHeight: 1.5,
              }}
            >
              {rw.title.toUpperCase()}
            </span>
          </div>
          <p style={{ fontSize: 12, lineHeight: 1.6, color: rw.color }}>{rw.text}</p>
          {rw.pieces.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              {rw.pieces.map((p) => {
                const own = !!g.owned[p];
                return (
                  <span
                    key={p}
                    title={own ? NODE[p]?.name : '???'}
                    style={{
                      width: 34,
                      height: 34,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: own ? tierVar(gradeOf(g, p)) : 'var(--stone-speck-a)',
                      background: 'var(--well)',
                      boxShadow: `inset 2px 2px 0 var(--bevel-dark), inset -2px -2px 0 ${pieceOn(p) ? 'var(--lime)' : 'var(--well)'}`,
                    }}
                  >
                    {own && <Icon name={NODE[p]?.art ?? 'star'} size={18} />}
                  </span>
                );
              })}
            </div>
          )}
          {choosing && setId && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}
            >
              <span className="px" style={{ fontSize: 8, color: '#b9f26b', letterSpacing: 1 }}>
                CHOOSE AN AFFIX
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                {SET_AFFIXES[setId].map((opt, i) => (
                  <button
                    key={opt.name}
                    onClick={() => useGame.getState().chooseAffix(setId, i)}
                    style={{
                      flex: 1,
                      padding: '10px 10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      textAlign: 'left',
                      background: 'var(--well)',
                      boxShadow: 'inset 0 0 0 2px #b9f26b, inset 3px 3px 0 var(--bevel-dark)',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.filter = 'brightness(1.25)')}
                    onMouseLeave={(e) => (e.currentTarget.style.filter = 'none')}
                  >
                    <span style={{ fontSize: 11, letterSpacing: 0.5, color: '#b9f26b' }}>{opt.name}</span>
                    <span style={{ fontSize: 10, lineHeight: 1.4, color: 'var(--text-2)' }}>{opt.text}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => useGame.getState().dismissReward()}
                className="link"
                style={{ alignSelf: 'center', color: 'var(--text-muted)', fontSize: 9 }}
              >
                later · it waits in the Codex
              </button>
            </div>
          )}
        </div>
      </div>
    </DialogLayer>
  );
}
