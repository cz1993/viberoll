import { useEffect, useRef, type CSSProperties } from 'react';
import { AGENT, LABS, NODE, RELIC, TIER } from '../../engine';
import { sfx } from '../../audio/sfx';
import { DialogLayer } from '../DialogLayer';
import { useGame } from '../../game/store';
import { worldFx } from '../../world/worldFx';
import { Icon } from '../Icon';
import { fxText } from './fxText';
import { alpha, tierVar } from '../format';
import { motionOff } from '../anim';
import { isolateRevealCard, revealEase } from './revealControls';
import { RAYS_MS, SPOTLIGHT_MS, spotlightEyebrow, spotlightProgress } from './revealTiming';

/** Full-screen spotlight for a big result (prototype openSpot): slow rays, the card pops in, a burst and a fanfare.
 *  Waits for a click, or closes by itself after `autoMs` when reveals run automatically. */
export function Spotlight() {
  const sp = useGame((s) => s.spotlight);
  const card = useRef<HTMLDivElement>(null);
  const key = sp?.key,
    res = sp?.res,
    displayTier =
      res?.kind === 'relic'
        ? 'mythic'
        : res?.kind === 'refine' && res.upgraded && res.toGrade
          ? res.toGrade
          : (res?.tier ?? 'ssr'),
    color = tierVar(displayTier),
    canvasColor = TIER[displayTier].color,
    tier = res?.tier ?? 'ssr',
    relic = res?.kind === 'relic',
    autoMs = sp?.autoMs ?? 0;
  useEffect(() => {
    if (!key) return;
    let animation: Animation | undefined;
    let restoreColor: (() => void) | undefined;
    const el = card.current;
    if (el && !motionOff()) {
      animation = el.animate(
        [
          { scale: '.4', rotate: '-6deg', opacity: 0 },
          { scale: '1', rotate: '0deg', opacity: 1 },
        ],
        { duration: SPOTLIGHT_MS, easing: revealEase(el, '--ease-spring') },
      );
      if (relic) {
        restoreColor = isolateRevealCard(el);
        worldFx.upward(720, 450);
      } else worldFx.burst(720, 450, canvasColor, 64, true);
    }
    sfx(relic ? 'anachronism' : 'fanfare', tier === 'slop' ? 'common' : tier);
    const id = autoMs ? window.setTimeout(() => useGame.getState().closeSpotlight(), autoMs) : undefined;
    return () => {
      clearTimeout(id);
      animation?.cancel();
      restoreColor?.();
    };
  }, [key, canvasColor, tier, relic, autoMs]);
  if (!sp || !res) return null;
  const spR = res.kind === 'relic' ? RELIC[res.id] : null,
    spN =
      res.kind !== 'agent' && res.kind !== 'caught' && res.kind !== 'leak' && res.kind !== 'relic' && res.id
        ? NODE[res.id]
        : null,
    spA = res.kind === 'agent' ? AGENT[res.agentId] : null;
  const eyebrow = spotlightEyebrow(res);
  const name = spR ? spR.name : spA ? spA.name : spN ? spN.name : 'Insight burst';
  const blurb = spR
    ? spR.blurb
    : spA
      ? `“${spA.line}”`
      : spN
        ? spN.blurb
        : 'No breakthrough was in the pool. The jackpot became pure insight.';
  const fx = spR
    ? spR.text
    : spA
      ? `${LABS[spA.lab].name} · bench ${spA.bench} · ${spA.skillText}`
      : spN
        ? fxText(spN.fx).join(' · ')
        : '';
  const up = res.kind === 'refine' && res.id ? spotlightProgress(res) : '';
  return (
    <DialogLayer name="spotlight">
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            useGame.getState().closeSpotlight();
          }
        }}
        onClick={() => useGame.getState().closeSpotlight()}
        style={{
          position: 'absolute',
          inset: 'var(--cover)',
          background: '#070c29f2',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          overflow: 'hidden',
        }}
      >
        <div
          className="spotlight-rays"
          style={
            {
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 1500,
              height: 1500,
              margin: '-750px 0 0 -750px',
              background: `repeating-conic-gradient(${alpha(color, 0.27)} 0deg 5deg, transparent 5deg 15deg)`,
              WebkitMaskImage: 'radial-gradient(circle, #000 0, #000 16%, transparent 60%)',
              maskImage: 'radial-gradient(circle, #000 0, #000 16%, transparent 60%)',
              opacity: 0.6,
              '--reveal-rays-ms': `${RAYS_MS}ms`,
            } as CSSProperties
          }
        />
        <div
          ref={card}
          className={`reveal-material${spR ? ' relic-rim' : ''}`}
          style={
            {
              position: 'relative',
              width: 360,
              padding: '28px 26px 24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              textAlign: 'center',
              '--reveal-glow': alpha(color, 0.4),
            } as CSSProperties
          }
        >
          <span className="px" style={{ fontSize: 10, letterSpacing: 1, color }}>
            {eyebrow}
          </span>
          <span
            style={{
              width: 150,
              height: 150,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color,
              background: 'var(--well)',
              boxShadow: 'inset 3px 3px 0 var(--bevel-dark)',
            }}
          >
            {spA ? (
              <span
                style={{
                  width: 120,
                  height: 120,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  color: 'var(--text)',
                  background: 'var(--well)',
                  border: `3px solid ${LABS[spA.lab].color}`,
                }}
              >
                <Icon name={LABS[spA.lab].icon} size={64} />
                <small style={{ fontSize: 11, fontWeight: 700, lineHeight: 1 }}>{spA.size}</small>
              </span>
            ) : (
              <Icon name={spR ? spR.art : spN ? spN.art : 'sparkles'} size={90} />
            )}
          </span>
          <span className="px" style={{ fontSize: 15, lineHeight: 1.6, color }}>
            {name}
          </span>
          {up && (
            <span
              className="px"
              style={{
                padding: '4px 6px',
                fontSize: 8,
                lineHeight: 1.5,
                color: 'var(--on-tier)',
                background: color,
              }}
            >
              {up}
            </span>
          )}
          <p style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--text)' }}>{blurb}</p>
          <span style={{ fontSize: 11, color: 'var(--good)' }}>{fx}</span>
          <span style={{ fontSize: 10, letterSpacing: 1.5, color: 'var(--text-muted)', marginTop: 4 }}>
            TAP OR PRESS SPACE TO CONTINUE
          </span>
        </div>
      </div>
    </DialogLayer>
  );
}
