import { useLayoutEffect, useRef, type PointerEvent } from 'react';
import { WorldCanvas } from '../../world/Canvases';
import { World } from './World';

/** Keep one copy of the world. Native scrolling gives touch players momentum and
 * keyboard users arrow keys. Mouse dragging also works on empty ground. */
export function MapView({ expanded }: { expanded: boolean }) {
  const view = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = view.current!;
    if (!expanded) {
      el.scrollTo(0, 0);
      return;
    }
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    el.focus({ preventScroll: true });
  }, [expanded]);
  const begin = (e: PointerEvent<HTMLDivElement>) => {
    if (!expanded || e.pointerType !== 'mouse' || e.button !== 0 || (e.target as Element).closest('button'))
      return;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
  };
  const pan = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget,
      origin = drag.current;
    if (!origin || !el.hasPointerCapture(e.pointerId)) return;
    const fit = el.getBoundingClientRect().width / el.offsetWidth;
    el.scrollLeft = origin.left + (origin.x - e.clientX) / fit;
    el.scrollTop = origin.top + (origin.y - e.clientY) / fit;
  };
  return (
    <div
      ref={view}
      role="region"
      aria-label="Camp map"
      className="map-view"
      data-expanded={expanded || undefined}
      onPointerDown={begin}
      onPointerMove={pan}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      tabIndex={expanded ? 0 : undefined}
    >
      <div className="map-surface">
        <World />
        <WorldCanvas layer="fx" />
      </div>
    </div>
  );
}
