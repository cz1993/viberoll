import { useEffect, useState, type ReactNode } from 'react';

export const STAGE_W = 1440;
export const STAGE_H = 900;

/** A fixed 1440×900 artboard scaled to fit the window and centred. */
export function Stage({
  children,
  filter,
  age = 0,
  motion,
}: {
  children: ReactNode;
  filter?: string;
  age?: number;
  /** 'off' disables every animation on the stage; undefined follows the OS preference. */
  motion?: 'on' | 'off';
}) {
  const [scale, setScale] = useState(() => fit());
  useEffect(() => {
    const onResize = () => setScale(fit());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return (
    <div className="viewport">
      <div
        className="stage"
        data-age={age}
        data-look={age === 0 ? 'pixel' : 'paint'}
        data-motion={motion}
        style={{ transform: `translate(-50%, -50%) scale(${scale})`, filter, transition: 'filter 1.2s' }}
      >
        {children}
      </div>
    </div>
  );
}
function fit(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
}
