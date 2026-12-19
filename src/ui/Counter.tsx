import { useEffect, useRef, useState } from 'react';
import { motionOff } from './anim';

const ROLL_MS = 400;
/** Ease-out with a small overshoot, so a reward counts past its mark and settles. */
const ease = (k: number) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);

/** A number that rolls from its last value to the new one over 400 ms (snaps under reduced motion). */
export function Counter({ value, format }: { value: number; format: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const target = useRef(value);
  useEffect(() => {
    if (value === target.current) return;
    from.current = shown;
    target.current = value;
    if (motionOff() || Math.abs(value - from.current) < 1) {
      setShown(value);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ROLL_MS);
      setShown(k >= 1 ? target.current : from.current + (target.current - from.current) * ease(k));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <>{format(shown)}</>;
}
