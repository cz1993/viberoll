// A set waking up or being mastered: rings and pickup bursts run piece to piece with a rising arpeggio (prototype
// celebrateSet). Mastery adds a sunburst and confetti at the centre, a flash and a 1.2% stage punch.
import { SETS, type State } from '../engine';
import { note } from '../audio/sfx';
import { animateAll, animateSel, punchStage } from '../ui/anim';
import { clusterOf, posOf } from './pos';
import { RAMPS } from './pixelfx';
import { worldFx } from './worldFx';

const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];

export function celebrateSet(setId: string, kind: 'stage' | 'mastery', g: State): void {
  const Sd = SETS[setId as keyof typeof SETS];
  if (!Sd) return;
  if (!Sd.ultimate) {
    // The set's light runs down its path to the hearth, and back.
    const c = clusterOf(setId as Parameters<typeof clusterOf>[0], g.age),
      hearth: [number, number] = [720, 418];
    setTimeout(() => {
      worldFx.spark({
        x0: c[0],
        y0: c[1] + 20,
        x1: hearth[0],
        y1: hearth[1],
        cx: (c[0] + hearth[0]) / 2 + 20,
        cy: (c[1] + hearth[1]) / 2 + 20,
        dur: 900,
        color: kind === 'mastery' ? '#b9f26b' : '#ffcf77',
      });
    }, 1100);
  }
  const pcs = Sd.pieces.filter((p) => g.owned[p]),
    pts = pcs.map((p) => posOf(g, p)),
    mastery = kind === 'mastery',
    col = mastery ? '#b9f26b' : '#ffcf77',
    step = Math.max(70, Math.min(160, 900 / Math.max(1, pts.length)));
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    setTimeout(
      () => {
        worldFx.ring(p[0], p[1], col, 6, 40, 520);
        worldFx.collect(p[0], p[1], RAMPS.lime);
        animateSel(
          `[data-pin="${pcs[i]}"] [data-pin-inner]`,
          [
            { scale: '1', filter: 'brightness(1)' },
            { scale: '1.7', filter: 'brightness(2.4)' },
            { scale: '1', filter: 'brightness(1)' },
          ],
          { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1.3)' },
        );
        note(NOTES[i % NOTES.length], 0.22);
        if (pts.length > 2 || (pts.length === 2 && i === 0))
          worldFx.spark({
            quiet: true,
            x0: p[0],
            y0: p[1],
            x1: q[0],
            y1: q[1],
            cx: (p[0] + q[0]) / 2,
            cy: (p[1] + q[1]) / 2 - 34,
            dur: step * 1.5,
            color: col,
          });
      },
      300 + i * step,
    );
  });
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]),
    cx = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 720,
    cy = ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 400;
  setTimeout(
    () => {
      worldFx.ring(cx, cy, col, 10, mastery ? 180 : 110, 900);
      setTimeout(() => worldFx.ring(cx, cy, '#ffffff', 10, mastery ? 120 : 80, 700), 130);
      worldFx.floatText(cx, cy - 48, mastery ? 'MASTERED!' : 'SET BONUS!', col);
      if (mastery) {
        worldFx.mastery(cx, cy);
        worldFx.flash('#ffffff');
        punchStage();
      }
    },
    300 + pts.length * step + 120,
  );
  animateAll(
    `[data-ctx-set="${setId}"]`,
    [
      { translate: '0 0', filter: 'brightness(1)' },
      { translate: '0 -8px', filter: 'brightness(1.8)' },
      { translate: '0 0', filter: 'brightness(1)' },
    ],
    { duration: 420, delay: 300 },
    90,
  );
}
