import { useEffect, useRef, useState } from 'react';

import { TUTORIAL, TUT_STOKES_NEEDED, type BeatId } from '../../game/copy';
import { LESSON_HOLD_MS } from '../../game/lessons';
import { selectBeat, selectHud, useGame } from '../../game/store';
import { Icon } from '../Icon';
import { Fox } from '../art/Companions';
import { motionOff } from '../anim';

/** Types a line out two characters per frame; remounted per line via its key. */
function Typed({ text }: { text: string }) {
  const [n, setN] = useState(() => (motionOff() ? text.length : 0));
  useEffect(() => {
    if (motionOff()) return;
    let index = 0;
    const id = setInterval(() => {
      index += 2;
      setN(index);
      if (index >= text.length) clearInterval(id);
    }, 24);
    return () => clearInterval(id);
  }, [text]);
  return <span style={{ fontSize: 15, lineHeight: 1.4, minHeight: 21 }}>{text.slice(0, n)}</span>;
}

/** Ember's speech bubble above the squad: one line at a time, typed out, plus the tutorial step. */
export function EmberBubble() {
  const says = useGame((s) => s.says);
  const step = useGame((s) => s.tutorialStep);
  const done = useGame((s) => s.tutorialDone);
  const stokes = useGame((s) => s.tutStokes);
  const hud = useGame(selectHud);
  const cur = says[0];
  useEffect(() => {
    if (!cur) return;
    const len = cur.text.length;
    const ms = Math.max(cur.lesson ? LESSON_HOLD_MS : 0, len * 12 + Math.max(2800, len * 45));
    const hold = setTimeout(() => useGame.getState().nextSay(), ms);
    return () => clearTimeout(hold);
  }, [cur]);
  const tut = !done ? TUTORIAL[step] : undefined;
  const tutVisible = tut && (!tut.gate || hud[tut.gate]) && hud.squad;
  const beat = useGame(selectBeat);
  // A beat whose moment passed without the player's action (the breakthrough landed, points came back) is done too.
  const lastBeat = useRef<BeatId | null>(null);
  useEffect(() => {
    if (lastBeat.current && beat?.id !== lastBeat.current) useGame.getState().beatDone(lastBeat.current);
    lastBeat.current = beat?.id ?? null;
  }, [beat]);
  if (!cur && !tutVisible && !beat) return null;
  return (
    <div
      className="bubble-in speech"
      role="status"
      style={{
        width: '100%',
        padding: '12px 14px',
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
        background: 'var(--bubble-bg)',
        color: 'var(--bubble-ink)',
        clipPath:
          'polygon(4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px), 0 4px)',
      }}
    >
      <div className="guide-avatar">
        {cur?.who === '???' ? <Icon name="diamond-gem" size={36} /> : <Fox />}
      </div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <b className="px" style={{ fontSize: 10, color: 'var(--bubble-accent)' }}>
          {cur?.who ?? 'Ember Nano'}
        </b>
        {cur && <Typed key={cur.key} text={cur.text} />}
        {tutVisible && tut && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              paddingTop: cur ? 8 : 0,
              borderTop: cur ? '1px solid var(--bubble-rule)' : undefined,
              fontSize: 14,
              lineHeight: 1.35,
              color: 'var(--bubble-ink-2)',
            }}
          >
            <b style={{ color: 'var(--bubble-accent)', whiteSpace: 'nowrap' }}>
              {step + 1}/{TUTORIAL.length}
            </b>
            <span style={{ flex: 1 }}>
              {tut.text}
              {tut.id === 'stoke' && stokes > 0 ? ` (${stokes}/${TUT_STOKES_NEEDED})` : ''}
            </span>
            <button
              onClick={() => useGame.getState().skipTutorial()}
              style={{
                fontSize: 12,
                letterSpacing: 0.5,
                color: 'var(--bubble-ink-2)',
                textDecoration: 'underline',
              }}
            >
              SKIP
            </button>
          </div>
        )}
        {beat && !cur && !tutVisible && (
          <div
            data-beat={beat.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              paddingTop: cur ? 8 : 0,
              borderTop: cur ? '1px solid var(--bubble-rule)' : undefined,
              fontSize: 14,
              lineHeight: 1.35,
              color: 'var(--bubble-ink-2)',
            }}
          >
            <Icon name="lightbulb" size={14} color="var(--bubble-accent)" />
            <span style={{ flex: 1 }}>{beat.text}</span>
            <button
              onClick={() => useGame.getState().beatDone(beat.id)}
              style={{
                fontSize: 12,
                letterSpacing: 0.5,
                color: 'var(--bubble-ink-2)',
                textDecoration: 'underline',
              }}
            >
              GOT IT
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
