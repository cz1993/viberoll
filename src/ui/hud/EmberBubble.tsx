import { useEffect, useRef, useState } from 'react';

/** Types a line out two characters per frame; remounted per line via its key. */
function Typed({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => (x >= text.length ? x : x + 2)), 24);
    return () => clearInterval(id);
  }, [text]);
  return <span style={{ fontSize: 12, lineHeight: 1.6, minHeight: 19 }}>{text.slice(0, n)}</span>;
}
import { TUTORIAL, TUT_STOKES_NEEDED, type BeatId } from '../../game/copy';
import { LESSON_HOLD_MS } from '../../game/lessons';
import { selectBeat, selectHud, useGame } from '../../game/store';
import { Icon } from '../Icon';
import { tierVar } from '../format';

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
      className="bubble-in"
      style={{
        width: 440,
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
      <span
        style={{
          width: 34,
          height: 34,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: cur?.who === '???' ? tierVar('mythic') : 'var(--ember)',
          color: 'var(--on-tier)',
        }}
      >
        <Icon name={cur?.who === '???' ? 'diamond-gem' : 'fire'} size={20} />
      </span>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <b className="px" style={{ fontSize: 8, color: 'var(--bubble-accent)' }}>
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
              fontSize: 10,
              lineHeight: 1.5,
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
                fontSize: 10,
                letterSpacing: 1,
                color: 'var(--bubble-ink-2)',
                textDecoration: 'underline',
              }}
            >
              SKIP
            </button>
          </div>
        )}
        {beat && !tutVisible && (
          <div
            data-beat={beat.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              paddingTop: cur ? 8 : 0,
              borderTop: cur ? '1px solid var(--bubble-rule)' : undefined,
              fontSize: 10,
              lineHeight: 1.5,
              color: 'var(--bubble-ink-2)',
            }}
          >
            <Icon name="lightbulb" size={14} color="var(--bubble-accent)" />
            <span style={{ flex: 1 }}>{beat.text}</span>
            <button
              onClick={() => useGame.getState().beatDone(beat.id)}
              style={{
                fontSize: 10,
                letterSpacing: 1,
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
