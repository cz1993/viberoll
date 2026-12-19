import { useEffect } from 'react';
import { useGame } from './store';

export const TICK_MS = 250;

/** Drives the engine at 4 Hz with real elapsed time, and saves when the tab goes to the background. */
export function useTicker(): void {
  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      useGame.getState().tickBy(dt);
    }, TICK_MS);
    const onHide = () => {
      if (document.visibilityState === 'hidden') useGame.getState().save();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
    };
  }, []);
}
