import { useEffect, useState, type ReactNode, type CSSProperties } from 'react';

import { CompactLayout, stageFit, STAGE_W, STAGE_H } from './layout';

/** A fixed 1440×900 artboard scaled to fit the window and centred. */
export function Stage({
  children,
  filter,
  story = false,
  age = 0,
  motion,
}: {
  children: ReactNode;
  filter?: string;
  story?: boolean;
  age?: number;
  /** 'off' disables every animation on the stage; undefined follows the OS preference. */
  motion?: 'on' | 'off';
}) {
  const [{ scale, x, y, compact, zoom }, resize] = useState(() => fit(story));
  useEffect(() => {
    const onResize = () => resize(fit(story));
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [story]);
  return (
    <div className="viewport">
      <div
        className="stage"
        data-age={age}
        data-story-mode={story || undefined}
        data-look={age === 0 ? 'pixel' : 'paint'}
        data-motion={motion}
        data-compact={compact || undefined}
        style={
          {
            transform: `translate(-50%, -50%) scale(${scale})`,
            filter,
            transition: 'filter 1.2s',
            '--extra-x': x + 'px',
            '--extra-y': y + 'px',
            '--zoom': zoom,
          } as CSSProperties
        }
      >
        <CompactLayout.Provider value={compact}>{children}</CompactLayout.Provider>
      </div>
    </div>
  );
}
function fit(story: boolean) {
  const w = typeof window === 'undefined' ? STAGE_W : window.innerWidth;
  const h = typeof window === 'undefined' ? STAGE_H : window.innerHeight;
  return stageFit(Math.max(w, 1), Math.max(h, 1), story);
}
