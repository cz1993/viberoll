import { useEffect, useRef } from 'react';
import { TUTORIAL } from '../../game/copy';
import { selectBeat, selectHud, useGame } from '../../game/store';

const TARGET_SEL: Record<string, string> = {
  card: '[data-tapme="1"]',
  collect: '[data-tut="collect"]',
  prompt: '[data-tut="prompt"]',
  fire: '[data-tut="fire"]',
  harness: '[data-tut="harness"]',
};

/** The pulsing gold ring around whatever the tutorial, or the current onboarding beat, wants tapped next (prototype placeTutRing). */
export function TutRing() {
  const ref = useRef<HTMLDivElement>(null);
  const step = useGame((s) => s.tutorialStep);
  const done = useGame((s) => s.tutorialDone);
  const hud = useGame(selectHud);
  const tut = !done ? TUTORIAL[step] : undefined;
  const active = !!tut && (!tut.gate || hud[tut.gate]);
  const beat = useGame(selectBeat);
  const sel = active && tut ? TARGET_SEL[tut.target] : beat ? beat.target : null;
  useEffect(() => {
    const ring = ref.current;
    if (!ring || !sel) return;
    let raf = 0;
    const place = () => {
      raf = requestAnimationFrame(place);
      const st = useGame.getState(),
        stage = document.querySelector('.stage'),
        trayOpen = !!st.reveal && !st.reveal.auto,
        wantsTray = !!tut && (tut.target === 'card' || tut.target === 'collect');
      const el =
        stage && !st.spotlight && !st.panel && !st.detail && wantsTray === trayOpen
          ? stage.querySelector(sel)
          : null;
      if (!el || !stage) {
        ring.style.visibility = 'hidden';
        return;
      }
      const s = stage.getBoundingClientRect(),
        r = el.getBoundingClientRect(),
        k = s.width / 1440 || 1;
      Object.assign(ring.style, {
        visibility: 'visible',
        left: `${(r.left - s.left) / k - 7}px`,
        top: `${(r.top - s.top) / k - 7}px`,
        width: `${r.width / k + 14}px`,
        height: `${r.height / k + 14}px`,
      });
    };
    raf = requestAnimationFrame(place);
    return () => cancelAnimationFrame(raf);
  }, [sel, tut]);
  if (!sel) return null;
  return (
    <div
      ref={ref}
      className="tut-ring"
      style={{ left: 0, top: 0, width: 10, height: 10, visibility: 'hidden' }}
    />
  );
}
