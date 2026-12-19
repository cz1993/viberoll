// Web Animations helpers for the one-off HUD choreography the prototype runs with element.animate().
// Every call is a no-op without a DOM (tests) or when the element is not on the stage.
type Frames = Keyframe[];
type Opts = number | KeyframeAnimationOptions;

export const stageEl = (): HTMLElement | null =>
  typeof document === 'undefined' ? null : document.querySelector('.stage');
/** Reduced motion: the player's toggle on the stage, else the OS preference. Shakes, pops and particles stand down. */
export const motionOff = (): boolean => {
  const st = stageEl();
  if (st?.dataset.motion) return st.dataset.motion === 'off';
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/** Animates the first element matching `sel` inside the stage. */
export function animateSel(sel: string, frames: Frames, opts: Opts): Animation | null {
  if (motionOff()) return null;
  const el = stageEl()?.querySelector(sel);
  return el && 'animate' in el ? (el as HTMLElement).animate(frames, opts) : null;
}
/** Animates every element matching `sel`; `delayEach` staggers them. */
export function animateAll(sel: string, frames: Frames, opts: KeyframeAnimationOptions, delayEach = 0): void {
  if (motionOff()) return;
  stageEl()
    ?.querySelectorAll(sel)
    .forEach((el, i) =>
      (el as HTMLElement).animate(frames, { ...opts, delay: (opts.delay ?? 0) + i * delayEach }),
    );
}
/** The whole stage jolts (bad news, verdicts, a lost bet). */
export function shakeStage(dx = 10, dy = 4, duration = 260): void {
  if (motionOff()) return;
  stageEl()?.animate(
    [
      { translate: '0 0' },
      { translate: `${-dx}px ${dy}px` },
      { translate: `${dx * 0.8}px ${-dy * 1.25}px` },
      { translate: '0 0' },
    ],
    { duration },
  );
}
/** The stage swells 1.2% for a mastery. */
export function punchStage(): void {
  if (motionOff()) return;
  stageEl()?.animate([{ scale: '1' }, { scale: '1.012' }, { scale: '1' }], {
    duration: 420,
    easing: 'cubic-bezier(.2,.8,.2,1)',
  });
}
export const POP: Frames = [
  { scale: '.6', opacity: 0 },
  { scale: '1.06', opacity: 1, offset: 0.7 },
  { scale: '1', opacity: 1 },
];
